'use client';
import { useEffect, useState } from 'react';

type Szene = { nr: number; ab: string; text: string; bild: string | null };
type Art = '' | 'video' | 'bild' | 'text' | 'widmung' | 'brief';
type Eintrag = { art: Art; hinweis: string; text: string; ok: boolean };

const LABEL: Record<string, string> = { video: 'Bewegung falsch', bild: 'Figuren falsch', text: 'Satz ändern', widmung: 'Schlusstext', brief: 'Brief' };
// Schlusstext und Brief stehen unter eigenen Nummern, damit sie mit den Szenen gespeichert werden
const WIDMUNG = 9001, BRIEF = 9002;

// Eine oder mehrere Szenen eines fertigen Films korrigieren, ohne den ganzen Film neu zu produzieren.
// Jede Korrektur wird mit dem Häkchen gespeichert (bleibt auch nach Neuladen erhalten) und erst am Schluss gemeinsam abgeschickt.
export default function SzenenKorrektur({ id, szenen, widmung, brief }: { id: string; szenen: Szene[]; widmung: string; brief: string }) {
  const key = `mf_korrektur_${id}`;
  const [offen, setOffen] = useState(false);
  const [wahl, setWahl] = useState<Record<number, Eintrag>>({});
  const [busy, setBusy] = useState(false);

  // Gespeicherte Korrekturen aus dem Browser laden
  useEffect(() => {
    try {
      const s = localStorage.getItem(key);
      if (s) {
        const w = JSON.parse(s);
        setWahl(w);
        if (Object.keys(w).length) setOffen(true);
      }
    } catch {}
  }, [key]);

  const merken = (w: Record<number, Eintrag>) => {
    try {
      const nurOk = Object.fromEntries(Object.entries(w).filter(([, e]) => e.ok && e.art));
      localStorage.setItem(key, JSON.stringify(nurOk));
    } catch {}
  };

  const setze = (nr: number, teil: Partial<Eintrag>, s: Szene) =>
    setWahl((w) => ({ ...w, [nr]: { art: '', hinweis: '', text: s.text, ok: false, ...w[nr], ...teil, ...(teil.ok === undefined ? { ok: false } : {}) } }));

  const speichern = (nr: number) =>
    setWahl((w) => {
      const n = { ...w, [nr]: { ...w[nr], ok: true } };
      merken(n);
      return n;
    });

  const entfernen = (nr: number) =>
    setWahl((w) => {
      const n = { ...w };
      delete n[nr];
      merken(n);
      return n;
    });

  const gespeichert = Object.entries(wahl).filter(([, e]) => e.ok && e.art);
  const ungespeichert = Object.entries(wahl).filter(([, e]) => !e.ok && e.art).length;

  async function senden() {
    if (!gespeichert.length) return;
    if (ungespeichert && !window.confirm(`${ungespeichert} Korrektur${ungespeichert > 1 ? 'en sind' : ' ist'} noch nicht mit dem Häkchen gespeichert und wird nicht mitgeschickt. Trotzdem abschicken?`)) return;
    setBusy(true);
    const korrekturen = gespeichert.map(([nr, e]) => ({ szene: Number(nr), art: e.art, hinweis: e.hinweis, text: e.text }));
    const res = await fetch(`/api/admin/${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'scene_fix', korrekturen }),
    });
    setBusy(false);
    if (!res.ok) alert(((await res.json().catch(() => ({}))).error ?? 'Das Abschicken hat nicht geklappt.') + ' Deine Korrekturen bleiben gespeichert, du kannst es gleich nochmals versuchen.');
    else {
      try { localStorage.removeItem(key); } catch {}
      const nurSchluss = korrekturen.every((k) => k.art === 'widmung');
      alert(nurSchluss ? 'Der Schlusstext wird geändert. In etwa 3 bis 5 Minuten kommt die Mail, dass der Film wieder auf dich wartet.' : `${korrekturen.length} Korrektur${korrekturen.length > 1 ? 'en werden' : ' wird'} ausgeführt. In etwa 10 bis 20 Minuten kommt die Mail, dass der Film wieder auf dich wartet.`);
      location.reload();
    }
  }

  if (!offen)
    return (
      <button className="btn ghost" style={{ marginTop: 8 }} onClick={() => setOffen(true)}>
        Szenen korrigieren
      </button>
    );

  const knopf = (nr: number, s: Szene, art: Art) => {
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
        {LABEL[art]}
      </button>
    );
  };

  const haken = (nr: number) => (
    <button
      type="button"
      title="Korrektur speichern"
      onClick={() => speichern(nr)}
      style={{
        flexShrink: 0, width: 40, height: 40, borderRadius: 999, border: 'none', cursor: 'pointer',
        background: '#1f9d55', color: '#fff', fontSize: 20, fontWeight: 700,
      }}
    >
      ✓
    </button>
  );

  return (
    <div style={{ marginTop: 12 }}>
      <p className="mute">
        Markiere bei jeder Szene, was falsch ist, und speichere die Korrektur mit dem grünen Häkchen. Gespeichertes bleibt erhalten, auch wenn du die Seite schliesst. Abgeschickt wird erst unten mit dem Knopf.
      </p>
      <div style={{ display: 'grid', gap: 10 }}>
        {szenen.map((s) => {
          const e = wahl[s.nr];
          const fertig = e?.ok && e.art;
          return (
            <div key={s.nr} style={{ border: fertig ? '2px solid #1f9d55' : e?.art ? '2px solid #e8457a' : '1px solid #ddd', borderRadius: 12, padding: 8, background: fertig ? '#effaf3' : '#fff' }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                {s.bild && <img src={s.bild} alt="" style={{ width: 96, height: 54, objectFit: 'cover', borderRadius: 8, flexShrink: 0 }} />}
                <span style={{ fontSize: 14 }}><b>{s.nr}</b> <span className="mute">ab {s.ab}</span><br />{s.text}</span>
              </div>

              {fertig ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, fontSize: 14 }}>
                  <span style={{ color: '#1f9d55', fontWeight: 700 }}>✓ Gespeichert:</span>
                  <span style={{ flex: 1 }}>
                    {LABEL[e.art]}
                    {e.art === 'text' ? `: «${e.text}»` : e.hinweis ? `: ${e.hinweis}` : ''}
                  </span>
                  <button type="button" className="btn ghost" style={{ minHeight: 30, padding: '0 10px', fontSize: 13 }} onClick={() => setze(s.nr, { ok: false }, s)}>Ändern</button>
                  <button type="button" className="btn ghost" style={{ minHeight: 30, padding: '0 10px', fontSize: 13 }} onClick={() => entfernen(s.nr)}>Entfernen</button>
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    {knopf(s.nr, s, 'video')}
                    {knopf(s.nr, s, 'bild')}
                    {knopf(s.nr, s, 'text')}
                  </div>
                  {e?.art && (
                    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginTop: 8 }}>
                      {e.art === 'text' ? (
                        <textarea
                          value={e.text}
                          onChange={(ev) => setze(s.nr, { text: ev.target.value }, s)}
                          rows={2}
                          style={{ width: '100%' }}
                          placeholder="Neuer Satz auf Hochdeutsch, Namen so geschrieben, wie sie klingen sollen"
                        />
                      ) : (
                        <textarea
                          value={e.hinweis}
                          onChange={(ev) => setze(s.nr, { hinweis: ev.target.value }, s)}
                          rows={2}
                          style={{ width: '100%' }}
                          placeholder={e.art === 'video' ? 'Was ist falsch? z.B. läuft rückwärts, streckt die Zunge raus' : 'Was ist falsch? z.B. zwei Frauen statt Mann und Frau'}
                        />
                      )}
                      {haken(s.nr)}
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
      {[
        { nr: WIDMUNG, art: 'widmung' as Art, titel: 'Schlusstext (Widmung am Ende des Films)', alt: widmung, hilfe: 'Erscheint so geschrieben im Bild, Mundart ist hier erlaubt.' },
        ...(brief ? [{ nr: BRIEF, art: 'brief' as Art, titel: 'Brief (wird am Schluss vorgelesen)', alt: brief, hilfe: 'Auf Hochdeutsch schreiben, der Sprecher macht daraus Mundart.' }] : []),
      ].map((x) => {
        const e = wahl[x.nr];
        const fertig = e?.ok && e.art;
        const pseudo = { nr: x.nr, ab: '', text: x.alt, bild: null } as Szene;
        return (
          <div key={x.nr} style={{ marginTop: 10, border: fertig ? '2px solid #1f9d55' : e?.art ? '2px solid #e8457a' : '1px solid #ddd', borderRadius: 12, padding: 8, background: fertig ? '#effaf3' : '#fff' }}>
            <b style={{ fontSize: 14 }}>{x.titel}</b>
            <p style={{ fontSize: 14, margin: '4px 0' }}>{x.alt || <span className="mute">kein Text</span>}</p>
            {fertig ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                <span style={{ color: '#1f9d55', fontWeight: 700 }}>✓ Gespeichert:</span>
                <span style={{ flex: 1 }}>«{e.text}»</span>
                <button type="button" className="btn ghost" style={{ minHeight: 30, padding: '0 10px', fontSize: 13 }} onClick={() => setze(x.nr, { ok: false }, pseudo)}>Ändern</button>
                <button type="button" className="btn ghost" style={{ minHeight: 30, padding: '0 10px', fontSize: 13 }} onClick={() => entfernen(x.nr)}>Entfernen</button>
              </div>
            ) : e?.art ? (
              <>
                <p className="mute" style={{ fontSize: 13 }}>{x.hilfe}</p>
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  <textarea value={e.text} onChange={(ev) => setze(x.nr, { text: ev.target.value }, pseudo)} rows={x.art === 'brief' ? 6 : 2} style={{ width: '100%' }} />
                  {haken(x.nr)}
                </div>
              </>
            ) : (
              <button type="button" className="btn ghost" style={{ minHeight: 30, padding: '0 10px', fontSize: 13 }} onClick={() => setze(x.nr, { art: x.art }, pseudo)}>Ändern</button>
            )}
          </div>
        );
      })}
      <div className="row" style={{ marginTop: 12, position: 'sticky', bottom: 8 }}>
        <button className="btn" disabled={busy || !gespeichert.length} onClick={senden}>
          {busy ? 'Wird gestartet …' : gespeichert.length ? `${gespeichert.length} Korrektur${gespeichert.length > 1 ? 'en' : ''} ausführen` : 'Noch keine Korrektur gespeichert'}
        </button>
        <button className="btn ghost" disabled={busy} onClick={() => setOffen(false)}>Schliessen</button>
      </div>
    </div>
  );
}
