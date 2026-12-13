import { db, getOrder, updateOrder, signedUrl, mirror, putFile } from './db';
import { writeScript } from './script';
import { submitCharacters, submitSceneImage, submitSceneVideo, check } from './fal';
import { speak } from './voice';
import { submitRender, checkRender } from './render';
import { mailScriptReady, mailFilmReady, mailAdmin } from './mail';
import { requireReview } from './config';

// Ablauf einer Bestellung:
// new            wartet auf Zahlung
// paid           Drehbuch wird geschrieben
// script_change  Kunde wünscht Änderung, Drehbuch wird neu geschrieben
// script_ready   wartet auf Freigabe durch den Kunden
// characters     Figuren aus den Fotos
// scene_images   ein Bild pro Szene
// scene_videos   ein Clip pro Szene
// audio          Erzählstimme pro Szene und Brief
// rendering      Schnitt
// review         wartet auf deine Freigabe in /admin (wenn REQUIRE_REVIEW=true)
// delivered      Film verschickt
// failed         Fehler, in /admin neu starten

export const ACTIVE = ['paid', 'script_change', 'characters', 'scene_images', 'scene_videos', 'audio', 'rendering'];

const MAX_ATTEMPTS = 3;

export async function runWorker(limit = 5) {
  const now = new Date().toISOString();
  const { data: orders, error } = await db()
    .from('orders')
    .select('id')
    .in('status', ACTIVE)
    .or(`locked_until.is.null,locked_until.lt.${now}`)
    .order('updated_at', { ascending: true })
    .limit(limit);
  if (error) throw error;

  const results: any[] = [];
  for (const { id } of orders ?? []) {
    // Sperre, damit sich zwei Durchläufe nicht in die Quere kommen
    await updateOrder(id, { locked_until: new Date(Date.now() + 4 * 60 * 1000).toISOString() });
    try {
      const o = await getOrder(id);
      const before = o.status;
      await step(o);
      results.push({ id, from: before, ok: true });
      await updateOrder(id, { locked_until: null, attempts: 0 });
    } catch (e: any) {
      const o = await getOrder(id);
      const attempts = (o.attempts ?? 0) + 1;
      const failed = attempts >= MAX_ATTEMPTS;
      await updateOrder(id, {
        locked_until: null,
        attempts,
        error: String(e?.message ?? e).slice(0, 2000),
        ...(failed ? { status: 'failed', pipeline: { ...o.pipeline, failedAt: o.status } } : {}),
      });
      if (failed) await mailAdmin('Bestellung fehlgeschlagen', `${id}: ${e?.message ?? e}`).catch(() => {});
      results.push({ id, ok: false, error: String(e?.message ?? e) });
    }
  }
  return results;
}

