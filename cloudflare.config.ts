// An assets-only Worker. It takes keepcalm.fun with a route in front of the DNS record that is
// already there. www.keepcalm.fun never gets here: a Redirect Rule of the zone sends it to the
// bare domain first.
import { defineConfig, triggers } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'keepcalm',
    compatibilityDate: '2026-12-16',
    triggers: [triggers.fetch({ pattern: 'keepcalm.fun/*', zone: 'keepcalm.fun' })],
    workersDev: false,
    assets: {
      notFoundHandling: '404-page',
      htmlHandling: 'auto-trailing-slash'
    }
  }
});
