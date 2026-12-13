export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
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
    if (id) {
      const o = await getOrder(id);
      if (o.status === 'new') {
        await updateOrder(id, { status: 'paid' });
        await mailOrderReceived(o).catch(console.error);
        await mailAdmin('Neue Bestellung', `${o.data?.anlass}, CHF ${o.total_chf}`).catch(() => {});
      }
    }
  }
  return NextResponse.json({ ok: true });
}
