// Einfache Bremse gegen Missbrauch pro Adresse und Serverinstanz
const buckets = new Map<string, number[]>();
export function limited(key: string, max: number, windowMs = 3600_000) {
  const now = Date.now();
  const list = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  buckets.set(key, list);
  return list.length > max;
}
export const ipOf = (req: Request) => req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unbekannt';

// Hochgeladene Fotos liegen unter uploads/<24 Zeichen>/<Nummer>.jpg
export const UPLOAD_PATH = /^uploads\/[a-f0-9]{24}\/[0-7]\.jpg$/;
