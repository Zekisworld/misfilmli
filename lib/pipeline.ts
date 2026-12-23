import { randomBytes } from 'crypto';
import { db, getOrder, updateOrder, signedUrl, mirror, putFile, getFile } from './db';
import { writeScript, writeSong, writeStory, kuerzer, namenAussprache } from './script';
import { buildBook } from './book';
import { pruefeFiguren, pruefeSzene, pruefeVideo, pruefeAussprache } from './pruefung';
import { einzelbilder } from './videopruefung';
import { transkribiere } from './fal';
import { submitCharacters, submitSceneImage, submitSceneVideo, submitSong, submitMusic, check, verloren, gesperrt } from './fal';
import { regieFuer } from './regie';
import { speak } from './voice';
import { submitRender, checkRender } from './render';
import { mailScriptReady, mailFilmReady, mailAdmin, mailPosterReminder, mailReviewRequest } from './mail';
import { urlSeconds, audioSeconds } from './audiolen';
import { balken } from './balken';
import { requireReview, SCENE_SECONDS, siteUrl, nachkaufOptionen } from './config';

// Längster Satz pro Szene in Sekunden (ein langer Clip dauert 10 Sekunden)
const MAX_SATZ = 9;

// Ablauf einer Bestellung:
// new            wartet auf Zahlung
// paid           Drehbuch wird geschrieben
// script_change  Kunde wünscht Änderung, Drehbuch wird neu geschrieben
// script_ready   wartet auf Freigabe durch den Kunden
// characters     Figuren aus den Fotos
// scene_images   ein Bild pro Szene
// scene_videos   ein Clip pro Szene
// audio          Erzählstimme pro Szene und Brief
// extras         Lied, Bilderbuch und Hörspiel, falls bestellt
// addon          Extras nach der Lieferung dazugekauft
// rendering      Schnitt
// review         wartet auf deine Freigabe in /admin (wenn REQUIRE_REVIEW=true)
// delivered      Film verschickt
// failed         Fehler, in /admin neu starten

export const ACTIVE = ['paid', 'script_change', 'characters', 'scene_images', 'scene_videos', 'audio', 'extras', 'addon', 'rendering'];

const MAX_ATTEMPTS = 3;

// Fehlgeschlagene Bestellungen starten nach 10, 30 und 90 Minuten automatisch neu.
// Erst wenn auch der dritte Neustart scheitert, geht eine Mail an den Admin.
const NEUSTART_MINUTEN = [10, 30, 90];

// Unfertige Aufträge zum Neubeauftragen markieren, fertige Ergebnisse behalten
export function fuerNeustart(pipeline: any) {
  const p = { ...(pipeline ?? {}) };
  if (!p.characters) delete p.charJob;
  if (Array.isArray(p.imgJobs)) p.imgJobs = p.imgJobs.map((j: any, k: number) => (p.images?.[k] ? j : { model: 'neu', id: '' }));
  if (Array.isArray(p.vidJobs)) p.vidJobs = p.vidJobs.map((j: any, k: number) => (p.clips?.[k] || j?.model === 'still' ? j : { model: 'neu', id: '' }));
  if (!p.song) delete p.songJob;
  delete p.renderId;
  delete p.renderIdHoch;
  delete p.reviveAt;
  delete p.failedAt;
  return p;
}

async function neustarten() {
  const now = new Date().toISOString();
  const { data } = await db().from('orders').select('id').eq('status', 'failed').filter('pipeline->>reviveAt', 'lt', now).limit(5);
  for (const { id } of data ?? []) {
    const o = await getOrder(id);
    const zurueck = o.pipeline?.failedAt;
    if (!zurueck) continue;
    const p = fuerNeustart(o.pipeline);
    p.revives = (o.pipeline?.revives ?? 0) + 1;
    await updateOrder(id, { status: zurueck, attempts: 0, error: null, locked_until: null, pipeline: p });
  }
}

