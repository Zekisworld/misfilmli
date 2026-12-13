'use client';
import { useState } from 'react';

export default function ScriptActions({ id, t, changes }: { id: string; t: string; changes: number }) {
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
    if (!res.ok) return setMsg(j.error ?? 'Das hat nicht geklappt');
    location.reload();
  }

  return (
    <div className="card">
      <h2>Passt alles?</h2>
      <p>Wenn du freigibst, produzieren wir euren Film. Spätestens 48 Stunden später ist er da.</p>
      <div className="row">
        <button className="btn" disabled={busy} onClick={() => call('approve', {})}>Drehbuch freigeben</button>
      </div>
      {changes < 2 && (
        <>
          <h3 style={{ marginTop: 28 }}>Oder eine Änderung wünschen</h3>
          <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Was sollen wir anders machen?" maxLength={1000} />
          <div className="row">
            <button className="btn ghost" disabled={busy || !text.trim()} onClick={() => call('change', { text })}>Änderung schicken</button>
          </div>
        </>
      )}
      {msg && <p className="err">{msg}</p>}
    </div>
  );
}
