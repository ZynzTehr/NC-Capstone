# Pocketstead

Pocketstead is a free static website for people in their first week home after release from jail or prison. It shows the money a person can use today, the first day that money runs short, and one concrete next step, and it prints a paper sheet to carry forward by hand.

There is no account, no server, no analytics, and no AI. The site never moves money, files an application, or decides whether anyone qualifies for help.

## Demonstration

The demonstration build is at <https://first-week-home.vercel.app>

The page carries the notice "demonstration build, fictional examples, not yet reviewed for public use", and it asks search engines not to index it. Dana and Renee, the two worked examples, are made-up people labelled Fictional on screen and on paper.

To see which commit an address serves, read the `build-commit` meta tag in the page source, or run `vp run check:deployed --commit <short-hash>`.

## What a person can do

The site never asks who the person is and needs no sign-in.

- Enter cash, release-card, and optional bank balances as separate pockets, with the date they were counted. See the usable total, how many days listed costs are covered, the first day money runs short, and the gap across a fixed plan of 1 to 180 days (14 days by default). The money picture shows a month calendar of money left at the end of each day. Anything unknown is named, not guessed.
- Open California statewide CalFresh ways to apply (BenefitsCal online for all 58 counties, the state phone line, paper form CF 285, the state office finder and county list, GetCalFresh guidance and chat help, and the California Association of Food Banks finder) or national official starting points from anywhere else, without entering any money. Print a route card, a food checklist, or a blank assistance worksheet to track notices, proof items, interviews, and follow-ups by hand.
- Prepare a hardship request and question list for a current credit card bill, print it, and record the issuer's answer. Preparing a request is not making it, and an offer changes no figure until confirmed terms are entered.
- Open the release-card balance and optional bank-account guide to see questions for a card company or bank, plus two cited card examples (JPY8 and Release Pay).
- Walk five step-by-step credit and identity routes with nothing typed or stored: free credit reports with an annotated fictional sample report, an unfamiliar debt, California child support, identity theft, and credit freezes or fraud alerts.
- Record what happened after an outside action. A note never changes a balance.
- Print a filled or blank week sheet. A filled sheet carries numbered return values and an optional word-and-QR resume code.
- Return in a fresh browser with that paper: type its numbered values, paste or type the word code, scan the QR square with the device camera, or unlock an optional passphrase-encrypted copy saved on a personal device.
- Load a fictional example to inspect the site with made-up figures.

## How a person's work stays private

By default, nothing a person types is stored or sent. State lives in the memory of one browser tab; closing the tab, reloading, or pressing Clear my work ends it. On a personal device only, a person can explicitly choose to save an AES-GCM encrypted copy under a passphrase they create, stored under one audited `localStorage` key (`src/features/private-save/`). Shared or undecided sessions stay strictly memory-only.

```text
typed text --> memory of one tab --> screen and print
               no server, no network requests, no URL state, no logs
               (optional opt-in AES-GCM local save on a personal device only)
```

Three layers enforce this boundary, and each is tested:

1. Source rules. Lint and `scripts/source-bans.ts` restrict storage, network, URL, history, and outside-link APIs across `src/`, and enforce feature isolation between modules under `src/features/`.
2. Response headers. `public/vercel.json` and root `vercel.json` send a Content-Security-Policy that permits scripts, styles, fonts, and images from `'self'` only, with `connect-src 'none'`, `frame-ancestors 'none'`, and `form-action 'none'`.
3. Browser privacy guard. Every Playwright test runs under `e2e/privacy-guard.ts`, which aborts third-party requests and checks requests, URLs, history state, storage, and console output after each step. The `privacy-audit` suite runs a seeded journey across every screen against the static export and can also run against the live site.

Runtime dependencies are `react`, `react-dom`, `qrcode`, and `jsqr` (four packages total; a unit test pins the list). Styling uses native CSS custom properties, `@font-face` with `font-display: fallback`, and CSS Modules with no CSS framework or animation library. Every shipped package and font is listed with its version and licence in `public/third-party-licences.txt`.

## Run it

Requirements:

- Node 26.9.0 (pinned in `package.json`).
- Vite+ (`vp`): <https://viteplus.dev/guide/>
- pnpm 12.23.0 (pinned in `package.json`, invoked by `vp`).

Install dependencies and test browsers from the repository root:

```sh
vp install --frozen-lockfile
vp exec playwright install chromium webkit
```

Build and preview the static export locally:

```sh
vp run build
vp run serve-out
```

`serve-out` listens on `http://127.0.0.1:4173` (override with `PORT`) and serves `out/` with the exact headers from `out/vercel.json`.

`vp run dev` runs the development server for editing. Test the CSP and privacy policy only against the built `out/` folder, never against the dev server.

## Check it

Fast local smoke check (lint, unit tests, static builds, export checks, and 24 `@fast` Chromium tests across all 11 suites):

```sh
vp run check:fast
```

Full release gate (all checks, full Chromium and WebKit suites, accessibility coverage verification, and deploy pass stamp):

```sh
vp run check
```

`vp run check` runs these steps in order and stops on the first failure:

