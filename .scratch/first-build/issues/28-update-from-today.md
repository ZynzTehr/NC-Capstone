# 28: Update from today

**What to build:** A person with a session already open, typed or rebuilt from paper, opens Update from today from the money picture. They choose the day of the new count, type today's cash and card balances, answer card access again, and mark which of today's costs are paid. A cost that was due before the count and is not marked paid is asked about: paid, still owed or take it off the list. A saved withdrawal that the new card line stops counting is asked about too, and a count on the same day as the last one asks before it replaces it. The site then forecasts only what remains, with the plan end date unchanged. The screen lists the added days, Day 15 to Day 21 with their dates, before it asks whether to extend a 14 day plan to 21 days. A day after the plan end offers the extension or a new plan. The screen also offers checking the employer's pay method and usable date as a next action before expected pay. Confirm card access again on an action record opens this screen. All the rules are ticket 26's. This ticket adds a screen, a draft slot and no domain code.

**Blocked by:** 15, 16, 17, 22, 26, 27

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-03

**Baseline:** 19f9045179dbaf66f27a58121f704a2c1c8fbcb9

**Phase:** 3

**Verify:** 2

**Decision references:** spec: Session and updates, Forecast rules (a 14 day plan is extended only when the person confirms it), Shared parts and accessibility, Privacy by construction (the seeded journey), One static document, and the Open Points rows on "confirm card access again", a past one-time cost marked still owed, drop for a past deferred installment, an update outside the plan, and a day outside the plan typed in a `DateField`. `DESIGN.md`: Screens (Update from today, sketch w3), States, Words, Interaction and accessibility. PRD: FR06, AC7, AC11 and the Dana and Renee tables. Product invariants 1, 2, 4, 5 and 9. Tickets: 06 (the screen id `update`, the holder), 10 (the money picture, the leave rules), 14 and 15 (the form parts and the form conventions, `entry-form.ts`), 16 and 18 (requests: the locks, the paid-mark rule; 16 also the sessions `danaAsked37Session` and `danaAgreed37Session`), 17 (the request screen and `e2e/support/typed-request.ts` that the browser rows use to reach Dana's agreed $37 case, and `dropWork`, `WorkHolders` and `focusField`), 19, 20 and 27 (the terms of the `other` argument that `clear.tsx` gives `holdsWork`), 22 (`Confirm card access again`), 26 (`updateFromToday`, `answerPast`, `extendPlan`, `updateQuestions`, `updateDayState`, every rejection kind). Owner decisions of 2026-12-01: 2 (unreviewed typing survives Back and Forward, is dropped when the document is left, and the leave-page prompt does not cover it), 3 (a typed date uses the browser's own date input), 11 (a still-owed cost counts on the day of the count unless another day is given), 12 (no drop for a past deferred installment), 13 (an update after the plan end or before the last count is rejected, and the screen offers an extension or a new plan), 17 (the static bans are a tripwire).

- [x] The browser suite `update-from-today` (file `e2e/update-from-today.spec.ts`) passes inside `vp run check` and covers every row V below, including $70 reaching $0 (V1), $74 less $4 (V2), the extension confirmed (V3) and declined (V4), and $0 with $50 on an unavailable card then $50 cash (V5).
- [x] The unit file `src/ui/screens/update/update-form.test.ts` passes, with rows D, R, S, M and G below. `src/ui/shell/update-slot.test.ts` passes with rows L1 to L3 and L5, `src/ui/shell/memory.test.ts` with row DW6 (row L4 below), and `resolve-entry.test.ts` with row L6.
- [x] The screen lives in `src/ui/screens/update/` with the id `update` and the title `Update from today`. It is registered in `screens.ts` with the rule that `toForecastInput(memory.session)` is not null, so it opens only when a session has a plan and a count. Row L6 and row V0 prove it.
- [x] The money picture has the plain button `Update from today`. `Confirm card access again` on an action record opens `update` when the session has a plan and a count, and `enter` when it does not.
- [x] Every change goes through `apply` with ticket 26's commands. The form builds the commands, runs them in order on a working copy, and stores them only when every one was accepted. A rejection shows its message beside its field and clears nothing else. Rows S1 to S4 and M2 prove it.
- [x] Card access is asked on every update. Nothing is chosen when the screen opens, whatever the last count held. The cash and card boxes also open blank. Rows D2 and V1 prove it.
- [x] The person marks which of today's costs are paid. Marks already stored show ticked. Paid occurrences drop and deferred obligations stay, as ticket 26's rules do. Rows S1, S2, S11 and V2 prove it.
- [x] The plan end date is shown and does not change unless the person chooses `Yes, extend my plan to Day 21, Mon Dec 21`. The extension step lists Day 15 to Day 21 with their dates before it asks. Rows V3 and V4 confirm it and decline it.
- [x] A past one-time cost not marked paid is asked about with the answers `Paid`, `Still owed`, `Take it off my list` and `Not sure yet`. A past deferred installment, and a cost with a hardship request, is offered `Paid`, `Still owed` and `Not sure yet`. `Not sure yet` is chosen when the screen opens, and it leaves the figures partial with the line ticket 26 fixes. Rows D3, D4, V7 to V11 prove it.
- [x] A saved withdrawal dated on the day of the count asks whether the balances already include it, every time. A saved withdrawal dated after the day of the count that the new card line stops counting must be answered: keep it listed as not counted, or take it off the list. Rows R1 to R3, S12, S13, V12 and V13 prove it.
- [x] A count dated on the day of the last count asks before it replaces it: a box to tick, and Review is refused without it. Rows S10 and V5 prove it.
- [x] A day after the plan end shows the choice of extending to 21 days or starting a new plan when 21 days reach it, and offers a new plan only when they do not. A day before the last count is refused. Rows D5, S8, S9 and V14 prove it.
- [x] The update day is picked from the list of plan days from the last count on, written as `Day 7, Mon Dec 7`. Any other date is typed in a `DateField` after the option `Another date`.
- [x] The money picture after an update reads from the new count. No past spending is subtracted twice. Rows V1, V2 and V6 to V10 prove it.
- [x] Nothing typed on this screen is saved until the person presses `Update my money picture`. Typing survives Back and Forward, is dropped with the session when the document is left or work is cleared, and is dropped when the update is accepted. The leave-page prompt does not cover it. The Clear screen offers to clear while an update draft is held. Rows L1 to L5 and V17 prove it.
- [x] A balance left blank, or marked `I don't know`, is accepted and leaves the figures partial or without a figure, with the line that names it. Rows S6 and S7 prove it.
- [x] A sheet printed after an update keeps the page caps of its sections: Dana's filled week sheet with the default boxes stays at 4 pages, and with a request and `Requests and their terms` ticked, and the default boxes, at 5. Row V19 proves it. No cap is asserted for any other combination of boxes. If it passes either cap, the ticket stops and asks the owner, and no text is cut.
- [x] The money picture's button `Update from today` is hidden in print (class `screen-only`), so Dana's example picture still prints on at most 3 pages. Row V21 proves it.
- [x] The suite runs under the privacy guard and the shared accessibility fixture, with the labels in the rows. The seeded journey gains the three seeds under Seeds, and the guard's own row G28 lists them.
- [x] Every fixed string is in `update-words.ts` or is a message in `update-form.ts`, and row G1 scans each against the banned-phrase patterns.
- [x] Every figure in a test is a literal from the PRD's Dana and Renee tables, from ticket 26's rows, or worked by hand in the rows below. No expected value is edited to fit the code. A failing figure is a question for the owner.
- [x] The existing suites `enter-balances`, `enter-costs`, `week-sheet`, `fictional-example`, `start` and `privacy-guard` (apart from row G28 and the seeded journey) pass with no expected value changed. The rows of `record-what-happened` that this ticket edits are named under Target files.
- [x] No file under `src/packages/` changes. Nothing writes to storage, an address or a request, reads a clock outside `todayLocal()`, or builds a property name from a string. Every type is brought in with a top-level `import type`, and no inline `import('...')` type appears.
- [x] Every row in the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids each test file covers.
- [x] One independent review of the diff is recorded in the ticket before it is marked done.

## Target files

| File | Change |
|---|---|
| `src/ui/screens/update/update-words.ts` | New. Every fixed string of the screen, as written under Words |
| `src/ui/screens/update/update-form.ts` | New. The draft and the pure functions under Update form. No React import |
| `src/ui/screens/update/update-form.test.ts` | New. Rows D1 to D9, R1 to R3, S1 to S17, M1 to M3 and G1 |
| `src/ui/screens/update/update.tsx` | New. The component `Update`, as written under Screen |
| `src/ui/screens/update/update.module.css` | New. The rules `section`, `sectionHeading`, `summary`, `dayList` and `answer`, with the same values as `enter.module.css` gives `section`, `sectionHeading` and `summary`. `dayList` has `margin: 0 0 var(--space-4)` and `padding: 0 0 0 var(--space-5)`. `answer` has `margin: 0 0 var(--space-4)` |
| `src/ui/shell/update-slot.ts` | New. `UpdateDraftSlot`, `UpdateDraftHolder` (with `holds`), `createUpdateHolder` and `draftFor`. No React import |
| `src/ui/shell/update-slot.test.ts` | New. Rows L1 to L3 and L5 |
| `src/ui/shell/memory.test.ts` (ticket 17) | Row DW6: `dropWork` empties the update holder, as written in row L4 |
| `src/ui/shell/memory.tsx` | Add `update: UpdateDraftHolder` to `WorkHolders` and `holders.update.drop()` as the last line of `dropWork` (ticket 17 created both), make the holder with `useState(createUpdateHolder)`, and add `useUpdateDraft`. Nothing existing is renamed or removed. `useDropEntryDraft` is unchanged |
| `src/ui/screens/clear/clear.tsx` | The `other` argument that `clear.tsx` gives `holdsWork` gains the term `update.holds()`, joined by or, after the term `continueDraft.holds()` that ticket 27 added. The five terms are then `request.holds()`, `cardBill.holds()`, `question.holds()`, `continueDraft.holds()` and `update.holds()`, with `update` from `useUpdateDraft()`. `clearWork` and `holdsWork` do not change |
| `src/ui/shell/screens.ts` | Import `Update` from `../screens/update/update` and add the entry `update: { id: 'update', title: 'Update from today', canShow: (memory) => toForecastInput(memory.session) !== null, Component: Update }` directly after the entry `picture` |
| `src/ui/shell/resolve-entry.test.ts` | The sorted list of registered ids gains `'update'` between `'start'` and `'week-sheet'`, the name of that test gains `update` as its last id, after `continue`, and row L6 is added. No other expectation changes |
| `src/ui/screens/enter/entry-form.ts` | Add the word `export` to `MESSAGE_RANGE`, `MESSAGE_REFLECTED` and `MESSAGE_GENERIC`. `parseMessage` is already exported by ticket 17, which blocks this ticket. No value and no other line changes |
| `src/ui/screens/money/money.tsx` | Add the plain button `Update from today`, with the class `screen-only` beside `controls.plain`, directly after the button `Print a blank week sheet`, as written under Screen |
| `src/ui/screens/record/record.tsx` (ticket 22) | The target of `Confirm card access again` is `navigate(toForecastInput(session) === null ? 'enter' : 'update')`, with `toForecastInput` imported from the domain package. The line above the button does not change |
| `e2e/update-from-today.spec.ts` | New. Rows V0 to V21 |
| `e2e/support/update-dana.ts` | New. The helpers named under Browser helpers |
| `e2e/seeds.ts` | Add the three seeds under Seeds |
| `e2e/privacy-guard.spec.ts` | Add the journey step under Seeds, and extend the expectation of row G28 |
| `e2e/record-what-happened.spec.ts` (ticket 22) | Rows K4 and K11 change as written under Browser rows |

