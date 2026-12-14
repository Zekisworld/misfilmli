'use client';
import { useState } from 'react';

const STIMMEN = ['anna', 'vera', 'lea', 'nora', 'mia', 'elin', 'stefan', 'reto', 'lukas', 'jonas', 'andrin', 'felix'];
const BEISPIELE = [
  'Vor fünf Jahren hat alles angefangen. Im Tram vier, an einem verregneten Dienstag. Sie hat über seinen rosa Schirm gelacht.',
  'Am Morgen von seinem Geburtstag hat Noah eine leuchtende Feder gefunden. Und der Hase Hoppel hat geflüstert: Komm mit!',
];

export default function VoiceTest() {
  const [text, setText] = useState(BEISPIELE[0]);
  const [voice, setVoice] = useState('anna');
  const [dialect, setDialect] = useState('zurich');
  const [speed, setSpeed] = useState('0.92');
  const [style, setStyle] = useState('warm und erzählerisch wie eine Märchenerzählerin, ruhiges Tempo, kleine Pausen zwischen den Sätzen, lächelnd');
  const [audio, setAudio] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function go() {
    setBusy(true); setErr('');
    const r = await fetch('/api/admin/stimme', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, voice, dialect, speed, style }) });
    if (!r.ok) setErr(await r.text());
    else setAudio(URL.createObjectURL(await r.blob()));
    setBusy(false);
  }

  const inp = { padding: 10, borderRadius: 10, border: '2px solid #eadfe6', font: 'inherit' } as const;
  return (
    <div className="card">
      <p><label>Text<br /><textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={600} /></label></p>
      <p className="mute">Beispiele: {BEISPIELE.map((b, i) => <button key={i} className="btn ghost" style={{ minHeight: 30, padding: '0 10px', fontSize: 13, marginRight: 6 }} onClick={() => setText(b)}>Beispiel {i + 1}</button>)}</p>
      <div className="row">
        <label>Stimme<br /><select value={voice} onChange={(e) => setVoice(e.target.value)} style={inp}>{STIMMEN.map((v) => <option key={v}>{v}</option>)}</select></label>
        <label>Dialekt<br /><select value={dialect} onChange={(e) => setDialect(e.target.value)} style={inp}>
          <option value="zurich">Zürich</option><option value="standard">Schweizerdeutsch allgemein</option><option value="bern">Bern</option><option value="basel">Basel</option><option value="luzern">Luzern</option><option value="hochdeutsch">Schweizer Hochdeutsch</option>
        </select></label>
        <label>Tempo<br /><input value={speed} onChange={(e) => setSpeed(e.target.value)} style={{ ...inp, width: 80 }} /></label>
      </div>
      <p><label>Sprechweise<br /><input value={style} onChange={(e) => setStyle(e.target.value)} style={{ ...inp, width: '100%' }} /></label></p>
      {err && <p className="err">{err}</p>}
      <button className="btn" disabled={busy} onClick={go}>{busy ? 'Wird gesprochen ...' : 'Anhören'}</button>
      {audio && <p><audio src={audio} controls autoPlay style={{ width: '100%', marginTop: 14 }} /></p>}
    </div>
  );
}
