'use client';
import { useState } from 'react';

export default function AdminActions({ id, status, small }: { id: string; status: string; small?: boolean }) {
  const [busy, setBusy] = useState(false);

  async function act(action: string, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    const res = await fetch(`/api/admin/${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    setBusy(false);
    if (!res.ok) alert((await res.json().catch(() => ({}))).error ?? 'Fehler');
    else location.reload();
  }

  const cls = small ? 'btn ghost' : 'btn';
  const style = small ? { minHeight: 34, padding: '0 12px', fontSize: 14, marginTop: 6 } : {};
  return (
    <div className="row">
      {status === 'review' && <button className={cls} style={style} disabled={busy} onClick={() => act('deliver')}>Freigeben und verschicken</button>}
      <button className="btn ghost" style={style} disabled={busy} onClick={() => act('test_copy', 'Neue Testbestellung mit denselben Angaben und Fotos starten? Ohne Zahlung, Drehbuch wird automatisch freigegeben.')}>Als Test nochmals bestellen</button>
      {status === 'review' && <button className="btn ghost" style={style} disabled={busy} onClick={() => act('recut', 'Film nur neu schneiden? Szenen und Stimme bleiben gleich.')}>Nur neu schneiden</button>}
      {status === 'review' && <button className="btn ghost" style={style} disabled={busy} onClick={() => act('redo_film', 'Wirklich den ganzen Film neu produzieren? Dabei entstehen auch die Figuren neu und können anders aussehen. Für einzelne Fehler besser „Eine Szene korrigieren“ nehmen.')}>Alles neu produzieren</button>}
      {status === 'failed' && <button className={cls} style={style} disabled={busy} onClick={() => act('retry')}>Neu starten</button>}
    </div>
  );
}