Nothing under `src/packages/`, `scripts/` or `public/` changes, and `app.config.ts` is untouched. The working name appears in no added file.

## Words

Every string a person reads is written here. `update-words.ts` exports one object `updateWords`. A fixed sentence is a string, and a sentence that carries a day, an amount or a label is a function that returns a string. Day labels come from `dayLabel(plan, date)`, amounts from `formatAmount`.

| Key | Text |
|---|---|
| `heading` | `Update from today` |
| `intro` | `Type what I have now. Leave a box blank, or choose I don't know, when I am not sure. Nothing is saved on this computer.` |
| `replacesLine` | `This count replaces my last one. The plan end date stays the same unless I extend the plan below.` |
| `lastCount(label)` | `My last count: <label>.` |
| `dayHeading` | `Day of this count` |
| `dayLabel` | `Day I counted this money` |
| `anotherDate` | `Another date` |
| `anotherDateField` | `Date I counted this money` |
| `timeLabel` | `Time I counted it (optional)` |
| `replaceLegend` | `Same day as my last count` |
| `replaceOption(label)` | `Replace my count from <label> with these numbers` |
| `replaceHint` | `My earlier numbers are not kept.` |
| `canExtendNotice(end)` | `This day is after my plan ends on <end>. I can extend the plan to 21 days below, or start a new plan.` |
| `afterEndNotice(end)` | `This day is after my plan ends on <end>, and 21 days would not reach it. I can start a new plan.` |
| `newPlan` | `Start a new plan` |
| `planHeading` | `Plan end` |
| `planLine14(start, end)` | `Plan: <start> to <end>. The end date stays the same unless I extend the plan.` |
| `planLine21(start, end)` | `Plan: <start> to <end>. This plan is already 21 days long.` |
| `addedDays` | `If I extend the plan to 21 days, these days are added:` |
| `extendEffect(end)` | `A cost listed through the plan end then runs through <end>. A cost owed later on one of these days then counts on that day.` |
| `extendLegend` | `Extend my plan to 21 days?` |
| `extendNo(end)` | `No, keep my plan ending <end>` |
| `extendYes(end)` | `Yes, extend my plan to <end>` |
| `moneyHeading` | `Money I have now` |
| `cashLegend` | `Cash` |
| `cardLegend` | `Money on my release card` |
| `accessLegend` | `Card access` |
| `accessHint` | `Can the card be used today? I answer this each time I count.` |
| `withdrawalsHeading` | `Cash I took out of the card` |
| `sameDayLegend(amount, day)` | `Do the balances above already include the withdrawal of <amount> on <day>?` |
| `futureLegend(amount, day)` | `What should I do with the withdrawal of <amount> on <day>?` |
| `futureKeep` | `Keep it listed, not counted` |
| `futureRemove` | `Take it off my list` |
| `pastHeading` | `Costs due before this day` |
| `pastIntro` | `These were due before this count and are not marked paid. Anything I am not sure about stays listed, and the figures say they leave it out.` |
| `pastLegend(label, amount, day)` | `<label>, <amount>, due <day>` |
| `pastPaid` | `Paid` |
| `pastStillOwed` | `Still owed` |
| `pastDrop` | `Take it off my list` |
| `pastNotSure` | `Not sure yet` |
| `pastLockedHint` | `This payment is part of a request, so it cannot be taken off my list.` |
| `whenLegend(label)` | `When does <label> count?` |
| `whenCountDay(day)` | `On the day of this count, <day>` |
| `whenOtherDay` | `On another day` |
| `onDayLabel(label)` | `Day it counts for <label>` |
| `onDateLabel(label)` | `Date it counts for <label>` |
| `onAfterEnd` | `A day after the plan ends` |
| `todayHeading` | `Today's costs` |
| `paidLegend` | `Which of today's costs are paid?` |
| `paidHint(day)` | `Costs due on <day>. Tick each one I have already paid. A cost I leave unticked is still counted.` |
| `payHeading` | `Before my pay arrives` |
| `payStep` | `A next step: ask my employer how I will be paid and the first day I can use the money. Expected pay is not counted until it is in a balance I type here.` |
| `payNone` | `No expected pay is recorded.` |
| `payRecorded(words)` | `Expected pay, not counted: <words>` |
| `primary` | `Update my money picture` |
| `changeCosts` | `Change my costs` |
| `back` | `Back to my money picture` |
| `amountNotKnown` | `amount not known` |
| `saveFailed` | `This could not be saved. Check the form and try again.` |

`<amount>` in a legend is `formatAmount` of a known amount. `amountText(amount)` is `formatAmount(amount)` for a known amount and `updateWords.amountNotKnown` for any other kind. `<words>` in `payRecorded` is `describePay(income, plan)`.

The money picture's new button is `Update from today`. The summary after a rejected command is `updateWords.saveFailed`. The summary after a failed Review is `errorSummary(count)` from `entry-form.ts`.

## Contracts

### The draft slot

`src/ui/shell/update-slot.ts` imports types only, and no React.

```ts
import type { Session } from '../../packages/domain'
import type { UpdateDraft } from '../screens/update/update-form'

/** The draft, and the session object it was built from. */
export type UpdateDraftSlot = { draft: UpdateDraft; session: Session }
export type UpdateDraftHolder = {
  read: () => UpdateDraftSlot | null
  write: (slot: UpdateDraftSlot) => void
  drop: () => void
  /** True while a slot is held: `read() !== null`. */
  holds: () => boolean
}
export function createUpdateHolder(): UpdateDraftHolder

/** `held` when it is not null and `held.session === session`, else a new slot `{ draft: build(), session }`.
 *  It writes nothing. A draft built from an earlier session object is never reused. */
export function draftFor(held: UpdateDraftSlot | null, session: Session, build: () => UpdateDraft): UpdateDraftSlot
```

`createUpdateHolder` is written like `createEntryHolder`: a closure over one variable that starts null. `memory.tsx` makes the holder with `useState(createUpdateHolder)` beside the entry holder, adds it to the type `WorkHolders` (ticket 17) as the member `update` and `holders.update.drop()` as the last line of `dropWork` (ticket 17), puts it in the object `useHolder` returns, and exports:

```ts
/** The draft slot of the Update from today screen. */
export function useUpdateDraft(): UpdateDraftHolder
```

`useDropEntryDraft` already returns the one stable function built from `dropWork`, and `useLeaveRules` and `Clear` already call it, so `pagehide`, a restoring `pageshow` and an accepted `clear` drop the update draft with the other drafts. `leave-rules.ts` and `clear-work.ts` do not change. The Clear screen counts an update draft as work: `clear.tsx` appends `|| update.holds()` to the `other` argument it gives `holdsWork` (ticket 17 created the argument, tickets 19, 20 and 27 added their terms). The leave-page prompt still reads `isEmptySession(session)` alone, so unreviewed typing never sets it.

### Update form

`src/ui/screens/update/update-form.ts` imports from `../../../packages/domain`, from `../../../packages/sheets/index` (for `withdrawalNotCounted`), from `../../parts/field-values` (`amountOfDraft` and the types `DayDraft` and `MoneyDraft`), from `./update-words` (`updateWords`), and from `../enter/entry-form` the type `FieldError` and the names `errorSummary`, `parseMessage`, `MESSAGE_RANGE`, `MESSAGE_REFLECTED` and `MESSAGE_GENERIC`. It has no React import, reads no clock, and changes no session it is given.

```ts
export type PastChoice = 'paid' | 'stillOwed' | 'drop' // 'Not sure yet' is the absence of an entry
export type PastDraft = {
  key: string // occurrenceKey(costId, date)
  choice: PastChoice
  counts: 'countDay' | 'otherDay' // read when choice is 'stillOwed'. countDay at first
  on: DayDraft // read when counts is 'otherDay'. { kind: 'none' } at first
}
export type UpdateDraft = {
  day: DayDraft
  time: string
  cash: MoneyDraft
  card: MoneyDraft
  cardAccess: CardAccess | null // null means not answered
  replace: boolean // the box for a count on the same day as the last one
  extend: boolean // the choice to extend a 14 day plan to 21 days
  sameDay: { id: WithdrawalId; reflected: boolean }[] // the answered ones
  future: { id: WithdrawalId; keep: boolean }[] // the answered ones
  past: PastDraft[] // the answered ones, never 'Not sure yet'
  paid: string[] // the keys of today's occurrences that are ticked
}

export type SameDayRow = { id: WithdrawalId; legend: string }
export type FutureRow = { id: WithdrawalId; legend: string; hint: string }
export type PastRow = { key: string; costId: CostId; date: LocalDate; legend: string; dropAllowed: boolean }
export type TodayRow = { key: string; costId: CostId; date: LocalDate; label: string; paid: boolean }
export type UpdateRows = {
  plan: PlanWindow // the plan the form works on: the stored one, or the 21 day one when draft.extend is true and the stored one has 14 days
  previous: LocalDate // the stored count's as-of date
  asOf: LocalDate | null // the chosen day, when it is a real date
  storedState: UpdateDay | null // updateDayState against the stored plan
  state: UpdateDay | null // updateDayState against `plan`
  asksReplace: boolean // state is 'inside' and asOf equals previous
  sameDay: SameDayRow[]
  future: FutureRow[]
  past: PastRow[]
  today: TodayRow[]
}
export type UpdateResult = { ok: true; session: Session; commands: Command[] } | { ok: false; errors: FieldError[] }
```

`FieldError` is the type `entry-form.ts` exports. Field keys are fixed: `day`, `replace`, `time`, `extend`, `cash`, `card`, `cardAccess`, `w:<id>:reflected`, `w:<id>:keep`, `p:<key>:answer`, `p:<key>:when`, `p:<key>:on` and `paid`. They are also the element ids of the controls, so focus moves by id as `enter.tsx` does.

