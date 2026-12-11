# 27: Continue my work from paper

**What to build:** A person holding a printed week sheet opens Continue my work from Start in a fresh browser and types the numbered values from the box "To continue on the website", line by line, in the sheet's order. They may type today's day and today's balances from the New value column instead of the printed ones. The form is the first-entry form's parts laid out as the sheet's lines: plan start, plan length, the day the balances were counted, cash, card, card access, any withdrawal, expected pay and one block for each cost line. Short sections follow for costs the sheet marks as still owed, for each request's status, terms and paid marks, and for any action summary the sheet carries. Nothing is stored or loaded from a file, and nothing is parsed from text. Every box is filled by hand, one value at a time, because a printed label can hold a colon and a space, or the words `Can be`, so no program can tell where a label ends. Rebuild my figures builds the sheet's values from the boxes, rebuilds the session from them with `fromReturnValues` (through its recording twin `replayReturnValues`), and starts it with Day 1 locked. The screen then shows the rebuilt end figure and first short day beside one fixed prompt to compare them with the sheet's Check line, and asks about any one-time cost dated before the counted-on day that the sheet does not say is paid, as an update would. The time, the source versions, the Check line and any note are never typed.

**Blocked by:** 16, 17, 22, 23, 26

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-03

**Baseline:** 551c142525fbb6c3a4ea49f777b081879c2fe9e7

**Phase:** 3

**Verify:** 2

