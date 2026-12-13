import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { env } from './config';

let client: SupabaseClient | null = null;

export function db(): SupabaseClient {
  if (!client) {
    client = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
      auth: { persistSession: false },
      // Next.js speichert fetch Antworten sonst zwischen, dann sieht man alte Stände
      global: { fetch: (url: RequestInfo | URL, init?: RequestInit) => fetch(url, { ...init, cache: 'no-store' }) },
    });
  }
  return client;
}

export async function getOrder(id: string) {
  const { data, error } = await db().from('orders').select('*').eq('id', id).single();
  if (error) throw error;
  return data;
}

export async function updateOrder(id: string, patch: Record<string, any>) {
  const { error } = await db()
    .from('orders')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}

// Datei in den privaten Speicher legen und den Pfad zurückgeben
export async function putFile(path: string, body: Buffer | ArrayBuffer, contentType: string) {
  const { error } = await db().storage.from('media').upload(path, body, { contentType, upsert: true });
  if (error) throw error;
  return path;
}

// Zeitlich begrenzter Link, damit KI Dienste und Kunden eine Datei abrufen können
export async function signedUrl(path: string, seconds = 60 * 60 * 24 * 7) {
  const { data, error } = await db().storage.from('media').createSignedUrl(path, seconds);
  if (error) throw error;
  return data.signedUrl;
}

// Datei von einer fremden Adresse holen und im eigenen Speicher ablegen
export async function mirror(url: string, path: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download fehlgeschlagen: ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await putFile(path, buf, res.headers.get('content-type') ?? 'application/octet-stream');
  return path;
}

export async function getFile(path: string): Promise<Buffer> {
  const { data, error } = await db().storage.from('media').download(path);
  if (error) throw error;
  return Buffer.from(await data.arrayBuffer());
}
