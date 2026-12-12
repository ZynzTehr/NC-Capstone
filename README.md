# Pocketstead

Pocketstead is a free website for people in their first week home after release from jail or prison. It shows the money a person can use today, the first day that money runs short and one next step, and it prints a sheet to keep and carry on from by hand.

There is no account, no stored data and no AI. The site never moves money, files an application or decides whether anyone is eligible for help.

## Demonstration

The demonstration build is at https://first-week-home.vercel.app

The page carries the line "demonstration build, fictional examples, not yet reviewed for public use", and it asks search engines not to index it. Dana and Renee, the two worked examples, are made-up people. They are labelled Fictional on screen and on paper.

To see which commit an address serves, read the `build-commit` tag in the page source, or run `vp run check:deployed --commit <short-hash>` as described under Check the live site.

## What a person can do

The site never asks who the person is. It has no signup. Each of these works without one.

- Enter cash, release-card and optional bank balances as separate pockets, with the date they were counted. See the usable total, how many days the listed costs are covered, the first day the money runs short and the gap across a fixed plan of 1 to 180 days, 14 days by default. The money picture is a month calendar of the money left at the end of each day. Anything unknown is named, not guessed.
- Find the ways to apply for CalFresh in California, by ZIP code or by choosing the county, or reach the national official starting points from anywhere else, without entering any money. Print a blank assistance worksheet from either path to track notices, requested items, interviews and follow-ups by hand.
- Prepare a hardship request and question list for a current credit card bill, print it and record the answer. Preparing a request is not making it, and an offer changes no figure until confirmed terms are entered.
- Open the release-card balance and optional bank-account guide to see questions for a card company or bank, plus two cited card examples, JPY8 and Release Pay.
- Walk five step-by-step credit and identity routes with nothing typed or stored: free credit reports with an annotated fictional sample report, an unfamiliar debt, California child support, identity theft, and credit freezes or fraud alerts.
- Note what happened after an outside action. A note never changes a balance.
- Print a week sheet, filled or blank. A filled sheet carries numbered return values and an optional word-and-square resume code.
- Come back with that paper, type its numbered values, paste the word code or scan the square with the device camera in a fresh browser and see what remains. Balances can be updated to today.
- Load a fictional example to see the site with made-up figures.

## How a person's work stays private

Nothing typed is stored or sent. It lives in the memory of one browser tab. A reload, a closed tab or Clear my work ends it.

```
typed text --> memory of one tab --> screen and print
               no storage, no request, no address, no log
```

Three layers hold this, and each one is tested.

1. Code rules. Lint and a source scan stop storage, network, address and outside-link code from being written under `src/`. The scan is a tripwire for plain use, not a proof.
2. A response-header policy. The host sends a Content-Security-Policy, set in `public/vercel.json`, that allows scripts and styles from the site's own origin and nothing else: no network requests, no framing and no form posts.
3. A browser guard. Every browser test runs under a fixture that aborts requests to other hosts and checks the requests, the address, the history state, storage and the console after each step. One journey types made-up values and searches for them everywhere. A second suite, `privacy-audit`, runs that journey over every screen. It runs inside `check` against the built export, and it can be run against the live address.

The runtime dependencies are `react`, `react-dom`, `qrcode`, `jsqr` and `gsap`, and a test holds the dependency list. Each shipped package and font is listed with its version and licence in `public/third-party-licences.txt`. There is no analytics, no error reporting and no AI client.

## Run it

You need:

- Node 26.9.0, the version pinned in `package.json`.
- The Vite+ command `vp`. Install it by following the guide at https://viteplus.dev/guide/
- pnpm 12.23.0, also pinned in `package.json`. Vite+ runs it for you.

From the root of a clone:

```sh
vp install --frozen-lockfile
vp exec playwright install chromium webkit
```

The first command fails instead of changing `pnpm-lock.yaml`. The second downloads the two test browsers.

To look at the built site:

```sh
vp run build
vp run serve-out
```

`serve-out` prints `serve-out listening on http://127.0.0.1:4173`. Open that address. It serves the `out/` folder as static files with the headers from `out/vercel.json`, the way the host does.

`vp run dev` starts the development server for editing. Do not judge the privacy policy there, because the development server injects inline code that the built site does not have. Test the policy only against `out/`.

## Check it

```sh
vp run check
```

This is the one check. It runs these steps in order and stops at the first that fails:

