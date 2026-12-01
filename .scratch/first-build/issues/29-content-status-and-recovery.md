# 29: Content status and recovery

**What to build:** Every route, template, worksheet and card example shows its status honestly, and a broken link never costs the person their work. More than 30 days after its checked date, a maintained route or card example shows a warning and the official source in place of its steps or terms, and a template, worksheet, guide question list or entry-only route keeps its text and adds the warning. A withdrawn record is not offered for new use. A record that is a historical lead, unknown or in conflict shows its questions and its official source and no terms. The screens for these states were built by tickets 07, 08, 17, 19, 20, 21 and 22. The 30-day rule is written in one place, in ticket 17's `isStale`; this ticket proves it, makes `check-content` call it, builds the second export that lets a browser see the withdrawn state, and proves every state at both test seams. It adds no screen, no fixed string and no field.

**Blocked by:** 08, 17, 19, 20, 21, 22, 27

**Status:** ready-for-agent

**Phase:** 3

**Verify:** 2

**Decision references:** spec: Content register (freshness, the withdrawn mark, "Link not working?", the review statuses, official URLs); Module layout (`content`, the register as the last parameter); Open Points rows on the withdrawn state and on a stale record that blocks a deploy; Testing Decisions (seams A and B, the `content-status` and `stale-and-withdrawn` suites, acceptance row 10); Privacy by construction (the policy is tested on a built folder served as static files); Scope control (the Dec 7 row). PRD: FR08 (broken links preserve work and show the official source index), FR10, AC10, section 10 of the build plan. `DESIGN.md`: States (Stale content, Withdrawn route, Outside link). `.agents/rules/authored-content.md`: rules 1, 2 and 4. `.agents/rules/product-invariants.md`: 5 and 7. Owner decisions of 2026-12-01: 15 (the withdrawn-route browser case uses a second export built with a test register into a folder other than `out/`), and the timing request wording is a register record whose source is authored text. Review finding F78. Tickets: 07 (register, `route`, `SourceIndex`, `check-content`), 08 (route screens and cards), 17 (the record `timing-request`, `timingTemplate`, the screen `request`, `isStale` and `links.ts`, `e2e/support/typed-request.ts`), 19 (`hardshipTemplate`, screen `card-bill`, `e2e/support/register-addresses.ts`), 20 (`cardGuide`, screens `card-guide` and `bank`), 21 (`assistanceWorksheet`, `WorksheetOffer`), 22 (`recordRow`, `actionSummariesSection`, `routeOptions`), 27 (re-entry of action summaries).

- [ ] `isStale(checked, today)` in `src/packages/content/dates.ts` is ticket 17's function and is the only place the 30-day rule is written. It is true when the days from `checked` to `today` are 31 or more, and it is also true when either date is not a real calendar date. This ticket does not change it; rows S1 to S3 prove it. `routes.ts` (route views and the worksheet), `timing-template.ts`, `hardship.ts` and `card-guide.ts` already call it, and `check-content.ts` calls it after this ticket. No private copy of the number 31 is left. Rows S1 to S3. The scan row S3 sits in `scripts/test-register.test.ts`, because the static bans allow a file under `src/packages/content/` to import nothing outside that package, and a scan needs `node:fs`.
- [ ] Day 30 after the checked date is current and day 31 is stale, for every record kind, at the end of a month, across a year end and in a leap year. Rows E1, E2, S1.
- [ ] A stale maintained route (San Mateo, Indiana) and a stale card example show the warning and the official source in place of their steps or terms. Rows E2, D2, D3, D5.
- [ ] A stale entry-only route, template (the timing request wording and the card bill wording), worksheet and guide question list keep their text and add the warning. A stale request sheet, for both kinds of request, keeps its text and prints the warning in its first section. Rows E2, D4, D6, D7, D8, D10, D11, D12. The unit proofs of the two request sheets are rows C9 of ticket 17 and Q16 of ticket 19.
- [ ] `src/packages/content/shipped-register.ts` holds the list of the nine shipped records, in this order: `san-mateo`, `indiana`, `somewhere-else`, `timing-request`, `hardship-request`, `card-guide`, `jpy8`, `release-pay`, `assistance-worksheet`. `register` is that same list. `src/packages/content/test-registers/withdrawn.ts` holds the test register. Rows W1, T3. `test-registers/withdrawn.ts` also exports `register`, the same list as `withdrawnRegister`, because the second build swaps this file in for `register.ts`.
- [ ] `vp run build:withdrawn` builds a second export into `artifacts/withdrawn-export/` with the test register. `vp run check` builds it after `vp build` and serves it on port 4174. It carries a `test-register` marker in its document. `check-export` fails when `out/` carries that marker. Nothing in the shipped source graph names the test register. Rows T1 to T4, V1.
- [ ] A withdrawn route is not offered on the route chooser, a withdrawn worksheet is not offered anywhere, and a withdrawn guide and a withdrawn card bill template show their notice and the source index and nothing else. A withdrawn timing request wording shows its notice and its source note and no form, and is proved at seam A only (row W4b). Rows E3, W2 to W5, W4b, V2 to V6.
- [ ] An action record that names a withdrawn route, typed in this session or rebuilt from paper, is kept and shown with the withdrawal notice and the source index. A withdrawn route is not offered for a new record. This is proved at seam A (rows O1 to O3) and in the browser for the offer (row V7). The browser case for the record itself is unverified here, as Readings R1 says, and is listed in the Done note and in ticket 35.
- [ ] A card example that is a historical lead, unknown or in conflict shows its notice, its questions and its official source and no terms, and no rate reaches a calculation. A route cannot hold those statuses, because the register check rejects it. Rows H1 to H5.
- [ ] No place, state or brand input selects a card example. The guide takes a date and a register and nothing else. Rows E5, N1, N2.
- [ ] Every outside link keeps one "Link not working?" line directly after it (one line per link, not per card or per screen), and the address of every link is also written in the source index on the same screen. Every outside link on the screens the suite visits is an address that the register holds, read through `registerAddresses()` of ticket 19. The line is text, not a control, so there is nothing to follow and nothing in it that can lose work. After a person presses an outside link and comes back, the session, the screen and the history are as they were. Rows L1, E6 (Readings R11 says how the words "follows 'Link not working?'" are read).
- [ ] `node scripts/check-content.ts` still fails on a stale record that is not withdrawn and passes when that record is withdrawn. Rows W7, C1, C2.
- [ ] The browser suite `stale-and-withdrawn` runs on the sealed export `out/` for the stale and link rows and on the withdrawn export for rows V1 to V8. It fixes the clock with `page.clock.setFixedTime`, runs under the privacy guard and the accessibility fixture, and passes in `vp run check`.
- [ ] No fee, phone number, address, deadline or office is added. No fixed string is added: the warnings and notices are the ones in the Words section, owned by the tickets named there.
- [ ] `e2e/privacy-guard.ts` gains one option, `siteFolder`, default `'out'`, that names the folder whose files the guard treats as the site's own paths. Every existing suite keeps the default and passes unchanged. Readings R13.
- [ ] No screen is added or changed. No sheet grows, so no page cap changes. No field is added, so the seeded journey in `privacy-guard` gets no new seed.
- [ ] Named checks: the unit suite `content-status` (files `src/packages/content/content-status.test.ts` and `src/ui/screens/record/withdrawn-record.test.ts`), the tooling rows in `scripts/` (S3, T1 to T4), and the browser suite `stale-and-withdrawn` (`e2e/stale-and-withdrawn.spec.ts`) pass in `vp run check`.
- [ ] Every row of the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids each test file covers, and lists what is unverified.
- [ ] Expected values are literals from the PRD tables, from the strings in this ticket, or plain sums of a row's own inputs. None is computed by the code under test and none is edited to make a test pass. A failing expectation stops the ticket, which asks the owner.
- [ ] No type, field or name from an earlier ticket is renamed, removed or given a new meaning. The only changes to earlier code are the ones under Target files. If a row cannot pass without a rename, a removal or a change of meaning, the ticket stops and asks the owner.
- [ ] The working name of the site appears in no file this ticket adds or changes.
- [ ] One independent review of the diff is recorded in the ticket before it is marked done.