async function step(o: any) {
  const p = o.pipeline ?? {};
  const save = (patch: any, status?: string) =>
    updateOrder(o.id, { pipeline: { ...p, ...patch }, ...(status ? { status } : {}) });

  switch (o.status) {
    case 'paid':
    case 'script_change': {
      const script = await writeScript(o.data, o.status === 'script_change' ? o.change_request : null, o.script);
      await updateOrder(o.id, { script, status: 'script_ready', change_request: null });
      await mailScriptReady({ ...o, script });
      return;
    }

    case 'characters': {
      if (!p.charJob) {
        const urls = await Promise.all(o.photos.map((path: string) => signedUrl(path)));
        const job = await submitCharacters(urls, o.script?.figuren ?? '');
        return save({ charJob: job });
      }
      const url = await check(p.charJob);
      if (!url) return;
      const path = await mirror(url, `${o.id}/figuren.png`);
      return save({ characters: path }, 'scene_images');
    }

    case 'scene_images': {
      const scenes = o.script.szenen;
      const jobs = p.imgJobs ?? [];
      if (!jobs.length) {
        const charUrl = await signedUrl(p.characters);
        const submitted = [];
        for (const s of scenes) submitted.push(await submitSceneImage(charUrl, s.bild));
        return save({ imgJobs: submitted, images: [] });
      }
      const images: (string | null)[] = p.images?.length ? p.images : jobs.map(() => null);
      for (let i = 0; i < jobs.length; i++) {
        if (images[i]) continue;
        const url = await check(jobs[i]);
        if (url) images[i] = await mirror(url, `${o.id}/szene${i + 1}.png`);
      }
      const done = images.every(Boolean);
      return save({ images }, done ? 'scene_videos' : undefined);
    }

    case 'scene_videos': {
      const scenes = o.script.szenen;
      const jobs = p.vidJobs ?? [];
      if (!jobs.length) {
        const submitted = [];
        for (let i = 0; i < scenes.length; i++) {
          submitted.push(await submitSceneVideo(await signedUrl(p.images[i]), scenes[i].bewegung));
        }
        return save({ vidJobs: submitted, clips: [] });
      }
      const clips: (string | null)[] = p.clips?.length ? p.clips : jobs.map(() => null);
      for (let i = 0; i < jobs.length; i++) {
        if (clips[i]) continue;
        const url = await check(jobs[i]);
        if (url) clips[i] = await mirror(url, `${o.id}/clip${i + 1}.mp4`);
      }
      const done = clips.every(Boolean);
      return save({ clips }, done ? 'audio' : undefined);
    }

    case 'audio': {
      const scenes = o.script.szenen;
      const voices: (string | null)[] = p.voices?.length ? p.voices : scenes.map(() => null);
      // Höchstens 8 Sprachdateien pro Durchlauf, damit die Funktion nicht zu lange läuft
      let made = 0;
      for (let i = 0; i < scenes.length && made < 8; i++) {
        if (voices[i] || !scenes[i].text) continue;
        const mp3 = await speak(scenes[i].text, o.data.sprache);
        voices[i] = await putFile(`${o.id}/stimme${i + 1}.mp3`, mp3, 'audio/mpeg');
        made++;
      }
      const sceneDone = scenes.every((s: any, i: number) => voices[i] || !s.text);
      let brief = p.briefVoice ?? null;
      if (sceneDone && o.script.brief && !brief) {
        const mp3 = await speak(o.script.brief, o.data.sprache);
        brief = await putFile(`${o.id}/brief.mp3`, mp3, 'audio/mpeg');
      }
      const done = sceneDone && (!o.script.brief || brief);
      return save({ voices, briefVoice: brief }, done ? 'rendering' : undefined);
    }

    case 'rendering': {
      if (!p.renderId) {
        const clips = await Promise.all(p.clips.map((c: string) => signedUrl(c)));
        const voices = await Promise.all((p.voices ?? []).map((v: string | null) => (v ? signedUrl(v) : null)));
        const briefVoice = p.briefVoice ? await signedUrl(p.briefVoice) : null;
        const renderId = await submitRender({ clips, voices, widmung: o.script.widmung || o.data.widmung, briefVoice });
        return save({ renderId });
      }
      const url = await checkRender(p.renderId);
      if (!url) return;
      const path = await mirror(url, `${o.id}/film.mp4`);
      await updateOrder(o.id, { film_url: path, pipeline: { ...p, film: path } });
      if (requireReview()) {
        await updateOrder(o.id, { status: 'review' });
        await mailAdmin('Film wartet auf Freigabe', `${o.data?.b ?? ''}, ${o.data?.anlass ?? ''}`);
      } else {
        await deliver(o.id);
      }
      return;
    }
  }
}

export async function deliver(id: string) {
  const o = await getOrder(id);
  if (!o.film_url) throw new Error('Kein Film vorhanden');
  const url = await signedUrl(o.film_url, 60 * 60 * 24 * 30);
  await mailFilmReady(o, url);
  await updateOrder(id, { status: 'delivered' });
}
