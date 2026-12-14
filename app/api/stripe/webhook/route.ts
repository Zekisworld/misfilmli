export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
import { metaPurchase } from '@/lib/meta';
import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { env } from '@/lib/config';
import { getOrder, updateOrder } from '@/lib/db';
import { mailOrderReceived, mailAdmin } from '@/lib/mail';

export const runtime = 'nodejs';

// Stripe meldet hier, dass eine Zahlung abgeschlossen ist.
export async function POST(req: Request) {
  const sig = req.headers.get('stripe-signature') ?? '';
  const raw = await req.text();
  let event;
  try {
    event = stripe().webhooks.constructEvent(raw, sig, env('STRIPE_WEBHOOK_SECRET'));
  } catch {
    return NextResponse.json({ error: 'Ungültige Signatur' }, { status: 400 });
  }

  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    const session: any = event.data.object;
    if (session.payment_status !== 'paid') return NextResponse.json({ ok: true });
    const id = session.metadata?.order_id;
    if (id && session.metadata?.kind === 'nachkauf') {
      await nachkaufBezahlt(id, session);
      return NextResponse.json({ ok: true });
    }
    if (id) {
      const o = await getOrder(id);
      if (o.status === 'new') {
        await updateOrder(id, { status: 'paid' });
        await mailOrderReceived(o).catch(console.error);
        await metaPurchase(o).catch((e) => console.error('Meta', e?.message ?? e));
        await mailAdmin('Neue Bestellung', `${o.data?.site === 'en' ? 'ourmoviegift.com, ' : ''}${o.data?.anlass}, ${o.data?.preis?.currency === 'usd' ? 'USD' : 'CHF'} ${o.total_chf}`).catch(() => {});
      }
    }
  }
  return NextResponse.json({ ok: true });
}

// Nachkauf: Extras zur Bestellung hinzufügen und die Herstellung anstossen
async function nachkaufBezahlt(id: string, session: any) {
  const o = await getOrder(id);
  const p = o.pipeline ?? {};
  const erledigt: string[] = p.nachkaufSessions ?? [];
  if (erledigt.includes(session.id)) return; // Stripe schickt Ereignisse manchmal doppelt
  const items = String(session.metadata?.items ?? '').split(',').filter((k) => ['lied', 'buch', 'hoer'].includes(k));
  const x = { ...(o.data?.x ?? {}) };
  for (const k of items) x[k] = true;
  const chf = Math.round((session.amount_total ?? 0) / 100);
  await updateOrder(id, {
    data: { ...o.data, x },
    total_chf: (o.total_chf ?? 0) + chf,
    pipeline: { ...p, nachkaufSessions: [...erledigt, session.id], addon: { items, paidAt: new Date().toISOString(), chf } },
    // nur ein gelieferter Film geht in den Nachkauf, sonst übernimmt der normale Ablauf die Extras
    ...(o.status === 'delivered' ? { status: 'addon' } : {}),
  });
  await mailAdmin('Extras nachgekauft', `${items.join(', ')}, CHF ${chf}`).catch(() => {});
}
