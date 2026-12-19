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
  stills?: string[];
  music?: string | null;
  voiceLen?: (number | null)[];
  briefLen?: number | null;
  images?: string[];
  musicLen?: number | null;
  hoch?: boolean; // Hochformat 9:16 zum Teilen auf Instagram und TikTok
  en?: boolean;
}) {
  const fit = opts.hoch ? 'crop' : 'contain';
  const L = SCENE_SECONDS;
  const n = opts.clips.length;
  const video: any[] = [];
  const audio: any[] = [];
  // Jede Szene dauert so lange wie ihr Satz plus kurze Pause, mindestens so lange wie der Clip.
  // Ist der Satz länger, läuft der Clip langsamer (bis halbe Geschwindigkeit), danach steht das Szenenbild mit leichtem Zoom.
  let t = 0;
  for (let i = 0; i < n; i++) {
    const v = opts.voiceLen?.[i] ?? null;
    const len = v ? Math.max(L, Math.ceil((v + 1.1) * 10) / 10) : L;
    const speed = Math.max(0.5, Math.min(1, L / len));
    const playLen = Math.min(len, L / speed);
    video.push({
      asset: { type: 'video', src: opts.clips[i], volume: 0, ...(speed < 1 ? { speed: Math.round(speed * 100) / 100 } : {}) },
      fit,
      start: t,
      length: playLen,
      // Harter Schnitt zwischen den Szenen. Eine Blende auf derselben Spur blendet über Schwarz und wirkt wie ein Unterbruch.
      transition: i === 0 ? { in: 'fade' } : undefined,
    });
    if (len > playLen && opts.images?.[i]) {
      video.push({ asset: { type: 'image', src: opts.images[i] }, fit, start: t + playLen, length: len - playLen, effect: 'zoomInSlow' });
    }
    if (opts.voices[i]) audio.push({ asset: { type: 'audio', src: opts.voices[i], volume: 1 }, start: t + 0.3, length: len - 0.3 });
    t += len;
  }

  // Brief: über dem letzten Szenenbild mit langsamem Zoom, so lang wie die Lesung
  let end = t;
  if (opts.briefVoice) {
    const briefLen = opts.briefLen ? Math.max(8, Math.ceil(opts.briefLen + 1.5)) : 20;
    const lastImg = opts.images?.[n - 1];
    video.push(
      lastImg
        ? { asset: { type: 'image', src: lastImg }, fit, start: end, length: briefLen, effect: 'zoomInSlow' }
        : { asset: { type: 'video', src: opts.clips[n - 1], volume: 0, speed: 0.5 }, fit, start: end, length: Math.min(briefLen, L * 2) }
    );
    audio.push({ asset: { type: 'audio', src: opts.briefVoice, volume: 1 }, start: end + 0.5, length: briefLen - 0.5 });
    end += briefLen;
  }

  const titles = [
    {
      asset: { type: 'title', text: opts.widmung || (opts.en ? 'For you' : 'Für dich'), style: 'minimal', size: 'medium' },
      start: end,
      length: 5,
      transition: { in: 'fade', out: 'fade' },
    },
  ];

  // Abspann mit eigenem Lied: Szenenbilder als Diashow, Lied darüber
  if (opts.song && opts.stills?.length) {
    const start = end + 5;
    const ABSPANN = 60;
    const per = 4;
    for (let t = 0, i = 0; t < ABSPANN; t += per, i++) {
      video.push({
        asset: { type: 'image', src: opts.stills[i % opts.stills.length] } as any,
        fit,
        start: start + t,
        length: per,
        // Langsamer Zoom statt Blende über Schwarz
        effect: i % 2 ? 'zoomOutSlow' : 'zoomInSlow',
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
