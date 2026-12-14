// Preise und Produktdaten. Die Preise werden immer auf dem Server berechnet,
// nie aus dem Browser übernommen.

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

export const SCENE_SECONDS = 5;

export function env(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v === undefined || v === '') throw new Error(`Umgebungsvariable ${name} fehlt`);
  return v;
}

// Hauptadresse der Website. Die alte Vercel Adresse wird auf die eigene Domain umgebogen,
// damit Links in Mails und bei Stripe immer auf misfilmli.ch zeigen.
export const siteUrl = () => {
  const u = env('SITE_URL', 'http://localhost:3000').replace(/\/$/, '');
  return /\.vercel\.app$/.test(u) ? 'https://www.misfilmli.ch' : u;
};
export const testMode = () => process.env.TEST_MODE === 'true';
export const requireReview = () => process.env.REQUIRE_REVIEW !== 'false';

export function priceOf(data: any): { total: number; lines: { title: string; chf: number }[] } {
  const len = LENGTHS[data?.laenge] ?? LENGTHS['3:00'];
  const kid = data?.fuer === 'Meinem Kind';
  const lines = [{ title: `Film ${data?.laenge ?? '3:00'} Minuten`, chf: len.chf }];
  for (const [k, on] of Object.entries(data?.x ?? {})) {
    if (!on || !EXTRAS[k]) continue;
    if (k === 'hoer' && !kid) continue;
    if (k === 'brief' && kid) continue;
    if (k === 'person') {
      const n = Math.min(6, Math.max(1, Math.round(Number(data?.personen) || 1)));
      lines.push({ title: `Weitere Personen im Film (${n})`, chf: EXTRAS.person.chf * n });
      continue;
    }
    lines.push({ title: EXTRAS[k].title, chf: EXTRAS[k].chf });
  }
  return { total: lines.reduce((a, b) => a + b.chf, 0), lines };
}

export function sceneCount(data: any): number {
  if (testMode()) return 4;
  const len = LENGTHS[data?.laenge] ?? LENGTHS['3:00'];
  return Math.round(len.seconds / SCENE_SECONDS) - 1; // eine Szene Platz für die Widmung
}

// Extras, die nach der Lieferung noch dazugekauft werden können.
// Brief und weitere Personen brauchen einen neuen Film und sind darum nicht dabei.
export const NACHKAUF = ['lied', 'buch', 'hoer'] as const;
export const NACHKAUF_TEXT: Record<string, string> = {
  lied: 'Ein Lied über eure Geschichte. Wir schneiden es in den Abspann eures Films und du bekommst es als MP3 dazu.',
  buch: 'Eure Geschichte als illustriertes Buch mit den Bildern aus eurem Film, als PDF zum Ausdrucken.',
  hoer: 'Die Geschichte als Hörspiel zum Einschlafen, rund 10 Minuten, mit dem Erzähler aus dem Film.',
};
export function nachkaufOptionen(o: any): string[] {
  if (o?.status !== 'delivered') return [];
  const p = o.pipeline ?? {};
  const kid = o.data?.fuer === 'Meinem Kind';
  return NACHKAUF.filter((k) => (k === 'lied' ? !p.song : k === 'buch' ? !p.book && p.images?.length : kid && !p.hoer));
}