1. `vp check` over `src`, `e2e`, `scripts` and the root config files: format, lint and types.
2. `vp test run`: the unit tests, which sit beside the code as `*.test.ts`.
3. `vp build`: the static site, written to `out/`.
4. `node scripts/build-withdrawn-export.ts`: a second static export under `artifacts/` with a test register that withdraws four records, used only by the stale-and-withdrawn browser suite and never deployed.
5. `node scripts/check-export.ts`: no inline script, style or event handler in the export, no test-register marker in `out/`, and a first load within the gzip size limit set in `scripts/export-checks.ts`.
6. `node scripts/a11y-coverage.ts reset`: clears the record of which accessibility states the Chromium run has checked.
7. The browser suites in `e2e/` against `out/` in Chromium.
8. `node scripts/a11y-coverage.ts verify`: fails when an accessibility state that the table lists as reachable was not checked in Chromium, or one that it lists as unreachable was.
9. The same browser suites in WebKit.
10. `node scripts/stamp-check.ts`: writes `artifacts/check-pass.json`, which the deploy script reads.

It passes when it exits 0 and its last line starts `pass stamp written for`.

To run one part:

```sh
vp run lint
vp run fix
vp run test:unit
vp run test:e2e
vp run test:webkit
vp run check:export
vp run check:content
```

`fix` repairs what `lint` reports where it can. `test:e2e` is Chromium and `test:webkit` is WebKit. Each of them starts `serve-out` on port 4173 itself, so stop any `vp run serve-out` first. `check:export` needs a build in `out/`. `check:content` checks the register of routes and request wording against today's date and fails when a record is stale and not withdrawn.

### Re-check the California records

A California record is current for 30 days after its checked date. To see how many days each record has left, run:

```sh
node scripts/check-content.ts --due
```

It lists every record with its last current day and its days left, fewest first, and marks each record with nine days left or fewer. To compare each county card with the county's own page, run:

```sh
vp run recheck:california
```

This sends one plain request to each official address, one at a time, and writes a report under `artifacts/recheck/`. It never edits a record. Run it by hand and only on the owner's word, because it contacts the official sites. `check`, the build and the deploy never run it. The full routine is in `docs/california-recheck.md`.

The expected figures for the two fixtures, Dana and Renee, are copied as literals from the tables in `docs/product/PRD.md`. A test that disagrees is a defect or a question for the owner. The expected value is never edited to fit the code.

Evidence files such as PDFs are written under `artifacts/`, which git ignores. Only Chromium writes PDFs.

## Deploy

A push to `main` is a deploy. The repository is linked to Vercel, and the root `vercel.json` builds only `main`, with the same headers as the export, so push to `main` only on the owner's word. Pushes to other branches do not deploy. The script below is the manual way to deploy, and it too runs only on the owner's word.

```sh
vp run deploy:site
```

The script refuses to run when the tree has uncommitted changes, when there is no pass stamp from `vp run check` for this commit and these `out/` files, or when the export lacks the demonstration line, the no-index tag or the policy. It then runs the content check, uploads `out/` to the production address with the Vercel command-line tool, and runs the deployed check. The tool must already be installed and signed in by the owner. It is not a dependency of this project, and the script handles no credential. If the deployed check fails, the script names the last commit that passed. Redeploying that commit is the rollback.

### Check the live site

```sh
vp run check:deployed --commit <short-hash>
```

This reads the live address and never changes it. It passes when the document, each first-load asset and a path that does not exist all return the policy, no cookie is set, the document shows the demonstration line and the no-index tag, and its `build-commit` tag equals the hash. Without `--commit` the expected hash is the commit that is checked out, so a checkout newer than the last deploy reports a mismatch on the document.

```sh
vp run audit:live
```

This runs the `privacy-audit` browser suite in Chromium and in WebKit against the live address and nothing else. It sets the one environment variable, `PRIVACY_AUDIT_URL`, that the Playwright configuration reads, and the configuration accepts only the value of `siteUrl`. The command refuses a placeholder address and reads no credential. It is never part of `check`. It needs an `out/` folder built from the deployed commit, because the browser guard compares each request path with the files there. It writes evidence files under `artifacts/privacy-audit/`.

```sh
vp run pentest:live
```

This runs `e2e/pen-host.spec.ts` and the live policy cases of `e2e/pen-policy.spec.ts` against `siteUrl`. It checks TLS, the HTTP-to-HTTPS redirect, security headers, missing-path and source-map refusal, unused analytics endpoints and byte-for-byte parity with `out/`. It is never part of `check`, and it writes its request trace under `artifacts/pen-test/`.

### GitHub Actions

Three workflows in `.github/workflows/` (sharing local composite actions in `.github/actions/`) run with read-only repository permissions and SHA-pinned actions:

