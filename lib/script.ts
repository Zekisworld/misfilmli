import Anthropic from '@anthropic-ai/sdk';
import { env, sceneCount } from './config';

export type Scene = { bild: string; bewegung: string; text: string };
export type Script = { titel: string; figuren: string; szenen: Scene[]; widmung: string; brief?: string };

// Claude schreibt aus den Antworten des Kunden das Drehbuch.
// bild und bewegung sind englische Anweisungen für die Bild und Video KI,
// text ist der Erzähltext in der gewählten Sprache.
export async function writeScript(data: any, changeRequest?: string | null, previous?: Script | null): Promise<Script> {
  const client = new Anthropic({ apiKey: env('ANTHROPIC_API_KEY') });
  const n = sceneCount(data);
  // Erzähltexte immer auf Hochdeutsch. Bei Schweizerdeutsch übersetzt Plapperi sie beim Sprechen.
  const sprache = 'Hochdeutsch (Schweizer Schreibweise ohne ß)';

  const brief = data.x?.brief && data.brief ? `\nBrief des Schenkenden, wird am Ende vorgelesen: ${data.brief}` : '';
  const aenderung = changeRequest && previous
    ? `\n\nDas bisherige Drehbuch war:\n${JSON.stringify(previous)}\n\nDer Kunde wünscht diese Änderung: ${changeRequest}\nÜbernimm alles andere möglichst unverändert.`
    : '';

  const prompt = `Du schreibst das Drehbuch für einen kurzen, persönlichen 3D Animationsfilm als Geschenk.

Angaben des Kunden:
Schenkende Person: ${data.a}
Beschenkte Person(en): ${data.b}${data.x?.person ? `\nZusätzliche Figuren im Film: ${data.personen ?? 1} (Namen stehen bei den beschenkten Personen)` : ''}
Empfänger: ${data.fuer}
Anlass: ${data.anlass}
Filmwelt (nur bei Kinderfilmen): ${data.welt || 'frei wählen, passend zum Anlass'}
Antworten:
1. ${data.q?.[0] || ''}
2. ${data.q?.[1] || ''}
3. ${data.q?.[2] || ''}
Widmung: ${data.widmung || ''}${brief}${aenderung}

Regeln:
Genau ${n} Szenen. Jede Szene dauert 5 Sekunden.
"text" ist der Erzähltext dieser Szene auf ${sprache}, höchstens 14 Wörter, warm, persönlich, mit einem Augenzwinkern, ohne Gedankenstriche.
"bild" beschreibt auf Englisch das Standbild der Szene für eine Bild KI: Ort, Licht, was die Figuren tun. Die Figuren heissen dort "the main characters".
"bewegung" beschreibt auf Englisch in einem Satz die Bewegung für eine Video KI.
"figuren" beschreibt auf Englisch kurz Kleidungsstil und Stimmung der Figuren, passend zum Anlass.
Erfinde keine Fakten über die Personen, die nicht in den Antworten stehen. Keine bekannten Filmfiguren, keine Marken.
"titel" ist ein kurzer Filmtitel in der gewählten Sprache. "widmung" ist die Widmung des Kunden, unverändert.

Antworte nur mit JSON in dieser Form:
{"titel":"","figuren":"","szenen":[{"bild":"","bewegung":"","text":""}],"widmung":""}`;

  const res = await client.messages.create({
    model: env('ANTHROPIC_MODEL', 'claude-sonnet-5-5'),
    max_tokens: 4000,
    messages: [{ role: 'user', content: prompt }],
  });
  const raw = res.content.map((c: any) => (c.type === 'text' ? c.text : '')).join('');
  const json = raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1);
  const script = JSON.parse(json) as Script;
  if (!Array.isArray(script.szenen) || script.szenen.length === 0) throw new Error('Drehbuch ohne Szenen');
  script.szenen = script.szenen.slice(0, n);
  if (data.x?.brief && data.brief) script.brief = data.brief;
  return script;
}

function sprachText(data: any) {
  return data.sprache !== 'Hochdeutsch'
    ? 'Zürichdeutsch (Mundart, so geschrieben wie man es spricht, ohne ß)'
    : 'Hochdeutsch (Schweizer Schreibweise ohne ß)';
}

async function askJson(prompt: string, maxTokens = 4000): Promise<any> {
  const client = new Anthropic({ apiKey: env('ANTHROPIC_API_KEY') });
  const res = await client.messages.create({
    model: env('ANTHROPIC_MODEL', 'claude-sonnet-5-5'),
    max_tokens: maxTokens,
    messages: [{ role: 'user', content: prompt }],
  });
  const raw = res.content.map((c: any) => (c.type === 'text' ? c.text : '')).join('');
  return JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
}

// Liedtext für den Abspann
export async function writeSong(data: any, script: Script): Promise<{ style: string; lyrics: string }> {
  const j = await askJson(`Schreibe ein kurzes, fröhlich berührendes Lied für den Abspann eines persönlichen Geschenkfilms.
Sprache: ${sprachText(data)}. Anlass: ${data.anlass}. Für: ${data.b}. Von: ${data.a}.
Filmtitel: ${script.titel}. Die Geschichte in Stichworten: ${script.szenen.map((s) => s.text).join(' ')}
Aufbau: [verse] 4 Zeilen, [chorus] 4 Zeilen, [verse] 4 Zeilen, [chorus] 4 Zeilen. Einfache Reime, Namen erwähnen, keine Gedankenstriche.
"style" beschreibt auf Englisch Musikstil, Tempo und Stimme in einem Satz, passend zum Anlass.
Antworte nur mit JSON: {"style":"","lyrics":""} und markiere die Teile im Text mit [verse] und [chorus].`);
  return { style: String(j.style), lyrics: String(j.lyrics) };
}

// Geschichte für das Hörspiel (Kinderfilme), rund 10 Minuten
export async function writeStory(data: any, script: Script): Promise<string[]> {
  const j = await askJson(`Schreibe eine Gutenachtgeschichte für ein Hörspiel von rund 10 Minuten, rund 1300 Wörter.
Sprache: Hochdeutsch (Schweizer Schreibweise ohne ß), kurze, gut vorlesbare Sätze. Hauptfigur: ${data.b}. Erzählt für: ${data.fuer}. Welt: ${data.welt || 'frei'}.
Sie baut auf diesem Film auf: ${script.titel}. ${script.szenen.map((s) => s.text).join(' ')}
Was das Kind mag und kann: ${(data.q ?? []).join(' ')}
Warm, spannend, aber nicht gruselig, ruhiges Ende zum Einschlafen. Keine Gedankenstriche. Keine bekannten Figuren oder Marken.
Teile die Geschichte in Absätze von höchstens 60 Wörtern.
Antworte nur mit JSON: {"absaetze":["",""]}`, 8000);
  return (j.absaetze ?? []).map(String).filter(Boolean);
}
