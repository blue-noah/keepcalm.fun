// The social pictures and the touch icon, taken from the built site: pnpm build && pnpm og
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { countNoVisit, withSite } from './serve.mjs';

await withSite(async (base) => {
  const browser = await chromium.launch();
  for (const [lang, path, locale] of [
    ['en', '', 'en-GB'],
    ['it', 'it/', 'it-IT']
  ]) {
    const page = await browser.newPage({
      locale,
      viewport: { width: 1200, height: 630 },
      bypassCSP: true
    });
    await countNoVisit(page);
    await page.goto(base + path, { waitUntil: 'networkidle' });
    await page.addStyleTag({
      content: '.bar__lang, .hero__words p { display: none } h1 { font-size: 8rem !important }'
    });
    await page.screenshot({ path: `public/og-${lang}.jpg`, type: 'jpeg', quality: 86 });
  }
  const icon = await browser.newPage({ viewport: { width: 180, height: 180 } });
  const svg = (await readFile('public/favicon.svg', 'utf8')).replace('rx="15"', '');
  await icon.setContent(`<style>body{margin:0}svg{display:block}</style>${svg}`);
  await icon.screenshot({ path: 'public/apple-touch-icon.png' });
  await browser.close();
});
