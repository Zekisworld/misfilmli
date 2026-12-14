import { COMPANY as C, adresseZeile } from '@/lib/company';

export const metadata = { title: 'Datenschutz · misfilmli' };

const PROVIDERS = [
  ['Vercel Inc.', 'Hosting der Website', 'USA'],
  ['Supabase Inc.', 'Datenbank und Speicher für Bestellungen, Fotos und Filme', 'USA, Speicherort EU wählbar'],
  ['Stripe Payments Europe Ltd.', 'Zahlungsabwicklung (Karte, TWINT)', 'Irland, USA'],
  ['Anthropic PBC', 'Erstellung von Drehbuch, Liedtext und Geschichte', 'USA'],
  ['Features & Labels Inc. (fal.ai)', 'Erstellung von Figuren, Bildern, Videos, Musik und hochdeutscher Stimme', 'USA'],
  ['Suisse Speech (Suisse Line)', 'Erzählstimme auf Schweizerdeutsch', 'Schweiz'],
  ['Noxenum GmbH (Plapperi)', 'Erzählstimme auf Schweizerdeutsch (Reserve)', 'Schweiz'],
  ['Shotstack Pty Ltd.', 'Zusammenschnitt des Films', 'Australien, USA'],
  ['Resend Inc.', 'Versand von Mails', 'USA'],
];

export default function Datenschutz() {
  return (
    <>
      <h1>Datenschutzerklärung</h1>
      <p className="mute">Stand: {C.updated}</p>

      <h2>Verantwortlich</h2>
      <p>{adresseZeile()}. Mail: {C.email}</p>

      <h2>Welche Daten wir bearbeiten</h2>
      <p>
        Wenn du einen Film bestellst, bearbeiten wir deine Mailadresse, die Namen und Antworten aus dem Bestellablauf,
        die hochgeladenen Fotos, einen allfälligen Brief und die Widmung sowie Zahlungsangaben. Zahlungsdaten wie
        Kartennummern erhält nur Stripe, nicht wir.
      </p>

      <h2>Wofür</h2>
      <p>
        Wir nutzen die Daten ausschliesslich, um deinen Film und die bestellten Extras herzustellen, dir Drehbuch und
        Film zu schicken und die Bestellung abzuwickeln. Für Werbung nutzen wir deine Fotos und Filme nur mit deiner
        ausdrücklichen Einwilligung.
      </p>

      <h2>Fotos von anderen Personen und von Kindern</h2>
      <p>
        Du darfst nur Fotos hochladen, für die du die Einwilligung der abgebildeten Personen hast. Fotos von Kindern
        darfst du nur hochladen, wenn du erziehungsberechtigt bist oder die Erziehungsberechtigten zugestimmt haben.
      </p>

      <h2>Künstliche Intelligenz und Dienstleister</h2>
      <p>
        Für die Herstellung setzen wir Dienstleister ein, die Daten in unserem Auftrag bearbeiten. Sie erhalten nur die
        Angaben, die sie für ihren Schritt brauchen. Einige haben ihren Sitz ausserhalb der Schweiz, insbesondere in den
        USA. Wir stützen uns dabei auf die Standardvertragsklauseln oder vergleichbare Garantien.
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table>
          <thead><tr><th>Dienstleister</th><th>Zweck</th><th>Land</th></tr></thead>
          <tbody>{PROVIDERS.map((p) => <tr key={p[0]}><td>{p[0]}</td><td>{p[1]}</td><td>{p[2]}</td></tr>)}</tbody>
        </table>
      </div>

      <h2>Wie lange wir Daten speichern</h2>
      <p>
        Fotos, Zwischenstände und den fertigen Film löschen wir 90 Tage nach der Lieferung. Bestellungen ohne Zahlung
        löschen wir nach 30 Tagen. Buchhaltungsdaten bewahren wir so lange auf, wie das Gesetz es verlangt, in der Regel
        10 Jahre.
      </p>

      <h2>Cookies und Werbemessung</h2>
      <p>
        Ohne deine Einwilligung setzt diese Website nur technisch notwendige Cookies. Wenn du im Cookie Hinweis
        einwilligst, nutzen wir das Meta Pixel von Meta Platforms Ireland Ltd. Damit messen wir, ob unsere Werbung auf
        Facebook und Instagram zu Bestellungen führt. Bei einer Bestellung übermitteln wir Meta zudem den Bestellwert und
        deine Mailadresse in verschlüsselter Form (Hash). Du kannst die Einwilligung jederzeit widerrufen, indem du die
        Website Daten in deinem Browser löschst. Bei der Zahlung gelten zusätzlich die Bestimmungen von Stripe.
      </p>

      <h2>Deine Rechte</h2>
      <p>
        Du kannst Auskunft über deine Daten verlangen, sie berichtigen oder löschen lassen und einer Bearbeitung
        widersprechen. Schreib dafür an {C.email}. Du hast zudem das Recht, dich beim Eidgenössischen Datenschutz und
        Öffentlichkeitsbeauftragten (EDÖB) zu beschweren.
      </p>
    </>
  );
}
