import { Resend } from 'resend';
import { env, siteUrl } from './config';
import { SITES, siteOf, type Site } from './site';

const esc = (s: string) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

// Absender: die eigene Domain ist bei Resend bestätigt, die Testadresse von Resend wird ersetzt
const absender = () => {
  const f = process.env.MAIL_FROM ?? '';
  return !f || f.includes('resend.dev') ? 'misfilmli <hallo@misfilmli.ch>' : f;
};

// Auf true setzen, sobald ourmoviegift.com bei Resend bestätigt ist
const EN_MAIL_VERIFIED = false;

async function send(to: string, subject: string, html: string, site: Site = 'de') {
  const resend = new Resend(env('RESEND_API_KEY'));
  // Englische Mails gehen von ourmoviegift.com raus, sobald die Domain bei Resend bestätigt ist
  const from = site === 'en' ? (EN_MAIL_VERIFIED ? SITES.en.from : 'Our Movie Gift <hallo@misfilmli.ch>') : absender();
  // Antworten auf englische Mails landen vorerst bei hallo@misfilmli.ch, bis hello@ourmoviegift.com Mails empfangen kann
  const { error } = await resend.emails.send({ from, to, subject, html, replyTo: SITES.de.mail });
  if (error) throw new Error(`Mail Fehler: ${error.message}`);
}

const wrap = (inner: string, site: Site = 'de') =>
  `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#1d1630">${inner}<p style="color:#888;font-size:13px;margin-top:32px">${SITES[site].name}</p></div>`;
const button = (href: string, label: string) =>
  `<p><a href="${href}" style="display:inline-block;background:#d6215b;color:#fff;padding:14px 24px;border-radius:999px;text-decoration:none;font-weight:bold">${label}</a></p>`;

export const statusLink = (o: any) => `${siteUrl(o)}/bestellung/${o.id}?t=${o.token}`;

export async function mailOrderReceived(o: any) {
  if (siteOf(o) === 'en') {
    await send(o.email, 'Thank you for your order',
      wrap(`<h2>Thank you for your order</h2><p>We are writing your script now. In about an hour you will get it to approve.</p>${button(statusLink(o), 'View your order')}`, 'en'), 'en');
    return;
  }
  await send(o.email, 'Danke für deine Bestellung',
    wrap(`<h2>Danke für deine Bestellung</h2><p>Wir schreiben jetzt euer Drehbuch. In rund einer Stunde bekommst du es zur Freigabe.</p>${button(statusLink(o), 'Bestellung ansehen')}`));
}

export async function mailScriptReady(o: any) {
  if (siteOf(o) === 'en') {
    await send(o.email, 'Your script is ready',
      wrap(`<h2>Your script: ${esc(o.script?.titel)}</h2><p>Read it and approve it. Then we produce your movie, it arrives within 48 hours.</p>${button(statusLink(o), 'Read and approve the script')}`, 'en'), 'en');
    return;
  }
  await send(o.email, 'Euer Drehbuch ist fertig',
    wrap(`<h2>Euer Drehbuch: ${esc(o.script?.titel)}</h2><p>Lies es durch und gib es frei. Danach produzieren wir euren Film, spätestens 48 Stunden später ist er da.</p>${button(statusLink(o), 'Drehbuch ansehen und freigeben')}`));
}

