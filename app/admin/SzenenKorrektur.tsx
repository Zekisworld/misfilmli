'use client';
import { useState } from 'react';

type Szene = { nr: number; ab: string; text: string; bild: string | null };
type Art = '' | 'video' | 'bild' | 'text';
type Eintrag = { art: Art; hinweis: string; text: string };

// Eine oder mehrere Szenen eines fertigen Films korrigieren, ohne den ganzen Film neu zu produzieren.
export default function SzenenKorrektur({ id, szenen }: { id: string; szenen: Szene[] }) {
  const [offen, setOffen] = useState(false);
  const [wahl, setWahl] = useState<Record<number, Eintrag>>({});
  const [busy, setBusy] = useState(false);

  const setze = (nr: number, teil: Partial<Eintrag>, s: Szene) =>
    setWahl((w) => ({ ...w, [nr]: { art: '', hinweis: '', text: s.text, ...w[nr], ...teil } }));
  const gewaehlt = Object.entries(wahl).filter(([, e]) => e.art);

  async function senden() {
    if (!gewaehlt.length) return;
    setBusy(true);
    const korrekturen = gewaehlt.map(([nr, e]) => ({ szene: Number(nr), art: e.art, hinweis: e.hinweis, text: e.text }));
    const res = await fetch(`/api/admin/${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'scene_fix', korrekturen }),
    });
    setBusy(false);
    if (!res.ok) alert((await res.json().catch(() => ({}))).error ?? 'Fehler');
    else {
      alert(`${korrekturen.length} Szene${korrekturen.length > 1 ? 'n werden' : ' wird'} korrigiert. In etwa 10 bis 20 Minuten kommt die Mail, dass der Film wieder auf dich wartet.`);
      location.reload();
    }
  }

  if (!offen)
    return (
      <button className="btn ghost" style={{ marginTop: 8 }} onClick={() => setOffen(true)}>
        Szenen korrigieren
      </button>
    );

  const knopf = (nr: number, s: Szene, art: Art, label: string) => {
    const aktiv = wahl[nr]?.art === art;
    return (
      <button
        type="button"
        onClick={() => setze(nr, { art: aktiv ? '' : art }, s)}
        style={{
          padding: '6px 10px', borderRadius: 999, fontSize: 13, cursor: 'pointer',
          border: aktiv ? '2px solid #e8457a' : '1px solid #ccc', background: aktiv ? '#ffe6ef' : '#fff',
        }}
      >
        {label}
      </button>
    );
  };

  return (
    <div style={{ marginTop: 12 }}>
      <p className="mute">
        Markiere bei jeder Szene, die nicht passt, was falsch ist. Du kannst beliebig viele Szenen auf einmal korrigieren.
      </p>
      <div style={{ display: 'grid', gap: 10 }}>
        {szenen.map((s) => {
          const e = wahl[s.nr];
          return (
            <div key={s.nr} style={{ border: e?.art ? '2px solid #e8457a' : '1px solid #ddd', borderRadius: 12, padding: 8, background: '#fff' }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                {s.bild && <img src={s.bild} alt="" style={{ width: 96, height: 54, objectFit: 'cover', borderRadius: 8, flexShrink: 0 }} />}
                <span style={{ fontSize: 14 }}><b>{s.nr}</b> <span className="mute">ab {s.ab}</span><br />{s.text}</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                {knopf(s.nr, s, 'video', 'Bewegung falsch')}
                {knopf(s.nr, s, 'bild', 'Figuren falsch')}
                {knopf(s.nr, s, 'text', 'Satz ändern')}
              </div>
              {e?.art === 'text' && (
                <textarea
                  value={e.text}
                  onChange={(ev) => setze(s.nr, { text: ev.target.value }, s)}
                  rows={2}
                  style={{ width: '100%', marginTop: 8 }}
                  placeholder="Neuer Satz auf Hochdeutsch, Namen so geschrieben, wie sie klingen sollen"
                />
              )}
              {(e?.art === 'video' || e?.art === 'bild') && (
                <textarea
                  value={e.hinweis}
                  onChange={(ev) => setze(s.nr, { hinweis: ev.target.value }, s)}
                  rows={2}
                  style={{ width: '100%', marginTop: 8 }}
                  placeholder={e.art === 'video' ? 'Was ist falsch? z.B. läuft rückwärts, streckt die Zunge raus' : 'Was ist falsch? z.B. zwei Frauen statt Mann und Frau'}
                />
              )}
            </div>
          );
        })}
      </div>
      <div className="row" style={{ marginTop: 12, position: 'sticky', bottom: 8 }}>
        <button className="btn" disabled={busy || !gewaehlt.length} onClick={senden}>
          {busy ? 'Wird gestartet …' : gewaehlt.length ? `${gewaehlt.length} Szene${gewaehlt.length > 1 ? 'n' : ''} korrigieren` : 'Szenen markieren'}
        </button>
        <button className="btn ghost" disabled={busy} onClick={() => { setWahl({}); setOffen(false); }}>Abbrechen</button>
      </div>
    </div>
  );
}
