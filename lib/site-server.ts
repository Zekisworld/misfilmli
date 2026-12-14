import { headers } from 'next/headers';
import { siteOfHost, type Site } from './site';

// Auftritt der aktuellen Seite aus der Domain der Anfrage (nur in Server Komponenten)
export function currentSite(): Site {
  const h = headers();
  return siteOfHost(h.get('x-forwarded-host') ?? h.get('host'));
}
