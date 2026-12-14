import { COMPANY as C } from '@/lib/company';

export const metadata = { title: 'AGB · misfilmli' };

export default function AGB() {
  return (
    <>
      <h1>Allgemeine Geschäftsbedingungen</h1>
      <p className="mute">Stand: {C.updated}</p>

      <h2>1. Geltung</h2>
      <p>Diese AGB gelten für alle Bestellungen auf misfilmli.ch bei {C.city ? `${C.name}, ${C.city}` : C.name}.</p>

      <h2>2. Leistung</h2>
      <p>
        Wir erstellen einen personalisierten, animierten Film nach deinen Angaben und Fotos. Der Film wird mit Hilfe
        künstlicher Intelligenz hergestellt. Figuren, Szenen und Stimme sind deshalb eine künstlerische Umsetzung und
        können vom Aussehen der abgebildeten Personen abweichen. Bestellte Extras (Lied, Bilderbuch, Hörspiel, vorgelesener
        Brief) werden ebenfalls digital geliefert.
      </p>

      <h2>3. Bestellung und Preise</h2>
      <p>
        Mit dem Klick auf «Jetzt bestellen» und der Zahlung kommt der Vertrag zustande. Es gelten die Preise zum Zeitpunkt
        der Bestellung in Schweizer Franken, inklusive Mehrwertsteuer, sofern geschuldet. Es handelt sich um eine
        Einmalzahlung, kein Abo.
      </p>

      <h2>4. Ablauf und Lieferung</h2>
      <p>
        Nach der Zahlung erhältst du das Drehbuch per Mail zur Freigabe. Vor der Freigabe kannst du bis zu zwei Änderungen
        wünschen. Nach der Freigabe liefern wir den Film in der Regel innert 48 Stunden als Link per Mail. Die Links sind
        30 Tage gültig, lade deine Dateien in dieser Zeit herunter. Verzögerungen durch technische Störungen bei
        Dienstleistern sind möglich.
      </p>

      <h2>5. Deine Angaben und Fotos</h2>
      <p>
        Du bestätigst, dass du die Rechte an den hochgeladenen Fotos und Texten hast und die abgebildeten Personen
        einverstanden sind. Für Kinder brauchst du die Zustimmung der Erziehungsberechtigten. Inhalte, die Rechte Dritter
        verletzen, beleidigend oder rechtswidrig sind, dürfen wir ablehnen. In diesem Fall erstatten wir den bezahlten Betrag.
      </p>

      <h2>6. Änderungen und Rücktritt</h2>
      <p>
        Gefallen dir die Figuren nicht, kannst du vor der Produktion gratis Änderungen wünschen. Da jeder Film individuell
        für dich hergestellt wird, ist ein Rücktritt nach der Freigabe des Drehbuchs ausgeschlossen. Bei technischen Fehlern
        im Film, zum Beispiel falschen Namen, bessern wir kostenlos nach.
      </p>

      <h2>7. Nutzungsrechte</h2>
      <p>
        Du darfst den Film und die Extras privat nutzen, verschenken und in sozialen Medien teilen. Eine kommerzielle
        Nutzung ist nur mit unserer schriftlichen Zustimmung erlaubt.
      </p>

      <h2>8. Haftung</h2>
      <p>Wir haften nur für Schäden, die wir vorsätzlich oder grobfahrlässig verursacht haben, soweit gesetzlich zulässig.</p>

      <h2>9. Datenschutz</h2>
      <p>Wie wir mit deinen Daten umgehen, steht in der <a href="/datenschutz">Datenschutzerklärung</a>.</p>

      <h2>10. Recht und Gerichtsstand</h2>
      <p>Es gilt Schweizer Recht. Gerichtsstand ist der Sitz von {C.name}, soweit gesetzlich zulässig.</p>
    </>
  );
}
