'use client';
import { useState } from 'react';

export default function ScriptActions({ id, t, changes, en = false }: { id: string; t: string; changes: number; en?: boolean }) {
  const T = (de: string, eng: string) => (en ? eng : de);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');

  async function call(path: string, body: any) {
    setBusy(true);
    setMsg('');
    const res = await fetch(`/api/orders/${id}/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ t, ...body }),
    });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setMsg(j.error ?? T('Das hat nicht geklappt', 'That did not work'));
    location.reload();
  }

  return (
    <div className="card">
      <h2>{T('Passt alles?', 'All good?')}</h2>
      <p>{T('Wenn du freigibst, produzieren wir euren Film. Spätestens 24 Stunden später ist er da.', 'Once you approve, we produce your movie. It arrives within 24 hours.')}</p>
      <div className="row">
        <button className="btn" disabled={busy} onClick={() => call('approve', {})}>{T('Drehbuch freigeben', 'Approve the script')}</button>
      </div>
      {changes < 2 && (
        <>
          <h3 style={{ marginTop: 28 }}>{T('Oder eine Änderung wünschen', 'Or ask for a change')}</h3>
          <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={T('Was sollen wir anders machen?', 'What should we change?')} maxLength={1000} />
          <div className="row">
            <button className="btn ghost" disabled={busy || !text.trim()} onClick={() => call('change', { text })}>{T('Änderung schicken', 'Send change request')}</button>
          </div>
        </>
      )}
      {msg && <p className="err">{msg}</p>}
    </div>
  );
}
