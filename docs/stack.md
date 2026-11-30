# Stack

The decisions for the first build and the facts behind them. Every fact was checked against official documentation or the tool's source on 2026-11-29. Nothing here was verified by running a build. Tickets 01 and 02 run the experiments listed below and record the results.

## Decisions

| Layer | Decision | Why | Revisit when |
| --- | --- | --- | --- |
| Framework | Next.js 16.4.6, React 19.3, TypeScript 5.x at 5.8 or later | Fixed by the PRD. 16.4.6 is the current stable patch. TypeScript 7 cannot be loaded by the ESLint tooling Next.js uses | Next.js 17 |
| Rendering | Static export with `output: 'export'`, one HTML document, Pages Router, production build with `next build --webpack` | The export has no inline executable script, and the router ignores history entries the app writes. See `docs/adr/0001-one-static-document-on-the-pages-router.md` | An experiment below fails, or Next.js 17 changes the bundler options |
| Navigation | Screens switch in memory. The app writes its own history entries with its own state object and the screen id in the URL fragment | Nothing is requested after the first load, and Back and Forward cannot cause a reload | An experiment below fails |
| Policy | A response header from the host: `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'` | A `<meta>` policy cannot carry `frame-ancestors`, and the header needs no per-build hashes on this router | An inline executable script appears in the export |
| Hosting | Vercel, by uploading the tested `out/` folder from the command line to one fixed production address | Deploying is an explicit act. Headers apply to static files. Nothing is added to production pages by default | Fallback is Cloudflare Pages with a `_headers` file |
| Styling | Plain CSS with CSS Modules and custom properties, the system font stack, no images | Print needs hand-written `@media print`, and `style-src 'self'` rules out inline styles | None expected |
| Unit tests | The Node test runner on TypeScript files in the logic packages | No dependency. Node 26 strips types by default | The import experiment fails. Fallback is Vitest 5, which the owner approved in advance |
| Browser tests | Playwright 1.65 with Chromium required and WebKit best-effort, plus `@axe-core/playwright` | It records and aborts requests, reads storage, fixes the clock, emulates print and writes PDFs | None expected |
| Package manager | pnpm 12 pinned to an exact version, lockfile committed, frozen installs | It fails an install on any dependency build script that has not been reviewed | None expected |
| Lint and format | The ESLint 9 command line with a flat config, `eslint-config-next`, extra `jsx-a11y` rules, the privacy bans, and Prettier | `next lint` no longer exists, and `next build` no longer lints | None expected |
| Runtime | Node 26 on the development machine | It is inside the supported range | The Node 26 experiment fails. Fallback is Node 24 |

## Facts behind the rendering decision

- An App Router export always contains inline executable scripts. They carry the server component data, and a static export has no nonce for them. A strict policy would need a hash per script, per file, on every build. Next.js has no shipped option for this.
- In an export with several routes, moving between routes uses `fetch`, which `connect-src 'none'` blocks. A failed navigation fetch falls back to a full page load, which would wipe work held in memory.
- The App Router replaces `history.pushState` and `history.replaceState`, and its Back handler reloads the page for an entry whose state is not its own.
- A Pages Router export built with webpack writes one inline script element, the `__NEXT_DATA__` block. Its type is `application/json`, so the browser never runs it and a script policy does not apply to it.
- With the default bundler the Pages Router also inlines an executable bootstrap script. Since 16.4 that is on by default and breaks a strict policy. `next build --webpack` is the documented way to opt out of the default bundler.
- The Pages Router does not replace the history functions. Its Back handler returns at once for an entry whose state lacks its own marker, and it reloads only for App Router entries.
- On a single page with no links to other routes and no data functions, the Pages Router client makes no `fetch` or XHR call. Everything it loads comes through script and link elements.
- The Pages Router is described in the Next.js docs as "still supported and being improved". No removal is announced. Next.js 17 will require React 19.

## Rules that follow

For the scaffold in ticket 01:

- `next.config` sets `output: 'export'`. The build script is `next build --webpack`, and scripts set `NEXT_TELEMETRY_DISABLED=1`.
- Install `typescript@^5`, never 7. Set `allowImportingTsExtensions`, `erasableSyntaxOnly` and `verbatimModuleSyntax`.
- In the logic packages use no enums, namespaces or constructor parameter properties, write relative imports with the `.ts` extension, use `import type` for types, and use no path aliases. Only UI code is `.tsx`.
- Run unit tests with an explicit glob. The Node runner's default pattern also picks up every file under any folder named `test`.
- Pin pnpm with the `packageManager` field. Review each dependency build script and allow it by name.
- Add `jsx-a11y` rules in a plain rules block. The Next.js config already registers the plugin and enables only six rules as warnings.
- A build that an agent runs may stop once with an upgrade reminder. The agent reports it, because upgrading a dependency needs the owner's word.

