import { fal } from '@fal-ai/client';
import { env } from './config';

// Bild und Video KI über fal.ai. Aufträge laufen in einer Warteschlange:
// submit gibt eine Auftragsnummer zurück, check fragt später nach dem Ergebnis.

let ready = false;
function init() {
  if (!ready) {
    fal.config({ credentials: env('FAL_KEY') });
    ready = true;
  }
}

export const STYLE =
  'stylized 3D animated family feature film look, big expressive eyes, soft rounded shapes, warm cinematic lighting, high quality CGI render, no text, no logos';

export async function submitCharacters(photoUrls: string[], figuren: string, besetzung?: { name: string; look: string }[], korrektur = '') {
  init();
  const model = env('FAL_IMAGE_MODEL', 'fal-ai/nano-banana/edit');
  // Nur die bezahlten Figuren: weitere Personen auf den Fotos (zum Beispiel ein Baby) werden weggelassen
  const nur = besetzung?.length
    ? ` Create exactly ${besetzung.length} character${besetzung.length > 1 ? 's' : ''} and nobody else: ${besetzung.map((r) => `${r.name} is ${r.look}`).join('; ')}. Every character keeps the gender, age, hair (or bald head), beard and glasses of the matching real person: a man stays a man, a woman stays a woman. If the photos show any other people or animals, for example a baby or child in someone's arms, leave them out completely. Nobody holds a baby.`
    : ' Keep every person clearly recognizable.';
  const { request_id } = await fal.queue.submit(model, {
    input: {
      prompt: `Turn the people in the reference photos into ${STYLE}.${nur} Keep their faces, hair, glasses, beards and typical clothing recognizable. Nobody wears sunglasses: if someone wears sunglasses in a photo, show their friendly open eyes instead (normal prescription glasses stay). Show them together, standing side by side, neutral friendly pose, plain soft background, whole heads and hair fully visible with space above them. ${figuren}${korrektur ? ` Correct this mistake of the previous attempt: ${korrektur}` : ''}`,
      image_urls: photoUrls,
      aspect_ratio: '16:9',
    },
  });
  return { model, id: request_id };
}

export async function submitSceneImage(characterUrl: string, bild: string, wer?: string[], sanft = false, korrektur = '') {
  init();
  const model = env('FAL_IMAGE_MODEL', 'fal-ai/nano-banana/edit');
  // Nur die Figuren, die in dieser Szene vorkommen, nicht immer alle
  const nur = wer?.length
    ? ` In this scene only these characters appear: ${wer.join('; ')}. Every other character from the reference image is absent. No other people, no babies, no children and no animals in the picture.`
    : '';
  const { request_id } = await fal.queue.submit(model, {
    input: {
      prompt: `${STYLE}. The characters look exactly like in the reference image, same faces, hair and clothes.${nur} Scene: ${sanft ? `${bild} Wholesome family friendly picture, everyone fully dressed, standing side by side and smiling, no physical contact.` : bild}. Full-bleed 16:9 image that fills the entire frame edge to edge, no black bars, no letterbox, no borders. Medium wide shot, the characters' complete heads and faces are fully inside the frame with headroom above, nobody cut off at the top. Every character keeps exactly the gender, hair, beard and glasses from the reference image, nobody appears twice.${korrektur ? ` Correct this mistake of the previous attempt: ${korrektur}` : ''}`,
      image_urls: [characterUrl],
      aspect_ratio: '16:9',
    },
  });
  return { model, id: request_id };
}

// Gehen, Laufen und Tragen an einen anderen Ort sieht bei der Video KI oft rückwärts aus. Solche Szenen bleiben am Platz.
const ORTSWECHSEL = /\b(walk\w*|step\w*|stroll\w*|run|runs|running|march\w*|tiptoe\w*|wander\w*|head(s|ing)? (to|toward|into|inside)|(move|moves|moving|go|goes|going|come|comes|coming) (to|toward|towards|into|through|inside|out)|carr\w+ [^.,]{0,40}\b(to|toward|towards|into|through|inside|home))\b/i;
export const amPlatz = (bewegung: string) =>
  ORTSWECHSEL.test(bewegung ?? '')
    ? 'The characters stay exactly where they are in the picture, look at each other, smile and talk with lively, natural gestures, slow gentle push in.'
    : bewegung;

export async function submitSceneVideo(imageUrl: string, bewegung: string, ruhig = false, lang = false) {
  init();
  bewegung = amPlatz(bewegung);
  const model = env('FAL_VIDEO_MODEL', 'fal-ai/bytedance/seedance/v1/pro/image-to-video');
  const { request_id } = await fal.queue.submit(model, {
    input: {
      prompt: ruhig
        ? 'Slow gentle camera push in on a peaceful animated film scene. Soft light, subtle natural movement, warm friendly mood. Keep everything consistent with the start image. No text, no black bars.'
        : `${bewegung} Lively, fluid and natural character animation like a feature animation film: expressive faces, natural body language, smooth continuous motion, gentle camera movement. Characters stay in place and do not walk anywhere, nothing jerky, no extra people appear. Faces stay friendly and natural: only smiles, laughing and talking, no tongue sticking out, no grimaces, no funny faces, no eating or licking motions. Keep faces, bodies, characters and setting consistent with the start image. No text, no black bars, no letterbox, the picture fills the whole frame.`,
      image_url: imageUrl,
      duration: lang ? '10' : '5',
      aspect_ratio: '16:9',
      resolution: '720p',
    },
  });
  return { model, id: request_id };
}

