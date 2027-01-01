# keepcalm.fun

The front door to the games on [keepcalm.fun](https://keepcalm.fun): HiraHira, Dinoshark and Zakix. One page that goes from dawn to night as you scroll, in English at `/` and in Italian at `/it/`. Static HTML and CSS, built with Vite; the only JavaScript picks the language and today's season, and counts the visits with Cloudflare Web Analytics.

```sh
pnpm install
pnpm dev
pnpm build && pnpm smoke   # the checks the CI runs, with pnpm format:check
pnpm build && pnpm og      # retake the social pictures and the touch icon
pnpm run deploy            # publish from this machine (needs `cf auth login`)
```

## Where things are

- `data/it.js`, `data/en.js`: the words. `data/shared.js`: the addresses of the games.
- `templates/page.hbs`: the page. `css/site.css`: all of its style.
- `img/`: pictures taken from the two games. Adding a game means a section in `page.hbs` and its words in `data/`.

## Publishing

Every merge into `main` is published by the `ci` workflow, as the assets-only Worker `keepcalm` (`cloudflare.config.ts`). It needs two repository secrets: `CLOUDFLARE_ACCOUNT_ID`, and `CLOUDFLARE_API_TOKEN` with Account › Workers Scripts › Edit and Zone › Workers Routes › Edit on `keepcalm.fun`. Without them it publishes nothing and says so.

These live in the Cloudflare zone, not here:

- a Redirect Rule sends `www.keepcalm.fun` and `m.keepcalm.fun` to `keepcalm.fun`;
- a Response Header Transform Rule sets `Cache-Control: no-store` on every 404. Without it a missing file of `/assets/` would take the headers of the path, and browsers would remember the error for a year;
- the minimum TLS version is 1.2, and HSTS lasts six months, without subdomains or preload;
- the SSL mode is Full. Full (strict) would break the subdomains that point to the mail provider.

## License

The code is under the [MIT license](LICENSE). Pictures, icons and words are not: all rights reserved. The fonts keep their own license. See [LICENSE-ASSETS.md](LICENSE-ASSETS.md).
