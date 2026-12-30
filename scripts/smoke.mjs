// Smoke test of the built site in Chromium: pnpm build && pnpm smoke
import { withSite } from './serve.mjs';

let failed = false;
const check = (ok, message) => {
  console.log(`${ok ? '✓' : '✗'} ${message}`);
  if (!ok) failed = true;
};

await withSite(async (browser, base) => {
  const open = async (path, locale, width = 1280) => {
    const context = await browser.newContext({ locale, viewport: { width, height: 900 } });
    const page = await context.newPage();
    page.on('pageerror', (error) => check(false, `${path}: ${error.message}`));
    page.on('console', (m) => m.type() === 'error' && check(false, `${path}: ${m.text()}`));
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
        const loaded = await image.evaluate((i) =>
          i.decode().then(
            () => true,
            () => false
          )
        );
        if (!loaded) check(false, `${name}: ${await image.getAttribute('src')} does not load`);
      }
      check((await page.locator('.season:visible').count()) === 1, `${name}: one season on show`);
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

  for (const file of ['sitemap.xml', 'robots.txt', 'og-it.jpg', 'og-en.jpg', 'favicon.svg']) {
    check((await fetch(base + file)).ok, `/${file} is there`);
  }
});
process.exit(failed ? 1 : 0);
