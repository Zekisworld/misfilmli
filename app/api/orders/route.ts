export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
import { NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { db, putFile } from '@/lib/db';
import { UPLOAD_PATH } from '@/lib/limit';
import { priceOf, siteUrl, LENGTHS } from '@/lib/config';
import { stripe } from '@/lib/stripe';

export const runtime = 'nodejs';

// Neue Bestellung: Antworten und Fotos speichern, dann Stripe Zahlung starten.
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const d = body?.data ?? {};
    const photos: string[] = Array.isArray(body?.photos) ? body.photos.slice(0, 8) : [];
    const uploaded: string[] = (Array.isArray(body?.paths) ? body.paths : []).filter((x: any) => typeof x === 'string' && UPLOAD_PATH.test(x)).slice(0, 8);

    // Pflichtangaben prüfen
    const email = String(d.mail ?? '').trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return bad('Mailadresse fehlt');
    if (!d.a || !d.b || !d.anlass || !d.fuer) return bad('Angaben unvollständig');
    if (!LENGTHS[d.laenge]) return bad('Filmlänge ungültig');
    if (!photos.length && !uploaded.length) return bad('Mindestens ein Foto nötig');
    if (d.brief && String(d.brief).length > 400) return bad('Brief zu lang');

    const data = {
      fuer: String(d.fuer), anlass: String(d.anlass), welt: String(d.welt ?? ''),
      a: String(d.a).slice(0, 80), b: String(d.b).slice(0, 120),
      q: (d.q ?? []).slice(0, 5).map((x: any) => String(x ?? '').slice(0, 1500)),
      qt: (d.qt ?? []).slice(0, 5).map((x: any) => String(x ?? '').slice(0, 200)),
      sprache: d.sprache === 'Hochdeutsch' ? 'Hochdeutsch' : 'Schweizerdeutsch',
      laenge: String(d.laenge), x: d.x ?? {},
      personen: Math.min(6, Math.max(1, Math.round(Number(d.personen) || 1))), brief: String(d.brief ?? '').slice(0, 400),
      widmung: String(d.widmung ?? '').slice(0, 200),
      poster: /^https:\/\/([a-z0-9-]+\.)*fal\.media\//.test(String(d.poster ?? '')) ? String(d.poster) : '',
    };
    const { total, lines } = priceOf(data);
    const token = randomBytes(24).toString('hex');

    const { data: order, error } = await db()
      .from('orders')
      .insert({ token, email, data, total_chf: total, status: 'new' })
      .select('*')
      .single();
    if (error) throw error;

    // Fotos kommen als verkleinerte JPEG Daten aus dem Browser
    const paths: string[] = [...uploaded];
    for (let i = 0; i < photos.length && !uploaded.length; i++) {
      const m = /^data:(image\/(jpeg|png|webp));base64,(.+)$/.exec(photos[i]);
      if (!m) continue;
      const buf = Buffer.from(m[3], 'base64');
      if (buf.length > 3 * 1024 * 1024) continue;
      paths.push(await putFile(`${order.id}/foto${i + 1}.${m[2] === 'jpeg' ? 'jpg' : m[2]}`, buf, m[1]));
    }
    if (!paths.length) return bad('Fotos konnten nicht gelesen werden');

    const session = await stripe().checkout.sessions.create({
      mode: 'payment',
      customer_email: email,
      payment_method_types: ['card', 'twint'],
      line_items: lines.map((l) => ({
        quantity: 1,
        price_data: { currency: 'chf', unit_amount: l.chf * 100, product_data: { name: l.title } },
      })),
      metadata: { order_id: order.id },
      success_url: `${siteUrl()}/danke?id=${order.id}&t=${token}`,
      cancel_url: `${siteUrl()}/#preise`,
    });

    await db().from('orders').update({ photos: paths, stripe_session: session.id }).eq('id', order.id);
    return NextResponse.json({ url: session.url });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: 'Bestellung fehlgeschlagen, bitte später nochmals versuchen.' }, { status: 500 });
  }
}

function bad(msg: string) {
  return NextResponse.json({ error: msg }, { status: 400 });
}