**Decision references:** spec: Session and updates (Continue my work, the returning person, the past one-time cost), Sheets and print (the return block table, the ceiling of 40, the compare prompt), One static document, Shared parts and accessibility, Privacy by construction (the seeded journey), Revised Plan (the note is never re-entered); Open Points rows on the Day 1 lock, the re-entry ceiling, source versions and the time, which requests get worked branches, and a past one-time cost. `DESIGN.md`: Screens (Continue my work, sketch w1), States, Words, Interaction and accessibility. PRD: FR06, FR07, AC8, AC11 and both fixtures. Product invariants 1, 2, 4, 5 and 9. Authored content 6 and 7. Owner decisions of 2026-12-01: 2 (nothing is saved until Review; unreviewed typing survives Back and Forward, is dropped when the document is left, and the leave prompt does not cover it), 3 (a typed date uses the browser's date input), 4 (more than one withdrawal), 5 (a new cost starts as Everyday and the way to pay must be chosen), 9 (requests and action records join the return values), 11 to 13 (through ticket 26), 17 (the bans are a tripwire). Tickets: 05 (`ReturnValues`, `fromReturnValues`), 14 and 15 (the form parts, `entry-form.ts`, the draft slot), 16, 18 and 19 (the request types), 22 (`ReturnAction`, the record form), 23 (the week sheet), 26 (`updateQuestions`, `answerPast`, `stillOwed`).

- [x] The screen `continue` is built in `src/ui/screens/continue/`, registered in `screens.ts` with the title `Continue my work` and `canShow: () => true`. Start shows its entry, `Continue my work`, from this ticket on (row B1), and the lists in `e2e/start.spec.ts` rows S1 and S17 gain it at its place in the order of `startEntries` (`Work on my money`, `Start food assistance`, `Ask about a card bill`, `Continue my work`, `Check release-card terms`, `Try a fictional example`, `Print a blank week sheet`). The loop of S17 gains the pair `['Continue my work', 'Continue my work']`.
- [x] The form's boxes follow the return block line by line, in the order of the spec's return block table: lines 1 to 6, line 7, line 8, the cost lines from line 9, then the three short sections. The labels carry the line numbers the sheet prints, as the Fixed strings section lists them.
- [x] The day the balances were counted is its own box, a `DayPicker` of the plan's days. The time is not typed, no box asks for source versions or the Check line, and no box takes a note. Every value on the sheet is a value or "I don't know" on the form: a required box left blank is an error.
- [x] Nothing is parsed. No function in this ticket takes a string of printed sheet text, and no box accepts a pasted line. There is no file input, no drop area and no download.
- [x] The cost lines are the Enter money and costs cost rows (`CostsSection`, `CostDraft`, `costInputOf`), with the same labels, so a cost starts as Everyday and the way to pay must be chosen. A closed cost row shows its line number (row L2).
- [x] The still owed section, the request-to-move-a-payment blocks, the card bill request block and the action summary blocks carry exactly the fields of the Fields section, built from the types of tickets 16, 19, 22 and 26 (`ReturnTimingRequest`, `ReturnHardship`, `ReturnAction`, `StillOwed`). Action summaries use the fields of the Record screen without its note.
- [x] The session is rebuilt only through `fromReturnValues`. `replayReturnValues` is added beside it as its recording twin, `fromReturnValues` returns `replayReturnValues(values).result`, and its existing suites pass with no expected value edited. The screen stores the session by dispatching `clear` and then the recorded commands, which end with `lockDayOne`. A rebuilt session starts with Day 1 locked, so the Enter screen shows the plan dates as fixed.
- [x] A one-time cost dated before the counted-on day that the sheet does not mark paid is asked about as at an update, with `updateQuestions` and `answerPast` of ticket 26: paid, still owed, or drop. Drop is not offered when the question's `dropAllowed` is false. A question left unanswered stays in the figures as ticket 26 says, with its line.
- [x] After a rebuild the screen shows the usable total, the end of plan figure and the first short day, each with its "does not include" line when it has one, and the one fixed compare prompt of the Fixed strings section. The prompt says both things: that a difference means a mistyped value when the printed values were typed unchanged, and that the figures can differ when today's values were typed.
- [x] When two cost lines of the rebuild share a name, a fixed note says that a name repeated in a "does not include" line can be one cost that the sheet split at a day it was paid, as the Fixed strings section words it. The comparison rule is the one in Readings 12.
- [x] Nothing is stored in the session until Rebuild my figures is pressed and every check passes. Unreviewed typing is held in the continue draft slot (`src/ui/shell/continue-slot.ts`), survives Back and Forward, is dropped when the document is left, restored from the back/forward cache, or cleared, and does not turn on the browser's leave-page prompt. After a rebuild the prompt is on, as for any session with work.
- [x] The screen opens only for an empty session, or for the session this screen stored. For any other session it shows the line `blocked` and the button `Clear my work`, as the Examples screen does, and no form.
- [x] Card access typed on re-entry is kept as typed: Available, Not available and I don't know each rebuild to that flag. The suite asserts it through the reprinted sheet's line 6 and the usable total for AC11 (rows E9 and E10).
- [x] The browser suite `paper-return` (file `e2e/paper-return.spec.ts`) passes in `vp run check`. It types each return state through Continue my work from the fixture's literal values, Dana's Day 7 first, prints the sheet, and re-enters the printed block in a new browser context. It does not use Update from today.
- [x] `paper-return` counts field entries with the existing `entryCounter` on Dana's agreed $37 sheet at Day 7 and fails above 40. The count this form gives is 32, worked in row E1 and written to `artifacts/return-entry-count.txt`. The owner decides whether it is acceptable, as the spec says.
- [x] The suite runs under the privacy guard and the shared accessibility fixture in the states `continue/empty`, `continue/error`, `continue/filled`, `continue/partial` and `continue/fictional`. The seeded journey gains the seeds of the Seeds section, one for each amount and label box this screen adds.
- [x] Nothing typed reaches storage, the address, `history.state`, the page title, the console or an error message. No error text carries a typed value. No new subject is added to the shell's holder (row X4). The static bans pass (no `import(`, no file input, no string-built property name).
- [x] This ticket adds no sheet section and no sheet text. A sheet printed from a rebuilt session keeps the caps the owner approved: 4 pages for Dana's default boxes with the box `Requests and their terms` unticked, and 5 with it ticked, which is how it starts when the session holds a request (row P1). No cap is asserted for any other combination of boxes.
- [x] Anything added to a frozen contract is an addition. No type, field or name from an earlier ticket is renamed, removed or given a new meaning. The suites `entry-form`, `enter-balances`, `enter-costs`, `record-what-happened`, `return-values`, `week-sheet`, `start`, `privacy-guard` and `review-fixes` pass with no expected value edited, apart from the two lists of `start`, the list of row B1 of `card-guide` and the registry row of `resolve-entry` named in Target files.
- [x] Named checks: unit suite `continue-form` and browser suite `paper-return`. Every row of the I/O and edge cases table has a test that ran and passed, and the Done note lists the row ids each file covers.
- [x] Expected figures are literals from the PRD's tables or worked by hand in the rows. None is computed by the code under test, and none is edited to make a test pass. A failing expectation stops the ticket, which asks the owner.
- [x] The working name of the site appears in no file this ticket adds or changes. One independent review of the diff is recorded in the ticket before it is marked done.

## Target files

| File | Change |
|---|---|
| `src/packages/domain/return-values.ts` | Add `ReturnReplay` and `replayReturnValues`. `fromReturnValues` returns `replayReturnValues(values).result`. Every command the function sends goes through its one local `send`, which records it. No other behaviour changes |
| `src/packages/domain/return-values.test.ts` | Add rows M1 to M5. No existing test changes |
| `src/ui/shell/continue-slot.ts`, `continue-slot.test.ts` | New. The holder of the continue draft. Row H1, and row H2 in `memory.test.ts` as DW5 |
| `src/ui/shell/memory.tsx` | Create the continue holder once with `useState(createContinueHolder)`. Add `continueDraft: ContinueDraftHolder` to `WorkHolders` and `holders.continueDraft.drop()` as the last line of `dropWork` (ticket 17 created both), with the holder in the dependencies of the `useCallback` that builds `drop` and in the context object, so `useDropEntryDraft()` empties it too. Export `useContinueDraft(): ContinueDraftHolder` |
| `src/ui/shell/memory.test.ts` | Add row DW5, which is row H2 |
| `src/ui/shell/screens.ts` | Register `continue: { id: 'continue', title: 'Continue my work', canShow: () => true, Component: ContinueScreen }` |
| `src/ui/shell/resolve-entry.test.ts` | The row `this build registers ...` gains `continue` in its sorted list, and the test name gains `continue`, inserted before its final `and`, after the ids of the tickets built before this one. No expectation is removed |
| `src/ui/screens/clear/clear.tsx`, `clear-work.test.ts` | The `other` argument that `clear.tsx` gives `holdsWork` already carries the terms of the tickets before this one (the request draft, the card bill draft and the guide question, each `holds()` joined by or). This ticket appends `|| continueDraft.holds()`. Row H3 |
| `src/ui/screens/continue/continue-words.ts` | New. `continueWords`, every fixed string of the screen |
| `src/ui/screens/continue/continue-form.ts`, `continue-form.test.ts` | New. The draft and the pure functions, no React import. Rows U1 to U16 and R1 to R13 (the messages and fields) |
| `src/ui/screens/continue/can-continue.ts`, `can-continue.test.ts` | New. `canContinue`. Rows H4 to H6 |
| `src/ui/screens/continue/continue.tsx`, `blocks.tsx`, `result.tsx`, `continue.module.css` | New. `ContinueScreen`, the four short sections, and the result with its questions |
| `src/ui/screens/enter/entry-form.ts` | Add `export function newIncomeDraft(): IncomeDraft`, which returns a fresh `{ expectedOn: { kind: 'none' }, amount: { text: '', choice: 'typed' }, usableOn: { kind: 'none' }, method: 'unknown', confirmed: 'unknown' }`, the value `NEW_INCOME` holds in `enter.tsx` today. `parseMessage` is already exported by ticket 17, which blocks this ticket, so it is not touched. No behaviour changes |
| `src/ui/screens/enter/pay-section.tsx` | New. `PaySection` and `ADD_PAY_ID` (`'add-pay'`), the `draft.income === null ? <button> : <fieldset>` expression of `enter.tsx` moved out unchanged, so both screens draw it. Its props are written under Contracts |
| `src/ui/screens/enter/enter.tsx` | Draw `PaySection` in place of that expression (the `Section` heading and the line `Expected pay is written down and not counted. The plan uses only money I have received.` stay in `enter.tsx`), and call `newIncomeDraft()` where it used `NEW_INCOME`. `enter.tsx` already imports `focusField` from ticket 17. The screen's behaviour and words do not change |
| `src/ui/screens/enter/costs-section.tsx` | Add the optional prop `firstLine?: number`, beside the props `locked` and `onOpenRequest` that ticket 17 created. When set, a closed row's name reads `Line <n>: <name>` with n counting from `firstLine`. Without it the row is as before. This screen passes `locked` an empty `Map` and `onOpenRequest` a function that does nothing, because the rebuilt costs are plain cost rows and each request is a block of its own |
| `src/ui/screens/record/record-form.ts`, `record-form.test.ts` | Export `actionInputOf(draft: RecordDraft): ActionInput`, the code `submitRecord` already uses to build the input, moved into it and called from `submitRecord`. Rows J1 and J2 |
| `src/ui/screens/record/action-fields.tsx` | New. `ActionFields`, the field group of `record.tsx` moved out, parameterised by an id prefix. `record.tsx` draws it with the prefix `rec` and the note on. The Record screen's words, ids and suite do not change |
| `e2e/paper-return.spec.ts` | New. Rows E, Q, F, K, A, L, B and P, and the browser side of rows R1, R2, R4, R5, R7, R8, R9 and R10 |
| `e2e/support/typed-continue.ts` | New. `typeReturn`, the specs, `returnLinesOf` |
| `e2e/support/entry-count.ts` | Add `writeReturnCount(counter)`, which writes `artifacts/return-entry-count.txt` |
| `e2e/seeds.ts`, `e2e/privacy-guard.spec.ts` | Add the seeds and the steps of the Seeds section, and the entries of row G28 |
| `e2e/start.spec.ts` | Rows S1 and S17: the button list and the loop gain `Continue my work` |
| `e2e/card-guide.spec.ts` | Row B1: the list of Start's buttons gains `Continue my work` after `Ask about a card bill` and before `Check release-card terms` |

No file under `src/packages/sheets/` or `src/packages/content/` changes, and no sheet text is added.

## Contracts

### The recording twin, `src/packages/domain/return-values.ts`

```ts
export type ReturnReplay = { result: FromReturnResult; commands: Command[] }
/** fromReturnValues, plus the commands it sent and apply accepted, in the order sent. */
export function replayReturnValues(values: ReturnValues): ReturnReplay
```

- `commands` holds each accepted command once, starting with `setPlan` and ending with `lockDayOne`. When `result.ok` is false it is `[]`.
- Replaying `commands` from `emptySession` through `apply`, one by one, is accepted at every step and gives a session deep-equal to `result.session`. The ids it creates are the ones in `result.session`, because every replay starts from `emptySession` with `nextId` 1.
- `fromReturnValues(values)` is `replayReturnValues(values).result`. Its types, its error order and its behaviour are unchanged. Tickets 16, 19, 22 and 26 each send every command through the local `send`, so the list is complete. Row M2 proves it, and this ticket changes none of their steps.

### The holder, `src/ui/shell/continue-slot.ts`

No React import. It follows `entry-slot.ts`.

```ts
export type ContinueDraftSlot = {
  draft: ContinueDraft // type import from '../screens/continue/continue-form'
  /** The session object this screen last stored, or null when it has stored none. */
  stored: Session | null
}
export type ContinueDraftHolder = {
  read: () => ContinueDraftSlot | null
  write: (slot: ContinueDraftSlot) => void
  /** Sets the slot to null. */
  drop: () => void
  /** True when a slot is held. */
  holds: () => boolean
}
export function createContinueHolder(): ContinueDraftHolder
```

`memory.tsx` adds the holder to `WorkHolders` as `continueDraft` and to `dropWork` (ticket 17), so `pagehide`, a restored page and an accepted Clear my work empty it with no change to their signatures. The draft is not session work: it does not turn on the leave-page prompt. Clear my work offers to clear while the slot is held, because `clear.tsx` passes the terms of the tickets before this one, then `|| continueDraft.holds()`, as the `other` argument of `holdsWork`.

### The two moved parts

```ts
// src/ui/screens/enter/pay-section.tsx
export const ADD_PAY_ID = 'add-pay'
export type PaySectionProps = {
  income: IncomeDraft | null // entry-form.ts
  plan: PlanWindow | null
  errors: ReadonlyMap<string, string> // field id to message
  onAdd: () => void // the Add pay I expect button
  onRemove: () => void // the Remove expected pay button
  onChange: (patch: Partial<IncomeDraft>, field: string) => void // field is the id of the control that changed
}
export function PaySection(props: PaySectionProps): ReactElement
// src/ui/screens/record/action-fields.tsx (additions, ticket 22's `RecordDraft` and `recordWords`)
export type ActionFieldsProps = {
  prefix: string // 'rec' on the Record screen, `act:<key>` here. Every id is `${prefix}:<rest>` where ticket 22 writes `rec:<rest>`
  draft: RecordDraft
  today: string // todayLocal()
  plan: PlanWindow | null
  errors: ReadonlyMap<string, string>
  withNote: boolean // true on the Record screen, false here
  onChange: (next: RecordDraft, field: string) => void // field is the id of the control that changed
}
export function ActionFields(props: ActionFieldsProps): ReactElement
```

`PaySection` draws, from `income`, exactly what `enter.tsx` draws today: the button `Add pay I expect` with the id `add-pay` when `income` is null, and otherwise the fieldset with the legend `Pay I expect`, the five controls and the button `Remove expected pay`. `ActionFields` draws the fields of ticket 22's table in its order, from `rec:subject` to `rec:access`, with the line that sits between `rec:usable` and `rec:access`, and draws `rec:note` only when `withNote` is true. It passes `keep` null to `routeOptions`, so on this screen a route closed to new use is not offered. It moves no focus and holds no state: the screen owns the draft and the errors. The Record screen calls it with `prefix` `rec` and `withNote` true, so its ids, words and suite are unchanged.

### `canContinue`, `src/ui/screens/continue/can-continue.ts`

```ts
/** True when the session is empty, or is exactly the session this screen last stored. */
export function canContinue(session: Session, slot: ContinueDraftSlot | null): boolean
```

`isEmptySession(session)`, or `slot !== null && slot.stored !== null && slot.stored === session` (the same object, as the entry slot compares). A loaded example is never allowed, so a person must clear first. After the screen's own answers change the session, it writes the newest session object into `stored`.

### The draft and the pure functions, `src/ui/screens/continue/continue-form.ts`

No React import. Types come from the domain and from `entry-form.ts`, `field-values.ts` and `record-form.ts`.

```ts
export type WithdrawalRow = { key: string; on: DayDraft; cashReceived: MoneyDraft; fee: MoneyDraft }
export type StillOwedRow = { key: string; costKey: string | null; due: DayDraft; on: DayDraft }
export type Shape = 'split' | 'move' | null
export type TimingBlock = {
  key: string
  costKey: string | null // a CostDraft key
  status: TimingStatus | null
  shape: Shape
  first: MoneyDraft // read when shape is 'split': the part paid on the original day
  later: DayDraft // the later day
  agreedShape: Shape // read when status is 'agreedInPart'
  agreedFirst: MoneyDraft
  agreedLater: DayDraft
  paid: [boolean, boolean] // the paid mark of the first and of the second installment in effect
}
export type ExtraRow = { key: string; amount: MoneyDraft; on: DayDraft }
export type HardshipBlock = {
  costKey: string | null
  status: HardshipStatus | null
  proposed: MoneyDraft
  confirmedPayment: MoneyDraft // blank means the sheet says None
  confirmedFrom: DayDraft
  confirmedThrough: DayDraft
  confirmedOn: DayDraft
  paid: boolean
  extras: ExtraRow[] // at most 2
  unknownTerms: HardshipQuestionId[]
}
export type ActionBlock = { key: string; record: RecordDraft } // RecordDraft of ticket 22
export type ContinueDraft = {
  start: string // '' while empty
  lengthDays: 14 | 21
  asOf: DayDraft // 'none' until chosen
  cash: MoneyDraft
  card: MoneyDraft
  cardAccess: CardAccess | null
  withdrawals: WithdrawalRow[]
  income: IncomeDraft | null // entry-form.ts
  costs: CostDraft[] // entry-form.ts
  stillOwed: StillOwedRow[]
  timing: TimingBlock[]
  hardship: HardshipBlock | null
  actions: ActionBlock[] // at most MAX_ACTIONS
}
export type PastAnswerDraft = { kind: 'paid' } | { kind: 'stillOwed'; on: DayDraft } | { kind: 'drop' }
export type AnswerKey = string // `${costId}|${date}`
export type RebuildResult =
  | { ok: true; values: ReturnValues; replay: ReturnReplay; questions: PastOccurrence[] }
  | { ok: false; errors: FieldError[] } // FieldError from entry-form.ts

export function newContinueDraft(): ContinueDraft
export function nextKey(prefix: 'w' | 's' | 't' | 'x' | 'a', used: readonly string[]): string
export function planOf(draft: ContinueDraft): PlanWindow | null
export function setContinuePlan(draft: ContinueDraft, start: string, lengthDays: 14 | 21): ContinueDraft
export function eligibleTiming(draft: ContinueDraft, forBlock: string | null): CostChoice[]
export function eligibleHardship(draft: ContinueDraft): CostChoice[]
export function eligibleOwed(draft: ContinueDraft): CostChoice[]
export function changeCostRow(draft: ContinueDraft, next: CostDraft): ContinueDraft
export function removeCostRow(draft: ContinueDraft, key: string): ContinueDraft
export function continueErrors(draft: ContinueDraft): FieldError[]
export function returnValuesOf(draft: ContinueDraft): ReturnValues
export function mapReturnErrors(draft: ContinueDraft, errors: readonly ReturnError[]): FieldError[]
export function rebuild(draft: ContinueDraft): RebuildResult
export function answerKey(question: { costId: CostId; date: LocalDate }): AnswerKey
export function answerError(draft: PastAnswerDraft, asOf: LocalDate): string | null
export function commandsFor(
  commands: readonly Command[],
  questions: readonly PastOccurrence[],
  answers: ReadonlyMap<AnswerKey, PastAnswerDraft>,
): Command[]
export function repeatedNames(session: Session): string[]
export type CostChoice = { key: string; line: number; label: string } // line is the cost's number on the sheet, from 9
```

- `newContinueDraft()`: `start` `''`, `lengthDays` 14, `asOf` `{ kind: 'none' }`, `cash` and `card` `{ text: '', choice: 'typed' }`, `cardAccess` null, every list empty, `income` null, `hardship` null.
- `nextKey(prefix, used)`: `<prefix><n>` with n one more than the highest number among the used keys that match `<prefix><digits>`, and 1 when there is none. Cost keys come from `nextCostKey` of `entry-form.ts`.
- `planOf(draft)`: `{ start, lengthDays }` when `isLocalDate(draft.start)`, else null.
- `setContinuePlan(draft, start, lengthDays)`: sets both, then clears every `day` draft that is no longer inside the new plan to `{ kind: 'none' }`, and leaves `other`, `unknown` and `planEnd` drafts alone. The day drafts are `asOf`, each withdrawal's `on`, the income's `expectedOn` and `usableOn`, each cost's `on`, `first` and `last`, each still owed row's `due` and `on`, each timing block's `later` and `agreedLater`, the hardship block's three confirmed days and each extra's `on`, and each action fact's `on`. A typed date before the new Day 1 on a cost is kept and fails its check at Rebuild.
- `eligibleTiming(draft, forBlock)`: one `CostChoice` for each cost row whose `costInputOf` is ok, with kind `voluntaryHousehold`, schedule `once` with a known date, and a known amount of at least 1 cent, in row order, leaving out a cost that another timing block (not `forBlock`) already names. `line` is `9 + index of the row in draft.costs`.
- `eligibleHardship(draft)`: the cost rows whose `costInputOf` is ok with kind `currentCardMinimum`, issuer `original` and schedule `once` (a known date or no date), in row order.
- `eligibleOwed(draft)`: the cost rows whose `costInputOf` is ok with a schedule `once` and a known date.
- `changeCostRow(draft, next)`: replaces the row with the same key, then repairs each block that names it. A timing block no longer in `eligibleTiming(draft, block.key)` gets `costKey` null, `shape` null, `first`, `agreedFirst` blank, `later`, `agreedLater` `none`, `agreedShape` null and `paid` `[false, false]`. A timing block still eligible whose cost day changed gets `later` and `agreedLater` set to `none`, and one whose cost amount changed gets `first` and `agreedFirst` blank. The card bill block, when its cost is no longer in `eligibleHardship(draft)`, gets `costKey` null and `paid` false, and keeps its other boxes. A still owed row whose cost is no longer in `eligibleOwed(draft)` gets `costKey` null and `due` and `on` set to `none`, and one whose cost day changed gets `due` set to `none`.
- `removeCostRow(draft, key)`: drops the row and sets `costKey` to null, with the same clearing, on every block that named it. The blocks stay, so Rebuild reports the missing cost line on each.
- `continueErrors(draft)`: every check of the Errors section, in screen order, as `FieldError { field, message }` with the field ids of the Fields section.
- `returnValuesOf(draft)`: precondition `continueErrors(draft)` is empty, else it throws `Error('continue-form: the draft has errors')`. It builds the `ReturnValues` of the Values section.
- `rebuild(draft)`: `continueErrors`; when not empty, `{ ok: false, errors }`. Else `values = returnValuesOf(draft)` and `replay = replayReturnValues(values)`. When `replay.result` is not ok, `{ ok: false, errors: mapReturnErrors(draft, replay.result.errors) }`. Otherwise `questions = updateQuestions(replay.result.session, values.countedOn).past` and `{ ok: true, values, replay, questions }`. It stores nothing.
- `answerError(answer, asOf)`: for `stillOwed` with an `on` that is `other`: the typed text is empty gives `null` (the answer is not applied yet and shows no error), a text that is not a real date gives the message `Enter a real date.`, a real date before `asOf` gives `Choose the day I counted, or a later day.`. Every other answer gives null.
- `commandsFor(commands, questions, answers)`: `[{ type: 'clear' }, ...commands, ...one answerPast for each question that has an answer with answerError null and a complete day]`, in the order of `questions`. The answers map to ticket 26's: `paid` is `{ kind: 'paid' }`, `drop` is `{ kind: 'drop' }`, `stillOwed` with `on` of kind `none` is `{ kind: 'stillOwed', on: null }`, with `day` or `other` it is `{ kind: 'stillOwed', on: <the date> }`. A question with no answer sends nothing, so its cost stays unanswered.
- `repeatedNames(session)`: the labels, trimmed and compared without regard to case, that two or more cost lines of the session share, each once, in first-seen order, as the first cost's label is written.

### Values, `returnValuesOf`

- `planStart` `draft.start`, `planLength` `draft.lengthDays`, `countedOn` the date of `asOf`, `countedTime` null.
- `cash` and `card` are `amountOfDraft`. `cardAccess` is null when the card is `No card`, else the chosen access.
- `withdrawals`: one `{ on, cashReceived, fee }` for each row, in row order.
- `income`: null, or `{ amount, expectedOn, usableOn, method, confirmed }` as `enter` builds it (`none` and `unknown` days are `{ kind: 'unknown' }`).
- `costs`: one `ReturnCost` for each row, `line` `9 + index`, with `schedule` built as `entry-form.ts` builds `ReturnSchedule` (`noDate`, `once`, `daily`). A cost row's `stillOwed` is the list of `{ date: due, on }` of the still owed rows that name it, sorted by `date`. The key is absent when none.
- `timingRequests`: absent when there is no block, else one `ReturnTimingRequest` for each block in block order. `line` is the named cost's line. Let the cost's original be `{ on: its date, cents: its amount }`. `proposed` is, for `split`, `[{ on: original.on, cents: first }, { on: later, cents: original.cents - first }]`, and for `move`, `[{ on: later, cents: original.cents }]`. `inEffect` is, by status: `drafted`, `asked`, `refused` and `noAnswer` the original alone; `agreedInFull` the proposed list; `agreedInPart` the agreed list built from `agreedShape`, `agreedFirst` and `agreedLater` the same way. Each entry carries `paid` from `paid[0]` and `paid[1]` in order.
- `hardshipRequest`: absent when null, else one `ReturnHardship`: `line` the named cost's line, `status`, `proposed` (known or unknown), `confirmed` null when `confirmedPayment` is blank and otherwise `{ confirmedOn, from, through, payment }` (an `unknown` day is `{ kind: 'unknown' }`), `paid`, `extras` (each `{ amount, on }`), `unknownTerms` in the order of `hardshipQuestionIds`.
- `actionSummaries`: absent when there is no block, else one `ReturnAction` for each block: `line` `returnLineNumbers({ costs, timingRequests, hardshipRequest }).next + index`, where the three parts are the ones built above and `returnLineNumbers` is ticket 17's function, extended by ticket 19. The fields are those of `actionInputOf(block.record)` without the `note` key (the entry has no `note` key at all). The number is the one the sheet prints for that action, so the data, the paper and the rebuilt session agree. `fromReturnValues` reads `line` only to order the entries and to name an error's line (Readings 16).
- No amount is `notEntered`: a blank amount is an error, so every amount is known or unknown.

### The rebuild's error mapping, `mapReturnErrors`

`fromReturnValues` reports `{ line, rejection }`. The form checks first, so these are rare. A rejection maps to one field, with a message, as the table says. A rejection not in the table gets `generic` on the first field of its owner. The owner of a line is: line 1 to 6 and 8 the box of that line (line 6 is `cardAccess`), line 7 the first withdrawal row, a line from 9 to `9 + costs.length - 1` the cost row at that index or one of its blocks (by the table), and a line at or after `next` the action block at index `line - next`, where `next` is `returnLineNumbers(returnValuesOf(draft)).next` (the form checks first, so the draft has no errors when this runs).

| Line owner | Rejection | Field | Message |
|---|---|---|---|
| 1 | `dateInvalid` | `start` | `Enter a real date.` |
| 3 | `asOfOutsidePlan` | `asOf` | `Choose a day inside the plan.` |
| 4, 5 | `amountInvalid`, `notApplicableNotAllowed` | `cash`, `card` | `Enter an amount from $0 to $999,999.99.` |
| 7 | `withdrawalAfterPlanEnd` | `w:<first row>:on` | `This date is after the plan ends. Choose a day inside the plan.` |
| 7 | `withdrawalNoCard` | `w:<first row>:on` | `A withdrawal needs a card. The card line says No card.` |
| 7 | `withdrawalCardNotUsable` | `w:<first row>:on` | `A withdrawal needs a card that can be used. Card access is not marked Available.` |
| cost row | `labelEmpty` | `c:<key>:label` | `Write what this cost is.` |
| cost row | `labelTooLong` | `c:<key>:label` | `Keep this to 60 characters or fewer.` |
| cost row | `amountInvalid` | `c:<key>:amount` | `Enter an amount from $0 to $999,999.99.` |
| cost row | `dateInvalid` (on), `dateBeforePlanStart` | `c:<key>:on` | `Enter a real date.`, `This date is before Day 1. Choose Day 1 or later.` |
| cost row | `dayOutsidePlan` (first, last), `rangeReversed` | `c:<key>:first`, `:last` | `Choose a day inside the plan.`, `The last day is before the first day.` |
| cost row | `assignmentNotPermitted` | `c:<key>:assigned` | `This cost cannot be paid from that pocket. Choose again.` |
| timing | `timingTotalMismatch` | `t:<key>:first` | `Enter an amount less than the cost.` |
| timing | `timingLaterNotAfter` | `t:<key>:later` | `The later day must be after the cost's day.` |
| timing | `timingInstallmentShape` | `t:<key>:shape` | `Choose how it was proposed.` |
| timing | any other `timing*`, `costHasRequest`, `unknownTimingRequest` | `t:<key>:cost` | `Choose the cost line for this request.` |
| hardship | `hardshipKindNotAllowed`, `hardshipIssuerNotAllowed`, `hardshipRequestExists`, `unknownCost` | `h:cost` | `Choose the cost line for this request.` |
| hardship | `hardshipTermInvalid` | `h:unknownTerms` | `generic` |
| hardship | `amountInvalid` (proposed, payment) | `h:proposed`, `h:payment` | `Enter an amount from $0 to $999,999.99.` |
| hardship | `confirmationMissing` | `h:payment` | `Enter the confirmed payment for this status.` |
| hardship | `extraInvalid` | `h:x:<key of extras[index]>:amount` or `:on` | `Enter an amount from $0 to $999,999.99.` or `Enter a real date.` |
| hardship | `tooManyExtras` | `h:add-extra` | `generic` |
| still owed | `notPastOccurrence`, `dropNotAllowed`, `answerRepeated` | `s:<first row of the cost>:due` | `This is not a day that cost was due before the day I counted.` |
| still owed | `stillOwedBeforeCount`, `dateInvalid` (on) | `s:<first row of the cost>:on` | `Choose the day I counted, or a later day.` |
| action | any | `act:<key>:subject` | `generic` |

A rejection of kind `timing*`, `hardship*`, `confirmationMissing`, `extraInvalid` or `tooManyExtras` belongs to the block of that kind on the line, a rejection of `notPastOccurrence`, `stillOwedBeforeCount`, `dropNotAllowed` or `answerRepeated` to the still owed rows of that line, and any other kind to the cost row. `generic` is `This could not be rebuilt. Check this part and try again.`

### The printed return block, which the form follows

Every line is inside the one section `returnBlock`, inside its one numbered block, then the two unnumbered rows. `C` is `values.costs.length`, `T` is the number of blocks in `values.timingRequests` (0 when the field is absent), `H` is 1 when `values.hardshipRequest` is present and 0 otherwise, and `i` and `j` count from 0. `returnLineNumbers` of ticket 17, extended by ticket 19, gives the numbers.

| Number | Label | Value | Created by | Typed back on this screen |
|---|---|---|---|---|
| 1 to 8 | as today | as today | existing | its own boxes |
| 9 to 8+C | the cost's label | `describeCost` | existing | the cost rows |
| 9+C+i | `Request for line <k>, <label of cost line k>` | `describeTimingRequest(block, plan)`: `Status: [<word>]; Proposed: <terms>; In effect: <terms with (paid) or (not paid)>` | 17 | the request block's boxes, never parsed from this text |
| 9+C+T (only when H is 1) | `Card bill request for line <k>, <label of cost line k>` | `describeHardshipRequest(block, plan)`, eight parts joined by `; `: `Status: <tag>`, `Proposed payment: <amount>`, `Confirmed payment, and paid or not: <amount> (paid)` or `<amount> (not paid)`, or `None (paid)` or `None (not paid)` with no confirmed terms, `Confirmed from day`, `Confirmed through day`, `Confirmed on`, `Reported fee or catch-up amount, and day`, `Questions still unanswered` | 19 | the card bill block's boxes, never parsed |
| 9+C+T+H+j | `actionLabel(entry, from)` | `describeAction(entry, plan)` | 22 | the action blocks' boxes, never parsed. `line` is read only to order them |
| unnumbered | `Source versions` | `versionsText` of the model's final footer versions | 19 (rule), 20 and 22 feed it | not typed |
| unnumbered | `Check` | `End of plan, <day>: <figure with its lines>. First short day: <text>.` | existing | not typed. Compared by eye |

No two numbered lines on one sheet share a number, except the existing line 7 rows for several withdrawals. Request and card bill lines print whether or not the `requests` box is ticked, because they are return values. Action lines print only for the records the person chose. The copy-by-hand view is `toPlainText` of the return block, so it carries every numbered line and both unnumbered rows. Dana with four cost lines and one timing request: line 13 is the request. The form numbers only the cost lines; a request or action block names its cost by a choice.

### Fields, ids and parts

Day lists: a `DayPicker` that says "plan days from X" gets `from` X, and one that says "every plan day" gets no `from`. When the counted-on day is not chosen yet, the pickers that start from it list every plan day. A picker that starts after the cost's day gets `from` the day after it (the `addDays` of the domain), and one for a cost with no chosen day lists every plan day.

Block legends: each fieldset has a legend, from `continueWords`: `Withdrawal` (`withdrawalLegend`) on a withdrawal row, `Still owed day` (`owedLegend`) on a still owed row, `Request to move a payment` (`timingLegend`) on a timing block, `Card bill request` (`hardshipLegend`) on the card bill block, `Fee or catch-up amount` (`extraLegend`) on an extra row and `Action summary` (`actionLegend`) on an action block. The pay fieldset keeps the legend `Pay I expect` that `PaySection` draws.

Every typed box has autocomplete and spellcheck off, as the shared parts set them. A group is `StatusChoice`, a day is `DayPicker`, an amount is `MoneyField`, a typed date is `DateField`. An error shows beside its box in words, focus moves to the first error, a group error is `role="radiogroup"` with `aria-invalid`, and a change to a box clears only its own error and those of the boxes that depend on it, as on the Enter screen.

| Id | Part | Label or legend | Options and rules | Shown when |
|---|---|---|---|---|
| `start` | `DateField` | `Line 1: Plan start, Day 1` | Starts blank. Changing it runs `setContinuePlan` | Always |
| `lengthDays` | `StatusChoice` | `Line 2: Plan length` | `14 days`, `21 days` (`planLengthWords`). Starts at 14 days. Below it: `Plan end: <dayLabel of the end>` when the plan is valid | Always |
| `asOf` | `DayPicker` | `Line 3: Balances counted on` | Hint `Choose the day. I do not type the time.` Every plan day. No other-date option. Disabled until Line 1 is a date | Always |
| `cash` | `MoneyField` | `Line 4: Cash` | `allowUnknown` | Always |
| `card` | `MoneyField` | `Line 5: Card` | `allowUnknown`, `allowNoCard` | Always |
| `cardAccess` | `StatusChoice` | `Line 6: Card access` | `Available`, `Not available`, `I don't know` (`cardAccessWords`). Starts unchosen | The card is not No card |
| `w:<key>:on` | `DayPicker` | `Day of the withdrawal` | Plan days from the counted-on day. No other-date option | Each withdrawal row |
| `w:<key>:cashReceived` | `MoneyField` | `Cash I received` | No unknown | Each withdrawal row |
| `w:<key>:fee` | `MoneyField` | `Fee` | `allowUnknown` | Each withdrawal row |
| `pay:*` | `PaySection` | The labels, options and ids of the Enter screen's pay box, unchanged: `pay:expectedOn`, `pay:amount`, `pay:usableOn`, `pay:method`, `pay:confirmed` | As on Enter, with the Errors section's extra checks | Once `Add pay I expect` is pressed |
| `c:<key>:*` | `CostsSection` | The labels, options and ids of the Enter screen's cost rows, unchanged, with `firstLine` 9. The screen passes `locked` an empty `Map` and `onOpenRequest` a no-op, the props ticket 17 created | The plan's days are listed in full, past days included. A new row starts as Enter starts it | Always |
| `s:<key>:cost` | `StatusChoice` | `Which cost line says it is still owed?` | `Line <n>: <label>` for each `eligibleOwed` | Each still owed row |
| `s:<key>:due` | `DayPicker` | `Day it was due` | Every plan day. No other-date option | Each still owed row |
| `s:<key>:on` | `DayPicker` | `Counts on` | Plan days from the counted-on day. Other date `A date after the plan ends`, typed label `Date it counts on` | Each still owed row |
| `t:<key>:cost` | `StatusChoice` | `Which cost line is it for?` | `Line <n>: <label>` for each `eligibleTiming(draft, key)` | Each timing block |
| `t:<key>:status` | `StatusChoice` | `Status on my sheet` | `[<timingStatusWords>] <timingAnswerWords>` for `drafted`, `asked`, `agreedInFull`, `agreedInPart`, `refused`, `noAnswer`, in that order (ticket 17's maps) | A cost is chosen |
| `t:<key>:shape` | `StatusChoice` | `How was it proposed?` | `Part on the original day, the rest later` (`split`), `All on a later day` (`move`). Starts unchosen | A cost is chosen |
| `t:<key>:first` | `MoneyField` | `Amount paid on the original day` | No unknown. Below it, when the amount is a valid part, `The rest, <amount>, is paid on the later day.` | Shape is `split` |
| `t:<key>:later` | `DayPicker` | `Later day` | Plan days after the cost's day. Other date `A date after the plan ends`, typed label `Date of the later payment` | Shape is chosen |
| `t:<key>:agreedShape`, `:agreedFirst`, `:agreedLater` | as the three above | `How was part of it agreed?`, `Agreed amount paid on the original day`, `Agreed later day`. The rest line reads `The rest, <amount>, is paid on the agreed later day.` | The same options | Status is `agreedInPart` |
| `t:<key>:paid1`, `:paid2` | `StatusChoice` | `Paid or not: <describeInstallments of one installment in effect>` | `Paid`, `Not paid`. Starts at Not paid. One group for each installment in effect: the original alone, or the proposed or agreed list | A status is chosen and the installments in effect are valid |
| `h:cost` | `StatusChoice` | `Which cost line is the card bill?` | `Line <n>: <label>` for each `eligibleHardship` | Hardship block |
| `h:status` | `StatusChoice` | `Status on my sheet` | The eight, in `hardshipStatusOrder`, each `<hardshipTag> <hardshipStatusMeanings>` (ticket 19) | A cost is chosen |
| `h:proposed` | `MoneyField` | `Proposed payment` | `allowUnknown` | A cost is chosen |
| `h:payment` | `MoneyField` | `Confirmed payment` | No unknown. Hint `Leave this blank when my sheet says None.` | A cost is chosen |
| `h:from`, `h:through`, `h:on` | `DayPicker` | `Confirmed from day`, `Confirmed through day`, `Confirmed on` | Plan days. Other date `A date outside the plan`, typed labels `Confirmed from date`, `Confirmed through date`, `Date it was confirmed`. `h:through` and `h:on` also offer `I don't know` | `h:payment` is not blank. Blanking it sets the three back to `none` |
| `h:paid` | `StatusChoice` | `Is this card bill paid?` | `Paid`, `Not paid`. Starts at Not paid. A cost with no day is always Not paid | A cost with a day is chosen |
| `h:x:<key>:amount`, `h:x:<key>:on` | `MoneyField`, `DayPicker` | `Amount of the fee or catch-up`, `Day of the fee or catch-up` | The amount allows unknown. The day offers `I don't know` and other date `A date outside the plan`, typed label `Date of the fee or catch-up` | Each extra row, at most 2 |
| `h:unknownTerms` | `CheckList` | `Questions still unanswered` | The eight topic words of `hardshipTopicWords`, in `hardshipQuestionIds` order. Hint `Tick each one my sheet lists. Leave all blank when it says None.` | A cost is chosen |
| `act:<key>:*` | `ActionFields` | The fields of the Record screen's form with the prefix `act:<key>`, without `note` | As in ticket 22: subject, place, how, the four facts and their days, answer kind, issued, usable, card access | Each action block |

Buttons, in screen order: `Add a withdrawal`, `Remove this withdrawal`; `Add pay I expect`, `Remove expected pay`; `Add a cost`, and each row's `Change <name>`, `Remove <name>`, `Close this cost` as on Enter; `Add a still owed day`, `Remove this still owed day`; `Add a request to move a payment`, `Remove this request`; `Add a card bill request`, `Remove this request`, `Add a fee or catch-up amount`, `Remove this fee or catch-up amount`; `Add an action summary`, `Remove this action summary`; `Rebuild my figures` (the one primary button); `Back to start`. Each block's remove button has the id `<block id prefix>:remove`: `w:<key>:remove`, `s:<key>:remove`, `t:<key>:remove`, `h:remove`, `h:x:<key>:remove` and `act:<key>:remove`. The remove button of the pay box has no id from this screen (`PaySection` draws it). The add buttons have the ids `add-withdrawal`, `add-pay`, `add-cost`, `s:add`, `t:add`, `h:add`, `h:add-extra` and `act:add`. Pressing `Add a withdrawal` adds a row with `on` `{ kind: 'none' }` and both amounts `{ text: '', choice: 'typed' }`. The row key is `nextKey('w', keys)`.

## Screen

The id is `continue`, the title and heading `Continue my work`. The component is `ContinueScreen`. The screen reads the device date with `todayLocal()` once while rendering, for the place list of the action blocks. It reads the draft from the continue holder when `canContinue` allows and the slot holds one, and starts from `newContinueDraft()` otherwise. Every change writes `{ draft, stored }` to the holder. Typing never reaches the session.

**Blocked state.** When `canContinue(session, slot)` is false the screen shows the heading, the line `continueWords.blocked`, the text button `Clear my work` (to `clear`) and `Back to start`. No form is drawn.

**Form state**, top to bottom: the heading; the three intro lines; then the sections `Plan dates` (lines 1 to 3), `Money counted` (lines 4 to 6), `Cash I took out of the card` (line 7, with its intro line, its rows and `Add a withdrawal`), `Pay I expect` (line 8), `Costs I still owe` (line 9 and on, with its intro line and `CostsSection`), `Costs my sheet says are still owed`, `Requests` (the timing blocks, then the card bill block) and `Action summaries`; the polite `output` summary; `Rebuild my figures`; `Back to start`. The section `Costs I still owe` keeps the Enter section's own intro line below mine.

**Focus.** Every move of focus on this screen goes through `focusField` of ticket 17.

**Adding a block.** `Add a request to move a payment` adds a timing block when `eligibleTiming` has a cost, and otherwise adds none and shows the line `continueWords.noTimingCost` under the button (id `t:add-error`). `Add a card bill request` does the same with `noHardshipCost` (id `h:add-error`) and is hidden while a card bill block exists. `Add a still owed day` adds a row when `eligibleOwed` has a cost, and otherwise shows `noOwedCost` (id `s:add-error`). `Add an action summary` is hidden at `MAX_ACTIONS` blocks and replaced by `continueWords.actionsFull`. Focus moves to the first box of the new block. Removing a block moves focus to its section's add button. Removing a cost row runs `removeCostRow`, and focus returns to `Add a cost`.

**Rebuild.** `Rebuild my figures` calls `rebuild(draft)`.

- On errors: nothing is stored, every error shows beside its box, the summary reads `errorSummary(count)` from `entry-form.ts`, each cost row, block and section with an error is open, and focus moves to the first error through `focusField` of ticket 17. A timing or card bill block whose cost group has no option shows the line `noTimingCost` or `noHardshipCost` inside the group, and an error on it moves focus to the block's remove button.
- On success: the screen dispatches `commandsFor(replay.commands, questions, new Map())` in order. Each is accepted, because the commands were accepted from an empty session. The `session` of the last accepted result is written to the holder as `stored`. That is the object the store holds after the last command, so `canContinue` finds it equal. If a dispatch is rejected the screen dispatches `clear`, stores nothing, and shows `continueWords.saveFailed` in the summary. The screen then shows the result state, keeps `values`, `replay`, `questions` and the empty answer map in its own state, sets the summary to `continueWords.rebuilt`, and moves focus to the result heading.

**Result state**, top to bottom, with the form hidden:

1. The h2 `What my sheet rebuilds to` (`tabIndex` -1, id `continue-result`).
2. Three rows from `weekSheetFigures(session)` of the stored session, as My week sheet draws them: `Usable total` and the end of plan row, each with `ProjectedAmount`, and `First short day` with its text. A partial figure keeps its line.
3. The paragraph `continueWords.prompt`.
4. When `repeatedNames(session)` is not empty, the paragraph `continueWords.repeated(names)`.
5. When `questions` is not empty, the h2 `Costs from before the day I counted`, the paragraph `continueWords.questionsIntro`, and one group for each question, in order (below).
6. `Show my money picture` (primary, to `picture`) and the text button `Change my values`.

**Questions.** Each question is a `StatusChoice` with the id `q:<costId>:<date>`, the legend `<label>, <amount>, due <dayLabel>`, built from the rebuilt session's cost label, the amount text of the question's amount (see Fixed strings) and `dayLabel(plan, date)`. The options are `Paid`, `Still owed` and, only when `dropAllowed`, `Drop it from my plan`. It starts unanswered. Choosing `Still owed` shows a `DayPicker` with the id `q:<costId>:<date>:on`, label `Counts on`, the hint `Leave this at Choose a day and it counts on the day I counted.`, plan days from the counted-on day, other date `A date after the plan ends` with the typed label `Date it counts on`, and its error from `answerError`. Every change to an answer sets it in the answer map, then dispatches `commandsFor(replay.commands, questions, answers)` in order, writes the `session` of the last accepted result to `stored` (and on a rejected dispatch does what Rebuild does: dispatches `clear`, stores nothing, returns to the form state and shows `continueWords.saveFailed` in the summary), and otherwise sets the summary to `continueWords.updated`. The session is rebuilt from the recorded commands each time, so a dropped cost comes back when the answer changes. Answers are held in the screen's state only.

`Change my values` clears the result state and shows the form with the draft as it was. The stored session stays until the next Rebuild. Focus moves to the box `start`.

**After leaving.** Back and Forward remount the screen in the form state with the held draft. A held draft stays when the person goes to another screen and returns. Leaving the document, a restored page and Clear my work empty it.

### Fixed strings, `continue-words.ts`

`continueWords` is an object of strings and these functions: `rest(amount: string)`, `agreedRest(amount: string)`, `repeated(names: readonly string[])`, `paidLegend(installment: Installment, plan: PlanWindow)`, `questionLegend(label: string, amount: string, day: string)`, `lineName(n: number, name: string)`. A test reads every string and every function result. `<amount>` is `formatAmount` of a known amount, and for an amount that is not known it is `amount not known`, as `describeMissing` words it. Strings the Enter and Record screens already own are not repeated here: the screen reads them from there.

| Key | Text |
|---|---|
| `heading` | `Continue my work` |
| `intro1` | `Type the numbered values from the box "To continue on the website" on my sheet. Nothing is saved on this computer.` |
| `intro2` | `If my balances have changed, I type today's day and today's balances from the New value column instead.` |
| `intro3` | `I do not type the time, the source versions or the Check line.` |
| `blocked` | `Continuing from paper replaces the work on this page. Clear my work first.` |
| `planHeading`, `moneyHeading`, `withdrawalsHeading`, `payHeading`, `costsHeading`, `owedHeading`, `requestsHeading`, `actionsHeading` | `Plan dates`, `Money counted`, `Cash I took out of the card`, `Pay I expect`, `Costs I still owe`, `Costs my sheet says are still owed`, `Requests`, `Action summaries` |
| `withdrawalsIntro` | `Line 7 lists a withdrawal that these balances do not include yet. Add one for each line 7 row.` |
| `payIntro` | `Line 8 is expected pay. It is written down and not counted. The plan uses only money I have received.` |
| `costsIntro` | `Add one cost for each line from line 9, in the order on my sheet. A daily cost starts on its first unpaid day.` |
| `owedIntro` | `If a cost line on my sheet says "Still owed", add it here. The day it was due and the day it counts on are two separate boxes.` |
| `requestsIntro` | `If my sheet shows a request, add one block for it here.` |
| `actionsIntro` | `If my sheet lists an action summary, add one for each. A note is never typed here.` |
| `noTimingCost` | `No cost line can have this request yet. It needs a cost of kind Household payment I choose to make, on one day, with an amount.` |
| `noHardshipCost` | `No cost line can have this request yet. It needs a cost of kind Credit card minimum, from the card's issuer, on one day.` |
| `noOwedCost` | `No cost line can be still owed yet. It needs a cost on one day.` |
| `actionsFull` | `Six action summaries are listed. Remove one to add another.` |
| `rebuild` | `Rebuild my figures` |
| `rebuilt` | `My figures are rebuilt from my sheet.` |
| `updated` | `My figures are updated.` |
| `saveFailed` | `This could not be saved. Check the form and try again.` |
| `resultHeading` | `What my sheet rebuilds to` |
| `prompt` | `Compare these figures with the Check line on my sheet. If I typed the printed values unchanged, a difference means I mistyped a value. If I typed today's values, the figures can differ.` |
| `repeated(names)` | `My sheet has more than one line named <names, joined with ", ">. A name repeated in a "does not include" line can be one cost that my sheet split at a day it was paid.` |
| `questionsHeading` | `Costs from before the day I counted` |
| `questionsIntro` | `My sheet does not say these were paid. Say what happened to each one. A cost with no answer stays out of the figures, and the figures say so.` |
| `answerPaid`, `answerOwed`, `answerDrop` | `Paid`, `Still owed`, `Drop it from my plan` |
| `countsHint` | `Leave this at Choose a day and it counts on the day I counted.` |
| `showPicture`, `change` | `Show my money picture`, `Change my values` |
| `lineName(n, name)` | `Line <n>: <name>` |
| `rest(amount)`, `agreedRest(amount)` | `The rest, <amount>, is paid on the later day.`, `The rest, <amount>, is paid on the agreed later day.` |
| `paidLegend(installment, plan)` | `Paid or not: <describeInstallments([installment], plan)>`, for example `Paid or not: $23 on Day 5, Sat Dec 5` |
| `withdrawalLegend`, `owedLegend`, `timingLegend`, `hardshipLegend`, `extraLegend`, `actionLegend` | `Withdrawal`, `Still owed day`, `Request to move a payment`, `Card bill request`, `Fee or catch-up amount`, `Action summary` |
| `questionLegend(label, amount, day)` | `<label>, <amount>, due <day>` |
| `generic` | `This could not be rebuilt. Check this part and try again.` |

### Errors, in the order `continueErrors` returns them

| Field | Message | When |
|---|---|---|
| `start` | `Enter the date for Day 1.` | Line 1 is blank |
| `asOf` | `Choose the day for line 3.` | A plan is valid and no day is chosen. Not reported while Line 1 is blank, because the box is off then |
| `cash` | `Enter the amount for line 4, or choose I don't know.` | The box is blank and "I don't know" is not ticked |
| `card` | `Enter the amount for line 5, or choose I don't know or No card.` | The same for line 5 |
| `cash`, `card` | The four parse messages of `entry-form.ts` (`parseMessage`) | A typed amount fails `parseMoney` |
| `cardAccess` | `Choose what line 6 says.` | The card is not No card and no access is chosen |
| `w:<key>:on` | `Choose the day of the withdrawal.` | No day |
| `w:<key>:cashReceived` | `Enter the cash received.`, the parse messages, `Enter the cash received as an amount above $0.` | Blank, not an amount, or $0 |
| `w:<key>:fee` | `Enter the fee, or choose I don't know.`, the parse messages | Blank, or not an amount |
| `w:<key>:on` | `A withdrawal needs a card. The card line says No card.`, `A withdrawal needs a card that can be used. Card access is not marked Available.` | A withdrawal exists and the card is No card, or the access is not Available |
| `pay:expectedOn`, `pay:usableOn` | `Choose the day, or choose I don't know.` | A pay box is open and the day is not chosen |
| `pay:amount` | `Enter the amount, or choose I don't know.`, the parse messages | Blank or not an amount |
| `c:<key>:label` | `Write what this cost is.` | The label is blank after trimming |
| `c:<key>:amount` | `Enter the amount, or choose I don't know.` | Blank and not "I don't know" |
| `c:<key>:*` | The messages of `costInputOf` | As on Enter |
| `c:<key>:on` | `This date is before Day 1. Choose Day 1 or later.` | A one-day cost with a typed date before Day 1 |
| `s:<key>:cost` | `Choose the cost line.` | No cost chosen |
| `s:<key>:due` | `Choose the day it was due.`, `Choose a day before the day I counted.` | No day, or a day that is not before the counted-on day |
| `s:<key>:on` | `Choose the day it counts on.`, `Enter the date.`, `Enter a real date.`, `Choose the day I counted, or a later day.` | No day, a blank or false typed date, or a day before the counted-on day |
| `s:<key>:due` | `This day is already listed for this cost.` | Two rows name the same cost and the same day |
| `t:<key>:cost` | `Choose the cost line for this request.` | No cost chosen, or the cost no longer qualifies |
| `t:<key>:status` | `Choose the status on my sheet.` | No status |
| `t:<key>:shape`, `:agreedShape` | `Choose how it was proposed.`, `Choose how part of it was agreed.` | Not chosen (the second only for `agreedInPart`) |
| `t:<key>:first`, `:agreedFirst` | `Enter the amount paid on the original day.`, `Enter the agreed amount paid on the original day.`, the parse messages, `Enter an amount above $0.`, `Enter an amount less than the cost.` | Blank, not an amount, $0, or not below the cost's amount |
| `t:<key>:later`, `:agreedLater` | `Choose the later day.`, `Choose the agreed later day.`, `Enter the date.`, `Enter a real date.`, `The later day must be after the cost's day.` | No day, a blank or false typed date, or a day on or before the cost's day |
| `h:cost` | `Choose the cost line for this request.` | As the timing block |
| `h:status` | `Choose the status on my sheet.` | No status |
| `h:proposed` | `Enter the proposed payment, or choose I don't know.`, the parse messages | Blank or not an amount |
| `h:payment` | The parse messages, `Enter the confirmed payment for this status.` | Not an amount, or the status is `[CONFIRMED]` and the box is blank |
| `h:from` | `Choose the day the confirmed payment starts.` | A payment is typed and the day is not chosen |
| `h:through`, `h:on` | `Choose the day, or choose I don't know.`, `Enter the date.`, `Enter a real date.` | The same, for through and confirmed on |
| `h:through` | `The last day is before the first day.` | Both days are real and through is before from |
| `h:x:<key>:amount`, `:on` | `Enter the amount, or choose I don't know.`, the parse messages, `Choose the day, or choose I don't know.`, `Enter the date.`, `Enter a real date.` | As the pay box |
| `act:<key>:*` | The messages of `recordErrors` of ticket 22, with `rec:` replaced by `act:<key>:` | Never the note's |

A typed day (`other`) is checked with `isLocalDate`. A day `other` with empty text is `Enter the date.`.

## I/O and edge cases

Day N is 2026-12-N. Amounts are dollars where a PRD figure is quoted. "Typed" means the boxes of the Fields section, filled with the stated values and nothing else, from the form's starting state (Line 2 at 14 days, a new cost as Everyday, a pay box with the method and the employer answer at I don't know). `typeReturn` is the helper of the Browser section. "The check line" is the text `End of plan, <day>: <figure>. First short day: <text>.` that the sheet's Check row prints. Rows E, Q, F, K, A, L, B and P run in `e2e/paper-return.spec.ts` at 360 by 740, and so do the screen sides of rows R1, R2, R4, R5, R7, R8, R9 and R10. Rows U and R run in `continue-form.test.ts`, row J in `record-form.test.ts`, row M in `return-values.test.ts`, row H in the files named in Target files.

### The PRD states

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | Dana, agreed $37, Day 7 end, typed in a new context. Line 1 2026-12-01; Line 3 `Day 7, Mon Dec 7`; cash 32; card 38; access Available. Pay: day `Another date` 2026-12-15, amount I don't know, usable day I don't know, confirmed No. Costs: Food 6, every day, first `Day 8, Tue Dec 8` through plan end, Cash or card; Bus 4, every day, first `Day 8, Tue Dec 8` through plan end, Cash only; Family contribution 60, one day `Day 5, Sat Dec 5`, Cash only, kind Household payment I choose to make. Request: cost `Line 11: Family contribution`, status `[AGREED IN FULL] They agreed to what I asked`, shape split, first part 23, later `A date after the plan ends` 2026-12-15, the first installment Paid | Rebuild is accepted. The summary reads `My figures are rebuilt from my sheet.` Rows: `Usable total` `$70`, `End of plan, Day 14, Mon Dec 14` `$0`, `First short day` `none inside this plan`. The prompt shows. The plan end stays Day 14, Mon Dec 14. The rest line read `The rest, $37, is paid on the later day.` before Rebuild. The field entries counted are 32: Line 1, Line 3, cash, card, access (5); pay day, pay date, amount, usable day, confirmed (5); Food label, amount, when, first day, can be paid by (5); Bus (5); Family label, amount, day, can be paid by, kind (5); request cost, status, shape, first part, later option, later date, paid mark (7). Line 2, the pay method, the paid-from choice and the kind of Food and Bus are left at their starting values and are not counted. `artifacts/return-entry-count.txt` reads `Dana agreed $37 return, Continue my work: 32 field entries` |
| E1b | E1, then `Show my money picture`, `My week sheet`, `Preview and print` | The picture's end figure reads `$0`. The preview's cost lines are 9 Food, 10 Bus, 11 Family contribution, and line 12 is `Request for line 11, Family contribution` with the value `Status: [AGREED IN FULL]; Proposed: $23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026; In effect: $23 on Day 5, Sat Dec 5 (paid); $37 on Tue Dec 15, 2026 (not paid)`. Line 3 reads `Day 7, Mon Dec 7`, line 4 `$32`, line 5 `$38`, line 6 `Available`, line 7 `None`. The Check row reads `End of plan, Day 14, Mon Dec 14: $0. First short day: none inside this plan.` The section `Owed after the plan ends` lists `Family contribution` with `$37 on Tue Dec 15, 2026`. Day 7 in the day table is `$70`, Day 8 `$60`, Day 14 `$0`. A PDF is written (P1) |
| E1c | The printed block of E1b typed again in a second browser context (a new context, no shared storage), as in E1 | The two contexts show the same three rows, and the second context's Check row after Preview and print equals the first's word for word. The context's storage is empty before typing and no request is made other than the document and its assets (E7) |
| E2 | Dana, agreed $37, mid-day Day 7: E1 with cash 36 and Bus first day `Day 7, Mon Dec 7` | `Usable total` `$74`. Only the $4 bus is subtracted on Day 7, so Day 7 end is $70 (7,400 − 400), and Days 8 to 14 take $10 each. `End of plan` `$0`, `First short day` `none inside this plan`. The reprinted day table reads Day 7 `$70`, Day 8 `$60`, Day 14 `$0`. The Check row equals E1's |
| E3 | Renee, confirmed $15 payment, Day 9 return. Line 1 2026-12-01; Line 3 `Day 9, Wed Dec 9`; cash 45; card No card (access hidden). No pay. Costs: Essentials 10, every day, first `Day 10, Thu Dec 10` through plan end, Cash only; Credit card minimum 40, one day `Day 9, Wed Dec 9`, Cash only, kind Credit card minimum, bill from `The card's issuer`. Card bill: cost `Line 10: Credit card minimum`, status `[CONFIRMED]`, proposed 15, confirmed payment 15, from `Day 9, Wed Dec 9`, through `Day 9, Wed Dec 9`, confirmed on `Day 2, Wed Dec 2`, Paid, no extras, no unanswered question ticked | `Usable total` `$45`. Only $50 is subtracted, for Days 10 to 14: Day 10 end $35, Day 11 $25, Day 12 $15, Day 13 $5, Day 14 −$5. Neither Day 9 minimum is charged again. `End of plan, Day 14, Mon Dec 14` `−$5 short`. `First short day` `Day 14, Mon Dec 14, −$5 short`. The reprinted line 11 is `Card bill request for line 10, Credit card minimum`, and its value holds `Status: [CONFIRMED]` and `Confirmed payment, and paid or not: $15 (paid)`. The Check row is `End of plan, Day 14, Mon Dec 14: −$5 short. First short day: Day 14, Mon Dec 14, −$5 short.` |
| E4 | Renee's pending sheet typed unchanged from Day 1. Line 3 `Day 1, Tue Dec 1`; cash 150; No card. Costs: Essentials 10, every day, first `Day 1, Tue Dec 1`, Cash only; Credit card minimum 40 on `Day 9, Wed Dec 9` as in E3. Card bill: status `[PENDING]`, proposed 15, no confirmed payment, Not paid | `Usable total` `$150`. Day 9 end $20 (150 − 9 × 10 − 40), Day 11 end $0, Day 13 end −$20, Day 14 end −$30. `End of plan` `−$30 short`. `First short day` `Day 12, Sat Dec 12, −$10 short`. The reprinted day table reads Day 9 `$20`, Day 13 `−$20 short`, Day 14 `−$30 short`. Line 11 of the reprint, `Card bill request for line 10, Credit card minimum`, holds `Status: [PENDING]` and `Confirmed payment, and paid or not: None (not paid)`, and no `[CONFIRMED]` appears |
| E5 | Renee's confirmed sheet typed unchanged from Day 1: E4 with status `[CONFIRMED]`, confirmed payment 15, from `Day 9, Wed Dec 9`, through `Day 9, Wed Dec 9`, confirmed on `Day 2, Wed Dec 2`, Not paid | Day 9 end $45 (150 − 90 − 15), Day 13 end $5, Day 14 end −$5. `End of plan` `−$5 short`. `First short day` `Day 14, Mon Dec 14, −$5 short`. Line 11 of the reprint holds `Status: [CONFIRMED]` and `Confirmed payment, and paid or not: $15 (not paid)` |
| E6 | A sheet whose card access line reads unknown. Line 1 2026-12-01; Line 3 `Day 7, Mon Dec 7`; cash 32; card 38; access `I don't know`. Costs: Food 6 and Bus 4 as in E1. No pay, no request | `Usable total` `$32` with the line `does not include: card money, access not confirmed`. Day 8 end $22, Day 11 end −$8, Day 14 end −$38. `End of plan` `−$38 short` with the same line. `First short day` `Day 11, Fri Dec 11, −$8 short (does not include: card money, access not confirmed)`. The result is partial and names card money as not included |
| E7 | A new browser context before typing, and through E1 | `localStorage`, `sessionStorage`, cookies and IndexedDB are empty. The screen has no file input. The guard sees no request but the document and its assets. The forecast is rebuilt from typed values alone: after E1, `Change my values`, Line 4 changed from 32 to 33 and Rebuild pressed again, `Usable total` reads `$71` |
| E8 | Today's values on Renee's pending sheet. E4 with Line 3 `Day 9, Wed Dec 9`, cash 55, Essentials first day `Day 10, Thu Dec 10` | `Usable total` `$55`. Day 9 end $15 (55 − 40), Day 10 $5, Day 11 −$5, Day 14 −$35. `End of plan` `−$35 short`. `First short day` `Day 11, Fri Dec 11, −$5 short`. The figures differ from E4's, and the prompt is the same fixed paragraph, which names both cases |
| E9 | Three sheets, each Line 1 2026-12-01, Line 3 `Day 1, Tue Dec 1`, cash 0, card 50, no costs, with line 6 Available, Not available, I don't know in turn | Available: `Usable total` `$50`, end `$50`, `First short day` `none inside this plan`, line 6 reprinted `Available`. Not available: `$0` complete, end `$0`, line 6 `Not available` (AC11: with $0 cash and $50 on an unavailable card the usable total is $0). I don't know: `$0` with the line `does not include: card money, access not confirmed`, end `$0` with the same line, `First short day` `none shows yet, and these figures leave something out`, line 6 `I don't know`. The flag is kept as typed in all three |
| E10 | The Not available sheet of E9, then in a new context today's values: Line 3 `Day 1, Tue Dec 1`, cash 50, card 0, access Available | `Usable total` `$50`, counted once and not as $100. The first context's sheet is unchanged |
| E11 | Dana, agreed $37, Day 7 end, with Line 2 `21 days` and the later day picked as `Day 15, Tue Dec 15` from the list | `Usable total` `$70`. The plan end shown below Line 2 reads `Plan end: Day 21, Mon Dec 21`. Day 7 end $70. Days 8 to 14 take $10 each, so Day 14 end is $0. Day 15 takes $10 and the $37 together, so Day 15 end is −$47 (0 − 10 − 37). Days 16 to 21 take $10 each, so Day 21 end is −$107 (70 − 14 × 10 − 37). `End of plan, Day 21, Mon Dec 21` `−$107 short`. `First short day` `Day 15, Tue Dec 15, −$47 short`. No amount is owed later, because Day 15 is inside the plan |
| E12 | A sheet whose Food line was split at a paid day. Line 1 2026-12-01; Line 3 `Day 1, Tue Dec 1`; cash 100; No card. Costs: Food, I don't know, every day, first `Day 1, Tue Dec 1`, last `Day 2, Wed Dec 2`, Cash only; Food, I don't know, every day, first `Day 4, Fri Dec 4` through plan end, Cash only | The result is partial. `End of plan` reads `$100` with the line `does not include: Food, amount not known; Food, amount not known`. `First short day` `none shows yet, and these figures leave something out`. The note `My sheet has more than one line named Food. A name repeated in a "does not include" line can be one cost that my sheet split at a day it was paid.` shows. The comparison rule (Readings 12): the two figures match when the sheet names Food once and the rebuild names it twice, because the rebuild holds two cost lines |

E12's figure: the $100 in cash is complete, and an unknown cost amount subtracts nothing, so the end figure is $100. Each of the two lines is its own cost, so each is named in the "does not include" line.

### The costs asked about

| Row | Input or state | Expected outcome |
|---|---|---|
| Q1 | Dana's first sheet at Day 7 values: E1's Line 1 to 6 and pay, Food and Bus as in E1, and Contact 15 one day `Day 1, Tue Dec 1` Cash or card, Family contribution 60 one day `Day 5, Sat Dec 5` Cash only kind Household payment I choose to make. No request | The result shows the h2 `Costs from before the day I counted` and two groups, `Contact, $15, due Day 1, Tue Dec 1` and `Family contribution, $60, due Day 5, Sat Dec 5`, each with `Paid`, `Still owed` and `Drop it from my plan`, unanswered. `Usable total` `$70`. `End of plan` `$0` with the line `does not include: Contact, due before the count, not marked paid or still owed; Family contribution, due before the count, not marked paid or still owed`. `First short day` `none shows yet, and these figures leave something out`. The result is partial |
| Q2 | Q1, Contact Paid, Family Paid | `End of plan` `$0` with no line, `First short day` `none inside this plan`. No question group is left unanswered. The reprinted sheet lists Food, Bus and, as paid, no one-time cost |
| Q3 | Q1, Contact Paid, Family `Still owed` with Counts on left at Choose a day | Family counts on Day 7, the day I counted: Day 7 end $10 (70 − 60), Day 8 $0, Day 9 −$10, Day 14 −$60. `End of plan` `−$60 short`. `First short day` `Day 9, Wed Dec 9, −$10 short`. The reprinted cost line for Family reads `...; Still owed: Day 5, Sat Dec 5, counts on Day 7, Mon Dec 7` |
| Q4 | Q3 with Counts on `Day 10, Thu Dec 10` | Day 9 end $50, Day 10 end −$20 (40 − 60), Day 14 end −$60. `First short day` `Day 10, Thu Dec 10, −$20 short`. `End of plan` `−$60 short` |
| Q5 | Q3 with Counts on `A date after the plan ends` 2026-12-20 | `End of plan` `$0`, `First short day` `none inside this plan`. The reprinted section `Owed after the plan ends` lists `Family contribution` `$60 on Sun Dec 20, 2026`. The $60 is not in the end figure |
| Q6 | Q1, Contact Paid, Family `Drop it from my plan` | `End of plan` `$0`, `First short day` `none inside this plan`. The reprinted costs hold Food and Bus only. Changing the answer to Paid brings the cost back, then Drop again removes it: the answers rebuild the session each time |
| Q7 | Q1, Contact Paid, Family left unanswered | `End of plan` `$0` with the line `does not include: Family contribution, due before the count, not marked paid or still owed`. The reprinted Check row reads `End of plan, Day 14, Mon Dec 14: $0 (does not include: Family contribution, due before the count, not marked paid or still owed). First short day: none shows yet, and these figures leave something out.` |
| Q8 | E1 with the first installment left at Not paid | One group, `Family contribution, $23, due Day 5, Sat Dec 5`, with `Paid` and `Still owed` and no Drop option (it has a request). `Still owed` at the day I counted: $23 counts on Day 7, Day 7 end $47, Day 12 end −$3, Day 14 end −$23. `First short day` `Day 12, Sat Dec 12, −$3 short`. `End of plan` `−$23 short`. `$37` stays owed later on Day 15 |
| Q9 | Q8, Paid | `End of plan` `$0`, as E1 |
| Q10 | Renee's E4 with the minimum on `Day 9, Wed Dec 9` and Line 3 `Day 9, Wed Dec 9` | No group: a cost dated on the counted-on day is not before it. The minimum applies on Day 9 |

### Errors and the form's rules

| Row | Input or state | Expected outcome |
|---|---|---|
| R1 | Rebuild my figures on the empty form | Nothing is stored. Four errors beside their boxes, in order: `Enter the date for Day 1.` on Line 1, `Enter the amount for line 4, or choose I don't know.`, `Enter the amount for line 5, or choose I don't know or No card.`, `Choose what line 6 says.`. The summary reads `4 things to fix. Nothing was saved yet.` Focus is on Line 1. No error is reported for line 3 while Line 1 is blank. The state `continue/error` passes the accessibility fixture. Unit rows cover each message |
| R2 | Line 1 filled, Rebuild again | Four errors: `Choose the day for line 3.` replaces the Line 1 error, and the three amount and access errors stay. The summary reads `4 things to fix. Nothing was saved yet.` Focus goes to the Line 3 box |
| R3 | Line 4 typed `abc`, line 5 `1.234`, a cost amount `-5` | `Enter an amount in dollars, such as 12 or 12.50.`, `Use no more than two digits after the point.`, `Enter an amount of $0 or more.`, each beside its box |
| R4 | A request block on Line 11, then the Family contribution cost row removed, then Rebuild | The block stays. `Choose the cost line for this request.` shows in its cost group, and focus moves to the block's remove button because the group has no option. After the cost is added again and chosen, Rebuild is accepted |
| R5 | A timing block added with nothing chosen, then with the cost chosen, then with the status `[AGREED IN PART]` and shape split chosen | First Rebuild: one error for the block, `Choose the cost line for this request.`, because the other boxes are hidden until a cost is chosen. With the cost chosen: `Choose the status on my sheet.` and `Choose how it was proposed.`. With the status and the shape chosen and nothing else: `Enter the amount paid on the original day.`, `Choose the later day.`, `Choose how part of it was agreed.`. With the agreed shape split chosen: `Enter the agreed amount paid on the original day.`, `Choose the agreed later day.` Each error is beside its box, in screen order |
| R6 | A split first part of 0, of 60 and of 61 on a $60 cost; a later day equal to the cost's day | `Enter an amount above $0.`, `Enter an amount less than the cost.`, `Enter an amount less than the cost.`, `The later day must be after the cost's day.` No `timingTotalMismatch` can come from `apply`, because the rest is derived |
| R7 | A card bill block: status `[CONFIRMED]` with the confirmed payment blank; a payment typed with from left at Choose a day; through before from | `Enter the confirmed payment for this status.` on `h:payment`; `Choose the day the confirmed payment starts.` on `h:from`; `The last day is before the first day.` on `h:through`. The three day boxes show only while the payment has text, and blanking it sets them back to Choose a day |
| R8 | A still owed row for a cost whose date is 2026-12-05, with due `Day 9`, counted on `Day 7`, and with on `Day 6` typed as a date | `Choose a day before the day I counted.`, then `Choose the day I counted, or a later day.` |
| R9 | A withdrawal row, then the card set to No card, then set back with access Not available | `A withdrawal needs a card. The card line says No card.`, then `A withdrawal needs a card that can be used. Card access is not marked Available.`, each on the withdrawal's day box |
| R10 | Line 1 2026-12-01, Line 3 `Day 9, Wed Dec 9`, then Line 1 changed to 2026-12-20 | Line 3 returns to Choose a day. A cost day `Day 5` picked before is cleared the same way. A typed date is kept |
| R11 | Two still owed rows name the same cost and the same due day | `This day is already listed for this cost.` on the second row's due box |
| R12 | `mapReturnErrors` on each row of the mapping table, with a literal `ReturnError` | The field and message of the table, word for word. A kind not in the table gives the `generic` message on the first field of its owner |
| R13 | `continueErrors` on one draft for each row of the Errors table that R1 to R11 do not reach (one draft per row, built from E1's draft by changing only the boxes that row names) | Exactly one error, with that row's field and message, word for word, and no other. The rows with two or more messages get one draft for each message |

### The draft, the store and the leave rules

| Row | Input or state | Expected outcome |
|---|---|---|
| F1 | Type Line 1, Line 4 and a cost, press Back to Start, then Continue my work again | The boxes hold what was typed. Nothing was stored: the foot offers no `Clear my work` |
| F2 | The same typing, then a `pagehide` and a restoring `pageshow` | Start shows with an empty session. Continue my work opens an empty form |
| F3 | Typed values, unreviewed, then a dispatched `beforeunload` | It is not default-prevented. After a Rebuild it is |
| F4 | The Dana example loaded, then Continue my work from Start | The heading, the line `Continuing from paper replaces the work on this page. Clear my work first.`, the buttons `Clear my work` and `Back to start`, and no form. `Clear my work` opens the Clear screen. The state `continue/fictional` passes the accessibility fixture |
| F5 | E1 rebuilt, then Back to Start, then Continue my work | The form opens with the draft. Rebuild again is accepted and leaves one set of costs (the picture's cost lines are still three) |
| F6 | E1 rebuilt, then the Enter screen is opened and a cost's label is changed and reviewed, then Continue my work | The blocked state shows, because the session is no longer the one stored |
| F7 | Q1 with a Paid answer, then `Change my values`, then Rebuild | The form shows the typed values. After Rebuild the questions are back unanswered, and the figures are Q1's first state |
| F8 | After E1 rebuilt, press `Show my money picture`, then `My week sheet` | Both open, with the end figure `$0` on the picture and the three rows of the sheet screen |
| F9 | E1 rebuilt, `Change my values`, then the foot's `Clear my work` and `Clear my work now`, then Start and Continue my work | The Clear screen offers to clear. After it the session is empty and Continue my work opens an empty form: the held draft was dropped with the session |

### The keyboard, accessibility and print

| Row | Input or state | Expected outcome |
|---|---|---|
| K1 | The empty form at 360 by 740. Tab from the top. Chromium counts a date box's parts as one stop | The stops are exactly: `Line 1: Plan start, Day 1`, `14 days`, `Amount in dollars`, `I don't know`, `Amount in dollars`, `I don't know`, `No card`, `Available`, `Add a withdrawal`, `Add pay I expect`, `Add a cost`, `Add a still owed day`, `Add a request to move a payment`, `Add a card bill request`, `Add an action summary`, `Rebuild my figures`, `Back to start`, `Blank sheet to print`, `About and limits`. Every stop shows a focus ring. The Line 3 box is not a stop while it is off. WebKit uses Alt+Tab |
| K2 | E1 rebuilt, the result state | The stops are exactly: `Show my money picture`, `Change my values`, `Clear my work`, `Blank sheet to print`, `About and limits` |
| K3 | Q1 rebuilt, the result state | The stops are exactly: `Paid` (first group), `Paid` (second group), `Show my money picture`, `Change my values`, `Clear my work`, `Blank sheet to print`, `About and limits`. Arrow keys move inside a group |
| A1 | The states at 320px, 1280px and 200 percent text | `continue/empty` (the empty form), `continue/error` (R1), `continue/filled` (E1's result), `continue/partial` (Q1's result with its questions), `continue/fictional` (F4). Zero axe violations, no sideways scroll, every control at least 44 by 44 |
| A2 | Every typed box of the filled form | Autocomplete is off and spellcheck is off on each. The five money boxes of E1 are `inputmode="decimal"`. No box is of type file |
| P1 | E1's reprint as a Letter PDF in Chromium with the boxes as the screen starts them (the box `Requests and their terms` starts ticked because the session holds a request), written to `artifacts/paper-return/e1-dana-day7-reprint.pdf`; then the same reprint with `Requests and their terms` unticked, written to `artifacts/paper-return/e1-dana-day7-reprint-no-requests.pdf` | At most 5 pages for the first, the cap the owner approved for Dana's default boxes plus the requests box, and at most 4 for the second, the cap of ticket 23. The Day 7 sheet has 8 day rows, so it is no longer than Dana's first sheet. Row E2's reprint with the same two settings is held to the same two caps, and row E3's reprint with the box ticked is at most 5. No other combination of boxes is printed or asserted here. Changed 2026-12-03 by the owner ("Accept 6 and 5 for now"): the built reprint measured 6 pages with the requests box and 5 without, so the caps are 6 and 5. Shortening the sheet is on the owner's later list |
| L1 | After E1 rebuilt, open `Enter money and costs` | The plan box shows the fixed dates and not the Day 1 box. A rebuilt session starts with Day 1 locked |
| L2 | The E1 form with its three cost rows closed (`Close this cost` on each) | The closed rows read `Line 9: Food`, `Line 10: Bus` and `Line 11: Family contribution`, and a request's cost group offers `Line 11: Family contribution`. On the Enter screen a closed row still reads its name alone (the `enter-costs` suite passes unchanged) |
| B1 | Start at 360 by 740 with the screens of this ticket built | The button `Continue my work` is shown and opens the heading `Continue my work`, with focus on it. Its place in the list follows the order of `startEntries` |

### The pure functions

| Row | Input or state | Expected outcome |
|---|---|---|
| U1 | `newContinueDraft()` | The literal of the Contracts section |
| U2 | `returnValuesOf` of the E1 draft | Deep-equals: `planStart` 2026-12-01, `planLength` 14, `countedOn` 2026-12-07, `countedTime` null, `cash` known 3200, `card` known 3800, `cardAccess` `available`, `withdrawals` `[]`, `income` `{ amount: unknown, expectedOn: known 2026-12-15, usableOn: unknown, method: unknown, confirmed: no }`, `costs` of three lines (9 Food known 600, daily first 2026-12-08 last `planEnd`, `either`, `unassigned`, `everyday`, `notApplicable`; 10 Bus known 400, daily first 2026-12-08 `planEnd`, `cash`, `cash`, `everyday`, `notApplicable`; 11 Family contribution known 6000, once 2026-12-05, `cash`, `cash`, `voluntaryHousehold`, `notApplicable`), and `timingRequests` `[{ line: 11, status: 'agreedInFull', proposed: [{ on: 2026-12-05, cents: 2300 }, { on: 2026-12-15, cents: 3700 }], inEffect: [{ on: 2026-12-05, cents: 2300, paid: true }, { on: 2026-12-15, cents: 3700, paid: false }] }]`. It equals ticket 16's row T1 values |
| U3 | The E2 draft | As U2 with `cash` known 3600 and the Bus line's daily `first` 2026-12-07 |
| U4 | The E3 draft | `cash` known 4500, `card` `notApplicable`, `cardAccess` null, `income` null, two cost lines (9 Essentials known 1000 daily first 2026-12-10 `planEnd` cash cash everyday; 10 Credit card minimum known 4000 once 2026-12-09 cash cash `currentCardMinimum` `original`), `hardshipRequest` `{ line: 10, status: 'confirmedEffective', proposed: known 1500, confirmed: { confirmedOn: known 2026-12-02, from: 2026-12-09, through: known 2026-12-09, payment: 1500 }, paid: true, extras: [], unknownTerms: [] }`, and no `timingRequests` key |
| U5 | The E4 and E5 drafts | E4: `confirmed` null, `paid` false, status `pending`. E5: `confirmed` as U4, `paid` false, status `confirmedEffective` |
| U6 | The Q3 draft with a still owed row `{ cost: Family, due: 2026-12-05, on: 2026-12-07 }` as a sheet that prints it | The Family cost line carries `stillOwed: [{ date: '2026-12-05', on: '2026-12-07' }]`. A cost with no row has no `stillOwed` key. Two rows on one cost are sorted by `date` |
| U7 | Two action blocks | `actionSummaries` has two entries with `line` `next` and `next + 1`, where `next` is `returnLineNumbers(values).next`, each equal to `actionInputOf` of its record without `note`. With no request block `next` is `9 + costs.length`. With one timing block it is one more, and with a timing block and a card bill block it is two more |
| U8 | A split with first 23 of 60 and later 2026-12-15, and a move to 2026-12-15 | `proposed` `[{2026-12-05, 2300}, {2026-12-15, 3700}]`, then `[{2026-12-15, 6000}]`. For status `asked` `inEffect` is `[{ 2026-12-05, 6000, paid: <mark> }]`. For `agreedInPart` with a split of 40 the list is `[{2026-12-05, 4000}, {2026-12-15, 2000}]` |
| U9 | `setContinuePlan` with a pick of `Day 9` and a typed date, then a start of 2026-12-20, then back to 2026-12-01 with 21 days and a pick of `Day 17` then 14 days | The pick outside the plan becomes `none` and the typed date stays. The `Day 17` pick becomes `none` at 14 days |
| U10 | `removeCostRow` on a cost two blocks name; `changeCostRow` changing the amount, then the date, then the kind | The blocks keep their rows with `costKey` null and cleared boxes. The amount change clears `first` and `agreedFirst`. The date change clears `later`, `agreedLater` and still owed `due`. A kind change that makes the cost ineligible nulls `costKey` |
| U11 | `eligibleTiming`, `eligibleHardship` and `eligibleOwed` on the E1 and E3 drafts | E1: timing `[{ key, line: 11, label: 'Family contribution' }]`, owed the same, hardship `[]`. E3: hardship `[{ line: 10, label: 'Credit card minimum' }]`, timing `[]`. A cost named by another timing block is left out for a different block and kept for its own |
| U12 | `nextKey` with `[]`, `['t1', 't3']`, `['t2', 'x9']` for `t` | `t1`, `t4`, `t3` |
| U13 | `commandsFor` on E1's commands and Q1's two questions with answers paid and drop, and one with `stillOwed` on a typed 2026-12-20 | `[{ type: 'clear' }, ...commands, { type: 'answerPast', ... }]` in question order, with the answers `{ kind: 'paid' }`, `{ kind: 'drop' }`, `{ kind: 'stillOwed', on: '2026-12-20' }`. A question with no answer adds none. A typed date that is empty or false adds none |
| U14 | `answerError` for a typed `` (empty), `2026-02-30`, `2026-12-06` and `2026-12-07` against `asOf` 2026-12-07, and for `paid` | `null`, `Enter a real date.`, `Choose the day I counted, or a later day.`, `null`, `null` |
| U15 | `repeatedNames` on the E12 session, and on E1 | `['Food']`, then `[]`. Labels `food` and ` Food ` count as one name |
| U16 | The static check over `continueWords` and every message of the Errors section | No string is empty. Each string, and each function result with sample arguments, passes every pattern of `bannedPhrases` |

### The recording twin, the holder and the guard

| Row | Input or state | Expected outcome |
|---|---|---|
| M1 | `replayReturnValues(v).result` and `fromReturnValues(v)` for the return values of every fixture session and of the E1, E3 and Q3 drafts | Deep-equal for each |
| M2 | Replay `commands` from `emptySession` through `apply` for the same values | Every step is ok, and the last session deep-equals `result.session`. The first command is `setPlan` and the last is `lockDayOne` |
| M3 | `replayReturnValues` with a cost line whose label is empty | `result.ok` is false with the error of line 9, and `commands` is `[]` |
| M4 | The values passed in are frozen | Nothing throws and nothing changes |
| M5 | The Q3 values (a `stillOwed` entry), and a values object with an action summary | The recorded list holds the `answerPast` and `addAction` commands, in the order the function sent them |
| H1 | `createContinueHolder()`, then write, read, `holds`, drop | `read` is null and `holds` is false at first. After `write`, `read` returns the slot and `holds` is true. After `drop`, both are as at first |
| H2 | The leave handlers of ticket 10 given `useDropEntryDraft`'s function after the continue slot was written | `pagehide`, and a persisted `pageshow`, leave the slot empty, as row DW5 of `memory.test.ts` (`dropWork` with the continue holder written leaves it empty) |
| H3 | `holdsWork(emptySession, null, true)` and `holdsWork(emptySession, null, false)` as `clear.tsx` calls it with `continueDraft.holds()` | `true`, then `false` |
| H4 | `canContinue(emptySession, null)`, with a Dana example, and with a non-empty session and a slot whose `stored` is another object | `true`, `false`, `false` |
| H5 | `canContinue(s, { draft, stored: s })` for a non-empty `s` | `true` |
| H6 | The same slot with a session produced by one more command | `false`, because the object differs |
| J1 | `actionInputOf` of a valid draft, and the `action` that `submitRecord` puts in its command for the same draft | Deep-equal, with the note exactly as typed in both (`apply` trims it later) |
| J2 | `actionInputOf` of a draft with a typed note | The input holds the note. `returnValuesOf` leaves it out of every `ReturnAction` |

### The seeded journey and the checks

| Row | Input or state | Expected outcome |
|---|---|---|
| Z27 | The seeded journey of the `privacy-guard` suite with the Seeds section's steps added | The guard reports no problem after each step. The preview text holds the seeds of the sheet's boxes. No storage, address, `history.state`, title, console message or request holds a seed in any form the guard searches. Row G28's list gains the entries of the Seeds section |
| X1 | `vp run check` | Passes, with the static bans. Nothing this ticket adds reads a clock beyond `todayLocal()`, storage, the address or the console |
| X2 | `git diff --name-only` for the ticket | Lists only the files under Target files |
| X3 | The suites named in the acceptance list | Pass with no expected value edited, apart from the `start` lists, row B1 of `card-guide` and the `resolve-entry` registry row |
| X4 | `Subject` and `emptySubject` in `src/ui/shell/memory.tsx` | Unchanged by this ticket. The screen's draft lives only in the continue holder |

## Browser support, `e2e/support/typed-continue.ts`

```ts
export type ReturnSpec = {
  start: string // '2026-12-01'
  length?: '21 days' // left out means the starting 14 days
  countedOn: string // a Day list label, for example 'Day 7, Mon Dec 7'
  cash: string // dollars, or 'unknown'
  card: string // dollars, 'unknown' or 'none' for No card
  access?: 'Available' | 'Not available' | "I don't know"
  pay?: true // typed as typePay types it
  costs: CostSpec[] // the CostSpec of typed-dana.ts
  owed?: { cost: string; due: string; on?: string }[]
  timing?: { cost: string; status: string; shape: 'split' | 'move'; first?: string; later: { day?: string; after?: string }; paid: boolean[] }[]
  hardship?: { cost: string; status: string; proposed: string; payment?: string; from?: string; through?: string; on?: string; paid?: boolean }
}
export async function typeReturn(page: Page, c: EntryCounter, spec: ReturnSpec): Promise<void>
export const returnLinesOf: (page: Page) => Promise<{ number: string; label: string; value: string }[]>
```

`typeReturn` reuses `typePay` and `addCost` of `typed-dana.ts`, which work because the pay box and the cost rows have the same labels as on Enter. It counts each value with the `entryCounter`, as `typed-dana.ts` does: `fill`, `select`, `check` and `tally`. The specs of rows E1 to E12 and Q1 are exported as constants with the row's id.

`paper-return` fixes the clock at 2026-12-01 noon, stubs `window.print`, and for each state: opens Start, presses `Continue my work`, calls `typeReturn`, presses `Rebuild my figures`, asserts the rows of the result state, presses `Show my money picture`, opens `My week sheet` and `Preview and print`, reads `returnLinesOf` and the Check row, and then repeats the typing in a second context made with `browser.newContext()`. It compares the second context's rows with the first's. Row E1 also writes `writeReturnCount(counter)` and asserts `counter.count` is 32 and at most 40.

## Seeds

The seeded journey presses `Clear my work` in the foot and accepts, presses `Back to start`, then `Continue my work`. The session is empty then, so the form shows. It types these, one for each amount and label box the screen adds, and adds each to `e2e/seeds.ts` as an `amount` or a `text` seed. The values have at least five digits as cents, so a short number cannot match them by chance.

| Box | Seed |
|---|---|
| Line 4: Cash | `905.31` |
| Line 5: Card | `614.28` |
| Withdrawal, Cash I received | `473.19` |
| Withdrawal, Fee | `106.43` |
| Pay, Amount | `781.56` |
| Cost 1, What it is | `SEED-LABEL-ZM3` |
| Cost 1, Amount | `429.74` |
| Cost 2, What it is | `SEED-LABEL-ZN8` |
| Cost 2, Amount | `345.67` |
| Request, Amount paid on the original day | `158.36` |
| Card bill, Proposed payment | `207.45` |
| Card bill, Confirmed payment | `164.92` |
| Card bill, Amount of the fee or catch-up | `112.78` |

Steps, each inside `guard.step`: type Line 1 `2026-12-01`, pick Line 3 `Day 1`, type the cash and card seeds and choose Available (step `type the balances`); add a withdrawal, pick its day, type its two seeds; add pay and type its amount seed; add cost 1 (one day `Day 1`, Cash only, kind Household payment I choose to make) and cost 2 (one day `Day 3`, Cash only, kind Credit card minimum, bill from The card's issuer) and type their label and amount seeds (step `type the costs`); add a request on cost 1 (status `[PENDING]`, split, the request seed, later day the second plan day), and a card bill request on cost 2 (status `[CONFIRMED]`, the proposed seed, the confirmed seed, from, through and confirmed on the first plan days, one fee with its seed and a picked day) (step `type the requests`); press `Rebuild my figures` (step `rebuild`); check `a11y.check('continue/filled')`; press `Show my money picture`, open `My week sheet`, tick every section and open the preview, and check the preview text for the seeds that a sheet prints; press `Back` to the picture. The guard reports no problem after each step, and the address stays the origin throughout. Row G28's expected list of seed forms gains one entry for each seed of the table, in the order of the table, in the forms `seedForms` returns.

## Left to later tickets

- Ticket 28 builds Update from today on ticket 26's rules, makes a same-day update ask before replacing, and changes the `Confirm card access again` target of ticket 22. It owns the page count of a sheet printed after an update. The Dec 7 shrink, which merges this screen with ticket 28's as sketch w3 shows, is not applied here (Readings 14).
- Ticket 24 measures the page counts of combinations of added boxes, which no owner decision caps, and reports them to the owner. Nothing here asserts them.
- Ticket 29 owns the `stale-and-withdrawn` cases. A re-entered action summary that names a route closed to new use is kept by `addAction` and shown on the Record screen with its notice. This screen offers closed routes no more than the Record screen does, through `routeOptions`.
- Ticket 30 meets several repeated accessible names on this screen (`Amount in dollars`, `I don't know`, `Paid`, `Not paid`, `Change <name>`) and records the keyboard-only journey of the three core paths, of which this screen is the third. Rows K1 to K3 are this ticket's own stop lists.
- Ticket 31 checks that the typed boxes and the holder are wired to the real draft slot, and that a build number cannot match a seed. The seeds above have long cents forms for that reason.
- Ticket 35 records the real field-entry count (32 on this ticket's form), the owner's reading of every fixed string above, and the checks no browser can make: VoiceOver in Safari, a real phone, 200 percent zoom, leaving and returning in Safari and on a phone, and a sheet on real paper with its numbers typed back in.

## Readings

The spec, the PRD, `DESIGN.md` and the owner's decisions do not settle these. The ticket is built on the default, and the owner can confirm or change each one.

| # | Reading | Default taken |
|---|---|---|
| 1 | How the rebuilt session reaches the store | No new command. `replayReturnValues` is the recording twin of `fromReturnValues`. The screen dispatches `clear` and then the recorded commands, so the store changes only through `apply` and ids are the ones the rebuild gave. A command that adopted a whole session would let any caller set any state |
| 2 | Where Day 1 and the plan length start | Line 1 starts blank, because the sheet's Day 1 is a past date and today's date would be wrong by default. Line 2 starts at 14 days as on Enter, with the plan end shown below it so a 21 day sheet is seen. Both are required lines |
| 3 | Blank boxes | A value on paper is a value or "I don't know", so a blank cash, card, cost amount, withdrawal fee, pay amount or proposed payment is an error, not "not entered". The method and the employer answer on the pay box start at I don't know, as on Enter |
| 4 | Where the still owed days go | In their own section, as two boxes for each entry, never inside the cost row and never parsed from the cost line's words. A cost row has no stillOwed field, so the Enter cost rows are reused unchanged |
| 5 | Which costs can have a request block | A timing request: a one-day cost of kind Household payment I choose to make with a known amount and day, one block for each cost. A card bill request: a one-time cost of kind Credit card minimum from the card's issuer, with a day or with no day, one block in all. The first part is typed and the rest is shown, as ticket 17's screen does, so a total can never be wrong |
| 6 | Paid marks | A group of Paid or Not paid for each installment in effect, starting at Not paid. For a request that has not been agreed the one installment in effect is the original. The card bill's mark is for the cost's one day |
| 7 | Confirmed terms of a card bill | The three days show once a payment is typed, and go back to Choose a day when it is blanked. A status of Confirmed needs a payment. Terms typed under another status are kept, as the sheet prints them |
| 8 | Action summaries | The Record screen's fields without the note, for up to `MAX_ACTIONS` blocks, through one shared `ActionFields`. A route closed to new use is not offered, as on the Record screen |
| 9 | A past cost left unanswered | Allowed. It stays out of the figures with its line, as ticket 26 says. Answers are kept in the screen's state only and are asked again after a new Rebuild |
| 10 | When the session already holds work | The screen is blocked, with Clear my work first, unless the session is the one this screen stored. A person who spots a mistyped value presses Change my values and Rebuild again, which replaces only this screen's own session |
| 11 | When the session is stored | At Rebuild, not at Show my money picture, so Clear my work and the print buttons in the foot work from then on. An answer to a question rebuilds the stored session from the recorded commands, so every answer, Drop included, can be changed |
| 12 | The comparison rule for repeated names | The person compares the end figure and the first short day, and the "does not include" lines by their causes. A daily cost with an unknown amount and a paid day prints two lines with one label, so the rebuild names it twice where the sheet names it once. That is one cost split at a paid day and is not a typing difference. The screen says so in the fixed note, only when two cost lines share a name |
| 13 | What the result shows | The three rows My week sheet shows, in the words the sheet prints, not the Check line itself. The Check row is compared by eye. The test compares the reprinted Check row of the new context with the first |
| 14 | The Dec 7 shrink | Not applied. This is its own screen beside ticket 28's. If the owner applies it, this screen's form becomes the new-values form of the merged screen and ticket 28 shares it |
| 15 | The field-entry count | Counted with the existing `entryCounter`: one for each box filled, option chosen, radio chosen or checkbox ticked, and none for a box left at its starting value or a button pressed. Dana's agreed $37 sheet is 32, under the ceiling of 40, so no cut is made. If a later change takes it above 40 the cuts come in the spec's order: expected pay, action summaries, then kind and issuer |
| 16 | The numbers of a request line and an action line | They are not typed. The form numbers only the cost lines, from 9, and a block names its cost by a choice. Each `ReturnAction` is given `line` `returnLineNumbers(...).next + index`, the number ticket 22 gives it. Ticket 17 numbers the timing request lines and ticket 19 the card bill line from the same function, so no two lines share a number. `fromReturnValues` reads `line` only to order the actions and to name an error's line. The printed card bill line is one numbered line with eight labelled parts (the table under Contracts); the form's boxes follow those parts, and nothing is parsed |
| 17 | Fixed strings | Every string above is written here because no source fixes them. The owner reads them at Gate 3, with the compare prompt first. None promises a result, claims eligibility, or says a cost should be paid |
| 18 | The seeds | Thirteen new seeds, one for each amount and label box the screen adds that Enter does not own, with cents of at least five digits. Fields the screen shares with Enter by the same part carry their own seed here because the box is a new one |
| 19 | Blocked by | 16, 17, 18, 19, 20, 22, 23 and 26. 16: `ReturnTimingRequest` and the timing commands the rebuild sends. 17: the timing words and maps, `returnLineNumbers`, `parseMessage`, `focusField`, `dropWork` and `WorkHolders`, the `other` argument of `holdsWork`, and the lock props of `CostsSection`. 18: `hardshipQuestionIds`. 19: `ReturnHardship`, the card bill words, `describeHardshipRequest`, its term in the `other` argument of `holdsWork` and its extension of `returnLineNumbers`. 20: the Start entry that rows S1 and S17 list, and the term it puts in the `other` argument of `holdsWork`. 22: `ReturnAction`, `RecordDraft`, the record form and `actionInputOf`'s source. 23: the week sheet and its return block. 26: `updateQuestions`, `answerPast` and `stillOwed`. Every one comes before this ticket in the build order |
| 20 | The refactors of earlier files | Small and behaviour-neutral: `PaySection`, `ActionFields` and `actionInputOf` are moved out and `newIncomeDraft` is added, so two screens draw one thing. `parseMessage` and `focusField` are ticket 17's. Each earlier suite passes with no expected value edited. The props of `PaySection` and `ActionFields` are written under Contracts and are additions |
| 21 | Legends of the blocks | Each repeated block has a legend of its own (`Withdrawal`, `Still owed day`, `Request to move a payment`, `Card bill request`, `Fee or catch-up amount`, `Action summary`), because no source words them. `Withdrawal` is the word the Enter screen already uses |
| 22 | An amount that is not known in a question legend | It reads `amount not known`, the words of `describeMissing`, so a legend reads `Phone, amount not known, due Day 3, Thu Dec 3`, as ticket 28's legend does. A known amount reads as `formatAmount` writes it |

## Questions for the owner

None stop the ticket. Every default above stands unless the owner says otherwise.

## Comments
- Note 2026-12-03 from the ticket 16 review: if a timing-request block is left off the paper, the kept once-cost line comes back as a plain past cost and the forecast drops it (for Dana, the $37 owed on 12-15 would be lost silently). The domain cannot detect a missing block, so this form should make a missing block visible to the person, for example by asking whether the line had a request.
- Owner decision 2026-12-03: the result screen's note for a cost that could carry a request but has none typed reads, as approved: "Line {n}, {name}: If my sheet has a line that starts \"Request for line {n}\", I left it off. Choose Change my values and add it, so the part my sheet moves to a later day is counted."
- Done 2026-12-03: `vp run check` exit 0 on the working tree over 551c142 (1444 unit tests in 71 files, 5 todo; export checks pass; Chromium 397 passed, 2 skipped; WebKit 395 passed, 4 skipped). Dana's agreed $37 return took 32 field entries (`artifacts/return-entry-count.txt`). P1: Day 7 reprint is 6 pages with the requests box and 5 without (the owner's caps).
  - Matrix: M1-M5, J1-J2, U1-U3, U6-U16 (without card bill parts), H1, H3-H6, DW5, R1-R6, R8-R13 (without card bill parts), E1, E1b, E1c, E2, E4, E6-E12 (without E8's card bill), Q1-Q10, Q1b, F1-F9, K1-K3, A1-A2, L1-L2, B1, P1, and Z27 and G28 in the seeded journey. Seen failing first: M1-M5, J1-J2, Q1b and its unit test. Most other rows were written with or after the code.
  - Stopped, blocked by deferred tickets 18 and 19: E3, E5, U4, U5, R7, the card bill parts of U10, U11 and R12, and three card bill seeds.
  - Readings: a page reload replaces `browser.newContext()`, which source-ban T4 forbids, so E10's check that the first context is unchanged cannot be observed. Start's list leaves out the deferred card bill and release-card entries. E7's `$1` end figure follows from cash 33 against 32 but is not worked out in the ticket. The result screen notes any one-time cost with a known day and amount but no request block (the owner approved the wording; Q1b covers Dana's retyped Family contribution left at Everyday).
  - Review: independent tier-2 review (reviewer agent, Opus 5.5), pass with fixes. Applied: the note no longer depends on the cost kind; Renee's E4, E8 and Q10 run with cost lines; focus moves to an Add error; `COSTS_LINE` is shared with Enter; U16 checks every error message.
  - Unverified: real devices, VoiceOver, real paper. For the later list: the printed Check line leaves out amounts owed after the plan ends, so a mistyped request status could lose a deferred amount without the Check line changing.
- **Card bill block & Renee paper-return rows completed (2026-12-11, `934be8f`):** Built the previously deferred `HardshipBlock` on `Continue my work` (`src/ui/screens/continue/{continue-words.ts,continue-form.ts,blocks.tsx,continue.tsx}`) and completed unit + browser rows unblocked by tickets 18 and 19.
  - **Row coverage:** Unit (`continue-form.test.ts`): `U1`, `U4` (E3), `U5` (E4 & E5), `U7` (hardship + timing action line shift), `U9` (plan shift on hardship confirmed/extra days), `U10` (card cost edit/remove/noDate repair), `U11` (`eligibleHardship`), `R7` (card bill validation), `R12` (all hardship `mapReturnErrors` + shifted bank/action lines), `U16` (banned-phrase check), and `questionsWithoutRequest` skipping a cost covered by `hardship`. Browser (`e2e/paper-return.spec.ts` + `e2e/support/typed-continue.ts`): `E3` (Renee confirmed `$15` Day 9 return, plus `P1` `artifacts/paper-return/e3-renee-day9-reprint.pdf` = 5 pages <= cap 5), `E4` (pending card bill line), `E5` (Renee confirmed `$15` Day 1 return), `E8` & `Q10` (with pending card bill block), `R7` (validation, confirmed day hide/reset, 2-extra cap, cost removal focus, plus `a11y.check('continue/error')` on the open block), and `K1` (`Add a card bill request` tab stop).
  - **Check:** `vp run check` exit 0 (10/10): 745 formatted / 679 lint-clean; unit 211 files, 3,705 passed, 0 skipped, 1 todo; export 32 files, 339,836 B gzip (limit 340,000 B); Chromium 1,601 passed, 3 skipped; WebKit 1,561 passed, 43 skipped.
  - **Review:** PASS (`39b8fa9b`, zero-context `research` subagent; 0 blocking defects, literal PRD oracle and word-for-word copy verification passed).
  - **Held:** The 3 deferred card bill seeds (`207.45`, `164.92`, `112.78`) in protected `e2e/seeds.ts` / `e2e/support/seeded-journey.ts` / `e2e/privacy-guard.spec.ts` (`G28`) were not added because `e2e/seeds.ts` requires explicit approval per change (and existing T19 card bill seeds already test hardship fields in `seeded-journey.ts`).
