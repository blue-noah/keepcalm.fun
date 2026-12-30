// Serves dist/ with the security policy it is published with, and hands the address to `run`.
import { readFile } from 'node:fs/promises';
import { preview } from 'vite';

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
