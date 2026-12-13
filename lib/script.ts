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
  const mundart = data.sprache !== 'Hochdeutsch';
  const sprache = mundart
    ? 'Zürichdeutsch (Mundart, so geschrieben wie man es spricht, ohne ß)'
    : 'Hochdeutsch (Schweizer Schreibweise ohne ß)';

  const brief = data.x?.brief && data.brief ? `\nBrief des Schenkenden, wird am Ende vorgelesen: ${data.brief}` : '';
  const aenderung = changeRequest && previous
    ? `\n\nDas bisherige Drehbuch war:\n${JSON.stringify(previous)}\n\nDer Kunde wünscht diese Änderung: ${changeRequest}\nÜbernimm alles andere möglichst unverändert.`
    : '';

  const prompt = `Du schreibst das Drehbuch für einen kurzen, persönlichen 3D Animationsfilm als Geschenk.

Angaben des Kunden:
Schenkende Person: ${data.a}
Beschenkte Person(en): ${data.b}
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
