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
import { limited, ipOf, UPLOAD_PATH } from '@/lib/limit';
import { randomBytes } from 'crypto';
import { siteUrl } from '@/lib/config';
import { siteOfReq } from '@/lib/site';


export async function POST(req: Request) {
  try {
    // höchstens 6 Plakate pro Stunde und Besucher
    if (limited('poster:' + ipOf(req), 6)) return NextResponse.json({ error: 'Zu viele Plakate, bitte später nochmals versuchen' }, { status: 429 });

    const b = await req.json();
    const paths: string[] = (b.paths ?? []).filter((x: any) => typeof x === 'string' && UPLOAD_PATH.test(x)).slice(0, 8);
    const photos: string[] = paths.length
      ? await Promise.all(paths.slice(0, 4).map((x) => signedUrl(x, 3600)))
      : (b.photos ?? []).filter((p: any) => typeof p === 'string' && p.startsWith('data:image/') && p.length < 4_000_000).slice(0, 4);
    if (!photos.length) return NextResponse.json({ error: 'Keine Fotos' }, { status: 400 });
    const site = siteOfReq(req);
    const data = {
      site,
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
        const token = randomBytes(16).toString('hex');
        const state = typeof b.state === 'object' && b.state ? JSON.parse(JSON.stringify(b.state).slice(0, 20000)) : {};
        const { data: lead } = await db()
          .from('leads')
          .insert({ email, token, data: { ...data, a: String(b.a ?? '').slice(0, 80), b: String(b.b ?? '').slice(0, 120), paths, state }, poster_url: url })
          .select('id')
          .single();
        let link = url;
        if (lead?.id) {
          const path = await mirror(url, `leads/${lead.id}/plakat.jpg`);
          await db().from('leads').update({ poster_url: path }).eq('id', lead.id);
          link = await signedUrl(path, 60 * 60 * 24 * 30);
        }
        const weiter = lead?.id ? `${siteUrl(site)}/?w=${lead.id}&t=${token}` : `${siteUrl(site)}/#erstellen`;
        await mailPoster(email, link, String(b.b ?? ''), weiter, site);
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
