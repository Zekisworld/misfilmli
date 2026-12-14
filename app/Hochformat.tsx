'use client';
import { useEffect, useRef, useState } from 'react';

// Knopf für das Hochformat: startet den Schnitt und fragt alle 10 Sekunden nach, bis es fertig ist
export default function Hochformat({ id, t, g, url, en }: { id: string; t?: string; g?: string; url?: string | null; en?: boolean }) {
  const [link, setLink] = useState<string | null>(url ?? null);
  const [st, setSt] = useState<'idle' | 'laeuft' | 'fehler'>('idle');
  const timer = useRef<any>(null);
  const T = (de: string, eng: string) => (en ? eng : de);

  const frage = async () => {
    try {
      const r = await fetch('/api/hochformat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, t, g }) });
      const j = await r.json();
      if (j.url) { setLink(j.url); setSt('idle'); return; }
      if (j.pending) { setSt('laeuft'); timer.current = setTimeout(frage, 10000); return; }
      setSt('fehler');
    } catch { setSt('fehler'); }
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  if (link) return <a className="btn ghost" href={link} download>{T('Hochformat für Instagram', 'Vertical version for Instagram')}</a>;
  if (st === 'laeuft') return <button className="btn ghost" disabled>{T('Hochformat entsteht, rund 5 Minuten …', 'Making the vertical version, about 5 minutes …')}</button>;
  if (st === 'fehler') return <button className="btn ghost" onClick={frage}>{T('Hochformat nochmals versuchen', 'Try the vertical version again')}</button>;
  return <button className="btn ghost" onClick={frage}>{T('Hochformat für Instagram erstellen', 'Create a vertical version for Instagram')}</button>;
}
