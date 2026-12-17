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
  hoch?: boolean; // Hochformat 9:16 zum Teilen auf Instagram und TikTok
  en?: boolean;
}) {
  const fit = opts.hoch ? 'crop' : 'contain';
  const L = SCENE_SECONDS;
  const n = opts.clips.length;
  const video = opts.clips.map((src, i) => ({
    asset: { type: 'video', src, volume: 0 },
    fit,
    start: i * L,
    length: L,
    // Harter Schnitt zwischen den Szenen. Eine Blende auf derselben Spur blendet über Schwarz und wirkt wie ein Unterbruch.
    transition: i === 0 ? { in: 'fade' } : undefined,
  })) as any[];

  // Brief: über einer verlängerten letzten Szene, falls bestellt
  let end = n * L;
  const audio: any[] = opts.voices.flatMap((src, i) =>
    src ? [{ asset: { type: 'audio', src, volume: 1 }, start: i * L + 0.3, length: L - 0.3 }] : []
  );
  if (opts.briefVoice) {
    const briefLen = 20;
    video.push({ asset: { type: 'video', src: opts.clips[n - 1], volume: 0 }, fit, start: end, length: briefLen, transition: undefined });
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
  const bgm = music ? [{ asset: { type: 'audio', src: music, volume: Number(process.env.MUSIC_VOLUME || '0.1'), effect: 'fadeInFadeOut' }, start: 0, length: end + 5 }] : [];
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
