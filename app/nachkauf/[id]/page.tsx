import type { Metadata } from 'next';
import { getOrder } from '@/lib/db';
import { extraPrice, NACHKAUF_TEXT, NACHKAUF_TEXT_EN, nachkaufOptionen } from '@/lib/config';
import { siteOf, money } from '@/lib/site';
import Auswahl from './Auswahl';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const metadata: Metadata = { title: 'Extras dazunehmen · misfilmli', robots: { index: false, follow: false } };

// Extras nach der Lieferung dazukaufen, erreichbar über den Link in der Liefermail
export default async function Nachkauf({ params, searchParams }: { params: { id: string }; searchParams: { t?: string; ok?: string } }) {
  const o = await getOrder(params.id).catch(() => null);
  if (!o || o.token !== searchParams.t) return <h1>Bestellung nicht gefunden</h1>;
  const p = o.pipeline ?? {};
  const site = siteOf(o);
  const en = site === 'en';
  const T = (de: string, eng: string) => (en ? eng : de);
  const inArbeit = o.status === 'addon' || (p.addon && !p.addon.doneAt);

  if (searchParams.ok || inArbeit) {
    return (
      <>
        <h1>{T('Danke, deine Extras sind in Arbeit', 'Thank you, your extras are in the works')}</h1>
        <p>{T('Wir machen sie aus euren Figuren und eurer Geschichte. Sobald alles fertig ist, meist innert 24 Stunden, bekommst du eine Mail mit den Links zum Herunterladen.', 'We make them from your characters and your story. As soon as everything is ready, usually within 24 hours, you get an email with the download links.')}</p>
        {(p.addon?.items ?? []).includes('lied') && <p className="mute">{T('Beim Lied schneiden wir euren Film neu, damit es im Abspann läuft. Die Geschenkseite zeigt danach automatisch die neue Version.', 'For the song we re-edit your movie so it plays in the end credits. The gift page then shows the new version automatically.')}</p>}
        <a className="btn ghost" href={`/bestellung/${o.id}?t=${o.token}`}>{T('Zur Bestellung', 'Back to your order')}</a>
      </>
    );
  }

  const optionen = nachkaufOptionen(o).map((k) => ({ k, titel: extraPrice(site, k).title, cents: extraPrice(site, k).cents, preis: money(site, extraPrice(site, k).cents), text: (en ? NACHKAUF_TEXT_EN : NACHKAUF_TEXT)[k] }));
  if (!optionen.length) {
    return (
      <>
        <h1>{T('Alle Extras sind schon dabei', 'You already have all extras')}</h1>
        <p>{T('Zu eurem Film gehören bereits alle Extras, die wir anbieten.', 'Your movie already comes with every extra we offer.')}</p>
        <a className="btn ghost" href={`/bestellung/${o.id}?t=${o.token}`}>{T('Zur Bestellung', 'Back to your order')}</a>
      </>
    );
  }

  return (
    <>
      <p className="pill">{en ? `For “${o.script?.titel ?? 'your movie'}”` : `Für «${o.script?.titel ?? 'euren Film'}»`}</p>
      <h1 style={{ fontSize: 'clamp(30px,5vw,44px)', margin: '12px 0 6px' }}>{T('Noch mehr zum Auspacken', 'Even more to unwrap')}</h1>
      <p className="mute" style={{ marginTop: 0 }}>{T('Wir machen die Extras aus euren Figuren und eurer Geschichte. Du musst nichts mehr ausfüllen.', 'We make the extras from your characters and your story. Nothing to fill in again.')}</p>
      <Auswahl id={o.id} t={o.token} optionen={optionen} en={en} />
    </>
  );
}
