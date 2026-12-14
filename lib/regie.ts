// Regiebücher: feste Qualitätsvorgaben pro Anlass.
// Claude füllt nur die persönlichen Details ein, Ablauf, Bildsprache, Kamera und Ton sind vorgegeben.
// Neue Erkenntnisse aus geprüften Filmen gehören hier hinein, nicht in den Prompt.

export type Akt = { name: string; anteil: number; ziel: string };
export type Regie = {
  ton: string;
  akte: Akt[];
  bildwelt: string; // Englisch, für die Bild KI
  pflicht: string[]; // Schlüsselbilder, die immer vorkommen
  musik: string; // Englisch, Stil für das Lied
  verboten?: string[];
};

const GRUPPE: Record<string, string> = {
  Valentinstag: 'liebe', Jahrestag: 'liebe', Liebeserklärung: 'liebe', Heiratsantrag: 'liebe', Hochzeit: 'liebe', Hochzeitstag: 'liebe',
  Geburtstag: 'familie', Geburt: 'familie', Taufe: 'familie', Muttertag: 'familie', Vatertag: 'familie', Grosseltern: 'familie',
  Pensionierung: 'station', Lehrabschluss: 'station', Matura: 'station', 'Neues Zuhause': 'station', 'Neuer Job': 'station',
  Dankeschön: 'dank', Abschied: 'dank', 'In Erinnerung': 'dank', 'Gute Besserung': 'dank',
  Weihnachten: 'fest', Ostern: 'fest', Silvester: 'fest', 'Einfach so': 'fest',
};

const BASIS: Record<string, Regie> = {
  liebe: {
    ton: 'zärtlich, warm, mit leisem Humor, wie ein Liebesbrief, den man laut vorliest',
    akte: [
      { name: 'Wie alles begann', anteil: 0.25, ziel: 'der konkrete Ort und Moment des Kennenlernens' },
      { name: 'Der Funke', anteil: 0.2, ziel: 'der Moment, in dem aus Bekanntschaft mehr wurde, das ist die Wendung des Films' },
      { name: 'Unsere Welt', anteil: 0.35, ziel: 'die gemeinsamen Erlebnisse und Eigenheiten aus den Antworten, jede Szene ein anderes Detail' },
      { name: 'Liebeserklärung', anteil: 0.2, ziel: 'heute, ein Detail vom Anfang kehrt zurück, Umarmung oder Kuss im Finale' },
    ],
    bildwelt: 'warm golden hour and soft evening light, rose, peach and warm amber palette, gentle bokeh, romantic but not kitschy',
    pflicht: ['the place where they met', 'a close two shot of the couple looking at each other', 'a final embrace at sunset or under evening lights'],
    musik: 'warm romantic acoustic pop ballad, gentle piano and guitar, heartfelt duet feeling',
  },
  familie: {
    ton: 'herzlich, liebevoll und verschmitzt, wie eine Geschichte, die man sich am Familientisch erzählt',
    akte: [
      { name: 'Das ist unser Mensch', anteil: 0.25, ziel: 'die beschenkte Person in einer typischen Situation, an der man sie sofort erkennt' },
      { name: 'Was wir zusammen lieben', anteil: 0.35, ziel: 'die gemeinsamen Unternehmungen aus den Antworten' },
      { name: 'Die Familiengeschichte', anteil: 0.2, ziel: 'die Anekdote aus den Antworten als kleine Szene mit Pointe, das ist die Wendung' },
      { name: 'Danke, dass es dich gibt', anteil: 0.2, ziel: 'alle zusammen, warmes Finale, ein Detail vom Anfang kehrt zurück' },
    ],
    bildwelt: 'cozy warm daylight, soft orange and honey tones, homely lived-in places, playful details in the background',
    pflicht: ['the honored person in a typical everyday moment', 'the whole family together laughing', 'a warm group hug in the finale'],
    musik: 'cheerful warm folk pop, acoustic guitar and light percussion, feel-good family song',
  },
  station: {
    ton: 'stolz, aufmunternd und mit einem Augenzwinkern, wie eine gute Festrede',
    akte: [
      { name: 'Der Weg', anteil: 0.3, ziel: 'woher die Person kommt, die Mühen und kleinen Pannen unterwegs' },
      { name: 'Geschafft', anteil: 0.25, ziel: 'der grosse Moment des Erfolgs, das ist die Wendung' },
      { name: 'Was jetzt kommt', anteil: 0.3, ziel: 'die Vorfreude aus den Antworten, als bildhafte Zukunftsszenen' },
      { name: 'Hoch die Gläser', anteil: 0.15, ziel: 'Feier mit den Menschen, die dazugehören' },
    ],
    bildwelt: 'bright optimistic light, fresh blue and sunny yellow palette, sense of open horizon and new beginnings',
    pflicht: ['the person at a milestone moment, proud and relieved', 'a look towards an open horizon', 'a celebration with confetti or raised glasses'],
    musik: 'uplifting indie pop, driving beat, bright synths and claps, triumphant chorus',
  },
  dank: {
    ton: 'aufrichtig, ruhig und warm, ohne Pathos, mit kleinen hellen Momenten',
    akte: [
      { name: 'Was uns verbindet', anteil: 0.3, ziel: 'die gemeinsame Geschichte, konkret aus den Antworten' },
      { name: 'Der Moment', anteil: 0.3, ziel: 'die Erinnerung, die der Film festhalten soll, ausführlich, das ist das Herz des Films' },
      { name: 'Was bleibt', anteil: 0.4, ziel: 'Dank oder gute Wünsche, ruhiges, helles Finale' },
    ],
    bildwelt: 'soft natural light, calm green and warm cream palette, gentle and peaceful atmosphere',
    pflicht: ['the two of them sharing a quiet moment together', 'a symbolic image of what connects them', 'a calm bright final image'],
    musik: 'gentle heartfelt acoustic song, soft piano and strings, sincere and hopeful',
  },
  fest: {
    ton: 'festlich, verspielt und herzlich, mit viel Wärme und kleinen Pointen',
    akte: [
      { name: 'Die Vorfreude', anteil: 0.25, ziel: 'die Stimmung des Fests und die beschenkte Person mittendrin' },
      { name: 'Unser Jahr', anteil: 0.35, ziel: 'die Momente aus den Antworten als kleine Szenen' },
      { name: 'Die Überraschung', anteil: 0.2, ziel: 'eine verspielte Wendung oder Überraschung' },
      { name: 'Das Fest', anteil: 0.2, ziel: 'alle zusammen feiern, warmes Finale' },
    ],
    bildwelt: 'festive warm lighting, rich colors, sparkling lights, joyful seasonal decorations',
    pflicht: ['the festive setting full of lights', 'a playful surprise moment', 'everyone celebrating together in the finale'],
    musik: 'joyful festive pop with bells and warm strings, singalong chorus',
  },
};

