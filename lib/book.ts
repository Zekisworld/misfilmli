import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

// Bilderbuch als PDF: Titelseite mit den Figuren, eine Seite pro Szene, Widmung am Schluss.

type Page = { image: Buffer; text: string };

// Die Standardschrift kennt nur westeuropäische Zeichen, alles andere wird entfernt
const clean = (s: string) =>
  String(s ?? '')
    .replace(/[‘’]/g, "'")
    .replace(/[“”„]/g, '"')
    .replace(/[–—]/g, ',')
    .replace(/[^\x20-\x7E -ÿ\n]/g, '');

export async function buildBook(opts: { titel: string; cover: Buffer; pages: Page[]; widmung: string; en?: boolean }) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const W = 595, H = 595, M = 36;
  const plum = rgb(0.165, 0.094, 0.251);

  // Bilder verkleinert als JPEG einbetten, sonst wird das PDF über 20 MB gross
  const embed = async (buf: Buffer) => {
    try {
      const sharp = (await import('sharp')).default;
      return pdf.embedJpg(await sharp(buf).resize({ width: 1200, withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toBuffer());
    } catch {
      return buf[0] === 0x89 ? pdf.embedPng(buf) : pdf.embedJpg(buf);
    }
  };

  const wrap = (text: string, f: any, size: number, width: number) => {
    const lines: string[] = [];
    for (const para of clean(text).split('\n')) {
      let line = '';
      for (const w of para.split(/\s+/)) {
        const t = line ? `${line} ${w}` : w;
        if (f.widthOfTextAtSize(t, size) > width && line) { lines.push(line); line = w; } else line = t;
      }
      lines.push(line);
    }
    return lines;
  };

  const drawCentered = (page: any, lines: string[], f: any, size: number, top: number) => {
    lines.forEach((l, i) => {
      const w = f.widthOfTextAtSize(l, size);
      page.drawText(l, { x: (W - w) / 2, y: top - i * size * 1.35, size, font: f, color: plum });
    });
  };

  // Titelseite
  {
    const page = pdf.addPage([W, H]);
    const img = await embed(opts.cover);
    const s = Math.min((W - 2 * M) / img.width, (H - 200) / img.height);
    page.drawImage(img, { x: (W - img.width * s) / 2, y: 150, width: img.width * s, height: img.height * s });
    drawCentered(page, wrap(opts.titel, bold, 30, W - 2 * M), bold, 30, 110);
  }

  // Szenen
  for (const p of opts.pages) {
    const page = pdf.addPage([W, H]);
    const img = await embed(p.image);
    const s = Math.min((W - 2 * M) / img.width, (H - 210) / img.height);
    const h = img.height * s;
    page.drawImage(img, { x: (W - img.width * s) / 2, y: H - M - h, width: img.width * s, height: h });
    drawCentered(page, wrap(p.text, font, 17, W - 3 * M), font, 17, H - M - h - 40);
  }

  // Widmung
  {
    const page = pdf.addPage([W, H]);
    drawCentered(page, wrap(opts.widmung || (opts.en ? 'For you' : 'Für dich'), bold, 26, W - 3 * M), bold, 26, H / 2 + 20);
  }
  return Buffer.from(await pdf.save());
}
