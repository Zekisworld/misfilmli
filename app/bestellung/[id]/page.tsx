import { getOrder, signedUrl } from '@/lib/db';
import { nachkaufOptionen } from '@/lib/config';
import ScriptActions from './ScriptActions';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

const STEPS: Record<string, string> = {
  new: 'Wartet auf die Zahlung',
  paid: 'Wir schreiben euer Drehbuch',
  script_change: 'Wir passen euer Drehbuch an',
  script_ready: 'Euer Drehbuch ist bereit zur Freigabe',
  characters: 'Eure Figuren entstehen',
  scene_images: 'Die Szenen werden gezeichnet',
  scene_videos: 'Die Szenen werden animiert',
  audio: 'Der Erzähler spricht euren Text',
  extras: 'Lied, Bilderbuch und Hörspiel entstehen',
  addon: 'Deine Extras entstehen',
  rendering: 'Der Film wird geschnitten',
  review: 'Letzte Kontrolle',
  delivered: 'Euer Film ist fertig',
  failed: 'Es gab ein Problem, wir kümmern uns darum',
};

export default async function OrderPage({ params, searchParams }: { params: { id: string }; searchParams: { t?: string } }) {
  const o = await getOrder(params.id).catch(() => null);
  if (!o || o.token !== searchParams.t) {
    return <h1>Bestellung nicht gefunden</h1>;
  }
  const s = o.script;
  const done = o.status === 'delivered';
  const p = o.pipeline ?? {};
  const film = done && o.film_url ? await signedUrl(o.film_url, 60 * 60 * 24) : null;
  const extras = done
    ? (
        await Promise.all([
          p.song && signedUrl(p.song, 86400).then((u) => ({ u, t: 'Lied als MP3' })),
          p.book && signedUrl(p.book, 86400).then((u) => ({ u, t: 'Bilderbuch als PDF' })),
          p.hoer && signedUrl(p.hoer, 86400).then((u) => ({ u, t: 'Hörspiel als MP3' })),
          p.filmHoch && signedUrl(p.filmHoch, 86400).then((u) => ({ u, t: 'Hochformat für Instagram' })),
        ])
      ).filter(Boolean)
    : [];

  return (
    <>
      <p className="pill">{STEPS[o.status] ?? o.status}</p>
      <h1>{s?.titel ?? `Euer Film für ${o.data?.b}`}</h1>
      <p className="mute">
        {o.data?.anlass} · {o.data?.laenge} Minuten · erzählt auf {o.data?.sprache}
      </p>

      {film && (
        <div className="card">
          <video src={film} controls playsInline style={{ width: '100%', borderRadius: 14 }} />
          <div className="row">
            {p.gift && <a className="btn" href={`/film/${o.id}?g=${p.gift}`}>Geschenkseite zum Weiterschicken</a>}
            <a className="btn ghost" href={film} download>Film herunterladen</a>
            {extras.map((x: any) => <a key={x.t} className="btn ghost" href={x.u} download>{x.t}</a>)}
          </div>
        </div>
      )}

      {s && (
        <div className="card">
          <h2>Drehbuch</h2>
          {s.szenen.map((sc: any, i: number) => (
            <div className="scene" key={i}>
              <b>Szene {i + 1}</b>
              <div>{sc.text}</div>
            </div>
          ))}
          {s.brief && <p><b>Brief am Schluss:</b> {s.brief}</p>}
          <p><b>Widmung:</b> {s.widmung}</p>
        </div>
      )}

      {done && nachkaufOptionen(o).length > 0 && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Noch mehr zum Auspacken</h3>
          <p className="mute">Lied im Abspann, Bilderbuch oder Hörspiel kannst du jetzt noch dazunehmen, ohne nochmals etwas auszufüllen.</p>
          <a className="btn" href={`/nachkauf/${o.id}?t=${o.token}`}>Extras ansehen</a>
        </div>
      )}

      {o.status === 'script_ready' && <ScriptActions id={o.id} t={o.token} changes={o.pipeline?.changes ?? 0} />}

      {!['delivered', 'script_ready'].includes(o.status) && (
        <p className="mute">Diese Seite zeigt immer den aktuellen Stand. Wir schicken dir eine Mail, sobald es weitergeht.</p>
      )}
    </>
  );
}
