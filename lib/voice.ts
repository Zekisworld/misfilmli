import { env } from './config';
import { speakGerman } from './fal';

// Erzählstimme. Texte werden auf Hochdeutsch geschrieben.
// Schweizerdeutsch: Suisse Speech (Standard) oder Plapperi übersetzen in den Dialekt und sprechen.
//   Umschalten mit VOICE_PROVIDER=suisse oder VOICE_PROVIDER=plapperi
// Hochdeutsch: fal.ai spricht den Text direkt.

export async function speak(text: string, sprache: string, namen: Record<string, string> = {}): Promise<Buffer> {
  if (sprache === 'English') return speakGerman(text, 'en');
  if (sprache === 'Hochdeutsch') return speakGerman(text);
  if ((process.env.VOICE_PROVIDER || 'suisse') === 'plapperi') {
    const ch = await plapperiTranslate(text);
    return plapperiSpeak(ch);
  }
  return suisseSpeak(mitNamen(mundartTauglich(text), namen));
}

// Namen in die Mundart Schreibweise bringen, damit der Übersetzer sie nicht als Wörter behandelt
export function mitNamen(text: string, namen: Record<string, string>): string {
  let t = text;
  for (const [alt, neu] of Object.entries(namen ?? {})) {
    const esc = alt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    t = t.replace(new RegExp(`(^|[^\\p{L}])${esc}(?![\\p{L}])`, 'gu'), (_m, vor) => vor + neu);
  }
  return t;
}

// Hochdeutsche Wörter, die Suisse Speech nicht in Mundart übersetzt, sondern hochdeutsch ausspricht.
// Sie werden vor dem Sprechen durch Wörter ersetzt, die in Mundart sauber herauskommen.
// Neue Fälle hier ergänzen (gemeldet aus Testfilmen).
const ERSATZ: [RegExp, string][] = [
  [/\bleiser\b/gi, 'stiller'],
  [/\bleise\b/gi, 'still'],
  [/\bleisen\b/gi, 'stillen'],
];

export function mundartTauglich(text: string): string {
  let t = text;
  for (const [re, neu] of ERSATZ) {
    t = t.replace(re, (m) => (m[0] === m[0].toUpperCase() ? neu[0].toUpperCase() + neu.slice(1) : neu));
  }
  return t;
}