## What each earlier ticket already built, by screen id

Nothing below is rebuilt. This ticket tests it.

| Screen id | Built by | Stale | Withdrawn |
|---|---|---|---|
| `routes` | 08, 21 | Lists a stale route as before | Leaves the route out. The worksheet offer goes with the worksheet when it is withdrawn |
| `food` | 08, 21 | `staleFallback` for San Mateo and Indiana, a warning above the links for Somewhere else | The `withdrawn` view exists but no control opens it, because the chooser omits the route. Seam A only |
| `sheet` (route card, worksheet, the two request sheets) | 08, 17, 19, 21 | The card prints the warning. The worksheet prints it as its first block. The timing request sheet prints it as the first block of its first section, and the card bill request sheet prints it after the checked line in its first section | The card prints the notice. A withdrawn worksheet cannot be opened. A withdrawn request wording builds no request sheet |
| `card-guide` | 20 | Warning, stale examples show their fallback | Notice and source index |
| `bank` | 20 | Warning, topics kept | Notice and source index. No control opens it, because the guide screen has no button to it when withdrawn. Seam A only |
| `card-bill` | 19 | Warning above the form | Notice and source index |
| `request` | 17 | Warning directly under the heading, the suggested words and the form kept | Notice, the checked line and no form. Seam A only |
| `record` | 22 | The summary on paper shows the route's warning | A saved record shows the notice and the source index. A new record is not offered the route |

## Target files

| File | Change |
|---|---|
| `src/packages/content/dates.ts` | No change. `isStale` is ticket 17's function; rows S1 to S3 prove it. It is the only file with the number 31 |
| `src/packages/content/routes.ts` | No change. Ticket 17 already moved it onto `isStale` (it holds no `STALE_AFTER_DAYS` and no private stale test), and ticket 21's `assistanceWorksheet` in the same file calls it. Row S3 fails if a private copy is back |
| `src/packages/content/timing-template.ts`, `hardship.ts` | No change. They call `isStale(record.checked, today)` (tickets 17 and 19). Row S3 fails if either holds a second copy of the number |
| `src/packages/content/card-guide.ts` | No change. It calls `isStale` from `./dates.ts` (ticket 20). Row S3 fails if it holds a second copy of the number |
| `src/packages/content/check-content.ts` | The test `daysOld >= 31 && !record.withdrawn` becomes `isStale(record.checked, today) && !record.withdrawn`, with `isStale` imported from `./dates.ts`. The `daysOld` field and the order of problems stay |
| `src/packages/content/shipped-register.ts` | New. `shippedRegister`, the array literal that `register.ts` holds after ticket 21, moved unchanged with its record imports: `[sanMateo, indiana, somewhereElse, timingTemplateRecord, hardshipTemplateRecord, cardGuideRecord, jpy8Record, releasePayRecord, assistanceWorksheetRecord]` |
| `src/packages/content/register.ts` | Becomes `import { shippedRegister } from './shipped-register.ts'` and `export const register: Register = shippedRegister`, with the doc comment in Contracts. The exported name and its value are unchanged |
| `src/packages/content/test-registers/withdrawn.ts` | New. `WITHDRAWN_IDS`, `withdrawnRegister`, `register` |
| `src/packages/content/content-status.test.ts` | New. Rows S1, S2, E1 to E5, M1, M2, W1 to W7 (with W4b), H1 to H5, N1, C1, C2. It imports `vite-plus/test` and files inside `src/packages/content/` only, with `.ts` extensions |
| `src/ui/screens/record/withdrawn-record.test.ts` | New. Rows O1 to O3. It imports `vite-plus/test`, `'../../../packages/content/index'`, `'../../../packages/content/test-registers/withdrawn'`, `'../../../packages/domain'`, `'../../../packages/sheets'` and `'./record-form'`, with no extension, as the other screen tests do |
| `vite.config.ts` | Adds the `TEST_REGISTER` switch and the plugin `testRegister`. See Contracts |
| `scripts/build-withdrawn-export.ts` | New |
| `scripts/serve-out.ts` | Reads `SERVE_DIR`, and reads its header file from that folder |
| `scripts/export-checks.ts` | Adds `testRegisterProblems` |
| `scripts/check-export.ts` | Calls it for every HTML file under `out/` |
| `scripts/export-checks.test.ts`, `scripts/serve-out.test.ts` | Rows T1 and T2 added. No existing row changes. T2 starts its own second server on port 4392 |
| `scripts/test-register.test.ts` | New. Rows S3, T3 and T4 |
| `package.json` | Adds the script `build:withdrawn`. The script `check` gains the step `node scripts/build-withdrawn-export.ts` directly after the step `vp build` and before the step `node scripts/check-export.ts`. No other step of `check` changes, and no other script changes |
| `playwright.config.ts` | `webServer` becomes a list of two |
| `e2e/privacy-guard.ts` | Adds the option `siteFolder` (Contracts) |
| `e2e/stale-and-withdrawn.spec.ts` | New. Rows D1 to D12, E6, N2, L1 and V1 to V8. These are the browser halves of E1 to E3 and E5. It imports the helpers of `e2e/support/typed-request.ts` (ticket 17) and `registerAddresses` from `e2e/support/register-addresses.ts` (ticket 19) |
| `docs/stack.md` | A new third-level heading `### The withdrawn-state export (ticket 29)` directly before `## Sources`, holding one bullet worded in Contracts |

No other earlier test changes its expectations. `route-content.test.ts` rows C6, C8, C9, C10, R9, R10 and C13 (R10 and C13 with the nine ids that tickets 17, 19, 20 and 21 gave them) and `scripts/check-content.test.ts` row K1 stay as the earlier tickets left them and must still pass.

## Contracts

### One rule for freshness

```ts
// src/packages/content/dates.ts, written by ticket 17 and not changed here
/** True from the 31st day after the checked date. A date that is not a real calendar date is stale, so a record whose date cannot be read never claims to be current. */
export function isStale(checked: ContentDate, today: ContentDate): boolean {
  return !(daysFrom(checked, today) < 31)
}
```

Ticket 17 wrote `isStale` in exactly this form; this ticket checks it and changes nothing there. `daysFrom` returns `NaN` for a date that is not real, and `NaN < 31` is false, so the result is true. A `today` before `checked` gives a negative number and is current. No other file under `src/packages/content/`, apart from tests, holds the number 31 as a value, `STALE_AFTER_DAYS` or any other copy of the rule. The one file this ticket changes for the rule is `check-content.ts`, whose test `daysOld >= 31` becomes `isStale(record.checked, today)`. It still filters out records with a bad checked date before it tests them, because `validateRegister` already reports `badCheckedDate` for them.

