export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { env } from '@/lib/config';
import { SITES } from '@/lib/site';

// Eingehende Mails an @ourmoviegift.com: Resend meldet sie hier, wir leiten sie an Zekis Postfach weiter.
// Wir verlassen uns nicht auf den Inhalt der Meldung: die Mail wird bei Resend nachgeschlagen,
// und weitergeleitet wird nur, was wirklich an ourmoviegift.com ging, und nur an die feste Adresse.
const ZIEL = 'zekistipp@gmail.com';

export async function POST(req: Request) {
  try {
    const b = await req.json().catch(() => ({}));
    if (b?.type !== 'email.received') return NextResponse.json({ ok: true });
    const id = String(b?.data?.email_id ?? '');
    if (!/^[0-9a-f-]{20,}$/i.test(id)) return NextResponse.json({ ok: true });

    const resend = new Resend(env('RESEND_API_KEY'));
    const { data, error } = await resend.emails.receiving.get(id);
    if (error || !data) throw new Error(error?.message ?? 'Mail nicht gefunden');
    const an = ([] as string[]).concat((data as any).to ?? []).join(',').toLowerCase();
    if (!an.includes('@ourmoviegift.com')) return NextResponse.json({ ok: true });

    const r = await resend.emails.receiving.forward({ emailId: id, to: ZIEL, from: SITES.en.from });
    if (r.error) throw new Error(r.error.message);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error('Eingang', e?.message ?? e);
    return NextResponse.json({ error: 'forward failed' }, { status: 500 });
  }
}
