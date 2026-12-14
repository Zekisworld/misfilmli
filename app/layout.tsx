import './style.css';
import Script from 'next/script';
import { currentSite } from '@/lib/site-server';
import { SITES } from '@/lib/site';

export function generateMetadata() {
  return { title: SITES[currentSite()].name };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const site = currentSite();
  return (
    <html lang={site === 'en' ? 'en' : 'de'}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;800&family=Nunito:wght@400;600;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <header className="top">
          <a href="/" className="logo">{SITES[site].name}</a>
        </header>
        <main className="page">{children}</main>
        <Script src="/track.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
