import { COMPANY as C } from '@/lib/company';

export const metadata = { title: 'Impressum · misfilmli' };

export default function Impressum() {
  return (
    <>
      <h1>Impressum</h1>
      <p>
        {[C.name, C.street, C.city, C.country].filter(Boolean).map((z, i) => (<span key={i}>{z}<br /></span>))}
      </p>
      <p>Mail: {C.email}{C.uid ? <><br />UID: {C.uid}</> : null}</p>
      <p>Verantwortlich für den Inhalt: {C.responsible}</p>
      <h2>Haftungsausschluss</h2>
      <p>
        Wir prüfen die Inhalte dieser Website sorgfältig, übernehmen aber keine Gewähr für Richtigkeit, Vollständigkeit
        und Aktualität. Für Inhalte verlinkter Websites sind ausschliesslich deren Betreiber verantwortlich.
      </p>
      <h2>Urheberrechte</h2>
      <p>Texte, Bilder und Videos auf dieser Website gehören {C.name} oder den genannten Rechteinhabern.</p>
    </>
  );
}