### The register and the test register

```ts
// src/packages/content/shipped-register.ts
// the import lines that register.ts holds for the nine records, moved here unchanged
export const shippedRegister: Register = [
  sanMateo,
  indiana,
  somewhereElse,
  timingTemplateRecord,
  hardshipTemplateRecord,
  cardGuideRecord,
  jpy8Record,
  releasePayRecord,
  assistanceWorksheetRecord,
]

// src/packages/content/register.ts
import { shippedRegister } from './shipped-register.ts'
import type { Register } from './types.ts'

/** What the app reads. A test build replaces this module alone, so every other file imports it unchanged. */
export const register: Register = shippedRegister
```

```ts
// src/packages/content/test-registers/withdrawn.ts
import { shippedRegister } from '../shipped-register.ts'
import type { Register } from '../types.ts'

/** The records this register marks withdrawn. Every other record is the shipped one, field for field. */
export const WITHDRAWN_IDS = ['san-mateo', 'assistance-worksheet', 'card-guide', 'hardship-request'] as const

export const withdrawnRegister: Register = shippedRegister.map((record) =>
  (WITHDRAWN_IDS as readonly string[]).includes(record.id) ? { ...record, withdrawn: true } : record,
)

/** The name every other module imports from `register.ts`. The second build swaps this file in for that one, so it must export the same name. */
export const register: Register = withdrawnRegister
```

The four are one route (San Mateo), the worksheet, the guide and the card bill template (`hardship-request`). Indiana, Somewhere else, the timing request wording (`timing-request`), JPY8 and Release Pay stay as shipped, so the withdrawn export also shows what a current record looks like beside a withdrawn one. The timing request wording is not withdrawn in this export: its withdrawn state is proved at seam A only (row W4b) and is listed as unverified in a browser. `index.ts` exports neither new file. `test-registers/withdrawn.ts` is imported only by tests and by `vite.config.ts`. Without the `register` export in `withdrawn.ts`, `routes.ts`, `validate-register.ts` and `check-content.ts` would fail to build in the second export.

### The second export

```ts
// vite.config.ts, added
import { dirname, resolve } from 'node:path'

/** True only in the build that scripts/build-withdrawn-export.ts starts. It changes three things together: the register, the output folder and a marker in the document. */
const TEST_REGISTER = process.env['TEST_REGISTER'] === 'withdrawn'
const SHIPPED_REGISTER = resolve('src/packages/content/register.ts')
const WITHDRAWN_REGISTER = resolve('src/packages/content/test-registers/withdrawn.ts')

function testRegister(): Plugin {
  return {
    name: 'test-register',
    enforce: 'pre',
    resolveId(source, importer) {
      if (importer === undefined || !source.startsWith('.')) return null
      return resolve(dirname(importer), source) === SHIPPED_REGISTER ? WITHDRAWN_REGISTER : null
    },
    transformIndexHtml() {
      return [{ tag: 'meta', attrs: { name: 'test-register', content: 'withdrawn' }, injectTo: 'head' }]
    },
  }
}
// plugins: [react(), documentValues(), ...(TEST_REGISTER ? [testRegister()] : [])]
// build.outDir: TEST_REGISTER ? 'artifacts/withdrawn-export' : 'out'
```

```ts
// scripts/build-withdrawn-export.ts
import { spawnSync } from 'node:child_process'

const run = spawnSync('node_modules/.bin/vp', ['build'], {
  stdio: 'inherit',
  env: { ...process.env, TEST_REGISTER: 'withdrawn' },
})
process.exit(run.status ?? 1)
```

- `package.json`: `"build:withdrawn": "node scripts/build-withdrawn-export.ts"`. The script `check` has these three steps in this order, with every other step as it is: `vp build && node scripts/build-withdrawn-export.ts && node scripts/check-export.ts`. The first build writes `out/` and the second writes `artifacts/withdrawn-export/`, so `out/`, its hash and the pass stamp are untouched by the second. The script `test:e2e` is not changed: it needs `vp run build:withdrawn` to have run first, and `serve-out` says so when the folder is missing.
- `scripts/serve-out.ts`: `const DIR = process.env['SERVE_DIR'] ?? 'out'` and `const OUT = resolve(DIR)`. The two error messages name `DIR`. The first message is `serve-out: ${DIR}/index.html does not exist.` followed by a space and `Run the build first.` when `DIR` is `out`, and `Run vp run build:withdrawn first.` for any other `DIR`. The second message names `${DIR}/vercel.json` where it names `out/vercel.json` now, and keeps the rest of its text. The 404 page, the header file and every check read from `OUT`. Nothing else in the file changes.
- `playwright.config.ts`: `webServer` is a list. The first entry is the one that exists. The second is `{ command: 'node scripts/serve-out.ts', url: 'http://127.0.0.1:4174', reuseExistingServer: false, env: { PORT: '4174', SERVE_DIR: 'artifacts/withdrawn-export' } }`.
- `scripts/export-checks.ts`: `export function testRegisterProblems(file: string, html: string): string[]` returns `[`${file}: carries the test-register marker`]` when a `meta` tag has the name `test-register`, and `[]` otherwise. It reads tags with the file's own `readTags`. `scripts/check-export.ts` pushes its result for every `.html` file in `out/`, beside `inlineProblems`.
- `e2e/privacy-guard.ts`: the fixture type gains `siteFolder: string`, declared as `siteFolder: ['out', { option: true }]` beside `extraPaths`, and the line `filesUnder('out', '/', outFiles)` becomes `filesUnder(siteFolder, '/', outFiles)`. Nothing else in the file changes. The guard compares every same-origin request path with the files of the served folder, and the second export's script file has a different hashed name from the one in `out/`, so a run of the withdrawn rows with the default would report `request-path` for it.
- `docs/stack.md`, one bullet: `A second export, artifacts/withdrawn-export/, is built by vp run build:withdrawn with a test register that marks four records withdrawn. It is served on port 4174 for the stale-and-withdrawn suite only and carries a test-register meta tag. check-export fails when out/ carries that tag, and the deploy script uploads out/ alone.`
- The deploy script and `deploy-preflight.ts` are not changed. A document with the marker cannot reach the deploy: `check-export` fails on it, the pass stamp is written last, and the preflight demands a stamp for the current `out/` hash.

### The stale rule in the browser

Each screen reads the device date when it renders. A screen that stays open across the day-31 boundary does not change, and one that is opened again does (row D9).

## Words

This ticket adds no string. The owner reads the wording of every warning and notice here, in one place. `{date}` is `November 25 2026` for every shipped record. Each row quotes the string as the ticket named under Owner writes it.

