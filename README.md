# misfilmli

Personalisierte Animationsfilme als Geschenk, erzählt auf Schweizerdeutsch (Zürichdeutsch) oder Hochdeutsch.

## Was die App macht

1. **Website und Bestellablauf** (`public/index.html`): Kunde wählt Anlass, beantwortet Fragen, lädt Fotos hoch, wählt Länge und Extras, sieht das Filmplakat.
2. **Bestellung** (`/api/orders`): speichert Antworten und Fotos, berechnet den Preis auf dem Server und leitet zu Stripe weiter (TWINT und Karte).
3. **Zahlung** (`/api/stripe/webhook`): Nach der Zahlung startet die Produktion.
4. **Produktion** (`/api/worker`, läuft jede Minute) Schritt für Schritt:
   1. Drehbuch mit Claude, Mail an den Kunden zur Freigabe
   2. Kunde gibt frei oder wünscht eine Änderung (`/bestellung/...`), maximal zwei Änderungen
   3. Figuren aus den Fotos (fal.ai, Bildmodell)
   4. Ein Bild pro Szene, dann ein Clip pro Szene (fal.ai, Videomodell)
   5. Erzählstimme pro Szene und Brief (Suisse Speech für Zürichdeutsch, Plapperi als Reserve, fal.ai für Hochdeutsch)
   6. Extras, falls bestellt: Lied (Claude schreibt den Text, fal.ai die Musik), Bilderbuch als PDF (aus den Szenenbildern), Hörspiel (Claude schreibt die Geschichte, die Erzählstimme liest sie)
   7. Schnitt mit Musik, Widmung und Lied im Abspann (Shotstack)
   8. Film wartet auf deine Freigabe in `/admin`, dann Mail an den Kunden mit Film und Extras
5. **Kontrollseite** (`/admin`, mit Passwort): alle Bestellungen, Filme ansehen, freigeben, neu starten.

Ablauf und Status jeder Bestellung stehen in `lib/pipeline.ts`.

## Rechtsseiten

`/impressum`, `/datenschutz` und `/agb` sind allgemein formuliert. Firmenname, Adresse und UID in `lib/company.ts` eintragen und die Texte vor dem Start von einer Fachperson prüfen lassen.

Das Filmplakat im Bestellablauf wird im Browser gezeichnet (mit dem hochgeladenen Foto), nicht von der KI.

## Einrichtung (einmalig)

### 1. Konten anlegen
- **Vercel** (Hosting), mit diesem GitHub Repository verbinden
- **Supabase** (Datenbank und Speicher)
- **Stripe** (Zahlung), TWINT in den Zahlungsmethoden aktivieren
- **Anthropic** (Drehbuch, Liedtext, Hörspielgeschichte)
- **fal.ai** (Figuren, Bilder, Videos, Lied, hochdeutsche Stimme)
- **Suisse Speech** (Zürichdeutsch), 60 Gratisminuten zum Testen
- **Plapperi** nur als Reserve, falls Suisse Speech ausfällt oder schlechter klingt
- **Shotstack** (Schnitt)
- **Resend** (Mails), Domain misfilmli.ch bestätigen

### 2. Datenbank
In Supabase den SQL Editor öffnen und `supabase/schema.sql` ausführen.

### 3. Zugangsschlüssel
Alle Werte aus `.env.example` bei Vercel unter Settings > Environment Variables eintragen. Nie in GitHub hochladen oder in einen Chat kopieren.

### 4. Stripe Webhook
In Stripe unter Developers > Webhooks einen Endpoint anlegen:
`https://misfilmli.ch/api/stripe/webhook`
Ereignisse: `checkout.session.completed` und `checkout.session.async_payment_succeeded`.
Das Signing Secret als `STRIPE_WEBHOOK_SECRET` eintragen.

### 5. Worker jede Minute
Die Produktion läuft, indem `/api/worker` jede Minute aufgerufen wird. Der Gratisplan von Vercel erlaubt das nicht, deshalb macht das ein externer Dienst:
cron-job.org (kostenlos), neuer Cronjob, jede Minute, Adresse
`https://misfilmli.ch/api/worker?key=DEIN_CRON_SECRET`

Mit Vercel Pro kannst du stattdessen in `vercel.json` eintragen:
`{"crons":[{"path":"/api/worker","schedule":"* * * * *"}]}`
und in `app/api/worker/route.ts` `maxDuration` auf 300 erhöhen.

### 6. Vor dem Start prüfen
- **Suisse Speech:** API Key unter suisse-speech.ch anlegen und als `SUISSE_API_KEY` eintragen. Stimme und Dialekt über `SUISSE_VOICE` und `SUISSE_DIALECT` wählen. Dokumentation: https://app.suisse-line.ch/api/v1/docs/
- **Plapperi (Reserve):** Workspace ID und API Key aus dem Plapperi Studio eintragen. Der Anschluss folgt dem Ablauf des Studios (Übersetzung ins Zürichdeutsche, dann Sprachausgabe, jeweils als Auftrag mit Statusabfrage). Eine öffentliche API Dokumentation gibt es nicht: Vor dem Start bei plapperi@noxenum.io bestätigen lassen, welcher Schlüssel Header und welche Pfade für API Keys gelten, und bei Bedarf die `PLAPPERI_...` Variablen anpassen.
- **fal.ai Modelle:** In `.env.example` stehen Vorschläge (`FAL_IMAGE_MODEL`, `FAL_VIDEO_MODEL`, `FAL_TTS_MODEL`, `FAL_MUSIC_MODEL`). Auf fal.ai prüfen, ob Namen und Eingabefelder noch stimmen, und in `lib/fal.ts` anpassen.
- **Musik:** Eine lizenzfreie MP3 Datei als `MUSIC_URL` hinterlegen.
- **Rechtsseiten:** Impressum, Datenschutz und AGB fehlen noch (Links in der Fusszeile von `public/index.html`).

### 7. Testen
`TEST_MODE=true` erzeugt nur 4 Szenen pro Film, das spart Kosten. Mit Stripe Testschlüsseln eine Bestellung durchspielen, dann in `/admin` den Film ansehen.
Erst wenn alles passt: `TEST_MODE=false` und echte Stripe Schlüssel.

## Lokal starten

```
npm install
cp .env.example .env.local   # Werte eintragen
npm run dev
```
