import sharp from 'sharp';

// Erkennt schwarze Balken oben und unten (Letterbox), die das Bildmodell manchmal mitzeichnet.
// Gibt die Anteile zurück, die beim Schnitt abgeschnitten werden (0 bis 0.25).
export async function balken(b: Buffer): Promise<{ top: number; bottom: number }> {
  try {
    const W = 64;
    const { data, info } = await sharp(b).greyscale().resize({ width: W }).raw().toBuffer({ resolveWithObject: true });
    const H = info.height;
    const dunkel = (y: number) => {
      let sum = 0;
      let max = 0;
      for (let x = 0; x < W; x++) {
        const v = data[y * W + x];
        sum += v;
        if (v > max) max = v;
      }
      return sum / W < 14 && max < 45;
    };
    let t = 0;
    while (t < H / 4 && dunkel(t)) t++;
    let u = 0;
    while (u < H / 4 && dunkel(H - 1 - u)) u++;
    // Nur echte Balken: oben und unten, je mindestens 4 Prozent
    if (t / H < 0.04 || u / H < 0.04) return { top: 0, bottom: 0 };
    return { top: Math.min(0.25, (t + 1) / H), bottom: Math.min(0.25, (u + 1) / H) };
  } catch {
    return { top: 0, bottom: 0 };
  }
}
