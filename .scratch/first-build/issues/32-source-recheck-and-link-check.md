# 32: Source re-check and link check

**What to build:** The owner opens every official address the site ships, reads each source again, and stamps each content record with the day it was read. After this ticket no record has a checked date before 2026-12-09, so the demonstration stays current past the deadline: a record read on 2026-12-09 is current through 2027-01-08. The work is the owner's. An agent does three things around it: it prepares the date helper and the tests before the owner starts, it makes the edits the owner dictates, and it fills in the evidence tables. An agent never opens a link on the owner's behalf and calls it opened, never confirms a source, and never types a date the owner did not state. Nothing in the repository requests an outside page: the check is the owner's, by hand.

**Blocked by:** 17, 22, 30, 39, 40, 41

**Status:** claimed

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-04 (Part A; the owner's reads follow on or after 2026-12-09)

**Baseline:** 373c280bf83a8e1cfda9094b96ec1a6b39468b1f

**Phase:** 3

**Verify:** 1

**Decision references:** spec: Content register (the checked date, the owner confirms each record, freshness at day 30 and day 31, the withdrawn mark, "Link not working?"), Risks and Limits (the 2026-11-25 row and the broken link row), Alternatives Considered (Broken links, Freshness clock), Who Does What, Schedule and gates (Wed Dec 9), Planned tickets (32 is owner-only), Scope control. PRD: FR10, acceptance checks 2, 10 and 11, and the official addresses in its text. `.agents/rules/authored-content.md` rules 1, 2 and 4. Ticket 13's rows EV7 (what Gate 1 confirmed and the date it left) and Gate 1 step 3. Tickets 17, 19, 20, 21, 22, 29 and 30 for the records and tests this ticket reads.

**Changed 2026-12-03:** The owner took San Mateo County, Indiana and Second Harvest out of the build and replaced them with California-wide food assistance by ZIP code or county. The decision, the table that says how older wording is read, and the new tickets 39, 40 and 41 are in `spec.md`, Revised Plan, entry 2026-12-03. Read it first. Where this note and a row below disagree, this note wins, and a row is read through that table. A row that cannot be read that way stops the ticket, which asks the owner. This ticket changes as follows.

- **The register has 66 records.** The 59 California records are checked 2026-12-03 (day 30 is 2027-01-02, day 31 is 2027-01-03). Seven records keep 2026-11-25 until this ticket. The older sentences that say nine records, 17 lines on 15 addresses, or that every checked date is 2026-11-25 are read that way. `somewhere-else` is version 2 (ticket 40).
- **Part A** also derives the dates of the California records. `register-dates.ts` is unchanged. The grep gains `2026-12-03|December 3 2026|2027-01-02|2027-01-03`. The hits in tickets 39 and 40 are changed by the four patterns of Part A: `california-content.test.ts` (row CA7's date and the `version` of each county), `county-view.test.ts` (rows CV1, CV7 to CV11), `county-card.test.ts` and `route-card.test.ts` (rows SH1 to SH9), `build-sheet.test.ts` (rows U3 to U6), `food-california.spec.ts` (rows K18 and K19, which write `2027-01-02` and `2027-01-03`) and rows U7 of `can-show.test.ts`. A row that reads the 59 at one date becomes one call or one clock for each record. The `checked:` lines of the 59 record files are data, the one more allowed place of Part A.
- **Part B** is the work of the original ticket for the six records that are not California and for `somewhere-else`, and for the statewide record `california`, which the owner reads on or after 2026-12-09 like the others. The owner does not open the other 58 counties' addresses one by one. See Part C.
- **Part C: the California hand reads.** One county is owed a hand read, Lassen. On 2026-12-03 the owner read 15 county pages in their own browser, and 14 loaded (Riverside, Amador, Butte, Fresno, Humboldt, Madera, Marin, Mendocino, Merced, Santa Barbara, Santa Clara, Shasta, Tuolumne and Ventura). The owner accepted that read as the hand read for those 14, which keep their date 2026-12-03 and carry no `readNote` (spec, Revised Plan, entry "2026-12-03: Browser read of 15 counties"). Lassen's page did not load. The owner, or a person the owner names, reads live pages. The agent edits only what the owner dictates, one record at a time, as in "Applying the owner's answer". Each record read here is stamped with the day it was read, on or after 2026-12-09.

| Row | Who | What |
|---|---|---|
| P1 | Owner | Opens the 8 addresses of `california`, and the links of Lassen, by hand. Table 1 records each |
| P2 | Owner | Riverside: nothing is owed. The browser read of 2026-12-03 loaded its CalFresh page and its office list, and the record is a maintained guide, version 1, dated 2026-12-03, with no `readNote`. The row stays so that P3 to P7 keep their numbers. If a first-cycle read finds a difference, the answer is `corrected` (row S2) or `withdrawn` (row S4) |
| P3 | Owner | Lassen: reads the live page against the card, in every way (its copy is dated 2025-12-09, about a year old, and its page did not load in the browser read). When a value matches, the agent sets `readNote` to null and raises `version` by one. When a value does not match, the answer is `corrected` (row S2) or `withdrawn` (row S4) and the `readNote` is cleared with it. The 13 other counties that had a `readNote` (Amador, Butte, Fresno, Humboldt, Madera, Marin, Mendocino, Merced, Santa Barbara, Santa Clara, Shasta, Tuolumne and Ventura) were read live on 2026-12-03 and carry none, so nothing is owed for them |
| P4 | Owner | Imperial: reads the live page for the two El Centro street numbers, which carry a caution. Imperial has no `readNote`, because the research fetched its page live. A match is `confirmed`; a mismatch is `corrected` or `withdrawn`. The seven counties whose page address alone was read from a copy (El Dorado, Glenn, Kern, Kings, Sutter, Tehama and Tulare) are opened in the first cycle of ticket 41, not here |
| P5 | Owner | Reads the report of `node scripts/recheck-california.ts` for the other 57 counties (Table 1b: the 14 read live in the owner's browser on 2026-12-03 and the 43 the research read), and opens the pages the script marked `blocked`, `not reached` or `check by hand` |
| P6 | Agent | Edits as the owner says, then runs `node scripts/check-content.ts`, `node scripts/check-content.ts --due` and `vp run check`. The rows of ticket 39 that pin Lassen's `readNote` (CA10, CV6) change in the same edit to the records: CA10 lists the ids that still hold a `readNote`, which is none after P3, and CV6 expects null for Lassen |
| P7 | Owner | Puts the first cycle of ticket 41's runbook on a calendar, to start by 2026-12-24 and end by 2027-01-02. The first cycle is after this build ends. The Done note names it as open, and this ticket does not wait for it |

- **S10 and the floor.** `recheck.test.ts` holds two literals, `2026-12-09` for every record except the 57 counties, and `2026-12-03` for those. The 57 counties are the 14 read live in the owner's browser on 2026-12-03 and the 43 the research read; neither group is read again by hand before launch (Imperial is read for its caution under P4 and may be stamped later), so the demonstration shows each county's own date, `Official sources checked December 3 2026.`.
- **The Census link** is not a link of any record. It is not in Table 1. The owner opens it once, by hand, at step 3.
- Table 2's lines for the six non-California records and for `somewhere-else` stay as written. Tables 1 and 2 gain the lines the agent copied for the two California records of Part C (`california` and Lassen), Table 2 gains a line for Imperial, and Table 1b the 57. Table 2's lines for the 14 counties read live on 2026-12-03 are removed, because nothing is owed for them.
- Added acceptance criteria, in the order of the checkboxes below:
- [ ] Part C is done: the owner has said, for Lassen, `california` and Imperial, a read date on or after 2026-12-09 and one answer (`confirmed`, `corrected` or `withdrawn`), and Table 1, Table 1b and Table 2 hold them. No `readNote` remains on a record the owner read live.
- [ ] Row P7 is recorded: the first cycle of ticket 41 is dated on the owner's calendar, and the Done note lists it as open.

- [ ] Named check: every official link of the records of Parts B and C opens, and no checked date of a record other than the 57 counties that Part C leaves is before 2026-12-09.
- [ ] Part A is done before the owner starts: `src/packages/content/register-dates.ts` and its test exist, the file holds no copy of the 31 day rule (ticket 29's row S3 scans it), every test that reads a date from the shipped register derives it from the register, and `vp run check` passes with every checked date unchanged (2026-11-25 for seven records and 2026-12-03 for the 59 California records). Rows D1 to D9 and T1 to T3 pass.
- [ ] The owner opens each address in Table 1 by hand, in a browser, on a day on or after 2026-12-09, and Table 1 records for each one: opened, or not reached, with the date read and what was seen. The two national links written in `index.html` are the first two addresses of the `somewhere-else` record, and row C14 of `scripts/fallback-notice.test.ts` proves the file holds exactly those two.
- [ ] The owner reads each record in Table 2 against its sources, using the list of claims under "What the owner confirms", and gives one answer for each record: confirmed, corrected, or withdrawn. An agent never gives that answer.
- [ ] For the two card examples the owner re-checks, on the agreement itself, JPY8's before-use provision (section 1) against its cancellation provision (section 25), and Release Pay's documented request channels.
- [ ] Each record's `checked` is set to the day the owner says they read it, on or after 2026-12-09 and not after the date of the machine that runs the checks.
- [ ] A record whose wording, source address or terms changed has its `version` raised by exactly one. A record confirmed unchanged keeps its version.
- [ ] A source that has moved, changed or gone is handled by the owner's choice of two: correct the record from the official page's own text, or mark it withdrawn. Nothing is inferred and no address is added. A source that could not be reached on the day follows row S5.
- [ ] No fee, phone number, address, deadline or office is added unless the source states it for that exact place and the PRD's text allows it.
- [ ] `index.html` carries `Official sources checked <date>.` with the date of the `somewhere-else` record, written as `longDate` writes it.
- [ ] `src/packages/content/recheck.test.ts` exists, holds row S10, and passes: every shipped record's `checked` is on or after 2026-12-09, except the 57 counties that the hand reads of Part C leave, whose `checked` is on or after 2026-12-03 until the first cycle of ticket 41 re-stamps them.
- [ ] `node scripts/check-content.ts` passes with the machine's real date.
- [ ] `vp run check` passes after the edits, including `scripts/fallback-notice.test.ts` (the `index.html` addresses and date against the register).
- [ ] Table 1 and Table 2 below are filled in, one line for each address and one for each record, with the version and date before and after.
- [ ] Nothing is pushed or merged. A redeploy of the changed content happens only on the owner's word in the current conversation.
- [ ] The Done note lists the rows D1 to D9, T1 to T3 and S1 to S12 that ran, and the owner's date of sign-off for the hand checks.

## Who does what

The owner starts the ticket by saying so in the working session. These steps run in order.

| Step | Who | What |
|---|---|---|
| 1 | Agent | Part A. Builds the date helper and makes the tests independent of the literal checked date. Runs `vp run check` with all dates unchanged. This step needs no outside request |
| 2 | Agent | Lists every link of every record of the register, in register order, from the record files, and copies the list into Table 1, so the owner sees the whole list and the counts. The list has one line for each link of the records of Parts B and C, and its counts are read from the record files, not pinned here. It sends no request |
| 3 | Owner | Opens each address in Table 1 by hand, in a private window of a browser. A PDF counts as opened when the browser shows the document. Marks each as opened, or not reached. The agent writes the owner's words in Table 1, and for a not reached address the time of day as `HH:MM` local |
| 4 | Owner | Reads each record against its sources, with the claims listed under "What the owner confirms", and says for each record: the date read, and confirmed, corrected, or withdrawn |
| 5 | Agent | Makes only the edits the owner has said, one record at a time, following "Applying the owner's answer". After the last record is stamped or withdrawn it adds `recheck.test.ts` |
| 6 | Agent | Runs `node scripts/check-content.ts`, then `vp run check`, and fills Table 2 and the Done note |
| 7 | Owner | Reads the tables and signs off with a date. A redeploy happens only if the owner says so |

If a step fails, the ticket stays open. A record the owner has not yet confirmed keeps its old date and its old version.

## Part A: before the owner starts

Part A changes no checked date, no version and no word a person reads. `vp run check` passes before it, and passes after it with the same 66 records, seven dated 2026-11-25 and 59 dated 2026-12-03, and the same version numbers.

### The date helper

`src/packages/content/register-dates.ts` is new. It imports only from `./dates.ts`, `./register.ts` and `./types.ts`. It is not exported from `index.ts`, so the app never imports it, and tests import it by its file path.

```ts
export function checkedDate(id: string, from: Register = register): ContentDate
export function addDays(date: ContentDate, days: number): ContentDate
export function firstStaleDay(id: string, from: Register = register): ContentDate
export function lastCurrentDay(id: string, from: Register = register): ContentDate
```

- `checkedDate` returns the `checked` of the record with that id, for a record of any kind. For an id that no record has it throws `new Error(\`no record named ${id}\`)`.
- `addDays` reads `date` with the pattern `/^(\d{4})-(\d{2})-(\d{2})$/` and returns `new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10)`. It first calls `isContentDate(date)` from `./dates.ts`, and when that is false it throws `new Error(\`not a date: ${date}\`)` (a value that does not match the pattern, or is not a real calendar date). A negative `days` goes back.
- `firstStaleDay(id)` starts at `d = checkedDate(id)` and, while `isStale(checkedDate(id), d)` from `./dates.ts` is false, sets `d = addDays(d, 1)`. It returns `d`. `lastCurrentDay(id)` is `addDays(firstStaleDay(id), -1)`. The file writes no number of days and holds no copy of the 31 day rule: it asks `isStale`, ticket 17's function, which is true from day 31.

`src/packages/content/register-dates.test.ts` holds rows D1 to D9.

### Tests that read the shipped register

A test that reads the shipped `register`, calls `route`, `routes`, `timingTemplate`, `hardshipTemplate`, `cardGuide`, `assistanceWorksheet` or `checkContent` without a register argument, or looks at the running page, must not hold the record's checked date as a literal. Run this from the project root:

```
grep -rnE "2026-11-25|November 25 2026|2026-12-25|2026-12-26|2026-12-03|December 3 2026|2027-01-02|2027-01-03" src e2e scripts index.html
```

A hit is allowed only in these places, and every other hit is changed:

1. The `checked:` lines of the record files under `src/packages/content/records/`: the three route records and the records that tickets 17, 19, 20 and 21 add. These are the data.
2. The one line of `index.html` that reads `Official sources checked November 25 2026.`. It changes only at step 5.
3. A test that builds its own test register with that date written in it, or calls a pure date function (`daysFrom`, `longDate`, `isContentDate`, `isStale`, `addDays`) with literals. In `route-content.test.ts` these are the `testRegister` and `planted` fixtures, the row that runs `route('test-place', ...)` against `testRegister`, and the `daysFrom` and `longDate` rows. Ticket 29's rows S1 and S2 call `isStale` with literals and stay.
4. `register-dates.test.ts`, which writes dates on purpose.
5. A test of a clock or date helper that reads no register: `src/ui/shell/today.test.ts` (the 23:30 case of 2026-12-25) and the `planWindow` row of `src/packages/domain/forecast-fixtures.test.ts`. They stay as they are.
6. A date that a test types into a plan or update field, where no content record is read at that date (for example the dates typed into the update screen in ticket 28's row V14). It stays.

Replace the other hits by these four patterns, and no other.

| Literal in the test | Replacement |
|---|---|
| `'Official sources checked November 25 2026.'` for a shipped record | `` `Official sources checked ${longDate(checkedDate('<record id>'))}.` ``, with the id of the record the test is looking at |
| A warning text such as `The steps for this place were last checked on November 25 2026. That is more than 30 days ago, so they are not shown here. Use the official sources below.` | The same text, with only the date written as `${longDate(checkedDate('<record id>'))}`. The rest of the sentence stays literal, so a change to the warning still fails the test |
| A clock or `today` of `2026-12-25` or `2026-12-26` against a shipped record, including a `Date` written from it such as `new Date('2026-12-26T12:00:00')` | `lastCurrentDay('<record id>')` for the first, `firstStaleDay('<record id>')` for the second. A `Date` becomes `` new Date(`${firstStaleDay('<record id>')}T12:00:00`) ``. A row that makes one call for several records at one date becomes one call for each record, each at its own record's date |
| An expectation that a shipped record's `checked` field is `2026-11-25` (for example `checked: '2026-11-25'` inside a `toMatchObject` on a shipped record) | In a `toMatchObject` the key is deleted from the expectation. In an exact equality the value becomes `checkedDate('<record id>')`. `register-dates.test.ts` (row D5) and `recheck.test.ts` (row S10) prove the date |

`longDate` comes from `src/packages/content/dates.ts`. The e2e files import the helper and `longDate` by relative path, as `e2e/accessibility-fixture.ts` already imports `../src/ui/shell/screen-ids.ts`: `import { checkedDate, firstStaleDay, lastCurrentDay } from '../src/packages/content/register-dates.ts'`. In `src/packages/sheets/` a test imports `../content/register-dates.ts`.

At the gate commit these files hold hits to change:

| File | What changes |
|---|---|
| `src/packages/content/route-content.test.ts` | Row RG1 (the `checked` key of its loop is deleted, and nothing else in RG1 changes). The `checkedLine` rows for shipped records (RG3 for `california`, C5 for `somewhere-else`). The California day 30 and day 31 rows are ticket 39's CV7 and ticket 40's U7, which replaced the old R9. Row C6 (`somewhere-else` day 30, day 31, warning). Row RG11, which replaces the old R10 and C13 and becomes the three checks below |
| `src/packages/sheets/route-card.test.ts` and `county-card.test.ts` | Rows SH1 to SH9 of ticket 40, which replaced rows K1 to K8. The checked line and the stale dates of SH1, SH6 and the stale checklist come from `checkedDate('ca-san-mateo')`, `checkedDate('ca-alameda')`, `firstStaleDay('ca-alameda')` and `checkedDate('california')`, and row SH8 reads `checkedDate('somewhere-else')` |
| `src/ui/screens/preview/build-sheet.test.ts` | The `new Date('2026-12-26T12:00:00')` of the stale checklist row, now a `Date` written from `firstStaleDay('california')` |
| `e2e/food-california.spec.ts` | The `STALE_WARNING` constant, the `Official sources checked` lines in the card and checklist lists, and rows K18 and K19 |
| `e2e/food-entry-only.spec.ts` | The `STALE_WARNING` constant, the last entry of `NOTICE_LINES` (the `index.html` notice, so it uses the `somewhere-else` record), rows F9 and F10, and the checked-line check |
| `e2e/guest-paths.spec.ts` | The checked-line check in row G2 |

Tickets 17 to 30 add more hits, and the grep finds them. These are examples, taken from their drafts; the grep is the list:

| Ticket | Where | Record |
|---|---|---|
| 17 | Rows C7, C9 and J24: the clock or the `today` of `2026-12-25` and `2026-12-26`, and the warning text with `November 25 2026` | `timing-request` |
| 19 | The `hardship-request` sheet row that checks the `Official sources checked` paragraph (row Q2), the record's `checked` (row M2), rows M5, M13 and Q16, and the browser row that fixes the clock at 2026-12-26 and reads the stale warning (row J12). Row RG11 of `route-content.test.ts` (the old R10 and C13) is the three checks below | `hardship-request` |
| 20 | Rows E7 (day 30 and day 31 with both warnings), V4 (`checkContent`), U4 (the `Checked` rows of both examples), B2 (the checked line on the balance screen), U8, P5, P8 and B19 | `card-guide`, `jpy8`, `release-pay` |
| 21 | Rows W1 (the `head` with `checked` and `checkedLine`), W4 (the record's `checked`), S2 (the date `2026-12-26`), A12 (the clock and the warning text), W2, H6, H7, H8 and S3 | `assistance-worksheet` |
| 22 | Rows H3 (the checked paragraph) and H8 (`printDate` `2027-01-03` and `2027-01-02`) | `california` |
| 29 | Every row of `content-status.test.ts`, `withdrawn-record.test.ts` and `e2e/stale-and-withdrawn.spec.ts` that sets `2026-12-25` or `2026-12-26` or writes `November 25 2026` (the E, W, D and L rows). Where a row reads several records at one date, it becomes one call or one clock for each record. Rows S1 and S2 stay | each record the row names |
| 30 | The accessibility visits that fix the clock at 2026-12-26 to reach a stale state, including `request/stale` | `timing-request` and the record of each other stale state it visits |

A hit that fits none of the four patterns and none of the six allowed places stops Part A: the agent lists it and asks the owner.

Row RG11 of `route-content.test.ts` (the old R10 and C13) is replaced by these checks, because the 66 records will no longer share one date:

1. For every record `id` in the shipped register: `checkContent(lastCurrentDay(id))` holds no problem of kind `stale` with that id. `checkContent(firstStaleDay(id))` holds exactly one problem of kind `stale` with that id, which is `{ kind: 'stale', id, checked: checkedDate(id), daysOld: 31 }`, when the record is not withdrawn, and none when it is withdrawn.
2. `checkContent(latestChecked)` is `[]`, where `latestChecked` is the latest `checked` among the shipped records. This holds while the shipped dates are less than 31 days apart.
3. `checkContent(addDays(earliestChecked, -5))` is one `{ kind: 'checkedAfterToday', id }` for each shipped record in register order, where `earliestChecked` is the earliest `checked` among them.

The existing check that `checkContent('2026-12-26', [planted({ withdrawn: true })])` is `[]` uses a planted register and stays as it is.

Step 5 adds one more rule for a failing expectation of a record's `version` number: it is changed to the new number as a literal, and each change is listed in the Done note.

The e2e default clock of `2026-12-02` stays. A record checked after the clock is not stale, so its screen shows as it does now.

## What the owner confirms

The register is the list. It holds 66 records, in this order: `california`, the 58 counties, `somewhere-else`, `timing-request`, `hardship-request`, `card-guide`, `jpy8`, `release-pay` and `assistance-worksheet`. Table 1 is the list of every `links` entry of the records of Parts B and C (the two California records of Part C, `california` and Lassen, and the six records that are not California), in register order. The other 57 counties are read from the report of ticket 41's script (Table 1b), not opened one by one.

For each address the owner confirms only what the record says about it. A sentence in a record that says what a page offers, lists, links, holds or provides is a claim. The claims below are the sentences of the records and of the fixed screen strings that name a source, and no claim is added to them. If a claim no longer holds, the page is not as the record says, and the owner chooses correct or withdraw.

| Record (version, tier) | Addresses | The owner confirms |
|---|---|---|
| `california` (1, maintained guide) | `state-calfresh`, `benefitscal`, `cdss-letter`, `cf285`, `county-list`, `office-finder`, `food-banks`, `food-source` | The state's CalFresh page lists how to apply, including by phone at 1-877-847-3663 with its languages and the line for speech or hearing assistance. BenefitsCal is the state's online way to apply, and the state's letter says it is available in all 58 counties. CF 285 is the paper application. The county list page links each county's own page, and the office finder finds offices. The food bank finder is a public locator for food. The `food-source` address is the state's CalFresh outreach page, where the pointer to the food bank finder sits. The page says the state points people to BenefitsCal to apply and to GetCalFresh for information and support only, which is why the site names GetCalFresh nowhere and shows no link to it. The address itself ends `getcalfresh-transition` The record copies no county phone number, address or hour |
| `ca-lassen` (Part C), and `ca-imperial` for its caution (P4) | each county's `page` and each link of its record | The county's own page holds every value the card shows, in every way of Lassen (Imperial: the two El Centro street numbers that carry a caution). Lassen's page was read from a copy dated 2025-12-09 and did not load in the browser read of 2026-12-03: the owner reads the live page, and then the `readNote` is cleared and the `version` is raised by one |
| `somewhere-else` (2, entry-only) | `state-directory`, `emergency-food` | The directory page lists the social services agency of each state. The USAGov emergency food page is as above. These are the two addresses in `index.html` |
| `timing-request` (1, entry-only) | none | The record holds no outside link. Its source statement says the words were written by the site owner and that no official page covers a request to a family member, a friend or someone a person lives with. The owner reads the four roles and the two suggested texts (one to split a payment, one to move it) and confirms that the statement is still true and that the texts promise nothing and state no fee, deadline, office or phone. If the owner has found an official page that does cover such a request, the agent changes nothing in the record and the owner decides what to do |
| `hardship-request` (1, entry-only) | `cfpb-payment-difficulty`, `cfpb-debt-collection` | The first page is CFPB guidance on what to do when a credit card bill cannot be paid, and it recommends contacting the issuer early and saying what you can afford and for how long. The second page is CFPB's debt collection help. The record's questions (dates, required payments, interest, fees, restrictions, credit reporting, what is owed later, confirmation) state nothing about either page |
| `card-guide` (1, maintained guide) | `agreements`, `cfpb-checklist`, `bank-on` | The agreements page is a directory of release-card agreements. The CFPB file is the printable account checklist. The Bank On page is a directory of accounts. The guide's bank notes contradict none of them, including the note that a certified low-cost account may still charge for some uses |
| `jpy8` (1, maintained guide) | `jpy8-agreement` | The agreement opens as a PDF. Section 1 offers a mailed check for declining the agreement, requested by phone before any card use, with a valid residential address. Section 25 separately provides a check for the remaining balance after cancellation and says ACH may be an alternative. These are different provisions, and the record keeps them apart. The issuer fee for teller withdrawals is zero dollars. The record names no branch and no way to ask by mail. If the document shows an agreement version or date, the owner may give them (row S9) |
| `release-pay` (1, maintained guide) | `release-pay-site` | The public site offers a check or an ACH transfer at no cost, online or by phone. It does not show that a request can be made by mail. If the owner finds the official request page, row S8 applies |
| `assistance-worksheet` (1, entry-only) | `state-directory` | The directory page still opens and lists state social services agencies. The worksheet's text on screen makes no claim about a place, an agency or a deadline |

## Table 1: addresses

Filled in at step 2 (the first three columns) and at step 3 (the rest). `Opened by the owner` is `yes`, or `not reached` with what was seen. The agent never enters `yes`. A line shared by two records is opened once and its answer is copied to the other line.

| Record | Link id | Address | Opened by the owner | Date read | What was seen, if it differs from the claims |
|---|---|---|---|---|---|
| `california` | `state-calfresh` | `https://calfresh.dss.ca.gov/food/index.html` | | | |
| `california` | `benefitscal` | `https://benefitscal.com` | | | |
| `california` | `cdss-letter` | (copied from the record file at step 2) | | | |
| `california` | `cf285` | `https://cdss.ca.gov/Portals/9/FMUForms/A-D/CF285.pdf` | | | |
| `california` | `county-list` | `https://www.cdss.ca.gov/county-offices` | | | |
| `california` | `office-finder` | `https://calfresh.dss.ca.gov/food/officelocator/` | | | |
| `california` | `food-banks` | `https://www.cafoodbanks.org/find-food/` | | | |
| `california` | `food-source` | `https://cdss.ca.gov/inforesources/cdss-programs/calfresh-outreach/getcalfresh-transition` | | | |
| `ca-lassen` | every link of the record | (copied from the record file at step 2, one line for each link) | | | |
| `somewhere-else` | `state-directory` (in `index.html`) | `https://www.usa.gov/state-social-services` | | | |
| `somewhere-else` | `emergency-food` (in `index.html`) | `https://www.usa.gov/emergency-food-assistance` | | | |
| `hardship-request` | `cfpb-payment-difficulty` | `https://www.consumerfinance.gov/ask-cfpb/what-should-i-do-if-i-cant-pay-my-credit-card-bills-en-1697/` | | | |
| `hardship-request` | `cfpb-debt-collection` | `https://www.consumerfinance.gov/consumer-tools/debt-collection/` | | | |
| `card-guide` | `agreements` | `https://juicefin.com/agreements/` | | | |
| `card-guide` | `cfpb-checklist` | `https://files.consumerfinance.gov/f/documents/cfpb_your-money-your-goals_open-checking-savings_tool_2018-11.pdf` | | | |
| `card-guide` | `bank-on` | `https://joinbankon.org/accounts/` | | | |
| `jpy8` | `jpy8-agreement` | `https://juicefin.com/wp-content/uploads/2025/12/JPY8-11122025-002.pdf` | | | |
| `release-pay` | `release-pay-site` | `https://releasepay.com/` | | | |
| `assistance-worksheet` | `state-directory` | `https://www.usa.gov/state-social-services` | | | |

The USAGov emergency food address is in `somewhere-else` only now, and the state directory address is in two records. The count of lines and of distinct addresses is written here by the agent at step 2 from the record files. The record `timing-request` holds no outside address and has no line here.

**Table 1b: the other 57 counties.** One line for each, filled at step 2 and step 3 from the report that `node scripts/recheck-california.ts` wrote (ticket 41). The owner reads the report and does not open these addresses one by one. A county whose verdict is `blocked`, `not reached` or `check by hand` is opened by the owner, and its line says so.

| County | Report date | Verdict of the script | Opened by the owner, if it was opened | What was seen |
|---|---|---|---|---|

## Table 2: records

Filled in at step 6. The result is `confirmed`, `corrected`, `withdrawn`, or `not reached` (row S5).

| Record | Version before | Version after | Checked before | Checked after | Result | Edit made, in one line |
|---|---|---|---|---|---|---|
| `california` | 1 | | 2026-12-03 | | | |
| `ca-imperial` | 1 | | 2026-12-03 | | | |
| `ca-lassen` | 1 | | 2026-12-03 | | | |
| `somewhere-else` | 2 | | 2026-11-25 | | | |
| `timing-request` | 1 | | 2026-11-25 | | | |
| `hardship-request` | 1 | | 2026-11-25 | | | |
| `card-guide` | 1 | | 2026-11-25 | | | |
| `jpy8` | 1 | | 2026-11-25 | | | |
| `release-pay` | 1 | | 2026-11-25 | | | |
| `assistance-worksheet` | 1 | | 2026-11-25 | | | |

## Applying the owner's answer

The agent edits a record only after the owner has said, for that record, the date read and which of the three answers it is. The date is the owner's words in the conversation, for example "read on 2026-12-09, confirmed". The agent never chooses it and never uses the machine's date as the owner's. It refuses a date before 2026-12-09 (row S6) or after the machine's date (row S7), where the machine's date is the output of `date +%F`, the local date that `scripts/check-content.ts` also reads.

1. **Confirmed.** Set the record's `checked` to the date. Leave `version` and every other field as they are. Run `node scripts/check-content.ts`.
2. **Corrected, wording.** The owner says which sentence is wrong and gives the page's own text for it, or approves a sentence the agent proposes from that text. For `timing-request` there is no page: the owner gives the new words, and the agent writes them as given. The sentence states only what that page states for that place. It follows the wording rules in `authored-content.md` and passes `banned-phrases.test.ts`. Set `checked` and raise `version` by one. A test that holds the old sentence is changed to the new sentence, and each such change is listed in the Done note. No Dana or Renee figure is touched, and none can be, because content holds no money figure.
3. **Corrected, address.** The owner copies the new address from the official page (the address a moved page now answers at). Replace that link's `url` and nothing else about the link. Then run `grep -rn "<old address>" src e2e scripts index.html`, change every hit, and list the hits in the Done note. If the old address was one of the two in `index.html`, the file changes too. Set `checked` and raise `version` by one. The PRD is not edited. The record `timing-request` has no address, so this answer does not apply to it.
4. **Withdrawn.** Set `withdrawn: true`, set `checked` to the date, raise `version` by one. A withdrawn route is not offered on the chooser, and an action record that names it keeps its place with the withdrawal notice, as ticket 29 builds. A withdrawn `timing-request` or `hardship-request` shows its withdrawal notice and offers no suggested words, as tickets 17 and 19 build. If suites that open that record fail, the agent does not edit them. It stops, lists the failing suites and rows, and asks the owner, because a withdrawn shipped record changes what the first showing and the guest paths promise.
5. **`somewhere-else` only.** Also change the one line of `index.html` to `Official sources checked <longDate of the new date>.`, for example `Official sources checked December 9 2026.`. The date has no comma and no leading zero, as `longDate` writes it.
6. After every record has its answer: add `src/packages/content/recheck.test.ts` (row S10), then run `node scripts/check-content.ts` and `vp run check`. A failing test that holds an old sentence or an old address is changed to the new one (rows S2 and S3). A failing expectation of a version number is changed to the new number as a literal. A failing test that holds an old date is changed in the way Part A shows. Each change is listed in the Done note. If a record is still unconfirmed (row S5), `recheck.test.ts` is not added.

## I/O and edge cases

| Row | Input or state | Expected outcome |
|---|---|---|
| D1 | `addDays('2026-12-09', 30)` and `addDays('2026-12-09', 31)` | `2027-01-08` and `2027-01-09` |
| D2 | `addDays('2026-11-25', 30)` and `addDays('2026-11-25', 31)` | `2026-12-25` and `2026-12-26`, the dates Part A removes from the tests |
| D3 | `addDays('2026-12-31', 1)`, `addDays('2028-02-28', 1)`, `addDays('2026-12-09', -5)` | `2027-01-01`, `2028-02-29`, `2026-12-04` |
| D4 | `addDays('2026-02-30', 1)`, `addDays('nope', 1)` | Both throw. The message is `not a date: 2026-02-30` and `not a date: nope` |
| D5 | `checkedDate('california')`, `checkedDate('ca-alameda')` and `checkedDate('timing-request')` against the shipped register | The record's `checked` in each case |
| D6 | `checkedDate('no-such-record')` | Throws `no record named no-such-record` |
| D7 | A two-record test register, the records checked 2026-12-09 and 2026-12-10, with `lastCurrentDay` and `firstStaleDay` of each | `2027-01-08`, `2027-01-09` for the first and `2027-01-09`, `2027-01-10` for the second |
| D8 | For every record of the shipped register: `daysFrom(checked, lastCurrentDay(id))` and `daysFrom(checked, firstStaleDay(id))` | 30 and 31. This proves the helper against the rule in `dates.ts` |
| D9 | `route('california', lastCurrentDay('california'))` and `route('california', firstStaleDay('california'))`, and `countyView('ca-alameda', lastCurrentDay('ca-alameda'))` and `countyView('ca-alameda', firstStaleDay('ca-alameda'))` | A `maintained` view, then a `staleFallback` view; a `county` view, then a `staleFallback` view. The same for `somewhere-else`: an `entryOnly` view with no warning, then one with the warning. `timingTemplate(lastCurrentDay('timing-request'))` is a `ready` view with `warning` null, and at `firstStaleDay('timing-request')` it is a `ready` view with a warning. If the owner later withdraws one of these records, this row falls under item 4 of "Applying the owner's answer" |
| T1 | Part A done, no date changed. `vp run check` | Passes. The counts of unit and browser tests are the same as before Part A, plus the rows of `register-dates.test.ts` |
| T2 | The grep in Part A, after Part A | Every hit is in an allowed place. No test that reads the shipped register or the page holds `2026-11-25`, `November 25 2026`, `2026-12-25` or `2026-12-26` |
| T3 | As a proof, once: change `checked` of every record under `src/packages/content/records/` to `2026-12-09` and the `index.html` date to `December 9 2026`, run `vp run check`, then change every one of those edits back by hand | The run passes. After the edits are undone, `git diff` of `src/packages/content/records/` and `index.html` is empty |
| S1 | The owner says "california, read 2026-12-09, confirmed" | `checked` is `2026-12-09`, `version` stays 1, nothing else in the record changes. Table 2 says `confirmed`, 1 to 1 |
| S2 | The owner finds that a value of `ca-alameda` no longer matches its page, and gives the page's text | The value follows the page's own words: a phone, mail, fax, in person or proof text is copied as the page states it, and a value the page no longer states is removed. `checked` is the date, `version` is 2. Tests that held the old value now hold the new one (ticket 39's rows CA12 to CA14 change with the record). Table 2 says `corrected`, 1 to 2. The new text passes `banned-phrases.test.ts`. A value that fails it is not saved: the agent shows the failure and asks the owner for another (ticket 39, row CA17) |
| S3 | An address answers 301 to a new official address, and the owner says to correct it | The record's link `url` is the new address. The old address appears nowhere in `src`, `e2e`, `scripts` or `index.html`. `version` rises by one, `checked` is the date. Table 1 says what was seen |
| S4 | A page is gone (404 or 410) or no longer says what the record says, and the owner says withdraw | `withdrawn: true`, `version` rises by one, `checked` is the date. If the record is a route, it is not on the chooser, and `checkContent(firstStaleDay(id))` holds no `stale` problem for it. Failing suites are listed to the owner and not edited |
| S5 | An address cannot be reached on the day (no answer, a timeout, a 5xx, or a block at the owner's location) | Table 1 says `not reached`, with what was seen, the date and the time of day. The record is unchanged: same `checked`, same `version`. The owner tries again on a later day. A record still not reached at the end of 2026-12-10 is either withdrawn (row S4) or left as it is, and the owner says which. A record left as it is makes this ticket not done: the Done note and ticket 35 list it as unconfirmed, `check-content` fails from 2026-12-26 (from 2027-01-03 for a California record), and `recheck.test.ts` is not added while any record that S10 holds to 2026-12-09 is still dated before it, because it would fail |
| S6 | The owner says a read date before 2026-12-09 | The agent does not set it. The owner reads again on or after 2026-12-09 |
| S7 | The owner says a date after the machine's date | The agent does not set it. `checkContent` would report `checkedAfterToday` |
| S8 | The owner supplies the official Release Pay request page | The `url` of link `release-pay-site` becomes that address and its `label` becomes `Release Pay: official request page`. `version` rises to 2, `checked` is the date. The tests of ticket 20 that hold `https://releasepay.com/` or the old label change to the new values. No other link is added |
| S9 | The owner supplies the agreement version and date shown in the JPY8 document | `agreementVersion` is the version exactly as the owner gives it, and `agreementDate` is the date written `YYYY-MM-DD`. `version` rises to 2, `checked` is the date. Where the owner gives one only, the other stays null. The keys `agreementVersion` and `agreementDate` join the `skip` list of row RG10 of `route-content.test.ts` (the old R8 and C15), because the owner's version may hold digits. The rows of ticket 20 that hold `Version and date not recorded here.` for JPY8 (find them with `grep -rn "not recorded here" src e2e`) change to the line that ticket 20 prints for what the owner gave: `JPY8, version <version>, dated <longDate>.` for both, `JPY8, version <version>. Date not recorded here.` for the version only, `JPY8, dated <longDate>. Version not recorded here.` for the date only. Where the owner gives neither, both stay null and print as not recorded |
| S10 | `recheck.test.ts`, run after the last record is stamped | For every shipped record other than the 57 counties that Part C leaves, `checked >= '2026-12-09'`. For each of those 57, `checked >= '2026-12-03'`. A record other than those 57, dated 2026-11-25 or 2026-12-03, fails it. The test holds the two literals and the rule's reason in a comment of one line, and names the 57 as `californiaCounties` without `ca-lassen` |
| S11 | The owner says `confirmed` for a record and gives no date | The agent sets nothing and asks for the date the owner read it |
| S12 | The owner says a record is `corrected` and gives no page text or new address (for `timing-request`, no new words) | The agent changes nothing in that record and asks for the page's text, the address or the words |

## Readings

The spec, the PRD, `DESIGN.md` and the owner's decisions do not settle these. The ticket is built on the default, and the owner can confirm or change each one.

| Reading | Default taken |
|---|---|
| Blocked by | `17, 19, 20, 21, 22, 29, 30`. The records of 17 (`timing-request`), 19 (`hardship-request`), 20 (`card-guide`, `jpy8`, `release-pay`) and 21 (`assistance-worksheet`) must be in the register before there is a full list to re-read. Part A also changes tests and rows that tickets 22, 29 and 30 add (the stale-state rows that fix a clock at a date, and the rows that read the checked line), so those tickets must be built first |
| The ticket's status | `ready-for-human`, so an unattended run never claims it. The agent steps happen at the owner's start, in the owner's session |
| The Verify tier | Stays at 1. The date helper is small, tested, and called by nothing the person sees. The I/O table is kept because the helper and the owner's answers need checkable rows. Tier 2 would also fit |
| Which tests change in Part A | Only the hits of the grep, by the four patterns. A test of a clock helper that reads no register stays, and so does a date typed into a plan or update field (allowed place 6). A row that makes one call for several records at one date becomes one call for each record at its own date. A version number a test holds changes to the new literal when a record is corrected |
| What the machine's date is | The output of `date +%F` |
| The order of answers | The owner may answer the records in any order. Each is edited on its own, and `recheck.test.ts` is added after the last |
| One date or several | Each record gets the date the owner read its sources, so the dates may differ. Each record this ticket stamps is on or after 2026-12-09 and not after the machine's date. The 57 counties that Part C leaves keep 2026-12-03 until the first cycle. `index.html` carries the `somewhere-else` date |
| Where the tests get the checked date | From the register through `register-dates.ts`, which is not exported from `index.ts`. The alternative, one shared literal in every test, would break at the first record read on another day |
| The default clock of the browser suites | Stays `2026-12-02` for every suite except `food-california`, whose rows fix `2026-12-03` (ticket 40), so that a California card never reads a date after today. A record checked after the clock (a California record, 2026-12-03) is not stale in the other suites and shows as it does now |
| What "corrected" may use | Only the official page's own text for that exact place. For `timing-request`, which has no page, only the words the owner gives. An agent does not fill a gap from memory or from another place |
| A moved address | Corrected by replacing the `url` with the address the owner copies from the official page, keeping the link's id and label. The one exception is S8 |
| A withdrawn record that breaks suites | The agent stops and lists them. It does not change a suite to fit, because a withdrawn shipped record changes the guest paths |
| An address that cannot be reached | Table 1 says `not reached` with the date and time. The record is unchanged. The last day to read again is 2026-12-10, the day of Gate 3. After it the owner withdraws the record or leaves it unconfirmed, and an unconfirmed record keeps this ticket open and is listed in ticket 35 and the README limits |
| A PDF | It counts as opened when the browser shows the document. The JPY8 agreement and the CFPB checklist are PDFs |
| The permanent floor | `recheck.test.ts` fails any shipped record other than the 57 counties checked before 2026-12-09, and any county checked before 2026-12-03, so a record added later with an old date is caught. It stays after this ticket |
| Evidence for ticket 35 | Tables 1 and 2 and the Done note are the evidence for the owner's source check of both card examples, which ticket 20 moved to Gate 3, and for the source row of acceptance check 2 |

## Questions for the owner

Owner questions 3, 4 and 9 of the spec entry of 2026-12-03 bear on this ticket: whether the research's read is enough for the first showing, whether the re-check script is approved, and how many of the California addresses the owner opens by hand. This ticket is built on the defaults in this note and in Part C.

## Comments
- Part A done 2026-12-04; Parts B and C are the owner's, on or after 2026-12-09.
  - `vp run check` exit 0 before and after with the same record dates and versions: 1518, then 1527 unit tests (the nine D rows); Chromium 516 passed, 2 skipped; WebKit 514 passed, 4 skipped.
  - The register holds 61 records, not 66: `california`, 58 counties, `somewhere-else` and `timing-request`. Two are dated 2026-11-25 and 59 are dated 2026-12-03. The five others belong to the deferred tickets 19, 20 and 21.
  - `register-dates.ts` reuses `isStale` and holds no copy of the 31-day rule. Rows D1-D9 pass.
  - Tests that read a shipped date now derive it from the register (patterns 1-4).
  - T2 holds.
  - T3, a trial restamp, was not run. The tool's permission check denied the bulk edit of the record files, so it was not retried. It runs for real when the owner's reads restamp the records.
  - Coordinator's ruling, under the owner's standing instruction: the plain 2026-12-03 clocks in the listed tests stay. A record checked after the clock is not stale, so they keep passing after a restamp, and T3 at restamp time proves it.
  - The ZIP table's own checked date and the runbook's 2027-01-02 sentence are outside the register and stay.
- **Reads done by Claude in Chrome on the owner's instruction, 2026-12-09 11:47 to 12:25 PST** (the owner: "have claude on chrome extension verify these"; not the owner's own reads). Report: `.scratch/first-build/team/owner-checks-2026-12-09/32-sources.md`, with the recheck script's report at `.scratch/first-build/team/owner-checks-2026-12-09/artifacts/recheck/2026-12-09.md`. Findings: `california` corrected (the state CalFresh page no longer lists the phone languages or the 711 line the phone channel quotes); Imperial confirmed; Lassen not reached (TLS failure, 11:49 to 11:50; row S5 allows a re-read to the end of 2026-12-10); Siskiyou and Yuba 404 on every record address; Solano's PO Box 12000 not on its cited page; Placer's first link redirects to a page without its numbers; Ventura's how-to-apply link redirects (numbers found); Alpine, Humboldt, Sierra and Sutter not reached; every other county matched. The credit records and `calfresh-limits` carry dates of 2026-12-05 and 2026-12-06 and are not in Table 1, so row S10 as written would fail on them. The coordinator's plan, on the owner's standing word: correct `california`, Solano and Placer by removing what the source no longer states (no new claim), withdraw Siskiyou and Yuba (the statewide route shows), leave the not-reached records unchanged with a note until the end of 2026-12-10, and date every record read today 2026-12-09 with the reader named as Claude in Chrome on the owner's instruction.
- **Stage reads: the reads of 2026-12-09 written into the register** (built by the agent on the coordinator's plan under the owner's standing word; the reader of every date below is Claude in Chrome on the owner's instruction, not the owner; each stamped record carries that in a one-line comment beside its `checked`). No Dana or Renee value was touched. Nothing was committed.
  - **What changed.** `california` (1 to 2): the sentence that quoted the phone languages and the 711 line is removed from the phone channel, with no replacement; its phone lines are now `1-877-847-3663` and `The state lists this line under How to Apply, By Phone.` `ca-solano` (1 to 2): the mail line with PO Box 12000 is removed (`mail` is null, and `mail` leaves the applicability channels). `ca-placer` (1 to 2): link `source-a` is now `https://www.placer.ca.gov/2096/Human-Services` (the path is the one the Chrome report gives, where the old `/5209` address redirects; the host is the one the old address had, which the report does not state). The report found every number of the record on the two pages it opened, and the redirect target lacks only 916-784-6000 and 530-889-7610, which the record already credits to the CalFresh page. So no fact is removed: phone, mail, fax, in person and proof are as before (an earlier line in this note said the redirect target lacked its numbers; that was wrong). The proof line has no number, so no read tested its wording, as for every other county that matched.  `ca-ventura` (1 to 2): link `page` is now `https://venturacounty.gov/human-services-agency/main-homepage/how-to-apply-for-calfresh/` (the path is the one the Chrome report gives; the host is the one the old address had, which the report does not state). `ca-siskiyou` and `ca-yuba` (1 to 2): `withdrawn: true`, no replacement address looked for. `somewhere-else` (2, unchanged): dated 2026-12-09, and `index.html` reads `Official sources checked December 9 2026.` `ca-imperial` and 31 more counties: confirmed, dated 2026-12-09, version unchanged.
  - **Not reached, records unchanged, re-read allowed to the end of 2026-12-10 (row S5):** Lassen 11:49 to 11:50 (TLS failure), Alpine 12:03 and 12:19, Humboldt 12:19, Sierra 12:19, Sutter 12:15 to 12:16 (all local time on 2026-12-09).
  - **Held, unchanged, not stamped, and not decided by the agent:** Mariposa (its link-only page did not finish loading), Mono and San Mateo (the pages open, no number was matched), San Benito (831-637-9754 is not on the page the record cites for it), Sacramento ((800) 855-7100 is on the Application Center page, not the CalFresh page the phone line cites). Eleven counties the script marked `ok` that Claude in Chrome did not open (Calaveras, Lake, Madera, Mendocino, Modoc, Monterey, Plumas, San Joaquin, Santa Cruz, Stanislaus, Yolo) keep 2026-12-03: the script's own first line says no verdict confirms a record. `timing-request` (no outside address; the owner's read is open) keeps 2026-11-25.
  - **Row S10, narrowed (the owner's standing word).** The credit records (2026-12-06), `calfresh-limits` (2026-12-05) and the held records above carry dates nobody read on 2026-12-09, and no date was typed for them. `src/packages/content/recheck.test.ts` therefore holds two rules: the 39 records read and answered on 2026-12-09 are dated on or after it; every other record is on or after 2026-12-03, except `timing-request` (on or after 2026-11-25, its owner's read being open). The reason is in the file's comment.
  - **Table 1 (addresses of the shipped records, read 2026-12-09 by Claude in Chrome, not by the owner).** `california`: `state-calfresh` opened, the phone languages and 711 line are gone (the claim removed); `benefitscal`, `cdss-letter` (PDF), `cf285` (PDF), `county-list`, `office-finder`, `food-banks`, `food-source` opened and say what the record says. `ca-lassen` `page`: not reached, 11:49 to 11:50. `somewhere-else`: `state-directory` and `emergency-food` opened. Records of tickets 19, 20 and 21 are not in the register, so their lines are not filled.
  - **Table 1b (the other 57 counties; the owner reads the report).** County | report date | script verdict | opened in Chrome | what was seen | result
  | Alameda | 2026-12-09 | check by hand | yes, 2 pages, plus the 2 link-only pages | Every number found (the page draws its text with a script, and needs about 6 s) | confirmed, 2026-12-09 |
  | Alpine | 2026-12-09 | not reached | **not reached**, 12:03 and again 12:19 | Connection hangs: Chrome kept loading, and curl timed out at 20 to 30 s | not reached, record unchanged (row S5) |
  | Amador | 2026-12-09 | not reached | yes | Every number found | confirmed, 2026-12-09 |
  | Butte | 2026-12-09 | blocked | yes | Every number found | confirmed, 2026-12-09 |
  | Calaveras | 2026-12-09 | ok | not opened | script verdict ok only; a script verdict confirms no record | unchanged: not read by Claude in Chrome (script verdict only) |
  | Colusa | 2026-12-09 | check by hand | PDF fetched and read | Every number found | confirmed, 2026-12-09 |
  | Contra Costa | 2026-12-09 | check by hand | yes, plus the office list | Every number found (the mail address sits in a collapsed section) | confirmed, 2026-12-09 |
  | Del Norte | 2026-12-09 | check by hand | yes | Every number found | confirmed, 2026-12-09 |
  | El Dorado | 2026-12-09 | check by hand | yes | Every number found | confirmed, 2026-12-09 |
  | Fresno | 2026-12-09 | check by hand | yes, 2 pages, plus the locations page | Every number found | confirmed, 2026-12-09 |
  | Glenn | 2026-12-09 | blocked | yes | Every number found | confirmed, 2026-12-09 |
  | Humboldt | 2026-12-09 | not reached | **not reached**, 12:19 | Connection hangs, as for Alpine | not reached, record unchanged (row S5) |
  | Imperial | 2026-12-09 | ok | yes (state: page read at about 11:51) | (760) 337-6800, fax (760) 337-5080, the three offices and hours as the record has them; the two El Centro street numbers are as the county prints them | confirmed, 2026-12-09 |
  | Inyo | 2026-12-09 | check by hand | yes, plus its PDF | Every number found | confirmed, 2026-12-09 |
  | Kern | 2026-12-09 | not reached | yes, 2 pages, about 12:22 | Every number found. The pages need about 8 s; with a shorter wait they show only a bare shell | confirmed, 2026-12-09 |
  | Kings | 2026-12-09 | not reached | yes | Every number found (slow, about 15 s) | confirmed, 2026-12-09 |
  | Lake | 2026-12-09 | ok | not opened | script verdict ok only; a script verdict confirms no record | unchanged: not read by Claude in Chrome (script verdict only) |
  | Los Angeles | 2026-12-09 | check by hand | yes, plus the offices page | Every number found | confirmed, 2026-12-09 |
  | Madera | 2026-12-09 | ok | not opened | script verdict ok only; a script verdict confirms no record | unchanged: not read by Claude in Chrome (script verdict only) |
  | Marin | 2026-12-09 | blocked | yes | Every number found | confirmed, 2026-12-09 |
  | Mariposa | 2026-12-09 | ok (the script also listed a link-only page as check by hand) | the link-only page `/2597/Locations-and-Services` did not finish loading | Not confirmed | held, unchanged: not decided by the agent |
  | Mendocino | 2026-12-09 | ok | not opened | script verdict ok only; a script verdict confirms no record | unchanged: not read by Claude in Chrome (script verdict only) |
  | Merced | 2026-12-09 | blocked | yes | Every number found | confirmed, 2026-12-09 |
  | Modoc | 2026-12-09 | ok | not opened | script verdict ok only; a script verdict confirms no record | unchanged: not read by Claude in Chrome (script verdict only) |
  | Mono | 2026-12-09 | check by hand | yes | Opens (it holds no numbers to check) | held, unchanged: not decided by the agent |
  | Monterey | 2026-12-09 | ok | not opened | script verdict ok only; a script verdict confirms no record | unchanged: not read by Claude in Chrome (script verdict only) |
  | Napa | 2026-12-09 | blocked | yes, 2 pages, plus the BenefitsCal upload page | Every number found | confirmed, 2026-12-09 |
  | Nevada | 2026-12-09 | not reached | yes, 2 pages | Every number found | confirmed, 2026-12-09 |
  | Orange | 2026-12-09 | check by hand | yes, 2 pages, plus 3 link-only pages | Every number found | confirmed, 2026-12-09 |
  | Placer | 2026-12-09 | blocked | yes, 2 pages | Every number found. The record's first address `/5209/Food-Healthcare-Financial-or-Housing-Ass` now redirects to `/2096/Human-Services`, which lacks only 916-784-6000 and 530-889-7610. The record names the CalFresh page for those two, and that page has them. | corrected: link `source-a` is the address the old one lands on; no fact removed |
  | Plumas | 2026-12-09 | ok | not opened | script verdict ok only; a script verdict confirms no record | unchanged: not read by Claude in Chrome (script verdict only) |
  | Riverside | 2026-12-09 | blocked | yes, 2 pages | Every number found | confirmed, 2026-12-09 |
  | Sacramento | 2026-12-09 | check by hand | yes, plus the contact page and the Application Center | Every number found. (800) 855-7100 and (916) 854-9307 are on the Application Center page, not the CalFresh page; the record's fax line says the latter. | held, unchanged: not decided by the agent |
  | San Benito | 2026-12-09 | check by hand | yes | 831-636-4180, 831-636-9754 and 95023 found. 831-637-9754 is not on the CalFresh page; the record attributes it to the hours-locations page, which was not opened. | held, unchanged: not decided by the agent |
  | San Bernardino | 2026-12-09 | check by hand | yes, plus find-an-office | Every number found | confirmed, 2026-12-09 |
  | San Diego | 2026-12-09 | check by hand | yes, plus Family Resource Centers | Every number found | confirmed, 2026-12-09 |
  | San Francisco | 2026-12-09 | check by hand | yes, plus locations | Every number found | confirmed, 2026-12-09 |
  | San Joaquin | 2026-12-09 | ok | not opened | script verdict ok only; a script verdict confirms no record | unchanged: not read by Claude in Chrome (script verdict only) |
  | San Luis Obispo | 2026-12-09 | check by hand | yes. The how-to-apply address serves a PDF, which was fetched and read; plus the CalFresh page and our-locations | Every number found | confirmed, 2026-12-09 |
  | San Mateo | 2026-12-09 | check by hand | yes, office locations and apply-calfresh | Opens | held, unchanged: not decided by the agent |
  | Santa Barbara | 2026-12-09 | check by hand | yes, 2 pages, plus dss-calfresh | Every number found | confirmed, 2026-12-09 |
  | Santa Clara | 2026-12-09 | blocked | yes | Every number found | confirmed, 2026-12-09 |
  | Santa Cruz | 2026-12-09 | ok | not opened | script verdict ok only; a script verdict confirms no record | unchanged: not read by Claude in Chrome (script verdict only) |
  | Shasta | 2026-12-09 | blocked | yes, 2 pages | Every number found | confirmed, 2026-12-09 |
  | Sierra | 2026-12-09 | not reached | **not reached**, 12:19 | Connection hangs, as for Alpine | not reached, record unchanged (row S5) |
  | Siskiyou | 2026-12-09 | not found | yes, both pages | **Both addresses show "Custom404" pages.** No number found. | withdrawn |
  | Solano | 2026-12-09 | check by hand | yes, 3 pages | Every number found except **PO Box 12000**. The record's mail line cites the CalFresh page, which lists "By Mail" with no address. The office-hours page has no PO box either. | corrected: mail line removed |
  | Sonoma | 2026-12-09 | check by hand | yes, plus call-us | Every number found | confirmed, 2026-12-09 |
  | Stanislaus | 2026-12-09 | ok | not opened | script verdict ok only; a script verdict confirms no record | unchanged: not read by Claude in Chrome (script verdict only) |
  | Sutter | 2026-12-09 | not reached | **not reached**, 12:15 to 12:16 | Chrome kept loading; curl with a browser User-Agent got 403 | not reached, record unchanged (row S5) |
  | Tehama | 2026-12-09 | check by hand | yes | Every number found | confirmed, 2026-12-09 |
  | Trinity | 2026-12-09 | check by hand | yes | Every number found | confirmed, 2026-12-09 |
  | Tulare | 2026-12-09 | blocked | yes | Every number found | confirmed, 2026-12-09 |
  | Tuolumne | 2026-12-09 | blocked | yes, plus `/293/CalFresh` | Every number found | confirmed, 2026-12-09 |
  | Ventura | 2026-12-09 | check by hand | yes, 3 pages | Every number found (the TTY line is on the how-to-apply page, as the record says). The how-to-apply address now redirects to `/human-services-agency/main-homepage/how-to-apply-for-calfresh/`. | corrected: link `page` address updated |
  | Yolo | 2026-12-09 | ok | not opened | script verdict ok only; a script verdict confirms no record | unchanged: not read by Claude in Chrome (script verdict only) |
  | Yuba | 2026-12-09 | not found | yes | **The address shows "404, Uh-oh! This Page Has Gone Missing".** | withdrawn |
  - **Table 2 (records).** california 1 to 2, 2026-12-03 to 2026-12-09, corrected (the phone languages and 711 sentence removed). ca-imperial 1 to 1, 2026-12-03 to 2026-12-09, confirmed. ca-lassen 1 to 1, 2026-12-03 unchanged, not reached. somewhere-else 2 to 2, 2026-11-25 to 2026-12-09, confirmed (`index.html` changed). timing-request 1 to 1, 2026-11-25, not read. Counties: ca-solano, ca-placer, ca-ventura 1 to 2, corrected, 2026-12-09; ca-siskiyou, ca-yuba 1 to 2, withdrawn, 2026-12-09; 31 other counties 1 to 1, confirmed, 2026-12-09. Records of tickets 19, 20, 21 are not in the register. These are findings of Claude in Chrome applied on the coordinator's plan; the owner still gives the answers and the sign-off.
- **Row S5 retry by Claude in Chrome on the owner's instruction, 2026-12-09 17:02 to 17:05 PST** (report `.scratch/first-build/team/owner-checks-2026-12-09/32-retry.md`). Alpine confirmed (phone, fax and address on /290/CalFresh); Humboldt confirmed (both pages match: phone, mail, fax, five offices, BenefitsCal upload); Sierra confirmed (every fact on /306/Public-Assistance; the linked poster says applications "cannot be completed over the phone", as the record states); Sutter confirmed (phone with its IVR line, PO Box 1535, fax, both Garden Highway offices and the document-return channels). Lassen still not reached (TLS handshake failure at 17:02 and 17:04, as in the morning). The four confirmed records take checked 2026-12-09 in the next change. The coordinator's recommendation for Lassen: if it is still not reached at the end of 2026-12-10, withdraw it under row S5, so the site shows the statewide route rather than facts nobody could read; the owner may choose to leave it unconfirmed instead.
- **The owner's word on Lassen, 2026-12-09: "leave it".** Lassen is not withdrawn. It keeps its record and its checked date of 2026-12-03 (current through 2027-01-02), marked not reached on 2026-12-09 (TLS failure at 11:49, 11:50, 17:02 and 17:04). Row S5's answer for Lassen is the owner's: leave unconfirmed.
- **Lassen withdrawn, on the owner's word of 2026-12-09 ("drop lassen then").** The owner tried the record's page too and could not connect; the owner found https://www.lassencounty.gov/266/Food-Assistance, which the coordinator read: it is the county's emergency-food page (Salvation Army, Crossroad Ministries, monthly flyers, the county's general line) and states none of the record's CalFresh facts (Lassen WORKs phone, P.O. Box 1359, fax, 1616 Chestnut Street and hours); third-party lists that carry them are not sources. `ca-lassen` is version 2 and withdrawn, its checked date stays 2026-12-03 (nobody read it since); a person in Lassen County sees the statewide route. CA7 and CV6 follow.
- **For the owner (tier 3, the privacy guard): a false positive in WebKit.** On main's check of 2e5f2b3, MB15 failed because WebKit's own random `X-Playback-Session-Id` header (`…6F1B8C412770`) contained the digits of a test seed (412.77, as 41277). Nothing typed was sent; the header is generated by the browser for media playback. The fix is to have the guard skip that one browser-generated header, which changes the privacy guard's checks and so needs the owner's word.
- **2026-12-11: Agent direct Chrome primary-source read on the owner's instruction (`"go ahead do it"` — agent read, NOT by the owner).**
  - **5 non-county records verified live (previously `2026-11-25`, stamped `2026-12-11`, version unchanged at `1`):** `assistance-worksheet` (`usa.gov/state-social-services` HTTP 200), `hardship-request` (CFPB `en-1697` and `debt-collection`, both HTTP 200), `card-guide` (`juicefin.com/agreements/` → 301 `/trust-center/cardholder-agreements` HTTP 200 listing `JPY8-11122025-002`; CFPB checking/savings PDF HTTP 200; `joinbankon.org/accounts/` HTTP 200), `jpy8` (`JPY8-11122025-002.pdf` HTTP 200; Section 1 phone decline before use + valid residential address → mailed check, Section 25 cancellation check + ACH alternative, Page 3 Bank Teller Withdrawal `$0.00` + third-party fees/limits verified verbatim), `release-pay` (`releasepay.com/` HTTP 200; no-cost check or ACH online via `processing.network/claims` or phone `877.592.1118`, no mail-in request channel stated). `timing-request` (site-authored wording, 0 external links) stays at `2026-11-25` pending the owner's read.
  - **4 of 5 held counties verified live (stamped `2026-12-11`, version unchanged at `1`):** `ca-mariposa` (both URLs HTTP 200 today including `/2597/Locations-and-Services`), `ca-mono` (both URLs HTTP 200), `ca-sacramento` (all 3 URLs HTTP 200; CalFresh vs. Application Center fax split and TDD/TTY confirmed verbatim), `ca-san-mateo` (all 4 URLs HTTP 200).
  - **10 of 11 remaining `2026-12-03` counties verified live (stamped `2026-12-11`, version unchanged at `1`):** `ca-calaveras`, `ca-lake`, `ca-madera`, `ca-mendocino`, `ca-modoc`, `ca-plumas`, `ca-san-joaquin`, `ca-santa-cruz`, `ca-stanislaus`, `ca-yolo` (`yolocounty.gov` → 301 `www.yolocounty.gov`, HTTP 200).
  - **1 county updated on owner's word (`"approve monterey"`, 2026-12-11):** `ca-monterey` bumped `version: 1` → `2`, `checked: '2026-12-11'` (agent Chrome read, not by the owner): `proofReturn` updated from Seaside to Marina (`King City, Marina, Salinas` and `Marina 831-899-8097`) to match live `/community-benefits`, and `inPerson.caution` added flagging that `/calfresh` still lists Seaside (`1281 Broadway Ave., CA 93955`) while `/community-benefits` lists Coastal Office in Marina (`2620 1st Ave., CA 93933, Limited Services`).
  - **1 county held unchanged at `2026-12-03` (current through `2027-01-02`):**
    - `ca-san-benito`: `hhsa.sanbenitocountyca.gov/public-assistance-2/calfresh-2/` and redirect host `hhsa.cosb.us` timed out (`net::ERR_CONNECTION_TIMED_OUT` at 14:55 PST) — left unchanged per row S5.
  - **5 credit URLs verified live in Chrome** (`cfpb-time-limit` `en-1389` → 301 `en-1423`, `cfpb-collector-notice` `en-331` → 301 `-about-the-debt-en-331`, `cfpb-dispute` `en-314`, `cfpb-credit-report` `en-309`, `childsupport.ca.gov`); `creditReadsConfirmed` flipped to `true` on owner's word; all 6 credit records keep `checked: '2026-12-06'` (current through `2027-01-05`).
  - **Part A date derivation & `recheck.test.ts` updated:** `recheck.test.ts` adds `readOn1211` (19 records `>= 2026-12-11`) and narrows `OWNER_READ_OPEN` to `['timing-request']`; Ticket 19, 20, 21, and 29 unit and browser tests now derive checked/stale dates from `register-dates.ts` instead of hardcoding `November 25 2026` / `2026-12-26`. `node scripts/check-content.ts` passes (`the register is current on 2026-12-11`). Status stays `claimed` pending the owner's own reads and sign-off.
