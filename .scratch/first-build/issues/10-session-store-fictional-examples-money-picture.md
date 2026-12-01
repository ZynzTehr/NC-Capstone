# 10: Session store, fictional examples, read-only money picture

**What to build:** A person on the start screen can try a fictional example with nothing typed. They pick Dana or Renee, and the site shows the Will my money last? screen for that example: the money counted, the costs, the money left at the end of the plan, the first short day, the earliest pocket shortfall when a pocket runs short, any cost with no settled way to pay, and expected pay marked as not counted. The word FICTIONAL stays in the strip the whole time. The person can clear the work after being told what clearing cannot reach. This ticket also puts the session in memory for the whole app: one store that changes only through `apply`, the leave-page prompt while work is in memory, the rule that leaving the document ends the session, and the test that an unexpected error on a screen keeps the session.

**Blocked by:** 04, 06, 09

**Status:** done

**Claimed by:** claude@local, 2026-11-30

**Baseline:** e0083f610fa189363cab99733b49528d2095231d

**Phase:** 1

**Verify:** 2

**Decision references:** spec: Revised Plan; One static document (the leave rules, `pagehide`, the error boundary, a screen that cannot be shown with the current session); Session and updates (first three bullets); Forecast rules (the money picture leads with the combined gap; a negative balance; `formatMoney` and `ProjectedAmount`); Domain model (the loaded Dana and Renee examples); Shared parts and accessibility (`ProjectedAmount` is built here); Build, check and deploy (where the cross-cutting pieces are built, ticket 10); Open Points rows on Dana's pockets, on the two lines beneath the headline, and on the fixture start date; Scope control (the Dec 1 shrink, load Dana only); Testing Decisions (AC3 and AC9 rows). PRD: FR02, FR03, FR07, FR08, AC3, AC9, the Dana and Renee fixtures. `CONTEXT.md`: Key decisions on the headline figure, on unresolved costs and on the leave-page prompt. `DESIGN.md`: Screens (Will my money last?, Clear my work); States (Filled, Partial, Unresolved, Fictional); Words; Type. `.agents/rules/product-invariants.md`: 1, 2, 4, 5, 9. `.agents/rules/authored-content.md`: 5, 6. Ticket 03: Types, Functions, Money format rules, Fixtures. Ticket 04: rules U1 to U12. Ticket 09: `SheetView`, the preview screen. Review round 2: F115, F116.

- [x] The files under Target files exist.
- [x] The session lives in one store, mounted outside the error boundary, and changes only through `dispatch`, which calls `apply`. No screen changes a session any other way.
- [x] Loading an example sends `loadExample`. Both examples load, and the strip reads FICTIONAL on every screen while `session.fictional` is not null.
- [x] `moneyPicture` has the signature and follows the rules in the section "The money picture model", and the screen draws that model in the order written under "The money picture screen".
- [x] Every balance figure on the money picture is drawn by `ProjectedAmount` from a `MoneyText` that `formatMoney` returned. The snapshot's cash and card amounts are `formatAmount` text. No file under `src/ui/` builds a `MoneyText` by hand or turns a bare number into money text for a balance.
- [x] Every status word on the money picture is the word in the section "Words shared with the entry screen and paper", letter for letter.
- [x] `SheetView`'s money cell draws through `ProjectedAmount`.
- [x] Clear my work asks first, names the four things clearing cannot reach, and clears only this app's session.
- [x] Leave rules L1 to L5 hold.
- [x] The named check passes: `pnpm check` runs the e2e suite `fictional-example` and it is green.
- [x] Row F11 passes: a screen that throws keeps the session.
- [x] Every row in the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids each test file covers.
- [x] Expected figures in the tests are the PRD's literals, written in the test. A failing expectation stops the ticket, which asks the owner.
- [x] This ticket uses nothing that ticket 05 builds. It sends no withdrawal command and no `replaceSnapshot`.
- [x] This ticket adds no field a person can type into, so it adds no seed to the seeded journey.
- [x] The suite runs under the privacy guard from ticket 02 and the shared accessibility fixture from ticket 06 on every screen and state it visits.
- [x] The working name of the site appears in no file this ticket adds.
- [x] One independent review of the diff is recorded in the ticket before it is marked done.

**Why ticket 05 is not a blocker.** Review finding F115 asked whether this ticket should also wait for ticket 05. It does not. The two loaded examples have no withdrawal record and one snapshot, so no rule from ticket 05 is reached. The spec's After column stands.

**The Dec 1 shrink.** If the owner applies the shrink "load Dana only" before this ticket is claimed, the Renee button, rows M6 and F5, and the Renee half of F12 are dropped, and the Done note says so.

