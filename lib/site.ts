// Zwei Auftritte in einer App: misfilmli.ch (Deutsch, CHF) und ourmoviegift.com (Englisch, USD).
// Die Domain der Anfrage entscheidet, welcher Auftritt gilt. Jede Bestellung merkt sich ihren Auftritt in data.site.

export type Site = 'de' | 'en';

export const SITES = {
  // pixel: Meta Pixel ID, auch in public/track.js eintragen
  de: { pixel: '1643388967046584', url: 'https://www.misfilmli.ch', currency: 'chf', cur: 'CHF', name: 'misfilmli', mail: 'hallo@misfilmli.ch', from: 'misfilmli <hallo@misfilmli.ch>', methods: ['card', 'twint'] },
  en: { pixel: '', url: 'https://www.ourmoviegift.com', currency: 'usd', cur: '$', name: 'Our Movie Gift', mail: 'hello@ourmoviegift.com', from: 'Our Movie Gift <hello@ourmoviegift.com>', methods: ['card'] },
} as const;

export const siteOfHost = (host?: string | null): Site => (/ourmoviegift\.com$/i.test(String(host ?? '').split(':')[0]) ? 'en' : 'de');
export const siteOfReq = (req: Request): Site => {
  const u = new URL(req.url);
  if (u.searchParams.get('site') === 'en') return 'en'; // für Tests ohne eigene Domain
  return siteOfHost(req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? u.host);
};
export const siteOf = (o: any): Site => (o?.data?.site === 'en' ? 'en' : 'de');

// Betrag schön formatiert, Preise sind in Rappen bzw. Cents gespeichert
export function money(site: Site, cents: number): string {
  if (site === 'en') return `$${(cents / 100).toFixed(2)}`;
  return `CHF ${cents % 100 ? (cents / 100).toFixed(2) : cents / 100}`;
}

// Anlässe und Empfänger bleiben intern auf Deutsch (Regiebücher hängen daran), angezeigt wird auf Englisch
export const ANLASS_EN: Record<string, string> = {
  Valentinstag: "Valentine's Day", Jahrestag: 'Anniversary', 'Liebeserklärung': 'Declaration of love', Heiratsantrag: 'Proposal', Hochzeit: 'Wedding', Hochzeitstag: 'Wedding anniversary',
  Geburtstag: 'Birthday', Geburt: 'New baby', Taufe: 'Baptism', Muttertag: "Mother's Day", Vatertag: "Father's Day", Grosseltern: 'Grandparents',
  Pensionierung: 'Retirement', Matura: 'Graduation', 'Neues Zuhause': 'New home', 'Neuer Job': 'New job',
  'Dankeschön': 'Thank you', Abschied: 'Farewell', 'In Erinnerung': 'In loving memory', 'Gute Besserung': 'Get well soon',
  Weihnachten: 'Christmas', Ostern: 'Easter', Silvester: "New Year's Eve", 'Einfach so': 'Just because',
};
export const FUER_EN: Record<string, string> = {
  'Meiner Partnerin': 'My girlfriend or wife', 'Meinem Partner': 'My boyfriend or husband', 'Meinem Kind': 'My child', 'Meiner Mama': 'My mom', 'Meinem Papa': 'My dad',
  'Meinen Eltern': 'My parents', 'Meinen Grosseltern': 'My grandparents', 'Meiner besten Freundin': 'My best friend (her)', 'Meinem besten Freund': 'My best friend (him)',
  'Einem befreundeten Paar': 'A couple we love', 'Jemand anderem': 'Someone else',
};
export const anlassLabel = (site: Site, a: string) => (site === 'en' ? ANLASS_EN[a] ?? a : a);