| Name | Owner | Text |
|---|---|---|
| `staleMaintainedWarning` | 07 | `The steps for this place were last checked on {date}. That is more than 30 days ago, so they are not shown here. Use the official sources below.` |
| `staleEntryWarning` | 07 | `These links were last checked on {date}. That is more than 30 days ago. The official pages may have changed.` |
| `withdrawnNotice` | 07 | `This route is closed to new use on this site. The official sources are listed below.` |
| `staleGuideWarning` | 20 | `The questions on this page were last checked on {date}. That is more than 30 days ago. The official pages may have changed.` |
| `staleExampleWarning` | 20 | `The terms in this example were last checked on {date}. That is more than 30 days ago, so they are not shown here. Use the official source below.` |
| `exampleNotices.historicalLead` | 20 | `This example is an older lead and is not confirmed as current. Its terms are not shown here. Use the official source below.` |
| `exampleNotices.unknown` | 20 | `This site does not know the current terms for this example. They are not shown here. Use the official source below.` |
| `exampleNotices.conflict` | 20 | `The sources for this example disagree. Its terms are not shown here until that is cleared up. Use the official source below.` |
| `guideWithdrawnNotice` | 20 | `This guide is closed to new use on this site. The official sources are listed below.` |
| `staleHardshipWarning` | 19 | `These links and questions were last checked on {date}. That is more than 30 days ago. The official pages may have changed.` |
| `withdrawnHardshipNotice` | 19 | `This request wording is closed to new use on this site. The official sources are listed below.` |
| `staleWorksheetWarning` | 21 | `This worksheet was last checked on {date}. That is more than 30 days ago. Check the official sources below for anything that has changed.` |
| `staleTimingWarning` | 17 | `The suggested words on this page were last checked on {date}. That is more than 30 days ago. Read them again before you use them.` |
| `withdrawnTimingNotice` | 17 | `This request wording is closed to new use on this site.` |
| `authoredCheckedLine` | 17 | `Suggested words written by the site owner. Last checked {date}.` |
| `checkedLine` | 07 | `Official sources checked {date}.` |
| `linkNotWorking` | 07 | `Link not working? The official addresses are written out under Official sources on this page.` |

A withdrawn worksheet has no notice, because it is not offered and cannot be opened. The timing request wording has no official source, so its views carry the source note written by ticket 17 (`Written by the site owner. No official page covers a request to a family member, a friend or someone a person lives with, so these words have no official source.`) and no source index.

## The browser suite

File `e2e/stale-and-withdrawn.spec.ts`. It imports `test` and `expect` from `./accessibility-fixture.ts`, `Page` from `./privacy-guard.ts`, `shippedRegister` from `../src/packages/content/shipped-register.ts`, the type `OfficialLink` from `../src/packages/content/types.ts`, `registerAddresses` from `./support/register-addresses.ts` (ticket 19) and `openRequest` and `typeSplit` from `./support/typed-request.ts` (ticket 17). It reads every outside address from the register list by record id and link id, so it types no address, through one local function `linksOf(id: string): OfficialLink[]`: it finds the record with that id in `shippedRegister`, returns its `links` when the record has the key `links`, and throws otherwise (the record `timing-request` has no links). The record ids it reads links for are `san-mateo`, `indiana`, `somewhere-else`, `card-guide` and `hardship-request`. It writes its own `stubPrint` (replaces `window.print` with a function that counts its calls, through `page.addInitScript`, as `e2e/food-maintained.spec.ts` writes its own), `heading`, `pressTab` (`Alt+Tab` in WebKit, `Tab` elsewhere), `tabTo` (up to 60 presses), `openStart(page, day)` (fixes the clock with `page.clock.setFixedTime(new Date(`${day}T12:00:00`))` before `page.goto('/')`) `loadDana(page)` (from Start, by keyboard: `Try a fictional example`, then `Load Dana's example`) and `stopsOfMain`, as `e2e/food-maintained.spec.ts` writes its own. `test.use({ viewport: { width: 360, height: 740 } })` holds for the whole file. The rows for the stale state run on the default base address `http://127.0.0.1:4173`. The rows V1 to V8 sit in a `test.describe` that calls `test.use({ baseURL: 'http://127.0.0.1:4174', siteFolder: 'artifacts/withdrawn-export' })`, so the privacy guard treats that origin as the site and that folder as its files. Unless a row names a date, the clock is `2026-12-02`.

`stopsOfMain(page)` presses Tab from the focused heading until focus leaves `main` or 60 presses pass, and returns the accessible name of each stop in order. The row says what it must equal. "The stops are the focusable elements of `main`" means the list equals the names of `main`'s `button`, `a[href]`, `textarea`, `input` and `select` elements in document order, so a keyboard trap or an unreachable control fails the row. Rows D2 to D7 and V2 to V5 each end with that check, besides what the row lists.

Reaching a screen is always by keyboard: Tab to the Start button and press Enter, as the existing suites do. The Start buttons are `Start food assistance`, `Check release-card terms` and `Ask about a card bill`. The chooser buttons are `San Mateo County, California · CalFresh`, `Indiana · SNAP`, `Somewhere else` and `Print the blank assistance worksheet`. The guide screen's button to the bank screen is `Do I want a bank account?`.

Names used in the rows: W_MAINT is `staleMaintainedWarning`, W_ENTRY is `staleEntryWarning`, W_GUIDE is `staleGuideWarning`, W_EXAMPLE is `staleExampleWarning`, W_HARDSHIP is `staleHardshipWarning`, W_SHEET is `staleWorksheetWarning` and W_TIMING is `staleTimingWarning`, each with `{date}` set to `November 25 2026`. The notices are named by their Words table names. SOURCES(id) is the list of the record's links with the primary source first, each written as its label and its address.

## I/O and edge cases

Dates: every shipped record is checked 2026-11-25. From 2026-11-25 to 2026-12-25 is 5 days to the end of November and 25 into December, which is 30, so 2026-12-25 is day 30 and 2026-12-26 is day 31. A leap year: from 2028-01-30 to 2028-02-29 is 1 day to Jan 31 and 29 more, which is 30, so 2028-03-01 is day 31. A common year: from 2027-01-30 to 2027-03-01 is 1, then 28, then 1, which is 30, so 2027-03-02 is day 31. Across a year end: from 2026-12-25 to 2027-01-24 is 6 days to Dec 31 and 24 more, which is 30.

"The nine" are the shipped ids `san-mateo`, `indiana`, `somewhere-else`, `timing-request`, `hardship-request`, `card-guide`, `jpy8`, `release-pay` and `assistance-worksheet`. "The help record" is ticket 22's: subject `assistance`, route `san-mateo`, channel `online`, started reported 2026-12-02, submitted reported with an unknown date, evidence not held, no verification, no response, issued and usable `unknown`, access `notApplicable`, no note. "Dana" is `danaExampleSession`, whose next id is 5, so the help record added to her is `a5`.

Unit rows run at seam A. Rows with D, L, V and E6 run in a browser on the built export, under the privacy guard and the accessibility fixture. A row marked "both" has a unit test and a browser test.

