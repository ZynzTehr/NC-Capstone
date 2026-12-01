# 32: Source re-check and link check

**What to build:** The owner opens every official address the site ships, reads each source again, and stamps each content record with the day it was read. After this ticket no record has a checked date before 2026-12-09, so the demonstration stays current past the deadline: a record read on 2026-12-09 is current through 2027-01-08. The work is the owner's. An agent does three things around it: it prepares the date helper and the tests before the owner starts, it makes the edits the owner dictates, and it fills in the evidence tables. An agent never opens a link on the owner's behalf and calls it opened, never confirms a source, and never types a date the owner did not state. Nothing in the repository requests an outside page: the check is the owner's, by hand.

**Blocked by:** 17, 19, 20, 21, 22, 29, 30

**Status:** ready-for-human

**Phase:** 3

**Verify:** 1

**Decision references:** spec: Content register (the checked date, the owner confirms each record, freshness at day 30 and day 31, the withdrawn mark, "Link not working?"), Risks and Limits (the 2026-11-25 row and the broken link row), Alternatives Considered (Broken links, Freshness clock), Who Does What, Schedule and gates (Wed Dec 9), Planned tickets (32 is owner-only), Scope control. PRD: FR10, acceptance checks 2, 10 and 11, and the official addresses in its text. `.agents/rules/authored-content.md` rules 1, 2 and 4. Ticket 13's rows EV7 (what Gate 1 confirmed and the date it left) and Gate 1 step 3. Tickets 17, 19, 20, 21, 22, 29 and 30 for the records and tests this ticket reads.

