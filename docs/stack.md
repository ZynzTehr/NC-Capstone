# Stack

The decisions for the first build. The owner replaced the first stack on 2026-11-30, and this file was rewritten the same day. The only fact checked on this machine is that Vite+ 1.2.0 is installed and offers `dev`, `check`, `lint`, `fmt`, `test`, `build` and `preview`. Nothing here was verified by running a build. Tickets 01 and 02 run the experiments below and record the results.

## Decisions

| Layer | Decision | Why | Revisit when |
| --- | --- | --- | --- |
| Framework | React and TypeScript, with no framework router | The app is one document with no server, routes, images or fonts | None expected |
| Build | Vite+, the `vp` command, building static files into `out/` from one hand-written `index.html` | One tool for build, tests, lint and format. A Vite build links its script and stylesheet as files, so a strict policy needs no hashes | Experiment 1 fails. Fallback is plain Vite with Vitest |
| Navigation | Screens switch in memory. The app writes its own history entries with a state object and no address | Nothing is requested after the first load, Back and Forward cannot cause a reload, and the address never changes | None expected |
| Policy | A response header from the host: `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'` | A `<meta>` policy cannot carry `frame-ancestors` | An inline script or style appears in the build |
| Hosting | Vercel, by uploading the tested `out/` folder from the command line to one fixed production address | Deploying is an explicit act. Headers apply to static files | Fallback is Cloudflare Pages with a `_headers` file |
| Styling | Plain CSS with CSS Modules and custom properties, the system font stack, no images | Print needs hand-written `@media print`, and `style-src 'self'` rules out inline styles | None expected |
| Unit tests | Vitest, through `vp test` | Vite+ bundles it | None expected |
| Browser tests | Playwright with Chromium required and WebKit best-effort, plus `@axe-core/playwright` | It records and aborts requests, reads storage, fixes the clock, emulates print and writes PDFs | None expected |
| Lint and format | Oxlint and Oxfmt, through `vp check` | Vite+ bundles them | Experiment 2 fails |

See `docs/adr/0002-plain-react-on-vite-plus.md`.

## Rules that follow

For the scaffold in ticket 01:

- The scaffold is written by hand, because the folder is not empty.
- `index.html` holds no inline script, no inline style and no `style` attribute. It carries `translate="no"`.
- Vite's `build.outDir` is `out`. Asset inlining is turned off, so no file is embedded as a `data:` address.
- An agent that meets a dependency build script reports what the script does and waits, and the owner allows it by name.
- Test the policy only against `out/` served as static files. The development server injects inline code.

For deploying:

- `vercel deploy ./out --prod --project <name>`. Without a project name the address is named after the `out` folder.
- Only the production address is public. A preview address and the per-deployment address the command prints both sit behind a Vercel login.
- The Vercel toolbar is turned off for the project. Web Analytics and Speed Insights stay off.
- Vercel logs each request's path, query string and user agent, and collects the IP address. The app is one document, so those logs show `/` and asset paths only.
- The free plan's terms allow deployed content to be used for AI model training unless the account opts out under Team Settings, Data Preferences. That setting is the owner's.

## Experiments

A failed experiment 1 or 3 stops its ticket, which asks the owner with the last column as the recommendation. A failed experiment 2 or 4 takes its fallback and reports it in the ticket.

| # | Ticket | Question | Pass | If it fails |
| --- | --- | --- | --- | --- |
| 1 | 01 | Does the build hold inline script or style? | `out/index.html` and `out/404.html` hold none, and the site runs under the policy with no violation | Plain Vite with Vitest |
| 2 | 02 | Can Oxlint express every ban in the spec's privacy table? | A planted violation of each ban fails `vp check` | A source-scan test under Vitest holds the bans Oxlint cannot |
| 3 | 02 | Are the headers served? | The production address returns the policy on HTML and assets, opens in a private window, and sets no cookie | Cloudflare Pages with `_headers` |
| 4 | 02 | Does Playwright's WebKit start on this macOS? | A WebKit smoke test runs | Chromium only, with Safari covered by the hand pass at each gate |

## Results

### Experiment 1 (ticket 01), 2026-11-30

- Vite+ 1.2.0 (Vitest 5.0.4, TypeScript 7.0.2). Result: pass.
- `out/` holds `index.html`, `assets/index-CjAp4MB-.js` and `assets/index-Cw6YeqfL.css`. `out/404.html` does not exist until ticket 02.
- `scripts/check-export.ts` reports no inline script, no `<style>` element and no `style` attribute in any `.html` file, and nothing in the stylesheet.
- The Chromium smoke test loads the site under the policy from `serve-out` with no `securitypolicyviolation` event, no console error and no request outside `http://127.0.0.1:4173`.
- Setup note: `@vitejs/plugin-react` brought in a second `vite` copy, which broke the type check. The Vite+ guide's `overrides` block in `pnpm-workspace.yaml` fixes it, with the owner's approval on 2026-11-30. TypeScript 7.0.2 passes the check.

### First-load size baseline (ticket 01), 2026-11-30

Gzip level 9, limit 200,000 bytes.

| File | Gzip bytes |
| --- | --- |
| `out/index.html` | 295 |
| `out/assets/index-CjAp4MB-.js` | 67,464 |
| `out/assets/index-Cw6YeqfL.css` | 125 |
| Total | 67,884 |

## Sources

Ticket 01 relied on the Vite+ guide page "Local CLI" (`local-cli.md`, the overrides for `vite` and `vitest`), read on 2026-11-30 from the copy shipped in the installed `vite-plus` 1.2.0 package (`node_modules/vite-plus/docs/guide/`), and on the output of `vp --help` and `vp toolchain vitest` the same day. No Vite documentation page was read. The Vercel and Cloudflare sources from the first version of this file still apply: <https://vercel.com/docs/cli/deploy>, <https://vercel.com/docs/project-configuration/vercel-json>, <https://vercel.com/docs/vercel-toolbar>, <https://vercel.com/legal/terms> and <https://developers.cloudflare.com/pages/configuration/headers/>.
