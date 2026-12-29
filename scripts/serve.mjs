// Serves dist/ and hands a Chromium and the address to `run`.
import { chromium } from 'playwright';
import { preview } from 'vite';

export async function withSite(run) {
  const server = await preview({ preview: { port: 4419 }, logLevel: 'error' });
  const browser = await chromium.launch();
  try {
    await run(browser, server.resolvedUrls.local[0]);
  } finally {
    await browser.close();
    await server.close();
  }
}
