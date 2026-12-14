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

// Hero Video: wird beim Build geladen und für die Website verkleinert (stumm, 1280 breit).
const VIDEOS = {
  'heroliebe.mp4': { video: B + 'hf_20261214_202145_87cdcaf6-af3b-47f1-b38d-284de9ed13c7.mp4', dur: 8, poster: B + 'hf_20261214_202015_d070bcbc-9eb9-4f5e-ae5d-1d6c5162d854.png' },
};
const { execFileSync } = await import('node:child_process');
let ffmpeg = null;
try { ffmpeg = (await import('ffmpeg-static')).default; } catch {}
for (const [file, src] of Object.entries(VIDEOS)) {
  const out = 'public/' + file;
  const poster = out.replace(/\.mp4$/, '.jpg');
  if (!existsSync(poster)) {
    const r = await fetch(src.poster);
    if (!r.ok) throw new Error('[assets] Poster fehlt: HTTP ' + r.status);
    let buf = Buffer.from(await r.arrayBuffer());
    if (sharp) buf = await sharp(buf).resize({ width: 1280 }).jpeg({ quality: 78, mozjpeg: true }).toBuffer();
    writeFileSync(poster, buf);
    console.log('[assets]', poster, Math.round(buf.length / 1024) + ' KB');
  }
  if (existsSync(out)) continue;
  const r = await fetch(src.video);
  if (!r.ok) throw new Error('[assets] Video fehlt: HTTP ' + r.status);
  const raw = out + '.roh.mp4';
  writeFileSync(raw, Buffer.from(await r.arrayBuffer()));
  if (!ffmpeg) throw new Error('[assets] ffmpeg fehlt');
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', raw, '-an', '-filter_complex', `[0:v]fps=24,scale=1280:-2,split[x][y];[x]trim=1,setpts=PTS-STARTPTS,fps=24[b];[y]trim=0:1,setpts=PTS-STARTPTS,fps=24[a];[b][a]xfade=transition=fade:duration=1:offset=${src.dur - 2},format=yuv420p[v]`, '-map', '[v]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '27', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out]);
  (await import('node:fs')).unlinkSync(raw);
  console.log('[assets]', out, Math.round((await import('node:fs')).statSync(out).size / 1024) + ' KB');
}
