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
    ['', 'it-IT'],
    ['en/', 'en-GB']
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

  const page = await open('', 'en-US');
  await page.waitForURL('**/en/');
  check((await lang(page)) === 'en', 'an English browser goes to /en/');
  await page.locator('.bar__lang').click();
  await page.waitForURL(base);
  await page.reload();
  check((await lang(page)) === 'it', 'choosing Italian is remembered');

  for (const file of ['sitemap.xml', 'robots.txt', 'og-it.jpg', 'og-en.jpg', 'favicon.svg']) {
    check((await fetch(base + file)).ok, `/${file} is there`);
  }
});
process.exit(failed ? 1 : 0);
