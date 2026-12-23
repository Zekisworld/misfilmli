// Preise und Produktdaten. Die Preise werden immer auf dem Server berechnet,
// nie aus dem Browser übernommen.
import { SITES, type Site } from './site';

export const LENGTHS: Record<string, { chf: number; seconds: number }> = {
  '1:30': { chf: 59, seconds: 90 },
  '2:00': { chf: 79, seconds: 120 },
  '3:00': { chf: 89, seconds: 180 },
};

export const EXTRAS: Record<string, { chf: number; title: string }> = {
  brief: { chf: 12, title: 'Dein Brief, im Film vorgelesen' },
  lied: { chf: 25, title: 'Euer eigenes Lied im Abspann' },
  buch: { chf: 15, title: 'Bilderbuch als PDF' },
  hoer: { chf: 15, title: 'Hörspiel zum Kinderfilm' },
  person: { chf: 5, title: 'Weitere Personen im Film' },
};

// Englischer Auftritt (USD, in Cents)
export const LENGTHS_EN: Record<string, number> = { '1:30': 4990, '2:00': 5990, '3:00': 6990 };
export const EXTRAS_EN: Record<string, { cents: number; title: string }> = {
  brief: { cents: 990, title: 'Your letter, read in the movie' },
  lied: { cents: 2490, title: 'Your own song in the end credits' },
  buch: { cents: 1490, title: 'Picture book as a PDF' },
  hoer: { cents: 1290, title: 'Bedtime audio story' },
  person: { cents: 500, title: 'Extra characters in the movie' },
};

// Preis eines Extras im Auftritt, in Rappen bzw. Cents
export function extraPrice(site: Site, k: string): { cents: number; title: string } {
  return site === 'en' ? EXTRAS_EN[k] : { cents: EXTRAS[k].chf * 100, title: EXTRAS[k].title };
}

export const SCENE_SECONDS = 5;

export function env(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v === undefined || v === '') throw new Error(`Umgebungsvariable ${name} fehlt`);
  return v;
}

// Hauptadresse der Website. Die alte Vercel Adresse wird auf die eigene Domain umgebogen,
// damit Links in Mails und bei Stripe immer auf misfilmli.ch zeigen.
export const siteUrl = (o?: any) => {
  if (o?.data?.site === 'en' || o === 'en') return SITES.en.url;
  const u = env('SITE_URL', 'http://localhost:3000').replace(/\/$/, '');
  return /\.vercel\.app$/.test(u) ? SITES.de.url : u;
};
export const testMode = () => process.env.TEST_MODE === 'true';
export const requireReview = () => process.env.REQUIRE_REVIEW !== 'false';

export function priceOf(data: any): { total: number; cents: number; currency: string; lines: { title: string; cents: number }[] } {
  const site: Site = data?.site === 'en' ? 'en' : 'de';
  const laenge = LENGTHS[data?.laenge] ? data.laenge : '3:00';
  const kid = data?.fuer === 'Meinem Kind';
  const lines = [{ title: site === 'en' ? `Your movie, ${laenge} minutes` : `Film ${laenge} Minuten`, cents: site === 'en' ? LENGTHS_EN[laenge] : LENGTHS[laenge].chf * 100 }];
  for (const [k, on] of Object.entries(data?.x ?? {})) {
    if (!on || !EXTRAS[k]) continue;
    if (k === 'hoer' && !kid) continue;
    if (k === 'brief' && kid) continue;
    const x = extraPrice(site, k);
    if (k === 'person') {
      const n = Math.min(6, Math.max(1, Math.round(Number(data?.personen) || 1)));
      lines.push({ title: `${x.title} (${n})`, cents: x.cents * n });
      continue;
    }
    lines.push({ title: x.title, cents: x.cents });
  }
  const cents = lines.reduce((a, b) => a + b.cents, 0);
  return { total: Math.round(cents / 100), cents, currency: SITES[site].currency, lines };
}

// Durchschnittliche Szenenlänge, seit die Szene so lange dauert wie ihr Satz
export const DURCHSCHNITT_SZENE = 6;

export function sceneCount(data: any): number {
  if (testMode()) return 4;
  const len = LENGTHS[data?.laenge] ?? LENGTHS['3:00'];
  // Eine Szene dauert im Schnitt etwa 6 Sekunden (kurze Sätze 5, lange Sätze bis 10). Eine Szene Platz für die Widmung.
  return Math.round(len.seconds / DURCHSCHNITT_SZENE) - 1;
}

// Extras, die nach der Lieferung noch dazugekauft werden können.
// Brief und weitere Personen brauchen einen neuen Film und sind darum nicht dabei.
export const NACHKAUF = ['lied', 'buch', 'hoer'] as const;
export const NACHKAUF_TEXT_EN: Record<string, string> = {
  lied: 'A song about your story. We add it to the end credits of your movie and you get the MP3 too.',
  buch: 'Your story as an illustrated book with the pictures from your movie, as a PDF to print.',
  hoer: 'The story as a bedtime audio story, about 10 minutes, told by the narrator from the movie.',
};
export const NACHKAUF_TEXT: Record<string, string> = {
  lied: 'Ein Lied über eure Geschichte. Wir schneiden es in den Abspann eures Films und du bekommst es als MP3 dazu.',
  buch: 'Eure Geschichte als illustriertes Buch mit den Bildern aus eurem Film, als PDF zum Ausdrucken.',
  hoer: 'Die Geschichte als Hörspiel zum Einschlafen, rund 10 Minuten, mit dem Erzähler aus dem Film.',
};
export function nachkaufOptionen(o: any): string[] {
  if (o?.status !== 'delivered') return [];
  const p = o.pipeline ?? {};
  const kid = o.data?.fuer === 'Meinem Kind';
  return NACHKAUF.filter((k) => (k === 'lied' ? !p.song && !p.cleaned : k === 'buch' ? !p.book && p.images?.length && !p.cleaned : kid && !p.hoer));
}
