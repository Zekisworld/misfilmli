import { currentSite } from '@/lib/site-server';

export default function Danke({ searchParams }: { searchParams: { id?: string; t?: string } }) {
  const en = currentSite() === 'en';
  const link = searchParams.id && searchParams.t ? `/bestellung/${searchParams.id}?t=${searchParams.t}` : null;
  if (en)
    return (
      <>
        <h1>Thank you for your order</h1>
        <p>We are writing your script now. In about an hour you will get it by email to approve.</p>
        {link && <p><a className="btn" href={link}>View your order</a></p>}
        <p className="mute">No email? Please check your spam folder too.</p>
      </>
    );
  return (
    <>
      <h1>Danke für deine Bestellung</h1>
      <p>Wir schreiben jetzt euer Drehbuch. In rund einer Stunde bekommst du es per Mail zur Freigabe.</p>
      {link && <p><a className="btn" href={link}>Bestellung ansehen</a></p>}
      <p className="mute">Keine Mail bekommen? Schau auch im Spam Ordner nach.</p>
    </>
  );
}
