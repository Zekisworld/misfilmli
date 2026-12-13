'use client';
import { useState } from 'react';

export default function ReviewForm({ id, t, start }: { id: string; t: string; start: number }) {
  const [stars, setStars] = useState(start >= 1 && start <= 5 ? start : 0);
  const [text, setText] = useState('');
  const [name, setName] = useState('');
  const [ort, setOrt] = useState('');
  const [publish, setPublish] = useState(true);
  const [state, setState] = useState<'' | 'busy' | 'done'>('');
  const [err, setErr] = useState('');

  async function send() {
    setErr('');
    if (!stars) return setErr('Bitte wähle 1 bis 5 Sterne.');
    setState('busy');
    const r = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, t, stars, text, name, ort, publish }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      setState('');
      return setErr(j.error ?? 'Das hat nicht geklappt.');
    }
    setState('done');
  }

  if (state === 'done') return <div className="card"><h2>Danke für deine Bewertung!</h2><p>Sie hilft uns sehr.</p></div>;

  return (
    <div className="card">
      <div role="radiogroup" aria-label="Sterne" style={{ fontSize: 40, letterSpacing: 4 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} role="radio" aria-checked={stars === n} aria-label={`${n} Sterne`} onClick={() => setStars(n)}
            style={{ background: 'none', border: 0, cursor: 'pointer', fontSize: 40, color: n <= stars ? '#ffcc33' : '#ddd', padding: 0 }}>★</button>
        ))}
      </div>
      <p><label>Was hat euch gefallen, was können wir besser machen?<br />
        <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={800} placeholder="z.B. Wie hat die beschenkte Person reagiert?" /></label></p>
      <div className="row">
        <label>Vorname<br /><input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} style={{ padding: 10, borderRadius: 10, border: '2px solid #eadfe6' }} /></label>
        <label>Ort<br /><input value={ort} onChange={(e) => setOrt(e.target.value)} maxLength={40} style={{ padding: 10, borderRadius: 10, border: '2px solid #eadfe6' }} /></label>
      </div>
      <p><label><input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} /> Meine Bewertung darf mit Vorname und Ort auf misfilmli.ch erscheinen.</label></p>
      {err && <p className="err">{err}</p>}
      <button className="btn" disabled={state === 'busy'} onClick={send}>{state === 'busy' ? 'Einen Moment ...' : 'Bewertung senden'}</button>
    </div>
  );
}
