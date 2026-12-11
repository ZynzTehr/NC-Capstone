# 12: Assembled guest paths review

**What to build:** A review of the guest paths as one assembled experience, with the performance lab run. The guest paths are Start to food help, a loaded fictional example with its money picture, and the blank week sheet. The person types nothing on these paths. The browser suite `guest-paths` was built in ticket 13 and already passes, so this ticket does two things it does not do. First, it records an experience review against `DESIGN.md`: one line for each screen and state on the paths, each marked pass, defect, unverified or not yet built, backed by a screenshot and by measured values. Second, it runs the lab that measures the three timing budgets, which Gate 1 left unmeasured, and saves the report under `artifacts/`. The review has already found two defects, and the ticket fixes both: a layout shift when the page first loads, and a printed money picture that says FICTIONAL on its first page only. Any further defect the review finds is fixed only when `DESIGN.md` states the target value. Otherwise the ticket stops and asks the owner.

**Blocked by:** 13, 17, 19, 20, 21, 22, 27, 28, 29, 39, 40

**Status:** claimed

**Phase:** 3

**Verify:** 2

**Claimed by:** claude@local, 2026-12-11

**Baseline:** 1107629

**Decision references:** spec Experience Acceptance; spec Open Points (the lab run row); spec Planned tickets; spec Shared parts and accessibility. `DESIGN.md` Visual system, Words, Screens, States, Print, Interaction and accessibility, Performance and Acceptance. PRD FR01, FR09, AC2. `.agents/rules/authored-content.md` rule 5. Ticket 13 evidence rows D2, D10 and EV12. Review findings F85, F114 and F117.

## Where things stand

- Gate 1 did not run the lab. Ticket 13's row D10 records the first-load size and says the timings were not measured. This is the first lab run. Ticket 34 repeats it, and so does Gate 3.
- `guest-paths` rows G1 to G10 exist in `e2e/guest-paths.spec.ts` and cover E1, E2 and most of E7. This ticket does not rewrite them. Ticket 40 owns the edits to G2, G3, G7 and G10 and to the constants of that file (the San Mateo and Indiana ones), so the rows this ticket reads are the rows as ticket 40 leaves them.
- Three guest-path features were built after Gate 1, and the fixed build order puts both tickets before this one: the blank assistance worksheet offer on the route chooser and on each place's screen (ticket 21), and the stale warning and the withdrawn route in a browser (ticket 29). A line that depends on one of them is checked from a capture or from ticket 29's browser rows: `pass` or `defect`. It is `unverified` only where no capture can show it.
- Ticket 29 edits `scripts/serve-out.ts` (it reads the folder from `SERVE_DIR`) and `scripts/serve-out.test.ts` (its row T2 starts a server on port 4392), and this ticket edits both files again. That is why 29 is in Blocked by. This ticket's gzip mode and its test server (port 4393) are written against the files as 29 leaves them.
- A trial run by the author on commit `d4d7953`, before any fix, gave these figures. They are not evidence. They tell the implementer what to expect: first load 110,241 bytes on the wire with gzip, largest contentful paint 936 ms, interaction to next paint 48 ms, cumulative layout shift 0.0576, all of it from one shift at about 930 ms. The shifted element was the demonstration notice under `#root`, which moves when the app replaces the fallback block. Without gzip the largest contentful paint was 2.23 s, which is why the lab server compresses (Readings 4).

## The two known defects and their fixes

**D1: the page shifts when it first loads.** `index.html` holds the demonstration notice as a paragraph after `#root`. When the app mounts and replaces the fallback block, the paragraph moves. The brief says nothing moves. Fix: add this rule to `src/ui/styles/base.css`, after the `#demonstration-notice` rule:

```css
@media screen {
  #root {
    min-height: 100vh;
  }
}
```

The notice then sits below the first screen of every page, before and after the app mounts, so nothing visible moves. On a short screen the page can scroll by one notice height. Print is unchanged.

**D2: a printed money picture says FICTIONAL on page 1 only.** The line `<p className="print-only">FICTIONAL</p>` sits once at the top of `main`. The picture of Dana's example prints on 3 pages. `DESIGN.md` States says FICTIONAL shows on every printed page. Ticket 09's sheets already do this with a fixed strip. The picture needs another way, and this one was tried against both examples: a real `<thead>` repeats on every page. Change `src/ui/shell/frame.tsx` so that on every screen except `sheet` and `copy` the children of `main` sit in a presentation table. The choice depends on the screen id only, never on whether the session is fictional, because the Clear screen moves focus after the session becomes empty and a different tree would remount it.

In `Frame`, add `const fictional = memory.session.fictional !== null` and `const plain = screen === 'sheet' || screen === 'copy'` before the `return`, use `fictional` in the strip in place of the inline test (the strip text does not change), and replace the whole `<main>` element with:

```tsx
<main>
  {plain ? (
    props.children
  ) : (
    <table role="presentation" className={styles.run}>
      <thead className={styles.runHead}>
        <tr>
          <td>{fictional ? <p className="print-only">FICTIONAL</p> : null}</td>
        </tr>
      </thead>
      <tbody className={styles.runBody}>
        <tr>
          <td className={styles.runCell}>{props.children}</td>
        </tr>
      </tbody>
    </table>
  )}
</main>
```

For `sheet` and `copy` the output is `<main>` holding the children and nothing else, with no print-only line, as today. The existing row F2b of `fictional-example` (`main .print-only` is visible under print media and hidden on screen) must still pass with its expected values unchanged. Add to `src/ui/shell/frame.module.css`:

```css
/* The run table only repeats the FICTIONAL line on every printed page. On screen it is plain blocks. */
.run,
.runBody,
.runBody > tr,
.runCell {
  display: block;
}

.runHead {
  display: none;
}

@media print {
  .run {
    display: table;
    width: 100%;
  }

  .runHead {
    display: table-header-group;
  }

  .runHead > tr {
    display: table-row;
  }

  .runHead td {
    display: table-cell;
    padding: 0;
  }

  .runBody {
    display: table-row-group;
  }

  .runBody > tr {
    display: table-row;
  }

  .runCell {
    display: table-cell;
    padding: 0;
  }
}
```

After the fix each example's picture still prints on 3 pages, and every page begins with FICTIONAL. The section and the buttons that tickets 17, 22 and 28 add to the picture are screen-only and print nothing, so they do not change that count. That is the page cap: the picture stays at 3 pages for Dana and for Renee, the blank week sheet stays at 10, and Dana's filled week sheet stays at 4. If a page count grows, stop and ask the owner. Do not cut text.

## What the ticket adds

| Path | What it is |
|---|---|
| `scripts/lab-run-report.ts` | The pure parts of the lab run. Exports `BUDGETS`, `INTERACTIONS`, `RunResult`, `Judged`, `requestsClean` and `judge`. |
| `scripts/lab-run-report.test.ts` | Unit rows J1 to J7. |
| `scripts/lab-run.ts` | The lab run. Run as `vp run lab`. |
| `package.json` | One new script, `"lab": "node scripts/lab-run.ts"`. Not part of `check`, because timings are noisy. No dependency is added. |
| `scripts/serve-out.ts` | An opt-in gzip mode, `SERVE_OUT_GZIP=1`. Off by default, so the server that `check` starts is unchanged. |
| `scripts/serve-out.test.ts` | Rows H10 to H12 for the gzip mode. |
| `e2e/experience-review.spec.ts` | Browser suite `experience-review`, rows X1 to X7. Chromium only for X1 to X5. |
| `src/ui/styles/base.css`, `src/ui/shell/frame.tsx`, `src/ui/shell/frame.module.css` | The fixes for D1 and D2 above. |
| `artifacts/lab-run/lab-run-<commit>.json` | The lab report. Written by `vp run lab`. Not tracked. |
| `artifacts/review/` | The screenshots, the measurements and the review PDFs. Written by `experience-review`. Not tracked. |

No sentence a person reads is added or changed. No fixed string is new.

### `scripts/lab-run-report.ts`

