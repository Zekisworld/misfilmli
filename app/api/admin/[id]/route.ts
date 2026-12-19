export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
import { NextResponse } from 'next/server';
import { getOrder, updateOrder, db } from '@/lib/db';
import { randomBytes } from 'crypto';
import { deliver, fuerNeustart } from '@/lib/pipeline';

export const runtime = 'nodejs';

// Aktionen aus der Kontrollseite. Geschützt durch middleware.ts.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const { action } = await req.json().catch(() => ({}));
  const o = await getOrder(params.id);

  if (action === 'deliver') {
    if (o.status !== 'review') return NextResponse.json({ error: 'Film nicht bereit' }, { status: 409 });
    await deliver(o.id);
  } else if (action === 'retry') {
    // Fehlgeschlagenen Schritt neu starten
    const back = o.pipeline?.failedAt ?? o.status;
    await updateOrder(o.id, { status: back, attempts: 0, error: null, locked_until: null, pipeline: fuerNeustart(o.pipeline) });
  } else if (action === 'redo_film') {
    // Film komplett neu produzieren (Drehbuch bleibt)
    await updateOrder(o.id, { status: 'characters', pipeline: {}, film_url: null, attempts: 0, error: null });
  } else if (action === 'test_copy') {
    // Neue Testbestellung mit denselben Angaben und Fotos, ohne Zahlung, Drehbuch wird automatisch freigegeben
    const { poster, ...data } = o.data ?? {};
    const { data: neu, error } = await db()
      .from('orders')
      .insert({ token: randomBytes(24).toString('hex'), email: o.email, data: { ...data, test: true }, total_chf: 0, status: 'paid', photos: o.photos })
      .select('id')
      .single();
    if (error) throw error;
    return NextResponse.json({ ok: true, id: neu.id });
  } else if (action === 'recut') {
    // Nur neu schneiden: Szenen, Stimmen und Musik bleiben, kostet nur die Renderminuten
    if (o.status !== 'review' || !o.pipeline?.clips?.length) return NextResponse.json({ error: 'Nur bei fertigem Film möglich' }, { status: 409 });
    const { renderId, renderIdHoch, filmHoch, hochFailed, ...rest } = o.pipeline;
    await updateOrder(o.id, { status: 'rendering', pipeline: rest, film_url: null, attempts: 0, error: null, locked_until: null });
  } else {
    return NextResponse.json({ error: 'Unbekannte Aktion' }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