// Einzelne Anlässe mit eigenem Regiebuch. Alles, was hier fehlt, kommt aus der Gruppe.
const ANLASS: Record<string, Partial<Regie>> = {
  Valentinstag: {
    bildwelt: 'warm evening and golden hour light, rose, red and peach palette, fairy lights and soft bokeh, a few subtle heart shaped details hidden in the scene',
    pflicht: ['the place where they met, with the exact detail from the answers', 'the moment the spark happened', 'a final embrace under warm lights with a subtle heart detail'],
  },
  Hochzeit: {
    ton: 'feierlich, glücklich und humorvoll, wie die schönste Rede am Hochzeitsfest',
    akte: [
      { name: 'Zwei Wege', anteil: 0.2, ziel: 'die beiden vor dem Kennenlernen oder beim Kennenlernen' },
      { name: 'Gemeinsam', anteil: 0.35, ziel: 'die gemeinsamen Erlebnisse aus den Antworten' },
      { name: 'Die Frage', anteil: 0.15, ziel: 'Antrag oder Entscheidung, das ist die Wendung' },
      { name: 'Der grosse Tag', anteil: 0.3, ziel: 'Hochzeit, Tanz, Gäste, ein Detail vom Anfang kehrt zurück' },
    ],
    bildwelt: 'bright elegant celebration light, ivory, blush and gold palette, flowers and string lights',
    pflicht: ['the couple at the moment they met', 'the proposal or yes moment', 'the first dance in the finale'],
    musik: 'romantic wedding pop ballad, piano and strings building to a joyful chorus',
  },
  Muttertag: {
    ton: 'dankbar, zärtlich und humorvoll, aus Sicht der Kinder erzählt',
    pflicht: ['the mother in a typical caring everyday moment', 'a funny family chaos moment that she handles', 'children hugging their mother in the finale'],
    bildwelt: 'soft spring morning light, pastel pink, lilac and fresh green, flowers in the scene',
  },
  Vatertag: {
    ton: 'dankbar, verschmitzt und herzlich, aus Sicht der Kinder erzählt',
    pflicht: ['the father in a typical everyday moment', 'a funny father moment from the answers', 'children and father together in the finale'],
  },
  Abschied: {
    ton: 'herzlich, dankbar und leicht wehmütig, aber hoffnungsvoll, nie traurig oder schwer',
    bildwelt: 'warm late afternoon light, calm amber and soft blue palette, open roads, horizons and paths',
    pflicht: ['the two of them in their shared place', 'the memory from the answers', 'a waving goodbye towards a bright horizon'],
  },
  'In Erinnerung': {
    ton: 'liebevoll, ruhig und tröstend, feiert das Leben der Person, keine Trauerbilder, kein Tod, keine Krankheit',
    akte: [
      { name: 'So war sie, so war er', anteil: 0.35, ziel: 'die Person, wie man sie kannte, lebendig und typisch' },
      { name: 'Unsere Erinnerung', anteil: 0.35, ziel: 'die Erinnerung aus den Antworten' },
      { name: 'Was bleibt', anteil: 0.3, ziel: 'ruhiges, helles Bild, die Person lächelt, Dankbarkeit' },
    ],
    bildwelt: 'gentle soft light, warm cream, sage green and soft gold palette, peaceful and comforting',
    pflicht: ['the person smiling in a typical moment of their life', 'the shared memory', 'a peaceful bright landscape with warm light in the finale'],
    musik: 'gentle comforting acoustic song, soft piano, warm and peaceful',
    verboten: ['Tod', 'Sterben', 'Grab', 'Friedhof', 'Krankheit', 'Spital'],
  },
  'Gute Besserung': {
    ton: 'aufmunternd, lustig und herzlich, keine Spitalbilder, sondern Vorfreude auf gesunde Tage',
    pflicht: ['the person cozy at home with tea and blankets, smiling', 'a funny cheer up moment', 'the person healthy and active again in the finale'],
    verboten: ['Spital', 'Krankheit', 'Schmerzen'],
  },
  Weihnachten: {
    bildwelt: 'cozy winter evening, snow outside, warm candle and fairy light glow, red, gold and pine green palette',
    pflicht: ['a snowy village or home with glowing windows', 'decorating the tree or baking together', 'everyone around the glowing tree in the finale'],
    musik: 'warm Christmas pop song with sleigh bells, piano and strings, cozy singalong chorus',
  },
  Silvester: {
    ton: 'fröhlich, verschmitzt und ein bisschen rührend, wie ein Jahresrückblick unter Freunden, den man zusammen anschaut',
    akte: [
      { name: 'Unser Jahr beginnt', anteil: 0.15, ziel: 'Start ins Jahr, die Figuren in ihrem Alltag' },
      { name: 'Die schönsten Momente', anteil: 0.35, ziel: 'die Höhepunkte aus den Antworten, jede Szene ein Moment, in zeitlicher Reihenfolge' },
      { name: 'Der verrückteste Moment', anteil: 0.15, ziel: 'die lustige Anekdote als kleine Szene mit Pointe, das ist die Wendung' },
      { name: 'Was wir geschafft haben', anteil: 0.15, ziel: 'Erfolge und Neuanfänge aus den Antworten' },
      { name: 'Prosit Neujahr', anteil: 0.2, ziel: 'alle zusammen um Mitternacht, Feuerwerk, die Wünsche fürs neue Jahr, ein Detail vom Anfang kehrt zurück' },
    ],
    bildwelt: 'each moment in its own season and place, warm nostalgic light like a photo album coming alive, finale at night with colorful fireworks, gold and midnight blue palette',
    pflicht: ['the most beautiful moment of the year from the answers', 'the funniest moment of the year as a comic scene', 'everyone together at midnight under fireworks toasting'],
    musik: 'upbeat nostalgic pop with warm piano and a celebratory build, year in review feeling, joyful and a little emotional',
  },
  Geburtstag: {
    pflicht: ['the birthday person in a typical moment', 'a surprise party moment', 'blowing out candles on a cake in the finale'],
  },
};

