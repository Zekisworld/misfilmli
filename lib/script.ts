import Anthropic from '@anthropic-ai/sdk';
import { env, sceneCount } from './config';
import { regieFuer, szenenProAkt, musterFuer, KAMERA, FLOSKELN, CHECKLISTE } from './regie';

export type Scene = { bild: string; bewegung: string; text: string; wer?: string[] };
export type Rolle = { name: string; look: string };
// Besetzung aus dem Bestellformular: Name, Geschlecht, Brille (verbindlich für die Figuren)
function rollenText(data: any): string {
  const r = Array.isArray(data?.rollen) ? data.rollen.filter((x: any) => x?.n) : [];
  if (!r.length) return '';
  return `\nPERSONEN IM FILM (verbindlich, so steht es im Bestellformular):\n${r
    .map((x: any) => `- ${x.n}: ${x.g || 'Geschlecht nicht angegeben'}${x.br ? ', trägt eine Brille' : ', ohne Brille'}`)
    .join('\n')}`;
}

export type Script = { titel: string; figuren: string; besetzung?: Rolle[]; szenen: Scene[]; widmung: string; brief?: string };

// Zwei Figuren sind inbegriffen, jede weitere Figur (Person oder Haustier) kostet extra
export function maxFiguren(data: any) {
  return 2 + (data?.x?.person ? Math.max(1, Number(data.personen) || 1) : 0);
}

