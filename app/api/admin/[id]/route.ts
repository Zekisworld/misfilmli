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
    // Eine oder mehrere Szenen korrigieren, der Rest bleibt. Danach wird automatisch neu geschnitten.
    // Pro Szene art: 'bild' (Figuren falsch, Bild und Video neu), 'video' (nur Bewegung neu), 'text' (Satz neu sprechen)
    const liste: any[] = Array.isArray(body.korrekturen) ? body.korrekturen : [body];
    const p = { ...(o.pipeline ?? {}) };
    const script = { ...o.script, szenen: [...(o.script?.szenen ?? [])] };
    if (o.status !== 'review') return NextResponse.json({ error: 'Nur bei fertigem Film möglich' }, { status: 409 });
    const setze = (key: string, i: number, v: any) => { const arr = [...(p[key] ?? [])]; arr[i] = v; p[key] = arr; };
    let bild = false, text = false, video = false;
    for (const k of liste) {
      // Schlusstext (Widmung) und Brief gehören zu keiner Szene
      if (k.art === 'widmung') {
        script.widmung = String(k.text ?? '').trim();
        continue;
      }
      if (k.art === 'brief') {
        const t = String(k.text ?? '').trim();
        if (!t) return NextResponse.json({ error: 'Brief ist leer' }, { status: 400 });
        script.brief = t;
        p.briefVoice = null;
        text = true;
        continue;
      }
      const i = Number(k.szene) - 1;
      if (!(i >= 0 && i < script.szenen.length)) return NextResponse.json({ error: `Szene ${k.szene} gibt es nicht` }, { status: 400 });
      if (k.art === 'text') {
        const t = String(k.text ?? '').trim();
        if (!t) return NextResponse.json({ error: `Szene ${k.szene}: neuer Satz fehlt` }, { status: 400 });
        script.szenen[i] = { ...script.szenen[i], text: t };
        setze('voices', i, null);
        setze('voiceSek', i, null);
        text = true;
        continue;
      }
      if (k.art === 'bild') {
        setze('images', i, null);
        setze('imgJobs', i, { model: 'neu', id: '' });
        setze('imgOk', i, false);
        setze('imgVersuche', i, 0);
        setze('imgSanft', i, false);
        setze('imgErsatz', i, false);
        bild = true;
      }
      setze('clips', i, null);
      setze('vidJobs', i, { model: 'neu', id: '' });
      setze('vidRuhig', i, false);
      setze('vidOk', i, false);
      setze('vidVersuche', i, 0);
      video = true;
    }
    // Hinweise in neue Bild und Bewegungsbeschreibungen umsetzen (parallel)
    await Promise.all(
      liste
        .filter((k) => k.art !== 'text' && String(k.hinweis ?? '').trim())
        .map(async (k) => {
          const i = Number(k.szene) - 1;
          const h = String(k.hinweis).trim();
          // Klappt das Umschreiben nicht, geht der Hinweis direkt an die Bild und Video KI
          const besser = await szeneVerbessern(script.szenen[i], h).catch(() => ({
            bild: `${script.szenen[i].bild} Avoid this mistake: ${h}`,
            bewegung: `${script.szenen[i].bewegung} Avoid this mistake: ${h}`,
          }));
          script.szenen[i] = { ...script.szenen[i], ...besser };
        })
    );
    for (const key of ['renderId', 'renderIdHoch', 'filmHoch', 'hochFailed', 'film']) delete p[key];
    // Bilder zuerst, dann Stimme, dann Videos; die Pipeline erledigt jeweils nur die geleerten Szenen
    // Nur der Schlusstext geändert: neu schneiden genügt
    const status = bild ? 'scene_images' : text ? 'audio' : video ? 'scene_videos' : 'rendering';
    await updateOrder(o.id, { status, script, pipeline: p, film_url: null, attempts: 0, error: null, locked_until: null });
  } else {
    return NextResponse.json({ error: 'Unbekannte Aktion' }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