```ts
export const BUDGETS = { firstLoadBytes: 200_000, lcpMs: 2500, inpMs: 200, cls: 0.1 } as const

/** The eight taps of a lab run, in order. Each is a button name and the heading that must show before the next tap. */
export const INTERACTIONS: readonly { press: string; heading: string }[] = [
  { press: 'Start food assistance', heading: 'Choose my assistance route' },
  { press: 'Somewhere else', heading: 'Start food assistance' },
  { press: 'Choose a different place', heading: 'Choose my assistance route' },
  { press: 'Back to start', heading: 'What do you need today?' },
  { press: 'Try a fictional example', heading: 'Try a fictional example' },
  { press: "Load Dana's example", heading: 'Will my money last?' },
  { press: 'Back to start', heading: 'What do you need today?' },
  { press: 'Print a blank week sheet', heading: 'Blank week sheet' },
]

export type RunResult = {
  lcpMs: number // largest contentful paint, read before the first tap
  inpMs: number // the longest interaction among the eight taps, 0 when none was reported
  cls: number // the sum of layout shifts without recent input, over the load and the eight taps
  clsBeforeInput: number // the part of cls that happened before the first tap
  wireBytes: number // bytes on the wire for the first load, headers included
  requests: { type: string; path: string }[] // every request of the whole run, in order
}

export type Verdict = 'pass' | 'overrun'
export type Judged = {
  lcpMs: number // the worst of the runs, rounded to a whole millisecond
  inpMs: number
  cls: number // the worst of the runs, as it was measured
  wireBytes: number
  verdicts: { lcp: Verdict; inp: Verdict; cls: Verdict; size: Verdict; requests: Verdict }
  overrun: boolean // true when any verdict is overrun
}

/** True when the requests are one document, one script and one stylesheet, and nothing else. */
export function requestsClean(requests: RunResult['requests']): boolean

/** The worst value of each measure across the runs, judged against BUDGETS. Throws Error('no runs') for an empty list. */
export function judge(runs: RunResult[]): Judged
```

`judge` verdict rules, in this order of meaning: `lcp` passes when the worst value is under 2500. `inp` passes when under 200. `cls` passes when under 0.1. `size` passes when the largest `wireBytes` is no more than 200,000. `requests` passes when `requestsClean` holds for every run. `requestsClean` holds when there are exactly 3 requests, with the types `document`, `script` and `stylesheet` once each and no other type. A font, image, media, fetch or other request is therefore an overrun. `judged.lcpMs` and `judged.inpMs` are rounded to whole milliseconds before they are compared.

### `scripts/lab-run.ts`

`vp run lab` does the following, in order. It does not build. The implementer runs `vp build` first.

1. Read `out/index.html` and its `build-commit` meta value. Take the first part before any `-dirty`. If it differs from `git rev-parse --short HEAD`, print `lab-run: out/ was built at <value>, not at <head>. Run vp build first.` and exit 1. Record `buildCommit` as the whole meta value, including any `-dirty`.
   When `out/index.html` is missing or has no `build-commit` meta, print `lab-run: out/index.html has no build-commit meta. Run vp build first.` and exit 1.
2. Start `node scripts/serve-out.ts` as a child process with `PORT=4174` and `SERVE_OUT_GZIP=1`. It is ready when its output holds `serve-out listening on http://127.0.0.1:4174`. When it exits first, or is not ready within 15 seconds, print `lab-run: serve-out did not start on port 4174.` and exit 1. Stop it when the run ends, on success or on failure.
3. Launch Chromium with `chromium.launch()` from `@playwright/test`. Make five runs. Each run is a fresh context from `devices['Pixel 5']`, with the clock fixed through `page.clock.setFixedTime(new Date('2026-12-02T12:00:00'))` so the content does not depend on the day the lab runs. Through `context.newCDPSession(page)` send `Emulation.setCPUThrottlingRate` with `{ rate: 4 }`, `Network.enable`, and `Network.emulateNetworkConditions` with `{ offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 93750 }`. Those numbers are 1.6 Mbps down, 750 Kbps up and 150 ms of delay, in bytes per second.
4. Before the page loads, add an init script that observes `largest-contentful-paint` and `layout-shift` with `buffered: true`, and `event` with `durationThreshold: 16` and `buffered: true`. It keeps the last LCP start time, the sum of every layout shift whose `hadRecentInput` is false, and every event entry that has an `interactionId` above 0, with its `interactionId` and `duration`.
5. Open `http://127.0.0.1:4174/`. Wait for the level 1 heading `What do you need today?`, then wait 1000 ms. Read `lcpMs` and `clsBeforeInput`, and sum `encodedDataLength` from the CDP `Network.loadingFinished` events so far as `wireBytes`.
6. Tap through `INTERACTIONS` in order with `page.getByRole('button', { name: press, exact: true }).tap()`. After each tap wait for the level 1 heading named by that entry's `heading` to be visible, then 300 ms. After the last tap wait 500 ms. An error in a run (a heading that does not show within Playwright's default 5 seconds, or any other thrown error) is printed as `lab-run: <the error message>`, the server is stopped, no report is written and the exit code is 1.
7. Read `cls` (the full sum) and `inpMs`. For each `interactionId`, the interaction's latency is the largest `duration` among its entries. `inpMs` is the largest latency of all, which is the interaction-to-next-paint definition for fewer than 50 interactions.
8. Collect `requests` with `page.on('request')`, registered before the page opens, on the first tab only, as `{ type: request.resourceType(), path: new URL(request.url()).pathname }`.
9. Call `judge`. Write `artifacts/lab-run/lab-run-<short hash>.json` (the folder is created when missing) and print one line for each of LCP, INP, CLS, size and requests with its value, its budget and its verdict. Exit 1 when `overrun` is true, otherwise exit 0.

The report holds these keys, in this order, as indented JSON: `commit` (the short hash of HEAD), `buildCommit`, `at` (ISO time), `tool` (`playwright` from `node_modules/@playwright/test/package.json`, `chromium` from `browser.version()`, `node` from `process.version`), `host` (`cpu` from `os.cpus()[0].model`, `cores`, `platform`, `release` from `os.release()`), `device` (`profile: 'Pixel 5'`, the `viewport`, `deviceScaleFactor`, `userAgent`, `touch: true`), `cpuSlowdown: 4`, `network` (`downKbps: 1600`, `upKbps: 750`, `rttMs: 150`, `compression: 'gzip level 9'`), `interactions` (the list of button names), `runs` (the five `RunResult` values), `judged`, `budgets`.

### `scripts/serve-out.ts`

This is an addition to the file's behaviour, made on the file as ticket 29 leaves it (the folder it serves comes from `SERVE_DIR`, and the gzip mode does not touch that). Add `import { gzipSync } from 'node:zlib'` and `const GZIP = process.env['SERVE_OUT_GZIP'] === '1'`. In the function `send`, when `GZIP` is true, the status is 200, the content type starts with `text/` and the request's `Accept-Encoding` header contains the word `gzip`: replace the body with `gzipSync(body, { level: 9 })` and add the headers `Content-Encoding: gzip` and `Vary: Accept-Encoding`. A `HEAD` request still gets no body. Every other response is unchanged. With `SERVE_OUT_GZIP` unset the server behaves exactly as before.

### `e2e/experience-review.spec.ts`

Imports `test` and `expect` from `./accessibility-fixture.ts` and the type `Page` from `./privacy-guard.ts`, and runs at 360 by 740 unless a row says otherwise, with the clock fixed at 2026-12-02 and `window.print` stubbed as `guest-paths` does. The helpers `openStart`, `press`, `heading` and `handoff` are copied from `e2e/guest-paths.spec.ts` into the new file with the same bodies (they are not exported there, and that file is not changed). Every test calls `a11y.notApplicable(reason)` or `a11y.check(label)` once, as the fixture requires: X1 calls `a11y.check('about/empty')`, X6 and X7 call the checks named in their rows, and X2 to X5 call `a11y.notApplicable('X<n> repeats screens that G10 checks')` with their own row number. X1 to X5 begin with `test.skip(browserName !== 'chromium', 'screenshots, page.pdf and layout-shift are Chromium only')`. X6 and X7 run in both browsers.

The walk is one function in the file, `walkReview(page: Page, visit: (line: string) => Promise<void>): Promise<void>`, which follows "The review walk for X1" below and calls `visit('V<n>')` at each capture point. X1 passes a `visit` that measures and takes both PNGs. X5 passes a `visit` that does nothing.

Measurements. Function `measure(page: Page, line: string, width: number): Promise<Measure>` returns this object for the open screen. A value it cannot take is `null`, and the line is then `unverified` for the check that needs it. Text values are `textContent` trimmed, never `innerText`, so the strip's capital letters are not applied. `smallestTextPx` is the smallest computed `font-size` among visible elements in `body` that have a direct text node with a non-blank value, ignoring elements under `.print-only`; `smallTexts` lists the first 5 of those under 16 px, cut to 30 characters. `colours` is the computed `color` of those same elements; `fills` is the computed `background-color` of every visible element, not `rgba(0, 0, 0, 0)`. `h1Px`, `h2Px` and `bodyPx` are the computed font sizes of the first `h1`, the first `h2` (`null` when none) and `body`. `primaryHeightPx` and `primaryWidthPx` are the bounding box of the first primary element, `null` when there is none. `columnPx` is the bounding width of `header`'s parent.

