// Serves dist/ with the security policy it is published with, and hands the address to `run`.
import { readFile } from 'node:fs/promises';
import { preview } from 'vite';

// Cloudflare's script of the visits is asked for, under the policy, but answered here: a test is no visit.
export const BEACON = 'https://static.cloudflareinsights.com/beacon.min.js';
export const countNoVisit = (target) =>
  target.route(BEACON, (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: 'globalThis.counted = (globalThis.counted ?? 0) + 1;'
    })
  );

export async function withSite(run) {
  const [, policy] = /^ *Content-Security-Policy: (.+)$/m.exec(
    await readFile('dist/_headers', 'utf8')
  );
  const server = await preview({
    preview: { port: 4419, headers: { 'Content-Security-Policy': policy } },
    logLevel: 'error'
  });
  try {
    await run(server.resolvedUrls.local[0]);
  } finally {
    await server.close();
  }
}