| Row | Input or state | Expected outcome |
|---|---|---|
| S1 | `isStale` on `('2026-11-25', '2026-12-25')`, `('2026-11-25', '2026-12-26')`, `('2026-12-25', '2027-01-24')`, `('2026-12-25', '2027-01-25')`, `('2028-01-30', '2028-02-29')`, `('2028-01-30', '2028-03-01')`, `('2027-01-30', '2027-03-01')`, `('2027-01-30', '2027-03-02')` | `false`, `true`, `false`, `true`, `false`, `true`, `false`, `true` |
| S2 | `isStale('2026-02-30', '2026-12-02')`, `isStale('2026-11-25', 'nope')`, `isStale('2026-11-25', '2026-11-20')` | `true`, `true`, `false`. An unreadable date is stale and a `today` before the checked date is current |
| S3 | Seam A, in `scripts/test-register.test.ts`. A scan of every `.ts` file under `src/packages/content/` whose name does not end in `.test.ts` and which is not under `test-registers/`. Before the scan, each file's comments are removed: every `/* ... */` block, and every `//` that starts a line or follows a space, to the end of its line | `dates.ts` holds exactly one match of the pattern `(?<![\w'"-])31(?![\w'"-])`, which is the `31` in `isStale`. No other file holds one, `timing-template.ts`, `hardship.ts`, `card-guide.ts`, `routes.ts` and `check-content.ts` among them. No file holds the text `STALE_AFTER_DAYS` |
| E1 | Both, with `today` `2026-12-25` (day 30). `route` for `san-mateo`, `indiana` and `somewhere-else`; `assistanceWorksheet`; `timingTemplate`; `hardshipTemplate`; `cardGuide` | `maintained`, `maintained`, `entryOnly` with `warning` null; worksheet `warning` null; timing template `ready` with `warning` null; card bill template `ready` with `warning` null; guide view with `warning` null and both examples `detail`. The browser half is D1 |
| E2 | Both, with `today` `2026-12-26` (day 31), the same calls | `san-mateo` and `indiana`: `staleFallback` with W_MAINT, a `sourceIndex` of 4 and of 3 entries, and none of the keys `channels`, `intro`, `proofReturn`, `beforeTrip`, `foodNow`. `somewhere-else`: `entryOnly` with W_ENTRY, `intro` of 2 lines and 1 channel, both equal to day 30. Worksheet: `warning` W_SHEET and `sections` deep-equal to day 30. Timing template: `ready` with `warning` W_TIMING and every other field (`head`, `roles`, `wording`, `sourceNote`) deep-equal to day 30. Card bill template: `ready` with `warning` W_HARDSHIP and every other field deep-equal to day 30. Guide: `warning` W_GUIDE, `asks` equal to day 30, and both examples `staleFallback` with W_EXAMPLE and neither key `provisions` nor `questions`. The browser half is D2 to D8 and D10 to D12 |
| E3 | Both. `withdrawnRegister`, then `routes`, `route`, `assistanceWorksheet`, `cardGuide`, `hardshipTemplate` and `timingTemplate` on it | See W2 to W5 for the content views. A withdrawn timing wording is row W4b. An action record that names the route is kept, with the notice and the source index: rows O1 to O3. The browser half is V2 to V7 |
| E4 | Both. A card example whose status is historical, unknown or in conflict | See H1 to H4. The browser half is none: the shipped build has no such record, so this is proved at seam A only |
| E5 | Both. A place or a brand that matches a card example's state or brand | No example is chosen and no term is shown because of it. See N1 and N2 |
| E6 | Browser. Clock `2026-12-02`. `loadDana`. Press `Back to start`, then open `Start food assistance` and `San Mateo County, California · CalFresh`. Press the first outside link, `Apply on the official website (opens the official site in a new tab)`. The guard aborts every other host, so the new tab does not load. Close it and return | Before the link, the line `Before I open this link: print or copy my work. This page can lose it while I am away.` and the button `Print or copy my work first` are shown, because the session has a plan and balances. The link's next sibling is the `linkNotWorking` line, and `Official sources` on the same screen lists the address of `sm-apply`. After the return the screen is still `Start food assistance`, `history.length` and `history.state` equal their values before the press, and the address is `http://127.0.0.1:4173/`. Three browser Back presses reach the heading `Will my money last?`, where the Day 14 line `Money left at the end of Day 14, Mon Dec 14` reads `−$37 short`, the usable total reads `$178` and the first short day reads `First short day: Day 11, Fri Dec 11` with `−$7 short`. Those figures are the PRD's Dana row: usable total $140 + $38 = $178; to Day 14, 14 days of Food and Bus at $6 + $4 = $140, plus Contact $15 and the family contribution $60, is $215, and $178 − $215 = −$37; to Day 11, 11 × $10 = $110 plus $75 is $185, and $178 − $185 = −$7. `a11y.check('food/outside-link')` passes on the food screen |
| M1 | The nine, one call each at `2026-12-25` and `2026-12-26` | The test holds a function from id to view (`timing-request` to `timingTemplate(today)`, `hardship-request` to `hardshipTemplate(today)`, and so on) and throws for an id it does not know. `shippedRegister.map((record) => record.id).toSorted()` equals the nine ids sorted, so a tenth record fails the test until a row covers it |
| M2 | `routes('2026-12-26')` | Three choices, `san-mateo`, `indiana`, `somewhere-else`, as at day 30. A stale route is still offered |
| W1 | `withdrawnRegister` and `shippedRegister` | `validateRegister(withdrawnRegister)` is empty. `WITHDRAWN_IDS` are all ids of `shippedRegister`. For each record, `withdrawn` is true exactly for the four ids, and every other field is deep-equal to the shipped record. `register` is the same array as `shippedRegister` (`toBe`) |
| W2 | `routes('2026-12-02', withdrawnRegister)` and `routes('2026-12-26', withdrawnRegister)` | Two choices each time, `indiana` then `somewhere-else`. San Mateo is not offered, stale or not |
| W3 | `route('san-mateo', today, withdrawnRegister)` at `2026-12-02`, `2026-12-25` and `2026-12-26` | Always `withdrawn` with the notice `withdrawnNotice`, never the stale warning, a `sourceIndex` of 4 entries with the primary source `sm-apply` first, and none of the keys `channels`, `intro`, `proofReturn`, `beforeTrip`, `foodNow`. `head.status` is still `currentGuidance` |
| W4 | `assistanceWorksheet(today, withdrawnRegister)`, `hardshipTemplate(today, withdrawnRegister)` and `cardGuide(today, withdrawnRegister)`, at `2026-12-02` and `2026-12-26` | The worksheet is `null`. The template is the `withdrawn` view with `withdrawnHardshipNotice` and its source index, primary source first. The guide is the `withdrawn` view with `guideWithdrawnNotice` and a `sourceIndex` of its own 3 links, and has no `examples` key. Withdrawn wins over stale in both. `timingTemplate(today, withdrawnRegister)` at the same two dates is a `ready` view (the record is not one of the four), with `warning` null at `2026-12-02` and W_TIMING at `2026-12-26` |
| W4b | `timingTemplate('2026-12-02', planted)` and `timingTemplate('2026-12-26', planted)`, where `planted` is the shipped register with the `timing-request` record's `withdrawn` set to true | The `withdrawn` view at both dates, never the stale warning: `notice` is `withdrawnTimingNotice`, `head.checkedLine` is `Suggested words written by the site owner. Last checked November 25 2026.`, and `sourceNote` is the record's source statement quoted under Words. The view has no `roles`, no `wording` and no `sourceIndex` key. The first call with the shipped register is a `ready` view. The browser half is none, as the note below the table says |
| W5 | `cardGuide('2026-12-02', planted)`, where `planted` is the shipped register with the `jpy8` record's `withdrawn` set to true | `examples` holds one view, `release-pay`. The `jpy8` example is left out |
| W6 | `route('indiana', '2026-12-02', withdrawnRegister)` and `cardGuide` on it for the example ids | Indiana is `maintained` and both examples are `detail`: a record that is not in the four is untouched |
| W7 | `checkContent('2026-12-26', withdrawnRegister)`, `checkContent('2026-12-26')`, `checkContent('2026-12-25')` and a register of all nine with `withdrawn` set | The first returns five `stale` problems, with ids `indiana`, `jpy8`, `release-pay`, `somewhere-else` and `timing-request` once sorted and each with `daysOld` 31. The second returns nine, one for each of the nine. The third returns `[]`. The fourth returns `[]` at `2026-12-26`, so a deploy that only withdraws records is never blocked by them |
| H1 | `cardGuide('2026-12-02', planted)` where `planted` has the `jpy8` record's status set to `historicalLead` | The `jpy8` example is `questionsOnly` with the `exampleNotices.historicalLead` text, its 5 questions (the first is `Is this the agreement that came with my card?`) and its source `jpy8-agreement`. The serialized view holds none of the record's provision headings or lines, for example `The issuer fee is zero dollars.` |
| H2 | The same with status `unknown` | `questionsOnly` with the `exampleNotices.unknown` text, the same questions and source, and none of the provision text |
| H3 | The same with status `conflict`, and again on `release-pay` | `questionsOnly` with the `exampleNotices.conflict` text. For `release-pay` the 4 questions and the source `release-pay-site`, and none of its provision text |
| H4 | `jpy8` with status `conflict` at `2026-12-26`, and with status `conflict` and `withdrawn` true at `2026-12-02` | At `2026-12-26` the view is `staleFallback` with W_EXAMPLE, no questions and no terms: stale wins over the status. With `withdrawn` true the example is left out |
| H5 | `validateRegister` and `checkContent('2026-12-02')` on a route record planted with status `historicalLead`, `unknown` and `conflict`, one at a time; and on an example planted with status `directoryEntry` | The route is a copy of `san-mateo` with only its `status` changed, and the example is a copy of `jpy8` with only its `status` changed, each put in place of the shipped record. Each route gives exactly one problem, `tierStatusMismatch`, for `san-mateo`. The example gives exactly one problem, `exampleStatus`, for `jpy8`. `checkContent` returns the same problems as `validateRegister`. Because `check-content` runs before every deploy, such a route or example cannot be shipped. This is why no route view exists for those statuses |
| N1 | `cardGuide('2026-12-02')` and `cardGuide('2026-12-02', [...shippedRegister, extraRoute, extraExample])`, where `extraRoute` is a copy of the `san-mateo` record with id `ca-other`, whose `applicability.state` is `California`, and `extraExample` is a copy of `jpy8` with id `jpy8-copy` and `programName` `JPY8`, listed in no guide's `exampleIds` | The two results are deep-equal. A state or a program name that matches an example adds no example and changes none. `cardGuide.length` is 1: the function takes a date, and its second parameter has a default |
| N2 | Browser. Clock `2026-12-02`. Open `Check release-card terms` and read the text of `main`. Then `Back to start`, `Start food assistance`, `San Mateo County, California · CalFresh`, `Choose a different place`, `Back to start`, and `Check release-card terms` again. Then the same with `Somewhere else` in place of San Mateo | The headings `Example: JPY8` and `Example: Release Pay` are shown, in that order, and the text of `main` is the same each time. Choosing a place changes nothing. `a11y.notApplicable('N2 repeats the guide screen that ticket 20 checks')` |
| C1 | `node scripts/check-content.ts` on the machine's date | Row K1 of `scripts/check-content.test.ts` stands: the script's exit status and lines match `checkContent` for the machine's date. W7 proves the verdicts for a stale record and for a withdrawn one, because the script injects no date |
| C2 | `checkContent('2026-12-02', planted)`, where `planted` is the shipped register with the `checked` of `san-mateo` set to `2026-02-30` | Exactly one problem, `{ kind: 'badCheckedDate', id: 'san-mateo' }`. No `stale` and no `checkedAfterToday` for it. An unreadable date is reported once, by `validateRegister` |
| O1 | The help record added to Dana (`a5`). With `withdrawnRegister` and `today` `2026-12-02`: `route('san-mateo', '2026-12-02', withdrawnRegister)`, `recordRow(record, 1, plan, '2026-12-02', withdrawnRegister)`, `actionSummariesSection(records, plan, [], '2026-12-02', withdrawnRegister)` and `routeCardSheet(view, input)`. Here `record` is the help record, `records` is `[record]`, `plan` is `{ start: '2026-12-01', lengthDays: 14 }`, `view` is the first call's result and `input` is `{ siteUrl: 'https://site.invalid', printDate: '2026-12-02' }` | One notice, `withdrawnNotice`: the route view's `notice`, the row's `notice`, the paragraph after the checked line in the next-official-step block, and the last paragraph of the route card's first section all hold that same text. The row's `sources` and the card's `sources` section hold the 4 links in the route view's order, `sm-apply` first |
| O2 | `routeOptions('2026-12-02', null, withdrawnRegister)` and `routeOptions('2026-12-02', 'san-mateo', withdrawnRegister)` | Two options (`indiana`, `somewhere-else`), then three with the last labelled `San Mateo County, California (closed to new use)`. A withdrawn route is not offered for a new record and stays shown for a saved one |
| O3 | Dana plus the help record. `toReturnValues(session, { actionIds: ['a5'] })`, then `fromReturnValues` on the result | `ok` is true. The rebuilt session holds one record equal to the help record apart from its id and its note, with `routeId` `san-mateo`: the domain never reads the register, so a route that is later withdrawn does not stop the record from coming back. The rebuilt forecast equals the printed one: Day 7 end $33, Day 11 −$7, Day 14 −$37 |
| T1 | `testRegisterProblems('i.html', '<meta name="test-register" content="withdrawn">')` and on the clean document of `export-checks.test.ts` | One problem naming the file and `test-register` for the first, `[]` for the second |
| T2 | `serve-out` started on port 4392 in the test's temporary folder with `SERVE_DIR` set to `second`, which holds its own `index.html` and a copy of `public/vercel.json`, while the folder `out` there holds another `index.html`. Then `serve-out` run with `SERVE_DIR` set to `empty`, a folder with no `index.html`, using `spawnSync` | A request for `/` returns the second folder's page with the policy header. With no `SERVE_DIR` it still serves `out`. With a `SERVE_DIR` folder that has no `index.html` the process exits 1 and its message ends `Run vp run build:withdrawn first.` |
| T3 | A scan of every non-test file under `src/` except `src/packages/content/test-registers/` | None contains the text `test-registers`. The test register is reachable only from tests and from `vite.config.ts` |
| T4 | The `check` script in `package.json` | It holds `vp build && node scripts/build-withdrawn-export.ts && node scripts/check-export.ts` in that order, and `build:withdrawn` is `node scripts/build-withdrawn-export.ts` |
| D1 | Browser. Clock `2026-12-25` (day 30). Visit the chooser, the three food screens, `Check release-card terms`, its bank screen, `Ask about a card bill`, from the chooser `Print the blank assistance worksheet`, and, after `loadDana`, `openRequest(page, 'Family contribution')` | No screen holds text matching `more than 30 days ago`. The document has no `meta[name="test-register"]`. `a11y.notApplicable('D1 repeats screens that other suites check')` |
| D2 | Browser. Clock `2026-12-26`, keyboard only. The chooser, then San Mateo | The chooser buttons are `San Mateo County, California · CalFresh`, `Indiana · SNAP`, `Somewhere else`, `Print the blank assistance worksheet`, `Back to start`: a stale route is still offered. The San Mateo screen shows W_MAINT once. Its `h2` list is `A worksheet to keep by hand`, `Official sources`. It shows SOURCES(`san-mateo`) (4 entries), no `a` in `main`, no heading `Apply on the official website`, no button `Print the food checklist`, and these four buttons, in this order: `Print the blank assistance worksheet`, `Print this route card`, `Record what happened` and `Choose a different place`. `a11y.check('food/stale')` passes |
| D3 | Browser. Clock `2026-12-26`. Indiana | The same as D2 with SOURCES(`indiana`) (3 entries) and the same four buttons. `a11y.check('food/stale')` passes |
| D4 | Browser. Clock `2026-12-26`. Somewhere else | W_ENTRY is shown once. The link `Open the official state agency directory (opens the official site in a new tab)` is still there with the `state-directory` address and is followed by the `linkNotWorking` line, the heading `Find the official starting point` is shown, and `Official sources` lists SOURCES(`somewhere-else`) (2 entries). `a11y.check('food/stale')` passes |
| D5 | Browser. Clock `2026-12-26`. `Check release-card terms` | W_GUIDE is shown once and W_EXAMPLE twice. The headings `Example: JPY8` and `Example: Release Pay` are shown, each with its one official link. None of these texts is shown: `Before first use: declining the agreement`, `After cancellation: the remaining balance`, `Teller withdrawals`, `How to ask for the balance`, `Questions for this example`. The field `My question for my card company` is still there with the value `How can I get my entire remaining balance without issuer fees?`, and the heading `Ask which of these apply` and its 5 list items are still there. `a11y.check('card-guide/stale')` passes |
| D6 | Browser. Clock `2026-12-26`. `Do I want a bank account?` from the guide screen | W_GUIDE is shown once. The heading `Questions to ask about an account` and its 8 list items are still there. `a11y.check('bank/stale')` passes |
| D7 | Browser. Clock `2026-12-26`. `Ask about a card bill` | W_HARDSHIP is shown once below the checked line, and the form's heading `About this bill` is still there. `a11y.check('card-bill/stale')` passes |
| D8 | Browser. Clock `2026-12-25` then `2026-12-26`: the worksheet preview from the chooser at each date, reading the `[data-sheet-section]` texts | At day 31 the first section's text is its heading `About this worksheet`, then W_SHEET, then the day 30 text of that section (compared with whitespace removed). Every later section has the same text on both dates. `a11y.check('sheet/stale')` passes at day 31 |
| D9 | Browser. Clock `2026-12-25`: San Mateo shows its steps. Without a reload move the clock to `2026-12-26` with `page.clock.setFixedTime`. Choose `Choose a different place`, then San Mateo again | Before: the heading `Apply on the official website` and no warning. After the second visit: W_MAINT and no heading `Apply on the official website`. Freshness is read each time the screen opens |
| L1 | Browser. Clock `2026-12-02`. The San Mateo, Indiana and Somewhere else food screens, the guide screen, the bank screen, and the screen `Ask about my card bill` in its state `request` and in its state `help`. The state `request` is reached from Start with nothing done by the steps of ticket 19's row J1 (`Ask about a card bill`, `Credit card minimum`, `The card's issuer`, `40`, the date `2026-12-09`, `Cash only`, `Save this bill`). The state `help` is reached from a fresh start by the same steps with `Someone else` as the issuer, as row J8 of ticket 19 has it | On each, every `main a` is directly followed by the `linkNotWorking` line, and the number of those lines equals the number of links: 8 on San Mateo, 4 on Indiana, 2 on Somewhere else, 3 on the guide screen, 2 on the bank screen, 1 on the card bill state `request` and 2 on the card bill state `help`. Every `href` is written as text under `Official sources` on the same screen, and every `href` is in `registerAddresses()`. On the three food screens the list holds exactly the set of `href` values. On the guide, bank and card bill screens each `href` is in the list. One line stays with each link. `a11y.notApplicable('L1 repeats screens that other suites check')` |
| D10 | Browser. Clock `2026-12-26`. `loadDana`, then `openRequest(page, 'Family contribution')` | The text W_TIMING is shown once, directly under the heading `Prepare my request`. Under the heading `The words I will use` the line `Suggested words written by the site owner. Last checked November 25 2026.` is shown, with the text area labelled `My request, in my own words`, and the button `Print my request` is still there. `a11y.check('request/stale')` passes |
| D11 | Browser. Clock `2026-12-26`, `stubPrint` set. `loadDana`, `openRequest(page, 'Family contribution')`, `typeSplit(page, { role: 'A family member', first: '23', laterDate: '2026-12-15' })`, then `Print my request`. Then the same steps in a fresh page load with the clock at `2026-12-25` | At day 31 the preview opens and the first `[data-sheet-section]`, with whitespace removed, holds W_TIMING and, after it, the row label `Who I am asking`. The footer holds `Versions: timing-request v1`. At day 30 the first section holds no W_TIMING. `a11y.check('sheet/stale')` passes at day 31 |
| D12 | Browser. Clock `2026-12-26`, `stubPrint` set. From Start with nothing done, the steps of ticket 19's row J1 with the state `request` reached, then `Print questions and terms` | The preview opens. The first `[data-sheet-section]`, with whitespace removed, holds `Official sources checked November 25 2026.`, then W_HARDSHIP, then the row label `Status`. The footer holds `Versions: hardship-request v1`. `a11y.notApplicable('D12 repeats the sheet that D11 checks')` |
| V1 | Browser, withdrawn export (`http://127.0.0.1:4174`). Open the document | `meta[name="test-register"]` has content `withdrawn`, and the response carries the same policy header as `out/` (read from `public/vercel.json`). `a11y.notApplicable('V1 reads the document, not a screen')` |
| V2 | Browser, withdrawn export. Keyboard only. Start, `Start food assistance` | The chooser's `main button` texts are `Indiana · SNAP`, `Somewhere else`, `Back to start`. No text in `main` holds `San Mateo`. The `main` `h2` list is `Release-card coverage is separate`: the worksheet offer is gone with its record. `a11y.check('routes/withdrawn')` passes |
| V3 | Browser, withdrawn export. Indiana, then Somewhere else | Each screen is the current screen of its record: no warning, the apply or directory link is shown. `main` holds no text matching `/worksheet/i` and no button `Print the blank assistance worksheet`. `a11y.notApplicable('V3 repeats screens that tickets 08 and 21 check')` |
| V4 | Browser, withdrawn export. Start, `Check release-card terms` | The heading `Get my remaining balance`, the checked line, `guideWithdrawnNotice` once and the `Official sources` list with the guide's 3 links (`agreements`, then `cfpb-checklist`, then `bank-on`, as the register writes them) as text. No `a`, `textarea`, `input` or `select` in `main`. The only button is `Back to start`, and `stopsOfMain` is `['Back to start']`. `a11y.check('card-guide/withdrawn')` passes. `Back to start` shows Start |
| V5 | Browser, withdrawn export. Start, `Ask about a card bill` | The heading `Ask about my card bill`, the checked line, `withdrawnHardshipNotice` once and the `Official sources` list with SOURCES(`hardship-request`) (2 entries) as text. No `a` and no field. `stopsOfMain` is `['Back to start']`. `a11y.check('card-bill/withdrawn')` passes |
| V6 | Browser, withdrawn export, clock `2026-12-26` | The guide screen shows `guideWithdrawnNotice` and not W_GUIDE, the card bill screen shows `withdrawnHardshipNotice` and not W_HARDSHIP, and the chooser still omits San Mateo. Withdrawn wins over stale. `a11y.notApplicable('V6 repeats screens that V2, V4 and V5 check')` |
| V7 | Browser, withdrawn export. The chooser, `Indiana · SNAP`, `Record what happened`, then the radio `Applying for help from an agency` | The group `Which place?` holds exactly the radios `Indiana` and `Somewhere else`. A withdrawn route is not offered for a new record. `a11y.notApplicable('V7 repeats the record screen that ticket 22 checks')` |
| V8 | Browser, withdrawn export. One test that runs the steps of V2 to V7 in order in one page | After each step: no request other than a same-origin static GET, no storage write, the address stays `http://127.0.0.1:4174/`, and `history.state` holds only the marker, a screen id and the page-load id, as the privacy guard checks after every step. `a11y.notApplicable('V8 repeats screens that V2 to V7 check')` |

