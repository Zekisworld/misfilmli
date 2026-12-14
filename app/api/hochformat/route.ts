import { NextResponse } from 'next/server';
import { getOrder } from '@/lib/db';
import { hochformat } from '@/lib/pipeline';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const maxDuration = 120;

// Hochformat auf Wunsch: mit dem Bestelltoken (t) oder dem Geschenklink (g)
export async function POST(req: Request) {
  try {
    const { id, t, g } = await req.json();
    const o = await getOrder(String(id)).catch(() => null);
    const p = o?.pipeline ?? {};
    const ok = o && ((t && o.token === t) || (g && p.gift === g));
    if (!ok || !['delivered', 'review'].includes(o.status)) return NextResponse.json({ error: 'nicht_gefunden' }, { status: 404 });
    return NextResponse.json(await hochformat(o));
  } catch (e: any) {
    console.error('Hochformat', e?.message ?? e);
    return NextResponse.json({ error: 'fehler' }, { status: 500 });
  }
}
