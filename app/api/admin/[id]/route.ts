export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
import { NextResponse } from 'next/server';
import { getOrder, updateOrder, db } from '@/lib/db';
import { randomBytes } from 'crypto';
import { deliver, fuerNeustart } from '@/lib/pipeline';
import { szeneVerbessern } from '@/lib/script';

export const runtime = 'nodejs';

// Aktionen aus der Kontrollseite. Geschützt durch middleware.ts.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const body = await req.json().catch(() => ({}));
  const { action } = body;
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
  } else if (action === 'scene_fix') {
    // Eine einzelne Szene korrigieren, der Rest bleibt. Danach wird automatisch neu geschnitten.
    // art: 'bild' (Figuren falsch, Bild und Video neu), 'video' (nur Bewegung neu), 'text' (Satz neu sprechen)
    const i = Number(body.szene) - 1;
    const p = { ...(o.pipeline ?? {}) };
    const script = { ...o.script, szenen: [...(o.script?.szenen ?? [])] };
    if (o.status !== 'review' || !(i >= 0 && i < script.szenen.length)) return NextResponse.json({ error: 'Nur bei fertigem Film und gültiger Szene' }, { status: 409 });
    const neu = (arr: any[] | undefined, v: any) => { const a = [...(arr ?? [])]; a[i] = v; return a; };
    let status = 'scene_videos';
    if (body.art === 'text') {
      const text = String(body.text ?? '').trim();
      if (!text) return NextResponse.json({ error: 'Neuer Satz fehlt' }, { status: 400 });
      script.szenen[i] = { ...script.szenen[i], text };
      p.voices = neu(p.voices, null);
      p.voiceSek = neu(p.voiceSek, null);
      status = 'audio';
    } else {
      const hinweis = String(body.hinweis ?? '').trim();
      if (hinweis) script.szenen[i] = { ...script.szenen[i], ...(await szeneVerbessern(script.szenen[i], hinweis)) };
      if (body.art === 'bild') {
        p.images = neu(p.images, null);
        p.imgJobs = neu(p.imgJobs, { model: 'neu', id: '' });
        p.imgOk = neu(p.imgOk, false);
        p.imgVersuche = neu(p.imgVersuche, 0);
        p.imgSanft = neu(p.imgSanft, false);
        p.imgErsatz = neu(p.imgErsatz, false);
        status = 'scene_images';
      }
      p.clips = neu(p.clips, null);
      p.vidJobs = neu(p.vidJobs, { model: 'neu', id: '' });
      p.vidRuhig = neu(p.vidRuhig, false);
    }
    for (const k of ['renderId', 'renderIdHoch', 'filmHoch', 'hochFailed', 'film']) delete p[k];
    await updateOrder(o.id, { status, script, pipeline: p, film_url: null, attempts: 0, error: null, locked_until: null });
  } else {
    return NextResponse.json({ error: 'Unbekannte Aktion' }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
