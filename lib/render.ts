import { env, SCENE_SECONDS } from './config';

// Schnitt über Shotstack: Szenen hintereinander, Erzählstimme pro Szene,
// Musik leise darunter, am Ende Titel mit Widmung.

// Sobald SHOTSTACK_API_KEY_PROD gesetzt ist, läuft alles über die Produktion (ohne Wasserzeichen).
const prod = () => Boolean(process.env.SHOTSTACK_API_KEY_PROD);
const key = () => (prod() ? String(process.env.SHOTSTACK_API_KEY_PROD) : env('SHOTSTACK_API_KEY'));
const base = () => `https://api.shotstack.io/edit/${prod() ? 'v1' : env('SHOTSTACK_ENV', 'v1')}`;

export async function submitRender(opts: {
  clips: string[];
  voices: (string | null)[];
  widmung: string;
  briefVoice?: string | null;
  song?: string | null;
  standbild?: boolean[]; // Szene ist ein Standbild statt Clip (Videomodell hat abgelehnt)
  music?: string | null;
  voiceLen?: (number | null)[];
  langeClips?: boolean[]; // Szenen mit 10 Sekunden Clip für lange Sätze
  briefLen?: number | null;
  images?: string[];
  musicLen?: number | null;
  balken?: ({ top: number; bottom: number } | null)[];
  hoch?: boolean; // Hochformat 9:16 zum Teilen auf Instagram und TikTok
  en?: boolean;
}) {
  const fit = opts.hoch ? 'crop' : 'contain';
  const L = SCENE_SECONDS;
  const n = opts.clips.length;
  // Szenen mit eingezeichneten schwarzen Balken: Bild so weit vergrössern, dass die Balken ausserhalb liegen.
  // (Shotstack crop schneidet nur weg und lässt Schwarz stehen, deshalb Zoom über scale.)
  const zoom = (i: number) => {
    const b = opts.balken?.[i];
    if (!b || !(b.top || b.bottom)) return {};
    const sichtbar = 1 - 2 * Math.max(b.top, b.bottom);
    return { scale: Math.round((1 / sichtbar) * 1.01 * 1000) / 1000 };
  };
  const fitOf = (i: number) => (opts.balken?.[i]?.top ? 'cover' : fit);
  // Clips laufen immer in normaler Geschwindigkeit. Eine Szene dauert 5 Sekunden, bei einem langen Satz so lange wie der Satz
  // (dafür gibt es einen 10 Sekunden Clip; ein Standbild kann beliebig lange stehen).
  const still = (i: number) => Boolean(opts.standbild?.[i]);
  const dauer = opts.clips.map((_, i) => {
    const v = opts.voiceLen?.[i] ?? 0;
    const darf = still(i) || opts.langeClips?.[i];
    return darf && v > L - 0.6 ? Math.min(10, Math.ceil((v + 0.9) * 10) / 10) : L;
  });
  const beginn: number[] = [];
  dauer.reduce((acc, d, i) => ((beginn[i] = acc), acc + d), 0);
  const gesamt = dauer.reduce((a, b) => a + b, 0);
  const video: any[] = opts.clips.map((src, i) => ({
    asset: still(i) ? { type: 'image', src } : { type: 'video', src, volume: 0 },
    fit: still(i) ? 'cover' : fitOf(i),
    ...(still(i) ? { effect: i % 2 ? 'zoomOutSlow' : 'zoomInSlow' } : {}),
    ...zoom(i),
    start: beginn[i],
    length: dauer[i],
    // Harter Schnitt zwischen den Szenen. Eine Blende auf derselben Spur blendet über Schwarz und wirkt wie ein Unterbruch.
    transition: i === 0 ? { in: 'fade' } : undefined,
  }));
  // Erzählstimme wird nie abgeschnitten: ein Satz beginnt mit seiner Szene oder direkt nach dem vorherigen Satz.
  const audio: any[] = [];
  let frei = 0;
  for (let i = 0; i < n; i++) {
    if (!opts.voices[i]) continue;
    const v = opts.voiceLen?.[i] ?? L - 0.3;
    const start = Math.max(beginn[i] + 0.3, frei + 0.3);
    audio.push({ asset: { type: 'audio', src: opts.voices[i], volume: 1 }, start, length: Math.ceil((v + 0.2) * 10) / 10 });
    frei = start + v;
  }
  // Läuft der letzte Satz über das Filmende, bleibt das letzte Bild mit leichtem Zoom stehen
  let t = gesamt;
  if (frei + 0.6 > t) {
    const extra = Math.ceil((frei + 0.8 - t) * 10) / 10;
    const lastImg = opts.images?.[n - 1];
    if (lastImg) video.push({ asset: { type: 'image', src: lastImg }, fit: 'cover', ...zoom(n - 1), start: t, length: extra, effect: 'zoomInSlow' });
    t += extra;
  }

  // Brief: über dem letzten Szenenbild mit langsamem Zoom, so lang wie die Lesung
  let end = t;
  if (opts.briefVoice) {
    const briefLen = opts.briefLen ? Math.max(8, Math.ceil(opts.briefLen + 1.5)) : 20;
    const lastImg = opts.images?.[n - 1];
    video.push(
      lastImg
        ? { asset: { type: 'image', src: lastImg }, fit: 'cover', ...zoom(n - 1), start: end, length: briefLen, effect: 'zoomInSlow' }
        : { asset: { type: 'video', src: opts.clips[n - 1], volume: 0, speed: 0.5 }, fit, start: end, length: Math.min(briefLen, L * 2) }
    );
    audio.push({ asset: { type: 'audio', src: opts.briefVoice, volume: 1 }, start: end + 0.5, length: briefLen - 0.5 });
    end += briefLen;
  }

  // Widmung: gross und warm über dem letzten Szenenbild, Schrift DM Serif Display (OFL, liegt in public/fonts)
  const widmung = opts.widmung || (opts.en ? 'For you' : 'Für dich');
  const WL = 6;
  const lastImg = opts.images?.[n - 1];
  if (lastImg) {
    video.push({ asset: { type: 'image', src: lastImg }, fit: 'cover', ...zoom(n - 1), start: end, length: WL, effect: 'zoomInSlow' });
  }
  const size = opts.hoch ? 54 : widmung.length > 60 ? 50 : 62;
  const maxW = opts.hoch ? 640 : 1100;
  const textW = widmung.length * size * 0.5;
  const zeilen = Math.max(1, Math.ceil(textW / (maxW - 100)));
  const titles = [
    {
      asset: {
        type: 'text',
        text: widmung,
        font: { family: 'DM Serif Display', color: '#ffffff', size, lineHeight: 1.2 },
        width: Math.round(Math.min(maxW, textW + 120)),
        height: Math.round(zeilen * size * 1.3 + 60),
        alignment: { horizontal: 'center', vertical: 'center' },
        background: { color: '#000000', opacity: 0.4, padding: 24, borderRadius: 24 },
      },
      // im unteren Drittel, damit die Gesichter frei bleiben
      position: 'bottom',
      offset: { y: 0.08 },
      start: end + 0.4,
      length: WL - 0.4,
      transition: { in: 'fade', out: 'fade' },
    },
  ];
  end += WL - 5; // Abspann und Musik beginnen nach der Widmung

  // Abspann mit eigenem Lied: die schönsten Szenen nochmals als bewegte Clips, bildfüllend, harte Schnitte.
  // (Standbilder mit Zoom hatten andere Seitenverhältnisse und zeigten schwarze Ränder.)
  if (opts.song) {
    const start = end + 5;
    const ABSPANN = 60;
    const per = 4;
    const k = Math.ceil(ABSPANN / per);
    for (let j = 0; j < k; j++) {
      const i = Math.min(n - 1, Math.floor((j * n) / k));
      video.push({
        asset: still(i) ? { type: 'image', src: opts.clips[i] } : { type: 'video', src: opts.clips[i], volume: 0, trim: 0.5 },
        fit: 'cover',
        ...zoom(i),
        start: start + j * per,
        length: Math.min(per, ABSPANN - j * per),
      });
    }
    audio.push({ asset: { type: 'audio', src: opts.song, volume: 1, effect: 'fadeOut' }, start, length: ABSPANN });
  }

  const music = opts.music || process.env.MUSIC_URL;
  // Musik nur unter dem Film und der Widmung, nicht unter dem eigenen Lied im Abspann
  // Ist die Musik kürzer als der Film, wird sie wiederholt
  const bgm: any[] = [];
  if (music) {
    const total = end + 5;
    const piece = opts.musicLen && opts.musicLen > 10 ? opts.musicLen : total;
    const vol = Number(process.env.MUSIC_VOLUME || '0.1');
    for (let s0 = 0; s0 < total - 0.5; s0 += piece) {
      const len = Math.min(piece, total - s0);
      const first = s0 === 0;
      const last = s0 + piece >= total - 0.5;
      const effect = first && last ? 'fadeInFadeOut' : first ? 'fadeIn' : last ? 'fadeOut' : undefined;
      bgm.push({ asset: { type: 'audio', src: music, volume: vol, ...(effect ? { effect } : {}) }, start: s0, length: len });
    }
  }
  const body = {
    timeline: {
      background: '#000000',
      fonts: [{ src: `${process.env.FONT_BASE || 'https://www.misfilmli.ch'}/fonts/DMSerifDisplay-Regular.ttf` }],
      tracks: [{ clips: titles }, { clips: audio }, ...(bgm.length ? [{ clips: bgm }] : []), { clips: video }],
    },
    output: opts.hoch ? { format: 'mp4', resolution: 'hd', aspectRatio: '9:16' } : { format: 'mp4', resolution: 'hd' },
  };

  const res = await fetch(`${base()}/render`, {
    method: 'POST',
    headers: { 'x-api-key': key(), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const j: any = await res.json();
  if (!res.ok || !j?.response?.id) throw new Error(`Shotstack Fehler: ${JSON.stringify(j).slice(0, 300)}`);
  return j.response.id as string;
}

export async function checkRender(id: string): Promise<string | null> {
  const res = await fetch(`${base()}/render/${id}`, { headers: { 'x-api-key': key() } });
  const j: any = await res.json();
  const st = j?.response?.status;
  if (st === 'done') return j.response.url;
  if (st === 'failed') throw new Error(`Schnitt fehlgeschlagen: ${j.response.error ?? ''}`);
  return null;
}