```ts
export function occurrenceKey(costId: CostId, date: LocalDate): string // `${costId}-${date}`, for example 'c4-2026-12-05'
export function chosenDay(day: DayDraft): LocalDate | null // 'day' and 'other' with a real date give it. Anything else gives null
export function cardUsable(draft: Pick<UpdateDraft, 'card' | 'cardAccess'>): boolean // card.choice is not 'noCard' and cardAccess is 'available'
export function openDay(session: Session, today: LocalDate): DayDraft
export function newUpdateDraft(session: Session, today: LocalDate): UpdateDraft
export function workingSession(draft: UpdateDraft, session: Session): Session
export function updateRows(draft: UpdateDraft, session: Session): UpdateRows
export function setUpdateDay(draft: UpdateDraft, session: Session, day: DayDraft): UpdateDraft
export function setExtend(draft: UpdateDraft, session: Session, extend: boolean): UpdateDraft
export function setCardLine(draft: UpdateDraft, patch: Partial<Pick<UpdateDraft, 'card' | 'cardAccess'>>): UpdateDraft
export function setPastChoice(draft: UpdateDraft, key: string, choice: PastChoice | 'notSure'): UpdateDraft
export function setPastWhen(draft: UpdateDraft, key: string, counts: 'countDay' | 'otherDay'): UpdateDraft
export function setPastOn(draft: UpdateDraft, key: string, on: DayDraft): UpdateDraft
export function setSameDayAnswer(draft: UpdateDraft, id: WithdrawalId, reflected: boolean): UpdateDraft
export function setFutureAnswer(draft: UpdateDraft, id: WithdrawalId, keep: boolean): UpdateDraft
export function setPaidKeys(draft: UpdateDraft, keys: string[]): UpdateDraft
export function submitUpdate(draft: UpdateDraft, session: Session): UpdateResult
export function updateRejectionError(rejection: Rejection, command: Command, session: Session): FieldError
```

`updateRows`, `workingSession` and `submitUpdate` throw a `RangeError` whose message starts `update-form: ` when the session has no plan or no count. The screen's `canShow` makes that unreachable.

**`openDay`.** It returns `{ kind: 'day', date: today }` when the session has a plan and a count, `today` is a real date, `today` is a day of the stored plan, and `today` is not before the count's as-of date. Otherwise it returns `{ kind: 'none' }`. It never returns a day outside the plan.

**`newUpdateDraft`.** It starts from the empty draft `{ day: { kind: 'none' }, time: '', cash: { text: '', choice: 'typed' }, card: { text: '', choice: 'typed' }, cardAccess: null, replace: false, extend: false, sameDay: [], future: [], past: [], paid: [] }` and returns `setUpdateDay(empty, session, openDay(session, today))`. The cash, card and access fields are never read from the stored count.

**`workingSession`.** When `draft.extend` is true and the stored plan has 14 days it returns the session after `apply(session, { type: 'extendPlan' })`. In every other case it returns `session`.

**`updateRows`.** It reads the working session, then:

- `plan` is the working session's plan. `previous` is the stored count's as-of date. `asOf` is `chosenDay(draft.day)`.
- `storedState` and `state` are null when `asOf` is null. Otherwise they are `updateDayState` of the stored plan and of `plan`, with `previous` and `asOf`.
- When `state` is not `'inside'`, the four lists are empty and `asksReplace` is false.
- When it is `'inside'`: `asksReplace` is `asOf === previous`. `q` is `updateQuestions(working, asOf)`.
- `sameDay` has one row for each id of `q.sameDayWithdrawals`, in order, with the legend `updateWords.sameDayLegend(formatAmount({ kind: 'known', cents: cashReceived }), dayLabel(plan, on))`, where `cashReceived` and `on` are the stored withdrawal's.
- `future` has one row for each saved withdrawal of the working session dated after `asOf` and with `reflected` not true (false or null), in stored order, when `cardUsable(draft)` is false, and none otherwise. Its legend is `futureLegend` with the same two arguments. Its hint is `${label}: ${value}` of `withdrawalNotCounted(plan, on)`, which reads `Withdrawal on Day 3, Thu Dec 3 not counted: there is no card that can be used`.
- `past` has one row for each entry of `q.past`, in order, with the legend `pastLegend(cost label, amountText(amount), dayLabel(plan, date))` and `dropAllowed` as `q.past` gives it.
- `today` has one row for each entry of `q.today`, in order. Its label is `<cost label>, <amountText>`. The amount is the cost's own amount for a daily cost, and for a one-time occurrence the amount of the entry of `onceOccurrences([cost], effectiveInstallmentsOf(working))` with that date. `paid` is the entry's `paid`.

**`setUpdateDay`.** It sets `day`, keeps `extend`, and clears `replace`, `sameDay` and `future`, because each depends on the day. It reads `updateRows` for the new day. `past` keeps the entries whose key is a row of the new `past` list and drops the rest. A kept entry whose choice is `stillOwed` and whose `counts` is `otherDay` gets `on` set to `{ kind: 'none' }`, because the day it counts must not be before the new day. `paid` becomes the keys of the rows of `today` whose `paid` is true.

**`setExtend`.** It sets `extend`, then keeps `replace`, `sameDay`, `future` and the day. `past` and `paid` are filtered to the keys that are still rows of `past` and of `today`.

**`setCardLine`.** It merges the patch. When `cardUsable` changes between the old draft and the result, `future` becomes `[]`, because the answers depend on the card line. Otherwise `future` is kept.

**The setters.** `setPastChoice(draft, key, 'notSure')` removes the entry for `key`. For any other choice it replaces the entry with `{ key, choice, counts: 'countDay', on: { kind: 'none' } }`. `setPastWhen` sets `counts` and resets `on` to `{ kind: 'none' }`. `setPastOn` sets `on`. Each of the three does nothing when the draft has no entry for the key. `setSameDayAnswer` and `setFutureAnswer` replace the entry for the id or add one. `setPaidKeys` replaces `paid`. None changes another field.

**`submitUpdate`.** It returns the first error list that is not empty, in the order below, and otherwise builds and runs the commands.

*Errors, in page order.* The list is built in this order and returned whole.

1. `day`. `chosenDay(draft.day)` is null: `Choose the day I counted this money.` when the day kind is `none`, and `Enter the date.` when it is `other` with no real date. Otherwise, by `state` of `updateRows`: `beforePrevious` gives `That day is before my last count, <label of previous>. Choose that day or a later one.` on `day`. `afterEnd` gives `This day is after the plan ends, and extending to 21 days does not reach it. Start a new plan.` on `day`. `afterEndCanExtend` gives `This day is after the plan ends. Choose Yes to extend the plan to 21 days, or start a new plan.` on `extend`, and is placed at the `extend` step of this list.
2. `replace`. `asksReplace` and `draft.replace` is false: `Tick the box to replace my count from <label of previous>, or choose another day.`
3. `time`. The trimmed text is longer than 20: `Keep the time to 20 characters or fewer.`
4. `extend`. The message of step 1 when the state is `afterEndCanExtend`.
5. `cash`, then `card`. The amount fails `amountOfDraft`: the message of `parseMessage` for its error.
6. `w:<id>:reflected`, for each row of `sameDay`. No entry in `draft.sameDay`: `Say whether the balances already include this withdrawal.` An entry whose `reflected` is false while `cardUsable` is false: `A withdrawal needs a card. The card line says No card.` when `draft.card.choice` is `noCard`, and `A withdrawal needs a card that can be used. Card access is not marked Available.` otherwise.
7. `w:<id>:keep`, for each row of `future`. No entry: `Choose what to do with this withdrawal.`
8. For each row of `past` with an entry whose choice is `stillOwed` and `counts` is `otherDay`: `p:<key>:on` gets `Choose the day it counts.` when `on` is `none`, `Enter the date.` when it is `other` with no real date, and `That day is before the day of this count. Choose that day or a later one.` when its date is before `asOf`.

When `state` is not `inside`, steps 2 and 6 to 8 are skipped. Each label is `dayLabel(storedPlan, date)`.

*Commands, in this order, for a draft with no error.*

1. `{ type: 'extendPlan' }` when `workingSession(draft, session) !== session`.
2. `{ type: 'updateFromToday', asOf, snapshot, withdrawals, past }`. `snapshot` is `{ time: draft.time.trim() === '' ? null : draft.time, cash, card: { amount, access } }` with `cash` and `amount` from `amountOfDraft`, and `access` null when `draft.card.choice` is `noCard` and `draft.cardAccess` otherwise. `withdrawals` has one entry `{ id, reflected }` for each row of `sameDay`, in row order. `past` has one entry for each row of `past` that has an answer, in row order: `paid` gives `{ kind: 'paid' }`, `stillOwed` with `countDay` gives `{ kind: 'stillOwed', on: null }`, `stillOwed` with `otherDay` gives `{ kind: 'stillOwed', on: <the date> }`, and `drop` gives `{ kind: 'drop' }`. Each entry is `{ costId, date, answer }`.
3. For each row of `today`, in order: `{ type: 'markPaid', costId, on: asOf }` when its key is in `draft.paid` and the row's `paid` is false, and `{ type: 'unmarkPaid', costId, on: asOf }` when its key is not in `draft.paid` and the row's `paid` is true.
4. `{ type: 'removeWithdrawal', id }` for each row of `future` whose answer has `keep` false.

The commands are applied in order to a copy, starting from `session`. The first rejection ends the run with one error from `updateRejectionError`, and the stored session is not touched. When all are accepted the result is `{ ok: true, session, commands }`.

**`updateRejectionError`.** For the command `updateFromToday`: `asOfOutsidePlan` gives field `day` with the `afterEnd` message above. `asOfBeforePrevious` gives `day` with the `beforePrevious` message. `dateInvalid` with field `asOf` gives `day` with `Enter a real date.` `timeTooLong` gives `time` with the message above. `amountInvalid` with field `cash` or `card` gives that field with `MESSAGE_RANGE`. Every other kind gives `day` with `MESSAGE_GENERIC`. For `extendPlan` it is `extend`, for `markPaid` and `unmarkPaid` it is `paid`, and for `removeWithdrawal` it is `w:<id>:keep`, each with `MESSAGE_GENERIC`. No other command is sent. The kinds that no choice on the screen can produce (`unknownWithdrawal`, `reflectedFixedByDate`, `answerRepeated`, `notPastOccurrence`, `stillOwedBeforeCount`, `dropNotAllowed`, `reflectedNotAnswered`, `withdrawalNoCard`, `withdrawalCardNotUsable`) are covered by the checks above and fall to the generic message.

## Screen

The page heading and title are `Update from today`. The screen reads the clock once, with `todayLocal()`, when it mounts. It opens only when `toForecastInput(session)` is not null, so `session.plan` and `session.snapshot` are not null.

**The draft.** On mount: `const { session, dispatch } = useSession()`, `const update = useUpdateDraft()`, and `const [slot, setSlot] = useState(() => draftFor(update.read(), session, () => newUpdateDraft(session, todayLocal())))`. Each change calls `setSlot(next)` and `update.write(next)`, as `enter.tsx` does with its slot. A held draft is used only when its session is the same object as the current one, so a draft built before any accepted command is rebuilt.

**Order, top to bottom.**

1. The heading, `intro`, `replacesLine` and `lastCount(dayLabel(plan, previous))`.
2. Section `dayHeading`:
   - `DayPicker`, id `day`, label `dayLabel`, `plan` the stored plan, `from` the previous count's date, value `draft.day`, the other-date option `{ optionLabel: anotherDate, fieldLabel: anotherDateField }`. Changing it calls `setUpdateDay`. Its error is `errors.get('day')`.
   - When `storedState` is `afterEndCanExtend`: the line `canExtendNotice(<stored plan end label>)` and the text button `newPlan`. When it is `afterEnd`: the line `afterEndNotice(...)` and the same button. The button navigates to `clear`.
   - When `asksReplace`: `CheckList`, id `replace`, legend `replaceLegend`, one option `replaceOption(dayLabel(plan, previous))`, hint `replaceHint`, ticked by `draft.replace`, with the error of `replace`.
   - `TextField`, id `time`, label `timeLabel`, `maxLength` 20.