// Claude schreibt aus den Antworten des Kunden das Drehbuch.
// bild und bewegung sind englische Anweisungen für die Bild und Video KI,
// text ist der Erzähltext in der gewählten Sprache.
export async function writeScript(data: any, changeRequest?: string | null, previous?: Script | null): Promise<Script> {
  const n = sceneCount(data);
  // Erzähltexte immer auf Hochdeutsch. Bei Schweizerdeutsch spricht Suisse Speech sie im Zürcher Dialekt.
  const en = data.sprache === 'English';
  const sprache = en ? 'American English (US spelling, simple warm spoken sentences)' : 'Hochdeutsch (Schweizer Schreibweise ohne ß)';
  // Bei Schweizerdeutsch übersetzt Suisse Speech den Text in den Zürcher Dialekt.
  // Das klappt nur sauber, wenn der Text schon so gebaut ist, wie man in Mundart erzählt.
  const mundartRegeln = en
    ? `
ENGLISCHE FASSUNG (sehr wichtig)
- Der Film ist für Kunden in den USA. "text" und "titel" komplett in amerikanischem Englisch, natürlich und warm gesprochen, keine wörtliche Übersetzung aus dem Deutschen.
- Die Regeln, Beispiele und verbotenen Floskeln oben sind auf Deutsch formuliert: wende sie sinngemäss auf Englisch an und vermeide die englischen Gegenstücke (zum Beispiel "and they lived happily ever after", "a love like no other").
- Amerikanische Alltagsdetails, wenn die Antworten welche nennen. Erfinde nichts, was nicht in den Antworten steht.`
    : data.sprache !== 'Hochdeutsch'
    ? `
MUNDART TAUGLICH SCHREIBEN (sehr wichtig, der Text wird automatisch in Zürichdeutsch übersetzt und gesprochen)
- Nur Gegenwart oder Perfekt, nie Präteritum: "er ist gegangen" statt "er ging", "sie hat gelacht" statt "sie lachte", "es ist gewesen" statt "es war". Einzige Ausnahme: keine.
- Kein Genitiv: "das Auto von Papa" statt "Papas Auto", "wegen dem Regen" statt "wegen des Regens".
- Schweizer Wörter: Velo, Glace, Znacht, Zmorge, Grosi, Grosspapi, parkieren, Natel, Rüebli, Guetzli, Schoggi, Trottoir, grillieren.
- Einfache, gesprochene Sätze wie beim Erzählen am Familientisch. Keine Schriftsprache, keine poetischen oder altmodischen Wörter (also nicht: jedoch, sogleich, alsbald, erblicken, verweilen, Gefilde, Geheimwaffe).
- Keine Wortspiele und Reime, die nur auf Hochdeutsch funktionieren.
- Zahlen und Uhrzeiten als Wörter: "um vier am Morgen" statt "4 Uhr früh".
- Trotzdem immer Hochdeutsch schreiben, nie Mundart Schreibweise (also nicht "bisch", "isch", "de Gröscht", "nöd"). Zitate des Kunden in Mundart überträgst du ins Hochdeutsche: "Du bisch de Gröscht" wird "Du bist der Grösste". Die Stimme macht daraus automatisch wieder Mundart. Mundart als Vorlage spricht sie falsch aus.`
    : '';
  const { gruppe, regie } = regieFuer(data);
  const verteilung = szenenProAkt(regie.akte, n);
  let nr = 1;
  const akte = regie.akte
    .map((a, i) => {
      const von = nr; nr += verteilung[i];
      const bis = nr - 1;
      return `Akt ${i + 1} «${a.name}», Szene ${von}${bis > von ? ` bis ${bis}` : ''}: ${a.ziel}`;
    })
    .join('\n');
  const verboten = [...FLOSKELN, ...(regie.verboten ?? [])].join(', ');

  const brief = data.x?.brief && data.brief ? `\nBrief des Schenkenden, wird am Ende vorgelesen: ${data.brief}` : '';
  const aenderung = changeRequest && previous
    ? `\n\nDas bisherige Drehbuch war:\n${JSON.stringify(previous)}\n\nDer Kunde wünscht diese Änderung: ${changeRequest}\nÜbernimm alles andere möglichst unverändert. Auch bei dieser Änderung gelten alle Regeln oben: höchstens 14 Wörter pro Erzähltext, Erzähltexte in der vorgegebenen Sprache (bei Schweizerdeutsch trotzdem Hochdeutsch schreiben), nur die bezahlten Figuren im Bild, einfache Bewegungen. Schreibt der Kunde einen längeren Satz oder Mundart vor, übernimm den Sinn und kürze ihn passend.`
    : '';

  const prompt = `Du bist Drehbuchautor für kurze, persönliche 3D Animationsfilme, die als Geschenk zu Tränen rühren und zum Lachen bringen.

ANGABEN DES KUNDEN
Schenkende Person: ${data.a}
Beschenkte Person(en): ${data.b}${data.x?.person ? `\nZusätzliche Figuren im Film: ${data.personen ?? 1} (Namen stehen bei den beschenkten Personen)` : ''}${rollenText(data)}
FIGUREN IM BILD (verbindlich): höchstens ${maxFiguren(data)} Figuren, Personen und Haustiere zusammengezählt. Wer sonst in den Antworten vorkommt (zum Beispiel ein Baby, Geschwister, Freunde, ein Hund), erscheint nie im Bild, darf aber im Erzähltext erwähnt werden. Wähle die Figuren, um die es im Film geht.
Empfänger: ${data.fuer}
Anlass: ${data.anlass}
Filmwelt (nur bei Kinderfilmen): ${data.welt || 'keine, realistische Welt passend zum Anlass'}
Fragen und Antworten:
${antworten(data)}
Widmung: ${data.widmung || ''}${brief}${aenderung}

REGIEBUCH FÜR DIESEN ANLASS
Ton: ${regie.ton}
Ablauf in Akten (genau ${n} Szenen):
${akte}
Bildwelt für alle Szenen: ${regie.bildwelt}
Pflichtbilder, die vorkommen müssen: ${regie.pflicht.join('; ')}
Kameraeinstellungen im Wechsel, jede Szene beginnt in "bild" mit einer davon: ${KAMERA.join(' | ')}

QUALITÄTSREGELN
${CHECKLISTE.map((c) => '- ' + c).join('\n')}
Verbotene Floskeln: ${verboten}
${mundartRegeln}

FORMAT
"text": Erzähltext der Szene auf ${sprache}, meist 7 bis 9 Wörter (passt in eine kurze Szene), nur wo es der Satz wirklich braucht bis 14, wie ein Märchenerzähler gesprochen. Jeder Text ist ein ganzer, natürlicher Satz mit Subjekt und Verb, so wie man ihn laut vorliest. Keine Stichworte ("Schiff und Meer ermutigen."), keine eingeschobenen Beifügungen ("Malik, einjährig, staunt."), keine Satzfetzen. Lieber ein klarer, vollständiger Satz als ein gequetschter. Der Text erzählt genau das, was im Bild dieser Szene passiert. Kommt eine Person vor, die nicht im Bild ist (zum Beispiel ein Baby), dann so, dass das Bild trotzdem stimmt: "Zeki und Yuliya denken an Malik" statt "Malik staunt".
"bild": auf Englisch, Kameraeinstellung, Ort, Licht, was die Figuren tun, passend zur Bildwelt. Die Figuren heissen dort "the main characters". Köpfe immer vollständig im Bild. Im Bild kommen nur Figuren aus der Besetzung vor: nenne nie ein Baby, ein Kind, weitere Personen oder ein Tier, das nicht in der Besetzung steht, auch nicht im Schlitten, im Arm oder im Hintergrund. Wenn eine Szene von so jemandem erzählt, zeigt das Bild nur die Figuren der Besetzung, zum Beispiel wie sie lächelnd zuschauen.
"bewegung": auf Englisch, ein Satz für die Video KI: eine lebendige, natürliche Handlung, die genau zum Erzähltext passt, zum Beispiel sich lachend anschauen, mit Gesten erzählen, sich umarmen, tanzen, etwas überreichen, dazu eine sanfte Kamerafahrt. Ausdrucksstarke Gesichter und Körpersprache wie in einem Animationsfilm, nicht steif. Die Figuren bleiben an ihrem Platz: niemand geht, läuft, schleicht oder trägt etwas an einen anderen Ort (die Video KI macht daraus oft Rückwärtslaufen). Keine hektischen oder wilden Bewegungen, niemand verlässt das Bild, keine neuen Personen.
"besetzung": Liste der Figuren im Film, höchstens ${maxFiguren(data)}. "name" wie in den Antworten, "look" auf Englisch, woran man die Figur auf den Fotos erkennt (zum Beispiel "the man with short dark hair and a beard"). Der look beginnt immer mit dem Geschlecht und Alter aus den Angaben (a woman, a man, a girl, a boy, a baby) und nennt die Brille, wenn die Person eine trägt.
"wer": in jeder Szene die Namen aus der Besetzung, die im Bild zu sehen sind. Nur wer in der Szene etwas tut, nicht immer alle.
"figuren": auf Englisch, Kleidungsstil und Stimmung der Figuren, passend zum Anlass.
"titel": kurzer, origineller Filmtitel auf ${en ? 'amerikanischem Englisch' : 'Hochdeutsch'}, der ein Detail aus den Antworten aufgreift. "widmung": die Widmung des Kunden, unverändert.
Keine bekannten Filmfiguren, keine Marken.

Das folgende Beispiel zeigt nur Stil, Detailtiefe und Dichte. Übernimm keine Inhalte daraus.
${musterFuer(data, gruppe)}

Antworte nur mit JSON in dieser Form:
{"titel":"","figuren":"","besetzung":[{"name":"","look":""}],"szenen":[{"bild":"","bewegung":"","text":"","wer":[""]}],"widmung":""}`;

  const entwurf = (await askJson(prompt)) as Script;
  if (!Array.isArray(entwurf.szenen) || entwurf.szenen.length === 0) throw new Error('Drehbuch ohne Szenen');

  // Lektorat: Claude prüft den Entwurf gegen die Checkliste und verbessert ihn
  let script = entwurf;
  try {
    const geprueft = (await askJson(`Du bist strenger Lektor für Geschenkfilm Drehbücher. Prüfe diesen Entwurf Punkt für Punkt gegen das Regiebuch und die Qualitätsregeln und gib die verbesserte Fassung zurück. Ändere nur, was gegen eine Regel verstösst oder generisch klingt. Ersetze jede allgemeine Formulierung durch ein konkretes Detail aus den Antworten des Kunden.

${prompt.slice(0, prompt.indexOf('FORMAT'))}

ENTWURF
${JSON.stringify(entwurf)}

Antworte nur mit JSON in derselben Form wie der Entwurf, mit genau ${n} Szenen.`)) as Script;
    if (Array.isArray(geprueft?.szenen) && geprueft.szenen.length >= Math.min(n, entwurf.szenen.length)) script = geprueft;
    // Besetzung und Figuren pro Szene aus dem Entwurf behalten, falls das Lektorat sie weglässt
    if (!script.besetzung && entwurf.besetzung) script.besetzung = entwurf.besetzung;
    script.szenen.forEach((x, i) => { if (!x.wer && entwurf.szenen[i]?.wer) x.wer = entwurf.szenen[i].wer; });
  } catch {
    // Lektorat ist eine Verbesserung, kein Muss: bei Fehler bleibt der Entwurf
  }

  // Mundart Lektorat: jeder Satz muss sich natürlich in Zürichdeutsch sagen lassen
  if (!en && data.sprache !== 'Hochdeutsch') {
    try {
      const texte = script.szenen.map((x) => x.text);
      const r = (await askJson(`Diese Erzähltexte werden automatisch Wort für Wort in Zürichdeutsch übersetzt und gesprochen. Wörter ohne gängige Mundart Entsprechung bleiben dabei Hochdeutsch und klingen falsch.
Prüfe jeden Satz: Würde ein Zürcher Grosi das beim Erzählen am Familientisch genau so sagen? Wenn nicht, formuliere ihn um.
Regeln:
- Nur Wörter, die man im Zürcher Alltag wirklich sagt. Ersetze Schriftsprache: beeindruckend, erschaffen, verantwortungsbewusst, aufmerksam, plötzlich, jedoch, bereits, sogleich, erblicken, leise (lieber still), Feierabend haben (bildlich), sich verlieben in schwülstiger Form.
- Keine zusammengesetzten Fachwörter und keine Aufzählungen von Eigenschaften. Lieber ein Beispiel: "Er vergisst nie, wo sie den Schirm liegen gelassen hat."
- Keine Jahreszahlen ausgeschrieben. Statt "Zweitausendvierundzwanzig" lieber "Vor zwei Jahren" oder "In jenem Sommer".
- Nur Gegenwart oder Perfekt, kein Präteritum, kein Genitiv.
- Keine Redewendungen, die es nur auf Hochdeutsch gibt.
- Inhalt, Namen, Pointe und Länge (höchstens 14 Wörter) bleiben gleich.
- Schreibe Hochdeutsch, nie Mundart Schreibweise ("bisch", "isch", "de Gröscht"): die Stimme übersetzt selbst. Mundart Zitate ins Hochdeutsche übertragen.
- Jeder Text ist ein ganzer, natürlicher Satz mit Verb, keine Stichworte und keine Satzfetzen.
Texte:
${JSON.stringify(texte)}
Antworte nur mit JSON: {"texte":["", ...]} in derselben Reihenfolge und Anzahl.`)) as any;
      if (Array.isArray(r?.texte) && r.texte.length === texte.length) script.szenen.forEach((x, i) => { if (String(r.texte[i] || '').trim()) x.text = String(r.texte[i]).trim(); });
    } catch {
      // Lektorat ist eine Verbesserung, kein Muss
    }
  }

  // Wächter: Mundart Schreibweise in den Vorlagen für die Stimme ins Hochdeutsche übertragen
  if (!en) {
    const MUNDART = /(^|[^\p{L}])(bisch|isch|gsi|hät|händ|nöd|nüt|öppis|chli|gröscht|mer|mir sind|de grösst\p{L}*|gäll|lueg\p{L}*|ufe|abe|go)(?![\p{L}])/iu;
    const verdaechtig = script.szenen.map((x, i) => (MUNDART.test(String(x.text ?? '')) ? i : -1)).filter((i) => i >= 0);
    if (verdaechtig.length) {
      try {
        const r = (await askJson(`Diese Sätze sind teilweise in Schweizer Mundart geschrieben. Schreibe jeden auf Hochdeutsch (Schweizer Schreibweise ohne ß), gleicher Inhalt, gleiche Länge, ganzer natürlicher Satz.
Sätze: ${JSON.stringify(verdaechtig.map((i) => script.szenen[i].text))}
Antworte nur mit JSON: {"texte":["", ...]} in derselben Reihenfolge.`, 1000)) as any;
        if (Array.isArray(r?.texte) && r.texte.length === verdaechtig.length) verdaechtig.forEach((i, k) => { if (String(r.texte[k] || '').trim()) script.szenen[i].text = String(r.texte[k]).trim(); });
      } catch {
        // im schlimmsten Fall bleibt der Satz, die Stimme spricht ihn trotzdem
      }
    }
  }

  // Besetzung auf die bezahlte Anzahl Figuren begrenzen
  if (Array.isArray(script.besetzung)) {
    script.besetzung = script.besetzung.filter((r) => r?.name).slice(0, maxFiguren(data));
    const namen = new Set(script.besetzung.map((r) => r.name));
    for (const x of script.szenen) x.wer = (Array.isArray(x.wer) ? x.wer : []).filter((w) => namen.has(w));
  }
  script.szenen = script.szenen.slice(0, n);
  script.widmung = data.widmung || script.widmung;
  if (data.x?.brief && data.brief) script.brief = data.brief;
  return script;
}

