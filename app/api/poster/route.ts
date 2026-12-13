export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const runtime = 'nodejs';
export const maxDuration = 60;

import { NextResponse } from 'next/server';
import { fal } from '@fal-ai/client';
import { env } from '@/lib/config';
import { STYLE } from '@/lib/fal';
import { posterMotiv } from '@/lib/regie';
import { db, mirror, signedUrl } from '@/lib/db';
import { mailPoster } from '@/lib/mail';

// Einfache Bremse gegen Missbrauch: pro Adresse höchstens 6 Plakate pro Stunde (pro Serverinstanz)
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 3600_000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 6;
}

export async function POST(req: Request) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unbekannt';
    if (limited(ip)) return NextResponse.json({ error: 'Zu viele Plakate, bitte später nochmals versuchen' }, { status: 429 });

    const b = await req.json();
    const photos: string[] = (b.photos ?? [])
      .filter((p: any) => typeof p === 'string' && p.startsWith('data:image/') && p.length < 4_000_000)
      .slice(0, 4);
    if (!photos.length) return NextResponse.json({ error: 'Keine Fotos' }, { status: 400 });
    const data = {
      anlass: String(b.anlass ?? '').slice(0, 60),
      fuer: String(b.fuer ?? '').slice(0, 60),
      welt: String(b.welt ?? '').slice(0, 60),
    };

    fal.config({ credentials: env('FAL_KEY') });
    const prompt = `Cinematic animated feature film poster artwork, ${STYLE}. The people from the reference photos are the main characters, every person clearly recognizable: face shape, hair, glasses, beard, skin tone and typical clothing. Their complete heads and faces are fully visible. ${posterMotiv(data)}. Composition: characters large in the center, a beautiful atmospheric backdrop with depth and glowing light, calm empty sky area in the top fifth and a darker calm area in the bottom quarter, reserved for the title. Absolutely no text, no letters, no logos, no watermark.`;
    const res: any = await fal.subscribe(env('FAL_IMAGE_MODEL', 'fal-ai/nano-banana/edit'), {
      input: { prompt, image_urls: photos, aspect_ratio: '2:3', output_format: 'jpeg' },
    });
    const d = res.data ?? res;
    const url = d?.images?.[0]?.url ?? d?.image?.url;
    if (!url) throw new Error('Kein Plakat erhalten');

    // Interessent speichern und Plakat per Mail schicken. Fehler hier dürfen die Vorschau nicht stoppen.
    const email = String(b.mail ?? '').trim().slice(0, 200);
    if (/^\S+@\S+\.\S+$/.test(email)) {
      try {
        const { data: lead } = await db()
          .from('leads')
          .insert({ email, data: { ...data, a: String(b.a ?? '').slice(0, 80), b: String(b.b ?? '').slice(0, 120) }, poster_url: url })
          .select('id')
          .single();
        let link = url;
        if (lead?.id) {
          const path = await mirror(url, `leads/${lead.id}/plakat.jpg`);
          await db().from('leads').update({ poster_url: path }).eq('id', lead.id);
          link = await signedUrl(path, 60 * 60 * 24 * 30);
        }
        await mailPoster(email, link, String(b.b ?? ''));
      } catch (e: any) {
        console.error('Plakat Mail', e?.message ?? e);
      }
    }
    return NextResponse.json({ url });
  } catch (e: any) {
    console.error('Plakat', e?.message ?? e);
    return NextResponse.json({ error: 'Plakat konnte nicht erstellt werden' }, { status: 500 });
  }
}