// Kinderfilme: eigene Dramaturgie als Abenteuer in der gewählten Welt
const KIND: Partial<Regie> = {
  ton: 'abenteuerlich, lustig und mutmachend, kindgerecht, nie gruselig, das Kind ist der Held',
  akte: [
    { name: 'Der Ruf', anteil: 0.2, ziel: 'das Kind in seiner Welt, etwas Besonderes passiert' },
    { name: 'Das Abenteuer', anteil: 0.35, ziel: 'das Kind nutzt seine Stärken aus den Antworten' },
    { name: 'Das Hindernis', anteil: 0.2, ziel: 'ein kleines Problem, das das Kind mit Mut und Witz löst, das ist die Wendung' },
    { name: 'Das grosse Fest', anteil: 0.25, ziel: 'Feier zu Ehren des Kindes, passend zum Anlass' },
  ],
  bildwelt: 'vibrant colorful storybook adventure lighting, saturated friendly colors, magical sparkles',
  musik: 'playful upbeat children song, bouncy rhythm, glockenspiel and ukulele, easy singalong',
};

export function regieFuer(data: any): { gruppe: string; regie: Regie } {
  const gruppe = GRUPPE[data.anlass] ?? 'fest';
  let regie: Regie = { ...BASIS[gruppe], ...(ANLASS[data.anlass] ?? {}) } as Regie;
  if (data.fuer === 'Meinem Kind') regie = { ...regie, ...KIND } as Regie;
  return { gruppe, regie };
}