## Target files

| File | Holds |
|---|---|
| `src/ui/shell/session-store.tsx` | `SessionProvider`, `useSession` |
| `src/ui/shell/leave-rules.ts` | `useLeaveRules`, the leave-page prompt and the `pagehide` and `pageshow` handling |
| `src/ui/parts/projected-amount.tsx`, `projected-amount.module.css` | The `ProjectedAmount` part |
| `src/ui/parts/sheet-view.tsx` | Changed: the money cell draws through `ProjectedAmount` |
| `src/ui/screens/examples/examples.tsx`, `examples.module.css` | The example chooser |
| `src/ui/screens/examples/can-load-example.ts`, `can-load-example.test.ts` | `canLoadExample` and rows C1 to C3 |
| `src/ui/screens/money/money.tsx`, `money.module.css` | The Will my money last? screen |
| `src/ui/screens/money/money-picture.ts`, `money-picture.test.ts` | `moneyPicture`, its types, and rows M1 to M13 |
| `src/ui/screens/clear/clear.tsx`, `clear.module.css` | The Clear my work screen |
| The shell from ticket 06 | Changed: mount `SessionProvider` outside the error boundary, call `useLeaveRules`, show FICTIONAL in the strip, add `Clear my work` to the foot line |
| The start screen from ticket 06 | Changed: the entry `Try a fictional example` and the text button `Back to my money picture` |
| The screen list from ticket 06 | Changed: the three screens below |
| `e2e/fictional-example.spec.ts` | Rows F1 to F16. Use the file suffix that ticket 02's `privacy-guard` suite uses if it differs |

`money-picture.ts` and `can-load-example.ts` import from `src/packages/domain/` only. They have no React import, so the unit tests run them at seam A.

## The session store

```ts
// src/ui/shell/session-store.tsx
import type { ReactElement, ReactNode } from 'react'
import type { ApplyResult, Command, Session } from '../../packages/domain'

export type SessionStore = {
  session: Session
  /** Calls apply(session, command). On ok it stores the new session. On a rejection it stores nothing.
   *  It returns the result either way, so a screen can show a rejection beside its field. */
  dispatch: (command: Command) => ApplyResult
}

export function SessionProvider(props: { children: ReactNode }): ReactElement
export function useSession(): SessionStore
```

- The store starts as `emptySession`. It keeps the current session in React state and in a ref, so two `dispatch` calls in one event each see the session the one before returned.
- `SessionProvider` is mounted in the shell, around the error boundary, so an error thrown by a screen does not unmount it.
- The session sits in memory beside the holder that ticket 06 builds for a screen's subject, with the same lifetime. If ticket 06's holder has a slot for the session, the store keeps the session there and keeps this interface.
- Nothing but `dispatch` writes the session. The session is never written to the address, `history.state`, storage or the console.
- "Work in memory" means `isEmptySession(session)` is false. A loaded example is work in memory.

## Leave rules

`useLeaveRules()` is called once in the shell. It is the only code outside ticket 06's history code that touches `window` events.

- L1. A reload or a new page load shows Start with an empty session. Nothing is kept, because nothing is stored.
- L2. While work is in memory, a `beforeunload` listener is set. It calls `event.preventDefault()` and sets `event.returnValue` to the empty string, which makes the browser show its own leave-page prompt. The app supplies no wording.
- L3. While the session is empty, no `beforeunload` listener is set. The listener is added and removed as the session changes.
- L4. On `pagehide` the store is set to `emptySession`. Leaving the document ends the session.
- L5. On `pageshow` with `event.persisted` true, the store is set to `emptySession` and the shell opens Start and replaces the current entry. If ticket 06 already opens Start on a restoring `pageshow`, reuse its handler and add the reset to it.

Ticket 14 adds a call to `dropEntryDraft` on `pagehide` and on a restoring `pageshow`, and the Clear my work screen calls it after an accepted `clear`.

## Screens

Use the screen ids that ticket 06's screen id table gives for these screens. If that table has no row for one of them, add it with the id below.

| Id | Heading (`h1`) | Can be shown when | Otherwise |
|---|---|---|---|
| `examples` | `Try a fictional example` | Always | |
| `money` | `Will my money last?` | `toForecastInput(session)` is not null | Opens Start, and the shell replaces the entry |
| `clear` | `Clear my work`, or `No work is held on this page` when the session is empty | Always | |

**Strip and foot line.** The shell's strip shows the word `FICTIONAL` after the name while `session.fictional` is not null. The foot line shows the text button `Clear my work`, which opens `clear`, while work is in memory, and hides it while the session is empty.