```ts
type Measure = {
  line: string // V1 to V16
  width: number // 360 or 1280
  title: string // document.title
  h1: string
  focusIsH1: boolean
  strip: string // the text of the first header
  foot: string // the text of the footer, or ''
  notice: string // the text of #demonstration-notice
  columnPx: number // the width of the header's parent
  overflowPx: number // documentElement.scrollWidth minus clientWidth
  smallestTextPx: number // the smallest font size among elements with their own text, screen media
  smallTexts: string[] // up to 5 such texts, 30 characters each
  h1Px: number
  h2Px: number | null
  bodyPx: number
  primaryCount: number // elements whose class contains "_primary_"
  primaryHeightPx: number | null
  primaryWidthPx: number | null
  mediaCount: number // img, svg, picture, video, canvas, iframe
  shadowCount: number // elements with a box-shadow other than none, while nothing has focus-visible
  motionCount: number // elements with a transition duration or an animation name other than 0s or none
  colours: string[] // every distinct computed text colour
  fills: string[] // every distinct computed background colour that is not transparent
  negatives: { text: string; bold: boolean; colour: string; px: number; rowText: string }[] // each text node that holds the minus sign U+2212 followed by $; px is its parent's font size; rowText is the textContent of the parent's parent
}
```

The spec writes `artifacts/review/measurements.json` (all measures) and one PNG for each line and width, `artifacts/review/<line>-<width>.png`, with `page.screenshot({ fullPage: true })`. It records a PNG at 360 by 740 and again at 1280 by 800, taken by switching the viewport, and returns the viewport to 360 by 740.

Rows X1 to X7 are in the table below.

## The experience review

A reviewer who built none of the changes in this ticket reads the PNGs in `artifacts/review/`, the measurements and the PDFs, and fills in the record at the end of this ticket. The reviewer reads each PNG at both widths with an image viewer. A line is never `pass` on a measurement alone, and never `pass` on a picture alone.

**Results.** `pass`: every check that applies is met, from a capture and a measured value. `defect`: a check is not met. The line says which check, and the fix commit when it is fixed. A fixed defect is captured again and the line is then `pass`, with "fixed" in the note. `unverified`: the evidence for a check is missing, and the line says what is missing. `not yet built`: the screen or part is built by no ticket in the plan, and the line says which part.

**The checks.** Each check comes from `DESIGN.md`. A line lists the check numbers that failed or could not be judged.

| Check | What is judged | Source and value |
|---|---|---|
| C1 | One column, left-aligned text, a wide screen gets margins | `columnPx` at most 576 (36rem) at 1280; the text is left-aligned; no second column in the PNG |
| C2 | The primary button | At most one primary control. When there is one, `primaryHeightPx` at least 44 and, at 360, `primaryWidthPx` within 2 pixels of the column's content width. A screen whose action is a list of choices has none. |
| C3 | Nothing decorative or moving | `mediaCount` 0, `shadowCount` 0, `motionCount` 0; no card, no icon in the PNG |
| C4 | Type | `smallestTextPx` at least 16; `h1Px` 28; `h2Px` 20 when present; `bodyPx` 18; on V9 and V10 every `negatives` entry has `px` 24 and is bold, and the figures sit in a right-hand column (read from the PNG) |
| C5 | Colour | Every value in `colours` and `fills` is one of `rgb(243, 245, 241)`, `rgb(255, 255, 255)`, `rgb(25, 36, 31)`, `rgb(83, 99, 90)`, `rgb(49, 94, 72)`, `rgb(203, 211, 204)`, `rgb(111, 123, 115)`, or fully transparent. No red. |
| C6 | A shortfall | Each entry of `negatives` is bold, has the colour `rgb(25, 36, 31)`, and its `rowText` holds the word `short` |
| C7 | Strip, foot and notice | `strip` is the app name from `app.config.ts`, with ` FICTIONAL` when an example is loaded. `foot` offers `Blank sheet to print` and `About and limits`, and `Clear my work` only when work is held. `notice` is `demonstration build, fictional examples, not yet reviewed for public use` |
| C8 | Focus and title | `focusIsH1` is true after navigation. `title` is the registry title followed by ` - ` and the app name, with the registry titles `Start`, `Choose my assistance route`, `Start food assistance`, `Try a fictional example`, `Will my money last?`, `Sheet preview`, `Copy by hand`, `Clear my work` and `About and limits`. After a clear, the title is `No work is held on this page - ` and the app name |
| C9 | Words | Read in the PNG against `DESIGN.md` Words: labels in the person's own voice, a button that says what it does, short words, an unknown named, a day written `Day 5, Sat Dec 5`, no promise, no eligibility claim, none of the phrases `authored-content.md` bans |
| C10 | Balance | Read in the PNG at both widths: spacing follows the scale, rules sit between rows, nothing is crowded or left alone on a line, the figures column lines up. This is the check the brief marks unproven |
| C11 | Print | For the PDF lines P1 to P3 only: Letter paper, black on white, no fill, rows not split across pages, FICTIONAL on every page of an example, no FICTIONAL on the blank sheet |

**The lines.** Capture order is the walk in X1.

| Line | Screen and state | Checks that apply |
|---|---|---|
| V1 | Start, empty | C1 to C10 |
| V2 | Start, fictional (Dana loaded, `Back to my money picture` shown) | C1 to C10 |
| V3 | Try a fictional example, empty | C1 to C10 |
| V4 | Choose my assistance route, empty | C1 to C10 |
| V5 | Start food assistance, Somewhere else, outside link | C1 to C10 |
| V6 | Start food assistance, California, ZIP `94401` typed, the card of San Mateo County, outside link | C1 to C10 |
| V7 | Start food assistance, California, ZIP `89019` typed, then `Inyo County` chosen, outside link | C1 to C10 |
| V8 | Start food assistance, Somewhere else, fictional, after an outside link was opened and the tab closed | C1 to C10 |
| V9 | Will my money last?, Dana, fictional | C1 to C10 |
| V10 | Will my money last?, Renee, fictional | C1 to C10 |
| V11 | Blank week sheet, empty | C1 to C10 |
| V12 | Blank week sheet, after print | C1 to C10 |
| V13 | Copy by hand, blank sheet | C1 to C10 |
| V14 | Clear my work, fictional | C1 to C10 |
| V15 | Clear my work, nothing held | C1 to C10 |
| V16 | About and limits, empty | C1 to C10 |
| P1 | Printed picture, Dana (PDF) | C11 |
| P2 | Printed picture, Renee (PDF) | C11 |
| P3 | Printed week sheet, Dana's example (PDF) | C11 |
| P4 | Printed blank week sheet (PDF) | C11 |
| S1 | Stale content on a route screen | Recorded from the browser rows of ticket 29 (rows D2 to D4 of `stale-and-withdrawn`, with the ids of the rows that ran on the commit under review): `pass`, or `unverified` for the parts the Done note of ticket 29 lists |
| S2 | Withdrawn route | Recorded from the browser rows of ticket 29 (rows V2 and V3 on the withdrawn export): `pass` for what a person can reach, and `unverified` for a withdrawn food screen, which no export reaches and which ticket 29 proves at the unit seam only |

Rules for filling it in. Start shows seven entries when this review runs (`Work on my money`, `Start food assistance`, `Ask about a card bill`, `Continue my work`, `Check release-card terms`, `Try a fictional example`, `Print a blank week sheet`), which is the six that `DESIGN.md` lists and the blank sheet offer. The blank assistance worksheet offer (`A worksheet to keep by hand` and the button `Print the blank assistance worksheet`, ticket 21) is checked from a capture on V4 to V8. Each outside link's `Link not working?` line (ticket 29) is read under C9 on V5 to V8. A defect found at one screen and caused by a shared part (the frame, the strip, the foot) is recorded once on the first line that shows it and by reference on the others.

## Acceptance criteria

**Changed 2026-12-03:** The owner took San Mateo County, Indiana and Second Harvest out of the build and replaced them with California-wide food assistance by ZIP code or county. The decision, the table that says how older wording is read, and the new tickets 39, 40 and 41 are in `spec.md`, Revised Plan, entry 2026-12-03. Read it first. Where this note and a row below disagree, this note wins, and a row is read through that table. A row that cannot be read that way stops the ticket, which asks the owner. This ticket changes as follows.