3. Section `planHeading`. With a stored plan of 14 days: the line `planLine14`, the line `addedDays`, a list (`ul`, class `dayList`) with one item for each day 15 to 21 written `dayLabel(plan21, date)`, where `plan21` is the stored start with 21 days, the line `extendEffect(<Day 21 label>)`, then `StatusChoice`, id `extend`, legend `extendLegend`, options `no` with `extendNo(<Day 14 label>)` and `yes` with `extendYes(<Day 21 label>)`, value `draft.extend ? 'yes' : 'no'`, so `No` is chosen at first. Changing it calls `setExtend`. With a stored plan of 21 days: the line `planLine21` only.
4. Section `moneyHeading`: `MoneyField` id `cash`, legend `cashLegend`, with `I don't know`. `MoneyField` id `card`, legend `cardLegend`, with `I don't know` and `No card`. `StatusChoice` id `cardAccess`, legend `accessLegend`, hint `accessHint`, options from `cardAccessWords` in the order available, unavailable, unknown, value `draft.cardAccess`, not rendered while the card choice is `noCard`. A change of the card box or of access calls `setCardLine`.
5. Section `withdrawalsHeading`, rendered only when `sameDay` or `future` is not empty. One `StatusChoice` for each `sameDay` row, id `w:<id>:reflected`, the row's legend, options `reflectedWords.yes` and `reflectedWords.no`. One `StatusChoice` for each `future` row, id `w:<id>:keep`, the row's legend, the row's hint, options `keep` with `futureKeep` and `remove` with `futureRemove`.
6. Section `pastHeading`, rendered only when `past` is not empty: `pastIntro`, then for each row a `StatusChoice`, id `p:<key>:answer`, the row's legend, options in this order `Paid`, `Still owed`, `Take it off my list` (only when `dropAllowed`) and `Not sure yet`, hint `pastLockedHint` when `dropAllowed` is false. `Not sure yet` is chosen when the draft has no entry. When the entry's choice is `stillOwed`: `StatusChoice` id `p:<key>:when`, legend `whenLegend(label)`, options `countDay` with `whenCountDay(dayLabel(plan, asOf))` and `whenOtherDay`, and when `counts` is `otherDay` a `DayPicker` id `p:<key>:on`, label `onDayLabel(label)`, `from` the chosen day, the other-date option `{ optionLabel: onAfterEnd, fieldLabel: onDateLabel(label) }`, with the error of `p:<key>:on`. Each row sits in a `div` with the class `answer`.
7. Section `todayHeading`, rendered only when `today` is not empty: `CheckList`, id `paid`, legend `paidLegend`, hint `paidHint(dayLabel(plan, asOf))`, one option for each row (value the row's key, label the row's label), ticked from `draft.paid`. A change calls `setPaidKeys`.
8. Section `payHeading`: `payStep`, then `payRecorded(describePay(income, plan))` when the session has expected pay and `payNone` when it has none.
9. A polite `output` with the summary, empty until a Review fails. The primary button `primary`. The plain buttons `changeCosts` (opens `enter`) and `back` (opens `picture`).

Sections 5 to 7 appear only when `state` is `inside`. Sections 2 to 4, 8 and 9 always show.

**Review.** Pressing `primary` calls `submitUpdate(draft, session)`.

- On failure: each message is passed to the control of its key, the summary shows `errorSummary(count)` from `entry-form.ts`, and focus moves to the first key in the list by id through `focusField` of ticket 17 (`src/ui/parts/focus-field.ts`, which `enter.tsx` also imports). The session is not touched and every typed value stays. An error clears when the value it names changes, as in `enter.tsx`.
- On success: the screen sends `commands` in order through `dispatch`. If any is rejected the summary reads `updateWords.saveFailed` Otherwise it calls `update.drop()` and `navigate('picture')`.

**Option values.** The values of the controls are fixed, so a test and the code agree. `extend` (`StatusChoice`): `no` and `yes`. `cardAccess`: `available`, `unavailable` and `unknown`, the keys of `cardAccessWords`. `replace` (`CheckList`): one option, value `replace`. `w:<id>:reflected`: `yes` and `no`, the keys of `reflectedWords`, chosen from `draft.sameDay`. `w:<id>:keep`: `keep` and `remove`, chosen from `draft.future`. `p:<key>:answer`: `paid`, `stillOwed`, `drop` and `notSure`, where `notSure` is chosen when the draft has no entry, and a change to `notSure` calls `setPastChoice(draft, key, 'notSure')`. `p:<key>:when`: `countDay` and `otherDay`. `paid` (`CheckList`): the row keys.

**Clearing errors.** An error is removed from the page when the value it names changes. A change to the day removes the errors of `day`, `replace`, `extend`, every key that starts `w:` and every key that starts `p:`, and `paid`. A change to `extend` removes `extend`, `day` and every key that starts `p:`. A change to `replace`, `time`, `cash` or `paid` removes that key. A change to `card` or to `cardAccess` removes `card`, `cardAccess` and every key that starts `w:`. A change to a `w:` answer removes that key. A change to a past answer removes the three keys `p:<key>:answer`, `p:<key>:when` and `p:<key>:on`, a change to `p:<key>:when` removes `p:<key>:when` and `p:<key>:on`, and a change to `p:<key>:on` removes that key. The summary is emptied when no error is left.

**Conventions.** Every error key has a control on the page in the state that can return it, with the message beside it. A choice group with an error is `role="radiogroup"` with `aria-invalid` and `aria-describedby`, which `StatusChoice` gives. An answer that depends on another field is cleared when either changes: `setUpdateDay`, `setExtend` and `setCardLine` do it. No control that holds focus unmounts when a person acts on it, so no focus move is needed. There are no collapsed rows. No field asks for a name, an account number or a case number, and every text and date input has autocomplete and spellcheck off, as the shared parts set them.

**Money picture and record screen.** `money.tsx` gets one plain button, `Update from today`, directly after `Print a blank week sheet`, with `className={`${controls.plain} screen-only`}` so that it is hidden in print and the picture keeps its 3 pages (row V21), which calls `navigate('update')`. Ticket 22's button `Record what happened` and any later button follow it, so the order is `My week sheet`, `Print a blank week sheet`, `Update from today`, then the buttons other tickets added, then `Change my money and costs` and `Back to start`. `record.tsx` gets the one-line change in Target files.

**Start.** The Start screen does not change and does not offer this screen.

## Seeds

Three seeds are added to `e2e/seeds.ts`, after ticket 27's last seed (`112.78`), in this order: the amount `352.64`, the amount `149.82` and the text `SEED-TIME-U9`. Each amount has five digits in cents (`35264` and `14982`), so a short build number cannot match it.

The seeded journey in `e2e/privacy-guard.spec.ts` gains one step, `update from today`, after the step that reviews the money picture and after ticket 17's step `open the request`, and before the step `open my week sheet`:

1. Press `Update from today` and expect the heading `Update from today` to have focus.
2. Tick the checkbox whose name starts `Replace my count from`. The journey runs on the device clock, the screen opens on today, and today is Day 1 of the seeded plan, so this count has the same day as the last one.
3. Fill the amount in the group `Cash` with `352.64`, the amount in the group `Money on my release card` with `149.82`, choose the radio `Available`, and fill `Time I counted it (optional)` with `SEED-TIME-U9`.
4. In each radio group of the section `Cash I took out of the card`, choose `Yes, already included`.
5. Tick every checkbox of the group `Which of today's costs are paid?` when the group is shown.
6. Press `Update my money picture` and expect the heading `Will my money last?` to have focus.

The guard's checks run after the step as they do after the others. Row G28 of the guard's own tests gains, after the lists already there, `['352.64', 'MzUyLjY0', '35264']`, `['149.82', 'MTQ5Ljgy', '14982']` and `['SEED-TIME-U9', 'U0VFRC1USU1FLVU5']`.

## Browser helpers

`e2e/support/update-dana.ts` exports:

- `openDana(page, day)`: sets the clock with `page.clock.setFixedTime(new Date('<day>T12:00:00'))`, opens `/`, presses `Try a fictional example` and `Load Dana's example`, and expects the heading `Will my money last?` to have focus.
- `agreeDana37(page)`: from the picture of the loaded Dana, calls ticket 17's helpers from `./typed-request.ts`: `openRequest(page, 'Family contribution')`, `typeSplit(page, { role: 'A family member', first: '23', laterDate: '2026-12-15' })` and `chooseAnswer(page, 'They agreed to what I asked')`, then presses `Save without printing` and `Back to my money picture`.
- `openUpdate(page, day)`: sets the clock to `<day>T12:00:00`, presses `Update from today` on the picture, and expects the heading `Update from today` to have focus.
- `count(page, count)`, with `count` of the type `{ cash: string; card: string | null; access: 'Available' | 'Not available' | "I don't know" | null }`: fills the amount in the group `Cash` with `count.cash` and, when `count.card` is not null, the amount in the group `Money on my release card` with it. A `card` of `null` ticks the checkbox `No card`. It chooses the radio named by `access` when `access` is not null. Groups are found by `getByRole('group', { name, exact: true })`.
- `pressUpdate(page)` (it returns when the picture is shown): presses `Update my money picture` and expects the heading `Will my money last?` to have focus.

## I/O and edge cases

Day N is 2026-12-N, so Day 7 is 2026-12-07 and Mon Dec 7. Amounts are written as dollars where a PRD figure is quoted. "Dana" is `danaExampleSession`: the $140 cash and $38 card count on Day 1, a 14 day plan from 2026-12-01, `c1` Food $6 a day, `c2` Bus $4 a day (both through plan end), `c3` Contact $15 once on Day 1, `c4` Family contribution $60 once on Day 5. "Dana agreed $37" is `danaAgreed37Session`, whose `c4` request is agreed in full with $23 on Day 5 and $37 on Day 15. Figures are end of day, combined, and short means below zero. The figures of ticket 26's rows E, P and W are reused as written there. Where this ticket adds a figure, the arithmetic is shown.

In the unit rows, a draft is written in short form: `day 7` means `{ kind: 'day', date: '2026-12-07' }`, and `cash 32` means `{ text: '32', choice: 'typed' }`. "Both Day 7 ticks" means `paid` is `['c1-2026-12-07', 'c2-2026-12-07']`. "c3 paid" means a `past` entry `{ key: 'c3-2026-12-01', choice: 'paid', counts: 'countDay', on: { kind: 'none' } }`, and "c4 paid" the same for `c4-2026-12-05`.

### Draft and rows (`update-form.test.ts`)