export async function runWorker(limit = 5) {
  await neustarten().catch((e) => console.error('Neustart', e?.message ?? e));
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
      const text = `Schritt ${o.status}: ${fehlerText(e)}`;
      console.error('Pipeline', id, text);
      const revives = o.pipeline?.revives ?? 0;
      const nochmal = failed && revives < NEUSTART_MINUTEN.length;
      const reviveAt = nochmal ? new Date(Date.now() + NEUSTART_MINUTEN[revives] * 60 * 1000).toISOString() : undefined;
      await updateOrder(id, {
        locked_until: null,
        attempts,
        error: text.slice(0, 2000),
        ...(failed ? { status: 'failed', pipeline: { ...o.pipeline, failedAt: o.status, ...(reviveAt ? { reviveAt } : {}) } } : {}),
      });
      // Admin erst informieren, wenn alle automatischen Neustarts aufgebraucht sind
      if (failed && !nochmal) await mailAdmin('Bestellung fehlgeschlagen', `${id}: ${text}\n\nDrei automatische Neustarts haben nicht geholfen. Bitte im Kontrollzentrum prüfen.`).catch(() => {});
      results.push({ id, ok: false, error: text });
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
      // Testbestellungen aus dem Adminbereich: Drehbuch automatisch freigeben
      if (o.data?.test) {
        await updateOrder(o.id, { script, status: 'characters', pipeline: {}, change_request: null });
        return;
      }
      await updateOrder(o.id, { script, status: 'script_ready', change_request: null });
      await mailScriptReady({ ...o, script });
      return;
    }

    case 'characters': {
      // Plakat aus der Vorschau sichern, bevor der Link bei fal.ai abläuft
      if (o.data?.poster && !p.poster) {
        const poster = await mirror(o.data.poster, `${o.id}/plakat.jpg`).catch(() => null);
        if (poster) return save({ poster });
      }
      if (!p.charJob) {
        const urls = await Promise.all(o.photos.map((path: string) => signedUrl(path)));
        const job = await submitCharacters(urls, o.script?.figuren ?? '', o.script?.besetzung);
        return save({ charJob: job });
      }
      let url: string | null;
      try {
        url = await check(p.charJob);
      } catch (e) {
        if (verloren(e)) return save({ charJob: null });
        throw e;
      }
      if (!url) return;
      const path = await mirror(url, `${o.id}/figuren.png`);
      // Kontrolle: stimmen Anzahl, Geschlecht und Aussehen? Sonst bis zu zweimal neu, mit Hinweis auf den Fehler
      const versuche = p.charVersuche ?? 0;
      if (versuche < 2 && o.script?.besetzung?.length) {
        const fotos = await Promise.all(o.photos.slice(0, 4).map((x: string) => signedUrl(x, 3600)));
        const b = await pruefeFiguren(fotos, await signedUrl(path, 3600), o.script.besetzung);
        if (!b.ok) {
          const urls = await Promise.all(o.photos.map((x: string) => signedUrl(x)));
          const job = await submitCharacters(urls, o.script?.figuren ?? '', o.script?.besetzung, b.problem);
          return save({ charJob: job, charVersuche: versuche + 1, charProblem: b.problem });
        }
      }
      return save({ characters: path }, 'scene_images');
    }

    case 'scene_images': {
      const scenes = o.script.szenen;
      const jobs = p.imgJobs ?? [];
      if (!jobs.length) {
        const charUrl = await signedUrl(p.characters);
        const submitted = [];
        const looks = new Map<string, string>((o.script?.besetzung ?? []).map((r: any) => [r.name, r.look]));
        for (const s of scenes) submitted.push(await submitSceneImage(charUrl, s.bild, (s.wer ?? []).map((w: string) => looks.get(w)).filter(Boolean) as string[]));
        return save({ imgJobs: submitted, images: [] });
      }
      const images: (string | null)[] = p.images?.length ? p.images : jobs.map(() => null);
      const sanft: boolean[] = p.imgSanft ?? jobs.map(() => false);
      const ersatz: boolean[] = p.imgErsatz ?? jobs.map(() => false);
      const looks = new Map<string, string>((o.script?.besetzung ?? []).map((r: any) => [r.name, r.look]));
      const werVon = (i: number) => (scenes[i].wer ?? []).map((w: string) => looks.get(w)).filter(Boolean) as string[];
      let neu = false;
      for (let i = 0; i < jobs.length; i++) {
        if (images[i]) continue;
        if (ersatz[i]) continue; // wird unten durch ein Nachbarbild ersetzt
        try {
          const url = await check(jobs[i]);
          if (url) images[i] = await mirror(url, `${o.id}/szene${i + 1}.png`);
        } catch (e) {
          if (verloren(e)) {
            jobs[i] = await submitSceneImage(await signedUrl(p.characters), scenes[i].bild, werVon(i), sanft[i]);
          } else if (gesperrt(e)) {
            // Inhaltsfilter: einmal mit entschärfter Beschreibung, danach Bild der Nachbarszene
            if (sanft[i]) ersatz[i] = true;
            else {
              sanft[i] = true;
              jobs[i] = await submitSceneImage(await signedUrl(p.characters), scenes[i].bild, werVon(i), true);
            }
          } else throw e;
          neu = true;
        }
      }
      // Ersatzbilder aus der nächstgelegenen fertigen Szene
      for (let i = 0; i < images.length; i++) {
        if (images[i] || !ersatz[i]) continue;
        for (let d = 1; d < images.length && !images[i]; d++) {
          const n = images[i - d] && !ersatz[i - d] ? images[i - d] : images[i + d] && !ersatz[i + d] ? images[i + d] : null;
          if (n) images[i] = n;
        }
      }
      const done = images.every(Boolean);
      if (!done) return save({ images, ...(neu ? { imgJobs: jobs, imgSanft: sanft, imgErsatz: ersatz } : {}) });
      // Kontrolle aller Szenenbilder: richtige Figuren, keine Doppelgänger, keine Fremden. Fehlerhafte bis zu zweimal neu.
      const versuche: number[] = p.imgVersuche ?? jobs.map(() => 0);
      const charSigned = await signedUrl(p.characters, 3600);
      const offen = images.map((_, i) => i).filter((i) => !ersatz[i] && !(p.imgOk ?? [])[i] && versuche[i] < 2);
      const befunde = await Promise.all(
        offen.map(async (i) => ({ i, b: await pruefeSzene(charSigned, await signedUrl(images[i]!, 3600), (scenes[i].wer ?? []).map((w: string) => ({ name: w, look: looks.get(w) ?? '' })), scenes[i].bild, scenes[i].text) })),
      );
      const imgOk: boolean[] = [...(p.imgOk ?? jobs.map(() => false))];
      let nochmal = false;
      for (const { i, b } of befunde) {
        if (b.ok) { imgOk[i] = true; continue; }
        versuche[i]++;
        images[i] = null;
        jobs[i] = await submitSceneImage(await signedUrl(p.characters), scenes[i].bild, werVon(i), sanft[i], b.problem);
        nochmal = true;
      }
      return save(
        { images, imgJobs: jobs, imgSanft: sanft, imgErsatz: ersatz, imgVersuche: versuche, imgOk },
        nochmal ? undefined : 'audio',
      );
    }

    case 'scene_videos': {
      const scenes = o.script.szenen;
      const jobs = p.vidJobs ?? [];
      const lang = (i: number) => (p.voiceSek?.[i] ?? 0) > SCENE_SECONDS - 0.6;
      const looks = new Map<string, string>((o.script?.besetzung ?? []).map((r: any) => [r.name, r.look]));
      const vidLang: boolean[] = scenes.map((_: any, i: number) => lang(i));
      if (!jobs.length) {
        const submitted = [];
        for (let i = 0; i < scenes.length; i++) {
          try {
            submitted.push(await submitSceneVideo(await signedUrl(p.images[i]), scenes[i].bewegung, false, lang(i)));
          } catch (e) {
            if (!gesperrt(e)) throw e;
            submitted.push({ model: 'still', id: 'gesperrt' });
          }
        }
        return save({ vidJobs: submitted, clips: [], vidLang });
      }
      const clips: (string | null)[] = p.clips?.length ? p.clips : jobs.map(() => null);
      const ruhig: boolean[] = p.vidRuhig ?? jobs.map(() => false);
      let neu = false;
      for (let i = 0; i < jobs.length; i++) {
        if (clips[i]) continue;
        // Videomodell hat die Szene zweimal abgelehnt: Szenenbild mit langsamem Zoom statt Clip
        if (jobs[i]?.model === 'still' && ruhig[i]) {
          clips[i] = `bild:${p.images[i]}`;
          continue;
        }
        try {
          if (jobs[i]?.model === 'still') throw Object.assign(new Error('content_policy'), { body: 'content_policy' });
          const url = await check(jobs[i]);
          if (url) clips[i] = await mirror(url, `${o.id}/clip${i + 1}.mp4`);
        } catch (e) {
          if (verloren(e)) {
            jobs[i] = await submitSceneVideo(await signedUrl(p.images[i]), scenes[i].bewegung, ruhig[i], lang(i));
          } else if (gesperrt(e)) {
            // Erst ein zweiter Versuch mit ganz ruhiger Kamerafahrt, sonst Standbild
            if (ruhig[i]) {
              clips[i] = `bild:${p.images[i]}`;
            } else {
              ruhig[i] = true;
              jobs[i] = await submitSceneVideo(await signedUrl(p.images[i]), scenes[i].bewegung, true, lang(i)).catch((e2) => {
                if (gesperrt(e2)) return { model: 'still', id: 'gesperrt' };
                throw e2;
              });
            }
          } else throw e;
          neu = true;
        }
      }
      const done = clips.every(Boolean);
      if (!done) return save({ clips, vidLang, ...(neu ? { vidJobs: jobs, vidRuhig: ruhig } : {}) });
      // Kontrolle der fertigen Clips: fünf Einzelbilder pro Clip, Claude prüft Figuren, Gesichter und Bewegung.
      // Fehlerhafte Clips bis zu zweimal neu, danach das geprüfte Szenenbild mit langsamem Zoom.
      const vidOk: boolean[] = [...(p.vidOk ?? jobs.map(() => false))];
      const vidVersuche: number[] = [...(p.vidVersuche ?? jobs.map(() => 0))];
      const charSigned = await signedUrl(p.characters, 3600);
      const offen = clips.map((_, i) => i).filter((i) => !vidOk[i] && !String(clips[i]).startsWith('bild:')).slice(0, 6);
      let nochmal = false;
      await Promise.all(
        offen.map(async (i) => {
          const sek = vidLang[i] ? 10 : SCENE_SECONDS;
          const bilder = await einzelbilder(await signedUrl(clips[i]!, 3600), sek);
          if (!bilder) { vidOk[i] = true; return; }
          const pfad = await putFile(`${o.id}/pruefung${i + 1}.jpg`, bilder, 'image/jpeg');
          const b = await pruefeVideo(charSigned, await signedUrl(pfad, 3600), (scenes[i].wer ?? []).map((w: string) => ({ name: w, look: looks.get(w) ?? '' })), scenes[i].bewegung, sek);
          if (b.ok) { vidOk[i] = true; return; }
          vidVersuche[i]++;
          if (vidVersuche[i] >= 3) { clips[i] = `bild:${p.images[i]}`; vidOk[i] = true; return; }
          clips[i] = null;
          ruhig[i] = vidVersuche[i] >= 2;
          jobs[i] = await submitSceneVideo(await signedUrl(p.images[i]), `${scenes[i].bewegung} Avoid this mistake from the previous attempt: ${b.problem}`, ruhig[i], lang(i)).catch((e2) => {
            if (gesperrt(e2)) return { model: 'still', id: 'gesperrt' };
            throw e2;
          });
          nochmal = true;
        })
      );
      const fertig = !nochmal && clips.every((c, i) => c && (vidOk[i] || String(c).startsWith('bild:')));
      return save(
        { clips, vidLang, vidJobs: jobs, vidRuhig: ruhig, vidOk, vidVersuche },
        fertig ? (p.voices?.length ? 'extras' : 'audio') : undefined,
      );
    }

    case 'audio': {
      const scenes = o.script.szenen;
      // Hintergrundmusik früh beauftragen, sie ist bis zum Schnitt fertig
      if (!p.musicJob && !process.env.MUSIC_URL) {
        const { regie } = regieFuer(o.data);
        const sek = scenes.length * (SCENE_SECONDS + 2) + 5 + (o.script.brief ? 30 : 0);
        const musicJob = await submitMusic(regie.musik, sek).catch(() => null);
        if (musicJob) p.musicJob = musicJob;
      }
      // Namen, die der Mundart Übersetzer falsch lesen würde, einmal pro Bestellung bestimmen
      if (!p.aussprache && o.data.sprache !== 'Hochdeutsch' && o.data.sprache !== 'English') {
        p.aussprache = await namenAussprache(o.data, scenes.map((s: any) => s.text).concat(o.script.brief ?? [])).catch(() => ({}));
        await save({ aussprache: p.aussprache });
      }
      // Aussprache aus dem Bestellformular hat Vorrang ("Chueche, wie Kuchen" wird zu "Chueche")
      for (const r of o.data.rollen ?? []) {
        const au = String(r?.au ?? '').split(/[,(;]/)[0].trim();
        if (r?.n && au && au !== r.n) p.aussprache = { ...(p.aussprache ?? {}), [r.n]: au };
      }
      const namen = p.aussprache ?? {};
      const voices: (string | null)[] = p.voices?.length ? p.voices : scenes.map(() => null);
      const voiceSek: (number | null)[] = p.voiceSek?.length ? [...p.voiceSek] : scenes.map(() => null);
      // Höchstens 8 Sprachdateien pro Durchlauf (mit Aussprachekontrolle), damit die Funktion nicht zu lange läuft
      let made = 0;
      let gekuerzt = false;
      for (let i = 0; i < scenes.length && made < 8; i++) {
        if (voices[i] || !scenes[i].text) continue;
        let mp3 = await speak(scenes[i].text, o.data.sprache, namen);
        // Die Szene richtet sich nach dem Satz: bis gut 9 Sekunden bekommt sie einen langen Clip. Nur noch längere Sätze werden gekürzt.
        for (let versuch = 0; versuch < 2; versuch++) {
          const sek = audioSeconds(mp3);
          if (!sek || sek <= MAX_SATZ) break;
          const neu = await kuerzer(scenes[i].text, sek, o.data).catch(() => scenes[i].text);
          if (neu === scenes[i].text) break;
          scenes[i].text = neu;
          gekuerzt = true;
          mp3 = await speak(neu, o.data.sprache, namen);
        }
        voices[i] = await putFile(`${o.id}/stimme${i + 1}.mp3`, mp3, 'audio/mpeg');
        // Aussprachekontrolle: was hat die Spracherkennung gehört? Bei einem echten Fehler einmal neu sprechen,
        // falls nötig mit besserer Schreibweise für Namen (gilt dann für den ganzen Film).
        const gehoert = await transkribiere(await signedUrl(voices[i]!, 3600), o.data.sprache === 'English' ? 'en' : 'de');
        if (gehoert) {
          const b = await pruefeAussprache(scenes[i].text, gehoert, o.data.sprache, namen);
          if (!b.ok) {
            Object.assign(namen, b.ersatz);
            p.aussprache = { ...(p.aussprache ?? {}), ...b.ersatz };
            mp3 = await speak(scenes[i].text, o.data.sprache, namen);
            voices[i] = await putFile(`${o.id}/stimme${i + 1}.mp3`, mp3, 'audio/mpeg');
            p.ausspracheProbleme = [...(p.ausspracheProbleme ?? []), `Satz ${i + 1}: ${b.problem}`].slice(-30);
          }
        }
        voiceSek[i] = audioSeconds(mp3) || null;
        // Neuer, längerer Satz bei kurzem Clip: Clip in passender Länge neu erstellen
        if (p.clips?.[i] && !String(p.clips[i]).startsWith('bild:') && p.vidLang?.[i] === false && (voiceSek[i] ?? 0) > SCENE_SECONDS - 0.6) {
          p.clips = [...p.clips]; p.clips[i] = null;
          p.vidJobs = [...(p.vidJobs ?? [])]; p.vidJobs[i] = { model: 'neu', id: '' };
          if (p.vidOk) { p.vidOk = [...p.vidOk]; p.vidOk[i] = false; }
        }
        made++;
      }
      if (gekuerzt) await updateOrder(o.id, { script: { ...o.script, szenen: scenes } });
      const sceneDone = scenes.every((s: any, i: number) => voices[i] || !s.text);
      let brief = p.briefVoice ?? null;
      if (sceneDone && o.script.brief && !brief) {
        const mp3 = await speak(o.script.brief, o.data.sprache, namen);
        brief = await putFile(`${o.id}/brief.mp3`, mp3, 'audio/mpeg');
      }
      const done = sceneDone && (!o.script.brief || brief);
      return save({ voices, voiceSek, briefVoice: brief, clips: p.clips, vidJobs: p.vidJobs, vidOk: p.vidOk, aussprache: p.aussprache, ausspracheProbleme: p.ausspracheProbleme }, done ? (p.clips?.length && p.clips.every(Boolean) ? 'extras' : 'scene_videos') : undefined);
    }

    case 'extras': {
      const { next, done } = await makeExtras(o, p);
      return save(next, done ? 'rendering' : undefined);
    }

    // Nachkauf nach der Lieferung: Extras herstellen, beim Lied den Film neu schneiden
    case 'addon': {
      const { next, done } = await makeExtras(o, p);
      if (!done) return save(next);
      if ((p.addon?.items ?? []).includes('lied')) {
        return save({ ...next, renderId: null, renderIdHoch: null, filmHoch: null, hochWait: 0, hochFailed: false, addon: { ...p.addon, rerender: true } }, 'rendering');
      }
      await save({ ...next, addon: { ...p.addon, doneAt: new Date().toISOString() } });
      await deliver(o.id, true);
      return;
    }

    case 'rendering': {
      if (p.musicJob && !p.music && !p.musicFailed) {
        try {
          const url = await check(p.musicJob);
          if (!url) {
            // höchstens rund 10 Minuten auf die Musik warten, danach ohne schneiden
            const wait = (p.musicWait ?? 0) + 1;
            if (wait < 10) return save({ musicWait: wait });
            return save({ musicFailed: true });
          }
          return save({ music: await mirror(url, `${o.id}/musik.mp3`) });
        } catch {
          return save({ musicFailed: true });
        }
      }
      if (!p.renderId) {
        // Nur der normale Film. Das Hochformat entsteht erst, wenn der Kunde es auf der Geschenkseite anfordert.
        const renderId = await submitRender(await renderOpts(o, p));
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


// Lied, Bilderbuch und Hörspiel herstellen, soweit bestellt und noch nicht vorhanden
async function makeExtras(o: any, p: any): Promise<{ next: any; done: boolean }> {
  const x = o.data?.x ?? {};
  const kid = o.data?.fuer === 'Meinem Kind';
  const next: any = {};

  // Lied: Text schreiben, Musik KI beauftragen, auf Ergebnis warten
  if (x.lied && !p.song) {
    if (!p.songJob) {
      const { style, lyrics } = await writeSong(o.data, o.script);
      next.songJob = await submitSong(style, lyrics);
      next.lyrics = lyrics;
    } else {
      const url = await check(p.songJob);
      if (url) next.song = await mirror(url, `${o.id}/lied.mp3`);
    }
  }

  // Bilderbuch: bis zu 10 Szenen gleichmässig verteilt
  if (x.buch && !p.book) {
    const scenes = o.script.szenen;
    const k = Math.min(10, scenes.length);
    const idx = Array.from({ length: k }, (_, j) => Math.round((j * (scenes.length - 1)) / Math.max(1, k - 1)));
    const pages = [];
    for (const i of idx) pages.push({ image: await getFile(p.images[i]), text: scenes[i].text });
    const pdf = await buildBook({
      titel: o.script.titel,
      cover: await getFile(p.characters),
      pages,
      widmung: o.script.widmung || o.data.widmung,
      en: o.data?.sprache === 'English',
    });
    next.book = await putFile(`${o.id}/bilderbuch.pdf`, pdf, 'application/pdf');
  }

  // Hörspiel: Geschichte schreiben, Absatz für Absatz sprechen lassen, zusammenfügen
  if (x.hoer && kid && !p.hoer) {
    const story: string[] = p.story ?? (await writeStory(o.data, o.script));
    next.story = story;
    const parts: (string | null)[] = p.storyParts?.length ? [...p.storyParts] : story.map(() => null);
    let made = 0;
    for (let i = 0; i < story.length && made < 12; i++) {
      if (parts[i]) continue;
      const mp3 = await speak(story[i], o.data.sprache, p.aussprache ?? {});
      parts[i] = await putFile(`${o.id}/hoer/teil${String(i + 1).padStart(2, '0')}.mp3`, mp3, 'audio/mpeg');
      made++;
    }
    next.storyParts = parts;
    if (parts.every(Boolean)) {
      // MP3 Teile derselben Stimme lassen sich direkt aneinanderhängen
      const bufs = [];
      for (const part of parts) bufs.push(await getFile(part as string));
      next.hoer = await putFile(`${o.id}/hoerspiel.mp3`, Buffer.concat(bufs), 'audio/mpeg');
    }
  }

  const merged = { ...p, ...next };
  const done = Boolean((!x.lied || merged.song) && (!x.buch || merged.book) && (!(x.hoer && kid) || merged.hoer));
  return { next, done };
}

export async function deliver(id: string, nachkauf = false) {
  const o = await getOrder(id);
  if (!o.film_url) throw new Error('Kein Film vorhanden');
  const days = 60 * 60 * 24 * 30;
  const p = o.pipeline ?? {};
  nachkauf = nachkauf || Boolean(p.addon && !p.addon.doneAt);
  const links = {
    film: await signedUrl(o.film_url, days),
    lied: p.song ? await signedUrl(p.song, days) : null,
    buch: p.book ? await signedUrl(p.book, days) : null,
    hoer: p.hoer ? await signedUrl(p.hoer, days) : null,
    plakat: p.poster ? await signedUrl(p.poster, days) : null,
    hoch: p.filmHoch ? await signedUrl(p.filmHoch, days) : null,
    geschenk: '',
  };
  const gift = p.gift ?? randomBytes(12).toString('hex');
  links.geschenk = `${siteUrl(o)}/film/${o.id}?g=${gift}`;
  const angebot = nachkaufOptionen({ ...o, status: 'delivered' });
  const extraLinks = { ...links, nachkauf: angebot.length ? `${siteUrl(o)}/nachkauf/${o.id}?t=${o.token}` : null };
  await mailFilmReady(o, extraLinks, nachkauf);
  const addon = p.addon && nachkauf ? { ...p.addon, doneAt: p.addon.doneAt ?? new Date().toISOString() } : p.addon;
  await updateOrder(id, { status: 'delivered', pipeline: { ...p, gift, addon, deliveredAt: p.deliveredAt ?? new Date().toISOString() } });
}

// Erinnerung an Interessenten mit Gratis Plakat, die nach 24 Stunden nicht bestellt haben
export async function remindLeads() {
  const vor24h = new Date(Date.now() - 24 * 3600_000).toISOString();
  const vor72h = new Date(Date.now() - 72 * 3600_000).toISOString();
  const { data: leads } = await db()
    .from('leads')
    .select('*')
    .is('reminded_at', null)
    .lt('created_at', vor24h)
    .gt('created_at', vor72h)
    .limit(10);
  const done = new Set<string>();
  for (const l of leads ?? []) {
    const email = String(l.email).toLowerCase();
    await db().from('leads').update({ reminded_at: new Date().toISOString() }).eq('id', l.id);
    if (done.has(email)) continue;
    done.add(email);
    // schon bestellt und bezahlt? dann keine Erinnerung
    const { data: o } = await db().from('orders').select('id').ilike('email', email).neq('status', 'new').limit(1);
    if (o?.length) continue;
    // nur eine Erinnerung pro Adresse, auch bei mehreren Plakaten
    const { data: alt } = await db().from('leads').select('id').ilike('email', email).not('reminded_at', 'is', null).neq('id', l.id).limit(1);
    if (alt?.length) continue;
    const bild = l.poster_url && !String(l.poster_url).startsWith('http') ? await signedUrl(l.poster_url, 60 * 60 * 24 * 14) : l.poster_url;
    const lsite = l.data?.site === 'en' ? 'en' : 'de';
    const weiter = l.token ? `${siteUrl(lsite)}/?w=${l.id}&t=${l.token}` : `${siteUrl(lsite)}/#erstellen`;
    await mailPosterReminder(l.email, bild, l.data?.b ?? '', weiter, lsite).catch((e) => console.error('Erinnerung', e?.message ?? e));
  }
}

// Bewertungsanfrage 48 Stunden nach der Lieferung, einmal pro Bestellung
export async function askReviews() {
  const vor48h = new Date(Date.now() - 48 * 3600_000).toISOString();
  const { data: orders } = await db()
    .from('orders')
    .select('*')
    .eq('status', 'delivered')
    .lt('pipeline->>deliveredAt', vor48h)
    .is('pipeline->>reviewAsked', null)
    .limit(10);
  for (const o of orders ?? []) {
    await updateOrder(o.id, { pipeline: { ...(o.pipeline ?? {}), reviewAsked: new Date().toISOString() } });
    await mailReviewRequest(o).catch((e) => console.error('Bewertungsanfrage', e?.message ?? e));
  }
}

// Bausteine für den Schnitt bei Shotstack
async function renderOpts(o: any, p: any) {
  // Szenen, die das Videomodell abgelehnt hat, stehen als 'bild:<Pfad>' in der Liste
  const stills = p.clips.map((c: string) => String(c).startsWith('bild:'));
  const clips = await Promise.all(p.clips.map((c: string) => signedUrl(String(c).replace(/^bild:/, ''))));
  const voices = await Promise.all((p.voices ?? []).map((v: string | null) => (v ? signedUrl(v) : null)));
  const briefVoice = p.briefVoice ? await signedUrl(p.briefVoice) : null;
  const song = p.song ? await signedUrl(p.song) : null;
  const images = await Promise.all((p.images ?? []).map((i: string) => signedUrl(i)));
  const music = p.music ? await signedUrl(p.music) : null;
  // Längen messen, damit kein Satz abgeschnitten wird
  const [voiceLen, briefLen, musicLen] = await Promise.all([
    Promise.all(voices.map((v: string | null) => urlSeconds(v))),
    urlSeconds(briefVoice),
    urlSeconds(music),
  ]);
  // Eingezeichnete schwarze Balken in den Szenenbildern erkennen (gelten auch für die Clips daraus)
  const balkenListe = await Promise.all(
    images.map(async (u: string) => {
      try {
        const r = await fetch(u);
        return r.ok ? await balken(Buffer.from(await r.arrayBuffer())) : null;
      } catch {
        return null;
      }
    })
  );
  return { clips, standbild: stills, langeClips: p.vidLang ?? [], voices, voiceLen, briefVoice, briefLen, images, musicLen, balken: balkenListe, widmung: o.script.widmung || o.data.widmung, song, music, en: o.data?.sprache === 'English' };
}

// Hochformat für Instagram und TikTok, nur auf Wunsch. Jeder Aufruf bringt es einen Schritt weiter.
export async function hochformat(o: any): Promise<{ url?: string; pending?: boolean; error?: string }> {
  const p = o.pipeline ?? {};
  if (!o.film_url) return { error: 'kein_film' };
  if (p.filmHoch) return { url: await signedUrl(p.filmHoch, 60 * 60 * 6) };
  if (p.renderIdHoch && !p.hochFailed) {
    try {
      const h = await checkRender(p.renderIdHoch);
      if (!h) return { pending: true };
      const path = await mirror(h, `${o.id}/film_hochformat.mp4`);
      await updateOrder(o.id, { pipeline: { ...p, filmHoch: path } });
      return { url: await signedUrl(path, 60 * 60 * 6) };
    } catch {
      await updateOrder(o.id, { pipeline: { ...p, hochFailed: true } });
      return { error: 'fehler' };
    }
  }
  if (p.cleaned || !p.clips?.length) return { error: 'abgelaufen' };
  const renderIdHoch = await submitRender({ ...(await renderOpts(o, p)), hoch: true });
  await updateOrder(o.id, { pipeline: { ...p, renderIdHoch, hochFailed: false } });
  return { pending: true };
}

// 30 Tage nach der Lieferung: Zwischendateien löschen, nur was der Kunde bekommen hat bleibt
export async function aufraeumen(limit = 3) {
  const vor30t = new Date(Date.now() - 30 * 24 * 3600_000).toISOString();
  const { data: rows } = await db()
    .from('orders')
    .select('*')
    .eq('status', 'delivered')
    .lt('pipeline->>deliveredAt', vor30t)
    .is('pipeline->>cleaned', null)
    .limit(limit);
  for (const o of rows ?? []) {
    const p = o.pipeline ?? {};
    const behalten = new Set([o.film_url, p.filmHoch, p.poster, p.song, p.book, p.hoer].filter(Boolean));
    const weg: string[] = [];
    for (const ordner of [o.id, `${o.id}/hoer`]) {
      const { data: files } = await db().storage.from('media').list(ordner, { limit: 1000 });
      for (const f of files ?? []) {
        if (!f.id) continue; // Unterordner
        const pfad = `${ordner}/${f.name}`;
        if (!behalten.has(pfad)) weg.push(pfad);
      }
    }
    for (let i = 0; i < weg.length; i += 100) {
      const { error } = await db().storage.from('media').remove(weg.slice(i, i + 100));
      if (error) throw error;
    }
    await updateOrder(o.id, { pipeline: { ...p, cleaned: new Date().toISOString() } });
  }
}

// Fehler lesbar machen, auch wenn die Meldung leer ist (zum Beispiel bei fal.ai Validierungsfehlern)
function fehlerText(e: any): string {
  const teile = [e?.name && e.name !== 'Error' ? e.name : '', e?.status ? `Status ${e.status}` : '', e?.message || ''];
  let body = '';
  try { body = e?.body ? JSON.stringify(e.body) : ''; } catch {}
  const t = [...teile, body].filter(Boolean).join(' ').trim();
  if (t) return t;
  try { return JSON.stringify(e, Object.getOwnPropertyNames(e ?? {})).slice(0, 1500) || String(e); } catch { return String(e); }
}
