export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
import { NextResponse } from 'next/server';
import { getOrder, updateOrder } from '@/lib/db';

export const runtime = 'nodejs';

const MAX_CHANGES = 2;

// Kunde wünscht eine Änderung am Drehbuch, bevor produziert wird.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const { t, text } = await req.json().catch(() => ({}));
  const o = await getOrder(params.id).catch(() => null);
  if (!o || o.token !== t) return NextResponse.json({ error: 'Nicht gefunden' }, { status: 404 });
  if (o.status !== 'script_ready') return NextResponse.json({ error: 'Nicht mehr möglich' }, { status: 409 });
  const msg = String(text ?? '').trim().slice(0, 1000);
  if (!msg) return NextResponse.json({ error: 'Bitte beschreibe die Änderung' }, { status: 400 });
  const changes = (o.pipeline?.changes ?? 0) + 1;
  if (changes > MAX_CHANGES) {
    return NextResponse.json({ error: 'Maximal zwei Änderungen möglich. Schreib uns sonst eine Mail.' }, { status: 409 });
  }
  await updateOrder(o.id, { status: 'script_change', change_request: msg, pipeline: { ...o.pipeline, changes } });
  return NextResponse.json({ ok: true });
}