| Row | Input or state | Expected outcome |
|---|---|---|
| D1 | `openDay` for Dana with today `2026-12-07`, `2026-12-01`, `2026-11-30`, `2026-12-15` and `2026-02-30`. For `emptySession`. For `danaDay7EndSession` with `2026-12-06` and `2026-12-07` | `day 7`, `day 1`, then `{ kind: 'none' }` for the next three and for the empty session. `{ kind: 'none' }` for 2026-12-06 and `day 7` for 2026-12-07 |
| D2 | `newUpdateDraft(danaExampleSession, '2026-12-07')`. Then `newUpdateDraft(danaDay7EndSession, '2026-12-07')` | The first deep-equals `{ day: day 7, time: '', cash: blank, card: blank, cardAccess: null, replace: false, extend: false, sameDay: [], future: [], past: [], paid: [] }`. The second has the same cash, card and `cardAccess` null although the stored count holds $32, $38 and `available`, and `paid` is both Day 7 ticks |
| D3 | `updateRows` for Dana with `day 7` | `state` and `storedState` are `inside`, `asksReplace` false, `previous` 2026-12-01, `plan` `{ start: '2026-12-01', lengthDays: 14 }`. `past` is `[{ key: 'c3-2026-12-01', costId: 'c3', date: '2026-12-01', legend: 'Contact, $15, due Day 1, Tue Dec 1', dropAllowed: true }, { key: 'c4-2026-12-05', costId: 'c4', date: '2026-12-05', legend: 'Family contribution, $60, due Day 5, Sat Dec 5', dropAllowed: true }]`. `today` is `[{ key: 'c1-2026-12-07', costId: 'c1', date: '2026-12-07', label: 'Food, $6', paid: false }, { key: 'c2-2026-12-07', ..., label: 'Bus, $4', paid: false }]`. `sameDay` and `future` are `[]` |
| D4 | `updateRows` with `day 7` for Dana agreed $37, for `danaAsked37Session`, for `danaDay7EndSession`, and for Dana with a cost `Phone` of amount `unknown` once on 2026-12-03 added by `addCost`. Then `updateRows` with `day 10` for `reneeConfirmedSession` (ticket 18: the hardship request on `c2`) | Agreed: the `c4` row reads `Family contribution, $23, due Day 5, Sat Dec 5` with `dropAllowed` false, and the $37 on Day 15 is in no list. Asked: `Family contribution, $60, due Day 5, Sat Dec 5`, `dropAllowed` false. Day 7 end: `past` is `[]`, `today` rows have `paid` true, `asksReplace` true. Phone: a `past` row `Phone, amount not known, due Day 3, Thu Dec 3` with `dropAllowed` true. Renee confirmed: `past` holds a row for `c2` dated 2026-12-09 whose legend is `Credit card minimum, $40, due Day 9, Wed Dec 9` and whose `dropAllowed` is false, because a cost with a hardship request cannot be taken off the list (the stored $40 is shown, not the confirmed $15) |
| D5 | Dana with the day typed as other: `2026-11-30`, `2026-12-15`, `2026-12-22`; then `2026-12-15` with `extend` true; then `2026-12-22` with `extend` true; then `2026-12-09` | `state` `beforePrevious` with all four lists empty. `afterEndCanExtend` for `storedState` and `state`, lists empty. `afterEnd` for both. With `extend` true and 2026-12-15: `plan.lengthDays` 21, `storedState` `afterEndCanExtend`, `state` `inside`, `past` rows `c3` and `c4`, and `today` `[Food, $6; Bus, $4]`. With `extend` true and 2026-12-22: `state` `afterEnd`. The typed 2026-12-09 is `inside` with the lists of a `day 9` draft (`today` dated Day 9) |
| D6 | A draft with `replace` true, `sameDay` and `future` answered, `past` `[c3 paid, c4 stillOwed otherDay on day 10]` and both Day 7 ticks. `setUpdateDay` to `day 8` | `replace` false, `sameDay` and `future` `[]`. `past` keeps both entries, the `c4` entry now has `on` `{ kind: 'none' }` and keeps `counts` `otherDay`. `paid` is `[]`. With the day set to a typed 2026-11-30 instead: `past` is `[]` |
| D7 | The D6 draft with the day Day 7 and `setExtend` true on Dana. Then `setExtend` false | `extend` true. `replace`, `sameDay`, `future`, `past` and `paid` are unchanged, because Day 7 gives the same rows with 21 days. Then false: unchanged again |
| D8 | `cardUsable` for: `{ card: noCard, access available }`, `{ typed, null }`, `{ typed, unknown }`, `{ typed, unavailable }`, `{ typed, available }`, `{ unknown choice, available }`. Then `setCardLine` on a draft with `future` answered, with the access moved from `unavailable` to `available`, and back | false, false, false, false, true, true. After the move to `available` `future` is `[]`. A change of the card text alone while unusable keeps `future` |
| D9 | `setPastChoice` of `c4-2026-12-05` to `stillOwed`, then `setPastWhen` to `otherDay`, `setPastOn` to day 10, then `setPastChoice` to `paid`, then `notSure`. Each setter on a key with no entry | The first gives `{ key, choice: 'stillOwed', counts: 'countDay', on: none }`. Then `counts` `otherDay`, `on` none. Then `on` day 10. `paid` resets `counts` to `countDay` and `on` to none. `notSure` removes the entry. Setting `counts` or `on` with no entry leaves the draft equal |
| R1 | `updateRows` for `danaPreWithdrawalSession` with `day 1` | `asksReplace` true. `sameDay` is `[{ id: 'w5', legend: 'Do the balances above already include the withdrawal of $100 on Day 1, Tue Dec 1?' }]`. `future` is `[]` even with `card` No card, because the withdrawal is dated the count day |
| R2 | `danaPreWithdrawalSession` plus `addWithdrawal` of $100 with a $2 fee on 2026-12-03 (`w6`, `reflected: null`). `updateRows` with `day 2` and the card box `noCard`. Then with access `available` and a typed card. Then `unavailable`, then `unknown`, then `null` | With No card: `future` is `[{ id: 'w6', legend: 'What should I do with the withdrawal of $100 on Day 3, Thu Dec 3?', hint: 'Withdrawal on Day 3, Thu Dec 3 not counted: there is no card that can be used' }]` and `sameDay` is `[]`. With `available`: `future` is `[]`. With `unavailable`, `unknown` and `null` the same row appears. `w5`, dated Day 1, has no row |
| R3 | For each of the five card lines of R2, the ids of `future` against `forecast(toForecastInput(s)).withdrawalsNotApplied`, where `s` is the session after the commands of `submitUpdate` for that draft with `keep` true | The two lists are equal for every card line, so the screen asks about exactly the withdrawals the forecast would not count |

### Submit (`update-form.test.ts`)

| Row | Input or state | Expected outcome |
|---|---|---|
| S1 | Dana agreed $37. Draft `day 7`, cash `32`, card `38`, access `available`, c3 paid, c4 paid, both Day 7 ticks | `ok`. `commands` is `[updateFromToday { asOf: '2026-12-07', snapshot: { time: null, cash: known 3200, card: { amount: known 3800, access: 'available' } }, withdrawals: [], past: [c3 paid, c4 paid] }, markPaid c1 on 2026-12-07, markPaid c2 on 2026-12-07]`. The session deep-equals `danaDay7EndSession`. `usableTotal` is complete $70, `asOfDay` 7, `days` has 8 entries, $70, $60, $50, $40, $30, $20, $10, $0, all complete. The plan is `{ start: '2026-12-01', lengthDays: 14 }`. `owedLater` is `[{ costId: 'c4', on: '2026-12-15', amount: known 3700 }]` |
| S2 | The same with cash `36` and only the Food tick | `ok`. The session deep-equals `danaDay7MidSession`. `usableTotal` is complete $74. Day 7 end is $70 (7,400 − 400 for the Bus alone), Days 8 to 14 are $60 down to $0 |
| S3 | S1 with `extend` true | `commands[0]` is `{ type: 'extendPlan' }`. The plan is `{ start: '2026-12-01', lengthDays: 21 }`. `days` has 15 entries. Day 14 end $0, Day 15 −$47 (0 − 1,000 − 3,700), Day 21 −$107 (−10,700), first short day Day 15. `owedLater` is `[]` |
| S4 | S1 with `extend` false. Then S3's session as the stored session, with `day 7`, the same numbers, `replace` true and `extend` false | No `extendPlan` command in either. The first keeps the plan at 14 days. The second keeps 21 |
| S5 | Dana. Draft `day 7`, cash `32`, card `38`, access null, c3 paid, c4 paid, both Day 7 ticks | `ok`. The stored access is `unknown`. `usableTotal` is partial $32 with `missing` `[cardAccessUnconfirmed]`. Day 7 end is $32, then $22, $12, $2, −$8, −$18, −$28, −$38. First short day Day 11 at −$8. Every day carries `does not include: card money, access not confirmed`. With access `unavailable` instead: the stored access is `unavailable`, the figures are the same eight, the combined figures are complete with no line, and the card's own figure carries `does not include: card money, card not available` (the owner chose on 2026-12-04: the note goes on the card line only, as the PRD excludes unavailable card money and only unknown access makes a result partial) |
| S6 | Dana with cash blank (`{ text: '', choice: 'typed' }`), card `38`, `available`, c3 and c4 paid, both ticks. Then cash `32` with card `{ text: '', choice: 'unknown' }`, `available`. Then card `noCard` with cash `32` | `ok` each time. First: `usableTotal` is `unavailable` with `[cashAmountMissing]` and every day is `unavailable`. Second: `usableTotal` is `unavailable` with `[cardAmountMissing]`. Third: the stored card is `{ amount: notApplicable, access: 'unknown' }` whatever the access answer was, `usableTotal` complete $32, every `card` ledger is `none` |
| S7 | Dana with cash `-1`, then `1.234`, then `abc`, then `1000000` | One error each on `cash`, with the messages of `parseMessage` for `negative`, `tooManyDecimals`, `notANumber` and `tooLarge`. `errors` has one entry and the session is untouched |
| S8 | `danaDay7EndSession`. `day` typed other `2026-12-06`. Then `day` `{ kind: 'none' }`. Then `day` typed other with no date. Then `day 7` with `replace` false | One error each, on `day` for the first three: `That day is before my last count, Day 7, Mon Dec 7. Choose that day or a later one.`, then `Choose the day I counted this money.`, then `Enter the date.` The fourth is one error on `replace`: `Tick the box to replace my count from Day 7, Mon Dec 7, or choose another day.` |
| S9 | Dana with the day typed `2026-12-15` and `extend` false. Then `2026-12-22` with `extend` true. Then `2026-12-22` with `extend` false | The first: one error on `extend`, `This day is after the plan ends. Choose Yes to extend the plan to 21 days, or start a new plan.` The other two: one error on `day`, `This day is after the plan ends, and extending to 21 days does not reach it. Start a new plan.` With `extend` true and `2026-12-15` there is no error on `day` or `extend` |
| S10 | `danaDay7EndSession` with `day 7`, cash `32`, card `38`, `available`, both Day 7 ticks, `replace` true. Then with `replace` false | `ok` with `commands` `[updateFromToday { ..., past: [] }]` and no mark command, and the session deep-equals `danaDay7EndSession`: a second count on the same day gives the same state. With `replace` false: one error on `replace` |
| S11 | The S10 draft with `paid` `[]` | `commands` is `[updateFromToday, unmarkPaid c1 on 2026-12-07, unmarkPaid c2 on 2026-12-07]`. Day 7 end is then $60 ($70 less the $10 that is no longer paid) and Day 14 end is −$10 |
| S12 | `danaPreWithdrawalSession`, `day 1`, `replace` true, cash `140`, card `38`, `available`. With no `sameDay` answer. Then answered `reflected` true. Then answered false with cash `40`, card `140` | First: one error, field `w:w5:reflected`, `Say whether the balances already include this withdrawal.` Second: `ok`, `w5.reflected` true, `usableTotal` complete $178, Day 1 end $153 (17,800 − 1,000 − 1,500). Third: `ok`, `w5.reflected` false, `usableTotal` complete $180, Day 1 end $153 (18,000 − 200 − 1,000 − 1,500) |
| S13 | The same with the answer false and card `noCard`. Then with access `unavailable`. Then with access null | Field `w:w5:reflected` each time: `A withdrawal needs a card. The card line says No card.` for the first, and `A withdrawal needs a card that can be used. Card access is not marked Available.` for the other two. Nothing is stored |
| S14 | R2's session, `day 2`, cash `30`, card `noCard`. No `future` answer. Then `keep` true. Then `keep` false. Then the card `20` with access `unavailable` and `keep` false | First: one error, field `w:w6:keep`, `Choose what to do with this withdrawal.` Second: `ok`, `w6` is still stored, `forecast(...).withdrawalsNotApplied` is `['w6']`, `usableTotal` complete $30. Third: `ok`, `commands` ends with `removeWithdrawal w6`, and `w6` is gone. Fourth: the same as the third, and `usableTotal` is complete $30 (the unavailable card is left out) |
| S15 | Dana, `day 7`, cash `32`, card `38`, `available`, both ticks. Case a: c3 paid, c4 absent. Case b: c3 paid, c4 stillOwed with `countDay`. Case c: c4 stillOwed with `otherDay` on day 10. Case d: c4 stillOwed with `otherDay` on a typed `2026-12-20`. Case e: c4 drop. Case f: c3 drop, c4 paid | Case a (ticket 26 row P1 for c3 paid only): `past` of the command holds one entry. Days 7 to 14 are $70 to $0, each partial with `[pastCostUnanswered c4]`. Case b (P3): `past` has `{ costId: 'c4', date: '2026-12-05', answer: { kind: 'stillOwed', on: null } }`, Days 7 to 14 are $10, $0, −$10, −$20, −$30, −$40, −$50, −$60, first short day Day 9 at −$10, all complete. Case c (P4): `on` is `'2026-12-10'`, Days 7 to 14 are $70, $60, $50, −$20, −$30, −$40, −$50, −$60, first short day Day 10. Case d (P5): `on` is `'2026-12-20'`, Days 7 to 14 are $70 to $0, `owedLater` is `[{ c4, 2026-12-20, known 6000 }]`. Case e (P6): `costs` hold `c1`, `c2` and `c3`, `nextId` is 5, Days 7 to 14 $70 to $0. Case f: `c3` is gone and `c4.paid` is `['2026-12-05']` |
| S16 | Dana, `day 7`, c4 stillOwed with `otherDay` and `on` none. Then `on` typed other with no date. Then `on` typed `2026-12-06`. Then `on` day 7 | Field `p:c4-2026-12-05:on`: `Choose the day it counts.`, then `Enter the date.`, then `That day is before the day of this count. Choose that day or a later one.`. The last is `ok` and the answer is `{ kind: 'stillOwed', on: '2026-12-07' }` |
| S17 | `danaDay7EndSession`, `day 7`, `replace` true, cash `32`, card `38`, `available`, both ticks. The time `  09:30  `, then a time of exactly 20 characters, then `   ` (spaces only), then a time of 21 characters | The first: `ok`, the command's `time` is the text as typed and the stored time is `09:30`. The second: `ok` and the stored time is those 20 characters. The third: `ok` and the command's `time` is null. The fourth: one error on `time`, `Keep the time to 20 characters or fewer.` |