**Start screen.** Add the entry `Try a fictional example`, with the line `Two made-up people with made-up money. Nothing to type.` beneath it. It opens `examples`. While `toForecastInput(session)` is not null, Start also shows the text button `Back to my money picture`, which opens `money`.

**Example chooser.** Top to bottom:

1. The heading.
2. The line `These people are fictional. Loading one fills the page with made-up figures you can look at.`
3. When `canLoadExample(session)` is true, two buttons, each with its line beneath:
   - `Load Dana's example`: `Dana has $140 cash and $38 on a release card. Food, bus, a contact cost and a family contribution have to last 14 days.`
   - `Load Renee's example`: `Renee has $150 cash and no card. Daily essentials and a $40 credit card minimum on Day 9 have to last 14 days.`
4. When `canLoadExample(session)` is false, no load button. In their place the line `Loading an example replaces the work on this page. Clear my work first.` and the text button `Clear my work`.
5. The text button `Back to start`.

Neither load button is the primary button. Pressing one calls `dispatch({ type: 'loadExample', example })` and opens `money`. Loading an example over a loaded example needs no question.

```ts
// src/ui/screens/examples/can-load-example.ts
import type { Session } from '../../../packages/domain'
/** True when the session is empty or already holds a fictional example. */
export function canLoadExample(session: Session): boolean
```

No screen in phase 1 can make a session that is neither empty nor fictional, so item 4 has a unit row and no browser row. The first ticket that lets a person type work reaches it.

**Clear my work.** When work is in memory:

1. The heading `Clear my work`.
2. The line `This clears the work held on this page. It cannot be undone.`
3. The line `Clearing cannot reach:` and a list of four items: `printed copies`; `pages waiting in a printer queue`; `downloads`; `browser history`.
4. The primary button `Clear my work now`. It calls `dispatch({ type: 'clear' })`. The screen then shows its empty state and moves focus to the new heading.
5. The text button `Keep my work`, which goes back one entry in history.

When the session is empty:

1. The heading `No work is held on this page`.
2. The line `Printed copies, pages waiting in a printer queue, downloads and browser history are outside this page. Clearing does not reach them.`
3. The primary button `Back to start`.

## ProjectedAmount

```ts
// src/ui/parts/projected-amount.tsx
import type { ReactElement } from 'react'
import type { MoneyText } from '../../packages/domain'
export function ProjectedAmount(props: { money: MoneyText }): ReactElement
```

A component's return type is written `ReactElement`, imported from `'react'`. The React 19 types have no global `JSX.Element`.

It draws the figure in bold tabular numerals at 1.5rem, right-aligned, in Ink, and each entry of `lines` on its own line beneath the figure in the body face at 1rem or larger. The figure and its lines sit in one element marked `data-projected`, so a figure can never be placed without its lines. There is no colour for a negative figure: the minus sign and the word `short` come from `formatMoney`. This is the one component that prints a `MoneyText`. A `MoneyText` comes only from `formatMoney`, or from a sheet's money cell, which holds the same two fields.

## The money picture model

```ts
// src/ui/screens/money/money-picture.ts
import type { MoneyText, Session } from '../../../packages/domain'

export type PictureFigure = { label: string; money: MoneyText }

export type MoneyPicture = {
  fictionalNote: string | null
  planLine: string
  /** The lead: the combined balance on the last plan day. */
  end: PictureFigure
  firstShort: PictureFigure | null
  /** Set only when firstShort is null. */
  noShortLine: string | null
  pocketShort: PictureFigure | null
  unresolved: string[]
  countedLabel: string
  cash: string
  card: string
  cardAccess: string | null
  usableTotal: MoneyText
  costs: string[]
  /** Cash, then card, on the last plan day. */
  pockets: PictureFigure[]
  /** One entry per day in the forecast's days, with the combined figure. */
  days: PictureFigure[]
  owedLater: string[]
  unscheduled: string[]
  pay: string[]
}

export function moneyPicture(session: Session): MoneyPicture | null
```

`moneyPicture` returns null when `toForecastInput(session)` is null. Otherwise it calls `forecast` once and builds the model with these rules. It reads no clock and does not change the session. `labelOf` is the label of the cost with that id in `session.costs`. "The plan end" is the forecast's `window.end`. `dayLabel`, `formatAmount` and `formatMoney` are ticket 03's. `dayLabel(x)` below is short for `dayLabel(result.window, x)`, where `result` is what `forecast` returned. Ticket 03's signature is `dayLabel(plan, date)`, and `result.window` holds the `start` and `lengthDays` it reads.

