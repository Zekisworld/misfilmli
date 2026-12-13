export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// Bewertung freigeben oder ausblenden (geschützt durch das Adminpasswort in middleware.ts)
export async function POST(req: Request, { params }: { params: { rid: string } }) {
  const b = await req.json();
  const { error } = await db().from('reviews').update({ approved: !!b.approved }).eq('id', params.rid);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