- `ci.yml` runs lint, unit tests, and export checks on `ubuntu-latest`, then fans out Playwright Chromium (3 shards) and WebKit (3 shards) on `macos-latest` with merged accessibility coverage verification on `ubuntu-latest`, for pushes to `main` and `second-build`, pull requests targeting `main`, and manual triggers, and uploads `artifacts/test-results/` when a shard fails.
- `content-freshness.yml` runs `node scripts/check-content.ts --due` and `node scripts/check-content.ts` on `ubuntu-latest` every Monday at 16:00 UTC (08:00 PST / 09:00 PDT) and on manual trigger.
- `live-audit.yml` runs on manual trigger only (`macos-latest`). It builds `out/`, runs `scripts/check-deployed.ts` and `vp run audit:live`, and uploads evidence artifacts from `artifacts/privacy-audit/`. (`vp run pentest:live` stays local-only because `H14` reads local `artifacts/deploy-log.jsonl`.)

### Keep the hosting project

Printed sheets carry the site address, and paper outlives code. Do not delete the hosting project, or change its address, while sheets printed from it may still be in use. If the project is deleted, someone else could claim the address, and sheets already in circulation would point to it. The address is `siteUrl` in `app.config.ts` and the project name is in `scripts/deploy-config.ts`.

## Where things are

| Path | What it holds |
|---|---|
| `app.config.ts` | The site's name and its one public address. A test fails if the name appears in a file outside this one, `docs/`, `.scratch/` and the root Markdown files |
| `src/packages/domain/` | Money as integer cents, the forecast, the words for statuses and the return values. No screen code |
| `src/packages/content/` | The register: the California route, its 58 county records, the entry-only route and the request wording, each with its source, version and checked date. It also holds the ZIP to county table |
| `src/packages/sheets/` | The week sheet, the blank sheet, the request sheet and the route and county cards as data, and their plain-text form for copying by hand |
| `src/ui/` | Screens, shared parts and print styles. `src/ui/shell/` is the only place under `src/` that may use the address and the history |
| `e2e/` | The browser suites and the privacy guard fixture every one of them runs under |
| `scripts/` | The export checks, the content check, the California re-check, the accessibility coverage check, the local server for `out/`, the deploy, deployed-check and live audit scripts, and their tests |
| `.github/` | GitHub Actions workflows (`ci.yml`, `content-freshness.yml`, `live-audit.yml`) and shared local composite actions under `actions/` |
| `public/` | `vercel.json`, the header file, and `404.html`. The build copies both into `out/`. It also holds the favicons, the touch icon and the share card, which sit at the root of `out/` |
| `docs/product/PRD.md` | The requirements, the 12 acceptance checks and the two fixtures |
| `CONTEXT.md`, `DESIGN.md` | The domain terms and decisions, and the experience brief |
| `docs/stack.md`, `docs/adr/` | The facts behind the stack, and the decision records |
| `docs/california-recheck.md` | The 30 day routine for the California records |
| `.scratch/first-build/` | The plan of record: `spec.md` and one ticket per file in `issues/` |

## Rules for changes

These hold in every change. The full list is in `.agents/rules/product-invariants.md`.

- Money is integer cents, or explicitly unknown, not entered or not applicable. Never a float, and never an unknown amount read as zero.
- Cash and card stay separate. Unavailable card funds, pending checks and expected pay never count as usable money.
- Nothing a person types reaches an address, a request, a log or storage.
- No AI client, SDK or credential, in code, dependencies or environment.
- Outside links go through the one link component: a new tab, no referrer, no opener, and nothing typed in the address.
- The site's name is read from `app.config.ts` and written nowhere else in code.
- The Dana and Renee figures in the PRD are test oracles.
- Wording promises nothing. Opening a link is not filing, submitted is not accepted, a deferral is not savings and a zero buffer is not safe.

## Where this departs from the plan documents

The PRD names Next.js. This build uses React and TypeScript on Vite+ with no router, as decided in [docs/adr/0002-plain-react-on-vite-plus.md](docs/adr/0002-plain-react-on-vite-plus.md). The PRD has not been edited to match. Screens switch in memory and the address never changes.

## Limits

This is a demonstration build. What it did not verify is listed here, so that no silence reads as a pass. This file claims no hand check as done. The review record at `.scratch/first-build/issues/35-phase-3-review.md` says which were done, and on which commit.

### Not verified