// Verteilt n Szenen auf die Akte, jeder Akt bekommt mindestens eine Szene
export function szenenProAkt(akte: Akt[], n: number): number[] {
  const roh = akte.map((a) => Math.max(1, Math.round(a.anteil * n)));
  let diff = n - roh.reduce((s, x) => s + x, 0);
  let i = roh.length - 1;
  while (diff !== 0 && i >= 0) {
    if (diff > 0) { roh[i]++; diff--; }
    else if (roh[i] > 1) { roh[i]--; diff++; }
    else i--;
    if (i < 0) i = roh.length - 1;
  }
  return roh;
}

// Kamera im Wechsel, damit der Film lebendig wirkt und Köpfe nie abgeschnitten sind
export const KAMERA = [
  'wide establishing shot, characters small but complete in the scene',
  'medium shot from the knees up, full heads with headroom',
  'medium close two shot, both faces fully visible with headroom',
  'medium wide shot, characters in action, full bodies visible',
];

export const FLOSKELN = [
  'wie im Märchen', 'für immer und ewig', 'unvergesslich', 'unvergessliche Momente', 'ein ganz besonderer Mensch',
  'die Zeit steht still', 'Schmetterlinge im Bauch', 'auf Wolke sieben', 'Seelenverwandte', 'Liebe auf den ersten Blick',
  'das Beste kommt noch', 'Herz aus Gold', 'jeder Moment zählt', 'magisch', 'perfekt',
];

export const CHECKLISTE = [
  'Jede Szene enthält mindestens ein konkretes Detail aus den Antworten des Kunden (Ort, Tätigkeit, Eigenheit, Zitat).',
  'Jedes Detail aus den Antworten kommt mindestens einmal vor. Nichts Wichtiges fehlt.',
  'Keine erfundenen Fakten über die Personen.',
  'Der Erzähltext beschreibt nicht, was man im Bild ohnehin sieht, sondern ergänzt Gefühl, Gedanke oder Pointe.',
  'Der Film hat eine klare Wendung im dafür vorgesehenen Akt.',
  'Das Finale greift ein Detail vom Anfang wieder auf.',
  'Mindestens zwei Szenen haben ein Augenzwinkern oder eine kleine Pointe (ausser der Ton verlangt Ruhe).',
  'Keine Floskel aus der Verbotsliste, keine Wiederholung desselben Worts in aufeinanderfolgenden Szenen.',
  'Kein Gedankenstrich, kein Bindestrich als Satzzeichen.',
  'Höchstens 11 Wörter Erzähltext pro Szene, damit der Erzähler ruhig und mit Pausen sprechen kann. Gut sprechbar, natürliche Sätze.',
  'Die Pflichtbilder kommen alle vor.',
  'Jede Szene hat einen anderen Ort oder eine andere Tätigkeit als die vorherige.',
  'Jedes Bild beschreibt genau eine klare Handlung, die man in 5 Sekunden versteht.',
];

