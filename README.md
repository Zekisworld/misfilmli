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
   5. Erzählstimme pro Szene und Brief (Plapperi für Zürichdeutsch, ElevenLabs für Hochdeutsch)
   6. Schnitt mit Musik und Widmung (Shotstack)
   7. Film wartet auf deine Freigabe in `/admin`, dann Mail an den Kunden
5. **Kontrollseite** (`/admin`, mit Passwort): alle Bestellungen, Filme ansehen, freigeben, neu starten.

Ablauf und Status jeder Bestellung stehen in `lib/pipeline.ts`.

## Noch nicht automatisiert

Diese Extras werden bezahlt, aber noch nicht automatisch erstellt. Bis sie eingebaut sind, musst du sie von Hand liefern oder auf der Website ausblenden:

- Eigenes Lied im Abspann
- Bilderbuch als PDF
- Hörspiel zum Kinderfilm

Das Filmplakat im Bestellablauf wird im Browser gezeichnet (mit dem hochgeladenen Foto), nicht von der KI.

## Einrichtung (einmalig)

### 1. Konten anlegen
- **Vercel** (Hosting), mit diesem GitHub Repository verbinden
- **Supabase** (Datenbank und Speicher)
- **Stripe** (Zahlung), TWINT in den Zahlungsmethoden aktivieren
- **Anthropic** (Drehbuch)
- **fal.ai** (Bilder und Videos)
- **Plapperi** (Zürichdeutsch) und **ElevenLabs** (Hochdeutsch)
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
`vercel.json` ruft `/api/worker` jede Minute auf. Das braucht bei Vercel den Pro Plan.
Mit dem kostenlosen Plan stattdessen einen externen Dienst wie cron-job.org nutzen, der jede Minute
`https://misfilmli.ch/api/worker?key=DEIN_CRON_SECRET` aufruft.

### 6. Vor dem Start prüfen
- **Plapperi:** Die API ist öffentlich nicht dokumentiert. In `lib/voice.ts` Adresse, Felder und Antwortformat an die Plapperi Dokumentation anpassen.
- **fal.ai Modelle:** In `.env` stehen Vorschläge (`FAL_IMAGE_MODEL`, `FAL_VIDEO_MODEL`). Auf fal.ai prüfen, ob die Namen und Eingabefelder noch stimmen, und in `lib/fal.ts` anpassen.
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