| Field | Rule |
|---|---|
| `fictionalNote` | For `fictional` `'dana'`: `Fictional example, counted after a made-up $100 cash withdrawal with a $2 fee. This is not a fee schedule. Real fees depend on the actual card agreement.` For `'renee'`: `Fictional example. It assumes the card minimum can be paid from cash with no added fee. A real issuer may not accept cash.` For null: null |
| `planLine` | `Plan: ` + `dayLabel(start)` + ` to ` + `dayLabel(plan end)` + `.` |
| `end` | Label `Money left at the end of ` + `dayLabel(plan end)`. Money is `formatMoney(result.endBalance, labelOf)` |
| `firstShort` | Null when `result.firstShortDay` is null. Otherwise the label `First short day: ` + `dayLabel(its date)`, and the money is `formatMoney` of the combined figure of the `days` entry for that day |
| `noShortLine` | Null when `firstShort` is set. Otherwise by the kind of `endBalance`: complete gives `No short day in this plan for the costs listed.`; partial gives `No short day shows yet. These figures leave something out.`; unavailable gives `No short day can be shown yet.` |
| `pocketShort` | Null when `result.pocketShortfall` is null. Otherwise the label `Cash runs short first: ` or `Card runs short first: ` + `dayLabel(its date)`, and the money is `formatMoney` of that pocket's figure in the `days` entry for that day. It is shown whenever it is set, also when it falls on the first short day |
| `unresolved` | One string per entry of `result.unresolved`, in order, by its `why`: `unassigned` gives label + `: not assigned to cash or card.`; `needsBankOrOther` gives label + `: needs a bank or another way to pay.`; `methodUnknown` gives label + `: way to pay not known.`; `cardNotUsable` gives label + `: set to card, and no card can be used.` |
| `countedLabel` | `Counted on ` + `dayLabel(snapshot.asOf)`, then `, ` + the time when the snapshot's time is not null |
| `cash`, `card` | `formatAmount` of the snapshot's cash amount and card amount |
| `cardAccess` | Null when the card amount is `notApplicable`. Otherwise `Card access: ` + the card access word: `Available`, `Not available` or `I don't know` |
| `usableTotal` | `formatMoney(result.usableTotal, labelOf)` |
| `costs` | One string per cost in `session.costs`, in order: label + `: ` + `formatAmount(amount)` + the when part + `. ` + the pay part + `.` |
| `pockets` | Two entries from the last `days` entry: the label `Cash at the end of ` + `dayLabel(plan end)` with the cash figure, then `Card at the end of ` + `dayLabel(plan end)` with the card figure, each through `formatMoney` |
| `days` | One entry per `days` entry: the label is `dayLabel(its date)` and the money is `formatMoney` of its combined figure |
| `owedLater` | One string per entry of `result.owedLater`: label + `: ` + `formatAmount(amount)` + ` on ` + `dayLabel(on)` + `. Owed later, and not in the end figure.` |
| `unscheduled` | One string per entry of `result.unscheduled`: label + `: ` + `formatAmount(amount)` + `. No date yet, so it is in no figure.` |
| `pay` | When `session.income` is null: the one string `No expected pay is recorded.` Otherwise five strings: `Expected on: ` + the date text of `expectedOn`; `Amount: ` + `formatAmount(amount)`; `Usable on: ` + the date text of `usableOn`; `How it is paid: ` + the method word; `Confirmed: ` + the confirmed word: `Yes`, `No` or `I don't know` |

The when part of a cost line:

- A once cost with a known date: ` on ` + `dayLabel(date)`.
- A once cost with no date: ` with no date`.
- A daily cost: ` each day, ` + `dayLabel(first)` + ` to ` + `dayLabel(last day)`, where `planEnd` is the plan end. A cost entered through plan end adds ` (through plan end)`.

The pay part of a cost line is `Can be paid by: ` + the permitted word. When `permitted` is `either`, it goes on with `. Paid from: ` + the assigned word. By `permitted` and `assigned`:

| permitted | assigned | Text |
|---|---|---|
| cash | any | `Can be paid by: Cash only` |
| card | any | `Can be paid by: Card only` |
| either | cash | `Can be paid by: Cash or card. Paid from: Cash` |
| either | card | `Can be paid by: Cash or card. Paid from: Card` |
| either | unassigned | `Can be paid by: Cash or card. Paid from: Not decided` |
| otherOrBank | any | `Can be paid by: Needs a bank or another way` |
| unknown | any | `Can be paid by: I don't know` |

The date text of a `DateValue` is `dayLabel(date)` when known and `I don't know` otherwise.

### Words shared with the entry screen and paper

