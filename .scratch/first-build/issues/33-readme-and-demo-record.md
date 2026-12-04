# 33: README and demo record

**What to build:** A README at the repository root that lets a stranger understand the site, run it, check it, deploy it and know its limits, and the demo record that proves each command in it runs as written. The README text is fixed in this ticket, section by section, in "The README, in full". The implementer checks every fact in it against the code as it stands, replaces the one-line `README.md`, and then runs every command in a clean clone. The demo record is the table `## Demo record` at the foot of this ticket. It holds one row per README command with the result of that run, so a reader can see that the README was tried and not only written. The README itself holds no commit hash, no date and no count, because a commit cannot hold its own hash and a count goes stale on the next change. The README is a public file in a public repository, so no text from `.agents/` (other than `LOCAL-RULES.md` and `rules/`) and none from `docs/agents/` goes into it.

**Blocked by:** 27, 28, 30

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-04

**Baseline:** 248e8103ee5ac2bf629a6a949a758138702d7483

**Phase:** 3

**Verify:** 1

**Decision references:** spec: Revised Plan; Solution; Name and configuration; Build, check and deploy; Risks and Limits (every row; the hosting-project row; the rows on Firefox, the device date, link rot, entered data and the host); Testing Decisions (the "Cannot be verified in this build" column; "Anything left unverified at Gate 3 is repeated in the README's limits"); Open Points (the row on the withdrawn-route browser case); Scope control (the Wed Dec 9 row); Phases (the phase 3 Exit). `docs/stack.md`. `docs/adr/0002-plain-react-on-vite-plus.md`. PRD: Build plan, Privacy and service boundaries, AC1 to AC12 (the "cannot be verified" items). `DESIGN.md`: Direction (the site never asks who the person is). `.agents/rules/product-invariants.md`: 4, 5, 6, 7, 8. `.agents/rules/authored-content.md`: 5, 6. Owner's decisions of 2026-12-01: 10, 14, 15, 17.

## Acceptance criteria

**Changed 2026-12-03:** The owner took San Mateo County, Indiana and Second Harvest out of the build and replaced them with California-wide food assistance by ZIP code or county. The decision, the table that says how older wording is read, and the new tickets 39, 40 and 41 are in `spec.md`, Revised Plan, entry 2026-12-03. Read it first. Where this note and a row below disagree, this note wins, and a row is read through that table. A row that cannot be read that way stops the ticket, which asks the owner. This ticket changes as follows.

- The README's food bullet, its limit on maintained content and its Known behaviour gain the California wording below. The README holds no name of a county, and none of `San Mateo`, `Indiana` or `Second Harvest`.
- Row D23 reads F1 to F37. Rows F35 to F37 are added after F34.
- The README text in the fenced block below is read with these three lines changed: the food bullet, the maintained-content bullet and the two new bullets, which are after it. Every `unslop` pass applies to them.
- No other line changes.

