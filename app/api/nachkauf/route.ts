export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
import { NextResponse } from 'next/server';
import { getOrder } from '@/lib/db';
import { stripe } from '@/lib/stripe';
import { extraPrice, nachkaufOptionen, siteUrl } from '@/lib/config';
import { SITES, siteOf } from '@/lib/site';

// Extras nach der Lieferung dazukaufen. Preise kommen immer vom Server.
export async function POST(req: Request) {
  try {
    const { id, t, items } = await req.json();
    const o = await getOrder(String(id)).catch(() => null);
    if (!o || o.token !== t) return NextResponse.json({ error: 'Bestellung nicht gefunden' }, { status: 404 });
    const erlaubt = nachkaufOptionen(o);
    const wahl = [...new Set((Array.isArray(items) ? items : []).map(String))].filter((k) => erlaubt.includes(k));
    if (!wahl.length) return NextResponse.json({ error: 'Bitte wähle mindestens ein Extra.' }, { status: 400 });

    const site = siteOf(o);
    const session = await stripe().checkout.sessions.create({
      mode: 'payment',
      customer_email: o.email,
      payment_method_types: [...SITES[site].methods],
      locale: site === 'en' ? 'en' : 'de',
      line_items: wahl.map((k) => ({
        quantity: 1,
        price_data: { currency: SITES[site].currency, unit_amount: extraPrice(site, k).cents, product_data: { name: extraPrice(site, k).title } },
      })),
      metadata: { order_id: o.id, kind: 'nachkauf', items: wahl.join(','), site },
      success_url: `${siteUrl(o)}/nachkauf/${o.id}?t=${o.token}&ok=1`,
      cancel_url: `${siteUrl(o)}/nachkauf/${o.id}?t=${o.token}`,
    });
    return NextResponse.json({ url: session.url });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: 'Das hat nicht geklappt, bitte später nochmals versuchen.' }, { status: 500 });
  }
}