// Fragen mit Antworten, leere Antworten werden weggelassen
export function antworten(data: any): string {
  const q: string[] = data.q ?? [];
  const qt: string[] = data.qt ?? [];
  return q
    .map((a, i) => (String(a || '').trim() ? `${qt[i] ? qt[i] + '\n' : ''}${String(a).trim()}` : ''))
    .filter(Boolean)
    .map((x, i) => `${i + 1}. ${x}`)
    .join('\n');
}

function sprachText(data: any) {
  if (data.sprache === 'English') return 'American English';
  return data.sprache !== 'Hochdeutsch'
    ? 'Zürichdeutsch (Mundart, so geschrieben wie man es spricht, ohne ß)'
    : 'Hochdeutsch (Schweizer Schreibweise ohne ß)';
}

async function askJson(prompt: string, maxTokens = 16000): Promise<any> {
  const client = new Anthropic({ apiKey: env('ANTHROPIC_API_KEY') });
  let letzte = '';
  // bis zu drei Versuche: lange Drehbücher brauchen Platz, und ab und zu kommt keine saubere Antwort
  for (let versuch = 1; versuch <= 3; versuch++) {
    const res = await client.messages
      .stream({ model: env('ANTHROPIC_MODEL', 'claude-sonnet-5-5'), max_tokens: maxTokens, messages: [{ role: 'user', content: prompt }] })
      .finalMessage();
    const raw = res.content.map((c: any) => (c.type === 'text' ? c.text : '')).join('');
    const a = raw.indexOf('{');
    const b = raw.lastIndexOf('}');
    if (a >= 0 && b > a) {
      try {
        return JSON.parse(raw.slice(a, b + 1));
      } catch {
        // unvollständiges JSON, nochmals versuchen
      }
    }
    letzte = `Antwort ohne gültiges JSON (Versuch ${versuch}, Abbruchgrund ${res.stop_reason}, ${raw.length} Zeichen)`;
    console.error(letzte);
  }
  throw new Error(letzte);
}

