import { createHash } from 'crypto';
import { SITES, siteOf } from './site';

// Kauf serverseitig an Meta melden (Conversions API). Läuft nur, wenn Pixel ID und Token eingetragen sind.
// Gleiche event_id wie im Browser, damit Meta den Kauf nur einmal zählt.
export async function metaPurchase(o: any, ip?: string | null, ua?: string | null) {
  const site = siteOf(o);
  const pixel = SITES[site].pixel;
  const token = site === 'en' ? process.env.META_CAPI_TOKEN_EN : process.env.META_CAPI_TOKEN;
  if (!pixel || !token) return;
  const sha = (v: string) => createHash('sha256').update(v.trim().toLowerCase()).digest('hex');
  const cents = o.data?.preis?.cents ?? (o.total_chf ?? 0) * 100;
  const body = {
    data: [
      {
        event_name: 'Purchase',
        event_time: Math.floor(Date.now() / 1000),
        event_id: o.id,
        action_source: 'website',
        event_source_url: `${SITES[site].url}/danke`,
        user_data: { em: [sha(o.email)], ...(ip ? { client_ip_address: ip } : {}), ...(ua ? { client_user_agent: ua } : {}) },
        custom_data: { value: cents / 100, currency: (o.data?.preis?.currency ?? SITES[site].currency).toUpperCase() },
      },
    ],
  };
  const r = await fetch(`https://graph.facebook.com/v21.0/${pixel}/events?access_token=${encodeURIComponent(token)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!r.ok) console.error('Meta CAPI', r.status, (await r.text()).slice(0, 200));
}
