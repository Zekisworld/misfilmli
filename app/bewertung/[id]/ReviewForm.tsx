'use client';
import { useState } from 'react';

export default function ReviewForm({ id, t, start, en = false }: { id: string; t: string; start: number; en?: boolean }) {
  const T = (de: string, eng: string) => (en ? eng : de);
  const [stars, setStars] = useState(start >= 1 && start <= 5 ? start : 0);
  const [text, setText] = useState('');
  const [name, setName] = useState('');
  const [ort, setOrt] = useState('');
  const [publish, setPublish] = useState(true);
  const [state, setState] = useState<'' | 'busy' | 'done'>('');
  const [err, setErr] = useState('');

  async function send() {
    setErr('');
    if (!stars) return setErr(T('Bitte wähle 1 bis 5 Sterne.', 'Please choose 1 to 5 stars.'));
    setState('busy');
    const r = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, t, stars, text, name, ort, publish }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      setState('');
      return setErr(j.error ?? T('Das hat nicht geklappt.', 'That did not work.'));
    }
    setState('done');
  }

  if (state === 'done') return <div className="card"><h2>{T('Danke für deine Bewertung!', 'Thank you for your review!')}</h2><p>{T('Sie hilft uns sehr.', 'It helps us a lot.')}</p></div>;

  return (
    <div className="card">
      <div role="radiogroup" aria-label="Sterne" style={{ fontSize: 40, letterSpacing: 4 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} role="radio" aria-checked={stars === n} aria-label={`${n} ${T('Sterne', 'stars')}`} onClick={() => setStars(n)}
            style={{ background: 'none', border: 0, cursor: 'pointer', fontSize: 40, color: n <= stars ? '#ffcc33' : '#ddd', padding: 0 }}>★</button>
        ))}
      </div>
      <p><label>{T('Was hat euch gefallen, was können wir besser machen?', 'What did you like, what can we do better?')}<br />
        <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={800} placeholder={T('z.B. Wie hat die beschenkte Person reagiert?', 'e.g. How did they react?')} /></label></p>
      <div className="row">
        <label>{T('Vorname', 'First name')}<br /><input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} style={{ padding: 10, borderRadius: 10, border: '2px solid #eadfe6' }} /></label>
        <label>{T('Ort', 'City')}<br /><input value={ort} onChange={(e) => setOrt(e.target.value)} maxLength={40} style={{ padding: 10, borderRadius: 10, border: '2px solid #eadfe6' }} /></label>
      </div>
      <p><label><input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} /> {T('Meine Bewertung darf mit Vorname und Ort auf misfilmli.ch erscheinen.', 'My review may be shown with first name and city on ourmoviegift.com.')}</label></p>
      {err && <p className="err">{err}</p>}
      <button className="btn" disabled={state === 'busy'} onClick={send}>{state === 'busy' ? T('Einen Moment ...', 'One moment ...') : T('Bewertung senden', 'Send review')}</button>
    </div>
  );
}
