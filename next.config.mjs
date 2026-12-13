/** @type {import('next').NextConfig} */
const nextConfig = {
  // Die Startseite mit Bestellablauf ist eine statische Seite in public/index.html
  async rewrites() {
    return [{ source: '/', destination: '/index.html' }];
  },
  experimental: { serverActions: { bodySizeLimit: '6mb' } },
};
export default nextConfig;
