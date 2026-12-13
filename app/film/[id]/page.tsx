import type { Metadata } from 'next';
import { getOrder, signedUrl } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const metadata: Metadata = { title: 'Ein Film für dich · misfilmli', robots: { index: false, follow: false } };

// Geschenkseite für die beschenkte Person: nur mit dem Geschenklink erreichbar, ohne Zugriff auf die Bestellung
export default async function Geschenk({ params, searchParams }: { params: { id: string }; searchParams: { g?: string } }) {
  const o = await getOrder(params.id).catch(() => null);
  const p = o?.pipeline ?? {};
  if (!o || !p.gift || p.gift !== searchParams.g || !o.film_url) return <h1>Dieser Film ist nicht verfügbar</h1>;
  const h = 60 * 60 * 6;
  const film = await signedUrl(o.film_url, h);
  const hoch = p.filmHoch ? await signedUrl(p.filmHoch, h) : null;
  const poster = p.poster ? await signedUrl(p.poster, h).catch(() => null) : null;
  const titel = o.script?.titel ?? 'Euer Film';
  const widmung = o.script?.widmung || o.data?.widmung;

  return (
    <div style={{ textAlign: 'center' }}>
      <p className="pill">Ein Geschenk von {o.data?.a}</p>
      <h1 style={{ fontSize: 'clamp(34px,6vw,56px)', margin: '14px 0 4px' }}>{titel}</h1>
      <p className="mute" style={{ fontSize: 19, marginTop: 0 }}>Ein Film für {o.data?.b}</p>
      <div style={{ background: '#2a1840', borderRadius: 24, padding: 10, boxShadow: '0 24px 60px rgba(42,24,64,.35)', margin: '22px 0' }}>
        <video src={film} poster={poster ?? undefined} controls playsInline preload="metadata" style={{ width: '100%', borderRadius: 16, display: 'block', background: '#000' }} />
      </div>
      {widmung && <p style={{ fontSize: 22, fontStyle: 'italic', margin: '10px 0 24px' }}>«{widmung}»</p>}
      <div className="row" style={{ justifyContent: 'center' }}>
        <a className="btn" href={film} download>Film herunterladen</a>
        {hoch && <a className="btn ghost" href={hoch} download>Hochformat für Instagram</a>}
      </div>
      <div className="card" style={{ marginTop: 48 }}>
        <h3 style={{ marginTop: 0 }}>Auch jemandem eine Freude machen?</h3>
        <p className="mute">Aus euren Fotos werden Filmfiguren, aus euren Erinnerungen ein Film. Das Filmplakat ist gratis.</p>
        <a className="btn" href="/?ref=geschenk">Gratis Filmplakat erstellen</a>
      </div>
    </div>
  );
}
