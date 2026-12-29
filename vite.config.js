import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import handlebars from 'vite-plugin-handlebars';
import { en } from './data/en.js';
import { it } from './data/it.js';
import { links, seasons, site, toys } from './data/shared.js';

const root = import.meta.dirname;
const pages = { '/index.html': it, '/en/index.html': en, '/404.html': it };

const seoFiles = () => ({
  name: 'seo-files',
  generateBundle() {
    const alternates = [it, en]
      .map(
        ({ lang, path }) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${site}${path}"/>`
      )
      .join('');
    const urls = [it, en].map(({ path }) => `<url><loc>${site}${path}</loc>${alternates}</url>`);
    this.emitFile({
      type: 'asset',
      fileName: 'sitemap.xml',
      source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join('')}</urlset>\n`
    });
    this.emitFile({
      type: 'asset',
      fileName: 'robots.txt',
      source: `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`
    });
  }
});

export default defineConfig({
  plugins: [
    seoFiles(),
    handlebars({
      partialDirectory: resolve(root, 'templates'),
      context: (page) => ({
        ...pages[page],
        site,
        links,
        toys,
        seasons: seasons.map((id) => ({ id, ...pages[page].hirahira.seasons[id] })),
        en: en.notFound
      })
    })
  ],
  build: {
    // The CSS ships as written, native nesting included.
    cssTarget: ['chrome120', 'edge120', 'firefox117', 'safari17.2'],
    assetsInlineLimit: 0,
    rolldownOptions: {
      input: ['index.html', 'en/index.html', '404.html'].map((page) => resolve(root, page))
    }
  }
});