Rows with no browser half, and why: a withdrawn food screen, a withdrawn bank screen, a withdrawn timing request screen and a saved record that names a withdrawn route cannot be reached in any export. The chooser omits the route, the guide screen has no button to the bank screen when the guide is withdrawn, a new record cannot name a withdrawn route, and the second export does not withdraw the record `timing-request`. They are proved at seam A (W3, W4, W4b, O1 to O3) and recorded as unverified in a browser in the Done note and in ticket 35. Historical, unknown and conflict states are proved at seam A only (H1 to H5).

## Readings

The ticket is built on each default. The owner confirms or changes them.

| Reading | Default taken |
|---|---|
| R1. How far the withdrawn-route browser case goes | Decision 15 is followed. The second export withdraws four records (San Mateo, the worksheet, the guide and the card bill template `hardship-request`) and the browser shows what a person can reach: the chooser without San Mateo, no worksheet offer, the withdrawn guide, the withdrawn card bill template, and the place list of a new record. The rest is seam A and is listed as unverified in a browser in the Done note and in ticket 35. The timing request wording is not withdrawn in the export: its withdrawn state is seam A only (row W4b) |
| R2. One "Link not working?" line per link, or per card | Per link, unchanged. The spec says every outside link carries a permanent line, every food suite checks it beside its link, and the line sits next to the control the person used. San Mateo shows 8 links, five of which share one address. Row L1 pins one line per link. If the owner prefers one line per screen, `ExternalLink` and about thirty assertions change |
| R3. Route statuses that are not current | No route view is added. A route cannot hold historical lead, unknown or conflict, because `validateRegister` reports `tierStatusMismatch` and `check-content` blocks the deploy (H5). Only card examples carry those statuses, and they show their questions and source and no terms |
| R4. A date that cannot be read | Stale. `isStale` fails closed, so a record whose date is not real never claims to be current. `validateRegister` already reports such a date, so it cannot ship |
| R5. The timing request wording | It is the register record `timing-request` (ticket 17, by the owner's decision of 2026-12-01), with a checked date, a status, a stale warning and a withdrawn notice. Its source is authored text, so it has no link and no source index. Stale keeps its text and adds `staleTimingWarning`, on the request screen and on the request sheet. Withdrawn shows `withdrawnTimingNotice` and the source note and no form. The second export does not withdraw it, so the withdrawn state is proved at seam A only (row W4b) and is listed as unverified in a browser in the Done note and in ticket 35. Its version prints in the footer of the timing request sheet only; a week sheet prints none of its words and does not list it |
| R6. Blocked by | 08, 17, 19, 20, 21, 22 and 27, because the suite proves their screens and records, and the test register withdraws two of them (19's card bill template and 21's worksheet): 17 for the record `timing-request`, `isStale`, `links.ts`, the screen `request` and `e2e/support/typed-request.ts`; 19 for `hardshipTemplate`, the screen `card-bill` and `registerAddresses`; 21 for `assistanceWorksheet` and `WorksheetOffer`. 08 is kept for the route screens and cards, 20 for `cardGuide` and the screens `card-guide` and `bank`, 22 for `recordRow`, `actionSummariesSection` and `routeOptions`, and 27 for the re-entry of action summaries (Reading R10) |
| R7. The deploy preflight | Not changed. A document with the `test-register` marker fails `check-export`, the pass stamp is written after it, and the preflight needs a stamp for the current `out/` |
| R8. The Dec 7 shrink ("its rules and one visible state each") | Not applied. If the owner applies it before this ticket is claimed, keep the unit suite whole, keep `D2`, `D9`, `E6`, `V2` and `V4` in the browser, and cut the other browser rows |
| R9. Which date the sweep fixes | The browser rows fix the clock at `2026-12-25` for day 30 and `2026-12-26` for day 31, because every shipped record is checked 2026-11-25. The rows write the two dates as literals. Ticket 32 replaces them, record by record, by `lastCurrentDay(id)` and `firstStaleDay(id)` from `src/packages/content/register-dates.ts`, so a record re-stamped on its own day moves only its own rows |
| R10. A re-entered record whose route is withdrawn | The domain keeps it (O3). Whether ticket 27's form offers a withdrawn place when a person types such a line is ticket 27's contract. This ticket needs only that `routeOptions(today, keep)` is used with the saved route as `keep`, as ticket 22 writes it |
| R11. The row "follows 'Link not working?'" | The line is a plain paragraph, not a link or a button, so nothing can be followed. The row is read as: the addresses are written out on the same screen, and pressing an outside link then coming back leaves the session, the screen and the history as they were. Row E6 proves that, and row L1 proves the line and the address list |
| R12. How the second export is made | The folder is `artifacts/withdrawn-export/`, served on port 4174. The build swaps one module, `register.ts`, for `test-registers/withdrawn.ts`, with a Vite plugin that exists only when the variable `TEST_REGISTER` is `withdrawn`. The page carries `<meta name="test-register" content="withdrawn">`. No shipped source names the test register, and `check-export` fails on the meta tag in `out/`. A runtime switch in shipped code was not chosen, because the shipped bundle would then carry a way to show a withdrawn state |
| R13. The privacy guard's list of files | The guard compares same-origin request paths with the files of `out/`. The second export has its own hashed file names, so the guard gains the option `siteFolder`, default `out`, and the withdrawn rows set it to the second folder. Every other suite is unchanged |
| R14. Where the scan rows live | Rows S3 and T3 read files, and the static bans let a file under `src/packages/content/` import nothing outside that package. They sit in `scripts/test-register.test.ts`, which already reads files as other tests in `scripts/` do |
| R15. What the scan row S3 counts | Comments are removed first, and the number is counted only when it is not part of a word, a date or a quoted string, by the pattern `(?<![\w'"-])31(?![\w'"-])`. A doc comment may then say "31st day" or "31 or more", and a record's date such as `2026-12-31` is not a hit. The one real hit is the `31` in `isStale` |

## Not in this ticket

- A new screen, a new fixed string, a new field or a new sheet section.
- A link checker, a live source check or a network clock. Ticket 32 re-reads every source by hand.
- A route view for a historical lead, unknown or conflict.
- Changing the three places' text, the 30-day number or the wording of any warning.
- Real-device, VoiceOver and print-on-paper checks. Those are ticket 35's and the owner's.