### Messages and words (`update-form.test.ts`)

| Row | Input or state | Expected outcome |
|---|---|---|
| M1 | A draft on Dana with the day `none` and a time of 21 characters. Then a draft on `danaDay7EndSession` with `day 7`, `replace` false, a time of 21 characters, cash `abc` and card `-1` | The first returns two errors, `day` then `time`. The second returns four, in this order: `replace`, `time`, `cash`, `card`. Each list is in page order and nothing is stored |
| M2 | `updateRejectionError` for each of: `asOfOutsidePlan`, `asOfBeforePrevious`, `dateInvalid` field `asOf`, `timeTooLong`, `amountInvalid` field `cash`, `amountInvalid` field `card`, `reflectedNotAnswered`, with the command `updateFromToday`; `planAlreadyLong` with `extendPlan`; `notAnOccurrence` with `markPaid`; `unknownWithdrawal` with `removeWithdrawal` for `w6` | Fields and messages: `day` with the `afterEnd` message, `day` with the `beforePrevious` message for the stored count, `day` with `Enter a real date.`, `time` with `Keep the time to 20 characters or fewer.`, `cash` and `card` with `Enter an amount from $0 to $999,999.99.`, `day` with `This could not be saved. Check this part and try again.`, `extend` with that same generic message, `paid` with it, and `w:w6:keep` with it. No message holds a typed value |
| M3 | The summary for 1 and for 3 errors | `1 thing to fix. Nothing was saved yet.` and `3 things to fix. Nothing was saved yet.` |
| G1 | Every string of `updateWords` (a function with sample arguments `Day 7, Mon Dec 7`, `$60` and `Family contribution`), every message of `update-form.ts`, and `findBannedPhrases`, imported in the test from `../../../packages/content/banned-phrases.ts` | No string matches. No string holds the words `safe`, `covered`, `savings` or `forgiven`, and none tells the person to pay or acknowledge a debt |

### Slot and registry (`update-slot.test.ts`, `memory.test.ts`, `resolve-entry.test.ts`)

| Row | Input or state | Expected outcome |
|---|---|---|
| L1 | `createUpdateHolder()`: read, write a slot, read, drop, read | `null`, then the slot object, then `null` |
| L2 | `draftFor(null, session, build)`; with a slot built from `session`; with a slot built from another session object that is deep-equal | A new slot `{ draft: build(), session }` and `build` called once. The held slot, with `build` not called. A new slot, because the sessions are not the same object |
| L3 | `holds()` of a new holder, after `write`, and after `drop` | false, true, false |
| L4 | In `memory.test.ts` (row DW6): `dropWork` of the holders of ticket 17 with the update holder written as well. Then `leaveHandlers` given the function that calls `dropWork`: `leave()`, and `show({ persisted: true })`. Then `clearWork` with a dispatch that accepts, and with one that rejects | After `dropWork`, `update.read()` is `null` and the other holders are empty too. `leave()` and a persisted `show` leave it `null` and dispatch `clear`. After the accepted `clear` it is `null`. After a rejection it still holds its slot |
| L5 | In `update-slot.test.ts`: `holdsWork(emptySession, null, holder.holds())` with the holder new, after `write`, and after `drop` | false, true, false: an update draft makes the Clear screen offer to clear |
| L6 | `screens.update.canShow` for `emptySession`, for `{ ...emptySession, plan: { start: '2026-12-01', lengthDays: 14 } }`, for `danaExampleSession`, and for `reneeExampleSession` | false, false, true, true. `Object.keys(screens).toSorted()` holds `update` between `start` and `week-sheet` |

### Browser rows (`update-from-today.spec.ts`)

All rows run at 360 by 740 under the privacy guard and the accessibility fixture, with `window.print` stubbed where a sheet is printed. The clock is set by the helpers. "The picture" is the screen `Will my money last?`. Figures are read from its rows: `Money left at the end of Day 14, Mon Dec 14`, `First short day: ...`, `Usable total` and the table `Day by day`.

