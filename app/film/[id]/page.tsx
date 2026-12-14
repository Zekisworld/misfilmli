import type { Metadata } from 'next';
import { getOrder, signedUrl } from '@/lib/db';
import { siteOf } from '@/lib/site';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const metadata: Metadata = { title: 'A movie for you · Ein Film für dich', robots: { index: false, follow: false } };

// Geschenkseite für die beschenkte Person: nur mit dem Geschenklink erreichbar, ohne Zugriff auf die Bestellung
export default async function Geschenk({ params, searchParams }: { params: { id: string }; searchParams: { g?: string } }) {
  const o = await getOrder(params.id).catch(() => null);
  const p = o?.pipeline ?? {};
  if (!o || !p.gift || p.gift !== searchParams.g || !o.film_url) return <h1>{siteOf(o) === 'en' ? 'This movie is not available' : 'Dieser Film ist nicht verfügbar'}</h1>;
  const h = 60 * 60 * 6;
  const film = await signedUrl(o.film_url, h);
  const hoch = p.filmHoch ? await signedUrl(p.filmHoch, h) : null;
  const poster = p.poster ? await signedUrl(p.poster, h).catch(() => null) : null;
  const en = siteOf(o) === 'en';
  const T = (de: string, eng: string) => (en ? eng : de);
  const titel = o.script?.titel ?? T('Euer Film', 'Your movie');
  const widmung = o.script?.widmung || o.data?.widmung;

  return (
    <div style={{ textAlign: 'center' }}>
      <p className="pill">{T('Ein Geschenk von', 'A gift from')} {o.data?.a}</p>
      <h1 style={{ fontSize: 'clamp(34px,6vw,56px)', margin: '14px 0 4px' }}>{titel}</h1>
      <p className="mute" style={{ fontSize: 19, marginTop: 0 }}>{T('Ein Film für', 'A movie for')} {o.data?.b}</p>
      <div style={{ background: '#2a1840', borderRadius: 24, padding: 10, boxShadow: '0 24px 60px rgba(42,24,64,.35)', margin: '22px 0' }}>
        <video src={film} poster={poster ?? undefined} controls playsInline preload="metadata" style={{ width: '100%', borderRadius: 16, display: 'block', background: '#000' }} />
      </div>
      {widmung && <p style={{ fontSize: 22, fontStyle: 'italic', margin: '10px 0 24px' }}>{en ? `“${widmung}”` : `«${widmung}»`}</p>}
      <div className="row" style={{ justifyContent: 'center' }}>
        <a className="btn" href={film} download>{T('Film herunterladen', 'Download the movie')}</a>
        {hoch && <a className="btn ghost" href={hoch} download>{T('Hochformat für Instagram', 'Vertical version for Instagram')}</a>}
      </div>
      <div className="card" style={{ marginTop: 48 }}>
        <h3 style={{ marginTop: 0 }}>{T('Auch jemandem eine Freude machen?', 'Want to surprise someone too?')}</h3>
        <p className="mute">{T('Aus euren Fotos werden Filmfiguren, aus euren Erinnerungen ein Film. Das Filmplakat ist gratis.', 'Your photos become movie characters, your memories become a movie. The movie poster is free.')}</p>
        <a className="btn" href="/?ref=geschenk">{T('Erstell deinen Film', 'Make your movie')}</a>
      </div>
    </div>
  );
}