- [x] Named check: every command in the README runs as written in a clean clone after a frozen install, and each result is recorded in `## Demo record` below. The clone is a temporary copy of HEAD under the scratchpad folder, never a place of work.
- [x] The only file changed in the project is `README.md` (and this ticket file's Demo record and Comments, by the coordinator). `package.json`, `app.config.ts`, `scripts/`, `src/`, `e2e/`, `CONTEXT.md`, `AGENTS.md` and the PRD are not edited.
- [x] `README.md` holds the text under "The README, in full", with one change allowed: the shrink in "The Dec 9 shrink", applied when the owner has applied it. No other sentence is added, reworded or reordered.
- [x] `README.md` is ASCII only: `LC_ALL=C grep -nP '[^\x00-\x7F]' README.md` prints nothing. It holds no emoji, no money figure, no fee, no phone number, no street address, no deadline, no date and no commit hash.
- [x] No sentence of the README is copied from a file under `.agents/` (other than `LOCAL-RULES.md` and `rules/`) or under `docs/agents/`. Row D22 runs the comparison and records its output.
- [x] Every section helps someone understand, use or maintain the project. The README has no section that only restates its heading, no stock praise and no marketing words.
- [x] It says what the site is: free, no account, no stored data, no AI, and that it never moves money, files an application or decides eligibility. The first two paragraphs carry this.
- [x] It gives the run steps: the pinned Node version, the frozen install, the Playwright browser download, the build and `vp run serve-out`, and `vp run check` with its ten steps in order. It gives `vp run build:withdrawn`, `vp run lab` and `vp run audit:live` one paragraph each.
- [x] It gives the demonstration address `https://first-week-home.vercel.app`, and the address equals `siteUrl` in `app.config.ts` (row D21). It repeats the line "demonstration build, fictional examples, not yet reviewed for public use" exactly.
- [x] It says that deploying is one script, run only on the owner's word, and that nothing deploys on push.
- [x] It says the hosting project must not be deleted while printed sheets may exist, because sheets carry its address.
- [x] It records the departure from the PRD: React and TypeScript on Vite+ in place of Next.js, with a relative link to `docs/adr/0002-plain-react-on-vite-plus.md` that resolves to a tracked file.
- [x] Its limits section lists every item in "Not verified" of the README text below, and the items under "Known behaviour": hand-checked content, no live monitoring, a wrong device date, the withdrawn state, Safari keyboard use, WebKit's three expected failures, and typing a sheet's values back in.
- [x] Every relative link and every path in backticks that names a file or folder in the README resolves in `git ls-files` or is a folder holding a tracked file, except the seven build outputs `out/`, `out/vercel.json`, `artifacts/`, `artifacts/check-pass.json`, `artifacts/withdrawn-export/`, `artifacts/lab-run/` and `artifacts/privacy-audit/`, which git ignores and which the README names as things a command writes (row D20 lists every path checked).
- [x] The name check still passes. Outside `README.md`, `docs/`, `.scratch/` and the root Markdown files, the working name appears only in `app.config.ts`.
- [x] `vp run check` passes with the README in place, run by the coordinator after the README is committed. This is the run that ticket 35 cites.
- [x] Nothing is pushed, deployed or merged. `vp run deploy:site` is not run. The deployed check in row D14 is a read of the live address and changes nothing.

## Target files

| File | Change |
|---|---|
| `README.md` | Replaced. It now holds one line, the heading `# NC-Capstone`. It becomes the text below |
| `.scratch/first-build/issues/33-readme-and-demo-record.md` | This file. The coordinator fills in `## Demo record` and Comments |

Nothing else is created, changed or deleted.

## What the demo record is

The demo record is the table `## Demo record` at the foot of this ticket. It is kept here because the tickets are tracked and public, and because the README may not carry run results: they change on every commit. It holds, for each row, the command, where it ran, the result the README states, the result seen, and pass or fail. A row that fails is not edited to pass. A README statement that a command contradicts is a defect: the implementer stops and tells the owner, who decides whether the code or the README is wrong. The record is repeated in ticket 35 only by citing it.

Ticket 35 holds the Gate 3 evidence of what ran on the deployed commit. This ticket's record is of the commands, on the commit that holds the README.

## Which ticket owns each statement

The README is written once, from the code as it stands when this ticket is claimed. These rows say which statement stands on which ticket.

| README statement | Ticket |
|---|---|
| "Enter cash and card money" bullet | 14, 15 |
| "Start an official food assistance route" bullet | 07, 08, 39, 40 |
| "Prepare a voluntary timing request" bullet | 16, 17, 18, 19 |
| "Read and print one guide" bullet | 20, 21 |
| "Note what happened" bullet | 22 |
| "Print a week sheet" bullet | 09, 23 |
| "Come back with that paper" bullet | 26, 27, 28 |
| "Load a fictional example" bullet | 10 |
| The `vp run check:content` line and the stale-record limit | 07, 29 |
| Check step 4, the `vp run build:withdrawn` line and its paragraph | 29 |
| Check steps 6 and 8 (the accessibility coverage check) and the limits on forced colours, native control edges and typing values back in | 30 |
| The `vp run audit:live` paragraph and the sentence on the `privacy-audit` suite | 31 |
| The `vp run lab` line and its paragraph | 12 |
| The withdrawn-state limit | 29 (decision 15) |

Before writing, confirm that `build:withdrawn` is a script in `package.json`. If it is not, the withdrawn-state limit line is wrong: stop and ask the owner. Do not reword it.

## The Dec 9 shrink

The spec's Scope control shrinks this ticket, when it is not started by the end of Wed Dec 9, to "run steps, checks, address, limits". The README is short enough to write whole, so the default is no shrink. If the owner applies the shrink before this ticket is claimed, delete these sections and keep the rest: "What a person can do", "How a person's work stays private", "Where things are" and "Rules for changes". The opening paragraphs, "Demonstration", "Run it", "Check it", "Deploy", "Where this departs from the plan documents" and "Limits" stay, because the acceptance criteria above name each of them. The Demo record is the same either way, except that rows D20 and D22 still run on what remains.

## The README, in full

`README.md` is exactly the text between the markers, with the ticket's markers left out. It is ASCII only. Text in angle brackets such as `<short-hash>` is meant to be typed by the reader and stays as written.

````markdown
# Paper Trail

Paper Trail is the working name of a free website for people in their first week home after release from jail or prison. It shows the money a person can use today, the first day that money runs short and one next step, and it prints a sheet to keep and carry on from by hand.

There is no account, no stored data and no AI. The site never moves money, files an application or decides whether anyone is eligible for help.

## Demonstration

The demonstration build is at https://first-week-home.vercel.app

The page carries the line "demonstration build, fictional examples, not yet reviewed for public use", and it asks search engines not to index it. Dana and Renee, the two worked examples, are made-up people. They are labelled Fictional on screen and on paper.

To see which commit an address serves, read the `build-commit` tag in the page source, or run `vp run check:deployed --commit <short-hash>` as described under Check the live site.

## What a person can do

The site never asks who the person is. It has no signup. Each of these works without one.

- Enter cash and card money as two separate pockets, with the date they were counted. See the usable total, the first day the money runs short and the gap across a fixed plan of 14 or 21 days. Anything unknown is named, not guessed.
- Find the ways to apply for CalFresh in California, by ZIP code or by choosing the county, or reach the national official starting points from anywhere else, without entering any money.
- Prepare a voluntary timing request for a household payment, or a hardship request to a credit card's original issuer, print it and record the answer. Preparing a request is not making it.
- Read and print two short guides, one on asking a card company for a release card balance back and one on questions to ask when comparing bank accounts. Print a blank assistance worksheet.
- Note what happened after an outside action. A note never changes a balance.
- Print a week sheet, filled or blank. A filled sheet carries numbered return values.
- Come back with that paper, type its numbered values into a fresh browser and see what remains. Balances can be updated to today.
- Load a fictional example to see all of this with made-up figures.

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

The runtime dependencies are `react` and `react-dom`, and a test holds the dependency list. There is no analytics, no error reporting and no AI client.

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
4. `node scripts/build-withdrawn-export.ts`: a second static site, built with a test register that marks some records withdrawn and written to `artifacts/withdrawn-export/`, for the browser cases that need a withdrawn record. The deploy script does not upload it.
5. `node scripts/check-export.ts`: no inline script, style or event handler in the export, no marker of the test register, and a first load within the gzip size limit set in `scripts/export-checks.ts`.
6. `node scripts/a11y-coverage.ts reset`: clears the record of which accessibility states the Chromium run has checked.
7. The browser suites in `e2e/` against `out/` in Chromium. One suite also uses the second site from step 4.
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
vp run build:withdrawn
vp run check:content
vp run lab
```

`fix` repairs what `lint` reports where it can. `test:e2e` is Chromium and `test:webkit` is WebKit. `check:export` needs a build in `out/`. `check:content` checks the register of routes, templates and card examples against today's date and fails when a record is stale and not withdrawn. `build:withdrawn` writes the second site of step 4. `test:e2e` and `test:webkit` serve it on port 4174 for one suite, so run it before them when you run them on their own. `lab` times the built site on an emulated phone and a slow connection, five runs, against fixed budgets for load, interaction, layout shift, transfer size and request count. It does not build, so run `vp run build` first. It is not part of `check`, because timings differ from machine to machine, and it writes its report under `artifacts/lab-run/`.

The expected figures for the two fixtures, Dana and Renee, are copied as literals from the tables in `docs/product/PRD.md`. A test that disagrees is a defect or a question for the owner. The expected value is never edited to fit the code.

Evidence files such as PDFs are written under `artifacts/`, which git ignores. Only Chromium writes PDFs.

## Deploy

Deploying is one script, run only by the owner and only on the owner's word. Nothing deploys on push.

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

### Keep the hosting project

Printed sheets carry the site address, and paper outlives code. Do not delete the hosting project, or change its address, while sheets printed from it may still be in use. If the project is deleted, someone else could claim the address, and sheets already in circulation would point to it. The address is `siteUrl` in `app.config.ts` and the project name is in `scripts/deploy-config.ts`.

## Where things are

| Path | What it holds |
|---|---|
| `app.config.ts` | The site's name and its one public address. A test fails if the name appears in a file outside this one, `docs/`, `.scratch/` and the root Markdown files |
| `src/packages/domain/` | Money as integer cents, the forecast, the words for statuses and the return values. No screen code |
| `src/packages/content/` | The register: routes, request templates, worksheets and card examples, each with its source, version and checked date |
| `src/packages/sheets/` | The week sheet and the blank sheet as data, and their plain-text form for copying by hand |
| `src/ui/` | Screens, shared parts and print styles. `src/ui/shell/` is the only place that touches the window, the document and the history |
| `e2e/` | The browser suites and the privacy guard fixture every one of them runs under |
| `scripts/` | The export checks, the content check, the second-site build, the accessibility coverage check, the deploy, deployed-check and live audit scripts, the lab run, and their tests |
| `public/` | `vercel.json`, the header file, and `404.html`. The build copies both into `out/` |
| `docs/product/PRD.md` | The requirements, the 12 acceptance checks and the two fixtures |
| `CONTEXT.md`, `DESIGN.md` | The domain terms and decisions, and the experience brief |
| `docs/stack.md`, `docs/adr/` | The facts behind the stack, and the decision records |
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

This is a demonstration build. What it did not verify is listed here, so that no silence reads as a pass. Which hand checks were done, and on which commit, is recorded in `.scratch/first-build/issues/35-phase-3-review.md`.

### Not verified

- Browser extensions, and browser features that read the page, such as translation, reading mode and spelling services. The page is marked not to translate and fields turn spellcheck off. What a browser or an extension does beyond that is not known.
- Whether official services work without a phone or an account. The site links to them and cannot test them.
- A phone discarding the background tab while a person is on an official site. The leave-page prompt does not cover it, and some phone browsers never show it. When the session holds a plan and balances, the site offers to print or copy first, ahead of every outside link.
- Reader comprehension. No one outside the build has tried the site. A trial with intended users is proposed, not done.
- Real issuer terms. The card examples are written from public sources. A person's own agreement may differ, and whether a person's card matches an example is not known.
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

- Content is checked by hand. Each record carries the date it was checked. More than 30 days after that date, the site shows a warning. For a maintained route or a card example it also shows the official source in place of the steps or rates.
- There is no live monitoring of any source.
- The site reads the device's date, because it makes no request for the time. A wrong device date can make content look fresh or stale when it is not.
- The demonstration build holds no withdrawn route. The browser test for the withdrawn-route state runs on a second export built with a test register, written to a folder other than `out/`, which the deploy script does not upload. No browser test reaches that state on the demonstration build.
- Safari moves through links and buttons with Tab only after "Press Tab to highlight each item on a webpage" is turned on in Safari's Advanced settings. The WebKit browser tests press Option+Tab for the same reason.
- In WebKit, three privacy-guard cases are marked as expected to fail, each with its reason in `e2e/privacy-guard.spec.ts`: G9, where WebKit refuses the storage API on a local address, G19, where WebKit sends a Referer on a scripted popup navigation, and G46, where the window closes before the request is seen.
- A person who comes back with a printed sheet types its numbered values in again, because nothing is saved. That follows from the privacy design, and the site does not work around it.
- A browser older than the supported list shows only the site's name and a notice that carries two national official links.
- Maintained content covers CalFresh in California, county by county, and two card programs. A county's card shows only the ways its own page states, and a card built from a copy of the county's page says so. Any other state shows an entry-only route. The site is in English only.
- The California page asks for a ZIP code, or lets a person choose a county instead. The ZIP is looked up on the page from a list that ships with the site. It is kept in the page's memory only, is on no printed sheet and goes nowhere. The list comes from the US Census Bureau's 2020 ZCTA to County Relationship File. It leaves out ZIP codes that are only P.O. boxes, and a ZIP can cross a county line.
- The California records are re-checked by hand every 30 days. The routine is in `docs/california-recheck.md`. A record not re-read within 30 days shows a warning and its official source in place of its steps.
````

## Facts the README states, and where each is checked

The implementer checks each row before writing the file. A row that is false stops the ticket and goes to the owner. Nothing is reworded to fit.

| Row | Statement | Checked by |
|---|---|---|
| F1 | Node 26.9.0 and pnpm 12.23.0 are pinned | `package.json` `engines.node` is `26.9.0` and `packageManager` is `pnpm@12.23.0` |
| F2 | The script names `lint`, `fix`, `test:unit`, `test:e2e`, `test:webkit`, `check:export`, `check:content`, `check`, `check:deployed`, `deploy:site`, `build`, `dev`, `serve-out`, `build:withdrawn`, `audit:live`, `lab` exist | `package.json` `scripts` |
| F3 | The ten steps of `check`, in that order | The `check` script value, read left to right: `vp check ...`, `vp test run`, `vp build`, `node scripts/build-withdrawn-export.ts`, `node scripts/check-export.ts`, `node scripts/a11y-coverage.ts reset`, `playwright test --project=chromium`, `node scripts/a11y-coverage.ts verify`, `playwright test --project=webkit`, then `node scripts/stamp-check.ts` |
| F4 | The export check holds a first-load size limit in gzip bytes, set in `scripts/export-checks.ts` | `FIRST_LOAD_LIMIT_BYTES` exists there and `scripts/check-export.ts` fails above it. The README gives no number, so the number cannot go stale |
| F5 | `serve-out` prints `serve-out listening on http://127.0.0.1:4173` | `scripts/serve-out.ts`, and row D7 |
| F6 | The pass stamp is `artifacts/check-pass.json` and the deploy script reads it | `scripts/stamp-check.ts` and `scripts/deploy.ts` |
| F7 | The deploy refusals named | `scripts/deploy-preflight.ts` `refusals`: dirty tree, no stamp or a stamp for another commit or another `out/`, a missing demonstration line, a missing no-index tag, a wrong policy |
| F8 | The deploy runs the content check, uploads with the Vercel command-line tool, runs the deployed check, names the last passing commit on failure | `scripts/deploy.ts` |
| F9 | The script handles no credential and the tool is not a dependency | `scripts/deploy.ts` passes no token; `package.json` has no `vercel` entry |
| F10 | What the deployed check tests | `scripts/deployed-checks.ts`: policy on the document, each asset and a missing path; no cookie; the demonstration line; the no-index tag; the `build-commit` tag |
| F11 | Without `--commit` the expected hash is the checked-out HEAD | `scripts/check-deployed.ts`, and row D15 |
| F12 | The address is `https://first-week-home.vercel.app` and the project name sits in `scripts/deploy-config.ts` | `app.config.ts` `siteUrl`; `scripts/deploy-config.ts` `vercelProject` |
| F13 | The demonstration line and the no-index tag are on the page | `index.html` |
| F14 | The policy allows only the site's own scripts and styles and sets no network, framing or form access | `public/vercel.json` |
| F15 | The runtime dependencies are `react` and `react-dom`, and a test holds the list | `package.json` `dependencies`; `scripts/no-model-sdk.test.ts` |
| F16 | The browser fixture aborts other hosts and checks requests, address, history state, storage and console; one journey types made-up values; a second suite runs that journey over every screen | `e2e/privacy-guard.ts`, `e2e/seeds.ts`, `e2e/privacy-guard.spec.ts`, `e2e/privacy-audit.spec.ts`, `e2e/support/seeded-journey.ts` |
| F17 | Lint and a scan hold the code rules; the scan is a tripwire | `vite.config.ts`, `scripts/source-bans.ts`, `docs/stack.md` (the final pass of 2026-12-01) |
| F18 | Only Chromium writes PDFs | Every `page.pdf` call under `e2e/` (`grep -rn "page.pdf" e2e` lists each file) is guarded for Chromium, by `test.skip(browserName !== 'chromium', ...)` or by the chromium check in `writePdf`. If a call is not guarded, stop and tell the owner |
| F19 | `check:content` fails on a stale record that is not withdrawn | `src/packages/content/check-content.ts`; `scripts/check-content.ts` |
| F20 | The WebKit tests press Option+Tab, and the three expected failures are G9, G19 and G46 with the reasons given | `e2e/*.spec.ts` (`Alt+Tab` for WebKit); `e2e/privacy-guard.spec.ts` lines holding `test.fail(browserName === 'webkit'` |
| F21 | The older-browser notice carries two national official links | `index.html` `.fallback` block |
| F22 | The 30 day rule, the device date, the warning, and the "Link not working?" line | `isStale` in `src/packages/content/dates.ts` is the one place the rule is written (a record is stale when `daysFrom(checked, today)` is not below 31, or the date is not real, so day 30 is current and day 31 is stale, which is "more than 30 days"); `staleMaintainedWarning` and `staleEntryWarning` in `src/packages/content/strings.ts` (the first replaces steps for a maintained route, the second keeps the links and adds the warning); `scripts/check-content.ts` takes today's date from `new Date()`; `linkNotWorking` in `strings.ts` reads "Link not working? The official addresses are written out under Official sources on this page." and the screens that show an outside link use it (ticket 29 pins one line directly after each outside link: read the built screens, and if an outside link has no such line after it, stop and tell the owner) |
| F23 | `src/ui/shell/` is the only place that touches the window, the document and the history | `vite.config.ts` overrides; `scripts/source-bans.ts` |
| F24 | `src/packages/domain/`, `content/`, `sheets/` hold what the table says | `ls src/packages/*` and the module headers |
| F25 | Each paragraph of "What a person can do" is a screen or a button that exists | Open the built site with `vp run serve-out` and reach each one from Start. The screens are the ids in `src/ui/shell/screen-ids.ts`: `enter`, `picture`, `request`, `card-bill`, `routes`, `food`, `record`, `week-sheet`, `sheet`, `copy`, `update`, `continue`, `card-guide`, `bank`, `clear`, `about`, `examples` |
| F26 | The tracked rule file named exists | `git ls-files .agents/rules/product-invariants.md` |
| F27 | The README holds no money figure | No `$` followed by a digit in `README.md` |
| F28 | A test fails when the name appears outside the exempt files, and `README.md` is exempt | `scripts/name-check.test.ts` (`appears only in exempt files`; `isExempt('README.md')` is true) |
| F29 | The one-part list holds every script in `package.json` that a person runs by hand except `dev`, `build`, `serve-out`, `check:deployed`, `audit:live` and `deploy:site`, which have their own lines | Read `package.json` `scripts` against the README. A script with no README line stops the ticket |
| F30 | The second site is built by `build:withdrawn` into `artifacts/withdrawn-export/`, is step 4 of `check`, and the deploy script uploads `out/` alone | `package.json` `scripts`; `scripts/build-withdrawn-export.ts`; `scripts/deploy.ts`; row D7a |
| F31 | Steps 6 and 8 clear and then verify the record of checked accessibility states, and the verify step looks at Chromium | `scripts/a11y-coverage.ts` and `scripts/a11y-coverage-checks.ts` |
| F32 | `audit:live` runs `privacy-audit` in both browsers against `siteUrl` only, refuses a placeholder, reads no credential, is not part of `check`, needs a local `out/`, and writes `artifacts/privacy-audit/` | `scripts/audit-live.ts`, `scripts/audit-live-checks.ts`, `playwright.config.ts` (`PRIVACY_AUDIT_URL`), `e2e/privacy-audit.spec.ts` |
| F33 | `lab` does not build, is not part of `check`, runs five times with fixed budgets and writes `artifacts/lab-run/` | `scripts/lab-run.ts`, `scripts/lab-run-report.ts` |
| F34 | No browser test or hand pass used forced colours, no test measures the edge of a native radio button or checkbox, and a person returning from paper types the values again | The Done note of `.scratch/first-build/issues/30-accessibility-pass.md`, section "What no browser run here can show" |
| F35 | The California lines | `README.md` holds the bullets on the ZIP code and on the 30 day re-check, and holds none of the names `San Mateo`, `Indiana` and `Second Harvest` | `grep -n -i -E "San Mateo\|Indiana\|Second Harvest" README.md` has no hit, and the two bullets are found by reading |
| F36 | The runbook the README names exists | `docs/california-recheck.md` exists, is tracked, and the README's path to it is that path | `git ls-files docs/california-recheck.md` prints the path (ticket 41 writes it) |
| F37 | The README's sentences on what a county card shows are true of the records | In `src/packages/content/records/counties/`, every county file holds at least two ways (the fewest are `san-bernardino.ts` and `tulare.ts`, with two each), and only `lassen.ts` carries a `readNote` until ticket 32's Part C clears it (ticket 39 rows CA8 and CA10). The bullet holds no sentence about a county with no checked ways, because none exists (it was Riverside until the owner's browser read of 2026-12-03). The sentence that a card built from a copy of the county's page says so describes what a card does, and stays true once Lassen's note is cleared |

## Demo record

The coordinator fills in the last two columns. A row that fails stays failed, with the output, and the ticket is not done until the owner has decided. Every command runs from the root of the clean clone made in D0, in this order, and none runs `vp run deploy:site`.

| Row | Command or check | README states | Seen | Pass |
|---|---|---|---|---|
| D0 | `git clone --no-hardlinks /Users/infamouz88gmail.com/Desktop/NC-Capstone <scratchpad>/clean`, then `git -C <scratchpad>/clean rev-parse --short HEAD` and `git -C <scratchpad>/clean status --short`. Then copy the new `README.md` over the clone's `README.md`, run `git -C <scratchpad>/clean status --short`, and commit it in the clone only: `git -C <scratchpad>/clean -c user.name=demo -c user.email=demo@invalid commit -am "README under test"`. Then `git -C <scratchpad>/clean rev-parse --short HEAD` again and `git -C <scratchpad>/clean status --short` | The first hash equals the hash of HEAD in the checkout. The first status is empty. After the copy the status is ` M README.md`. After the commit the status is empty and the hash is a new one, which is the clone's short hash in every later row. The commit exists in the clone only: nothing is pushed and the checkout is not changed | | |
| D1 | `vp install --frozen-lockfile`, then `git status --short` | Exit 0, and the status is empty afterwards, so the lockfile did not change. The command fails instead of changing it | | |
| D2 | `vp exec playwright install chromium webkit` | Exit 0 | | |
| D3 | `vp run check` | Exit 0. The last line is `pass stamp written for <the clone's short hash>` with no `(dirty)`. The output shows the steps in the order of the README list | | |
| D4 | `vp run build`, then `grep -o 'name="build-commit" content="[^"]*"' out/index.html` | Exit 0. The tag holds the clone's short hash from D0, with no suffix | | |
| D5 | `vp run check:export` | Exit 0 on the build of D4 | | |
| D6 | `vp run lint` | Exit 0 | | |
| D7 | In the background, `vp run serve-out`. Then `curl -sI http://127.0.0.1:4173/`. Then stop the server | The output has the line `serve-out listening on http://127.0.0.1:4173`. The response status line is `HTTP/1.1 200 OK` and the headers hold a `Content-Security-Policy` line (match the name without regard to case). After the stop, `lsof -nP -iTCP:4173 -sTCP:LISTEN` prints nothing | | |
| D7a | `vp run build:withdrawn`, then `grep -c 'name="test-register"' artifacts/withdrawn-export/index.html out/index.html` | Exit 0. The first file prints a count of 1 or more and `out/index.html` prints 0 | | |
| D8 | `vp run test:unit` | Exit 0 | | |
| D9 | `vp run test:e2e` | Exit 0 on the build of D4 | | |
| D10 | `vp run test:webkit` | Exit 0. The three privacy-guard cases G9, G19 and G46 carry `test.fail(browserName === 'webkit' ...)` in `e2e/privacy-guard.spec.ts`, so Playwright counts them as passed when they fail. A run in which one of them passes instead is reported by Playwright as a failure: record that as seen | | |
| D11 | `vp run fix`, then `git status --short` | Exit 0 and the status is empty, so the committed tree is already formatted | | |
| D12 | `vp run check:content` | Exit 0 and prints `check-content: the register is current on <today>`. If it exits 1 because a record is stale and not withdrawn, record the output as seen: the README states that it fails then. This is not a README defect | | |
| D13 | In the background, `vp run dev`. Read the `Local:` address it prints, then run `curl -s -o /dev/null -w '%{http_code}\n' <that address>`. Then stop it and run `lsof -nP -iTCP:<its port> -sTCP:LISTEN` | It starts and prints a local address, and curl prints `200`. After the stop, lsof prints nothing | | |
| D13a | `vp run lab`, after the build of D4 | The output has one line each for LCP, INP, CLS, size and requests, each with its value, its budget and a verdict, and `artifacts/lab-run/lab-run-<the clone's short hash>.json` exists. The README says it exits 1 when a budget is overrun: if it does, record the lines as seen. This is not a README defect | | |
| D13b | `vp run audit:live` | Not run. It loads the live address in two browsers, and ticket 35 runs it at Gate 3. The README statements about it are checked against `scripts/audit-live.ts` and the unit test `audit-live-checks.test.ts`, which passed inside D3 | not run | n/a |
| D14 | `vp run check:deployed --commit <h>` where `<h>` is the `build-commit` the live document shows (`curl -s https://first-week-home.vercel.app/ \| grep -o 'name="build-commit" content="[^"]*"'`) | Exit 0 and four or more `PASS` lines: the document, each first-load asset and the missing path | | |
| D15 | `vp run check:deployed` with no flag, in the clone of D0, whose commit is new and so cannot be the live `build-commit` | Exit 1 with the line `FAIL document /: no build-commit meta tag equal to <the clone's short hash>` and `PASS` lines on each asset and on `missing path`. No other `FAIL` line | | |
| D16 | `vp run deploy:site` | Not run. The README statements about it are checked against `scripts/deploy-preflight.ts`, whose unit test `deploy-preflight.test.ts` passed inside D3 | not run | n/a |
| D17 | `LC_ALL=C grep -nP '[^\x00-\x7F]' README.md` | No output | | |
| D18 | `grep -nE '\$[0-9]' README.md` | No output (F27) | | |
| D19 | `grep -n -i -E 'fee|phone number|deadline|[0-9]{3}-[0-9]{3}-[0-9]{4}' README.md` | No output. The README states no fee, phone number or deadline | | |
| D20 | `git ls-files <path>` for each of these, in the clone: `docs/adr/0002-plain-react-on-vite-plus.md`, `package.json`, `pnpm-lock.yaml`, `app.config.ts`, `public/vercel.json`, `public/404.html`, `scripts/check-export.ts`, `scripts/build-withdrawn-export.ts`, `scripts/a11y-coverage.ts`, `scripts/stamp-check.ts`, `scripts/deploy-config.ts`, `e2e/privacy-guard.spec.ts`, `docs/product/PRD.md`, `CONTEXT.md`, `DESIGN.md`, `docs/stack.md`, `.agents/rules/product-invariants.md`, `.scratch/first-build/issues/35-phase-3-review.md`. For these folders, `git ls-files <folder>` prints at least one path: `src/packages/domain`, `src/packages/content`, `src/packages/sheets`, `src/ui`, `src/ui/shell`, `e2e`, `scripts`, `public`, `docs/adr`, `.scratch/first-build`. Then read the README for any other path in backticks that names a file or folder and check it the same way. Skip the seven build outputs in the criterion above | Every path prints. List the paths checked, and any path the README holds that this row does not list | | |
| D21 | `grep -n "siteUrl\|name:" app.config.ts` and the README's address and first heading | The address in the README equals the `siteUrl` value, and the heading text after `# ` equals the `name` value | | |
| D22 | Run `python3 -I` over `README.md` lines of eight or more words. For each, `grep -rFl -- "<line>" .agents docs/agents`, and ignore a hit only in `.agents/LOCAL-RULES.md` or `.agents/rules/` | No hit outside those two. The README text was written in this ticket and not taken from either folder. `MyNewAgent/` is never read | | |
| D23 | Every row F1 to F37 | Each true, with the file and line seen | | |
| D24 | The coordinator's `vp run check` on the commit that holds `README.md` | Exit 0. The name check inside it passes with the README present | | |
| D25 | `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {findBannedPhrases} from './src/packages/content/banned-phrases.ts'; console.log(JSON.stringify(findBannedPhrases(readFileSync('README.md','utf8'))))"` in the clone | Prints `[]`. The README holds no phrase the content tests ban | | |

## Readings

Choices the spec, PRD, DESIGN and the owner's decisions do not settle. The ticket is built on the default. The owner can confirm or change any of them.

| Id | Choice | Default taken |
|---|---|---|
| R1 | What the demo record is | The table `## Demo record` in this ticket. It is not a separate file and not a README section, because run results change on every commit and the README may not carry them |
| R2 | Facts the README leaves out | No commit hash, date, test count, page count or money figure. A commit cannot hold its own hash, and the others go stale |
| R3 | The clone address | Not given. The README says "from the root of a clone", so no personal account name enters a tracked file twice |
| R4 | How to get `vp` | A link to the Vite+ guide, with no pipe-to-shell command in the README |
| R5 | Command spelling | `vp install`, `vp exec playwright` and `vp run <script>` everywhere. The spec's `pnpm check` means the same script, and ticket 01 proved `vp run check` gives the same result |
| R6 | A licence section | None. The repository holds no licence file and the README does not invent one |
| R7 | How the code was written | The README does not say. The owner may add one line |
| R8 | The Dec 9 shrink | Not applied. The full README is written unless the owner applies it before the ticket is claimed. The sections cut are listed above |
| R9 | Hand checks | The README states no hand pass as done. It points to ticket 35's file for which were done. Ticket 35 may add bullets under "Not verified" for what Gate 3 leaves unverified, deletes no bullet and changes nothing else in the README. A limit bullet is removed only by a later ticket whose evidence closes it, and only with the owner's word |
| R10 | File character set | ASCII only, so that "no emoji" is checkable by one command |
| R11 | Safari's setting name | "Press Tab to highlight each item on a webpage" in Safari's Advanced settings. The implementer checks the wording on the machine in hand. If Safari words it another way, stop and tell the owner. Do not reword |
| R12 | The hosting-project line | It also says not to change the address. The spec says paper outlives a rename, which has the same effect as deleting the project |
| R13 | Which commit the clean clone holds | HEAD at the time, with the new `README.md` copied in and committed in the clone only (R17). No command depends on the README. The coordinator reruns `vp run check` after committing it in the project (D24) |
| R14 | The withdrawn-route line | Written from the owner's decision of 2026-12-01 that a second export is built with a test register in a folder other than `out/`, as ticket 29 builds it. The withdrawn state of the timing-request record is checked in unit tests only, and ticket 35 lists it |
| R15 | Where the README points inside the repository | It links `.agents/rules/product-invariants.md`, which is tracked, and `.scratch/first-build/` and ticket 35's file, which are tracked. It links nothing under `docs/agents/` and no other part of `.agents/` |
| R16 | The check that "the README helps maintain the project" | The sections "Run it", "Check it", "Deploy", "Where things are" and "Rules for changes" are the maintenance part. No section is added for contribution rules, because the work is done by one owner with agents in one checkout |
| R17 | Whether the clean clone holds a local commit of the README | Yes. The README is committed in the clone only, with a throwaway identity, so that the clone's tree is clean. The pass stamp then shows no `(dirty)`, and D1 and D11 can test for an empty status. Without it the stamp always reads dirty, because the README is a modified file. Nothing leaves the clone. The commit hash differs from HEAD, which is why D4 and D15 use the clone's own hash |
| R19 | The real-device limit | One bullet under "Not verified" says that real phones, 200 percent zoom and leave-and-return in Safari or on a phone are hand checks. It says nothing about which were done. Ticket 35 deletes no bullet. A later ticket whose evidence closes the limit may remove it only with the owner's word |
| R20 | The "Link not working?" statement | It says the line points to the official addresses written out on the same page, which is what the fixed text says. It says one line follows each outside link, because ticket 29 decided one line per link |
| R22 | Blocked by | 12, 27, 28, 29, 30 and 31. Ticket 12 adds the script `lab`, which the README names. Ticket 29 adds the script `build:withdrawn`, adds a step to `check` and moves the 30-day rule, all of which the README states. Ticket 30 adds two steps to `check` and hands over the limits on forced colours, native control edges and typing values back in. Ticket 31 adds the script `audit:live` and the `privacy-audit` suite |
| R23 | Scripts that are not in the spec | `build:withdrawn`, `lab` and `audit:live` each get a line, so that every script a person runs by hand is in the README. `lab` and `audit:live` are not part of `check`, and the README says so |
| R24 | The two extra limits and the one extra behaviour | Forced colours and the edge of a native radio button or checkbox go under "Not verified". Typing a sheet's values back in goes under "Known behaviour", because it is a result of the privacy design and not a gap in checking. Ticket 30 asked for all three |
| R25 | `audit:live` against the live address | The README describes it and the demo record does not run it. Ticket 35 runs it at Gate 3 |

## Not in this ticket

- Editing `AGENTS.md`. Its line "TODO, verify after ticket 01" about `vp run check` stays for the owner.
- Editing `CONTEXT.md`, which still spells the check script in its older form. The README follows `package.json`.
- Adding or changing any script, test, dependency or config file.
- Any claim that a hand check was done. Ticket 35 holds those.
- Running the deploy.

## Comments
- 2026-12-04: ticket 31 is built and reviewed but waits for the owner's tier 3 sign-off at Gate 3, so it is removed from this ticket's blockers (coordinator, under the owner's standing instruction). Ticket 35 still waits for it.
- Done 2026-12-04. The demo record was run in a clean clone of 248e810 with the README committed there (304f595). `vp run check` exit 0 (9 of 9 steps; 1518 unit tests in 78 files, 5 todo; export checks pass, first load 180,633 B gzip of 200,000; Chromium 516 passed, 2 skipped; a11y coverage verified; WebKit 514 passed, 4 skipped). The stamp was written for 304f595 with no `(dirty)`.
  - Demo record: D0-D13 and D17-D22 pass, and D25 prints `[]`. D7a (`build:withdrawn`) and D13a (`lab`) are stale: neither script exists, ticket 29's withdrawn export and ticket 12's lab run are deferred, and the README no longer names them. D13b, D14, D15 and D16 were not run here, because they read or deploy the live site.
  - Rows: F1-F37 checked. F3, F30 and F33 named scripts that do not exist, so the README was corrected. F23's sentence about the shell was false and is corrected. Safari's setting wording (R11) was confirmed on this machine.
  - Changes to the ticket's fixed text, made because the text was no longer true:
    - The money picture is described as a calendar, and the covered-days answer is named.
    - The hardship request, the guides and the worksheet are removed, because tickets 18 to 21 are deferred.
    - The check has nine steps; the withdrawn export and the lab run are removed.
    - A "Re-check the California records" subsection is added (`--due` and `recheck:california`, run by hand only), and `artifacts/recheck/` is named.
    - The `content/`, `sheets/`, `scripts/` and `ui/` rows are corrected, and `docs/california-recheck.md` is added.
    - Limits: the README claims no hand check as done, the card examples are removed, and the calendar's untested comprehension is noted.
    - A new "Features left out of this build" bullet names the deferred features. This is the coordinator's addition under the owner's standing instruction; the owner reads it at Gate 3.
  - Unverified: the live address's behaviour, which is stated from the code only; every hand check, as the README says.
  - The records `somewhere-else` and `timing-request` are checked 2026-11-25 and go stale on 2026-12-26 unless ticket 32 re-reads them.