// Musterbeispiele, an denen sich Stil und Dichte orientieren (fiktive Personen).
// Pro Art ein Beispiel, damit ein Kinderfilm nicht wie ein Liebesfilm klingt.
const MUSTER_LIEBE = `Beispiel (Valentinstag, fiktiv: Lena und Marco, kennengelernt im Kletterkurs, er hat sie mit selbstgebackenem Zopf erobert, Lieblingsmoment: gemeinsamer Sonnenaufgang auf dem Pilatus):
{"titel":"Am selben Seil","szenen":[
{"text":"Kletterhalle Luzern, Anfängerkurs. Marco hängt mehr im Seil als an der Wand.","bild":"wide establishing shot, indoor climbing gym with colorful holds, a young man dangling awkwardly in the rope while a young woman belays him and laughs, warm indoor light"},
{"text":"Lena hält ihn fest. Und irgendwie hat sie nie wieder losgelassen.","bild":"medium close two shot, the young woman holding the rope looking up, the man smiling down at her, both faces fully visible"},
{"text":"Sein Trick: ein Zopf, selber gebacken. Etwas schief. Aber unwiderstehlich.","bild":"medium shot, the man proudly presenting a slightly lopsided braided bread at her door, she tries not to laugh"},
{"text":"Seither teilen sie alles. Sogar den letzten Rest vom Zopf.","bild":"medium wide shot, the couple at a kitchen table on a sunday morning sharing bread and coffee, golden morning light"},
{"text":"Um vier am Morgen auf dem Pilatus. Müde Augen, warme Hände, ein Himmel nur für sie.","bild":"wide shot, the couple wrapped in one blanket on a mountain top at sunrise, pink and orange sky"},
{"text":"Und wenn es mal wackelt, weiss Marco: Lena hält das Seil.","bild":"medium close two shot, the couple embracing at sunset on the mountain, a small heart shaped cloud in the sky"}
]}`;

const MUSTER_KIND = `Beispiel (Geburtstag, Kinderfilm, fiktiv: Noah wird 6, liebt Dinosaurier und Schoggiglace, rennt schneller als alle, Kuscheltier Hase Hoppel, hat ein bisschen Angst im Dunkeln, Welt: Zauberwald mit Tieren):
{"titel":"Noah und der Dino im Zauberwald","szenen":[
{"text":"Am Morgen von seinem sechsten Geburtstag findet Noah eine leuchtende Feder unter dem Kissen.","bild":"medium shot, a small boy in dinosaur pajamas sitting up in bed holding a glowing feather, his plush bunny next to him, soft morning light"},
{"text":"Hoppel flüstert: Komm mit! Im Zauberwald wartet jemand auf dich.","bild":"wide establishing shot, the boy and his plush bunny, now alive, stepping into a magical forest with glowing mushrooms and friendly animals"},
{"text":"Ein kleiner Dino hat sein Ei verloren. Und nur einer ist schnell genug.","bild":"medium wide shot, the boy sprinting through the forest after a rolling dinosaur egg, a baby dinosaur cheering, full bodies visible"},
{"text":"Dann wird es dunkel. Noah atmet tief durch und hält Hoppel ganz fest.","bild":"medium shot, the boy at the entrance of a dark cave holding his bunny, small fireflies appearing around him, his face brave and fully visible"},
{"text":"Die Glühwürmchen zeigen ihm den Weg. Mut ist, wenn man trotzdem geht.","bild":"wide shot, the boy walking through the cave lit by hundreds of fireflies, finding the egg in a nest of moss"},
{"text":"Zur Belohnung: das grösste Schoggiglace des Zauberwalds. Happy Birthday, Noah!","bild":"medium wide shot, forest animals and the baby dinosaur celebrating the boy with a giant chocolate ice cream cake with six candles, confetti of leaves"}
]}`;