export async function mailFilmReady(o: any, links: { film: string; lied?: string | null; buch?: string | null; hoer?: string | null; plakat?: string | null; hoch?: string | null; geschenk?: string; nachkauf?: string | null }, nachkauf = false) {
  if (siteOf(o) === 'en') return mailFilmReadyEn(o, links, nachkauf);
  const extra = [
    links.plakat && `<li><a href="${links.plakat}">Euer Filmplakat</a></li>`,
    links.hoch && `<li><a href="${links.hoch}">Film im Hochformat für Instagram und TikTok</a></li>`,
    links.lied && `<li><a href="${links.lied}">Euer Lied als MP3</a></li>`,
    links.buch && `<li><a href="${links.buch}">Euer Bilderbuch als PDF</a></li>`,
    links.hoer && `<li><a href="${links.hoer}">Euer Hörspiel als MP3</a></li>`,
  ].filter(Boolean).join('');
  const mehr = links.nachkauf
    ? `<div style="background:#fdeef3;border-radius:14px;padding:16px 18px;margin:24px 0"><p style="margin:0 0 6px"><b>Noch mehr zum Auspacken</b></p><p style="margin:0">Lied im Abspann, Bilderbuch oder Hörspiel kannst du jetzt noch dazunehmen. Wir machen es aus euren Figuren und eurer Geschichte, ohne dass du nochmals etwas ausfüllen musst.</p>${button(links.nachkauf, 'Extras ansehen')}</div>`
    : '';
  if (nachkauf) {
    await send(o.email, 'Deine Extras sind da',
      wrap(`<h2>Deine Extras sind da</h2><p>Hier ist alles zum Herunterladen. Die Links sind 30 Tage gültig.</p>${extra ? `<ul>${extra}</ul>` : ''}${button(links.film, 'Film herunterladen')}${links.geschenk ? `<p>Die Geschenkseite zeigt jetzt die neuste Version: <a href="${links.geschenk}">Geschenkseite öffnen</a></p>` : ''}${mehr}`));
    return;
  }
  await send(o.email, 'Euer Film ist da',
    wrap(`<h2>Euer Film ist da</h2>${links.geschenk ? `<p>Am schönsten verschenkst du ihn mit der Geschenkseite: Schick diesen Link an ${esc(o.data?.b ?? 'die beschenkte Person')}. Dort öffnet sich der Film mit Plakat und Widmung.</p>${button(links.geschenk, 'Geschenkseite öffnen')}` : ''}<p>Den Film als Datei zum Herunterladen findest du hier. Die Links sind 30 Tage gültig.</p>${button(links.film, 'Film herunterladen')}${extra ? `<p>Dazu gehört:</p><ul>${extra}</ul>` : ''}<p>Viel Freude beim Verschenken!</p>${mehr}`));
}

async function mailFilmReadyEn(o: any, links: any, nachkauf: boolean) {
  const extra = [
    links.plakat && `<li><a href="${links.plakat}">Your movie poster</a></li>`,
    links.hoch && `<li><a href="${links.hoch}">Vertical version for Instagram and TikTok</a></li>`,
    links.lied && `<li><a href="${links.lied}">Your song as MP3</a></li>`,
    links.buch && `<li><a href="${links.buch}">Your picture book as PDF</a></li>`,
    links.hoer && `<li><a href="${links.hoer}">Your audio story as MP3</a></li>`,
  ].filter(Boolean).join('');
  const more = links.nachkauf
    ? `<div style="background:#fdeef3;border-radius:14px;padding:16px 18px;margin:24px 0"><p style="margin:0 0 6px"><b>Even more to unwrap</b></p><p style="margin:0">You can still add a song in the end credits, a picture book or an audio story. We make it from your characters and your story, nothing to fill in again.</p>${button(links.nachkauf, 'See the extras')}</div>`
    : '';
  if (nachkauf) {
    await send(o.email, 'Your extras are ready',
      wrap(`<h2>Your extras are ready</h2><p>Here is everything to download. The links work for 30 days.</p>${extra ? `<ul>${extra}</ul>` : ''}${button(links.film, 'Download the movie')}${links.geschenk ? `<p>The gift page now shows the newest version: <a href="${links.geschenk}">Open the gift page</a></p>` : ''}${more}`, 'en'), 'en');
    return;
  }
  await send(o.email, 'Your movie is here',
    wrap(`<h2>Your movie is here</h2>${links.geschenk ? `<p>The nicest way to give it: send this link to ${esc(o.data?.b ?? 'them')}. It opens the movie with the poster and your dedication.</p>${button(links.geschenk, 'Open the gift page')}` : ''}<p>You can download the movie file here. The links work for 30 days.</p>${button(links.film, 'Download the movie')}${extra ? `<p>Also included:</p><ul>${extra}</ul>` : ''}<p>Enjoy giving it!</p>${more}`, 'en'), 'en');
}

export async function mailAdmin(subject: string, text: string) {
  const to = process.env.ADMIN_EMAIL;
  if (!to) return;
  await send(to, `misfilmli: ${subject}`, wrap(`<p>${esc(text)}</p>${button(`${siteUrl()}/admin`, 'Zur Kontrollseite')}`));
}

