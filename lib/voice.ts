import { env } from './config';

// Erzählstimme. Zürichdeutsch über Plapperi, Hochdeutsch über ElevenLabs.
// Gibt die Tondatei als MP3 zurück.

export async function speak(text: string, sprache: string): Promise<Buffer> {
  return sprache === 'Hochdeutsch' ? elevenlabs(text) : plapperi(text);
}

async function elevenlabs(text: string): Promise<Buffer> {
  const voice = env('ELEVENLABS_VOICE_ID');
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}`, {
    method: 'POST',
    headers: {
      'xi-api-key': env('ELEVENLABS_API_KEY'),
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2' }),
  });
  if (!res.ok) throw new Error(`ElevenLabs Fehler ${res.status}: ${await res.text()}`);
  return Buffer.from(await res.arrayBuffer());
}

// ACHTUNG: Die genaue Schnittstelle von Plapperi ist öffentlich nicht dokumentiert.
// Sobald du Zugang zur API Dokumentation hast, hier Adresse, Felder und Antwortformat anpassen.
// Diese Funktion erwartet: POST mit JSON {text, voice}, Antwort ist die Tondatei.
async function plapperi(text: string): Promise<Buffer> {
  const res = await fetch(env('PLAPPERI_API_URL'), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env('PLAPPERI_API_KEY')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ text, voice: process.env.PLAPPERI_VOICE || undefined }),
  });
  if (!res.ok) throw new Error(`Plapperi Fehler ${res.status}: ${await res.text()}`);
  const type = res.headers.get('content-type') || '';
  if (type.includes('application/json')) {
    // Falls Plapperi statt der Datei eine Adresse zurückgibt
    const j: any = await res.json();
    const url = j.url || j.audio_url || j.audioUrl;
    if (!url) throw new Error(`Plapperi Antwort ohne Ton: ${JSON.stringify(j).slice(0, 200)}`);
    const a = await fetch(url);
    return Buffer.from(await a.arrayBuffer());
  }
  return Buffer.from(await res.arrayBuffer());
}