// Gibt die Adresse des Ergebnisses zurück, null wenn noch nicht fertig.
// Wirft einen Fehler, wenn der Auftrag gescheitert ist.
// Auftrag existiert bei fal.ai nicht mehr (z.B. nach leerem Guthaben abgelehnt): neu beauftragen statt abbrechen
export function verloren(e: any): boolean {
  const txt = `${e?.status ?? ''} ${e?.message ?? ''} ${JSON.stringify(e?.body ?? '')}`;
  return e?.status === 404 || /NOT_FOUND/.test(txt);
}

// Inhaltsfilter des Modells hat abgelehnt (oft harmlose Bilder, z.B. Umarmungen oder Kinder)
export function gesperrt(e: any): boolean {
  const txt = `${e?.status ?? ''} ${e?.message ?? ''} ${JSON.stringify(e?.body ?? '')}`;
  return /content_policy|content checker|model_moderated|flagged|did not generate the expected output|unsafe content/i.test(txt);
}

export async function check(job: { model: string; id: string }): Promise<string | null> {
  // Nach einem automatischen Neustart markierte Aufträge: wie verloren behandeln, damit sie neu beauftragt werden
  if (job?.model === 'neu') throw Object.assign(new Error('NOT_FOUND neu beauftragen'), { status: 404 });
  init();
  const st: any = await fal.queue.status(job.model, { requestId: job.id });
  if (st.status !== 'COMPLETED') return null;
  const res: any = await fal.queue.result(job.model, { requestId: job.id });
  const d = res.data ?? res;
  const url = d?.images?.[0]?.url ?? d?.image?.url ?? d?.video?.url ?? d?.audio?.url ?? d?.audio_file?.url;
  if (!url) throw new Error(`Kein Ergebnis von ${job.model}: ${JSON.stringify(d).slice(0, 300)}`);
  return url;
}

// Eigenes Lied im Abspann. Modell und Eingabefelder bei fal.ai prüfen.
export async function submitSong(style: string, lyrics: string) {
  init();
  const model = env('FAL_MUSIC_MODEL', 'fal-ai/minimax-music/v2');
  const { request_id } = await fal.queue.submit(model, {
    input: { prompt: style, lyrics_prompt: lyrics },
  });
  return { model, id: request_id };
}

// Spracherkennung für die Aussprachekontrolle. Liefert den erkannten Text oder null.
export async function transkribiere(audioUrl: string, sprache = 'de'): Promise<string | null> {
  init();
  try {
    const res: any = await fal.subscribe(env('FAL_STT_MODEL', 'fal-ai/whisper'), {
      input: { audio_url: audioUrl, task: 'transcribe', language: sprache, chunk_level: 'segment' },
    });
    const t = res?.data?.text ?? res?.text;
    return typeof t === 'string' ? t.trim() : null;
  } catch (e) {
    console.error('Spracherkennung nicht möglich', e);
    return null;
  }
}

// Hochdeutsche Erzählstimme über fal.ai. Gibt die MP3 Datei zurück.
export async function speakGerman(text: string, lang: 'de' | 'en' = 'de'): Promise<Buffer> {
  init();
  const model = env('FAL_TTS_MODEL', 'fal-ai/elevenlabs/tts/multilingual-v2');
  const res: any = await fal.subscribe(model, {
    input: {
      text,
      // Warme Erzählstimme, etwas langsamer und mit mehr Ausdruck als die Standardeinstellung
      // Englisch: amerikanische Erzählstimme
      voice: lang === 'en' ? process.env.FAL_TTS_VOICE_EN || 'Brian' : process.env.FAL_TTS_VOICE || 'George',
      language_code: lang,
      stability: 0.4,
      similarity_boost: 0.8,
      style: 0.35,
      speed: 0.92,
    },
  });
  const d = res.data ?? res;
  const url = d?.audio?.url ?? d?.audio_file?.url ?? d?.url;
  if (!url) throw new Error(`Keine Stimme von ${model}`);
  const a = await fetch(url);
  return Buffer.from(await a.arrayBuffer());
}

// Hintergrundmusik ohne Gesang, passend zum Anlass, so lang wie der Film
export async function submitMusic(style: string, seconds: number) {
  init();
  const model = env('FAL_BGM_MODEL', 'fal-ai/stable-audio-25/text-to-audio');
  const { request_id } = await fal.queue.submit(model, {
    input: {
      prompt: `Instrumental film score background music, no vocals, no singing. ${style.replace(/song|singalong|duet|vocals?|chorus/gi, 'melody')}. Gentle, warm and cinematic, soft dynamics so a narrator can be heard clearly, smooth intro and gentle ending.`,
      seconds_total: Math.min(190, Math.max(20, Math.round(seconds))),
    },
  });
  return { model, id: request_id };
}