For the app shell and the privacy guard in ticket 02:

- Supply `pages/404.tsx` and `pages/_error.tsx` styled from CSS files. The built-in error page uses inline styles.
- Do not use `next/link`, `next/router`, `next/image`, `next/script`, `next/font` or styled-jsx. Keep `style` props out of markup that is rendered at build time.
- Change screens with `history.pushState` and a state object the app owns, never with a plain `#anchor` link. At startup replace the first entry's state the same way, with the fragment of the start screen.
- An error screen offers a plain button. A form-based reload would be blocked by `form-action 'none'`.
- Test the policy only against `out/` served as static files. `next dev` needs `'unsafe-eval'`.
- Supported browsers are Chrome, Edge and Firefox 111 or later and Safari 16.4 or later. An older browser shows the prerendered start screen and a static notice with the official links.

For deploying:

- `vercel deploy ./out --prod --project <name>`. Without a project name the address is named after the `out` folder.
- `next build` deletes `out/` first, so `vercel.json` is written into `out/` after every build.
- Only the production address is public. A preview address and the per-deployment address the command prints both sit behind a Vercel login.
- The Vercel toolbar is turned off for the project. Web Analytics and Speed Insights stay off.
- Vercel logs each request's path, query string and user agent, and collects the IP address. The free plan keeps runtime logs for one hour. The app is one document and a URL fragment is never sent, so those logs show `/` and asset paths only.
- The free plan's terms allow deployed content to be used for AI model training unless the account opts out under Team Settings, Data Preferences. That setting is the owner's.

## Experiments

| # | Ticket | Question | Pass | If it fails |
| --- | --- | --- | --- | --- |
| 1 | 02 | Does the webpack export contain an inline executable script? | `out/index.html` and `out/404.html` hold no inline script except the JSON data block, and the site runs under `script-src 'self'` with no violation | Hash the script per file after each build, or move to the App Router with hashes |
| 2 | 02 | Can Back or Forward reload the page? | A browser test walks forward and back through app-written entries, including the first one, with no reload and no request | Fix the history handling before any screen is built on it |
| 3 | 01 | Does the Next.js build accept a relative import ending in `.ts`? | The app imports a logic package file that way, and both the build and the unit tests pass | Use Vitest for the logic packages |
| 4 | 01 | Does the build work on Node 26? | Build, export and the check command pass on Node 26 | Pin Node 24 |
| 5 | 02 | Are the headers served? | The production address returns the policy on HTML and assets, opens in a private window, and sets no cookie | Use Cloudflare Pages with `_headers` |
| 6 | 02 | Does Playwright's WebKit start on this macOS? | A WebKit smoke test runs | Chromium only, with Safari covered by the hand pass at each gate |

## Sources

- Next.js installation and supported browsers: <https://nextjs.org/docs/app/getting-started/installation>
- Static exports: <https://nextjs.org/docs/app/guides/static-exports> and <https://nextjs.org/docs/pages/guides/static-exports>
- Content security policy guide: <https://nextjs.org/docs/app/guides/content-security-policy>
- Pages Router status: <https://nextjs.org/docs/pages>
- The webpack option: <https://nextjs.org/docs/pages/guides/upgrading/version-16> and <https://nextjs.org/docs/pages/api-reference/turbopack>
- Inline bootstrap script with the default bundler: <https://github.com/vercel/next.js/issues/100906>
- Pages Router document and router source at v16.4.6: <https://github.com/vercel/next.js/blob/v16.4.6/packages/next/src/pages/_document.tsx> and <https://github.com/vercel/next.js/blob/v16.4.6/packages/next/src/shared/lib/router/router.ts>
- Node 26 and inline scripts in the App Router: <https://github.com/vercel/next.js/issues/101343>
- Node type stripping and test runner: <https://nodejs.org/docs/latest-v26.x/api/typescript.html> and <https://nodejs.org/docs/latest-v26.x/api/test.html>
- TypeScript 7 and tool support: <https://devblogs.microsoft.com/typescript/announcing-typescript-7-0> and <https://typescript-eslint.io/users/dependency-versions>
- Playwright: <https://playwright.dev/docs/intro>, <https://playwright.dev/docs/clock> and <https://playwright.dev/docs/accessibility-testing>
- pnpm build-script policy: <https://pnpm.io/supply-chain-security>
- Policy directives a meta tag cannot carry: <https://www.w3.org/TR/CSP3/>
- Vercel deploy command, headers, addresses, toolbar, logs and terms: <https://vercel.com/docs/cli/deploy>, <https://vercel.com/docs/project-configuration/vercel-json>, <https://vercel.com/docs/deployments/environments>, <https://vercel.com/docs/vercel-toolbar>, <https://vercel.com/docs/logs/runtime> and <https://vercel.com/legal/terms>
- Cloudflare Pages headers: <https://developers.cloudflare.com/pages/configuration/headers/>
