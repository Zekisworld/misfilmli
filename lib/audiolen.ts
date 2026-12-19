// Länge einer Tondatei in Sekunden (MP3 oder WAV), ohne zusätzliche Bibliothek.
// Wird gebraucht, damit jede Szene so lange dauert wie der Satz der Erzählstimme.

const BITRATES: Record<string, number[]> = {
  // MPEG1 Layer III, MPEG2/2.5 Layer III (kbit/s)
  '1': [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0],
  '2': [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0],
};
const RATES: Record<number, number[]> = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };

export function audioSeconds(b: Buffer): number | null {
  if (b.length < 12) return null;
  // WAV
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WAVE') {
    let pos = 12;
    let byteRate = 0;
    while (pos + 8 <= b.length) {
      const id = b.toString('ascii', pos, pos + 4);
      const size = b.readUInt32LE(pos + 4);
      if (id === 'fmt ') byteRate = b.readUInt32LE(pos + 16);
      if (id === 'data' && byteRate) return Math.min(size, b.length - pos - 8) / byteRate;
      pos += 8 + size + (size % 2);
    }
    return null;
  }
  // MP3: ID3 Tag überspringen, dann Frames zählen. Mehrere aneinandergehängte Dateien gehen auch.
  let pos = 0;
  let secs = 0;
  let frames = 0;
  while (pos + 4 <= b.length) {
    if (b.toString('ascii', pos, pos + 3) === 'ID3' && pos + 10 <= b.length) {
      const size = ((b[pos + 6] & 0x7f) << 21) | ((b[pos + 7] & 0x7f) << 14) | ((b[pos + 8] & 0x7f) << 7) | (b[pos + 9] & 0x7f);
      pos += 10 + size + (b[pos + 5] & 0x10 ? 10 : 0);
      continue;
    }
    if (b[pos] !== 0xff || (b[pos + 1] & 0xe0) !== 0xe0) { pos++; continue; }
    const ver = (b[pos + 1] >> 3) & 3; // 3 = MPEG1, 2 = MPEG2, 0 = MPEG2.5
    const layer = (b[pos + 1] >> 1) & 3; // 1 = Layer III
    const bi = (b[pos + 2] >> 4) & 15;
    const si = (b[pos + 2] >> 2) & 3;
    const pad = (b[pos + 2] >> 1) & 1;
    if (ver === 1 || layer !== 1 || bi === 0 || bi === 15 || si === 3) { pos++; continue; }
    const rate = RATES[ver][si];
    const kbps = BITRATES[ver === 3 ? '1' : '2'][bi];
    const samples = ver === 3 ? 1152 : 576;
    const len = Math.floor(((samples / 8) * kbps * 1000) / rate) + pad;
    if (len < 4) { pos++; continue; }
    secs += samples / rate;
    frames++;
    pos += len;
  }
  return frames ? secs : null;
}

export async function urlSeconds(url: string | null | undefined): Promise<number | null> {
  if (!url) return null;
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    return audioSeconds(Buffer.from(await r.arrayBuffer()));
  } catch {
    return null;
  }
}
