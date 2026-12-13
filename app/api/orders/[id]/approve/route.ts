export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
import { NextResponse } from 'next/server';
import { getOrder, updateOrder } from '@/lib/db';

export const runtime = 'nodejs';

// Kunde gibt das Drehbuch frei, die Produktion startet.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const { t } = await req.json().catch(() => ({}));
  const o = await getOrder(params.id).catch(() => null);
  if (!o || o.token !== t) return NextResponse.json({ error: 'Nicht gefunden' }, { status: 404 });
  if (o.status !== 'script_ready') return NextResponse.json({ error: 'Schon freigegeben' }, { status: 409 });
  await updateOrder(o.id, { status: 'characters', pipeline: {} });
  return NextResponse.json({ ok: true });
}
