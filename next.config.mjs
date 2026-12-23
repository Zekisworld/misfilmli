/** @type {import('next').NextConfig} */
const nextConfig = {
  // Die Startseiten mit Bestellablauf sind statische Seiten: public/index.html (misfilmli.ch) und public/en.html (ourmoviegift.com)
  async rewrites() {
    const seiten = ['valentinstag', 'jahrestag', 'hochzeit', 'kinderfilm', 'geburtstag', 'muttertag', 'vatertag', 'weihnachten', 'silvester', 'pensionierung', 'abschied'];
    const pages = ['valentines-day', 'anniversary', 'wedding', 'kids-movie', 'birthday', 'mothers-day', 'fathers-day', 'christmas', 'retirement', 'farewell'];
    const en = [{ type: 'host', value: '(www\\.)?ourmoviegift\\.com' }];
    return {
      beforeFiles: [
        { source: '/', has: en, destination: '/en.html' },
        ...pages.map((s) => ({ source: `/${s}`, has: en, destination: '/en.html' })),
        // Deutsche Rechtsseiten auf der englischen Domain auf die englischen umleiten
        { source: '/impressum', has: en, destination: '/imprint' },
        { source: '/agb', has: en, destination: '/terms' },
        { source: '/datenschutz', has: en, destination: '/privacy' },
        { source: '/', destination: '/index.html' },
        ...seiten.map((s) => ({ source: `/${s}`, destination: '/index.html' })),
      ],
    };
  },
  experimental: {
    serverActions: { bodySizeLimit: '6mb' },
    // ffmpeg für die Videokontrolle im Worker mitliefern
    outputFileTracingIncludes: { '/api/worker': ['./node_modules/ffmpeg-static/ffmpeg'] },
    serverComponentsExternalPackages: ['ffmpeg-static'],
  },
};
export default nextConfig;