- The ticket waits for 39 and 40 as well. The California screen is theirs.
- Line V4 is the chooser with two buttons, `California · CalFresh` and `Somewhere else`. Lines V6 and V7, row E22 and step 1 of the review walk are rewritten below in place. V6 and V7 are two California states. C1 to C10 apply to both, and on V6 the ZIP shows only in the box and in the chip `ZIP 94401`, and the reviewer looks for it in the address bar, the window title and any preview or sheet and finds it in none of them. On V7 the box is empty, because choosing a county empties it, and no ZIP shows.
- Ticket 40 rewrites rows G2, G3, G7 and G10 of `guest-paths` and the constants of that file for California. This ticket reads those rows as they stand after ticket 40 and edits none of them.
- No other line changes.

- [x] Named check: e2e `guest-paths` passes in `vp run check` on the commit under review, under the privacy guard and the shared accessibility fixture. The Done note lists the commit.
- [x] Named check: the suite `experience-review` passes in `vp run check`, rows X1 to X7. Rows X1 to X5 run in Chromium and are skipped in WebKit with the reason in the title. Rows X6 and X7 run in both.
- [ ] D1 is fixed as written: the rule is in `src/ui/styles/base.css`, and row X2 holds.
- [ ] D2 is fixed as written: `frame.tsx` and `frame.module.css` match the text above, and rows X3 and X6 hold.
- [x] The unit suite `lab-run-report` passes, rows J1 to J7, and the suite `serve-out` passes with rows H10 to H12.
- [x] `vp build` then `vp run lab` ran on a clean commit. The report `artifacts/lab-run/lab-run-<commit>.json` exists, its `buildCommit` has no `-dirty`, and its `judged.overrun` is false. A budget overrun stops the ticket, and the owner says what is cut. Nothing is cut or loaded lazily on the agent's own word.
- [x] The device profile, the network profile and each result are recorded in this ticket beside the budgets, in the Lab run record, from the report.
- [x] The lab run added no dependency. `package.json` gained only the script `lab`.
- [ ] Named check: the experience review is recorded in this ticket, one line for each of V1 to V16, P1 to P4, S1 and S2, each marked `pass`, `defect`, `unverified` or `not yet built`. Missing browser evidence is never recorded as a pass.
- [ ] The states reviewed are empty, fictional, after print and outside link. S1 and S2 record stale content and the withdrawn route from the browser rows of ticket 29, as the table says, and the blank assistance worksheet offer of ticket 21 is read on V4 to V8.
- [ ] Every line marked `defect` is either fixed with a re-capture, so the line reads `pass` with "fixed", or stopped and put to the owner. A defect whose fix needs a choice that `DESIGN.md` does not settle is put to the owner, not decided here.
- [x] The page caps hold: the picture of each example prints on at most 3 pages, the blank week sheet on 10, and Dana's filled week sheet on 4.
- [ ] Row E22 holds: the review record notes the `Back to start` button name and the two wordings left as written, and none is edited.
- [ ] The Done note says which of the checks C1 to C10 were read from a PNG and which from a measurement, and says that a physical phone, VoiceOver, 200 percent zoom by hand and real paper stay with ticket 35.
- [x] `vp run check` passes after the changes. The Done note holds the commit and the exit code.

## I/O and edge cases

| Row | Input or state | Expected outcome | Covered by |
|---|---|---|---|
| E1 | Start, then food help, with no money entered | The official route is reached in two presses: `Start food assistance`, then the place | `guest-paths` G1 |
| E2 | An outside link opened from a loaded example | The first tab still shows the screen and the example, the strip reads FICTIONAL, no text says anything was started, filed or submitted, and the one request has no Referer and no opener | `guest-paths` G4 |
| E3 | First load of the export | No larger than 200,000 bytes compressed (counted as `check-export` counts it), and no font or image request | `check-export`, X5, and the size and requests verdicts of the lab report |
| E4 | Lab run, largest contentful paint | The worst of five cold loads is under 2500 ms | Lab report, J3 |
| E5 | Lab run, interaction to next paint | The worst of five runs is under 200 ms | Lab report, J3 |
| E6 | Lab run, cumulative layout shift | The worst of five runs is under 0.1, and X2 shows no shift before the first input | Lab report, J3, X2 |
| E7 | Any guest screen at 320px wide and at 200 percent text size | No sideways scroll and every control at least 44 by 44 CSS pixels | `guest-paths` G10, and X1 for `about/empty` |
| E8 | A loaded example, on screen and on every printed page | The strip reads FICTIONAL on screen. Every page of the printed picture and of the printed week sheet carries FICTIONAL. The blank sheet carries none | X3, X4 |
| E9 | `vp run lab` on an export built at another commit | It prints `lab-run: out/ was built at <value>, not at <head>. Run vp build first.` and exits 1, with no report | Manual, recorded in the Done note |
| E10 | `vp run lab` on an export built from a dirty tree | It runs, and `buildCommit` in the report ends in `-dirty`. The ticket's recorded run is never such a report | The acceptance line |
| E11 | One run is over a budget | The line for that measure says `overrun`, the process exits 1 and the report is still written with `judged.overrun` true | J3, J5 |
| E12 | A font, image or fourth request in a run | The `requests` verdict is `overrun` | J4 |
| E13 | A budget exactly at its limit | LCP 2500, INP 200 and CLS 0.1 are over. 200,000 bytes passes | J3 |
| E14 | `serve-out` without `SERVE_OUT_GZIP` | No `Content-Encoding` header even when the request accepts gzip | H10 |
| E15 | `serve-out` with `SERVE_OUT_GZIP=1` and a request that accepts gzip | The JavaScript, stylesheet and document come back with `Content-Encoding: gzip`, and both policy headers | H11 |
| E16 | `serve-out` with `SERVE_OUT_GZIP=1` and a request that does not accept gzip | The plain bytes come back | H12 |
| E17 | A review line for a screen or part that no ticket in the plan builds | `not yet built`, naming the part. Never `pass`, never `defect` | The review record |
| E18 | A review line with no PNG or no measurement for a check | `unverified` for that check | The review record |
| E19 | Start shows fewer entries than the seven listed under the rules for filling in the record | V1 is a `defect` and names each missing entry. With all seven shown, V1 notes that the six entries of `DESIGN.md` and the blank sheet offer are all present | The review record |
| E20 | The example chooser, Renee's picture and the copy-by-hand screen are on the path and are reviewed | They are reviewed as V3, V10 and V13 | The review record |
| E22 | Lines V5 to V7 hold wording that earlier gates left as written, and ticket 07's text spells the button `Back to Start` | The record notes, on V6 and V7, that the strings of tickets 39 and 40 (S1 to S21 and F1 to F22) and the county's own words in each value are read as written; and on V5, that the app's one button name is `Back to start`, which the walk uses. None is a defect, none is edited here, and the owner confirms the wording at Gate 3 | The review record |
| L1 | `vp run lab` on an export built at HEAD | The process prints the five lines, writes `artifacts/lab-run/lab-run-<short hash>.json` with the keys in the order listed above, and exits 0 when `judged.overrun` is false, 1 when true | Manual run, recorded in the Done note |
| L2 | `vp run lab` with `out/index.html` missing or without the `build-commit` meta, or with port 4174 in use | It prints `lab-run: out/index.html has no build-commit meta. Run vp build first.` or `lab-run: serve-out did not start on port 4174.` respectively, exits 1 and writes no report | Manual, recorded in the Done note |
| E21 | A fix to D1 or D2 | A blank sheet still prints on 10 pages, Dana's filled sheet on at most 4, and no existing suite changes an expected value | X3, X4, `vp run check` |

**Unit rows, `scripts/lab-run-report.test.ts`.**

| Row | Input | Expected outcome |
|---|---|---|
| J1 | `judge([])` | Throws `no runs` |
| J2 | Five runs with LCP 900, 910, 905, 2400, 920 | `judged.lcpMs` is 2400, the worst, not the middle one. The same holds for INP, CLS and wire bytes |
| J3 | Each limit in turn: LCP 2499 and 2500, INP 199 and 200, CLS 0.0999 and 0.1, bytes 200,000 and 200,001 | The first of each pair is `pass`, the second `overrun`, except bytes, where 200,000 passes and 200,001 is `overrun`. LCP 2499.6 rounds to 2500 and is `overrun` |
| J4 | Requests: `document /`, `script /a.js`, `stylesheet /a.css` | `requestsClean` is true. With one `font` or `image` or `fetch` request added it is false. With only two requests it is false. With two scripts and no stylesheet it is false |
| J5 | One run with every measure over its budget | All five verdicts are `overrun` and `overrun` is true |
| J6 | Five runs that are all inside every budget | All five verdicts are `pass` and `overrun` is false |
| J7 | `INTERACTIONS` | It equals, value for value, the eight entries listed in this ticket. The test reads no other file |