// Namen und Kosenamen, die der Mundart Übersetzer als normale Wörter lesen würde (Kueche wird zu Chuchi).
// Liefert eine Schreibweise, die in Zürichdeutsch richtig klingt, z.B. {"Kueche": "Chueche"}.
export async function namenAussprache(data: any, texte: string[]): Promise<Record<string, string>> {
  const j = await askJson(`Ein Erzähltext wird von einer KI automatisch von Hochdeutsch in Zürichdeutsch übersetzt und gesprochen.
Dabei werden Namen und Kosenamen, die wie hochdeutsche Wörter aussehen, fälschlich mitübersetzt. Beispiel: der Kosename "Kueche" wird als "Küche" gelesen und als "Chuchi" gesprochen.
Schenkende Person(en): ${data?.a ?? ''}. Beschenkte Person(en): ${data?.b ?? ''}.
Text: ${texte.join(' ')}
Finde alle Namen und Kosenamen von Personen und Tieren im Text, bei denen das passieren könnte. Gib für jeden eine Schreibweise, die die Übersetzungs KI unverändert lässt und die in Zürichdeutsch richtig klingt. Ein Kosename, der ein Mundartwort ist, kommt in Mundart Schreibweise (Kueche wird Chueche, Schätzeli bleibt Schätzeli). Normale Vornamen wie Anna, Selina oder Marco gehören nicht in die Liste.
Antworte nur mit JSON, Schlüssel genau wie im Text geschrieben: {"namen": {"Kueche": "Chueche"}} oder {"namen": {}}`, 2000);
  const n = j?.namen && typeof j.namen === 'object' ? j.namen : {};
  return Object.fromEntries(Object.entries(n).filter(([k, v]) => typeof v === 'string' && k.trim() && v.trim() && k !== v)) as Record<string, string>;
}

