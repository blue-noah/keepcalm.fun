// Smoke test of the built site in Chromium, Firefox and WebKit: pnpm build && pnpm smoke
import { chromium, firefox, webkit } from 'playwright';
import { countNoVisit, withSite } from './serve.mjs';

let failed = false;
const report = (ok, message) => {
  console.log(`${ok ? '✓' : '✗'} ${message}`);
  if (!ok) failed = true;
};

async function visit(type, base) {
  const browser = await type.launch();
  const check = (ok, message) => report(ok, `${type.name()} ${message}`);
  const open = async (path, locale, width = 1280) => {
    const context = await browser.newContext({ locale, viewport: { width, height: 900 } });
    await countNoVisit(context);
    const page = await context.newPage();
    const complain = (message) => {
      // Headless Firefox has no visible window to play the page transition in.
      if (!message.includes('Skipped ViewTransition')) check(false, `${path}: ${message}`);
    };
    page.on('pageerror', (error) => complain(error.message));
    page.on('console', (m) => m.type() === 'error' && complain(m.text()));
    await page.goto(base + path, { waitUntil: 'networkidle' });
    return page;
  };
  const lang = (page) => page.locator('html').getAttribute('lang');

  for (const [path, locale] of [
    ['', 'en-GB'],
    ['it/', 'it-IT']
  ]) {
    for (const width of [360, 1280]) {
      const page = await open(path, locale, width);
      const name = `/${path} at ${width}px`;
      const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      check(!wide, `${name}: nothing sticks out sideways`);
      for (const image of await page.locator('img:visible').all()) {
        await image.scrollIntoViewIfNeeded();
        // Firefox starts a lazy picture a moment after the scroll: wait for it.
        const loaded = await image
          .evaluate((i) => i.complete || new Promise((done) => (i.onload = i.onerror = done)))
          .then(() => image.evaluate((i) => i.naturalWidth > 0));
        if (!loaded) check(false, `${name}: ${await image.getAttribute('src')} does not load`);
      }
      check(
        (await page.evaluate(() => globalThis.counted)) === 1,
        `${name}: the visit is counted once`
      );
      check((await page.locator('.season:visible').count()) === 1, `${name}: one season on show`);
      const rows = await page
        .locator('.seasons__pick label')
        .evaluateAll((labels) => new Set(labels.map((label) => label.offsetTop)).size);
      check(rows === 1, `${name}: the seasons are on one row`);
      await page.locator('[value=autumn]').check();
      check(await page.locator('.season--autumn').isVisible(), `${name}: the season changes`);
      await page.context().close();
    }
  }

  const italian = await open('', 'it-IT');
  await italian.waitForURL('**/it/');
  check((await lang(italian)) === 'it', 'an Italian browser goes to /it/');
  await italian.locator('.bar__lang').click();
  await italian.waitForURL(base);
  await italian.reload();
  check((await lang(italian)) === 'en', 'choosing English is remembered');

  // Search engines read the pages with an English browser.
  const english = await open('it/', 'en-US');
  check((await lang(english)) === 'it', 'an English browser can read /it/');
  const french = await open('', 'fr-FR');
  check((await lang(french)) === 'en', 'any other browser stays on the English page');

  const lost = await open('404.html', 'en-GB');
  const ways = await lost.locator('a').evaluateAll((links) => links.map((a) => a.pathname));
  check(ways.join() === '/,/it/', 'the 404 page leads to both languages');
  await browser.close();
}

await withSite(async (base) => {
  await Promise.all([chromium, firefox, webkit].map((type) => visit(type, base)));

  for (const file of ['sitemap.xml', 'robots.txt', 'og-it.jpg', 'og-en.jpg', 'favicon.svg']) {
    report((await fetch(base + file)).ok, `/${file} is there`);
  }
});
process.exit(failed ? 1 : 0);
