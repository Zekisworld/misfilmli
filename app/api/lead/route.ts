export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { db, signedUrl } from '@/lib/db';

// Weitermachen nach dem Gratis Plakat: gespeicherte Angaben zurückgeben
export async function GET(req: Request) {
  const u = new URL(req.url);
  const id = u.searchParams.get('id') ?? '';
  const t = u.searchParams.get('t') ?? '';
  if (!/^[0-9a-f-]{36}$/.test(id) || !t) return NextResponse.json({ error: 'Ungültig' }, { status: 400 });
  const { data: l } = await db().from('leads').select('*').eq('id', id).single();
  if (!l || l.token !== t) return NextResponse.json({ error: 'Nicht gefunden' }, { status: 404 });
  const paths: string[] = l.data?.paths ?? [];
  const fotos = await Promise.all(paths.map((p) => signedUrl(p, 60 * 60 * 24).catch(() => null)));
  const poster = l.poster_url ? (String(l.poster_url).startsWith('http') ? l.poster_url : await signedUrl(l.poster_url, 60 * 60 * 24).catch(() => null)) : null;
  return NextResponse.json({ state: l.data?.state ?? {}, paths, fotos, poster, mail: l.email });
}
