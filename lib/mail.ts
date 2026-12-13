import { Resend } from 'resend';
import { env, siteUrl } from './config';

const esc = (s: string) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

async function send(to: string, subject: string, html: string) {
  const resend = new Resend(env('RESEND_API_KEY'));
  const { error } = await resend.emails.send({ from: env('MAIL_FROM'), to, subject, html });
  if (error) throw new Error(`Mail Fehler: ${error.message}`);
}

const wrap = (inner: string) =>
  `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#1d1630">${inner}<p style="color:#888;font-size:13px;margin-top:32px">misfilmli</p></div>`;
const button = (href: string, label: string) =>
  `<p><a href="${href}" style="display:inline-block;background:#d6215b;color:#fff;padding:14px 24px;border-radius:999px;text-decoration:none;font-weight:bold">${label}</a></p>`;

export const statusLink = (o: any) => `${siteUrl()}/bestellung/${o.id}?t=${o.token}`;

export async function mailOrderReceived(o: any) {
  await send(o.email, 'Danke für deine Bestellung',
    wrap(`<h2>Danke für deine Bestellung</h2><p>Wir schreiben jetzt euer Drehbuch. In rund einer Stunde bekommst du es zur Freigabe.</p>${button(statusLink(o), 'Bestellung ansehen')}`));
}

export async function mailScriptReady(o: any) {
  await send(o.email, 'Euer Drehbuch ist fertig',
    wrap(`<h2>Euer Drehbuch: ${esc(o.script?.titel)}</h2><p>Lies es durch und gib es frei. Danach produzieren wir euren Film, spätestens 48 Stunden später ist er da.</p>${button(statusLink(o), 'Drehbuch ansehen und freigeben')}`));
}

export async function mailFilmReady(o: any, links: { film: string; lied?: string | null; buch?: string | null; hoer?: string | null; plakat?: string | null }) {
  const extra = [
    links.plakat && `<li><a href="${links.plakat}">Euer Filmplakat</a></li>`,
    links.lied && `<li><a href="${links.lied}">Euer Lied als MP3</a></li>`,
    links.buch && `<li><a href="${links.buch}">Euer Bilderbuch als PDF</a></li>`,
    links.hoer && `<li><a href="${links.hoer}">Euer Hörspiel als MP3</a></li>`,
  ].filter(Boolean).join('');
  await send(o.email, 'Euer Film ist da',
    wrap(`<h2>Euer Film ist da</h2><p>Hier könnt ihr ihn ansehen und herunterladen. Die Links sind 30 Tage gültig.</p>${button(links.film, 'Film ansehen')}${extra ? `<p>Dazu gehört:</p><ul>${extra}</ul>` : ''}<p>Viel Freude beim Verschenken!</p>`));
}

export async function mailAdmin(subject: string, text: string) {
  const to = process.env.ADMIN_EMAIL;
  if (!to) return;
  await send(to, `misfilmli: ${subject}`, wrap(`<p>${esc(text)}</p>${button(`${siteUrl()}/admin`, 'Zur Kontrollseite')}`));
}
