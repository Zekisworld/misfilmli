/** @type {import('next').NextConfig} */
const nextConfig = {
  // Die Startseite mit Bestellablauf ist eine statische Seite in public/index.html
  async rewrites() {
    const seiten = ['valentinstag', 'jahrestag', 'hochzeit', 'kinderfilm', 'geburtstag', 'muttertag', 'vatertag', 'weihnachten', 'silvester', 'pensionierung', 'abschied'];
    return {
      beforeFiles: [{ source: '/', destination: '/index.html' }, ...seiten.map((s) => ({ source: `/${s}`, destination: '/index.html' }))],
    };
  },
  experimental: { serverActions: { bodySizeLimit: '6mb' } },
};
export default nextConfig;
