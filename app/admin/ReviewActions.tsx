'use client';
export default function ReviewActions({ id, approved }: { id: string; approved: boolean }) {
  async function set(v: boolean) {
    const r = await fetch(`/api/admin/reviews/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ approved: v }) });
    if (!r.ok) alert('Fehler'); else location.reload();
  }
  const style = { minHeight: 34, padding: '0 12px', fontSize: 14, marginTop: 6 };
  return approved
    ? <button className="btn ghost" style={style} onClick={() => set(false)}>Ausblenden</button>
    : <button className="btn" style={style} onClick={() => set(true)}>Freigeben</button>;
}