The money picture uses the same word for a fact as the entry screen and the printed sheet. Tickets 14 and 15 put these words in maps in `src/packages/domain/words.ts`. That file does not exist in phase 1, so `money-picture.ts` writes each word as a literal, letter for letter as below. Tickets 14 and 15 then make `money-picture.ts` read the maps, and no text on the screen changes.

| Fact | Words here | Map that holds them later |
|---|---|---|
| Card access | `available`: `Available`. `unavailable`: `Not available`. `unknown`: `I don't know` | `cardAccessWords`, ticket 14 |
| Pay method | `cash`: `Cash`. `check`: `Check`. `directDeposit`: `Direct deposit`. `payCard`: `Pay card`. `other`: `Another way`. `unknown`: `I don't know` | `payMethodWords`, ticket 14 |
| Confirmed | `yes`: `Yes`. `no`: `No`. `unknown`: `I don't know` | `triWords`, ticket 14 |
| Permitted method | `cash`: `Cash only`. `card`: `Card only`. `either`: `Cash or card`. `otherOrBank`: `Needs a bank or another way`. `unknown`: `I don't know` | `permittedWords`, ticket 15 |
| Assigned pocket | `cash`: `Cash`. `card`: `Card`. `unassigned`: `Not decided` | `assignedWords`, ticket 15 |
| Why a cost is unresolved | `unassigned`: `not assigned to cash or card`. `needsBankOrOther`: `needs a bank or another way to pay`. `methodUnknown`: `way to pay not known`. `cardNotUsable`: `set to card, and no card can be used` | `unresolvedWords`, ticket 15 |

An unknown date reads `I don't know`, the word ticket 23's `describePay` prints for an unknown day.

Paid marks are not shown by this ticket. `result.withdrawalsNotApplied` is not shown by this ticket, because it is filled from ticket 05.

## The money picture screen

One column, top to bottom. A section heading is an `h2` in the label style of `DESIGN.md`. Each figure is one row with its label on the left and `ProjectedAmount` on the right. A list that is empty hides its whole section, heading included.

1. The heading `Will my money last?`
2. `fictionalNote`, when not null.
3. `planLine`.
4. The lead, with no heading: the `end` figure. Then `firstShort` as a figure, or `noShortLine` as a line. Then `pocketShort` as a figure, when set.
5. Section `Payment method unresolved`, when `unresolved` is not empty: the list, then the line `These costs are counted in the figures above. No pocket is shown to pay them yet.`
6. Section `Money counted`: the line `countedLabel`; the rows `Cash` and `Card` with the `cash` and `card` text in the figure style; `cardAccess` as a line, when not null; the row `Usable total` with `usableTotal` through `ProjectedAmount`.
7. Section `Costs listed`: the `costs` list.
8. Section `Cash and card`: the two `pockets` figures.
9. Section `Day by day`: a real table with the caption `Money left at the end of each day`, the column headers `Day` and `Money left`, and one row per `days` entry, the figure through `ProjectedAmount`.
10. Section `Owed later`, when `owedLater` is not empty: the list.
11. Section `No date yet`, when `unscheduled` is not empty: the list.
12. Section `Expected pay, not counted`: the `pay` list, then the line `Expected pay is not in any figure on this page.`
13. The line `These figures cover the listed costs only. They are not an all-clear.`
14. The primary button `Print a blank week sheet`, which stores `{ kind: 'blankWeekSheet', ref: null }` in the holder's `subject.sheet` and opens the preview from ticket 09, the screen with the id `sheet` in ticket 06's screen id table. Then the text button `Back to start`. Ticket 23 makes `My week sheet` the primary button here, and `Print a blank week sheet` becomes a text button beneath it.

The screen is read-only. It has no field. Its next steps beyond the blank sheet come with tickets 14, 17 and 19.

### Exactly what Dana shows

- Strip: the name and `FICTIONAL`.
- Note: the Dana `fictionalNote`.
- `Plan: Day 1, Tue Dec 1 to Day 14, Mon Dec 14.`
- `Money left at the end of Day 14, Mon Dec 14`: `−$37 short`, with no line beneath.
- `First short day: Day 11, Fri Dec 11`: `−$7 short`.
- No pocket shortfall line. Neither pocket is shown to run short.
- `Payment method unresolved`: `Food: not assigned to cash or card.` and `Contact: not assigned to cash or card.`
- `Money counted`: `Counted on Day 1, Tue Dec 1`; Cash `$140`; Card `$38`; `Card access: Available`; Usable total `$178`.
- `Costs listed`:
  - `Food: $6 each day, Day 1, Tue Dec 1 to Day 14, Mon Dec 14 (through plan end). Can be paid by: Cash or card. Paid from: Not decided.`
  - `Bus: $4 each day, Day 1, Tue Dec 1 to Day 14, Mon Dec 14 (through plan end). Can be paid by: Cash only.`
  - `Contact: $15 on Day 1, Tue Dec 1. Can be paid by: Cash or card. Paid from: Not decided.`
  - `Family contribution: $60 on Day 5, Sat Dec 5. Can be paid by: Cash only.`
