'use client';
import { useState } from 'react';

type Szene = { nr: number; ab: string; text: string; bild: string | null };

// Einzelne Szenen eines fertigen Films korrigieren, ohne den ganzen Film neu zu produzieren.
export default function SzenenKorrektur({ id, szenen }: { id: string; szenen: Szene[] }) {
  const [offen, setOffen] = useState(false);
  const [nr, setNr] = useState<number | null>(null);
  const [art, setArt] = useState<'bild' | 'video' | 'text'>('video');
  const [hinweis, setHinweis] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  async function senden() {
    if (!nr) return;
    setBusy(true);
    const res = await fetch(`/api/admin/${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'scene_fix', szene: nr, art, hinweis, text }),
    });
    setBusy(false);
    if (!res.ok) alert((await res.json().catch(() => ({}))).error ?? 'Fehler');
    else {
      alert(`Szene ${nr} wird korrigiert. In etwa 10 bis 15 Minuten kommt die Mail, dass der Film wieder auf dich wartet.`);
      location.reload();
    }
  }

  if (!offen)
    return (
      <button className="btn ghost" style={{ marginTop: 8 }} onClick={() => setOffen(true)}>
        Eine Szene korrigieren
      </button>
    );

  return (
    <div style={{ marginTop: 12 }}>
      <p className="mute">Tippe auf die Szene, die nicht passt.</p>
      <div style={{ display: 'grid', gap: 8 }}>
        {szenen.map((s) => (
          <button
            key={s.nr}
            onClick={() => { setNr(s.nr); setText(s.text); }}
            style={{
              display: 'flex', gap: 10, alignItems: 'center', textAlign: 'left', padding: 6, borderRadius: 12,
              border: nr === s.nr ? '2px solid #e8457a' : '1px solid #ddd', background: '#fff', cursor: 'pointer',
            }}
          >
            {s.bild && <img src={s.bild} alt="" style={{ width: 96, height: 54, objectFit: 'cover', borderRadius: 8, flexShrink: 0 }} />}
            <span style={{ fontSize: 14 }}><b>{s.nr}</b> <span className="mute">ab {s.ab}</span><br />{s.text}</span>
          </button>
        ))}
      </div>

      {nr && (
        <div className="card" style={{ marginTop: 12 }}>
          <b>Szene {nr}: Was stimmt nicht?</b>
          <div style={{ display: 'grid', gap: 6, margin: '10px 0' }}>
            <label><input type="radio" checked={art === 'video'} onChange={() => setArt('video')} /> Bewegung falsch (rückwärts laufen, Zunge, Grimasse, komisches Gesicht)</label>
            <label><input type="radio" checked={art === 'bild'} onChange={() => setArt('bild')} /> Figuren falsch (falsche Person, jemand doppelt, fremde Person)</label>
            <label><input type="radio" checked={art === 'text'} onChange={() => setArt('text')} /> Sprecher: Satz ändern oder neu sprechen</label>
          </div>
          {art === 'text' ? (
            <>
              <p className="mute">Satz auf Hochdeutsch schreiben, der Sprecher macht daraus Mundart. Namen so schreiben, wie sie klingen sollen.</p>
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} style={{ width: '100%' }} />
            </>
          ) : (
            <>
              <p className="mute">Kurz beschreiben, was falsch ist (freiwillig, hilft aber).</p>
              <textarea value={hinweis} onChange={(e) => setHinweis(e.target.value)} rows={2} style={{ width: '100%' }} placeholder="z.B. Kueche läuft rückwärts zur Tür" />
            </>
          )}
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn" disabled={busy} onClick={senden}>{busy ? 'Wird gestartet …' : `Szene ${nr} korrigieren`}</button>
            <button className="btn ghost" disabled={busy} onClick={() => { setNr(null); setOffen(false); }}>Abbrechen</button>
          </div>
        </div>
      )}
    </div>
  );
}