| Row | Input or state | Expected outcome |
|---|---|---|
| V0 | Start with nothing entered. Load Dana and open the picture. Open Renee's picture. Type balances on the entry screen and Review | Start shows no `Update from today`. Each picture, the typed one included, shows the plain button `Update from today`, directly after `Print a blank week sheet`. Pressing it opens the screen with the heading focused and the title `Update from today - <name>`. `a11y.check('update/fictional')` passes on Dana. The Back button in the browser returns to the picture |
| V1 | `openDana(page, '2026-12-01')`, `agreeDana37`, then `openUpdate(page, '2026-12-07')`. Dana agreed $37, Day 7 end. The day box reads `Day 7, Mon Dec 7` and the cash and card boxes are blank. Fill `Cash` with `32`, `Money on my release card` with `38`, choose `Available`. The group `Contact, $15, due Day 1, Tue Dec 1`: `Paid`. The group `Family contribution, $23, due Day 5, Sat Dec 5`: `Paid`, and the group has no `Take it off my list`. In `Which of today's costs are paid?` tick `Food, $6` and `Bus, $4`. `No, keep my plan ending Day 14, Mon Dec 14` stays chosen. `a11y.check('update/filled')`. Press `Update my money picture`. Then press `Update from today` again | The picture reads `Counted on Day 7, Mon Dec 7`, `Usable total` `$70`, the plan line `Plan: Day 1, Tue Dec 1 to Day 14, Mon Dec 14.`, `Money left at the end of Day 14, Mon Dec 14` `$0`, `No short day in this plan for the costs listed.`, and `Family contribution: $37 on Tue Dec 15, 2026. Owed later, and not in the end figure.` The table has 8 rows, Day 7 to Day 14, reading `$70`, `$60`, `$50`, `$40`, `$30`, `$20`, `$10`, `$0`. Ticket 17's line `timingRequestWords.zeroInEffect` (the end of the plan leaves $0) shows, and there is no `Fictional example` note. The second visit opens with no card access chosen, blank cash and card, the day `Day 7, Mon Dec 7`, `Food, $6` and `Bus, $4` ticked, and the box `Replace my count from Day 7, Mon Dec 7 with these numbers` unticked |
| V2 | The same, with cash `36`, and only `Food, $6` ticked | `Usable total` `$74`. The row `Day 7, Mon Dec 7` reads `$70` (7,400 less the $4 bus). The table has 8 rows, `$70`, `$60`, `$50`, `$40`, `$30`, `$20`, `$10`, `$0`. `Money left at the end of Day 14, Mon Dec 14` reads `$0` |
| V3 | V1 with `Yes, extend my plan to Day 21, Mon Dec 21` chosen before pressing Update. The list above the choice holds the seven days `Day 15, Tue Dec 15` to `Day 21, Mon Dec 21` | The plan line reads `Plan: Day 1, Tue Dec 1 to Day 21, Mon Dec 21.` `Money left at the end of Day 21, Mon Dec 21` reads `−$107 short`. `First short day: Day 15, Tue Dec 15` reads `−$47 short`. The table has 15 rows, Day 7 to Day 21, with Day 14 at `$0`. The section `Owed later` is not shown. The seven added days were on the page before the choice in reading order |
| V4 | V1, pressing `No, keep my plan ending Day 14, Mon Dec 14` explicitly | The plan line reads `... to Day 14, Mon Dec 14.` The end figure `$0`. The $37 is listed under `Owed later` on `Tue Dec 15, 2026`. The table has 8 rows. The plan end date was never changed |
| V5 | Clock 2026-12-01. Start, `Work on my money`, cash `0`, card `50`, `Not available`, Review. Press `Update from today`. Press `Update my money picture` with nothing typed. Then tick the box, fill `Cash` `50`, `Money on my release card` `0`, choose `Available`, and Update | After the first Review the picture shows `Usable total` `$0`. On the update screen the day reads `Day 1, Tue Dec 1` and the box `Replace my count from Day 1, Tue Dec 1 with these numbers` shows. The empty press gives `1 thing to fix. Nothing was saved yet.` with the message `Tick the box to replace my count from Day 1, Tue Dec 1, or choose another day.` beside the box and focus on it. `a11y.check('update/error')` passes. After the update `Usable total` is `$50` with no `does not include` line, and `Money left at the end of Day 14, Mon Dec 14` reads `$50`: the $50 is counted once, not twice. The sections for past costs and today's costs never showed, because no cost is listed |
| V6 | Dana loaded, clock 2026-12-07. Update: cash `32`, card `38`, no card access chosen, Contact `Paid`, Family contribution `Paid`, both costs ticked | `Usable total` `$32` with the line `does not include: card money, access not confirmed`. The row `Day 7, Mon Dec 7` reads `$32`. `Money left at the end of Day 14, Mon Dec 14` reads `−$38 short` with the same line. `First short day: Day 11, Fri Dec 11` reads `−$8 short`. The picture's `Card access:` line reads `Card access: I don't know`. `a11y.check('update/partial')` passes on the screen before Update, with the access group unanswered |
| V7 | Dana loaded, clock 2026-12-07. Update: cash `32`, card `38`, `Available`, both past groups left at `Not sure yet`, both costs ticked | The groups `Contact, $15, due Day 1, Tue Dec 1` and `Family contribution, $60, due Day 5, Sat Dec 5` open with `Not sure yet` chosen. `Usable total` is `$70`. `Money left at the end of Day 14, Mon Dec 14` reads `$0` with the one line `does not include: Contact, due before the count, not marked paid or still owed; Family contribution, due before the count, not marked paid or still owed`. The section `Costs listed` still lists `Contact` and `Family contribution`: nothing was dropped |
| V8 | V7 with Contact `Paid` and Family contribution `Still owed`, and `On the day of this count, Day 7, Mon Dec 7` left chosen | The row `Day 7, Mon Dec 7` reads `$10`, then `$0` for Day 8, `−$10 short` for Day 9, and `−$60 short` for Day 14. `First short day: Day 9, Wed Dec 9` reads `−$10 short`. No partial line |
| V9 | V8 with `On another day` chosen and `Day 10, Thu Dec 10` picked in `Day it counts for Family contribution` | The table reads `$70`, `$60`, `$50`, `−$20 short`, `−$30 short`, `−$40 short`, `−$50 short`, `−$60 short`. `First short day: Day 10, Thu Dec 10` reads `−$20 short` |
| V10 | V8 with `On another day` and `A day after the plan ends`, then `2026-12-20` in `Date it counts for Family contribution` | The table reads `$70` down to `$0`. `Family contribution: $60 on Sun Dec 20, 2026. Owed later, and not in the end figure.` shows under `Owed later` |
| V11 | Dana loaded, clock 2026-12-07. In Contact's group the options are `Paid`, `Still owed`, `Take it off my list`, `Not sure yet`. Fill cash `32`, card `38`, choose `Available`, tick `Food, $6` and `Bus, $4`, choose `Take it off my list` for Contact and `Paid` for Family contribution, and update. Then, in a second test, `openDana`, `agreeDana37`, and `openUpdate` on 2026-12-07 | First: `Costs listed` no longer holds `Contact`, and `Money left at the end of Day 14, Mon Dec 14` reads `$0`. Second: before anything is chosen the group `Family contribution, $23, due Day 5, Sat Dec 5` has `Paid`, `Still owed` and `Not sure yet` only, and shows the line `This payment is part of a request, so it cannot be taken off my list.` |
| V12 | Clock 2026-12-01. Enter cash `40`, card `140`, `Available`, a withdrawal on `Day 1, Tue Dec 1` of cash received `100` and fee `2`, `No, not yet`. Review. Update from today: tick the box, cash `140`, card `38`, `Available`. Press Update with no answer to `Do the balances above already include the withdrawal of $100 on Day 1, Tue Dec 1?`. Then choose `No, not yet` and Update. Then open Update again, tick the box, same numbers, choose `Yes, already included`, and Update | After the first Review the picture shows `Usable total` `$180` and `Money left at the end of Day 14, Mon Dec 14` `$178`. The empty press gives `1 thing to fix. Nothing was saved yet.` with `Say whether the balances already include this withdrawal.` beside the group and focus on it. After `No, not yet`: `Usable total` `$178` and the end figure `$176` (178 + 100 − 102). After the second update, which asks again although it was answered before: `Usable total` `$178` and the end figure `$178`: no further $102 is taken off |
| V13 | Clock 2026-12-01. Enter cash `40`, card `140`, `Available`, a withdrawal on `Day 3, Thu Dec 3` of cash `100`, fee `2`, Review (usable `$180`, end `$178`). Clock 2026-12-02, Update from today: cash `30`, `No card`. The group `What should I do with the withdrawal of $100 on Day 3, Thu Dec 3?` shows with the hint `Withdrawal on Day 3, Thu Dec 3 not counted: there is no card that can be used`. Press Update with it unanswered. Then choose `Keep it listed, not counted` and Update. In a second test the same set-up, with cash `30`, card `20` and `Not available`, and the answer `Take it off my list` | The empty press gives `1 thing to fix. Nothing was saved yet.` with `Choose what to do with this withdrawal.` beside the group, focus on it, and `a11y.check('update/error')`. After `Keep`: `Usable total` `$30`, the end figure `$30`, and the picture's section `Money counted` holds the line `Withdrawal on Day 3, Thu Dec 3 not counted: there is no card that can be used`. In the second test the group also shows with `Not available`, and after `Take it off my list` the picture has no such line and `Usable total` is `$30`. Choosing `Available` on the update screen removes the group, and choosing `No card` again shows it with nothing chosen |
| V14 | Dana loaded, clock 2026-12-07. Update: choose `Another date`, fill `Date I counted this money` with `2026-11-30`, press Update. Then fill `2026-12-16`. Press Update with `No, keep my plan ending Day 14, Mon Dec 14` chosen. Choose `Yes, extend my plan to Day 21, Mon Dec 21`, fill cash `50`, card `0`, `Available`, both past groups `Paid`, tick both costs, Update. Then `Update from today` again, choose `Another date`, fill `2026-12-25`, press Update, and press `Start a new plan` | The first: `1 thing to fix. Nothing was saved yet.`, the message `That day is before my last count, Day 1, Tue Dec 1. Choose that day or a later one.` beside the day field, focus on it, and no part of the typed date in the message. `2026-12-16`: the line `This day is after my plan ends on Day 14, Mon Dec 14. I can extend the plan to 21 days below, or start a new plan.` and the button `Start a new plan` show. With `No`: the message `This day is after the plan ends. Choose Yes to extend the plan to 21 days, or start a new plan.` beside the group `Extend my plan to 21 days?` with focus on it. With `Yes`: the past and today groups show (Contact, Family contribution, `Food, $6`, `Bus, $4`) and the update is accepted: the plan line reads `Plan: Day 1, Tue Dec 1 to Day 21, Mon Dec 21.`, `Counted on Day 16, Wed Dec 16`, the table has 6 rows `$50`, `$40`, `$30`, `$20`, `$10`, `$0`, and the end figure `$0`. With `2026-12-25` the line `This day is after my plan ends on Day 21, Mon Dec 21, and 21 days would not reach it. I can start a new plan.` shows instead and Update gives `This day is after the plan ends, and extending to 21 days does not reach it. Start a new plan.` beside the day field. `Start a new plan` opens `Clear my work` and nothing is cleared until `Clear my work now` is pressed. `a11y.check('update/error')` passes |
| V15 | Dana loaded, then Renee loaded, each opening the update screen | Dana: `Before my pay arrives`, the line `A next step: ask my employer how I will be paid and the first day I can use the money. Expected pay is not counted until it is in a balance I type here.` and `Expected pay, not counted: Day: Tue Dec 15, 2026; Amount: I don't know; Usable day: I don't know; Method: I don't know; Confirmed: No`. Renee: the same first line and `No expected pay is recorded.` Neither pay changes any figure |
| V16 | Dana loaded, clock 2026-12-07. Walk Tab through the whole screen, using Alt+Tab in WebKit and reading each stop's label from `labels[0]` for an input or a select | The stops, each with a visible focus ring, are exactly: `Day I counted this money`, `Time I counted it (optional)`, `No, keep my plan ending Day 14, Mon Dec 14`, `Amount in dollars`, `I don't know`, `Amount in dollars`, `I don't know`, `No card`, `Available`, `Not sure yet`, `Not sure yet`, `Food, $6`, `Bus, $4`, `Update my money picture`, `Change my costs`, `Back to my money picture`, `Clear my work`, `Blank sheet to print`, `About and limits`. The last three are the footer's stops in the order `frame.tsx` lists them at the time of the build, so a footer stop that a later ticket adds appears in that place and nothing else in the list changes. Pressing Enter on `Update my money picture` opens the picture, where `Usable total` reads `no figure yet`, because nothing was typed |
| V17 | Dana loaded, clock 2026-12-07. Update: fill `Cash` `32`, choose Contact `Paid`. Press the browser Back, then Forward. Then choose Family contribution `Paid`, fill card `38`, choose `Available`, tick `Food, $6` and `Bus, $4`, press `Update my money picture`, and press `Update from today` again | After Back and Forward the cash box reads `32` and Contact's `Paid` is chosen: unreviewed typing survives. After the update the new visit opens blank: cash empty, no access chosen |
| V18 | Renee loaded, clock 2026-12-09. Update: cash `20`, tick `No card`, tick `Essentials, $10` and `Credit card minimum, $40`, Update | The access group is not shown once `No card` is ticked. The picture reads `Counted on Day 9, Wed Dec 9`, `Usable total` `$20`, the table `$20`, `$10`, `$0`, `−$10 short`, `−$20 short`, `−$30 short` for Day 9 to Day 14, and `First short day: Day 12, Sat Dec 12` `−$10 short`. These are the PRD's Renee figures for Day 9 end $20, Day 13 −$20 and Day 14 −$30 |
| V19 | Dana loaded, clock 2026-12-07. Update as V1 without a request (both past groups `Paid`, both costs ticked), open My week sheet and Preview and print, and write the PDF in Chromium. Then Dana agreed $37 updated as V1, My week sheet with the default boxes and `Requests and their terms` ticked (its starting choice) and no other box, Preview and print, PDF | The first sheet has at most 4 pages. The second has at most 5. Each shows `Counted on` as Day 7, Mon Dec 7 and a day-by-day table of 8 rows. If a count passes its cap the ticket stops and asks the owner, and no text is cut. The PDFs are written to `artifacts/update-from-today/v19-no-request.pdf` and `v19-agreed.pdf`. The guide boxes, the application summary and the action summaries stay unticked, and no cap is asserted for them. Changed 2026-12-04 by the owner ("Accept 5 and 6 for now"): the built sheet measured 5 pages without a request and 6 with one, so the caps are 5 and 6. Shortening the sheet is on the owner's later list |
| V20 | Dana agreed $37 loaded (`openDana`, `agreeDana37`), clock 2026-12-07, at 360 by 740. `openUpdate`. Read `document.documentElement.scrollWidth` and `clientWidth`. Then choose `Yes, extend my plan to Day 21, Mon Dec 21`, then `Still owed` and `On another day` for Family contribution, and read both again | In each state `scrollWidth` is at most `clientWidth`: no sideways scrolling. `a11y.check('update/filled')` passes in the last state, and its 44 by 44 pixel check covers every control, the radios and checkboxes of the past groups included |
| V21 | Dana loaded with `openDana(page, '2026-12-01')`, on the picture. Emulate print media with `page.emulateMedia({ media: 'print' })` and read the computed `display` of the button `Update from today`. Write the picture's PDF with `page.pdf({ format: 'Letter', preferCSSPageSize: true })` | The button is not displayed in print media. The PDF has at most 3 pages, the same as before this ticket. It is written to `artifacts/update-from-today/v21-picture.pdf`. The test ends with `a11y.notApplicable` (a print measure, no new screen state). If the count passes 3, the ticket stops and asks the owner, and no text is cut |