const MUSTER_FAMILIE = `Beispiel (Muttertag, fiktiv: Mama Sandra, sagt bei jedem Wetter «Es chunnt guet», trinkt Kaffee nur aus der blauen Tasse, Familienanekdote: hat den Weihnachtsbraten vergessen und Rösti für zwölf gezaubert):
{"titel":"Es chunnt guet, Mama","szenen":[
{"text":"Sechs Uhr früh. Die Welt schläft noch, Mama hat schon drei Dinge erledigt.","bild":"medium shot, a mother in a cozy kitchen at dawn packing lunch boxes, holding a blue coffee mug, soft morning light"},
{"text":"Ihr Treibstoff: Kaffee. Aber nur aus der blauen Tasse. Andere Tassen funktionieren nicht.","bild":"medium close shot, the mother protectively holding her blue mug while a child offers a different mug, she shakes her head smiling"},
{"text":"Hausaufgaben, Fussballschuhe, verlorene Schlüssel. Und immer derselbe Satz: Es chunnt guet.","bild":"medium wide shot, playful family chaos in the hallway, the mother calmly handing out shoes and keys, full bodies visible"},
{"text":"An Weihnachten hat Mama den Braten vergessen. Und dann Rösti für zwölf gemacht. Legendär.","bild":"wide shot, a festive table with twelve happy guests and a huge pan of rösti, the mother proudly serving, warm candle light"},
{"text":"Heute ist es andersrum. Heute sagen wir es dir.","bild":"medium shot, the children bringing the mother breakfast in bed, the blue mug on the tray"},
{"text":"Danke, Mama. Mit dir chunnt wirklich alles guet.","bild":"medium close shot, the whole family hugging the mother in the garden, flowers around, everyone's faces fully visible"}
]}`;

const MUSTER_DANK = `Beispiel (Abschied, fiktiv: Kollegin Petra verlässt nach 12 Jahren das Team, war die gute Seele, brachte jeden Freitag Gipfeli, gemeinsame Erinnerung: die Teamreise nach Hamburg, als alle den Zug verpassten):
{"titel":"Freitag ohne Gipfeli","szenen":[
{"text":"Zwölf Jahre lang hat jeder Freitag nach frischen Gipfeli gerochen.","bild":"medium shot, a cheerful woman entering an office with a big paper bag of croissants, colleagues looking up happily, warm morning light"},
{"text":"Petra hat immer gewusst, wer einen Kaffee braucht. Noch bevor man es selber gemerkt hat.","bild":"medium close shot, the woman placing a coffee cup on a tired colleague's desk with a wink"},
{"text":"Teamreise nach Hamburg. Alle haben den Zug verpasst. Nur Petra hat einen Plan B gehabt.","bild":"wide shot, a group of colleagues on a train platform watching a train leave, the woman holding up a map with a confident smile"},
{"text":"Sie hat uns zusammengehalten. Leise, zuverlässig, jeden Tag.","bild":"medium wide shot, the team laughing together around a table, the woman in the middle, soft evening light"},
{"text":"Jetzt beginnt dein nächstes Kapitel. Wir sind ein bisschen neidisch.","bild":"wide shot, the woman walking towards a bright open horizon on a country road, looking back and smiling"},
{"text":"Danke, Petra. Die Gipfeli holen wir jetzt selbst. Versprochen.","bild":"medium shot, the team waving goodbye, holding a paper bag of croissants and a big thank you card, everyone's faces fully visible"}
]}`;

export function musterFuer(data: any, gruppe: string): string {
  if (data.fuer === 'Meinem Kind') return MUSTER_KIND;
  if (gruppe === 'liebe') return MUSTER_LIEBE;
  if (gruppe === 'dank' || gruppe === 'station') return MUSTER_DANK;
  return MUSTER_FAMILIE;
}

// Motiv für das Filmplakat, Englisch für die Bild KI
const POSE: Record<string, string> = {
  liebe: 'the couple in a warm loving pose, foreheads close, looking happy',
  familie: 'the family together in a joyful group pose, laughing',
  station: 'the main character proud and confident in the front, friends cheering behind',
  dank: 'the characters side by side, smiling warmly, a calm and heartfelt mood',
  fest: 'the characters together in a festive joyful pose',
};
export function posterMotiv(data: any): string {
  const { gruppe, regie } = regieFuer(data);
  const kind = data.fuer === 'Meinem Kind';
  const pose = kind
    ? `the child as the brave hero of an adventure${data.welt ? ` in this world: ${data.welt}` : ''}, heroic and playful pose`
    : POSE[gruppe] ?? POSE.fest;
  return `${pose}. Setting and mood for the occasion "${data.anlass}": ${regie.bildwelt}`;
}
