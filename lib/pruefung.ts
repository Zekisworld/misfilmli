import Anthropic from '@anthropic-ai/sdk';
import { env } from './config';

// Bildkontrolle mit Claude, bevor teure Videos entstehen.
// 1. Figurenbild: stimmen Anzahl, Geschlecht und Aussehen mit den Fotos überein?
// 2. Szenenbilder: sind genau die richtigen Figuren drin, gleich wie im Figurenbild, ohne Doppelgänger und fremde Personen?
// Liefert {ok, problem}. Bei einem technischen Fehler gilt das Bild als ok, damit die Produktion nie hängen bleibt.

export type Befund = { ok: boolean; problem: string };

async function frage(bilder: string[], text: string): Promise<Befund> {
  try {
    const client = new Anthropic({ apiKey: env('ANTHROPIC_API_KEY') });
    const res = await client.messages.create({
      model: env('ANTHROPIC_VISION_MODEL', env('ANTHROPIC_MODEL', 'claude-sonnet-5-5')),
      max_tokens: 400,
      messages: [
        {
          role: 'user',
          content: [
            ...bilder.map((url) => ({ type: 'image' as const, source: { type: 'url' as const, url } })),
            { type: 'text' as const, text },
          ],
        },
      ],
    });
    const raw = res.content.map((c: any) => (c.type === 'text' ? c.text : '')).join('');
    const j = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
    return { ok: j.ok !== false, problem: String(j.problem ?? '').slice(0, 400) };
  } catch (e) {
    console.error('Bildkontrolle nicht möglich', e);
    return { ok: true, problem: '' };
  }
}

const JSON_ANTWORT = 'Antworte nur mit JSON: {"ok": true} oder {"ok": false, "problem": "kurze Beschreibung auf Englisch, was am Bild falsch ist und wie es richtig wäre"}';

export async function pruefeFiguren(fotos: string[], figurenBild: string, besetzung: { name: string; look: string }[]): Promise<Befund> {
  const liste = besetzung.map((r) => `${r.name}: ${r.look}`).join('\n');
  return frage(
    [...fotos.slice(0, 4), figurenBild],
    `Die ersten ${Math.min(4, fotos.length)} Bilder sind Fotos echter Personen. Das letzte Bild ist daraus generiert: Animationsfiguren für einen Film.
Erwartet werden genau ${besetzung.length} Figuren:
${liste}
Prüfe streng das letzte Bild:
1. Sind genau ${besetzung.length} Figuren zu sehen, keine zusätzlichen Personen, Babys oder Tiere?
2. Hat jede Figur dasselbe Geschlecht wie die passende echte Person (ein Mann bleibt ein Mann, eine Frau bleibt eine Frau)?
3. Stimmen ungefähres Alter, Haare (auch Glatze), Bart und Brille mit der echten Person überein?
4. Sind alle Köpfe ganz im Bild, und trägt niemand eine Sonnenbrille (normale Brillen sind in Ordnung)?
Kleine Stilunterschiede sind in Ordnung. ${JSON_ANTWORT}`,
  );
}

export async function pruefeSzene(figurenBild: string, szenenBild: string, wer: { name: string; look: string }[], beschreibung: string, erzaehltext = ''): Promise<Befund> {
  const liste = wer.length ? wer.map((r) => `${r.name}: ${r.look}`).join('\n') : 'keine Angabe, die Figuren aus dem ersten Bild';
  return frage(
    [figurenBild, szenenBild],
    `Das erste Bild zeigt die Figuren eines Animationsfilms. Das zweite Bild ist eine Szene daraus.
Szene: ${beschreibung}${erzaehltext ? `\nDazu sagt der Erzähler: ${erzaehltext}` : ''}
In dieser Szene sollen genau diese Figuren vorkommen:
${liste}
Prüfe streng das zweite Bild:
1. Sind genau diese Figuren zu sehen, und keine Figur doppelt (zum Beispiel zwei gleiche Frauen statt Frau und Mann)?
2. Sieht jede Figur aus wie im ersten Bild: gleiches Geschlecht, gleiche Haare (auch Glatze), gleicher Bart, gleiche Brille?
3. Keine fremden Personen, Babys oder Kinder, die nicht verlangt sind?
4. Keine schwarzen Balken oben oder unten, kein abgeschnittener Kopf?
5. Zeigt das Bild, wovon der Erzähler spricht: den Ort und wichtige Dinge wie Tiere, Gegenstände oder Tätigkeiten? (Wer im Text vorkommt, aber nicht im Bild sein soll, zum Beispiel ein Baby, darf fehlen.)
Unterschiede bei Kleidung oder Pose sind in Ordnung. ${JSON_ANTWORT}`,
  );
}

