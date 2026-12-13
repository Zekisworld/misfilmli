import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Schützt die Kontrollseite mit einem Passwort (Benutzername beliebig).
export function middleware(req: NextRequest) {
  const pw = process.env.ADMIN_PASSWORD;
  const auth = req.headers.get('authorization') ?? '';
  if (pw && auth.startsWith('Basic ')) {
    const [, pass] = atob(auth.slice(6)).split(':');
    if (pass === pw) return NextResponse.next();
  }
  return new NextResponse('Anmeldung nötig', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="misfilmli admin"' },
  });
}

export const config = { matcher: ['/admin/:path*', '/api/admin/:path*'] };
