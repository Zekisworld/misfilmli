export default function Danke({ searchParams }: { searchParams: { id?: string; t?: string } }) {
  const link = searchParams.id && searchParams.t ? `/bestellung/${searchParams.id}?t=${searchParams.t}` : null;
  return (
    <>
      <h1>Danke für deine Bestellung</h1>
      <p>Wir schreiben jetzt euer Drehbuch. In rund einer Stunde bekommst du es per Mail zur Freigabe.</p>
      {link && <p><a className="btn" href={link}>Bestellung ansehen</a></p>}
      <p className="mute">Keine Mail bekommen? Schau auch im Spam Ordner nach.</p>
    </>
  );
}