Browser rows that edit another ticket's suite (`e2e/record-what-happened.spec.ts`):

- Row K4 of `record-what-happened`: ticket 22 writes the row so that the button `Confirm card access again`, which sits under the list on the Record what happened screen, is pressed there, and the press ends on Enter money and costs. This ticket changes only where the press ends: it opens `Update from today`. The step "set cash `50`, card `0`, access `Available`, and Review" becomes: tick `Replace my count from Day 1, Tue Dec 1 with these numbers`, fill cash `50` and card `0`, choose `Available`, press `Update my money picture`. The expected figures are unchanged: `Usable total` `$50`, no `does not include` line, and the record still listed.
- Row K11: ticket 22 writes it with the press ending on Enter money and costs. This ticket changes only where it ends: with a card record saved and a plan and a count in the session, `Confirm card access again` opens `Update from today` with its heading focused, and the record is still held. With a record saved and no count, the same button opens `Enter money and costs`.

### Checks

| Row | Input or state | Expected outcome |
|---|---|---|
| X1 | The suites `enter-balances`, `enter-costs`, `week-sheet`, `fictional-example`, `start`, `leave-rules`, `clear-work`, `money-picture` and `entry-form`, and the seeded journey apart from its new step | Pass with no edit to any expected value. The only edited expectations are the registry list in `resolve-entry.test.ts`, row G28, and rows K4 and K11 of `record-what-happened` |
| X2 | `vp run check` | Passes, including lint and the static bans. No added file reads a clock apart from `todayLocal()`, storage, the address or the console. No property name is built from a string |
| X3 | `git diff --name-only` for the ticket | Lists only the files under Target files, none under `src/packages/`, `scripts/` or `public/` |
| X4 | The rows that the privacy guard and the accessibility fixture cover | Every `test` in `update-from-today` ends with an `a11y.check` or `a11y.notApplicable`, and the guard reports no problem after any step. The labels used are `update/fictional`, `update/filled`, `update/partial`, `update/error` |

## Not in this ticket

- No domain rule. Every rule is ticket 26's, and this ticket does not edit `src/packages/`.
- No cost, request or withdrawal is edited here. `Change my costs` opens the entry screen for that.
- Continue my work from paper is ticket 27. A rebuilt session opens this screen like any other.
- No sheet changes. The sheet picks up the new count and the still-owed words through ticket 26.
- No way to extend the plan without a new count. A person who wants only the extension presses `Update from today` and counts again on the same day.

## Readings

The spec, the PRD, `DESIGN.md` and the owner's decisions do not settle these. The ticket is built on the default.

| Reading | Default taken |
|---|---|
| Whether the Dec 7 shrink merges this screen with ticket 27's | It does not. This ticket is built as its own screen, with its own id `update`. If the owner applies the shrink before this ticket is claimed, the owner re-issues tickets 27 and 28 together |
| Blocked by | 15 and 26, and 16, 17, 18, 19, 20, 22 and 27. 16 creates the sessions `danaAsked37Session` and `danaAgreed37Session` that the unit rows use. 18 creates the session `reneeConfirmedSession` that row D4 uses. 17 creates `dropWork`, `WorkHolders`, `focusField`, the helpers of `e2e/support/typed-request.ts` that reach Dana's agreed $37 case, and the `other` argument of `holdsWork` in `clear.tsx`. 19, 20 and 27 each add a term to that argument, and this ticket adds the last one. 22 creates the button on the action record and the rows K4 and K11 that this ticket edits. None is a design change |
| How the screen is reached | From the money picture, and from `Confirm card access again` on an action record. Start does not offer it, because a returning person from paper uses Continue my work, and Start shows only screens that work with nothing entered |
| Whether the balance boxes open filled from the last count | They open blank, like card access. A figure left over from the last count could be kept by mistake, and a blank box says it was not typed. A blank box is accepted and leaves the figure partial or without a figure, with its line |
| Which day the screen opens on | The device's date when it is a day of the plan and not before the last count. Otherwise nothing is chosen and the person picks one. The list holds the plan days from the last count on. `Another date` takes any other day, typed with the browser's date input |
| An answer for a past cost | Four choices. `Not sure yet` is chosen at first, so a cost is never answered by accident and never dropped silently. It keeps the cost listed and the figures partial. The words `Paid`, `Still owed` and `Take it off my list` follow ticket 26's three answers. The owner reads them with the other fixed words |
| The day a still-owed cost counts | The day of the count, shown in the option. `On another day` takes a plan day from the count day on, or a typed date after the plan end, where ticket 26 lists it as owed later |
| Where the extension step sits | Right after the day, before any money box, so a later day can use the 21 day plan before its questions are built. `No` is chosen at first. The extension is the first command of the same update, and nothing is stored if any command is rejected |
| What `afterEnd` offers | The new plan button only. The extension choice stays on the page for a 14 day plan, and choosing it does not reach the day, so the message at the day field says so |
| What `Start a new plan` does | It opens the existing `Clear my work` screen, which asks first and says what clearing cannot reach. After clearing, `Back to start` and `Work on my money` start a new plan. No command is added |
| A same-day count | A box to tick, with the old numbers named as not kept. The word `Yes` or `No` is not asked, because a person who does not want to replace presses Back |
| A saved withdrawal dated after the count day that the new card line stops counting | The screen shows a choice, never a default: keep it listed as not counted, or take it off the list. The card line counts as usable only when card access is `Available` and a card exists, which is the forecast's own test. A card amount left blank with access `Available` is usable, as it is in the forecast |
| Marks for today's costs | A box for each occurrence on the count day, ticked from the stored paid marks. An untick on a stored mark sends `unmarkPaid`. The amount in a label is the stored one, so a confirmed hardship payment is not shown there, as in ticket 26 |
| Expected pay next action | Shown on every update, with the recorded pay words when pay is recorded. It states a step and counts nothing. The text promises nothing about the employer |
| The draft | A second slot beside the entry draft, valid only for the session object it was built from, and dropped on `pagehide`, a restoring `pageshow`, an accepted `clear` and a successful update. The existing hooks keep their names, and `dropWork` (ticket 17) drops every holder, this one included. The Clear screen counts it as work, like every holder of unreviewed typing |
| Seeds | Two five-digit amounts and one text value, in the order cash, card, time. The journey ticks the same-day box, because it runs on the device clock |
| Words for the rejections ticket 26 added | Only the five that the screen can reach have their own message. The other kinds cannot be produced by any choice on the screen, so they use the generic message, which the entry screen uses too |
| The field-entry ceiling | It counts re-entry from paper and does not apply here |
| The words of this screen | Every label, hint, line and message under Words and in `update-form.ts` is written for this ticket, because no source fixes them. They promise nothing, name no fee, deadline, channel, office or phone, and make no eligibility claim. The owner reads them with the other fixed words. `amount not known` follows the words `describeMissing` already uses |
| Where the button sits on the picture | Directly after `Print a blank week sheet`, so it comes before ticket 22's `Record what happened` and any button a later ticket adds. The order is `My week sheet`, `Print a blank week sheet`, `Update from today`, the others, `Change my money and costs`, `Back to start` |
| The day list when the plan is extended | The list always holds the stored plan's days from the last count on. After the extension is chosen, a day from Day 15 to Day 21 is typed with `Another date`, and the form reads it against the 21 day plan |
| A day that changes | Choosing another day clears the same-day box, the withdrawal answers and the ticks, and resets the day a still-owed cost counts. Past answers stay when the cost is still a past cost on the new day. A typed answer to the cash and card boxes stays |
| The time of the count | Trimmed before it is stored. Spaces alone store no time. Twenty characters is the longest. The box stops typing at 20, so the message shows only for a longer value that reaches the form another way |
| An update draft and the Clear screen | An update draft counts as work: the Clear screen offers to clear while one is held, and `dropWork` empties it. A draft exists only for a session with a plan, so the session already holds work and the new term changes no outcome today. It is there so that every holder of unsaved typing is treated the same |
| The Update from today button in print | Hidden in print with the class `screen-only`, so the picture of an example keeps its 3 pages. It is a screen control, like the Clear my work button in the foot |
| `Confirm card access again` on a record | One button on the Record what happened screen opens this screen when the session has a plan and a count, and the entry screen when it does not. Ticket 22's rows K4 and K11 press the button on the record screen and end on Enter money and costs. This ticket's edit of those two rows changes only where they end: the `update` screen, heading `Update from today`, when the session has a plan and a count |

## Comments
- Done 2026-12-04: `vp run check` exit 0 on the working tree over 19f9045 (1484 unit tests in 73 files, 5 todo; export checks pass; Chromium 422 passed, 2 skipped; WebKit 420 passed, 4 skipped).
  - Matrix: D1-D9, D7b, R1-R3, S1-S17, M1-M3, G1 (`update-form.test.ts`); L1-L3, L5 (`update-slot.test.ts`); DW6/L4 (`memory.test.ts`); L6 (`resolve-entry.test.ts`); V0-V21, V3b (`update-from-today.spec.ts`); K4 and K11 as edited; Z28 and G28 in the seeded journey. Seen failing first: the slot, memory and registry rows, D7b and V3b. The update-form rows were written after the form; the browser rows after the screen.
  - Stopped: D4's Renee half needs ticket 18, which is deferred.
  - Owner decisions 2026-12-04: V19's caps are 5 without a request and 6 with one (measured 5 and 6). S5: an unavailable card leaves the combined figure complete, and the note sits on the card's own line only (recorded in CONTEXT.md).
  - Readings: rows read the money picture's list table, which also lists the day after the plan that carried daily costs reach; the rows assert the full count and that last row. Seeds follow `158.36` because ticket 27's card-bill seed was never added. `clear.tsx` has three terms. `how-long.spec.ts` L6 gained the new button in the screen's order, outside the ticket's edit list. Commands are dispatched one by one after a pure pre-run of the same commands, so a mid-run rejection cannot happen.
  - Review: independent tier-2 review (reviewer agent, Opus 5.5), pass with fixes. Applied: declining the extension resets a still-owed day outside the plan, so the $60 can no longer leave the figures unseen (D7b and V3b failed first); row counts are asserted in full; V6's line is scoped to the Day 14 row.
  - Unverified: hand check, real printer, screen reader; V0 checks the button order on Dana only.
