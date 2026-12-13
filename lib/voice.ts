import { env } from './config';
import { speakGerman } from './fal';

// Erzählstimme. Zürichdeutsch über Plapperi, Hochdeutsch über fal.ai.
// Gibt die Tondatei als MP3 zurück.

export async function speak(text: string, sprache: string): Promise<Buffer> {
  return sprache === 'Hochdeutsch' ? speakGerman(text) : plapperi(text);
}

// Plapperi: Die Schnittstelle ist öffentlich nicht dokumentiert.
// Alle Teile, die sich unterscheiden können, sind über Umgebungsvariablen einstellbar:
//   PLAPPERI_API_URL        volle Adresse des Sprachaufrufs
//   PLAPPERI_API_KEY        Schlüssel aus dem Plapperi Studio
//   PLAPPERI_AUTH_HEADER    Name des Schlüssel Felds, Standard "Authorization" (mit "Bearer ")
//   PLAPPERI_TEXT_FIELD     Name des Textfelds im JSON, Standard "text"
//   PLAPPERI_VOICE          Stimme, falls nötig
//   PLAPPERI_VOICE_FIELD    Name des Stimmfelds, Standard "voice"
//   PLAPPERI_EXTRA_JSON     weitere feste Felder als JSON, zum Beispiel {"dialect":"zh"}
// Antwort: entweder direkt die Tondatei, oder JSON mit einer Adresse oder Base64 Daten.
async function plapperi(text: string): Promise<Buffer> {
  const key = env('PLAPPERI_API_KEY');
  const authHeader = process.env.PLAPPERI_AUTH_HEADER || 'Authorization';
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  headers[authHeader] = authHeader.toLowerCase() === 'authorization' ? `Bearer ${key}` : key;

  const body: Record<string, any> = { ...(process.env.PLAPPERI_EXTRA_JSON ? JSON.parse(process.env.PLAPPERI_EXTRA_JSON) : {}) };
  body[process.env.PLAPPERI_TEXT_FIELD || 'text'] = text;
  if (process.env.PLAPPERI_VOICE) body[process.env.PLAPPERI_VOICE_FIELD || 'voice'] = process.env.PLAPPERI_VOICE;

  const res = await fetch(env('PLAPPERI_API_URL'), { method: 'POST', headers, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`Plapperi Fehler ${res.status}: ${(await res.text()).slice(0, 300)}`);

  const type = res.headers.get('content-type') || '';
  if (!type.includes('json')) return Buffer.from(await res.arrayBuffer());

  const j: any = await res.json();
  const url = j.url || j.audio_url || j.audioUrl || j.data?.url || j.result?.url;
  if (url) return Buffer.from(await (await fetch(url)).arrayBuffer());
  const b64 = j.audio || j.audio_base64 || j.audioContent || j.data?.audio;
  if (typeof b64 === 'string') return Buffer.from(b64.replace(/^data:audio\/\w+;base64,/, ''), 'base64');
  throw new Error(`Plapperi Antwort ohne Ton: ${JSON.stringify(j).slice(0, 300)}`);
}