- `Cash and card`: both figures are partial. Each carries the line `does not include: Food, not assigned to cash or card; Contact, not assigned to cash or card`.
- `Day by day`: 14 rows. The row `Day 7, Mon Dec 7` reads `$33`, the row `Day 11, Fri Dec 11` reads `−$7 short`, and the row `Day 14, Mon Dec 14` reads `−$37 short`. Every row is complete.
- No `Owed later` and no `No date yet` section.
- `Expected pay, not counted`: `Expected on: Tue Dec 15, 2026`; `Amount: I don't know`; `Usable on: I don't know`; `How it is paid: I don't know`; `Confirmed: No`; then the fixed line.

### Exactly what Renee shows

- Strip: the name and `FICTIONAL`.
- Note: the Renee `fictionalNote`.
- `Plan: Day 1, Tue Dec 1 to Day 14, Mon Dec 14.`
- `Money left at the end of Day 14, Mon Dec 14`: `−$30 short`.
- `First short day: Day 12, Sat Dec 12`: `−$10 short`.
- `Cash runs short first: Day 12, Sat Dec 12`: `−$10 short`.
- No `Payment method unresolved` section.
- `Money counted`: `Counted on Day 1, Tue Dec 1`; Cash `$150`; Card `No card`; no card access line; Usable total `$150`.
- `Costs listed`:
  - `Essentials: $10 each day, Day 1, Tue Dec 1 to Day 14, Mon Dec 14 (through plan end). Can be paid by: Cash only.`
  - `Credit card minimum: $40 on Day 9, Wed Dec 9. Can be paid by: Cash only.`
- `Cash and card`: Cash `−$30 short`, complete. Card `No card`.
- `Day by day`: 14 rows. `Day 9, Wed Dec 9` reads `$20`, `Day 11, Fri Dec 11` reads `$0`, `Day 12, Sat Dec 12` reads `−$10 short`, `Day 13, Sun Dec 13` reads `−$20 short` and `Day 14, Mon Dec 14` reads `−$30 short`.
- `Expected pay, not counted`: `No expected pay is recorded.`, then the fixed line.

## The error-keeps-session test

Row F11 proves that the session provider sits outside the error boundary. It makes a real screen throw during render without adding any test code to the app. The preview screen from ticket 09 calls `todayLocal()` during its first render, and `todayLocal` calls `getFullYear`, so the test breaks that getter for one screen change.

1. Load Dana's example and go back to Start.
2. In the page, save `Date.prototype.getFullYear` and replace it with a function that throws `new Error('planted by test')`.
3. Press `Print a blank week sheet`. The preview throws while rendering, and ticket 06's error screen is shown.
4. In the page, put the saved getter back.
5. Use the error screen's way back to Start.
6. Check that the strip still reads `FICTIONAL`, that `Back to my money picture` is shown, and that the money picture still reads `−$37 short` at the end of Day 14.

The planted throw writes nothing to the console, because ticket 06's root option keeps a caught error out of it. Ticket 02's guard has no allowance for a console message, so the test runs under the guard unchanged and every guard check stays on. If a console message is logged, the ticket stops and asks the owner. If ticket 06's own tests already have a way to make a screen throw, use that way in place of steps 2 to 4 and keep steps 1, 5 and 6.

## I/O and edge cases

Rows C and M are unit rows. Rows F run on the export under the privacy guard and the accessibility fixture. Money in the rows is as the PRD prints it. A negative figure starts with the minus sign U+2212.

