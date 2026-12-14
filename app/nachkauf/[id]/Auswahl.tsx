'use client';
import { useState } from 'react';

type Option = { k: string; titel: string; cents: number; preis: string; text: string };

export default function Auswahl({ id, t, optionen, en = false }: { id: string; t: string; optionen: Option[]; en?: boolean }) {
  const T = (de: string, eng: string) => (en ? eng : de);
  const [wahl, setWahl] = useState<string[]>(optionen.map((o) => o.k));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const cents = optionen.filter((o) => wahl.includes(o.k)).reduce((a, o) => a + o.cents, 0);
  const summe = en ? `$${(cents / 100).toFixed(2)}` : `CHF ${cents % 100 ? (cents / 100).toFixed(2) : cents / 100}`;
  const toggle = (k: string) => setWahl((w) => (w.includes(k) ? w.filter((x) => x !== k) : [...w, k]));

  async function kaufen() {
    setBusy(true);
    setErr('');
    try {
      const r = await fetch('/api/nachkauf', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, t, items: wahl }) });
      const j = await r.json();
      if (!r.ok || !j.url) throw new Error(j.error || T('Das hat nicht geklappt.', 'That did not work.'));
      location.href = j.url;
    } catch (e: any) {
      setErr(e.message);
      setBusy(false);
    }
  }

  return (
    <>
      <div className="nk">
        {optionen.map((o) => {
          const an = wahl.includes(o.k);
          return (
            <button key={o.k} type="button" className={`nk-item${an ? ' an' : ''}`} onClick={() => toggle(o.k)} aria-pressed={an}>
              <img src={`/x/${o.k}.jpg`} alt="" />
              <span className="nk-txt">
                <b>{o.titel}</b>
                <span className="mute">{o.text}</span>
                <span className="nk-pr">+ {o.preis}</span>
              </span>
              <span className="nk-box" aria-hidden="true">{an ? '✓' : ''}</span>
            </button>
          );
        })}
      </div>
      <div className="row" style={{ alignItems: 'center' }}>
        <button className="btn" disabled={!wahl.length || busy} onClick={kaufen}>
          {busy ? T('Einen Moment …', 'One moment …') : wahl.length ? T(`Für ${summe} dazunehmen`, `Add for ${summe}`) : T('Extra wählen', 'Choose an extra')}
        </button>
        <span className="mute">{T('Bezahlen mit TWINT oder Karte', 'Pay by card, Apple Pay or Google Pay')}</span>
      </div>
      {err && <p className="err">{err}</p>}
    </>
  );
}