**Unit rows, `scripts/serve-out.test.ts`.** The suite's helper `get(path, method = 'GET')` gains a third optional argument `headers: Record<string, string> = {}`, passed to `request` as `headers`; its other behaviour is unchanged. The existing `beforeAll` also writes `out/assets/a.js` into the fixture folder `dir` (after `mkdirSync(join(dir, 'out', 'assets'))`) with the content `'0123456789'.repeat(200)` (2,000 bytes), and the existing spawn's `env` gains `SERVE_OUT_GZIP: '0'` so a variable set in the shell cannot change H10. A second server is started from the same `dir` with `PORT` 4393 (ticket 29's row T2 uses 4392 in the same file) and `SERVE_OUT_GZIP: '1'`, in its own `describe` with its own `beforeAll` (same ready wait as the first) and `afterAll` (kills it). A helper `getRaw(port, path, method, headers)` returns `{ status, headers, body: Buffer }`, because a gzip body is not text. The `describe` of the default server holds H10 and the `describe` of the gzip server holds H11 and H12. A header name in an assertion is lower case, as Node reports it.

| Row | Input | Expected outcome |
|---|---|---|
| H10 | The default server, `GET /assets/a.js` with `Accept-Encoding: gzip` | 200, no `content-encoding` header, the body is the plain file |
| H11 | The gzip server, `GET /assets/a.js` and `GET /` with `Accept-Encoding: gzip` | 200, `content-encoding: gzip`, `vary: Accept-Encoding`, both policy headers, and `gunzipSync(body)` equals the file's bytes |
| H12 | The gzip server, `GET /assets/a.js` with no `Accept-Encoding`, then a `HEAD` with `Accept-Encoding: gzip`, then a missing path with `Accept-Encoding: gzip` | The plain bytes with no `content-encoding`. The `HEAD` has the encoding header and no body. The 404 is not encoded |

**Browser rows, `e2e/experience-review.spec.ts`.**

| Row | Input or state | Expected outcome |
|---|---|---|
| X1 | The review walk, below, at 360 by 740 and at 1280 by 800 (Chromium) | For each of V1 to V16 and each width, one PNG exists under `artifacts/review/`, `measurements.json` holds the `Measure` for it, and the file exists and is not empty. `a11y.check('about/empty')` passes on V16. The test calls no assertion on a measured value |
| X2 | Start at 360 by 740 with an observer for `layout-shift` installed before load, and no tap yet | After the heading shows and 1000 ms, the sum of shifts is under 0.01 |
| X3 | The Dana example's picture, then Renee's, then Dana's week sheet, each printed with `page.pdf({ format: 'Letter', preferCSSPageSize: true })` (Chromium). Dana's picture: Start, `Try a fictional example`, `Load Dana's example`. Renee's: the same from a fresh page, with `Load Renee's example`. Dana's sheet: from Dana's picture press `My week sheet`, then `Preview and print` | The picture PDFs have at most 3 pages and every page's squashed text (`squash` from `./support/pdf-text.ts`) starts with `FICTIONAL`. The week sheet PDF has at most 4 pages and every page's squashed text holds `FICTIONAL`. The PDFs are saved as `artifacts/review/picture-dana.pdf`, `picture-renee.pdf` and `week-sheet-dana.pdf`. Page texts come from `pdfPageTexts` in `./support/pdf-text.ts` |
| X4 | The blank week sheet printed with an example loaded, then after Clear my work (Chromium) | Both PDFs have 10 pages and no page's text holds `FICTIONAL`. Saved as `artifacts/review/blank-with-example.pdf` and `blank-after-clear.pdf` |
| X5 | `page.on('request')` registered on the first tab before `page.goto`, then the whole walk with `visit` doing nothing, collecting `request.resourceType()`, the method and the URL | The list is exactly three entries: a `document` for `http://127.0.0.1:4173/`, one `script` and one `stylesheet`, all GET and all same-origin, so no `image`, `font`, `media` or `fetch` appears at any time. The outside request of V8 is made by the new tab and is not in this list |
| X6 | On Dana's picture on screen at 360 by 740 | `main > table[role="presentation"]` has the computed display `block`, `getByRole('table')` finds exactly 1 table (the day by day one), the heading is focused, and `a11y.check('picture/fictional')` passes |
| X7 | A fictional session on the Clear screen, then Clear my work now | The heading `No work is held on this page` is focused, so the wrapper did not remount the screen. `a11y.check('clear/empty')` passes |

**The review walk for X1.** After `openStart`:

1. V1 at Start. Press `Start food assistance`: V4. Press `Somewhere else`: V5. Press `Choose a different place`, then `California · CalFresh`, and type `94401`: V6. Clear the box, type `89019`, and choose `Inyo County` in the list `Choose my county instead`: V7. Press `Choose a different place`, then `Back to start`.
2. Press `Print a blank week sheet`: V11. Press `Print this sheet`: V12. Press `Copy by hand instead`: V13. Press `Back to the sheet`, then `Back to start`.
3. In the footer press `About and limits`: V16. Press `Back to start`.
4. Press `Try a fictional example`: V3. Press `Load Dana's example`: V9. Press `Back to start`: V2.
5. Press `Start food assistance`, then `Somewhere else`. Open the national directory link (`https://www.usa.gov/state-social-services`) as `guest-paths` does, wait for the new tab, close it, and bring the first page to the front: V8.
6. Press `Choose a different place`, `Back to start`, `Back to my money picture`. In the footer press `Clear my work`: V14. Press `Clear my work now`: V15. Press `Back to start`.
7. Press `Try a fictional example`, then `Load Renee's example`: V10.

At each line, record the capture after the heading is focused, at 360 by 740, take the PNG, change the viewport to 1280 by 800 and take the second PNG, then return to 360 by 740.

## The lab run record (filled in at build)

| Item | Value |
|---|---|
| Commit and `buildCommit` | 3dd1ca9 and 3dd1ca9, a clean tree with no `-dirty` (the dirty 399c7b7 run it replaces is in the Comments of 2026-12-09) |
| Date and time | 2026-12-09, 19:42:21Z (default motion) and 19:43:04Z (reduced motion), the times ticket 34 read from the reports |
| Host (CPU model, cores, system) | Apple M5 Max, 18 cores, darwin 27.2.0 |
| Chromium and Playwright versions | Chromium 159.0.8154.6, Playwright 1.65.1, Node 26.9.0 |
| Device profile | Pixel 5 from Playwright, with its viewport, scale factor and user agent from the report |
| CPU | Slowed 4 times |
| Network | 1.6 Mbps down, 750 Kbps up, 150 ms delay, gzip level 9 from `serve-out` |
| Largest contentful paint, worst of five, against 3,300 ms (the owner's budget of 2026-12-09, "option 2") | Default motion: worst 3,116 ms, pass. Reduced motion: worst 3,064 ms, pass |
| Interaction to next paint, worst of five, against 200 ms | Default motion: worst 104 ms, pass. Reduced motion: worst 96 ms, pass |
| Cumulative layout shift, worst of five, against 0.1, and the part before the first tap | Default motion: 0 and 0, pass. Reduced motion: 0.0015 and 0.0015, pass (unchanged) |
| First load on the wire, against 650,000 bytes (the owner's budget of 2026-12-09), and the `check-export` figure | Default motion: 630,039 bytes, pass. Reduced motion: 429,805 bytes, pass. The `check-export` figure was 309,810 of 310,000 on that commit (`FIRST_LOAD_LIMIT_BYTES`, a separate check) |
| Requests, against 15 (the owner's budget of 2026-12-09) | Default motion: 13, pass. Reduced motion: 10, pass |
| Report path | `artifacts/lab-run/lab-run-<commit>.json`, and `lab-run-<commit>-reduced-motion.json` for `LAB_REDUCED_MOTION=1` |
| Not measured | A physical phone, other networks, Safari |

## The experience review record (filled in at build)

| Line | Result | Checks failed or unjudged | Evidence and notes |
|---|---|---|---|
| V1 to V16, P1 to P4, S1, S2 | | | |

## Readings

The spec, the PRD and `DESIGN.md` did not settle these. The ticket is built on the default. The owner can change one at Gate 3.

| # | Choice | Default taken |
|---|---|---|
| 1 | Whether the Gate 1 lab run happened, and whether this run repeats it | It did not happen: ticket 13 row D10 says the timings were not measured. This is the first run. Ticket 34 and Gate 3 repeat it |
| 2 | The tool for the throttled run | Chromium from the installed `@playwright/test`, driven over the DevTools protocol (`Emulation.setCPUThrottlingRate` 4, `Network.emulateNetworkConditions`). No dependency is added, so no word from the owner is needed |
| 3 | The device profile | Playwright's `Pixel 5`, which is a mid-range phone profile. The CPU is slowed 4 times on the host named in the report. This is an emulation, not a measured phone, and the report says so. A physical phone stays unverified and goes to ticket 35 |
| 4 | Compression in the lab | `serve-out` sends plain bytes, and the host serves gzip or brotli. The budget is a compressed size, so the lab server gzips at level 9 when `SERVE_OUT_GZIP=1`. Without it the trial run's paint was 2.23 s against 0.94 s. The mode is off by default, so no other test changes |
| 5 | How many runs and which value is judged | Five cold loads, each in a fresh context, and the worst value of the five is judged. A single outlier stops the ticket. The run is not repeated until it passes |
| 6 | How the three timings are read | The largest contentful paint is the last candidate before the first tap. The interaction to next paint is the longest of the eight taps in `INTERACTIONS`, covering the heaviest screens of the guest paths. The layout shift is the sum of shifts without recent input over the load and the eight taps. The sum is stricter than the usual largest-window figure |
| 7 | The clock in the lab | Fixed at 2026-12-02 so a later date cannot make the route records stale and change what renders |
| 8 | Where the review lives | This ticket's record, with the PNGs, the measurements and the PDFs under `artifacts/review/`, which is not tracked. The lab report is JSON under `artifacts/lab-run/` |
| 9 | What the review covers beyond the screens named in the title | The example chooser (V3), Renee's picture (V10), the copy-by-hand screen (V13) and four print lines. They are on the paths. The screens of tickets 14 to 25 are reviewed at Gate 3 and in ticket 24, not here |
| 10 | Stale content and the withdrawn route | Ticket 29 is built before this review, so S1 and S2 are recorded from its browser rows (D2 to D4, V2 and V3). A withdrawn food screen is reachable in no export, so that part of S2 is `unverified` |
| 11 | Whether a screen with no primary button is a defect | No. `DESIGN.md` says each screen has one primary button, and the rule is checked as "at most one", because Start and the chooser take a choice from a list |
| 12 | The fix for D1 | A minimum height of the screen on `#root`, so the notice sits below the first screen in both states. The cost is a short scroll on a short screen. The notice stays a static line in `index.html`, which the deploy check reads |
| 13 | The fix for D2, and whether the picture should print at all | The picture keeps printing, and every page carries FICTIONAL through a repeating table header, tried against both examples. The alternative, removing the picture from print, would change ticket 10's row F2b and is the owner's call |
| 14 | When this ticket runs | It runs after tickets 17, 19 to 22 and 27 to 29 in the build order, so the lines that depend on them are checked, not deferred. Ticket 34 repeats the review |
| 15 | A budget overrun | The ticket stops. The owner says what is cut. Lazy loading is not available, because nothing may be requested after the first load |
| 16 | The lab's own failure messages and its wait for the server | `lab-run: serve-out did not start on port 4174.` after 15 seconds, `lab-run: out/index.html has no build-commit meta. Run vp build first.`, and `lab-run: <error message>` for an error inside a run. They are developer messages, not words a person reads, and they carry the exit code 1 |
| 17 | Where the review's browser helpers live | `openStart`, `press`, `heading` and `handoff` are copied into `e2e/experience-review.spec.ts`, so `guest-paths` is not changed. A later ticket may move them to `e2e/support/` |
| 18 | How a printed page is judged to carry FICTIONAL | The picture's page text, with white space removed, starts with `FICTIONAL` (the repeating header is painted first). The week sheet's text holds it anywhere on the page (its fixed strip). Both were tried on Dana and Renee against build d4d7953 with the fix applied by hand, and gave 3 pages each for the pictures and 4 for Dana's sheet |
| 19 | Why these tickets are in Blocked by | 29 edits `scripts/serve-out.ts` and `scripts/serve-out.test.ts`, and this ticket adds the gzip mode and rows H10 to H12 to the same files; its browser rows give S1 and S2. 21 gives the worksheet offer, 19, 20 and 27 give the Start entries, and 17, 22 and 28 give the picture's added section and buttons, all of which the review looks at. The port 4393 for the gzip test server avoids ticket 29's port 4392 |

## Questions for the owner

None that block. Readings 3, 13 and 14 are the ones most worth a second look.

## Comments

- Deferred 2026-12-03: the owner cut this ticket for now to reach the Dec 10 end ("approved, the cut and record leave as unverified for now. we'll go back to it after we're done with this."). Its acceptance check reads unverified at Gate 3 until it is built.
- **Review walk on a frozen build, 2026-12-08 (the coordinator, on the owner's "we can do those right now").** A frozen copy of 5f03206 was built outside the checkout and served with its real headers; walkers drove Chromium and WebKit at 390, 1280, 320 and 640 with 200 percent text, three reviewers (design against the mockup, ease of use, accessibility) filed findings, and a skeptic reproduced each one before it was kept. Report: `.scratch/first-build/team/review-12/report.md` (git-ignored, with screenshots and scripts in the same folder). This covers the experience review only: the ticket's own browser suite and rows under `vp run check` on one commit are still to be written into the repository, and the ticket stays deferred until then.
- **The owner's answer, 2026-12-08: "Size and speed targets: raise targets".** The ticket's lab budgets (200,000 bytes, 3 requests, LCP 2,500 ms) predate the landing page. Measured on the frozen walk: 371,852 bytes with gzip, 9 requests, simulated-lab LCP 2.64 to 2.67 s. New budgets, set by the coordinator from those measurements with headroom: 400,000 bytes, 10 requests, LCP 3,000 ms on the ticket's lab profile. The real lab run (`vp run lab`, five runs) is measured against these; a run over them goes back to the owner. The app's own first-load limit (`FIRST_LOAD_LIMIT_BYTES`, 305,000) is a separate check and is unchanged.
- **Fixes, stage A (2026-12-08, builder; not committed; Status and boxes are the coordinator's).** Layout and accessibility fixes from the review walk, each with a row in `e2e/guest-review-fixes.spec.ts` written first and seen failing. RA1 (review-12 F-01): About's head stacks the title above Close when the dialog is narrower than 14 text-widths (a container query, so a root font size of 200 percent and the browser's own setting both count); at 320 by 640 with 200 percent text the title is three lines of whole words, Close is 44 by 44 or more, and the text has about 290 px and scrolls. RA2 (F-02): under 64em, choosing a day scrolls its panel to the top of the window and puts focus on its heading; each choice counts, so choosing the day that is already chosen shows it again, and nothing is left over to move the page later (rows RA2c, RA2d for Enter); the panel's own "Back to how long it lasts" is in view with it and returns the area to How long it lasts, but it is not a way back to the day on the calendar, which is open and needs the coordinator's ruling; at 1280 nothing moves. RA3 (F-03, F-04, review-24 F3): phone calendar figures are 13 px (the dagger alone keeps 0.75em; a figure that needs more than a card's width is set smaller to fit, down to the old 9.75 px, so a balance of $1,000 or more keeps the calendar, row RA3d); a cost's name now stands over its amount with the card's whole width, so "Contact" is whole at 320 and 390 and a longer name is cut after about 30 px of letters, as the mockup cuts it, inside the same 56 px card (CB30 holds); the full name is in the panel that RA2 brings into view. RA4 (F-05, review-24 F1): the sheet's two wide parts show a shade at the edge that has more behind it (CSS only, four gradients, screen only; the shade is the control-edge token, 3 to 1 or more against the paper, row T26b; the regions were already named tab stops); paper is unchanged (RA4b). RA5 (F-06, review-24 F7): Escape closes the open panel from anywhere on the page and leaves focus where it was (not when focus is in the Motion dialog); a keyboard focus that scrolling cannot bring out from under the open panel closes the panel (WCAG 2.4.11); the dock's keyboard clearing already held at 1024, 1280 and 1366 (RA5a passes before and after). RA6 (review-24 F2): the tabs and Ask Wren flow as one line of words, so Ask Wren shares the last row of the tabs (Enter, Calendar, Week sheet, Food; then Credit and ID with Ask Wren) at 320, 360, 390 and 430, header 155 px where it was 198. Two existing rows were rewritten because choosing a day now moves focus on a phone: CB2 and CB43 of `money-calendar.spec.ts` put focus back on the day before the step they test. Held: the dock still covers some text at the first screen of the week sheet and the picture at 1024 to 1366 (a fixed overlay; the page scrolls it clear and Tab is kept clear of it, as tickets 58 and 61 decided); a header of two rows including the logo row cannot hold at 320 (the five tabs, Ask Wren and the name need more than two lines of 288 px), so the logo row stays and the controls are two rows; the cell shows a cut name for a long cost name, and a count line for one cost ("1 cost") would be a new string, not added. Walk ids: review-12 F-01, F-02, F-03, F-04, F-05, F-06 and review-24 F1, F2, F3, F7.
- **The coordinator's correction to the stage fixes-A record (2026-12-08).** After round 2, under 64em "Back to how long it lasts" puts focus on the chosen day's own button in the grid and scrolls it into view (`onBack` in `money.tsx`, `data-date` on the day buttons); from 64em focus stays on the How long it lasts heading (RA2e). So the way back to the day is built and needs no ruling. The rewritten existing rows are CB2, CB43 and CB33 (`e2e/money-calendar.spec.ts`). RA2a's new back-path lines and CB33's were changed before the code but not run red; every other new row was seen failing first. The header at 320 is the logo row plus two rows of controls (three lines, from four), because five tabs, Ask Wren and the name cannot share two lines at 320. The resting dock can still cover some text on the first screen at 1024 to 1366 (the page scrolls it clear, and Tab is kept clear of it, as tickets 58 and 61 decided).
- **Fixes, stage B (2026-12-08, builder; not committed; Status and boxes are the coordinator's).** Print fixes from the review walk, each with a row in `e2e/print-fixes.spec.ts` written first and seen failing. PF1 (review-12 F-08): in print the calendar's month grid and each week row are `break-inside: avoid`, the key stays with the grid, each Cash and card row (`.dlRow`) and each `.row` is whole; Dana's and Renee's pictures print on 3 pages with one weekday row, the grid, "Plan ends" and the key on one page, and each Cash and card figure with its label and its "does not include" note (cap 3 holds; a list at 390 also stays at 3 because the list table itself breaks between rows). PF1c (F-12, one-class fixes): "Show as a list", the My week sheet row, the whole Next step section and its buttons, the DOES_NOT_FIT line and the links row are now `screen-only`, so they no longer print on the picture (this also frees room, which is why the calendar now fits page 1). PF2c and PF2d (round 1): the list that stands in for a calendar that does not fit prints without its screen sentence, and the key draws a short day as the calendar does on paper. PF2 (F-09): on paper the short-day hatch is a band along the foot of a calendar cell and a strip at the left edge of a list row, never under a word; the probe paints every letter transparent and counts dark pixels inside each word's box (none behind the words; Chromium only, because WebKit's policy refuses the CSSOM paint); the heavy border, bold and the word short are unchanged. PF3 (F-10): the `ways` section of a food route card may break between its ways (`BREAKS_BETWEEN_ROWS` in `sheet-view.tsx`; a way's name keeps `break-after: avoid`, and each way's blocks sit in a `data-sheet-way` group with `break-inside: avoid`, so a way is whole when it fits a page; PF3b checks this), so the Inyo card starts "Ways to apply" and BenefitsCal on page 1 and still prints on 4 pages. This changes ticket 40's K39 ("no section is split"): the rewritten K39 allows the ways section only. PF4 (review-24 F5): see the comment in ticket 24. Not fixed, outside this stage or needing words or a feature: review-12 F-13 (the California screen's own print), F-14 (the gap in the "To continue on the website" box), F-15 (Cash and card figures on their own rows in print); review-24 F8, F9, F10 (week sheet print nits), F4, F6, F16 (words; see ticket 24). Walk ids: review-12 F-08, F-09, F-10, F-12; review-24 F5.
- **Stage suite (2026-12-09, builder; not committed; Status, boxes and the Lab run record table are the coordinator's, so the record is here).** Built on HEAD 399c7b7 with a dirty tree; the lab reports read `buildCommit` 399c7b7-dirty, so a run on a clean commit is still to be made after the commit. No dependency, no new word, no Dana or Renee value touched.
  - **Rows and where they pass** (`vp run check` exit 0, 9/9 tasks; the first full run failed one WebKit row of `motion-polished.spec.ts`, MB15, that passes alone and on the rerun). `e2e/experience-review.spec.ts`: X1 (the walk of V1 to V16, 32 PNGs and `measurements.json` under `artifacts/review/`, `a11y.check('about/empty')` on V16), X2, X3, X4, X5, X6, X7 pass in Chromium; X1 to X5 are skipped in WebKit (the reason is in the skip), X6 and X7 pass in both. `guest-paths` G1, G2, G4 to G10 pass in both browsers (G3 went with Indiana in ticket 40). `scripts/lab-run-report.test.ts` J1 to J7 pass, `scripts/serve-out.test.ts` H10 to H12 pass (port 4393). L1, L2, E9 and E10 by hand, below.
  - **Seen failing first.** X3 failed on the build as it was ("Dana's picture, page 2 starts with FICTIONAL"): D2 is real. H11 and H12 failed before the gzip mode existed. J1 to J7 and the guest-paths Sign up lines in G7 are new or are guards: they passed when first run, because the module, or the page, was already right (J rows were written together with the module). X2 passes on the build as it was: **D1 is not seen and its fix was not made** (the notice is now in the app's foot, inside `#root`; `index.html` holds no notice; CLS before any tap is 0.0015 at most), so X2 is a guard. X4, X5, X6, X7 are guards.
  - **D2 (first built as a page margin box, rebuilt after review round 1; see the round-1 bullet below).** The first build used `@page example { @top-left }`, which only Chromium draws, so Safari and Firefox printed the word on page 1 only. That is an honesty gap (authored-content rule 5), not a look trade, so it was replaced. Now `src/ui/shell/frame.tsx` wraps `main` in a presentation table, outside `main`, whose `<thead>` holds the `.print-only` FICTIONAL line and whose body cell holds `main` (the ticket's table is inside `main`, which would change `main > *` for `motion.css` and `moves.ts`; a table around `main` leaves it as it was). The wrapper depends on the screen id only (not `sheet`, `week-sheet`, `copy`), so the tree does not change when the Clear screen empties the session. On screen every part is a block and the header is not drawn (`frame.module.css`, `.run`); on paper it is a table with a header group that browsers repeat on every page. The margin box and the named page were removed from `print.css` (it is as at HEAD again). Existing row F2b of `fictional-example` reads `.print-only` instead of `main .print-only` (the line is no longer inside `main`; its expected values are unchanged), and X6 reads the structure.
  - **Rows rewritten for the site as it is, with reasons.** X5: the ticket's "exactly three requests, no image, font or media" predates the opening page; it is now at most 10 requests in the whole walk, one document, all GET, all same-origin, static types only (document, script, stylesheet, image, font, media). X3's cap for Dana's filled week sheet is 5 (ticket 60 row RZ7, owner's cap), not 4. X1's measure `strip` is the header's text and a new field `fictionalTag` holds the `FICTIONAL: <NAME>` tag. X1 closes About by its Close button. Row `requestsClean`/J4 now means: one document, at most 10 requests, only static types; BUDGETS gained `requests: 10`, `firstLoadBytes: 400000`, `lcpMs: 3000`; J3 pairs are 2999/3000 and 400,000/400,001. G7 gained a press of `Sign up` and its note. The header comment of `guest-paths.spec.ts` names the opening page, the Sign up row and ZIP or county.
  - **Lab (`vp run lab`, port from `LAB_PORT`, default 4174 as the ticket says; I ran it on 4191).** Pixel 5 (393 by 727, scale 2.75), CPU 4 times, 1.6 Mbps down, 750 Kbps up, 150 ms, `serve-out` with gzip level 9, five cold loads, clock 2026-12-02, Chromium 159.0.8154.6, Playwright 1.65.1, Node 26.9.0, Apple M5 Max (18 cores, darwin 27.2.0). The opening page is read first (its Skip button, network idle, 1 s), then the Skip button and the eight taps. **The runs are over three of the owner's budgets, so this goes back to the owner; nothing was cut and no budget changed.**
    - Default motion (the ticket's profile as written; loads the opening page's motion chunk and the 540p film): LCP median 3,148 ms (worst 3,164) against 3,000 **overrun**; INP median 104 ms against 200 pass; CLS 0 (0 before the first tap) against 0.1 pass; first load 629,937 bytes on the wire against 400,000 **overrun**; 13 requests (the document, 4 stylesheets: boot.css, the app's, the opening page's and its motion one; 4 scripts: the app's, the runtime, the opening page's and its motion one; 2 images, 1 font, the film) against 10 **overrun**. Report: `artifacts/lab-run/lab-run-399c7b7.json`.
    - Reduced motion (`LAB_REDUCED_MOTION=1`, the setting the owner's measurement of 2026-12-08 used): LCP median 3,100 ms (worst 3,104) **overrun**; INP 96 ms pass; CLS 0.0015 pass; 429,702 bytes **overrun** (document 850, JS 278,373, CSS 28,195 plus the landing's, two images 97,780, font 12,004, headers); 10 requests, pass. Report: `artifacts/lab-run/lab-run-399c7b7-reduced-motion.json`. The build has grown since the frozen walk's 371,852 (JS 273,986 then, 278,373 now, and a second landing picture).
    - Hand checks: E9 (`out/` stamped abc1234) prints `lab-run: out/ was built at abc1234, not at 399c7b7. Run vp build first.` and exits 1; L2 with the meta removed prints `lab-run: out/index.html has no build-commit meta. Run vp build first.`, with the port taken `lab-run: serve-out did not start on port 4191.`, both exit 1, no report; E10: the dirty tree runs and the report says `399c7b7-dirty`. The interaction time is the longest of the Skip tap and the eight taps.
  - **Lines S1 and S2.** The `stale-and-withdrawn` suite and the withdrawn export do not exist (ticket 29 is not built). S1 (stale content on a route screen): pass from the browser rows K18 and K19 of `food-california` and RS10 of `credit`. S2 (withdrawn route): unverified, no export reaches it.
  - **Held, cut or wrong outside the stage.** D1's rule (`#root { min-height: 100vh }`) was not added: its cause is gone and it would lengthen every page. Measured in X1 (not asserted), V9 and V10 have a smallest text of 9 px on a phone (the calendar chips) and V1 and V2 of 12 px. Dana's filled sheet cap in the ticket text (4) is stale (5). Not built: the review record's V/P lines (the reviewer reads `artifacts/review/` and the PDFs).
  - **Review round 1 fixes (2026-12-09, builder; not committed).** (1, 4) `scripts/lab-run.ts`: the launch, the five runs and the close are inside one try, `browser.close()` cannot stop the kill, and a failure prints `lab-run: <message>` and stops the server (run with `PLAYWRIGHT_BROWSERS_PATH` pointing nowhere: the message printed, exit 1, no process left on the port; it was confirmed by reading before, not run red). (2) X5 now marks the requests seen when the opening page has loaded and fails on any script or stylesheet asked for after it (a guard; the title's claim is now checked). (3, 6) D2 is rebuilt to work in every browser that prints a table header: `src/ui/shell/frame.tsx` and `frame.module.css` as in the D2 bullet above; the margin box is gone. X3 was seen failing with the margin box removed (page 2 had no FICTIONAL) and passes with the table; X6 was seen failing before the table (it reads `table[role="presentation"] > thead .print-only`, the body `main`, one `.print-only`, hidden on screen, in Chromium and WebKit). **Not proved in Safari or Firefox:** no engine but Chromium can make a PDF here, so a repeated header in WebKit and Gecko is the standard behaviour of a table header and is not seen. The wrapper broke four things that read a bare `td` or `table`, which were fixed: `td:last-child .ring` in `calendar.module.css` matched the wrapper's cell (rings on phones were 6 px narrower; it is now `.table td:last-child .ring`), and the rows EX3 and NP1 of `example-people` (`ancestor::td` now `ancestor::td[1]`, as PL3b to PL3d already read) and CB2 of `money-calendar` (`closest('table')` is now `closest('table:not([role="presentation"])')`) read the nearest cell and table. No expected value changed. F2b reads `.print-only` (the line left `main`). (5, 7) The request breakdown and tap count above are corrected, and the Lab run record table is filled from the rerun on the final build (still a dirty tree).
- **Open for the owner (2026-12-09): the lab run is over three of the new budgets.** Default motion (the ticket's profile): LCP median 3,120 ms (worst 3,124) against 3,000; 630,054 bytes against 400,000; 13 requests against 10. Reduced motion: LCP 3,052 (worst 3,060), 429,819 bytes, 10 requests (pass). INP and CLS pass. The weight is the opening page the owner asked for (its motion chunk, the door film at 540p and the second landing picture). The owner chooses: cut weight (for example start the film only after first paint, smaller pictures) or set new budgets; the coordinator changes neither. The figures are from 399c7b7-dirty and are re-measured on the clean commit after the owner's answer.
- **The owner's answer, 2026-12-09: "option 2"** (raise the targets to fit, offered as about 650,000 bytes, 15 requests and 3.3 s). New lab budgets: 650,000 bytes with gzip, 15 requests, LCP 3,300 ms; INP 200 ms and CLS 0.1 unchanged. `BUDGETS` in `scripts/lab-run-report.ts` and rows J3 and J4 follow, then the lab runs again on the clean commit and its medians replace the dirty figures in the Lab run record.
- **Lab run record, clean commit 3dd1ca9 (2026-12-09), on the owner's budgets of 2026-12-09.** Pixel 5 profile, CPU 4x, 1.6 Mbps, gzip level 9, five runs, worst of five judged. Default motion: LCP 3,116 ms (budget 3,300), INP 104 ms (200), CLS 0 (0.1), 630,039 bytes (650,000), 13 requests (15): all pass. Reduced motion: LCP 3,064 ms, INP 96 ms, CLS 0.0015, 429,805 bytes, 10 requests: all pass. Reports: `artifacts/lab-run/lab-run-3dd1ca9.json` and `lab-run-3dd1ca9-reduced-motion.json` (untracked). The live site serves 3dd1ca9.
- **Boxes read against the Comments, 2026-12-09 (housekeeping before Gate 3; nothing was run or built here).** Ticked: `guest-paths` in `vp run check`; `experience-review` X1 to X7; the unit suites `lab-run-report` (J1 to J7) and `serve-out` (H10 to H12); the lab run on the clean commit 3dd1ca9 against the owner's budgets of 2026-12-09, with its profile and results (the Lab run record table above now holds that run, in place of the dirty 399c7b7 figures); no dependency added by this ticket; the page caps (pictures 3, blank sheet 10, Dana's filled sheet 5 as ticket 60 row RZ7 and the owner's "page counts: accept new count" have it, the ticket's 4 being stale); `vp run check` exit 0. The check also passes on 5e07dda, the live commit, per the coordinator's note of 2026-12-09.
  - **Still open, and the Status stays `needs-triage`.** (1) The experience review record: the ticket's table "V1 to V16, P1 to P4, S1, S2" is still empty. The walk of 2026-12-08 (`.scratch/first-build/team/review-12/report.md`) and the 32 PNGs and `measurements.json` under `artifacts/review/` are the evidence to read, but no line is marked `pass`, `defect`, `unverified` or `not yet built`, with the checks C1 to C10 that failed or were unjudged, and the Done note does not say which checks came from a PNG and which from a measurement. This also covers the boxes "states reviewed", "every `defect` line fixed or put to the owner", row E22 (the notes on `Back to start` and the two wordings left as written) and the line about a physical phone, VoiceOver, 200 percent zoom by hand and real paper staying with ticket 35. S1 reads `pass` from rows K18 and K19 of `food-california` and RS10 of `credit`; S2 (withdrawn route) is `unverified`, because ticket 29 was never built and no export reaches it. (2) D1: the rule `#root { min-height: 100vh }` was deliberately not added (the builder's stage note: its cause is gone and it would lengthen every page; X2 holds as a guard and the shift before the first tap is 0.0015 at most). The box reads "as written", so it needs the coordinator's ruling that X2 is the proof, or the rule added. (3) D2: built as a presentation table around `main` (outside it), not inside `main` as the ticket's text has it, for the reasons in review round 1; X3 and X6 hold as rewritten, but the box reads "as written", so it needs the same ruling. (4) The ticket's `Blocked by` still names 19, 20, 21 and 29, which were never built; their lines (the worksheet offer on V4 to V8, S2) can only read `unverified` or `not yet built`.
- **The coordinator's rulings on D1 and D2 (2026-12-09), on the owner's standing word.** D1: the `#root { min-height: 100vh }` rule is not added, because the older-browser notice now sits in the app's foot inside `#root` and the layout shift before any tap measured at most 0.0015 (the lab's CLS passes); the box reads as settled by this measurement. D2: built differently from the ticket text (a page margin box from page 2, page 1 keeping its in-flow line) because the ticket's thead wrapper would break the motion selectors; proven in Chromium, and Safari and Firefox may show the mark on page 1 only, which is carried to Gate 3.
