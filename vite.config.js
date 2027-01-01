import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import handlebars from 'vite-plugin-handlebars';
import { en } from './data/en.js';
import { it } from './data/it.js';
import { links, seasons, site, toys } from './data/shared.js';

const root = import.meta.dirname;
const pages = { '/index.html': en, '/it/index.html': it, '/404.html': en };

const seoFiles = () => ({
  name: 'seo-files',
  generateBundle() {
    const alternates = [en, it]
      .map(
        ({ lang, path }) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${site}${path}"/>`
      )
      .join('');
    const urls = [en, it].map(({ path }) => `<url><loc>${site}${path}</loc>${alternates}</url>`);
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

// The pages have a few inline scripts and styles: the policy in _headers allows those and no others.
const contentSecurityPolicy = () => ({
  name: 'content-security-policy',
  apply: 'build',
  async writeBundle({ dir }, bundle) {
    const names = Object.keys(bundle).filter((name) => name.endsWith('.html'));
    const html = (
      await Promise.all(names.map((name) => readFile(resolve(dir, name), 'utf8')))
    ).join('');
    const hashes = (tag) => {
      const texts = [...html.matchAll(new RegExp(`<${tag}>(.*?)</${tag}>`, 'gs'))];
      const all = texts.map(([, text]) => createHash('sha256').update(text).digest('base64'));
      return [...new Set(all)].map((hash) => `'sha256-${hash}'`).join(' ');
    };
    const file = resolve(dir, '_headers');
    const headers = await readFile(file, 'utf8');
    await writeFile(
      file,
      headers
        .replace(/(?<=script-src [^;]*)INLINE_SCRIPTS/, hashes('script'))
        .replace(/(?<=style-src 'self' )INLINE_STYLES/, hashes('style'))
    );
  }
});

export default defineConfig({
  plugins: [
    seoFiles(),
    contentSecurityPolicy(),
    handlebars({
      partialDirectory: resolve(root, 'templates'),
      context: (page) => ({
        ...pages[page],
        site,
        links,
        toys,
        seasons: seasons.map((id) => ({ id, ...pages[page].hirahira.seasons[id] })),
        it: it.notFound
      })
    })
  ],
  build: {
    // The CSS ships as written, native nesting included.
    cssTarget: ['chrome120', 'edge120', 'firefox117', 'safari17.2'],
    assetsInlineLimit: 0,
    // The pages have no modules of their own to preload, and the policy would refuse the helper.
    modulePreload: { polyfill: false },
    rolldownOptions: {
      input: ['index.html', 'it/index.html', '404.html'].map((page) => resolve(root, page))
    }
  }
});
