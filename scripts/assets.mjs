// Lädt Bilder für die Website beim Build herunter und verkleinert sie (läuft auf Vercel vor next build).
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
const B = 'https://d8j0ntlcm91z4.cloudfront.net/user_3MdzcxlFl9CrKv3MVTHs61pouoU/';
const ASSETS = {
  'x/brief.jpg': B + 'hf_20261214_153833_4d571f9e-a99a-417a-bc7b-6923b4b2d2ed.png',
  'x/lied.jpg': B + 'hf_20261214_153833_79a524c4-15a6-4cce-893f-f78676425ebd.png',
  'x/buch.jpg': B + 'hf_20261214_153834_6d307d2c-b6e4-4726-af39-89074ef6ae17.png',
  'x/hoer.jpg': B + 'hf_20261214_153833_53cf54eb-fce7-4ba6-ad2a-efb3a095a783.png',
  'x/person.jpg': B + 'hf_20261214_153834_71a2039a-44b3-4325-abdf-0eb4126fb57a.png',
};
let sharp = null;
try { sharp = (await import('sharp')).default; } catch { console.warn('[assets] sharp fehlt, Bilder bleiben gross'); }
mkdirSync('public/x', { recursive: true });
for (const [file, url] of Object.entries(ASSETS)) {
  const out = 'public/' + file;
  if (existsSync(out)) continue;
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    let buf = Buffer.from(await r.arrayBuffer());
    if (sharp) buf = await sharp(buf).resize({ width: 720 }).jpeg({ quality: 80, mozjpeg: true }).toBuffer();
    writeFileSync(out, buf);
    console.log('[assets]', out, Math.round(buf.length / 1024) + ' KB');
  } catch (e) {
    console.warn('[assets] konnte', url, 'nicht laden:', e.message);
  }
}
