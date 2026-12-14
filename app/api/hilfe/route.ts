export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { env } from '@/lib/config';
import { siteOfReq } from '@/lib/site';

// Schreibhilfe im Bestellablauf: stellt Nachfragen, schreibt aber nie selbst Antworten.
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 3600_000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 12;
}

export async function POST(req: Request) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unbekannt';
    if (limited(ip)) return NextResponse.json({ error: 'Bitte später nochmals versuchen' }, { status: 429 });
    const b = await req.json();
    const frage = String(b.frage ?? '').slice(0, 200);
    const antwort = String(b.antwort ?? '').slice(0, 1500);
    const anlass = String(b.anlass ?? '').slice(0, 60);
    const fuer = String(b.fuer ?? '').slice(0, 60);
    const name = String(b.name ?? '').slice(0, 120);
    if (!frage) return NextResponse.json({ error: 'Frage fehlt' }, { status: 400 });

    const client = new Anthropic({ apiKey: env('ANTHROPIC_API_KEY') });
    const res = await client.messages.create({
      model: env('ANTHROPIC_HELP_MODEL', 'claude-haiku-5-5'),
      max_tokens: 1500,
      messages: [
        {
          role: 'user',
          content: `Ein Kunde bestellt einen persönlichen Animationsfilm als Geschenk und beantwortet Fragen dazu. Hilf ihm, konkreter zu werden, indem du kurze, freundliche Nachfragen stellst. Du schreibst NIE selbst eine Antwort und erfindest nichts.

Anlass: ${anlass}
Film für: ${fuer}${name ? ` (${name})` : ''}
Frage im Formular: ${frage}
Bisherige Antwort des Kunden: ${antwort.trim() || '(noch leer)'}

Regeln:
- Ist die Antwort leer: gib 3 Denkanstösse, die beim Erinnern helfen (Ort, Situation, Sinneseindruck, Gesagtes).
- Ist die Antwort schon da: gib 2 oder 3 Nachfragen, die genau an das Geschriebene anknüpfen und nach einem sichtbaren, filmbaren Detail fragen (wo genau, was passierte, was wurde gesagt, was war lustig).
${siteOfReq(req) === 'en' ? '- Each follow up question at most 10 words, warm, casual, in American English, no dashes.' : '- Jede Nachfrage höchstens 10 Wörter, duzen, warm, Hochdeutsch mit Schweizer Schreibweise ohne ß, keine Gedankenstriche.'}
- Bei traurigen Anlässen besonders behutsam.

Antworte nur mit JSON: {"fragen":["",""]}`,
        },
      ],
    });
    const raw = res.content.map((c: any) => (c.type === 'text' ? c.text : '')).join('');
    if (raw.indexOf('{') < 0) throw new Error(`Antwort ohne JSON (${res.stop_reason}): ${raw.slice(0, 120)}`);
    const j = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
    const fragen = (j.fragen ?? []).map((x: any) => String(x).replace(/\s[–—-]\s/g, ', ').slice(0, 120)).filter(Boolean).slice(0, 3);
    if (!fragen.length) throw new Error('Keine Nachfragen');
    return NextResponse.json({ fragen });
  } catch (e: any) {
    console.error('Hilfe', e?.message ?? e);
    return NextResponse.json({ error: 'Gerade keine Hilfe verfügbar' }, { status: 500 });
  }
}
