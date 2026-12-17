export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
import { NextResponse } from 'next/server';
import { getOrder, updateOrder } from '@/lib/db';
import { deliver } from '@/lib/pipeline';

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
    await updateOrder(o.id, { status: back, attempts: 0, error: null, locked_until: null });
  } else if (action === 'redo_film') {
    // Film komplett neu produzieren (Drehbuch bleibt)
    await updateOrder(o.id, { status: 'characters', pipeline: {}, film_url: null, attempts: 0, error: null });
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
