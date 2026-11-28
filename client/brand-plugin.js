import fs from 'node:fs';

// Fills the {{placeholders}} in index.html and writes site.webmanifest from shared/brand.json,
// so a new client only needs that one file edited (plus its logo/icon images).
const brand = JSON.parse(fs.readFileSync(new URL('../shared/brand.json', import.meta.url), 'utf8'));
const fill = t => String(t).replace(/\{(\w+)\}/g, (_, k) => brand[k] ?? '');
const esc = v => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export default function brandPlugin() {
  const values = {
    ...brand,
    description: fill(brand.description),
    shareDescription: fill(brand.shareDescription),
    themeColor: brand.themeColor || '#ffffff',
  };
  return {
    name: 'brand',
    buildStart() {
      const manifest = {
        name: brand.name, short_name: brand.short, start_url: '/', display: 'standalone',
        background_color: '#ffffff', theme_color: values.themeColor,
        icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }],
      };
      fs.writeFileSync(new URL('./public/site.webmanifest', import.meta.url), JSON.stringify(manifest));
    },
    transformIndexHtml: html => html.replace(/\{\{(\w+)\}\}/g, (_, k) => esc(values[k] ?? '')),
  };
}
