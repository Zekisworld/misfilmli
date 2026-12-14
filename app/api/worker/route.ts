import { NextResponse } from 'next/server';
import { runWorker, remindLeads, askReviews, aufraeumen } from '@/lib/pipeline';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const maxDuration = 300; // Vercel Pro: bis 5 Minuten pro Durchlauf

// Wird jede Minute aufgerufen (Vercel Cron oder externer Cron Dienst)
// und bringt jede laufende Bestellung einen Schritt weiter.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get('authorization');
  const q = new URL(req.url).searchParams.get('key');
  if (!secret || (auth !== `Bearer ${secret}` && q !== secret)) {
    return NextResponse.json({ error: 'Nicht erlaubt' }, { status: 401 });
  }
  const results = await runWorker();
  await remindLeads().catch((e) => console.error('Erinnerungen', e?.message ?? e));
  await askReviews().catch((e) => console.error('Bewertungen', e?.message ?? e));
  await aufraeumen().catch((e) => console.error('Aufräumen', e?.message ?? e));
  return NextResponse.json({ results });
}
