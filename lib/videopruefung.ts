import { execFile } from 'child_process';
import { promisify } from 'util';
import { writeFile, readFile, unlink } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { randomBytes } from 'crypto';

const run = promisify(execFile);

// Fünf Einzelbilder aus einem Clip, nebeneinander in einem Bild, für die Kontrolle durch Claude.
// Liefert JPEG oder null, wenn ffmpeg nicht verfügbar ist (dann wird nicht geprüft).
export async function einzelbilder(clipUrl: string, sekunden: number): Promise<Buffer | null> {
  let ffmpeg: string | null = null;
  try {
    ffmpeg = (await import('ffmpeg-static')).default as unknown as string;
  } catch {
    return null;
  }
  if (!ffmpeg) return null;
  const id = randomBytes(6).toString('hex');
  const ein = join(tmpdir(), `clip_${id}.mp4`);
  const aus = join(tmpdir(), `bilder_${id}.jpg`);
  try {
    const r = await fetch(clipUrl);
    if (!r.ok) return null;
    await writeFile(ein, Buffer.from(await r.arrayBuffer()));
    const fps = (5 / Math.max(1, sekunden)).toFixed(3);
    await run(ffmpeg, ['-v', 'error', '-y', '-i', ein, '-vf', `fps=${fps},scale=384:-2,tile=5x1`, '-frames:v', '1', '-q:v', '4', aus], { timeout: 60_000 });
    return await readFile(aus);
  } catch (e) {
    console.error('Einzelbilder nicht möglich', e);
    return null;
  } finally {
    await unlink(ein).catch(() => {});
    await unlink(aus).catch(() => {});
  }
}