- Browser extensions, and browser features that read the page, such as translation, reading mode and spelling services. The page is marked not to translate and fields turn spellcheck off. What a browser or an extension does beyond that is not known.
- Whether official services work without a phone or an account. The site links to them and cannot test them.
- A phone discarding the background tab while a person is on an official site. The leave-page prompt does not cover it, and some phone browsers never show it. When the session holds a plan and balances, the site offers to print or copy first, ahead of every outside link.
- Reader comprehension. No one outside the build has tried the site. A trial with intended users is proposed, not done. The month calendar of the money picture has not been tried with readers either.
- Hand checks not run before the deadline: keyboard only, VoiceOver in Safari, a real phone, 200 percent zoom, leaving and returning in Safari, leaving and returning on a phone, a sheet on real paper and its numbers typed back in, the assistance worksheet paper walkthrough. Each stays unverified.
- Five withdrawn states are checked in unit tests only and not in any browser: a withdrawn food screen, a withdrawn county card, a withdrawn bank screen, a withdrawn request wording and a saved action record that names a withdrawn route.
- California county records are checked by hand every 30 days. The first cycle is due by 2027-01-02. A record not re-read by then shows a warning and its official source in place of its steps.
- Official sources not confirmed: ca-san-benito.
- Real issuer terms, and whether a person's own release card matches an example. The guide prints two cited examples only and cannot tell which agreement came with a card.
- Printing on library equipment. Automated tests use print media and, in Chromium, a PDF. A print through a real dialog is a hand check, and physical paper counts as verified only where the review ticket says so.
- Host logs beyond a manual look. The host records the path, the query string, the user agent and the IP address of each request as ordinary hosting data. The site is one document, so the logs show `/` and asset paths only.
- Browser session restore on a shared machine. Memory is not a vault, and a shared computer or printer can show a person's work to someone else.
- Link rot after release. A broken official link cannot be found from the page, because the page may not make requests. Each outside link on a screen is followed by a "Link not working?" line that points to the official addresses written out on the same page.
- Screen readers other than VoiceOver in Safari. The hand pass uses VoiceOver in Safari only.
- Real devices. The browser tests drive desktop browser engines. Use on a real phone, at 200 percent zoom, and leaving and returning in Safari or on a phone are hand checks.
- Windows high contrast and forced colours. No test or hand pass has used them.
- The contrast of the drawn edge of a native radio button or checkbox. The browser paints it, and no test measures it.
- Firefox. It is within the supported browsers, and no test or hand pass has run it.
- Agency acceptance. The site prepares paper and links to official pages. Whether an agency accepts anything is outside it.
- A real process with no phone. Whether a person with no phone can finish a real application is not tested.

### Known behaviour

- Content is checked by hand. Each record carries the date it was checked. More than 30 days after that date, the site shows a warning. For a maintained route it also shows the official source in place of the steps.
- There is no live monitoring of any source.
- The site reads the device's date, because it makes no request for the time. A wrong device date can make content look fresh or stale when it is not.
- Some records are withdrawn: the Lassen, Siskiyou and Yuba county records, whose official pages no longer load. A withdrawn record shows a notice and its official sources in place of its steps. Unit tests cover that view, the California food browser test reads the withdrawn Lassen notice, and the stale-and-withdrawn suite checks withdrawn routes, guides and templates on the second export.
- Safari moves through links and buttons with Tab only after "Press Tab to highlight each item on a webpage" is turned on in Safari's Advanced settings. The WebKit browser tests press Option+Tab for the same reason.
- In WebKit, three privacy-guard cases are marked as expected to fail, each with its reason in `e2e/privacy-guard.spec.ts`: G9, where WebKit refuses the storage API on a local address, G19, where WebKit sends a Referer on a scripted popup navigation, and G46, where the window closes before the request is seen.
- A person who comes back with a printed sheet types its numbered values in again, because nothing is saved. That follows from the privacy design, and the site does not work around it.
- A browser older than the supported list shows only the site's name and a notice that carries two national official links.
- Maintained content covers CalFresh in California, county by county. A county's card shows only the ways its own page states, and a card built from a copy of the county's page says so. Any other state shows an entry-only route. The site is in English only.
- The California page asks for a ZIP code, or lets a person choose a county instead. The ZIP is looked up on the page from a list that ships with the site. It is kept in the page's memory only, is on no printed sheet and goes nowhere. The list comes from the US Census Bureau's 2020 ZCTA to County Relationship File. It leaves out ZIP codes that are only P.O. boxes, and a ZIP can cross a county line.
- The California records are re-checked by hand every 30 days. The routine is in `docs/california-recheck.md`. A record not re-read within 30 days shows a warning and its official source in place of its steps. Two commands for the routine are under Check it.