1. `vp check` over `src`, `e2e`, `scripts`, `app.config.ts`, `vite.config.ts`, and `playwright.config.ts` (formatting, lint, and types).
2. `vp test run` (all unit tests beside the code as `*.test.ts`).
3. `vp build` (static output to `out/`, with route-level code splitting).
4. `node scripts/build-withdrawn-export.ts` (second static export under `artifacts/withdrawn-export/` used only by withdrawn-record browser tests, never deployed).
5. `node scripts/check-export.ts` (no inline scripts, styles, or event handlers; no test-register marker in `out/`; first-load gzip size within the 110,000 B limit).
6. `node scripts/a11y-coverage.ts reset`.
7. `playwright test --project=chromium` (11 consolidated suites in `e2e/`, serving `out/` on port 4183 and withdrawn export on port 4185 by default so local previews on 4173 never collide).
8. `node scripts/a11y-coverage.ts verify` (confirms every reachable screen/state cell in `e2e/support/a11y-table.ts` was audited in Chromium).
9. `playwright test --project=webkit`.
10. `node scripts/stamp-check.ts` (writes `artifacts/check-pass.json`, read by `vp run deploy:site`).

Run individual parts when needed:

```sh
vp run lint
vp run fix
vp run test:unit
vp run test:e2e
vp run test:webkit
vp run check:export
vp run check:content
vp run check:links
```

The expected figures for Dana and Renee in tests come verbatim from `docs/product/PRD.md`. A failing figure is treated as a defect or a question for the owner; expected oracle values are never edited to fit code.

Evidence artifacts (PDFs, test results, coverage logs) live under `artifacts/`, which git ignores.

### Content freshness and link checks

The shipped content register holds 15 records (`src/content/shipped-register.ts`). Each record carries a `checked` date and stays current for 90 days (day 90 is current; day 91 shows a stale warning and replaces maintained route steps with official sources).

Check freshness and upcoming due dates locally:

```sh
vp run check:content
node scripts/check-content.ts --due
```

Check reachability of all unique official URLs in the register (contacts public sites; never runs inside `vp run check` or builds):

```sh
vp run check:links
```

## Deploy

Pushes to `main` auto-deploy on Vercel through root `vercel.json` (`scripts/vercel-build.ts` checks for a clean tree, runs content freshness and export checks, and removes `out/vercel.json`). Pushes to other branches do not deploy.

