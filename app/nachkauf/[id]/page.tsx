import type { Metadata } from 'next';
import { getOrder } from '@/lib/db';
import { EXTRAS, NACHKAUF_TEXT, nachkaufOptionen } from '@/lib/config';
import Auswahl from './Auswahl';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const metadata: Metadata = { title: 'Extras dazunehmen · misfilmli', robots: { index: false, follow: false } };

// Extras nach der Lieferung dazukaufen, erreichbar über den Link in der Liefermail
export default async function Nachkauf({ params, searchParams }: { params: { id: string }; searchParams: { t?: string; ok?: string } }) {
  const o = await getOrder(params.id).catch(() => null);
  if (!o || o.token !== searchParams.t) return <h1>Bestellung nicht gefunden</h1>;
  const p = o.pipeline ?? {};
  const inArbeit = o.status === 'addon' || (p.addon && !p.addon.doneAt);

  if (searchParams.ok || inArbeit) {
    return (
      <>
        <h1>Danke, deine Extras sind in Arbeit</h1>
        <p>Wir machen sie aus euren Figuren und eurer Geschichte. Sobald alles fertig ist, meist innert 24 Stunden, bekommst du eine Mail mit den Links zum Herunterladen.</p>
        {(p.addon?.items ?? []).includes('lied') && <p className="mute">Beim Lied schneiden wir euren Film neu, damit es im Abspann läuft. Die Geschenkseite zeigt danach automatisch die neue Version.</p>}
        <a className="btn ghost" href={`/bestellung/${o.id}?t=${o.token}`}>Zur Bestellung</a>
      </>
    );
  }

  const optionen = nachkaufOptionen(o).map((k) => ({ k, titel: EXTRAS[k].title, chf: EXTRAS[k].chf, text: NACHKAUF_TEXT[k] }));
  if (!optionen.length) {
    return (
      <>
        <h1>Alle Extras sind schon dabei</h1>
        <p>Zu eurem Film gehören bereits alle Extras, die wir anbieten.</p>
        <a className="btn ghost" href={`/bestellung/${o.id}?t=${o.token}`}>Zur Bestellung</a>
      </>
    );
  }

  return (
    <>
      <p className="pill">Für «{o.script?.titel ?? 'euren Film'}»</p>
      <h1 style={{ fontSize: 'clamp(30px,5vw,44px)', margin: '12px 0 6px' }}>Noch mehr zum Auspacken</h1>
      <p className="mute" style={{ marginTop: 0 }}>Wir machen die Extras aus euren Figuren und eurer Geschichte. Du musst nichts mehr ausfüllen.</p>
      <Auswahl id={o.id} t={o.token} optionen={optionen} />
    </>
  );
}