| Row | Input or state | Expected outcome |
|---|---|---|
| C1 | `canLoadExample(emptySession)` | true |
| C2 | `canLoadExample(danaExampleSession)` | true |
| C3 | `canLoadExample` of `emptySession` after `setPlan` 2026-12-01, 14 | false |
| M1 | `moneyPicture(danaExampleSession)` | `planLine` is `Plan: Day 1, Tue Dec 1 to Day 14, Mon Dec 14.` `countedLabel` is `Counted on Day 1, Tue Dec 1`. `cash` is `$140`, `card` is `$38`, `cardAccess` is `Card access: Available`, and `usableTotal` is the figure `$178` with no lines |
| M2 | The same model | `end` is the label `Money left at the end of Day 14, Mon Dec 14` with the figure `−$37 short` and no lines. `firstShort` is the label `First short day: Day 11, Fri Dec 11` with the figure `−$7 short`. `noShortLine` is null. `pocketShort` is null |
| M3 | The same model | `unresolved` is the two strings under "Exactly what Dana shows". `costs` is the four strings there, in that order. `fictionalNote` is the Dana note |
| M4 | The same model | `days` has 14 entries. Entry 7 is `Day 7, Mon Dec 7` with `$33`. Entry 11 is `Day 11, Fri Dec 11` with `−$7 short`. Entry 14 is `Day 14, Mon Dec 14` with `−$37 short`. Every entry has no lines. `pockets` has two entries, and each has the one line `does not include: Food, not assigned to cash or card; Contact, not assigned to cash or card` |
| M5 | The same model | `pay` is `Expected on: Tue Dec 15, 2026`, `Amount: I don't know`, `Usable on: I don't know`, `How it is paid: I don't know`, `Confirmed: No`. `owedLater` and `unscheduled` are empty |
| M6 | `moneyPicture(reneeExampleSession)` | `cash` is `$150`, `card` is `No card`, `cardAccess` is null, `usableTotal` is `$150`. `end` is `−$30 short`. `firstShort` is `First short day: Day 12, Sat Dec 12` with `−$10 short`. `pocketShort` is `Cash runs short first: Day 12, Sat Dec 12` with `−$10 short`. Day 9 is `$20`, Day 11 is `$0`, Day 13 is `−$20 short`, Day 14 is `−$30 short`. `pockets` is cash `−$30 short` and card `No card`, both with no lines. `unresolved` is empty. `pay` is `No expected pay is recorded.` `costs` is the two strings under "Exactly what Renee shows" |
| M7 | `moneyPicture(danaPreWithdrawalCardFoodSession)` | `cash` is `$40` and `card` is `$140`. `pocketShort` is `Cash runs short first: Day 5, Sat Dec 5` with `−$40 short`. `unresolved` is empty. The first cost string ends `Can be paid by: Cash or card. Paid from: Card.` |
| M8 | `moneyPicture(emptySession)`, and of a session with a plan and no snapshot | null in both cases |
| M9 | Dana's example, then `addCost` labelled `Phone`, known 2500 cents, once on 2026-12-20, cash only | `owedLater` is `Phone: $25 on Sun Dec 20, 2026. Owed later, and not in the end figure.` `end` is still `−$37 short` with no lines |
| M10 | Dana's example, then `addCost` labelled `Phone`, amount unknown, once with no date, cash only | `unscheduled` is `Phone: I don't know. No date yet, so it is in no figure.` `end` is the figure `−$37 short` with the line `does not include: Phone, no date`. The last cost string is `Phone: I don't know with no date. Can be paid by: Cash only.` |
| M11 | A plan from 2026-12-01 for 14 days with a snapshot whose cash is unknown and with no card | `cash` is `I don't know`. `end` is the figure `no figure yet` with the line `missing: the cash amount`. `firstShort` is null and `noShortLine` is `No short day can be shown yet.` |
| M12 | A plan from 2026-12-01 for 14 days, cash known 10000 cents, no card, and a cost labelled `Rent`, known 2000 cents, once on 2026-12-03, permitted `otherOrBank` | `unresolved` is `Rent: needs a bank or another way to pay.` `end` is the figure `$80` with the line `payment method unresolved: Rent`. `noShortLine` is `No short day shows yet. These figures leave something out.` The cost string is `Rent: $20 on Day 3, Thu Dec 3. Can be paid by: Needs a bank or another way.` |
| M13 | `moneyPicture` called twice on a deep-frozen `danaExampleSession` | Both results are deeply equal and nothing throws |
| F1 | Start at 360px wide, nothing typed | The entry `Try a fictional example` is shown. Pressing it shows the chooser with focus on its heading and the two load buttons. The strip does not read `FICTIONAL`, and the foot line has no `Clear my work` |
| F2 | `Load Dana's example` | The money picture is shown with focus on `Will my money last?` The strip reads `FICTIONAL`. The screen shows `$140`, `$38` and `$178`, the row `Money left at the end of Day 14, Mon Dec 14` with `−$37 short`, the row `First short day: Day 11, Fri Dec 11` with `−$7 short`, and the day row `Day 7, Mon Dec 7` with `$33`. The address is the origin alone |
| F3 | The same screen | The section `Payment method unresolved` lists Food and Contact with the two strings above. No text on the screen holds `runs short first`. Both figures under `Cash and card` sit in an element marked `data-projected` that also holds the line `does not include: Food, not assigned to cash or card; Contact, not assigned to cash or card` |
| F4 | The same screen | The section `Expected pay, not counted` shows the five Dana pay lines and `Expected pay is not in any figure on this page.` The screen shows `These figures cover the listed costs only. They are not an all-clear.` The screen has no `input`, `textarea` or `select` element |
| F5 | From Start, the chooser, `Load Renee's example` | The strip reads `FICTIONAL`. The screen shows Cash `$150`, Card `No card` and no text `Card access`. It shows `First short day: Day 12, Sat Dec 12` with `−$10 short`, `Cash runs short first: Day 12, Sat Dec 12`, the day rows `Day 9, Wed Dec 9` with `$20`, `Day 11, Fri Dec 11` with `$0`, `Day 13, Sun Dec 13` with `−$20 short` and `Day 14, Mon Dec 14` with `−$30 short`, and `No expected pay is recorded.` It has no heading `Payment method unresolved` |
| F6 | Dana loaded, then `Clear my work` in the foot line | The clear screen shows the four items `printed copies`, `pages waiting in a printer queue`, `downloads` and `browser history`. Nothing is cleared yet: the strip still reads `FICTIONAL` |
| F7 | On that screen, `Keep my work` | The money picture is shown again with `−$37 short`. The strip still reads `FICTIONAL` |
| F8 | On the clear screen, `Clear my work now` | The heading `No work is held on this page` has focus. The strip does not read `FICTIONAL`. The foot line has no `Clear my work`. The guard finds no storage write. `Back to start` shows Start with no `Back to my money picture` |
| F9 | After F8, Back until the entry that showed the money picture | Start is shown in its place, with no page load |
| F10 | Dana loaded, then a reload with the test accepting the dialog; then, with an empty session, a second reload | The first reload raises one dialog of type `beforeunload`, and after it Start is shown with no `FICTIONAL` and no `Back to my money picture`. The second reload raises no dialog |
| F11 | The steps under "The error-keeps-session test" | The error screen is shown at step 3. After step 5 the strip reads `FICTIONAL`, and the money picture reads `−$37 short` at the end of Day 14 |
| F12 | Dana loaded, then Start, the chooser, `Load Renee's example` | The picture shows Renee's `$150` and `−$30 short`, and no `Food` cost. No question is asked |
| F13 | Dana loaded on the money picture: Back, Back, then Forward, Forward | The chooser, then Start with `Back to my money picture`, then the chooser, then the money picture with `−$37 short`. No page load and no request happens, and the strip reads `FICTIONAL` throughout |
| F14 | Dana loaded, then in the page a `pagehide` event, then a `pageshow` event with `persisted` true | Start is shown. The strip does not read `FICTIONAL`. Start has no `Back to my money picture` |
| F15 | Dana loaded, `Print a blank week sheet` from the money picture, then `Print this sheet` with the print call stubbed | Under print media the sheet's strip does not hold `FICTIONAL`, because the blank sheet holds no example data. After the print call the neutral line shows, and Back shows the money picture with `−$37 short` |
| F16 | The chooser, the money picture for Dana and for Renee, and both states of the clear screen, under the shared accessibility fixture | Zero axe violations, no sideways scroll, every control at least 44 by 44 CSS pixels, and reflow at 320px, at 1280px and at 200 percent |

