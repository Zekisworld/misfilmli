export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { db } from '@/lib/db';
import { limited, ipOf } from '@/lib/limit';

// Gibt signierte Links zurück, mit denen der Browser Fotos direkt in den privaten Speicher lädt.
// So läuft kein grosses Foto mehr über unsere Server (Vercel nimmt pro Anfrage nur rund 4,5 MB an).
export async function POST(req: Request) {
  if (limited('up:' + ipOf(req), 30)) return NextResponse.json({ error: 'Zu viele Uploads, bitte später nochmals' }, { status: 429 });
  const b = await req.json().catch(() => ({}));
  const n = Math.min(8, Math.max(1, Math.round(Number(b.n) || 1)));
  const folder = typeof b.folder === 'string' && /^[a-f0-9]{24}$/.test(b.folder) ? b.folder : randomBytes(12).toString('hex');
  const start = Math.min(7, Math.max(0, Math.round(Number(b.start) || 0)));
  const out = [];
  for (let i = start; i < Math.min(8, start + n); i++) {
    const path = `uploads/${folder}/${i}.jpg`;
    const { data, error } = await db().storage.from('media').createSignedUploadUrl(path, { upsert: true });
    if (error) return NextResponse.json({ error: 'Upload nicht möglich' }, { status: 500 });
    out.push({ path, url: data.signedUrl });
  }
  return NextResponse.json({ folder, uploads: out });
}