- [ ] Named check: every official link opens, and no checked date is before 2026-12-09.
- [ ] Part A is done before the owner starts: `src/packages/content/register-dates.ts` and its test exist, the file holds no copy of the 31 day rule (ticket 29's row S3 scans it), every test that reads a date from the shipped register derives it from the register, and `vp run check` passes with every checked date still 2026-11-25. Rows D1 to D9 and T1 to T3 pass.
- [ ] The owner opens each address in Table 1 by hand, in a browser, on a day on or after 2026-12-09, and Table 1 records for each one: opened, or not reached, with the date read and what was seen. The two national links written in `index.html` are the first two addresses of the `somewhere-else` record, and row C14 of `scripts/fallback-notice.test.ts` proves the file holds exactly those two.
- [ ] The owner reads each record in Table 2 against its sources, using the list of claims under "What the owner confirms", and gives one answer for each record: confirmed, corrected, or withdrawn. An agent never gives that answer.
- [ ] For the two card examples the owner re-checks, on the agreement itself, JPY8's before-use provision (section 1) against its cancellation provision (section 25), and Release Pay's documented request channels.
- [ ] Each record's `checked` is set to the day the owner says they read it, on or after 2026-12-09 and not after the date of the machine that runs the checks.
- [ ] A record whose wording, source address or terms changed has its `version` raised by exactly one. A record confirmed unchanged keeps its version.
- [ ] A source that has moved, changed or gone is handled by the owner's choice of two: correct the record from the official page's own text, or mark it withdrawn. Nothing is inferred and no address is added. A source that could not be reached on the day follows row S5.
- [ ] No fee, phone number, address, deadline or office is added unless the source states it for that exact place and the PRD's text allows it.
- [ ] `index.html` carries `Official sources checked <date>.` with the date of the `somewhere-else` record, written as `longDate` writes it.
- [ ] `src/packages/content/recheck.test.ts` exists, holds row S10, and passes: every shipped record's `checked` is on or after 2026-12-09.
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
| 2 | Agent | Lists every link of every record of the register, in register order, from the record files, and copies the list into Table 1, so the owner sees the whole list and the counts. The list has 17 lines on 15 distinct addresses. It sends no request |
| 3 | Owner | Opens each address in Table 1 by hand, in a private window of a browser. A PDF counts as opened when the browser shows the document. Marks each as opened, or not reached. The agent writes the owner's words in Table 1, and for a not reached address the time of day as `HH:MM` local |
| 4 | Owner | Reads each record against its sources, with the claims listed under "What the owner confirms", and says for each record: the date read, and confirmed, corrected, or withdrawn |
| 5 | Agent | Makes only the edits the owner has said, one record at a time, following "Applying the owner's answer". After the last record is stamped or withdrawn it adds `recheck.test.ts` |
| 6 | Agent | Runs `node scripts/check-content.ts`, then `vp run check`, and fills Table 2 and the Done note |
| 7 | Owner | Reads the tables and signs off with a date. A redeploy happens only if the owner says so |

If a step fails, the ticket stays open. A record the owner has not yet confirmed keeps its old date and its old version.

## Part A: before the owner starts

Part A changes no checked date, no version and no word a person reads. `vp run check` passes before it, and passes after it with the same nine records dated 2026-11-25 and the same version numbers.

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
grep -rnE "2026-11-25|November 25 2026|2026-12-25|2026-12-26" src e2e scripts index.html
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
| `src/packages/content/route-content.test.ts` | Row R1 (the `checked: '2026-11-25'` key of its loop is deleted, and nothing else in R1 changes). The two `checkedLine` rows for shipped records (R4 for `san-mateo`, C5 for `somewhere-else`). Row R9 (San Mateo day 30 and day 31, with the warning). Row C6 (`somewhere-else` day 30, day 31, warning). Row R10 and C13, which becomes the three checks below |
| `src/packages/sheets/route-card.test.ts` | Row K1 (the checked line, record `san-mateo`). Row K5 (the call `view('san-mateo', '2026-12-26')` and the two `November 25 2026` expectations, record `san-mateo`). The first row K6, whose loop tuples `[sheet, place]` gain the record id as a third member (`'san-mateo'`, then `'indiana'`) so the checked line is built from each record's own date. The second row K6 (`somewhere-else`). Row K7 (the call `view('san-mateo', '2026-12-26')`) |
| `src/ui/screens/preview/build-sheet.test.ts` | The `new Date('2026-12-26T12:00:00')` of the stale checklist row, record `san-mateo` |
| `e2e/food-maintained.spec.ts` | The `STALE_WARNING` constant, the `Official sources checked` lines in the card and checklist lists, row M13, and the day 30 and day 31 rows |
| `e2e/food-entry-only.spec.ts` | The `STALE_WARNING` constant, the last entry of `NOTICE_LINES` (the `index.html` notice, so it uses the `somewhere-else` record), rows F9 and F10, and the checked-line check |
| `e2e/guest-paths.spec.ts` | The checked-line check in row G2 |

Tickets 17 to 30 add more hits, and the grep finds them. These are examples, taken from their drafts; the grep is the list:

| Ticket | Where | Record |
|---|---|---|
| 17 | Rows C7, C9 and J24: the clock or the `today` of `2026-12-25` and `2026-12-26`, and the warning text with `November 25 2026` | `timing-request` |
| 19 | The `hardship-request` sheet row that checks the `Official sources checked` paragraph (row Q2), the record's `checked` (row M2), rows M5, M13 and Q16, and the browser row that fixes the clock at 2026-12-26 and reads the stale warning (row J12). Rows R10 and C13 of `route-content.test.ts` are the three checks below | `hardship-request` |
| 20 | Rows E7 (day 30 and day 31 with both warnings), V4 (`checkContent`), U4 (the `Checked` rows of both examples), B2 (the checked line on the balance screen), U8, P5, P8 and B19 | `card-guide`, `jpy8`, `release-pay` |
| 21 | Rows W1 (the `head` with `checked` and `checkedLine`), W4 (the record's `checked`), S2 (the date `2026-12-26`), A12 (the clock and the warning text), W2, H6, H7, H8 and S3 | `assistance-worksheet` |
| 22 | Rows H3 (the checked paragraph) and H8 (`printDate` `2026-12-26` and `2026-12-25`) | `san-mateo` |
| 29 | Every row of `content-status.test.ts`, `withdrawn-record.test.ts` and `e2e/stale-and-withdrawn.spec.ts` that sets `2026-12-25` or `2026-12-26` or writes `November 25 2026` (the E, W, D and L rows). Where a row reads several records at one date, it becomes one call or one clock for each record. Rows S1 and S2 stay | each record the row names |
| 30 | The accessibility visits that fix the clock at 2026-12-26 to reach a stale state, including `request/stale` | `timing-request` and the record of each other stale state it visits |

A hit that fits none of the four patterns and none of the six allowed places stops Part A: the agent lists it and asks the owner.

Row R10 and C13 of `route-content.test.ts` is replaced by these checks, because the nine records will no longer share one date:

1. For every record `id` in the shipped register: `checkContent(lastCurrentDay(id))` holds no problem of kind `stale` with that id. `checkContent(firstStaleDay(id))` holds exactly one problem of kind `stale` with that id, which is `{ kind: 'stale', id, checked: checkedDate(id), daysOld: 31 }`, when the record is not withdrawn, and none when it is withdrawn.
2. `checkContent(latestChecked)` is `[]`, where `latestChecked` is the latest `checked` among the shipped records. This holds while the shipped dates are less than 31 days apart.
3. `checkContent(addDays(earliestChecked, -5))` is one `{ kind: 'checkedAfterToday', id }` for each shipped record in register order, where `earliestChecked` is the earliest `checked` among them.

The existing check that `checkContent('2026-12-26', [planted({ withdrawn: true })])` is `[]` uses a planted register and stays as it is.

Step 5 adds one more rule for a failing expectation of a record's `version` number: it is changed to the new number as a literal, and each change is listed in the Done note.

The e2e default clock of `2026-12-02` stays. A record checked after the clock is not stale, so its screen shows as it does now.

## What the owner confirms

The register is the list. It holds nine records, in this order: `san-mateo`, `indiana`, `somewhere-else`, `timing-request`, `hardship-request`, `card-guide`, `jpy8`, `release-pay` and `assistance-worksheet`. Eight of them hold links: 17 record links on 15 distinct addresses. `timing-request` holds no link. Table 1 is the list of every `links` entry of every record, in register order.

For each address the owner confirms only what the record says about it. A sentence in a record that says what a page offers, lists, links, holds or provides is a claim. The claims below are the sentences of the records and of the fixed screen strings that name a source, and no claim is added to them. If a claim no longer holds, the page is not as the record says, and the owner chooses correct or withdraw.

| Record (version, tier) | Addresses | The owner confirms |
|---|---|---|
| `san-mateo` (1, maintained guide) | `sm-apply`, `sm-verify`, `sm-offices`, `second-harvest` | The apply page lists these ways to apply for CalFresh: online, by mail, by phone, by fax and in person. It links BenefitsCal for applying online and gives the mailing details, the phone number, the fax number and where to go. The verification page links online, return-envelope, fax and regional-office options and the office list. The offices page is the list of regional offices. Second Harvest's page is a public locator for groceries or prepared meals. The record copies no phone number, address or hour |
| `indiana` (1, maintained guide) | `in-snap`, `in-forms`, `emergency-food` | The SNAP page links to the Benefits Portal and to local DFR offices. The forms index holds the printable SNAP application (it downloads from Indiana's own forms page, as Gate 1 found, and that is not a fault). The USAGov page is an emergency food starting point that links to lookups for food near you. The record still says nothing about how Indiana takes proof back |
| `somewhere-else` (1, entry-only) | `state-directory`, `emergency-food` | The directory page lists the social services agency of each state. The USAGov emergency food page is as above. These are the two addresses in `index.html` |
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
| `san-mateo` | `sm-apply` | `https://www.smcgov.org/hsa/apply-calfresh` | | | |
| `san-mateo` | `sm-verify` | `https://www.smcgov.org/hsa/submit-verifications` | | | |
| `san-mateo` | `sm-offices` | `https://www.smcgov.org/hsa/medi-cal-hsa-regional-offices` | | | |
| `san-mateo` | `second-harvest` | `https://www.shfb.org/get-food/` | | | |
| `indiana` | `in-snap` | `https://www.in.gov/fssa/dfr/snap-food-assistance/` | | | |
| `indiana` | `in-forms` | `https://www.in.gov/fssa/dfr/forms-documents-and-tools/forms` | | | |
| `indiana` | `emergency-food` | `https://www.usa.gov/emergency-food-assistance` | | | |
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

The 17 lines are 15 distinct addresses: the USAGov emergency food address is in two records and the state directory address is in two. The record `timing-request` holds no outside address and has no line here.

## Table 2: records

Filled in at step 6. The result is `confirmed`, `corrected`, `withdrawn`, or `not reached` (row S5).

| Record | Version before | Version after | Checked before | Checked after | Result | Edit made, in one line |
|---|---|---|---|---|---|---|
| `san-mateo` | 1 | | 2026-11-25 | | | |
| `indiana` | 1 | | 2026-11-25 | | | |
| `somewhere-else` | 1 | | 2026-11-25 | | | |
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
| D5 | `checkedDate('san-mateo')` and `checkedDate('timing-request')` against the shipped register | The record's `checked` in each case |
| D6 | `checkedDate('no-such-record')` | Throws `no record named no-such-record` |
| D7 | A two-record test register, the records checked 2026-12-09 and 2026-12-10, with `lastCurrentDay` and `firstStaleDay` of each | `2027-01-08`, `2027-01-09` for the first and `2027-01-09`, `2027-01-10` for the second |
| D8 | For every record of the shipped register: `daysFrom(checked, lastCurrentDay(id))` and `daysFrom(checked, firstStaleDay(id))` | 30 and 31. This proves the helper against the rule in `dates.ts` |
| D9 | `route('san-mateo', lastCurrentDay('san-mateo'))` and `route('san-mateo', firstStaleDay('san-mateo'))` | A `maintained` view, then a `staleFallback` view. The same for `somewhere-else`: an `entryOnly` view with no warning, then one with the warning. `timingTemplate(lastCurrentDay('timing-request'))` is a `ready` view with `warning` null, and at `firstStaleDay('timing-request')` it is a `ready` view with a warning. If the owner later withdraws one of these records, this row falls under item 4 of "Applying the owner's answer" |
| T1 | Part A done, no date changed. `vp run check` | Passes. The counts of unit and browser tests are the same as before Part A, plus the rows of `register-dates.test.ts` |
| T2 | The grep in Part A, after Part A | Every hit is in an allowed place. No test that reads the shipped register or the page holds `2026-11-25`, `November 25 2026`, `2026-12-25` or `2026-12-26` |
| T3 | As a proof, once: change `checked` of every record under `src/packages/content/records/` to `2026-12-09` and the `index.html` date to `December 9 2026`, run `vp run check`, then change every one of those edits back by hand | The run passes. After the edits are undone, `git diff` of `src/packages/content/records/` and `index.html` is empty |
| S1 | The owner says "san-mateo, read 2026-12-09, confirmed" | `checked` is `2026-12-09`, `version` stays 1, nothing else in the record changes. Table 2 says `confirmed`, 1 to 1 |
| S2 | The owner finds that a sentence of `indiana` no longer matches its page, and gives the page's text | The sentence follows the page. `checked` is the date, `version` is 2. Tests that held the old sentence now hold the new one. Table 2 says `corrected`, 1 to 2. The new sentence holds no fee, phone number, address, deadline or office the page does not state for Indiana, holds no digit (rows R8 and C15 of `route-content.test.ts`), and passes `banned-phrases.test.ts`. A proposed sentence that fails either test is not saved: the agent shows the failure and asks the owner for another |
| S3 | An address answers 301 to a new official address, and the owner says to correct it | The record's link `url` is the new address. The old address appears nowhere in `src`, `e2e`, `scripts` or `index.html`. `version` rises by one, `checked` is the date. Table 1 says what was seen |
| S4 | A page is gone (404 or 410) or no longer says what the record says, and the owner says withdraw | `withdrawn: true`, `version` rises by one, `checked` is the date. If the record is a route, it is not on the chooser, and `checkContent(firstStaleDay(id))` holds no `stale` problem for it. Failing suites are listed to the owner and not edited |
| S5 | An address cannot be reached on the day (no answer, a timeout, a 5xx, or a block at the owner's location) | Table 1 says `not reached`, with what was seen, the date and the time of day. The record is unchanged: same `checked`, same `version`. The owner tries again on a later day. A record still not reached at the end of 2026-12-10 is either withdrawn (row S4) or left as it is, and the owner says which. A record left as it is makes this ticket not done: the Done note and ticket 35 list it as unconfirmed, `check-content` fails from 2026-12-26, and `recheck.test.ts` is not added while any record is still dated before 2026-12-09, because it would fail |
| S6 | The owner says a read date before 2026-12-09 | The agent does not set it. The owner reads again on or after 2026-12-09 |
| S7 | The owner says a date after the machine's date | The agent does not set it. `checkContent` would report `checkedAfterToday` |
| S8 | The owner supplies the official Release Pay request page | The `url` of link `release-pay-site` becomes that address and its `label` becomes `Release Pay: official request page`. `version` rises to 2, `checked` is the date. The tests of ticket 20 that hold `https://releasepay.com/` or the old label change to the new values. No other link is added |
| S9 | The owner supplies the agreement version and date shown in the JPY8 document | `agreementVersion` is the version exactly as the owner gives it, and `agreementDate` is the date written `YYYY-MM-DD`. `version` rises to 2, `checked` is the date. Where the owner gives one only, the other stays null. The keys `agreementVersion` and `agreementDate` join the `skip` list of rows R8 and C15 of `route-content.test.ts`, because the owner's version may hold digits. The rows of ticket 20 that hold `Version and date not recorded here.` for JPY8 (find them with `grep -rn "not recorded here" src e2e`) change to the line that ticket 20 prints for what the owner gave: `JPY8, version <version>, dated <longDate>.` for both, `JPY8, version <version>. Date not recorded here.` for the version only, `JPY8, dated <longDate>. Version not recorded here.` for the date only. Where the owner gives neither, both stay null and print as not recorded |
| S10 | `recheck.test.ts`, run after the last record is stamped | For every record of the shipped register, `checked >= '2026-12-09'`. A record dated 2026-11-25 fails it. The test holds the one literal `2026-12-09` and the rule's reason in a comment of one line |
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
| One date or several | Each record gets the date the owner read its sources, so the dates may differ. Each is on or after 2026-12-09 and not after the machine's date. `index.html` carries the `somewhere-else` date |
| Where the tests get the checked date | From the register through `register-dates.ts`, which is not exported from `index.ts`. The alternative, one shared literal in every test, would break at the first record read on another day |
| The default clock of the browser suites | Stays `2026-12-02`. A record checked after the clock is not stale and shows as it does now |
| What "corrected" may use | Only the official page's own text for that exact place. For `timing-request`, which has no page, only the words the owner gives. An agent does not fill a gap from memory or from another place |
| A moved address | Corrected by replacing the `url` with the address the owner copies from the official page, keeping the link's id and label. The one exception is S8 |
| A withdrawn record that breaks suites | The agent stops and lists them. It does not change a suite to fit, because a withdrawn shipped record changes the guest paths |
| An address that cannot be reached | Table 1 says `not reached` with the date and time. The record is unchanged. The last day to read again is 2026-12-10, the day of Gate 3. After it the owner withdraws the record or leaves it unconfirmed, and an unconfirmed record keeps this ticket open and is listed in ticket 35 and the README limits |
| A PDF | It counts as opened when the browser shows the document. The JPY8 agreement and the CFPB checklist are PDFs |
| The permanent floor | `recheck.test.ts` fails any shipped record checked before 2026-12-09, so a record added later with the PRD's old date is caught. It stays after this ticket |
| Evidence for ticket 35 | Tables 1 and 2 and the Done note are the evidence for the owner's source check of both card examples, which ticket 20 moved to Gate 3, and for the source row of acceptance check 2 |

## Questions for the owner

None.
