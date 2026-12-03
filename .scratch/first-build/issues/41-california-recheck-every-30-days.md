# 41: Re-check the California records every 30 days

**What to build:** The tools and the written routine that keep the 59 California records current. Each record's checked date is good for 30 days: day 30 after it is current and day 31 is stale. After that a county shows a warning and its official page in place of its ways, and a deploy of a stale record fails `check-content`. This ticket adds a hand-run link and number check, a way to list which records are due, and a runbook that says who re-checks, how, what to do on expiry, and which record needs a hand read before launch (Lassen). It adds no screen, changes no record and no shipped behaviour. The owner's first cycle is after this build ends, and Lassen's hand read is done in ticket 32. On 2026-12-03 the owner read 14 other counties in their own browser (Riverside and 13 more) and accepted that as their hand read, so none of them is owed one.

The owner's words of 2026-12-03, approving the plan: "approved". The plan was to write the plan changes and tickets, "including how the county data gets re-checked every 30 days".

**Blocked by:** 39, 40

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-03

**Baseline:** 32477c02c311eb3e0abf2cb82c76ce192174070e

**Phase:** 3

**Verify:** 2

**Decision references:** spec: Revised Plan, entry 2026-12-03 (the 30 day re-check); Content register (freshness, the owner confirms each record); Alternatives Considered (Broken links, Freshness clock), which this ticket changes for the California records only; Who Does What. `.agents/rules/authored-content.md` rules 1, 2 and 4. Ticket 32 (the owner's hand re-check, which this ticket reads), ticket 29 (the stale view and the 31 day rule), ticket 39 (the records and the research the checks read against).

- [x] `scripts/recheck-california.ts` exists. Run by hand as `node scripts/recheck-california.ts`, it reads the 59 California records, requests each distinct address of their `links` once, and writes a report to `artifacts/recheck/<today>.md`. It prints where it wrote the report. It never edits a record, never sets a checked date and never decides that a source is confirmed. Rows RC1 to RC9, RC14 to RC17.
- [x] The script is not called by `vp run check`, `vp build`, the deploy script, a hook or the test run. The `check` script in `package.json` does not name it. One package script, `recheck:california`, runs it. Row RC10.
- [x] For each way of each county (phone, mail, fax, in person, proof) the report lists the numbers the record holds (each phone or fax number, each P.O. Box number and each ZIP code) and says for each whether the page at the way's source holds it. The report is advice: a page that draws its text with a script reads as `not found` however current it is. Rows RC2 to RC6.
- [x] A page that blocks the request (HTTP 403, 429 or 503, or a challenge page) is `blocked`, never `ok`. A page that is gone (HTTP 404 or 410) is `not found`. A request that fails, times out, ends in another 4xx or 5xx, or follows more than 5 redirects is `not reached`. Only a status from 200 to 299 with every token found is `ok`. None of the others counts as a pass. Rows RC4, RC5, RC14, RC15.
- [x] `node scripts/check-content.ts --due` lists every record with its checked date, its last current day and the days left, fewest first, and marks the records with 9 days left or fewer. The option `--today=YYYY-MM-DD` sets the date in place of the machine's local date, which stays the default, so the rows can run on any day. The options are read by the pure function `parseArgs(argv)`, the list is built by the pure function `dueRows(register, today)`, and `runCheckContent(argv, register, localToday)` joins them with `checkContent`. All of them live in the new `scripts/check-content-options.ts`, which `scripts/check-content.ts` calls, so a test imports them without running the script. Without `--due` the script behaves as before. Rows RC11, RC12.
- [x] `docs/california-recheck.md` exists and holds the sections under The runbook. It is public and tracked. It holds no text from the agent toolkit. Row RC13.
- [x] The runbook lists the one hand-read record (Lassen, every way), the 14 counties the owner's browser read loaded live on 2026-12-03, the seven counties whose page address alone was read from a copy, and what clearing a `readNote` means. It says that the other records follow the same steps with their own dates. Row RC13.
- [x] No dependency is added. The script uses Node's own `fetch` and `node:` modules. It sends no cookie, no user data and a generic client name that is not the product's working name. Rows RC2, RC9.
- [x] The Done note says what the script reported on the real records, if the owner allowed one run in the working session, and otherwise says it was not run against the live sites.
- [x] Named checks: the unit suites `recheck-california` (`scripts/recheck-california.test.ts`) and `check-content-options` (`scripts/check-content-options.test.ts`) pass in `vp run check`, and the existing `scripts/check-content.test.ts` is unchanged and still passes. No test makes a network request: the fetch is a parameter and the tests pass a stub. The rows that read the shipped register read the one ticket 40 leaves, so this ticket waits for it.
- [x] Every row of the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids each test file covers, and lists what is unverified.
- [x] Expected values are literals from this ticket or from ticket 39's pinned values. None is edited to make a test pass.
- [x] The working name of the site appears in no file this ticket adds or changes.
- [x] One independent review of the diff is recorded in the ticket before it is marked done.

## Who does what, each cycle

| Step | Who | What |
|---|---|---|
| 1 | Owner, or a person the owner names in the working session | Starts the cycle on day 21 after the oldest checked date, which is 9 days before the last current day (day 30). The first cycle starts by Thursday 2026-12-24 and ends by Saturday 2027-01-02, the last current day. Day 31 is Sunday 2027-01-03 |
| 2 | Agent | Runs `node scripts/check-content.ts --due` and `node scripts/recheck-california.ts` on the owner's machine, with the owner's word that the run may request the official sites. Puts the report in `artifacts/recheck/` and tells the owner where it is |
| 3 | Owner or the named person | Reads each county's official page against its card, in a browser, using the report to know where to look. Gives one answer for each record: confirmed, corrected or withdrawn, and the date read. An agent never gives that answer |
| 4 | Agent | Makes only the edits the person dictates, one record at a time: the checked date, a version raised by exactly one when the wording, a value or a source changed, and an edited value copied from the official page's own words. A value the page no longer states is removed. Nothing is inferred and no address is added |
| 5 | Agent | Runs `node scripts/check-content.ts`, then `vp run check`, and appends one line to the Cycles table in `docs/california-recheck.md` |
| 6 | Owner | Reads the line. A redeploy of the changed content happens only on the owner's word in the current conversation |

If a record is not re-read by day 30, it is stale on day 31 and the person sees the warning and the official page, not its ways. A stale record that is not withdrawn fails `check-content`, so the next deploy is refused until the record is re-read or withdrawn. Withdrawing a county is an edit and a redeploy. A withdrawn county shows its notice and its official sources.

## The script

`scripts/recheck-california.ts`. It imports from `../src/packages/content/index.ts` and `node:` modules and from nothing else. It does not import the research files or the ZIP table.

```ts
export type Fetched =
  | { status: number; finalUrl: string; location: string | null; text: string }
  | { error: string }
/** What one request is sent with. The test of the stub reads it, so RC9 can see it. */
export type FetchInit = { method: 'GET'; headers: Record<string, string>; redirect: 'manual'; timeoutMs: number }
export type FetchPage = (url: string, init: FetchInit) => Promise<Fetched>
export type Verdict = 'ok' | 'check by hand' | 'blocked' | 'not found' | 'not reached'
/** One row of the report, with the seven columns Record, Way, Source address, Status, Held, Missing and Verdict. */
export type ReportRow = {
  record: string                                      // the record id, 'ca-alameda'
  way: 'phone' | 'mail' | 'fax' | 'in person' | 'proof'
  source: string                                      // the address of the way's source link
  status: string                                      // '200', '404', or 'error: timeout'
  held: string[]                                      // tokens the page holds
  missing: string[]                                   // tokens it does not
  verdict: Verdict
}
/** The real request. `fetchImpl` is Node's `fetch` by default and a stub in the test. One request with `redirect: 'manual'`, a signal from `AbortSignal.timeout(init.timeoutMs)`, and `location` resolved against `url` (null when there is none). A throw becomes `{ error: <its message> }`. */
export function fetchOnce(url: string, init: FetchInit, fetchImpl?: typeof fetch): Promise<Fetched>
/** `run` follows at most 5 redirects itself, so the cap is testable with a stub. */
export function tokensOf(way: { lines: string[] }): { phones: string[]; boxes: string[]; zips: string[] }
export function pageHolds(text: string, tokens: ReturnType<typeof tokensOf>): { token: string; found: boolean }[]
export function verdictOf(fetched: Fetched, held: { found: boolean }[]): Verdict
export function reportOf(rows: ReportRow[], today: string): string
/** `pause(1000)` is called between two requests, never before the first. The test passes a pause that returns at once. */
export async function run(
  fetchPage: FetchPage,
  today: string,
  write: (path: string, text: string) => void,
  pause: (ms: number) => Promise<void>,
): Promise<void>
```

`scripts/check-content-options.ts` imports from `../src/packages/content/index.ts` and nothing else:

```ts
export type Options = { due: boolean; today: string | null } | { error: string }
export function parseArgs(argv: string[]): Options
export type DueRow = { id: string; checked: string; lastCurrent: string; daysLeft: number; due: boolean }
export function dueRows(register: Register, today: string): DueRow[]
export function dueLine(row: DueRow): string
export function runCheckContent(argv: string[], register: Register, localToday: string): { code: number; out: string[]; err: string[] }
```

- `parseArgs` reads `--due` and `--today=YYYY-MM-DD`. Any other argument gives `{ error: 'check-content: unknown option <argument>' }`, and a `--today` value that `isContentDate` rejects gives `{ error: 'check-content: not a date <value>' }`.
- `lastCurrent` is the last day for which `isStale(checked, day)` is false, found by stepping one calendar day at a time from `checked` with a private `nextDay` (date arithmetic only), as ticket 32's `firstStaleDay` does. The script writes no 30 and no 31. `daysLeft` is `daysFrom(today, lastCurrent)`, negative once the record is stale. `due` is `daysLeft <= 9`; the 9 is the cycle's lead time under Who does what, not the 30 day rule. `dueRows` sorts by `daysLeft`, fewest first, with a tie in register order.
- `dueLine` is `<id>  <checked>  <lastCurrent>  <daysLeft> days left`, then two spaces and `DUE` when `due` is true, with a single space before `days` and no trailing space.
- `runCheckContent` uses `--today` when it is given and `localToday` otherwise. With `--due` it returns code 0 and one `dueLine` per row, whatever the dates. Without it, it returns what `scripts/check-content.ts` does today: code 0 and the one line `check-content: the register is current on <date>`, or code 1 and, for each problem of `checkContent(date, register)`, one line `check-content: <id> <the problem as JSON>` in `err`. A `parseArgs` error gives code 2 and its message in `err`.

- `tokensOf` reads a phone or fax number as a run of 10 or 11 digits once spaces, dots, dashes and brackets are removed (`(510) 272-3663` is `5102723663`; `1-800-223-8383` is `18002238383`). It reads a post office box as `P.O. Box`, `PO Box` or `PO BOX` and its number. It reads a ZIP code only when five digits, or five digits and four, follow `CA` or `California` (with a comma or space between), so a street number such as `20075 Cedar Road N.` is not a ZIP. It reads nothing else. A street address is not checked by the script, because a page writes it in too many ways.
- `pageHolds` takes the page text with tags removed and entities decoded. A phone token is found when its digits are in the page text with every character but digits removed, which reads `510.272.3663` and `(510) 272-3663` as one number, and a phone token is found nowhere else. A box number is found only when the page text holds a box word (`P.O. Box`, `PO Box` or `PO BOX`, in any letter case, dots optional) followed by the number as a whole number. A ZIP is found only as a whole number after `CA` or `California`. A digit run that spans two unrelated numbers is never a match for a box number or a ZIP.
- `verdictOf`: `blocked` for status 403, 429 or 503 or a page whose text holds `Just a moment` or `Attention Required` or `cf-chl`; `not found` for status 404 or 410; `not reached` for an error, for any other status below 200 or from 300 up (a redirect that `run` could not finish counts here), and for a redirect chain of more than 5; `ok` only for a status from 200 to 299 when every token is found and at least one was checked; otherwise `check by hand`. A way with no token (a street address only) is `check by hand`. A page that says `not found` in its words with a status of 200 is read as the tokens say, and a missing token makes it `check by hand`.
- The request: `GET`, no cookie, `redirect: 'manual'` with `run` following up to 5 redirects through `Fetched.location`, a timeout of 20 seconds, the header `User-Agent: recheck-california`. `run` hands every request the one `FetchInit` `{ method: 'GET', headers: { 'User-Agent': 'recheck-california' }, redirect: 'manual', timeoutMs: 20000 }`. One request at a time, with 1 second between requests. Each distinct address is requested once, however many ways name it.
- The report is a markdown table with the columns Record, Way, Source address, Status, Held, Missing and Verdict, then a list of the addresses that redirected to a different address. The first line says the report is advice and that no checked date was changed.

## The runbook

`docs/california-recheck.md` holds these ten sections, in this order, each short. The text is plain sentences. The headings are written exactly as `## Why`, `## Who`, `## When`, `## The steps`, `## What a read covers`, `## The hand-read record`, `## The 11 cautions`, `## On expiry`, `## Other records` and `## Cycles`, and row RC13 reads those strings.

1. Why: a checked date is good for 30 days, and what a person sees on day 31.
2. Who: the owner or a person the owner names. An agent prepares and edits and never confirms.
3. When: the cycle starts on day 21, nine days before the last current day, and the dates of the first cycle.
4. The steps: the six steps above.
5. What a read covers: for each of phone, mail, fax, in person and proof, the page says it, the value matches, any caution is still true; the county's page address still opens; and BenefitsCal, the state line, CF 285 and the food bank finder on the statewide record.
6. The hand-read record: Lassen, every way. Its page did not load in the owner's browser read of 2026-12-03, so its card still comes from a copy dated 2025-12-09, about a year old, and shows the read note. The owner reads the live page, then the `readNote` is removed and the version raised by one. Fourteen counties (Riverside, Amador, Butte, Fresno, Humboldt, Madera, Marin, Mendocino, Merced, Santa Barbara, Santa Clara, Shasta, Tuolumne and Ventura) were read live in the owner's browser on 2026-12-03, and the owner accepted that as their hand read. They keep that date, carry no read note, and follow the same steps as every other record in the first cycle. Imperial's two El Centro street numbers are read live as well, for the caution on them, though Imperial has no `readNote`. The seven counties whose page address alone was read from a copy (El Dorado, Glenn, Kern, Kings, Sutter, Tehama and Tulare) have the address opened by the owner in the first cycle, because those pages blocked the research's tools.
7. The 11 cautions: each stays until a read shows it is no longer true. Where two pages of one county list different numbers, the card keeps both numbers and the caution, as the owner chose on 2026-12-03.
8. On expiry: what the person sees, what `check-content` does, and the two ways out (re-read, or withdraw).
9. Other records: the seven records that are not California (`somewhere-else`, `timing-request`, `hardship-request`, `card-guide`, `jpy8`, `release-pay`, `assistance-worksheet`) follow the same steps with their own dates. Ticket 32 stamps them about 2026-12-09, so their last current day is about 2027-01-08. `--due` lists them with the California records, and a record is due when its own days left reach 9.
10. Cycles: a table with the columns Date, Who read, Confirmed, Corrected, Withdrawn and Notes. It starts empty.

## Target files

| File | Change |
|---|---|
| `scripts/recheck-california.ts` | New |
| `scripts/recheck-california.test.ts` | New. Rows RC1 to RC10, RC14 to RC17 |
| `scripts/check-content-options.ts` | New. `parseArgs`, `dueRows`, `dueLine`, `runCheckContent` |
| `scripts/check-content-options.test.ts` | New. Rows RC11, RC12 |
| `scripts/check-content.ts` | Calls `runCheckContent` with `process.argv.slice(2)`, the shipped register and the machine's local date, prints the lines and exits with the code |
| `docs/california-recheck.md` | New. Row RC13 |
| `package.json` | The script `recheck:california`. The `check` script is unchanged |

No file under `src/` and no record changes.

## I/O and edge cases

| Row | Input or state | Expected outcome |
|---|---|---|
| RC1 | `tokensOf` of `(510) 272-3663, to apply by phone or request a mail-in application`; of `P.O. Box 12941, Oakland, CA 94604`; of `1-800-223-8383, to apply by phone`; of `Daly City 271 92nd St` | phones `['5102723663']`; boxes `['12941']` and zips `['94604']`; phones `['18002238383']`; nothing |
| RC2 | `run` with a stub `fetchPage` for the 59 records | The stub is called once for each distinct address, in a fixed order, never twice for one address. It is never called with an address that is not in a record's `links`. The stub `pause` is called with `1000` once between each two requests and never before the first |
| RC3 | `pageHolds` on `Call us at (510) 272&ndash;3663 or 510.272.3663` with the token `5102723663`; on a page that holds only `272-3663` | found; not found |
| RC4 | `verdictOf` on status 403, 429, 503; on status 200 with the text `Just a moment...`; on `{ error: 'timeout' }` | `blocked` each; `blocked`; `not reached` |
| RC5 | `verdictOf` on status 200 with every token found; with one missing; with no token at all | `ok`; `check by hand`; `check by hand` |
| RC14 | `run` with a stub that answers 301 to a new address six times in a row, then 200; and one that answers 301 five times, then 200 with every token found | `not reached` for the first (the chain is over 5); `ok` for the second. The stub is called six times in each case, once for each hop: in the first case the seventh response, the 200, is never requested. The report lists the address that redirected |
| RC15 | `verdictOf` on status 404 and 410 with every token found in the text; on status 500 and 418; on status 200 with every token found | `not found` each for the first two; `not reached` each for the next two; `ok` |
| RC16 | `pageHolds` for the box `12941` on a page holding `P.O. Box 12941`, on one holding `PO BOX 129410`, and on one holding `12941` with no box word; for the ZIP `94604` on a page holding `Oakland, CA 94604`, on one holding `946045` and on one holding `20075 Cedar Road N.` for the ZIP `20075` | found; not found; not found; found; not found; not found |
| RC17 | `tokensOf` of `20075 Cedar Road N., Sonora, CA 95370` and of `P.O. Box 99, Mariposa, CA 95338` | zips `['95370']` and no box; box `['99']` and zips `['95338']` |
| RC6 | `reportOf` for one record with a missing token | A markdown row holds the record id, the way, the source address, the status, the tokens held and missing, and the verdict. The first line says the report is advice and that no checked date was changed |
| RC7 | `run` with a `write` that records its calls | It writes one file, `artifacts/recheck/<today>.md`, and nothing else. No path outside `artifacts/recheck/` is written |
| RC8 | The source of `scripts/recheck-california.ts` | Holds no `import` of a file outside `src/packages/content/index.ts` and `node:` modules. Holds no `ca-calfresh-ways`, `ca-zip-county` or `.scratch` |
| RC9 | Every call to the stub `fetchPage` in `run`; and `fetchOnce` with a stub `fetch` that records its arguments | Every `init` equals `{ method: 'GET', headers: { 'User-Agent': 'recheck-california' }, redirect: 'manual', timeoutMs: 20000 }`, and every `url` is an address of a record's `links`. `fetchOnce` calls the stub `fetch` once with the same `url` and `{ method: 'GET', headers: { 'User-Agent': 'recheck-california' }, redirect: 'manual', signal }` where `signal` is an `AbortSignal`: no cookie, no body and no other header. Nothing from a record's text is sent. For a stub response of status 301 with the header `location: /a` from `https://x.gov/b`, `fetchOnce` returns `location` `https://x.gov/a`; with no header, `null`; for a stub that throws `new Error('timeout')`, `{ error: 'timeout' }` |
| RC10 | The `package.json` scripts | `recheck:california` is `node scripts/recheck-california.ts`. The `check` string holds no `recheck`. `scripts/deploy.ts` and `scripts/check-deployed.ts` hold no `recheck` |
| RC11 | `dueRows(register, d)` on the shipped register for `d` `2026-12-23`, `2026-12-24`, `2027-01-02` and `2027-01-03`; `dueLine` of the `ca-alameda` row at each; a two-record register (checked `2026-12-03` and `2026-12-20`) at `2026-12-24`; and a child process `node scripts/check-content.ts --due --today=2026-12-24` | One row for each record of the register (the count is the register's own length: 60 after ticket 40, 66 once tickets 17 to 21 have added their six). For each of the 59 California records `checked` is `2026-12-03` and `lastCurrent` is `2027-01-02`. `daysLeft` is 10, 9, 0 and -1, and `due` is false, true, true and true. The `ca-alameda` lines are `ca-alameda  2026-12-03  2027-01-02  10 days left`, `ca-alameda  2026-12-03  2027-01-02  9 days left  DUE`, `ca-alameda  2026-12-03  2027-01-02  0 days left  DUE` and `ca-alameda  2026-12-03  2027-01-02  -1 days left  DUE`. A record with 10 days left is not marked. The rows of the other records show their own dates and are marked only when their own `daysLeft` is 9 or fewer. Fewest days left come first, a tie in register order, so `california` is first and `ca-alameda` second among the California records. The two-record register gives `daysLeft` 9 then 26 (`lastCurrent` `2027-01-02` and `2027-01-19`). The child process exits 0, prints one line for each record of the shipped register and holds no `ERR_` |
| RC12 | `runCheckContent` over `californiaRecords` (the 59 records, not the shipped register, so the other records' dates do not enter) with `['--today=2026-12-24']`, `['--today=2027-01-02']` and `['--today=2027-01-03']` and a `localToday` of `2026-12-01`; with `[]` and a `localToday` of `2026-12-24`, then `2027-01-03`; with `['--today=2026-02-30']` and `['--nope']` | The first two: code 0, `out` the one line `check-content: the register is current on 2026-12-24` or `... 2027-01-02`, `err` empty. The third: code 1, 59 lines in `err`, each for a `stale` problem with `daysOld` 31, the first for `california`. With no `--today` the local date is read: code 0 with the line for `2026-12-24`, then code 1 with 59 lines. `--today=2026-02-30`: code 2, `err` `['check-content: not a date 2026-02-30']`. `--nope`: code 2, `err` `['check-content: unknown option --nope']`. On the shipped register the exit code is not asserted here, because tickets 17 to 21 and 32 change the other records' dates; at `2027-01-02` the shipped register at ticket 40 holds one `stale` problem, `somewhere-else` at 38 days (ticket 40, row RG11), and ticket 32 re-stamps it |
| RC13 | `docs/california-recheck.md` | Holds the ten headings written under The runbook, as those exact strings and in that order, the record name Lassen, the 14 counties read live on 2026-12-03 (Riverside, Amador, Butte, Fresno, Humboldt, Madera, Marin, Mendocino, Merced, Santa Barbara, Santa Clara, Shasta, Tuolumne and Ventura), the seven page-only counties, the date `2026-12-24`, the date `2027-01-02` and the Cycles table. It names no skill or file of `.agents/` or `docs/agents/` |

## Readings

| Point | Reading used here |
|---|---|
| A script that requests outside pages | The spec's Alternatives Considered row said a script that requests official sites was raised in review and not adopted for the first build, and ticket 32 says nothing in the repository requests an outside page. The owner's approval of 2026-12-03 asked for a re-check of the county data every 30 days with a scripted link check and a person reading each page. This ticket reads that as approval of one hand-run script, for the California records only. It is not part of `check`, the build or the deploy. Owner question 4 in the spec entry asks the owner to confirm |
| Advice, not a pass | The script cannot read a page that draws its text with a script, and cannot read a page that blocks it. Riverside, Amador and Butte blocked the research's own tools, so the script may read them as `blocked`; the owner's browser opened all three on 2026-12-03. A verdict of `ok` means the numbers were on the page. It never stands in for a person's read |
| Who | The owner, or a person the owner names in the working session. The agent does not name anyone |
| Cycle length | The owner said every 30 days. A cycle that starts on day 30 has no time left. This ticket starts it on day 21, nine days before the last current day |
| The first load of the records | Not this ticket's. Ticket 40 owns the size limit |
| What is not re-checked by script | A street address, an hour, a caution and the wording of a value |

## Questions for the owner

1. Who reads the county pages each cycle, and is the first cycle yours?

## Comments

- Done 2026-12-03: `vp run check` exit 0 on the working tree over 32477c0 (976 unit tests in 53 files; export checks pass; Chromium 260 passed; WebKit 258 passed, 2 skipped (existing P9 and K9's San Mateo half)); matrix: RC1-RC17 tested and passing with stub fetches only. check-content-options was seen failing first; recheck-california's tests were written first but first run after the code; review: independent tier-2 review (reviewer agent, Opus 5.5), pass with fixes. Fixes applied: the report lists the addresses no way uses with status and verdict; the runbook no longer states a stamp date as fact; a scripted page is named `check by hand`, not `not found`; the ZIP separator accepts a non-breaking space; the report and runbook say the output is advice and no verdict confirms a record; hand run: one live run over Alameda, San Mateo and Riverside (10 requests): Alameda and San Mateo `ok` on their phone, mail and fax rows, with in person `check by hand`; Riverside 403 on every address, so `blocked`, as the runbook expects; unverified: the other 55 counties' sites were not fetched live, the hand run was not repeated after the review fixes, the 20 s timeout was tested only through stubs, and a phone match on digits alone can in rare cases find a number that spans two others (advice only).