// Einzelne Szene nach einem Hinweis aus dem Kontrollzentrum verbessern (Bild und Bewegung, englisch für die Bild und Video KI)
export async function szeneVerbessern(szene: any, hinweis: string): Promise<{ bild: string; bewegung: string }> {
  const j = await askJson(`Eine Szene aus einem animierten Geschenkfilm ist misslungen. Schreibe Bildbeschreibung und Bewegung neu, so dass der Fehler nicht mehr passieren kann.
Bisher:
bild: ${szene.bild}
bewegung: ${szene.bewegung}
Erzähltext dieser Szene: ${szene.text}
Figuren in der Szene: ${(szene.wer ?? []).join(', ')}
Was nicht stimmt: ${hinweis}
Regeln: Englisch. Die Figuren bleiben an ihrem Platz (niemand geht, läuft oder trägt etwas an einen anderen Ort). Einfache, ruhige, natürliche Bewegungen, freundliche Gesichter, keine herausgestreckte Zunge, keine Grimassen. Das Bild passt weiterhin zum Erzähltext. Bewegung endet mit einer langsamen Kamerabewegung.
Antworte nur mit JSON: {"bild": "...", "bewegung": "..."}`, 3000);
  return { bild: String(j?.bild || szene.bild), bewegung: String(j?.bewegung || szene.bewegung) };
}

