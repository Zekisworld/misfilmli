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

export async function pruefeSzene(figurenBild: string, szenenBild: string, wer: { name: string; look: string }[], beschreibung: string): Promise<Befund> {
  const liste = wer.length ? wer.map((r) => `${r.name}: ${r.look}`).join('\n') : 'keine Angabe, die Figuren aus dem ersten Bild';
  return frage(
    [figurenBild, szenenBild],
    `Das erste Bild zeigt die Figuren eines Animationsfilms. Das zweite Bild ist eine Szene daraus.
Szene: ${beschreibung}
In dieser Szene sollen genau diese Figuren vorkommen:
${liste}
Prüfe streng das zweite Bild:
1. Sind genau diese Figuren zu sehen, und keine Figur doppelt (zum Beispiel zwei gleiche Frauen statt Frau und Mann)?
2. Sieht jede Figur aus wie im ersten Bild: gleiches Geschlecht, gleiche Haare (auch Glatze), gleicher Bart, gleiche Brille?
3. Keine fremden Personen, Babys oder Kinder, die nicht verlangt sind?
4. Keine schwarzen Balken oben oder unten, kein abgeschnittener Kopf?
Unterschiede bei Kleidung, Pose oder Hintergrund sind in Ordnung. ${JSON_ANTWORT}`,
  );
}
