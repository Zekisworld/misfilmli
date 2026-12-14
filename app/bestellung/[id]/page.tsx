import Hochformat from '@/app/Hochformat';
import { getOrder, signedUrl } from '@/lib/db';
import { nachkaufOptionen } from '@/lib/config';
import ScriptActions from './ScriptActions';
import { siteOf, anlassLabel } from '@/lib/site';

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

const STEPS_EN: Record<string, string> = {
  new: 'Waiting for payment',
  paid: 'We are writing your script',
  script_change: 'We are updating your script',
  script_ready: 'Your script is ready to approve',
  characters: 'Your characters are being created',
  scene_images: 'The scenes are being drawn',
  scene_videos: 'The scenes are being animated',
  audio: 'The narrator is recording your story',
  extras: 'Song, picture book and audio story are being made',
  addon: 'Your extras are being made',
  rendering: 'The movie is being edited',
  review: 'Final check',
  delivered: 'Your movie is ready',
  failed: 'Something went wrong, we are on it',
};

export default async function OrderPage({ params, searchParams }: { params: { id: string }; searchParams: { t?: string } }) {
  const o = await getOrder(params.id).catch(() => null);
  if (!o || o.token !== searchParams.t) {
    return <h1>Bestellung nicht gefunden / Order not found</h1>;
  }
  const site = siteOf(o);
  const en = site === 'en';
  const T = (de: string, eng: string) => (en ? eng : de);
  const s = o.script;
  const done = o.status === 'delivered';
  const p = o.pipeline ?? {};
  const film = done && o.film_url ? await signedUrl(o.film_url, 60 * 60 * 24) : null;
  const extras = done
    ? (
        await Promise.all([
          p.song && signedUrl(p.song, 86400).then((u) => ({ u, t: T('Lied als MP3', 'Song as MP3') })),
          p.book && signedUrl(p.book, 86400).then((u) => ({ u, t: T('Bilderbuch als PDF', 'Picture book as PDF') })),
          p.hoer && signedUrl(p.hoer, 86400).then((u) => ({ u, t: T('Hörspiel als MP3', 'Audio story as MP3') })),
        ])
      ).filter(Boolean)
    : [];

  return (
    <>
      <p className="pill">{(en ? STEPS_EN : STEPS)[o.status] ?? o.status}</p>
      <h1>{s?.titel ?? T(`Euer Film für ${o.data?.b}`, `Your movie for ${o.data?.b}`)}</h1>
      <p className="mute">
        {en ? `${anlassLabel(site, o.data?.anlass)} · ${o.data?.laenge} minutes · narrated in English` : `${o.data?.anlass} · ${o.data?.laenge} Minuten · erzählt auf ${o.data?.sprache}`}
      </p>

      {film && (
        <div className="card">
          <video src={film} controls playsInline style={{ width: '100%', borderRadius: 14 }} />
          <div className="row">
            {p.gift && <a className="btn" href={`/film/${o.id}?g=${p.gift}`}>{T('Geschenkseite zum Weiterschicken', 'Gift page to share')}</a>}
            <a className="btn ghost" href={film} download>{T('Film herunterladen', 'Download the movie')}</a>
            {extras.map((x: any) => <a key={x.t} className="btn ghost" href={x.u} download>{x.t}</a>)}
            {!p.cleaned && <Hochformat id={o.id} t={o.token} url={p.filmHoch ? await signedUrl(p.filmHoch, 86400) : null} en={en} />}
          </div>
        </div>
      )}

      {s && (
        <div className="card">
          <h2>{T('Drehbuch', 'Script')}</h2>
          {s.szenen.map((sc: any, i: number) => (
            <div className="scene" key={i}>
              <b>{T('Szene', 'Scene')} {i + 1}</b>
              <div>{sc.text}</div>
            </div>
          ))}
          {s.brief && <p><b>{T('Brief am Schluss:', 'Letter at the end:')}</b> {s.brief}</p>}
          <p><b>{T('Widmung:', 'Dedication:')}</b> {s.widmung}</p>
        </div>
      )}

      {done && nachkaufOptionen(o).length > 0 && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>{T('Noch mehr zum Auspacken', 'Even more to unwrap')}</h3>
          <p className="mute">{T('Lied im Abspann, Bilderbuch oder Hörspiel kannst du jetzt noch dazunehmen, ohne nochmals etwas auszufüllen.', 'Add a song in the end credits, a picture book or an audio story now, nothing to fill in again.')}</p>
          <a className="btn" href={`/nachkauf/${o.id}?t=${o.token}`}>{T('Extras ansehen', 'See the extras')}</a>
        </div>
      )}

      {o.status === 'script_ready' && <ScriptActions id={o.id} t={o.token} changes={o.pipeline?.changes ?? 0} en={en} />}

      {!['delivered', 'script_ready'].includes(o.status) && (
        <p className="mute">{T('Diese Seite zeigt immer den aktuellen Stand. Wir schicken dir eine Mail, sobald es weitergeht.', 'This page always shows the current status. We will email you as soon as there is news.')}</p>
      )}
    </>
  );
}