## Comments

- Done 2026-11-30: `vp run check` exit 0 on 59f04eb, rerun by the coordinator (499 unit tests in 31 files, 135 Chromium browser tests, 131 of 134 on WebKit); matrix: C1 to C3 in `can-load-example.test.ts`, M1 to M13 in `money-picture.test.ts`, F1 to F16 with F2b and F10b in `e2e/fictional-example.spec.ts`, all tested; review: code review by the reviewer agent on opus, pass with follow-ups, all fixed in 59f04eb (Keep my work goes back one history entry; FICTIONAL prints at the top of a screen while an example is loaded; the title follows the heading after a clear; a row for leave rule L3). Figures match the PRD: Dana ends Day 14 at minus $37 with the first short day on Day 11 at minus $7; Renee ends at minus $30 with the first short day on Day 12 at minus $10. Departures: the shell scan now allows `history.back()` with no argument, in one helper, so that Keep my work can go back; the screen is named `picture`; `examples` was added to the screen ids; `Memory` now holds the session; earlier suites were updated for the new entry with no expectation removed. Carried forward to tickets 17 and 19: an end figure of exactly $0 reads as no short day, and a zero buffer must not read as safe. unverified: no screen was looked at by eye by the implementer; Safari, a phone browser and a real back/forward cache restore were not tried; the leave prompt is covered on Chromium only.
