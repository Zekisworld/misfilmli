import './style.css';

export const metadata = { title: 'misfilmli' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;800&family=Nunito:wght@400;600;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <header className="top">
          <a href="/" className="logo">misfilmli</a>
        </header>
        <main className="page">{children}</main>
      </body>
    </html>
  );
}
