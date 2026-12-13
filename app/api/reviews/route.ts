export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { db, getOrder } from '@/lib/db';

// Öffentlich: freigegebene Bewertungen und Durchschnitt aller abgegebenen Bewertungen
export async function GET() {
  const { data: all } = await db().from('reviews').select('stars');
  const { data: shown } = await db()
    .from('reviews')
    .select('stars,text,name,ort,anlass,created_at')
    .eq('approved', true)
    .eq('publish', true)
    .order('created_at', { ascending: false })
    .limit(12);
  const count = all?.length ?? 0;
  const avg = count ? Math.round((all!.reduce((a, r: any) => a + r.stars, 0) / count) * 10) / 10 : 0;
  return NextResponse.json({ count, avg, reviews: shown ?? [] }, { headers: { 'Cache-Control': 's-maxage=300' } });
}

// Bewertung abgeben: nur mit gültigem Bestelllink und nur für gelieferte Filme
export async function POST(req: Request) {
  try {
    const b = await req.json();
    const o = await getOrder(String(b.id)).catch(() => null);
    if (!o || o.token !== b.t) return NextResponse.json({ error: 'Bestellung nicht gefunden' }, { status: 404 });
    if (o.status !== 'delivered') return NextResponse.json({ error: 'Bewerten geht, sobald der Film geliefert ist' }, { status: 400 });
    const stars = Math.round(Number(b.stars));
    if (!(stars >= 1 && stars <= 5)) return NextResponse.json({ error: 'Bitte Sterne wählen' }, { status: 400 });
    const row = {
      order_id: o.id,
      stars,
      text: String(b.text ?? '').trim().slice(0, 800),
      name: String(b.name ?? '').trim().slice(0, 40),
      ort: String(b.ort ?? '').trim().slice(0, 40),
      anlass: String(o.data?.anlass ?? ''),
      publish: !!b.publish,
      approved: false,
    };
    const { error } = await db().from('reviews').upsert(row, { onConflict: 'order_id' });
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error('Bewertung', e?.message ?? e);
    return NextResponse.json({ error: 'Speichern fehlgeschlagen' }, { status: 500 });
  }
}