// Gratis Filmplakat: sofort nach dem Erstellen, damit es der Kunde behalten kann
export async function mailPoster(to: string, posterUrl: string, b: string, weiter: string, site: Site = 'de') {
  if (site === 'en') {
    await send(to, 'Your movie poster is here',
      wrap(`<h2>Your movie poster${b ? ` for ${esc(b)}` : ''}</h2><p>This is what you look like as movie characters. The poster is yours to keep, even without an order.</p><p><img src="${posterUrl}" alt="Your movie poster" style="width:100%;max-width:360px;border-radius:12px"></p><p>For the whole movie we only need a few questions about your story, about 5 minutes.</p>${button(weiter, 'Continue here')}`, 'en'), 'en');
    return;
  }
  await send(to, 'Euer Filmplakat ist da',
    wrap(`<h2>Euer Filmplakat${b ? ` für ${esc(b)}` : ''}</h2><p>So seht ihr als Filmfiguren aus. Das Plakat gehört dir, auch ohne Bestellung.</p><p><img src="${posterUrl}" alt="Euer Filmplakat" style="width:100%;max-width:360px;border-radius:12px"></p><p>Für den ganzen Film fehlen nur noch ein paar Fragen zu eurer Geschichte, rund 5 Minuten.</p>${button(weiter, 'Hier weitermachen')}`));
}

// Eine einzige Erinnerung, 24 Stunden später, nur wenn noch nicht bestellt wurde
export async function mailPosterReminder(to: string, posterUrl: string | null, b: string, weiter: string, site: Site = 'de') {
  if (site === 'en') {
    await send(to, 'Your movie is still waiting for you',
      wrap(`<h2>Your movie is still waiting for you</h2><p>Yesterday you made your movie poster${b ? ` for ${esc(b)}` : ''}. In 48 hours your characters become a whole animated movie with a narrator.</p>${posterUrl ? `<p><img src="${posterUrl}" alt="Your movie poster" style="width:100%;max-width:300px;border-radius:12px"></p>` : ''}${button(weiter, 'Continue with your poster')}<p style="color:#888;font-size:13px">This is our only reminder. We won't write again.</p>`, 'en'), 'en');
    return;
  }
  await send(to, 'Euer Film wartet noch auf euch',
    wrap(`<h2>Euer Film wartet noch auf euch</h2><p>Gestern hast du euer Filmplakat${b ? ` für ${esc(b)}` : ''} erstellt. Aus euren Figuren wird in 48 Stunden ein ganzer Film, erzählt auf Schweizerdeutsch oder Hochdeutsch.</p>${posterUrl ? `<p><img src="${posterUrl}" alt="Euer Filmplakat" style="width:100%;max-width:300px;border-radius:12px"></p>` : ''}${button(weiter, 'Beim Plakat weitermachen')}<p style="color:#888;font-size:13px">Das ist die einzige Erinnerung. Danach schreiben wir dir nicht mehr.</p>`));
}

// Bewertungsanfrage zwei Tage nach dem fertigen Film
export async function mailReviewRequest(o: any) {
  const link = `${siteUrl(o)}/bewertung/${o.id}?t=${o.token}`;
  const sterne = [5, 4, 3, 2, 1]
    .map((n) => `<a href="${link}&s=${n}" style="text-decoration:none;font-size:28px;color:#ffcc33">${'★'.repeat(n)}<span style="color:#ddd">${'★'.repeat(5 - n)}</span></a>`)
    .join('<br>');
  if (siteOf(o) === 'en') {
    await send(o.email, 'How did you like your movie?',
      wrap(`<h2>How did you like your movie?</h2><p>We hope ${esc(o.data?.b ?? '')} loved "${esc(o.script?.titel ?? 'your movie')}". Your honest opinion helps us and others looking for a gift. One click is enough:</p><p>${sterne}</p>${button(link, 'Write a review')}<p style="color:#888;font-size:13px">This is our only request. Thank you!</p>`, 'en'), 'en');
    return;
  }
  await send(o.email, 'Wie hat euer Film gefallen?',
    wrap(`<h2>Wie hat euer Film gefallen?</h2><p>Wir hoffen, ${esc(o.data?.b ?? '')} hatte Freude an «${esc(o.script?.titel ?? 'eurem Film')}». Deine ehrliche Meinung hilft uns und anderen, die ein Geschenk suchen. Ein Klick reicht:</p><p>${sterne}</p>${button(link, 'Bewertung schreiben')}<p style="color:#888;font-size:13px">Das ist die einzige Anfrage. Danke!</p>`));
}