Manual CLI deploy (only on the owner's word, after `vp run check` passes on a clean tree):

```sh
vp run deploy:site
```

### Check the live site

```sh
vp run check:deployed --commit <short-hash>
vp run audit:live
vp run pentest:live
```

- `check:deployed` verifies headers, cookies, demonstration notice, no-index tag, and `build-commit` against the deployed site without modifying it.
- `audit:live` runs the live-safe blocks of `e2e/11-privacy-security-and-a11y.spec.ts` in Chromium and WebKit against `siteUrl`.
- `pentest:live` runs host and policy checks against `siteUrl` and writes traces under `artifacts/pen-test/`.

### GitHub Actions

Three workflows live under `.github/workflows/` (sharing composite actions in `.github/actions/`):

- `ci.yml`: runs lint, unit tests, static build, and export checks once on `ubuntu-latest`, uploading `out/` and `artifacts/withdrawn-export/` for downstream jobs. Pull requests run the fast Chromium smoke gate (`@fast`). Pushes to `main` and manual runs execute full sharded Chromium on `ubuntu-latest`, merged accessibility coverage verification, and sharded WebKit on `macos-latest`.
- `content-check.yml`: runs every Monday at 16:00 UTC and on manual trigger on `ubuntu-latest`. Checks 90-day record freshness, lists upcoming due dates, runs `scripts/check-links.ts`, and opens or updates a single GitHub Issue when any record needs review or a link fails.
- `live-audit.yml`: manual trigger only; builds `out/` and runs `check:deployed` and `audit:live`.

### Keep the hosting project

Printed sheets carry the site address (`siteUrl` in `app.config.ts`). Do not delete the hosting project or release the domain while printed sheets may still be in use.

## Where things are

| Path | What it holds |
| --- | --- |
| `app.config.ts` | Product name and public `siteUrl`. A test fails if the product name appears elsewhere outside `docs/`, `.scratch/`, and root Markdown files |
| `src/domain/` | Pure financial model: `Amount` integer cents, forecast engine, calendar math, resume code codec, and status labels. Zero React or DOM code |
| `src/content/` | Authored register (15 records): statewide California CalFresh, Somewhere else, CalFresh limits, card guide, JPY8 and Release Pay examples, hardship template, blank worksheet, and credit/identity routes |
| `src/sheets/` | Print sheet models (`week-sheet`, `route-card`, `food-checklist`, `assistance-worksheet`, `card-guide`, `hardship-request`, `credit-route`) and plain-text hand-copy serializer |
| `src/design/` | `PaperPage` and `AppChrome` shell primitives, `GuideSpread`, native CSS tokens (`tokens.css`, `fonts.css`, `surfaces.css`), icons, and shared form primitives |
| `src/app/` | Application root, history/memory state (`memory.tsx`, `shell.tsx`), lazy screen routing, and error boundary |
| `src/features/` | Isolated feature modules (`start`, `spending-plan`, `food-help`, `release-card`, `card-bill`, `credit`, `sheets-print`, `resume`, `private-save`, `wren`, `utility`) |
| `e2e/` | 11 topic-grouped Playwright suites (`01-cover-and-navigation.spec.ts` through `11-privacy-security-and-a11y.spec.ts`) plus `privacy-guard.ts` and `support/` helpers |
| `scripts/` | Export, content freshness, link health, source ban, licence, accessibility coverage, local server, deploy, and live-audit scripts |
| `.github/` | GitHub Actions workflows (`ci.yml`, `content-check.yml`, `live-audit.yml`) and shared composite actions |
| `public/` | `vercel.json`, `404.html`, `third-party-licences.txt`, icons, and static assets copied into `out/` |
| `docs/product/PRD.md` | Original product requirements, 12 acceptance checks, and Dana/Renee oracle tables |
| `docs/adr/` | Architecture Decision Records, including `0002-plain-react-on-vite-plus.md` and `0005-post-capstone-consolidation.md` |
| `CONTEXT.md`, `DESIGN.md` | Domain terms, decision log, and archived first-build experience brief |
| `.scratch/first-build/` | Archived initial build plan and tickets |

## Rules for changes

Full invariants live in `.agents/rules/product-invariants.md` and `.agents/rules/authored-content.md`:

- Money is integer cents or explicitly unknown, not entered, or not applicable. Never use floats or default unknown amounts to zero.
- Cash, release card, and bank pockets stay separate. Unavailable card funds, uncounted bank accounts, pending benefits, and pending checks never enter usable totals.
- Default state stays in tab memory; only the explicit opt-in AES-GCM personal-device save in `src/features/private-save/` may touch `localStorage` under one audited key.
- No AI SDK, client, or credential in code, dependencies, or environment.
- External links go through `ExternalLink` (`target="_blank"`, `rel="noopener noreferrer"`, `referrerPolicy="no-referrer"`, no user data in URLs).
- Read the product name from `app.config.ts` only.
- Treat Dana and Renee PRD tables as test oracles.
- Copy promises nothing: opening a link is not applying, submitted is not accepted, a deferral is not savings, and a zero buffer is not safe.

## Departures from earlier plan documents

- The PRD names Next.js; the build uses React and TypeScript on Vite+ with in-memory screen switching ([docs/adr/0002-plain-react-on-vite-plus.md](docs/adr/0002-plain-react-on-vite-plus.md)). The PRD itself is left unedited as the original baseline.
- Post-Demo-Day architectural consolidation ([docs/adr/0005-post-capstone-consolidation.md](docs/adr/0005-post-capstone-consolidation.md)) retired the landing film, Tailwind, GSAP, custom Vite asset-patching plugins, and the 58-county ZIP lookup in favor of native CSS, route-level code splitting, statewide California CalFresh routes with a 90-day freshness window and weekly link checks, opt-in AES-GCM local save on personal devices, and 11 consolidated E2E suites.

## Limits

This is a demonstration build. What has not been verified is listed here so silence is never read as a pass.

### Not verified

- Browser extensions and browser features that inspect page content (translation, reading mode, spelling services). The page sets `translate="no"` and disables spellcheck on fields, but extension behavior is outside the site's control.
- Whether linked official services work without a phone or account.
- Mobile browsers discarding a background tab while a person visits an official link. When a plan is held in memory, the site warns ahead of every outside link and offers printing or copying first.
- Real-reader comprehension trials with newly released users.
- Physical hand checks not run on real hardware: keyboard-only pass, VoiceOver in Safari, real mobile devices at 200 percent zoom, physical library printing, and typing paper values back into a real phone.
- Real release-card agreements beyond the two cited public examples (JPY8 and Release Pay).
- Host connection logs beyond standard static hosting metadata (path, status, IP, user agent; never user inputs).
- Windows high-contrast / forced colors mode and Firefox (within target browsers, not run in automated CI).
- Agency acceptance of printed worksheets or scripts.

### Known behavior

- Content records are verified by hand and checked weekly for expiry and link health. After 90 days without re-verification, maintained routes hide their steps and show a warning with official source addresses.
- The app reads the device clock because it makes no network requests; an inaccurate device clock can make records appear fresh or stale.
- Safari requires "Press Tab to highlight each item on a webpage" in Advanced settings to Tab across links and buttons (WebKit tests use Option+Tab).
- Three WebKit privacy-guard cases (G9, G19, G46) are marked expected-fail with documented WebKit engine reasons in `e2e/11-privacy-security-and-a11y.spec.ts`.
- Maintained food routes cover statewide California CalFresh (BenefitsCal, CDSS phone line, CF 285, state office finder and county list, GetCalFresh guidance/chat, and CA Association of Food Banks) and an entry-only national directory for other states. County-specific office addresses and hours are reached through the official state office finder rather than mirrored in the repository. The site is English only.
- Browsers older than the supported baseline see only the site name and a static notice with two national official links.