// Satz kürzen, wenn er gesprochen nicht in eine Szene passt
export async function kuerzer(text: string, sekunden: number, data: any): Promise<string> {
  const ziel = Math.max(6, Math.round(text.split(/\s+/).length * (8.5 / sekunden)) - 1);
  const j = await askJson(`Dieser Erzählsatz aus einem persönlichen Geschenkfilm dauert gesprochen ${sekunden.toFixed(1)} Sekunden, darf aber höchstens 9 Sekunden dauern.
Schreibe ihn kürzer, mit höchstens ${ziel} Wörtern. Inhalt, Namen und Gefühl bleiben, Nebensachen fallen weg. Es muss ein ganzer, natürlicher Satz bleiben, keine Stichworte, und Namen werden nie getrennt oder verändert. ${data?.sprache === 'English' ? 'Same language: English.' : 'Schreibe Hochdeutsch in Schweizer Schreibweise (ohne ß), genau wie der Originalsatz, auf keinen Fall Mundart: der Satz wird danach automatisch übersetzt.'} Keine Jahreszahlen ausschreiben, keine Bindestriche.
Satz: ${text}
Antworte nur mit JSON: {"text": "..."}`, 400);
  const t = String(j?.text ?? '').trim();
  return t && t.length < text.length ? t : text;
}

// Liedtext für den Abspann
export async function writeSong(data: any, script: Script): Promise<{ style: string; lyrics: string }> {
  const j = await askJson(`Schreibe ein kurzes, fröhlich berührendes Lied für den Abspann eines persönlichen Geschenkfilms.
Sprache: ${sprachText(data)}. Anlass: ${data.anlass}. Für: ${data.b}. Von: ${data.a}.
Filmtitel: ${script.titel}. Die Geschichte in Stichworten: ${script.szenen.map((s) => s.text).join(' ')}
Aufbau: [verse] 4 Zeilen, [chorus] 4 Zeilen, [verse] 4 Zeilen, [chorus] 4 Zeilen. Einfache Reime, Namen erwähnen, keine Gedankenstriche.
"style" beschreibt auf Englisch Musikstil, Tempo und Stimme in einem Satz. Orientiere dich an: ${regieFuer(data).regie.musik}.
Antworte nur mit JSON: {"style":"","lyrics":""} und markiere die Teile im Text mit [verse] und [chorus].`);
  return { style: String(j.style), lyrics: String(j.lyrics) };
}

// Geschichte für das Hörspiel (Kinderfilme), rund 10 Minuten
export async function writeStory(data: any, script: Script): Promise<string[]> {
  const j = await askJson(`Schreibe eine Gutenachtgeschichte für ein Hörspiel von rund 10 Minuten, rund 1300 Wörter.
Sprache: ${data.sprache === 'English' ? 'American English' : 'Hochdeutsch (Schweizer Schreibweise ohne ß)'}, kurze, gut vorlesbare Sätze. Hauptfigur: ${data.b}. Erzählt für: ${data.fuer}. Welt: ${data.welt || 'frei'}.
Sie baut auf diesem Film auf: ${script.titel}. ${script.szenen.map((s) => s.text).join(' ')}
Was das Kind mag und kann:
${antworten(data)}
Warm, spannend, aber nicht gruselig, ruhiges Ende zum Einschlafen. Keine Gedankenstriche. Keine bekannten Figuren oder Marken.
Teile die Geschichte in Absätze von höchstens 60 Wörtern.
Antworte nur mit JSON: {"absaetze":["",""]}`, 8000);
  return (j.absaetze ?? []).map(String).filter(Boolean);
}
