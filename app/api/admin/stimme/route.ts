export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const runtime = 'nodejs';

import { suisseSpeak } from '@/lib/voice';

// Stimmtest im Adminbereich: spricht einen Text mit den gewählten Einstellungen (geschützt durch middleware.ts)
export async function POST(req: Request) {
  try {
    const b = await req.json();
    const text = String(b.text ?? '').slice(0, 600);
    if (!text.trim()) return new Response('Text fehlt', { status: 400 });
    const audio = await suisseSpeak(text, {
      voice: String(b.voice || ''),
      dialect: String(b.dialect || ''),
      speed: Number(b.speed) || undefined,
      style: String(b.style || ''),
    });
    return new Response(new Uint8Array(audio), { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' } });
  } catch (e: any) {
    return new Response(String(e?.message ?? e).slice(0, 300), { status: 500 });
  }
}
