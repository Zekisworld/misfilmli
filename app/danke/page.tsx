import { currentSite } from '@/lib/site-server';
import Script from 'next/script';
import { getOrder } from '@/lib/db';

export const dynamic = 'force-dynamic';

// Kauf an die Werbemessung melden (nur mit Einwilligung, siehe track.js). eventID verhindert Doppelzählung mit der Server Meldung.
async function Kauf({ id, t }: { id?: string; t?: string }) {
  if (!id || !t) return null;
  const o = await getOrder(id).catch(() => null);
  if (!o || o.token !== t) return null;
  const cents = o.data?.preis?.cents ?? (o.total_chf ?? 0) * 100;
  const cur = (o.data?.preis?.currency ?? 'chf').toUpperCase();
  const js = `(function f(n){if(window.mtrack){mtrack('Purchase',{value:${cents / 100},currency:'${cur}'},{eventID:'${o.id}'})}else if(n<20){setTimeout(function(){f(n+1)},250)}})(0)`;
  return <Script id="kauf" strategy="afterInteractive">{js}</Script>;
}

export default function Danke({ searchParams }: { searchParams: { id?: string; t?: string } }) {
  const en = currentSite() === 'en';
  const link = searchParams.id && searchParams.t ? `/bestellung/${searchParams.id}?t=${searchParams.t}` : null;
  if (en)
    return (
      <>
        <h1>Thank you for your order</h1>
        <p>We are writing your script now. In about an hour you will get it by email to approve.</p>
        {link && <p><a className="btn" href={link}>View your order</a></p>}
        <Kauf id={searchParams.id} t={searchParams.t} />
        <p className="mute">No email? Please check your spam folder too.</p>
      </>
    );
  return (
    <>
      <h1>Danke für deine Bestellung</h1>
      <p>Wir schreiben jetzt euer Drehbuch. In rund einer Stunde bekommst du es per Mail zur Freigabe.</p>
      {link && <p><a className="btn" href={link}>Bestellung ansehen</a></p>}
      <Kauf id={searchParams.id} t={searchParams.t} />
      <p className="mute">Keine Mail bekommen? Schau auch im Spam Ordner nach.</p>
    </>
  );
}