// Suisse Speech (suisse-speech.ch), Hosting in Zürich, Abrechnung pro Sekunde
// Dokumentation: https://app.suisse-line.ch/api/v1/docs/
// POST https://api.suisse-speech.ch/v1/tts, Header X-API-Key
// Felder: text, model (studio = beste Qualität), voice, language, dialect, speed, format
// Stimmen: anna, vera, lea, nora, mia, elin (Frauen), stefan, reto, lukas, jonas, andrin, felix (Männer)
// Dialekte: zurich, bern, weitere laut Dokumentation
export type SuisseOpts = { voice?: string; dialect?: string; speed?: number; style?: string; model?: string };
export async function suisseSpeak(text: string, o: SuisseOpts = {}): Promise<Buffer> {
  const base = (process.env.SUISSE_API_URL || 'https://api.suisse-speech.ch/v1').replace(/\/$/, '');
  const bufs: Buffer[] = [];
  for (const part of chunk(text, 1000)) {
    const res = await fetch(`${base}/tts`, {
      method: 'POST',
      headers: { 'X-API-Key': env('SUISSE_API_KEY'), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: part,
        model: o.model || process.env.SUISSE_MODEL || 'studio',
        voice: o.voice || process.env.SUISSE_VOICE || 'felix',
        language: 'de-CH',
        dialect: o.dialect || process.env.SUISSE_DIALECT || 'zurich',
        speed: o.speed || Number(process.env.SUISSE_SPEED || '0.92'),
        style: o.style || process.env.SUISSE_STYLE || 'warm und erzählerisch wie ein Märchenerzähler, ruhiges Tempo, kleine Pausen zwischen den Sätzen, lächelnd',
        format: 'mp3',
      }),
    });
    if (!res.ok) throw new Error(`Suisse Speech Fehler ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const type = res.headers.get('content-type') || '';
    if (!type.includes('json')) {
      bufs.push(Buffer.from(await res.arrayBuffer()));
      continue;
    }
    // Falls die API eine Adresse oder Base64 Daten zurückgibt
    const j: any = await res.json();
    const url = find(j, (_k, v) => typeof v === 'string' && /^https?:\/\//.test(v));
    if (url) { bufs.push(Buffer.from(await (await fetch(url)).arrayBuffer())); continue; }
    const b64 = find(j, (k, v) => typeof v === 'string' && /audio|base64|content/i.test(k) && v.length > 1000);
    if (b64) { bufs.push(Buffer.from(String(b64).replace(/^data:audio\/\w+;base64,/, ''), 'base64')); continue; }
    throw new Error(`Suisse Speech Antwort ohne Ton: ${JSON.stringify(j).slice(0, 200)}`);
  }
  return Buffer.concat(bufs);
}

// Plapperi (app.plapperi.ch, Noxenum GmbH), Reserve
// Ablauf wie im Plapperi Studio: Auftrag starten, dann den Status abfragen, bis er "completed" ist.
//   1. Übersetzung Hochdeutsch -> Zürichdeutsch: /workspaces/{id}/playground/translation/run
//   2. Sprachausgabe:                             /workspaces/{id}/playground/synthetization/run
// Felder: text, dialect, voice, style, beam_size
// Preise (Dez 2026): Sprache CHF 0.25 pro 1000 Zeichen, Übersetzung CHF 0.05 pro 1000 Zeichen.
// Pro Aufruf höchstens 2000 Zeichen, am besten bis 500.
//
// Eine öffentliche API Dokumentation gibt es nicht. Pfade, Schlüssel Feld und Werte sind deshalb
// über Umgebungsvariablen einstellbar. Vor dem Start bei plapperi@noxenum.io bestätigen lassen.

const BASE = () => (process.env.PLAPPERI_API_URL || 'https://api.plapperi.ch').replace(/\/$/, '');
const WS = () => env('PLAPPERI_WORKSPACE_ID');

function headers() {
  const key = env('PLAPPERI_API_KEY');
  const name = process.env.PLAPPERI_AUTH_HEADER || 'x-api-key';
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  h[name] = name.toLowerCase() === 'authorization' ? `Bearer ${key}` : key;
  return h;
}

function params() {
  const p: Record<string, any> = {
    dialect: process.env.PLAPPERI_DIALECT || 'zh',
    voice: process.env.PLAPPERI_VOICE || 'Alba',
  };
  if (process.env.PLAPPERI_STYLE) p.style = process.env.PLAPPERI_STYLE;
  if (process.env.PLAPPERI_BEAM_SIZE) p.beam_size = Number(process.env.PLAPPERI_BEAM_SIZE);
  return p;
}

async function runJob(kind: 'translation' | 'synthetization', text: string): Promise<any> {
  const path = `${BASE()}/workspaces/${WS()}/playground/${kind}`;
  const start = await fetch(`${path}/run`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ text, ...params() }),
  });
  if (!start.ok) throw new Error(`Plapperi ${kind} Fehler ${start.status}: ${(await start.text()).slice(0, 300)}`);
  const s: any = await start.json();
  if (s.status === 'completed') return s;
  const jobId = s.jobId ?? s.job_id ?? s.id;
  if (!jobId) throw new Error(`Plapperi ${kind}: keine Auftragsnummer`);

  // Höchstens rund 2 Minuten warten
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const res = await fetch(`${path}/status/${jobId}`, { headers: headers() });
    if (!res.ok) throw new Error(`Plapperi Status Fehler ${res.status}`);
    const j: any = await res.json();
    const st = String(j.status ?? '').toLowerCase();
    if (st === 'completed') return j;
    if (st === 'failed' || st === 'error') throw new Error(`Plapperi ${kind} fehlgeschlagen`);
  }
  throw new Error(`Plapperi ${kind}: Zeitüberschreitung`);
}

// Sucht im Ergebnis den ersten Wert, der passt (Antwortformat ist nicht dokumentiert)
function find(obj: any, test: (k: string, v: any) => boolean): any {
  if (!obj || typeof obj !== 'object') return undefined;
  for (const [k, v] of Object.entries(obj)) {
    if (test(k, v)) return v;
    const inner = find(v, test);
    if (inner !== undefined) return inner;
  }
  return undefined;
}

async function plapperiTranslate(text: string): Promise<string> {
  if (process.env.PLAPPERI_TRANSLATE === 'false') return text;
  const parts = chunk(text, 500);
  const out: string[] = [];
  for (const p of parts) {
    const j = await runJob('translation', p);
    const t = find(j, (k, v) => typeof v === 'string' && /^(translation|translated|text_ch|output|result|text)$/i.test(k) && v !== p) ?? find(j, (k, v) => typeof v === 'string' && /text/i.test(k));
    if (!t) throw new Error('Plapperi Übersetzung ohne Text');
    out.push(t);
  }
  return out.join(' ');
}

async function plapperiSpeak(text: string): Promise<Buffer> {
  const bufs: Buffer[] = [];
  for (const p of chunk(text, 500)) {
    const j = await runJob('synthetization', p);
    const url = find(j, (_k, v) => typeof v === 'string' && /^https?:\/\//.test(v));
    if (url) {
      bufs.push(Buffer.from(await (await fetch(url)).arrayBuffer()));
      continue;
    }
    const b64 = find(j, (k, v) => typeof v === 'string' && /audio|base64|content/i.test(k) && v.length > 1000);
    if (b64) {
      bufs.push(Buffer.from(String(b64).replace(/^data:audio\/\w+;base64,/, ''), 'base64'));
      continue;
    }
    throw new Error('Plapperi Antwort ohne Ton');
  }
  return Buffer.concat(bufs);
}

// Text an Satzgrenzen in Stücke von höchstens max Zeichen teilen
function chunk(text: string, max: number): string[] {
  const sentences = text.match(/[^.!?]+[.!?]*\s*/g) ?? [text];
  const out: string[] = [];
  let cur = '';
  for (const s of sentences) {
    if ((cur + s).length > max && cur) { out.push(cur.trim()); cur = ''; }
    cur += s;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