export async function pruefeVideo(figurenBild: string, einzelbilder: string, wer: { name: string; look: string }[], bewegung: string, sekunden: number): Promise<Befund> {
  const liste = wer.length ? wer.map((r) => `${r.name}: ${r.look}`).join('\n') : 'die Figuren aus dem ersten Bild';
  return frage(
    [figurenBild, einzelbilder],
    `Das erste Bild zeigt die Figuren eines Animationsfilms. Das zweite Bild zeigt fünf Einzelbilder aus einem ${sekunden} Sekunden langen Clip, von links nach rechts in zeitlicher Reihenfolge.
Geplante Bewegung: ${bewegung}
Figuren in dieser Szene:
${liste}
Prüfe streng den Clip:
1. Bleibt jede Figur dieselbe Person wie im ersten Bild (gleiches Geschlecht, Haare, Bart, Brille), verwandelt sich niemand?
2. Taucht keine zusätzliche Person auf, und ist keine Figur doppelt?
3. Sind die Gesichter freundlich und natürlich: keine herausgestreckte Zunge, keine Grimasse, kein verzerrtes Gesicht, keine verformten Hände?
4. Läuft niemand rückwärts (eine Figur bewegt sich in Richtung ihres eigenen Rückens)?
5. Kein schwarzes oder leeres Bild, keine schwarzen Balken?
Leichte Bewegungsunschärfe ist in Ordnung. ${JSON_ANTWORT}`,
  );
}

// Aussprache: Vergleich des geplanten Satzes mit dem, was die Spracherkennung aus der Aufnahme gehört hat.
// Liefert bei einem Namensfehler eine bessere Schreibweise für den Sprecher.
export async function pruefeAussprache(geplant: string, gehoert: string, sprache: string, namen: Record<string, string>): Promise<Befund & { ersatz: Record<string, string> }> {
  try {
    const client = new Anthropic({ apiKey: env('ANTHROPIC_API_KEY') });
    const res = await client.messages.create({
      model: env('ANTHROPIC_MODEL', 'claude-sonnet-5-5'),
      max_tokens: 800,
      messages: [{ role: 'user', content: `Ein Sprecher hat diesen Satz aufgenommen (${sprache === 'Schweizerdeutsch' ? 'er übersetzt dabei selbst von Hochdeutsch in Zürichdeutsch' : sprache}):
Geplant: ${geplant}
Eine Spracherkennung hat in der Aufnahme gehört: ${gehoert}
${Object.keys(namen).length ? `Diese Namen werden absichtlich so geschrieben, damit sie richtig klingen: ${Object.entries(namen).map(([a, b]) => `${a} als ${b}`).join(', ')}` : ''}
Die Spracherkennung versteht Mundart nicht perfekt und schreibt oft Hochdeutsch. Kleine Abweichungen, Mundartwörter und Schreibweisen sind deshalb in Ordnung.
Melde nur echte Fehler: ein Name wurde als normales Wort übersetzt (zum Beispiel Kueche als Chuchi oder Küche), ein wichtiger Teil des Satzes fehlt, ein falsches Wort mit anderem Sinn, oder der Satz bricht mitten drin ab.
Antworte nur mit JSON: {"ok": true} oder {"ok": false, "problem": "kurz auf Deutsch", "ersatz": {"Wort wie im geplanten Satz": "Schreibweise, mit der der Sprecher es richtig ausspricht"}}. "ersatz" nur bei Namen oder einzelnen Wörtern, sonst {}.` }],
    });
    const raw = res.content.map((c: any) => (c.type === 'text' ? c.text : '')).join('');
    const j = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
    const ersatz = j.ersatz && typeof j.ersatz === 'object' ? Object.fromEntries(Object.entries(j.ersatz).filter(([k, v]) => typeof v === 'string' && k !== v)) as Record<string, string> : {};
    return { ok: j.ok !== false, problem: String(j.problem ?? ''), ersatz };
  } catch (e) {
    console.error('Ausspracheprüfung nicht möglich', e);
    return { ok: true, problem: '', ersatz: {} };
  }
}
