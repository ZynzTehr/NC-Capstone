# 36: How long my money lasts

**What to build:** A person who is not sure how long their money will go can see it. The money picture and the filled week sheet gain a result, "How long my money lasts". It carries the costs the person entered past the end of the plan, for up to 180 days counted from Day 1, and it names the last day the money covers them and the first day after that when it is short, or says the money is not short in those 180 days. The plan itself stays 14 or 21 days, and the lead of the money picture is unchanged. Under "How long is this plan?" on the entry screen a line tells a person who is unsure to choose 14 days and says the money picture shows how long the money lasts. The owner asked for this on 2026-12-01. It is built before ticket 16, on the code as it is at commit a167ddc.

**Blocked by:** 23

**Status:** done

**Claimed by:** claude@local, 2026-12-01

**Baseline:** 0a9bdb25d95531d65777942d6388e8ef8d8c7fbb

**Phase:** 3

**Verify:** 2

**Decision references:** the owner's request of 2026-12-01 and the decisions listed below; PRD FR01, FR02, FR03, AC3, AC7, AC11 and both fixture tables (the Dana "Agreed $37 with pay usable Day 22" row is an oracle here); spec: Forecast rules, Domain model, Sheets and print, Words; `DESIGN.md`: Words, States (Partial), Print, Acceptance (the row "Screen and paper agree"); `CONTEXT.md` (terms); product invariants 1, 2, 4 and 9; authored-content rules 5 and 6. Ticket 03: `forecast`, `formatMoney`, `dayLabel`. Ticket 10: the money picture. Ticket 23: the first gap section, `weekSheet`, the Check line.

The owner's decisions:

- The result is a section on the money picture and rows on the week sheet. It is not a third plan length. `PlanWindow`, `14 | 21`, the plan end and every frozen contract are unchanged.
- After the plan end, a daily cost entered as running through the plan end keeps going at the same amount each day. A daily cost with its own last day stops on that day. A one-time cost counts on its date. Expected pay is never counted.
- It looks 180 days ahead, counted from Day 1: Day 180 is the start date plus 179 days.

- [x] `src/packages/domain/how-long.ts` holds `LOOK_AHEAD_DAYS`, the types and `howLong`, as the Domain section gives them. It changes no frozen type or function.
- [x] `forecast.ts` is changed only by the extraction in the Domain section. `forecast`'s signature, result and behaviour are unchanged, and every existing forecast test passes untouched.
- [x] There is one arithmetic. For every day inside the plan the longer run's figures equal `forecast`'s figures exactly, for Dana, Renee, both pre-withdrawal fixtures and four partial inputs (rows H3a to H3d).
- [x] Cash and card stay separate after the plan end as they are inside it. Card money that cannot be used is not counted (rows H20, H21). A cost that needs a bank or has no pocket stays unresolved (row H22). An unknown amount, an undated cost, an unknown fee or unknown card access makes the result partial, and a partial result is never worded as a clean one (rows H21, H23, H28, V9, V10, V12).
- [x] When the first short day is inside the plan, the result is that same day and figure, and the screen prints no second figure for it (rows H1, H2, L1).
- [x] `describeHowLong` in `words.ts` writes every word of the result, and the money picture and the sheet both print what it returns. Screen and paper agree (rows S29 to S33, L4).
- [x] The money picture shows the section `How long my money lasts` directly under the lead, as the Screen section gives it. It adds no control, no field and no Tab stop.
- [x] The first gap section of the week sheet prints the rows, block and paragraph the Sheet section gives. It adds no section and no chooser box. The Check line, the return lines and the copy-by-hand text are unchanged. Nothing is typed back from the new rows.
- [x] Dana's filled week sheet still prints on 4 pages (the cap in `e2e/week-sheet.spec.ts` row K1 is not touched).
- [x] The hint under "How long is this plan?" reads as the Entry hint section gives it.
- [x] `CONTEXT.md` gains the one term the CONTEXT section gives. The PRD is not edited.
- [x] Every string in the Words section is checked against `bannedPhrases` by a test (row M24). The words promise nothing, give no advice about work or income, and name what is not counted.
- [x] The named checks pass: `vp run check` runs the unit files `how-long.test.ts`, `words.test.ts`, `money-picture.test.ts` and `week-sheet.test.ts`, and the browser suite `how-long` (file `e2e/how-long.spec.ts`), whose rows run under the privacy guard and the accessibility fixture.
- [x] Every row in the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids each test file covers.
- [x] Expected values are literals from the PRD's tables or the sums written in the row. None is computed by the code under test and none is edited to make a test pass. A failing expectation stops the ticket, which asks the owner.
- [x] No type, field or name from an earlier ticket is renamed, removed or given a new meaning. If a row cannot pass without that, the ticket stops and asks the owner.
- [x] Nothing here writes to storage, the address, history state, the title, the console or an error message. The working name of the site appears in no file this ticket adds or changes.
- [x] One independent review of the diff is recorded in the ticket before it is marked done.

## Target files

| File | Change |
|---|---|
| `src/packages/domain/forecast.ts` | Extract `stepLedgers` and `scanShortfalls` from `forecast`, as the Domain section says. `forecast` calls them |
| `src/packages/domain/index.ts` | Replace `export * from './forecast'` with `export { forecast } from './forecast'`, so the public names stay exactly as they were. Add `export * from './how-long'` |
| `src/packages/domain/how-long.ts` | New. `LOOK_AHEAD_DAYS`, `HowLong` and its parts, `howLong` |
| `src/packages/domain/how-long.test.ts` | New. Rows H1 to H28 |
| `src/packages/domain/words.ts` | Add `howLongHeading`, `howLongCarriedHeading`, `howLongCounting`, `HowLongText`, `describeHowLong` |
| `src/packages/domain/words.test.ts` | Add rows V1 to V14 |
| `src/ui/screens/money/money-picture.ts` | Add the field `howLong: HowLongText` |
| `src/ui/screens/money/money-picture.test.ts` | Add rows M17 to M24 |
| `src/ui/screens/money/money.tsx` | Add the section. Reuse the existing styles; `money.module.css` is unchanged |
| `src/packages/sheets/week-sheet.ts` | `Facts` gains `howLong: HowLongText`. `firstGapSection` gains the rows, block and paragraph |
| `src/packages/sheets/week-sheet.test.ts` | Edit row S14. Add rows S29 to S36 |
| `src/ui/screens/enter/enter.tsx` | The hint of the plan length |
| `e2e/how-long.spec.ts` | New. Rows L1 to L9 |
| `CONTEXT.md` | One term |

No screen id is added. `src/ui/shell/screen-ids.ts`, the screen registry, `app.config.ts`, `types.ts`, `return-values.ts` and `src/packages/sheets/types.ts` are not touched.

## Domain

### The shared arithmetic

`forecast` today steps the three ledgers over the plan's days and then reads shortfalls from them. This ticket moves that stepping into two functions in the same file, so the longer run uses the same code. No rule is rewritten.

```ts
// src/packages/domain/forecast.ts
export type PastPlanCost = { costId: CostId; amount: Amount; through: LocalDate }
export type LedgerRun = {
  window: { start: LocalDate; end: LocalDate; lengthDays: 14 | 21 }
  asOfDay: number
  days: DayBalances[]
  usableTotal: Projected
  unresolved: UnresolvedCost[]
  unscheduled: UnscheduledCost[]
  owedLater: OwedLater[]
  withdrawalsNotApplied: WithdrawalId[]
  pastPlan: PastPlanCost[]
}
export function stepLedgers(input: ForecastInput, throughDay: number): LedgerRun
export function scanShortfalls(days: DayBalances[]): { firstShortDay: ShortDay | null; pocketShortfall: PocketShortfall | null }
export function forecast(input: ForecastInput): ForecastResult   // signature unchanged
```

`stepLedgers` is `forecast`'s body from `checkPreconditions(input)` to the building of `unresolved`, with these changes and no others:

- Its first statement throws `RangeError('forecast: the run is shorter than the plan')` when `throughDay` is not an integer or is below `input.window.lengthDays`, before `checkPreconditions(input)` runs.
- `forecast.ts` adds `CostId` and `WithdrawalId` to its type import from `./types`, and exports `PastPlanCost`, `LedgerRun`, `stepLedgers` and `scanShortfalls`. Nothing else in the file is exported.
- `const through = addDays(win.start, throughDay - 1)`. The placement loop passes `through` to `occurrencesOf` in place of `win.end`, and tests `o.date > through` in place of `o.date > win.end`. So a daily cost through the plan end runs to `through`, and a daily cost with its own last day stops on it.
- The day loop runs over `throughDay` days: `Array.from({ length: throughDay }, (_, i) => ({ day: i + 1, date: addDays(win.start, i) }))`. For `throughDay` equal to the plan length this is `win.days`.
- Every withdrawal test keeps `win.end`, the plan's own end, and so does `withdrawalsNotApplied`. A withdrawal after the plan end applies to no ledger in either run.
- `pastPlan` holds one entry for each cost whose schedule is `daily` and that has at least one applied occurrence (not marked paid, not before the as-of day, not after `through`) dated after `win.end`. `through` is the date of its last such occurrence, `amount` is the cost's own amount, and the list is in cost list order. For the plan run it is always empty.
- It returns `window` as `{ start: win.start, end: win.end, lengthDays: win.lengthDays }`, `asOfDay`, `days`, `usableTotal`, `unresolved`, `unscheduled`, `owedLater`, `withdrawalsNotApplied` and `pastPlan`.

`scanShortfalls` is the loop that sets `firstShortDay` and `pocketShortfall` today, moved unchanged: the first day whose combined figure is below zero, and the earliest day on which the cash or the card figure is below zero, cash winning a tie, where a partial figure counts by its cents and an unavailable or none figure never counts.

`forecast` becomes `const run = stepLedgers(input, input.window.lengthDays)`, then `scanShortfalls(run.days)`, then the same result object it builds today from `run`. `endBalance`, `gapCents`, `usableTotal`, `unresolved`, `unscheduled`, `owedLater` and `withdrawalsNotApplied` come from `run` and the last day as they do now.

### The result

```ts
// src/packages/domain/how-long.ts
import type { Amount, CostId, ForecastInput, LocalDate, Projected, ShortDay } from './types'

export const LOOK_AHEAD_DAYS = 180

export type HowLongDay = { day: number; date: LocalDate }
export type CarriedCost = { costId: CostId; amount: Amount; through: LocalDate }
export type HowLongPocket = {
  pocket: 'cash' | 'card'
  day: number
  date: LocalDate
  projected: Projected
}
export type HowLongOutcome =
  | { kind: 'short'; lastCovered: HowLongDay | null; firstShort: ShortDay; projected: Projected }
  | { kind: 'notShort'; projected: Projected }
export type HowLong = {
  lookAheadEnd: LocalDate
  outcome: HowLongOutcome
  pocketAfterPlan: HowLongPocket | null
  carried: CarriedCost[]
}

/** Null when the combined starting figure is unavailable, as in the forecast. */
export function howLong(input: ForecastInput): HowLong | null
```

`howLong` is pure. It reads the input only through `stepLedgers(input, LOOK_AHEAD_DAYS)` and `scanShortfalls`. It throws what `forecast` throws for an input `forecast` rejects, and nothing else.

- It returns null when `run.usableTotal.kind` is `'unavailable'` (an unknown or not entered cash amount, or an unknown card amount with the card available). No other result is built then.
- `lookAheadEnd` is the date of the last entry of `run.days`, which is the start date plus 179 days.
- Let `scan = scanShortfalls(run.days)`. When `scan.firstShortDay` is not null the outcome is `short`: `firstShort` is `scan.firstShortDay`, `projected` is the combined figure of that day's entry in `run.days`, and `lastCovered` is `{ day, date }` of the entry just before it in `run.days`, or null when it is the first entry (the day the money was counted is itself short). Every day from the counted day to `lastCovered` has a combined figure of zero or more, so a day at exactly $0 is covered, not short.
- When it is null the outcome is `notShort`, and `projected` is the combined figure of the last entry of `run.days`, Day 180.
- `pocketAfterPlan` is `scan.pocketShortfall` with that day's cash or card figure as `projected`, only when its `day` is greater than `input.window.lengthDays` and either the outcome is `notShort` or its `day` is less than `firstShort.day`. Otherwise it is null. A pocket that runs short inside the plan is already shown by the money picture's lead, and one that runs short on the same day as the combined figure adds nothing.
- `carried` is `run.pastPlan` unchanged.
- The look-ahead counts a one-time cost on its date when the date is after the plan end and not after Day 180. A one-time cost dated after Day 180 is left out of the result.
- Requests and effective terms: `howLong` is given the same `ForecastInput` the forecast uses, which `toForecastInput` builds from the session. An effective installment or a confirmed hardship term that tickets 16 and 18 add to that input therefore counts on its own date in this result with no change to `howLong`. Row H4 shows it for Dana's agreed $37 from the fixture.

`howLong` is exported through `index.ts`. `LedgerRun`, `PastPlanCost`, `stepLedgers` and `scanShortfalls` are internal: only `how-long.ts` and the unit tests import them, from `./forecast`.

## Words

Every string a person reads in this result lives in `src/packages/domain/words.ts`. The money picture and the sheet print what `describeHowLong` returns and write no word of their own.

```ts
export const howLongHeading = 'How long my money lasts'
export const howLongCarriedHeading = 'Daily costs carried past the plan end'
export const howLongCounting =
  'A daily cost I entered through the plan end keeps going at the same amount each day. A daily cost with its own last day stops on that day. A cost with a date counts on that date. Pay I expect is not counted. The count stops at 180 days from Day 1. This is arithmetic on what I entered, not a prediction.'

export type HowLongText = {
  answer: string
  /** The lines of a partial figure that no figure row on the page carries. */
  leftOut: string[]
  firstShortAfterPlan: { label: string; date: string; money: MoneyText } | null
  pocketAfterPlan: { label: string; date: string; money: MoneyText } | null
  carried: { label: string; value: string }[]
  counting: string | null
}
export function describeHowLong(
  how: HowLong | null,
  plan: PlanWindow,
  labelOf: (costId: CostId) => string,
): HowLongText
```

A date is written `dayLabel(plan, date)`. Inside the plan that is `Day 10, Thu Dec 10`. After the plan end it is weekday, month, day and year, as the code already writes a date there (`Sun Dec 20, 2026`), with no day number. The look-ahead end reads `Sat May 29, 2027` for a plan that starts on 2026-12-01.

`describeHowLong` chooses by the first row that fits. `money` is `formatMoney(projected, labelOf)` of the figure named. "Partial" means `outcome.projected.kind` is `'partial'`. A date is "inside the plan" when `dayOf(plan, date)` is not null.

| State | `answer` | Other fields |
|---|---|---|
| `how` is null | `No figure yet, so how long my money lasts cannot be worked out.` | `leftOut` empty, the two rows null, `carried` empty, `counting` null |
| Short, first short day inside the plan, `lastCovered` set | `My money covers the costs I entered through <lastCovered date>. The first short day is shown above.` | The same empty fields as the row above |
| Short, first short day inside the plan, `lastCovered` null | `My money does not cover the costs I entered from the day I counted it. The first short day is shown above.` | The same empty fields |
| Short, first short day after the plan end, `carried` not empty | `If the costs I entered keep going after the plan, my money covers them through <lastCovered date>.` | `firstShortAfterPlan` is `{ label: 'First short day after the plan', date: <first short date>, money }`; `pocketAfterPlan` as below; `carried` and `counting` as below; `leftOut` empty |
| Short, first short day after the plan end, `carried` empty | `My money covers the costs I entered through <lastCovered date>.` | As the row above |
| Not short, `carried` not empty | `If the costs I entered keep going after the plan, my money is not short on any of the 180 days from Day 1, through <lookAheadEnd date>.` | `firstShortAfterPlan` null; `leftOut` is the `lines` of `money` for `outcome.projected`; `pocketAfterPlan`, `carried` and `counting` as below |
| Not short, `carried` empty | `None of the daily costs I entered goes on after the plan. My money is not short on any of the 180 days from Day 1, through <lookAheadEnd date>.` | As the row above |

- When the outcome is partial the text ` This leaves something out.` is added to the end of `answer`, in every row except the first.
- `pocketAfterPlan`, when `how.pocketAfterPlan` is set and the outcome is beyond the plan: `{ label: 'Cash runs short first after the plan' or 'Card runs short first after the plan', date: <its date>, money }`. Otherwise null.
- `carried`, when the outcome is beyond the plan: one entry for each `CarriedCost`, in order: `label` is `labelOf(costId)` and `value` is `<formatAmount(amount)>, each day through <through date>`, for example `$10, each day through Sat May 29, 2027` or `I don't know, each day through Sat May 29, 2027`. Empty otherwise.
- `counting` is `howLongCounting` when the outcome is beyond the plan, and null otherwise. "Beyond the plan" means not short, or short with the first short day after the plan end.
- `words.ts` adds the imports it needs: `formatMoney` from `./format-money` (it already imports `formatAmount` from there), the type `HowLong` from `./how-long`, and the types `CostId` and `MoneyText` from `./types`.
- A short outcome whose first short day is after the plan end always has `lastCovered` set, because the first entry of the run is on or before the plan end. If `describeHowLong` is given one with `lastCovered` null, it throws `new Error('describeHowLong: a short day after the plan has no covered day before it')`. Row V14 builds that value by hand and expects the throw.
- The switch on `outcome.kind` ends with `assertNever`. `leftOut` is filled only in the not short rows, because a short row's figure row carries the lines.
- No string carries a typed value except a cost label and an amount the person typed, which every screen already prints.

## Screen

The money picture (`src/ui/screens/money/`) gets one section, placed directly after the `lead` block and before `Payment method unresolved`. `moneyPicture` adds `howLong: describeHowLong(howLong(input), plan, label)`, using the `input` and `label` it already holds.

The section is `Section` with the id `howlong` and the heading `howLongHeading`. Its children, in this order, each only when it applies:

1. `<p>` holding `answer`.
2. `Lines` of `leftOut`, when it is not empty.
3. `FigureRow` with the label `<label>: <date>` and `money`, for `firstShortAfterPlan`, when set.
4. The same for `pocketAfterPlan`, when set.
5. When `carried` is not empty: a `<p>` holding `howLongCarriedHeading`, then `Lines` of `<label>: <value>` for each entry.
6. `<p>` holding `counting`, when it is not null.

- The section is a region named `How long my money lasts` (the existing `Section` part makes it one). It is shown whenever the money picture is shown, in every state, including when there is no figure.
- It holds no button, link, field or other control, so no Tab stop is added or moved.
- A first short day inside the plan is not repeated: the lead already holds it, and this section prints no `$` figure then. The sentence says "shown above".
- The money picture's lead, its closing line and its other sections are unchanged. When the money is short only after the plan, the lead still says `No short day in this plan for the costs listed.` and this section says when it is short.
- `money.module.css` is unchanged: the section reuses `row`, `label`, `text` and `list`. Long dates and labels wrap through the section's existing `overflow-wrap: anywhere`.
- The result is derived from the session on every render. After Back and Forward the screen remounts and shows the same text.

## Sheet

`factsOf` in `week-sheet.ts` adds `howLong: describeHowLong(howLong(input), plan, labelOf)` to `Facts`, using the `input` it already holds. `firstGapSection` changes in these places only, and the existing blocks and rows keep their order and words:

1. After the existing `list` rows (end of plan, gap, first short day, and the pocket row when there is one), it appends to the same rows block:
   - `How long my money lasts`, a text cell: `answer` followed, for each entry of `leftOut`, by a space and the entry in round brackets, as `figureText` does.
   - When `firstShortAfterPlan` is set: `First short day after the plan`, text `<date>, <figureText of money>`.
   - When `pocketAfterPlan` is set: its `label`, text `<date>, <figureText of money>`.
2. After the `Owed after the plan ends` block, when `carried` is not empty, a `fields` block with the heading `howLongCarriedHeading` and one row for each entry: the entry's `label` and `value` as a text cell.
3. When `counting` is not null, a paragraph block holding it, placed before the existing closing paragraph (`This is a list of the needs I entered, not an all-clear result. A figure marked short is unmet need.`), which stays the last block.

Nothing else on the sheet changes: no new section id, no chooser box, no change to `WeekSheetSection`, the Check line, `returnLines`, the return block, the copy-by-hand text or `weekSheetFigures`. The blank week sheet is unchanged.

Page cap: Dana's filled sheet adds one row and stays at 4 pages, as row K1 of `e2e/week-sheet.spec.ts` asserts. A filled sheet whose result is beyond the plan adds a few rows, one block and one paragraph, and may take a fifth page: row L4 asserts at most 5 pages and records the count. If a page cap fails, stop and ask the owner. Do not cut text.

## Entry hint

In `src/ui/screens/enter/enter.tsx` the plan length's `hint` becomes:

`Choose 21 days when pay is delayed. Not sure? Choose 14 days. The money picture also shows how long this money lasts.`

The first sentence is the existing hint. No other prop of the field changes, so the radio group's name, options, error handling and Tab stops are as they were. `aria-describedby` still points at the hint.

## CONTEXT

`CONTEXT.md` gains one row in the Domain terms table (columns `Term` and `Meaning`), directly after the row `First short day`, with no separator line of its own:

| How long my money lasts | The last day the costs I entered are covered and the first short day after it, worked out by carrying daily costs past the plan end for up to 180 days from Day 1. It is a result shown with the plan, not a third plan length |

## Worked figures

Cents are written as dollars in the rows. "Combined" is the combined ledger. Every cost below is cash only, assigned to cash, kind everyday and has no paid days, unless its row says otherwise. A daily cost runs through the plan end unless its row gives a last day. `FOOD10` means a daily cost named Food at $10 a day starting 2026-12-01. Plans start on 2026-12-01, a Tuesday, so Day 14 is Mon Dec 14, Day 31 is Thu Dec 31, Day 32 is Fri Jan 1, 2027, Day 179 is Fri May 28, 2027 and Day 180 is Sat May 29, 2027. Day N's date is 2026-12-01 plus N minus 1 days.

## I/O and edge cases

Domain rows are in `how-long.test.ts`. A row says "the same as the forecast" when its first short day equals `forecast(input).firstShortDay`.

| Row | Input or state | Expected outcome |
|---|---|---|
| H1 | `danaOriginal`: $178 combined; $10 a day (Food $6, Bus $4); Contact $15 on Day 1; Family contribution $60 on Day 5. Day 4: 178 − 40 − 15 = $123. Day 5: 123 − 10 − 60 = $53. Days 6 to 10 take $10 a day: Day 10 = $3. Day 11 = −$7 | `short`. `lastCovered` Day 10, 2026-12-10. `firstShort` `{ day: 11, date: '2026-12-11', cents: -700 }`, the same as the forecast. `projected` is complete. `pocketAfterPlan` null: the cash ledger first goes below zero on Day 21 (140 − 21 × 4 − 60 = −$4), after the combined figure. `carried` is Food and Bus, `through` 2027-05-29, amounts 600 and 400. `lookAheadEnd` 2027-05-29 |
| H2 | `reneeOriginal`: $150 cash, no card; Essentials $10 a day; $40 on Day 9. Day 8: 150 − 80 = $70. Day 9: 70 − 10 − 40 = $20. Day 10 $10. Day 11 $0. Day 12 −$10 | `short`. `lastCovered` Day 11, 2026-12-11: exactly $0 is covered. `firstShort` `{ 12, '2026-12-12', -1000 }`, the same as the forecast. `pocketAfterPlan` null. `carried` is Essentials, 1000, 2027-05-29 |
| H3a | `danaOriginal`, `reneeOriginal`, `danaPreWithdrawal`, `danaPreWithdrawalCardFood` | For each, `stepLedgers(input, 180).days.slice(0, n)` deep-equals `forecast(input).days`, where n is the forecast's number of days, and `stepLedgers(input, lengthDays)` agrees with `forecast` on `usableTotal`, `unresolved`, `unscheduled`, `owedLater` and `withdrawalsNotApplied`. When the forecast has a first short day, `howLong(input).outcome.firstShort` equals it |
| H3b | Partial input P1: `danaOriginal` with Bus's amount `{ kind: 'unknown' }` | The same comparison as H3a |
| H3c | P2: `danaOriginal` with card access `'unknown'`. P3: `danaPreWithdrawal` with the withdrawal fee `{ kind: 'unknown' }` | The same comparison as H3a for each |
| H3d | P4: the input of row H28 | The same comparison as H3a |
| H4 | `danaAgreed37` (PRD: Agreed $37 with pay usable Day 22). Day 14: 178 − 14 × 10 − 15 − 23 = $0. Day 15: 0 − 10 − 37 = −$47. Day 21: −47 − 6 × 10 = −$107 | `short`. `lastCovered` Day 14, 2026-12-14, exactly $0. `firstShort` `{ 15, '2026-12-15', -4700 }`. `pocketAfterPlan` null: cash (140 − 4N − 23 from Day 5, then −37 on Day 15) first goes below zero on Day 21, after the combined figure. `stepLedgers(input, 180).days[20].combined` is `{ kind: 'complete', cents: -10700 }` and equals `forecast(danaAgreed37Delay21).days[20].combined` |
| H5 | `danaAgreed20` (PRD: Agreed $20). Day 12: 178 − 120 − 15 − 40 = $3. Day 13: 3 − 10 = −$7 | `short`. `lastCovered` Day 12. `firstShort` `{ 13, '2026-12-13', -700 }`, the same as the forecast, and the PRD's "Day 13 at −$7" |
| H6 | `danaReturnDay7End`: counted on Day 7 at $70 (32 + 38); costs start on Day 8; the contribution is paid; installments 2026-12-15 only apply. Day 7 end $70. Day 14: 70 − 70 = $0. Day 15: 0 − 10 − 37 = −$47 | `asOfDay` is 7 in the run. `lastCovered` Day 14. `firstShort` `{ 15, '2026-12-15', -4700 }` |
| H7 | Hand-built: 14-day plan from 2026-12-01; counted 2026-12-07 with $5 cash and no card; FOOD10 starting 2026-12-07. Day 7: 5 − 10 = −$5 | `short`, the same as the forecast. `lastCovered` null. `firstShort` `{ 7, '2026-12-07', -500 }` |
| H8 | Money reaches exactly $0 after the plan. $300 cash, no card, FOOD10. Day N = 300 − 10N. Day 14 = $160 (not short in the plan). Day 30 = $0. Day 31 = −$10 | `short`. `lastCovered` Day 30, 2026-12-30: $0 is covered. `firstShort` `{ 31, '2026-12-31', -1000 }`. `pocketAfterPlan` null: cash is short on the same day. The forecast has `firstShortDay` null and a complete $160 `endBalance` |
| H9 | A year boundary. $310 cash, no card, FOOD10. Day 31 = 310 − 310 = $0, Thu Dec 31. Day 32 = −$10, Fri Jan 1 | `lastCovered` `{ 31, '2026-12-31' }`. `firstShort` `{ 32, '2027-01-01', -1000 }` |
| H10 | The first short day is the day after the plan end. $140 cash, no card, FOOD10, 14-day plan. Day 14 = 140 − 140 = $0. Day 15 = −$10 | The forecast has `firstShortDay` null, a complete $0 `endBalance` and `gapCents` 0. `howLong`: `lastCovered` `{ 14, '2026-12-14' }`, `firstShort` `{ 15, '2026-12-15', -1000 }` |
| H11 | A 21-day plan. $225 cash, no card, FOOD10. Day 21 = 225 − 210 = $15 (the plan end, not short). Day 22 = $5. Day 23 = 5 − 10 = −$5 | `lastCovered` `{ 22, '2026-12-22' }`. `firstShort` `{ 23, '2026-12-23', -500 }`. `lookAheadEnd` 2027-05-29 (start plus 179 days, not the plan length) |
| H12 | The first short day is Day 180. $1,790 cash, no card, FOOD10. Day 179 = 1,790 − 1,790 = $0. Day 180 = −$10 | `lastCovered` `{ 179, '2027-05-28' }`. `firstShort` `{ 180, '2027-05-29', -1000 }` |
| H13 | Not short at Day 180. $1,800 cash, no card, FOOD10. Day 180 = 1,800 − 1,800 = $0 | `notShort`. `projected` `{ kind: 'complete', cents: 0 }`. `pocketAfterPlan` null. `carried` is Food, 1000, 2027-05-29. The look-ahead stops at Day 180, so Day 181 (−$10) is not read |
| H14 | A one-time cost dated after the plan causes the shortfall. $100 cash, no card, no daily cost, Phone $120 once on 2026-12-20, cash only. Day 14 = $100. Day 19 = $100. Day 20 = 100 − 120 = −$20 | The forecast has `firstShortDay` null, a complete $100 `endBalance` and Phone in `owedLater`. `howLong`: `short`, `lastCovered` `{ 19, '2026-12-19' }`, `firstShort` `{ 20, '2026-12-20', -2000 }`. `carried` empty. `pocketAfterPlan` null |
| H15 | A one-time cost at the edge of the look-ahead. $100 cash, no card, Phone $200 once on 2027-05-29 (Day 180). A second input has the same cost on 2027-05-30 (Day 181) | First input: `short`, `lastCovered` `{ 179, '2027-05-28' }`, `firstShort` `{ 180, '2027-05-29', -10000 }` (100 − 200 = −$100). Second: `notShort`, `projected` complete 10000 |
| H16 | A daily cost with its own last day stops on it. $100 cash, no card, Food $10 a day from 2026-12-01 with `last` 2026-12-10. Day 10 = 100 − 100 = $0. No cost after it, so Days 11 to 180 stay $0 | `notShort`. `projected` complete 0. `carried` empty. The forecast has `firstShortDay` null and a complete $0 `endBalance` |
| H17 | Hand-built, not reachable from the entry screen, which rejects a last day after the plan end: $200 cash, no card, Food $10 a day from 2026-12-01 with `last` 2026-12-20. Day 20 = 200 − 200 = $0 | `notShort`. `carried` is `[{ costId, amount: 1000, through: '2026-12-20' }]`: it stops on its own last day, after the plan end |
| H18 | A withdrawal and a pocket short first. $40 cash and $140 card (available), a withdrawal of $100 cash received with a $2 fee on 2026-12-01, not yet in the balances, FOOD10. Combined: 180 − 2 = $178 start, then 178 − 10N: Day 17 = $8, Day 18 = −$2. Cash: 40 + 100 − 10N: Day 14 = $0 (not short in the plan), Day 15 = −$10. Card: 140 − 102 = $38 | `short`. `lastCovered` `{ 17, '2026-12-17' }`. `firstShort` `{ 18, '2026-12-18', -200 }`. `pocketAfterPlan` `{ pocket: 'cash', day: 15, date: '2026-12-15', projected: { kind: 'complete', cents: -1000 } }`. The forecast's `pocketShortfall` is null |
| H19 | No card. $200 cash, FOOD10. Day 20 = $0. Day 21 = −$10 | `lastCovered` `{ 20, '2026-12-20' }`. `firstShort` `{ 21, '2026-12-21', -1000 }`. `pocketAfterPlan` null (cash is short the same day, and there is no card ledger) |
| H20 | Card money that cannot be used. $200 cash, a $500 card with access `'unavailable'`, FOOD10 | The same days and figures as H19, with `projected` complete: the $500 is not counted. (Counted, the money would last to Day 70.) |
| H21 | Unknown card access. $200 cash, a $500 card with access `'unknown'`, FOOD10 | The same days as H19. `projected` is partial with `missing` `[{ reason: 'cardAccessUnconfirmed' }]` |
| H22 | A cost that needs a bank. $200 cash, no card, FOOD10, Rent $50 once on 2026-12-03 with `permitted` `'otherOrBank'` and `assigned` `'unassigned'`. Day 2 = $180. Day 3 = 200 − 30 − 50 = $120. Day N = 150 − 10N from Day 3: Day 15 = $0. Day 16 = −$10. Cash alone: 200 − 10N is first below zero on Day 21 | `lastCovered` `{ 15, '2026-12-15' }`. `firstShort` `{ 16, '2026-12-16', -1000 }`. `projected` is partial with `missing` `[{ reason: 'methodUnresolved', costId: <Rent> }]`. `pocketAfterPlan` null: the cash shortfall is later than the combined one |
| H23 | An unknown amount (P1). Dana's costs with Bus's amount unknown. Combined: 178 − 6N − 15 − 60 from Day 5: Day 14 = $19 (not short in the plan). Day 17 = 178 − 102 − 75 = $1. Day 18 = 178 − 108 − 75 = −$5 | `short`. `lastCovered` `{ 17, '2026-12-17' }`. `firstShort` `{ 18, '2026-12-18', -500 }`. `projected` is partial with `missing` `[{ reason: 'costAmountMissing', costId: <Bus> }]`. `carried` is Food (600) and Bus (`{ kind: 'unknown' }`), both through 2027-05-29. `pocketAfterPlan` null |
| H24 | No starting figure. Cash `{ kind: 'unknown' }`. A second input has cash `{ kind: 'notEntered' }` | `howLong` returns null for both. `forecast` gives an unavailable `usableTotal` for both |
| H25 | A deep-frozen input, called twice | Equal results. The input is unchanged. The result holds plain data |
| H26 | `LOOK_AHEAD_DAYS`, and the end date for a 14-day and a 21-day plan from 2026-12-01 | 180. Both `lookAheadEnd` are `'2027-05-29'` |
| H27 | `stepLedgers(danaOriginal, 13)` (shorter than the 14-day plan) and `stepLedgers(danaOriginal, 14.5)` (not a whole number) | Each throws a `RangeError` whose message is `forecast: the run is shorter than the plan`, and neither returns a run |
| H28 | P4, an undated cost. $100 cash, no card, FOOD10, Fine $20 once with no date. Day 10 = $0. Day 11 = −$10 | Inside the plan, the same as the forecast: `lastCovered` Day 10, `firstShort` `{ 11, '2026-12-11', -1000 }`. `projected` is partial with `missing` `[{ reason: 'costDateMissing', costId: <Fine> }]` |

Hand-built inputs. `how-long.test.ts` and `words.test.ts` each define the same two local helpers. `plain({ cash, card, lengthDays, asOf, costs, withdrawals })` returns a `ForecastInput` whose `window` is `{ start: '2026-12-01', lengthDays: lengthDays ?? 14 }`, whose `snapshot` is `{ asOf: asOf ?? '2026-12-01', cash, card: card ?? { amount: { kind: 'notApplicable' }, access: 'unknown' } }`, whose `costs` are `costs ?? []`, whose `withdrawals` are `withdrawals ?? []`, and whose `effectiveInstallments` and `confirmedTerms` are `[]`. `food10` is the `DatedCost` `{ id: 'c1', label: 'Food', amount: { kind: 'known', cents: 1000 }, schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } }, permitted: 'cash', assigned: 'cash', kind: 'everyday', issuer: 'notApplicable', paid: [] }`. A row that names another cost (Phone, Rent, Fine) gives it the same fields with `id` `'c2'`, the label and schedule the row states, and `permitted` and `assigned` as the row states (cash and cash when it says nothing). `cash` is `{ kind: 'known', cents }`.

Words rows are in `words.test.ts`, one test for each, each built from the inputs of the H rows named. `plan` is `{ start: '2026-12-01', lengthDays: 14 }` unless the row says 21. `counting` is `howLongCounting` wherever a row says "the note".

| Row | Input or state | Expected outcome |
|---|---|---|
| V1 | H1 | `answer` `My money covers the costs I entered through Day 10, Thu Dec 10. The first short day is shown above.` `leftOut` empty, both rows null, `carried` empty, `counting` null |
| V2 | H2 | `answer` `My money covers the costs I entered through Day 11, Fri Dec 11. The first short day is shown above.` Everything else as V1 |
| V3 | H7 | `answer` `My money does not cover the costs I entered from the day I counted it. The first short day is shown above.` |
| V4 | H8 | `answer` `If the costs I entered keep going after the plan, my money covers them through Wed Dec 30, 2026.` `firstShortAfterPlan` `{ label: 'First short day after the plan', date: 'Thu Dec 31, 2026', money: { figure: '−$10 short', lines: [] } }`. `pocketAfterPlan` null. `carried` `[{ label: 'Food', value: '$10, each day through Sat May 29, 2027' }]`. `counting` is the note |
| V5 | H14, with the cost named Phone | `answer` `My money covers the costs I entered through Sat Dec 19, 2026.` `firstShortAfterPlan` date `Sun Dec 20, 2026`, figure `−$20 short`. `carried` empty. `counting` is the note |
| V6 | H13 | `answer` `If the costs I entered keep going after the plan, my money is not short on any of the 180 days from Day 1, through Sat May 29, 2027.` `firstShortAfterPlan` null. `leftOut` empty. `carried` Food. `counting` is the note |
| V7 | H16 | `answer` `None of the daily costs I entered goes on after the plan. My money is not short on any of the 180 days from Day 1, through Sat May 29, 2027.` `carried` empty. `counting` is the note |
| V8 | H18, with Food named Food | `answer` `If the costs I entered keep going after the plan, my money covers them through Thu Dec 17, 2026.` `firstShortAfterPlan` date `Fri Dec 18, 2026`, figure `−$2 short`. `pocketAfterPlan` `{ label: 'Cash runs short first after the plan', date: 'Tue Dec 15, 2026', money: { figure: '−$10 short', lines: [] } }` |
| V9 | H23 | `answer` `If the costs I entered keep going after the plan, my money covers them through Thu Dec 17, 2026. This leaves something out.` `firstShortAfterPlan` date `Fri Dec 18, 2026`, money `{ figure: '−$5 short', lines: ['does not include: Bus, amount not known'] }`. `carried` `[{ label: 'Food', value: '$6, each day through Sat May 29, 2027' }, { label: 'Bus', value: "I don't know, each day through Sat May 29, 2027" }]`. `leftOut` empty |
| V10 | Not short and partial: $40 cash, a $140 card with access `'unknown'`, no cost. Nothing is carried. The figure is $40 on every day | `answer` `None of the daily costs I entered goes on after the plan. My money is not short on any of the 180 days from Day 1, through Sat May 29, 2027. This leaves something out.` `leftOut` `['does not include: card money, access not confirmed']`. `counting` is the note |
| V11 | `how` null | `answer` `No figure yet, so how long my money lasts cannot be worked out.` Every other field empty or null |
| V12 | P2 (H3c): Dana's costs, $140 cash, a $38 card with access `'unknown'`, so only the $140 counts. Day 4: 140 − 40 − 15 = $85. Day 5: 85 − 10 − 60 = $15. Day 6 = $5. Day 7 = −$5 | `answer` `My money covers the costs I entered through Day 6, Sun Dec 6. The first short day is shown above. This leaves something out.` |
| V13 | H11 with a 21-day plan, and H9 | H11: `answer` `If the costs I entered keep going after the plan, my money covers them through Tue Dec 22, 2026.` `firstShortAfterPlan` date `Wed Dec 23, 2026`, figure `−$5 short`. H9: `answer` ends `through Thu Dec 31, 2026.` and its first short date is `Fri Jan 1, 2027` |
| V14 | A hand-built `HowLong`: `outcome` `short` with `lastCovered` null, `firstShort` `{ day: 15, date: '2026-12-15', cents: -1000 }`, a complete `projected`, `pocketAfterPlan` null, `carried` empty, `lookAheadEnd` `'2027-05-29'`, and plan 14 days | `describeHowLong` throws an `Error` whose message is `describeHowLong: a short day after the plan has no covered day before it` |

The money picture rows (`money-picture.test.ts`), the sheet rows (`week-sheet.test.ts`) and the browser rows follow. Sessions are built with `apply` commands: `setPlan` (2026-12-01, 14 days), `setSnapshot`, `addCost`, `addWithdrawal`.

| Row | Input or state | Expected outcome |
|---|---|---|
| M17 | `danaExampleSession` | `picture.howLong` deep-equals V1's text. `picture.end`, `firstShort`, `noShortLine`, `pocketShort` and every other existing field keep the values rows M1 to M16 give |
| M18 | `reneeExampleSession` | `picture.howLong` deep-equals V2's text. `pocketShort` is still the cash row of M6 |
| M19 | A typed session: $300 cash, no card, FOOD10 (H8). Plan end Day 14 = $160 | `picture.end.money` is `{ figure: '$160', lines: [] }`. `firstShort` null. `noShortLine` is `No short day in this plan for the costs listed.` `picture.howLong` deep-equals V4's text |
| M20 | A typed session: $1,800 cash, no card, FOOD10 (H13) | `picture.howLong` deep-equals V6's text |
| M21 | The M10 session (a cost with no amount and no date added to Dana's) | `picture.howLong.answer` is `My money covers the costs I entered through Day 10, Thu Dec 10. The first short day is shown above. This leaves something out.` The phone cost has no date, so it is left out of every day's figure, which stays partial, and the first short day is still Day 11 |
| M22 | No figure: the M11 session (cash unknown, no card) | `picture.howLong` deep-equals V11's text. `picture.noShortLine` is still `No short day can be shown yet.` |
| M23 | No picture without a plan and a snapshot | M8 stays: `moneyPicture` is null for both, with no `howLong` field built |
| M24 | The fixed strings and every text `describeHowLong` returns for these pictures: `howLongHeading`, `howLongCarriedHeading`, `howLongCounting`, the hint of the Entry hint section (written as a literal in the test), and, for each of the sessions of rows M17 to M22, the W10 session, the H14 session (Phone), the H18 session, the H23 session and a $100 cash session with no cost, every `answer`, every `leftOut` line, the `label` and `date` of both after-plan rows, every carried `label` and `value`, and `counting`. Also the text for one hand-built `HowLong` passed straight to `describeHowLong`: `{ lookAheadEnd: '2027-05-29', outcome: { kind: 'short', lastCovered: null, firstShort: { day: 7, date: '2026-12-07', cents: -500 }, projected: { kind: 'complete', cents: -500 } }, pocketAfterPlan: null, carried: [] }` with a 14-day plan from 2026-12-01 | `findBannedPhrases(text)` returns no finding for each. The test imports `findBannedPhrases` from `../../../packages/content/banned-phrases` (the content index does not export it; `src/packages/domain/` may not import the content package, so the scan lives in this file only) |
| S14 (edited) | Dana's first gap rows, exactly | `['End of plan, Day 14, Mon Dec 14', '−$37 short']`, `['Gap through Day 14, Mon Dec 14', '$37']`, `['First short day', 'Day 11, Fri Dec 11, −$7 short']`, then `['How long my money lasts', 'My money covers the costs I entered through Day 10, Thu Dec 10. The first short day is shown above.']`. The `Payment method unresolved` list and the closing paragraph are asserted as S14 asserts them today, and the closing paragraph is still the last block |
| S29 | Renee's first gap rows | Contains `['How long my money lasts', 'My money covers the costs I entered through Day 11, Fri Dec 11. The first short day is shown above.']`. The other rows as S15 gives them |
| S30 | The M19 session, sheet | Rows after `First short day` (`none inside this plan`): `['How long my money lasts', 'If the costs I entered keep going after the plan, my money covers them through Wed Dec 30, 2026.']`, `['First short day after the plan', 'Thu Dec 31, 2026, −$10 short']`. A block headed `Daily costs carried past the plan end` holds `[['Food', '$10, each day through Sat May 29, 2027']]`. The second-last block is the paragraph `howLongCounting`. The last block is the closing paragraph |
| S31 | The V10 session, sheet | The `How long my money lasts` value is V10's answer followed by ` (does not include: card money, access not confirmed)`. No carried block. The paragraph `howLongCounting` is present |
| S32 | The H18 session, sheet | Rows in order: `First short day after the plan` with `Fri Dec 18, 2026, −$2 short`, then `Cash runs short first after the plan` with `Tue Dec 15, 2026, −$10 short` |
| S33 | The M22 session (no figure), sheet | The row `How long my money lasts` reads `No figure yet, so how long my money lasts cannot be worked out.` There is no carried block and no counting paragraph. The first gap section still ends with the closing paragraph |
| S34 | Screen and paper agree: Dana, Renee, the M19, M20, V10, H18, H23 and M22 sessions | For each, the sheet's `How long my money lasts` value equals `describeHowLong`'s `answer` followed by each `leftOut` line in round brackets, and the money picture's `howLong` for the same session deep-equals that `describeHowLong` result |
| S35 | The Check line, the return lines and the copy text, for Dana, Renee and the M19 session | `checkLine` is unchanged (`CHECK_DANA` for Dana, S5's text for Renee). `returnLines` has the same 14 lines for Dana as S1 to S3. The copy-by-hand text of a sheet with only `returnBlock` has no line containing `How long` |
| S36 | A deep-frozen session, built twice | Equal models. `weekSheet` is null for a session with no return values, as before |
| L1 | Browser. Open the Dana example's money picture | A region named `How long my money lasts` sits after the lead and holds the sentence of V1. The text `First short day: Day 11, Fri Dec 11` appears once. The region contains no `$`. `No short day` text is absent. The seeded `Payment method unresolved` region is still present |
| L2 | Browser. Type $300 cash with no card and one daily cost, Food $10 each day from Day 1, Cash only, through the entry screen, then review | The lead reads `$160` and `No short day in this plan for the costs listed.` The region holds V4's answer, a row `First short day after the plan: Thu Dec 31, 2026` containing `−$10 short`, the list item `Food: $10, each day through Sat May 29, 2027`, the heading text `Daily costs carried past the plan end` and the note |
| L3 | Browser. The same, with $1,800 cash | The region holds V6's answer and no `First short day after the plan` row |
| L4 | Browser. From L2, My week sheet, then Preview and print | The sheet's first gap section shows the row `How long my money lasts` with the same sentence as the screen, the row `First short day after the plan`, the carried block and the note. The PDF is written to `artifacts/how-long/l4-beyond-plan.pdf`, its page count is noted, and it has at most 5 pages. K1 still caps Dana at 4 |
| L5 | Browser. Seeded journey in `e2e/privacy-guard.spec.ts` | Unchanged and still passing. No seed is added because no typed field is added. The money picture it reaches (a one-time cost, no daily cost) shows the not short sentence with no carried list, and its accessibility check `picture/filled` passes with the new region |
| L6 | Browser, 360 by 740. The L2 session, with the cost labelled `Abcdefghij` repeated six times (60 letters, no space) in place of `Food` | No sideways scroll on the money picture (`document.documentElement.scrollWidth` is at most `document.documentElement.clientWidth`). The carried list item reads that label, then `: $10, each day through Sat May 29, 2027`, and wraps inside the region. The region holds no button, link or field. The buttons inside `main`, in Tab order, are `My week sheet`, `Print a blank week sheet`, `Change my money and costs` and `Back to start`, as before |
| L7 | Browser. Open the entry screen from Start (`Work on my money`) | `getByRole('radiogroup', { name: 'How long is this plan?' })` has the accessible description `Choose 21 days when pay is delayed. Not sure? Choose 14 days. The money picture also shows how long this money lasts.` It holds two radios, one Tab stop (the checked radio), and the hint paragraph holds no button, link or field |
| L8 | Browser. From L2 press My week sheet, then Back | The money picture shows the same region text. Nothing is read from storage |
| L9 | Browser. Tick `I don't know` for cash and `No card`, add no cost, review | The region holds the heading `How long my money lasts` and one paragraph, `No figure yet, so how long my money lasts cannot be worked out.` It holds no list, no figure row and no `$`. The closing line `These figures cover the listed costs only. They are not an all-clear.` is still on the page |

Browser suite setup (`e2e/how-long.spec.ts`): it imports `expect` and `test` from `./accessibility-fixture.ts`, `entryCounter` from `./support/entry-count.ts` and `addCost`, `typeBalances`, `press`, `DAY_1` from `./support/typed-dana.ts`. It declares `test.use({ viewport: { width: 360, height: 740 } })`, so every row runs at 360 by 740. Each row fixes the clock with `page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))` before `page.goto('/')`, and stubs `window.print` as `e2e/week-sheet.spec.ts` does. The typed rows (L2, L3, L4, L6, L8) press `Work on my money`, call `typeBalances(page, counter, '300', null)` (L3 uses `'1800'`), call `addCost(page, counter, { label: 'Food', amount: '10', when: 'Every day', first: DAY_1, permitted: 'Cash only' })`, and press `Review my money picture`. Row L9 ticks the `I don't know` checkbox of the group `Cash` and the checkbox `No card`, adds no cost, and presses `Review my money picture`. Back in L8 is `page.goBack()`. The axe labels are `picture/fictional` (L1), `picture/filled` (L2, L3, L6, L8), `sheet/filled` (L4, on the preview), `picture/partial` (L9) and `enter/filled` (L7). L5 is the existing label `picture/filled`.

Rows H, V, M, S and L replace the outline's rows E1 to E6: E1 is H1, E2 is H2, E3 is H8, E4 is H13, E5 is H16 and V7, E6 is H23. The outline's list of things to fill in is answered by the Domain, Words, Screen, Sheet and Entry hint sections, and by rows H11 (21-day plan), H18 (withdrawal), H19 (no card), H14 (one-time cost after the plan), H16 and H17 (daily cost with its own last day).

Row notes:

- Each H row checks the figures with literal numbers written in the row. The H rows that name a PRD fixture (H1, H2, H4, H5, H6) use the PRD's literals. Where the PRD gives a figure the row repeats it: H1 Day 11 at −$7, H2 Day 11 at $0 and Day 12 at −$10, H4 Day 15 at −$47 and Day 21 at −$107, H5 Day 13 at −$7.
- Row H4 uses the `danaAgreed37` fixture directly. Today's session-level `toForecastInput` returns no effective installments, so the same figures are reached from a session only after ticket 16. The row proves the result needs no change then.
- A row asserts the whole `HowLong` value with `toEqual` where it lists every field, and a field with `toEqual` otherwise.
- Rows L1 to L9 run under the privacy guard and the accessibility fixture. Each runs an axe check on the screen it ends on, or says why it does not.

## Existing rows

These existing rows list the money picture's or the sheet's text exactly. I read `money-picture.test.ts`, `week-sheet.test.ts`, `e2e/fictional-example.spec.ts`, `e2e/week-sheet.spec.ts`, `e2e/enter-costs.spec.ts`, `e2e/enter-balances.spec.ts`, `e2e/review-fixes.spec.ts` and `e2e/guest-paths.spec.ts`.

- Edited: `week-sheet.test.ts` row S14, which lists Dana's first gap rows exactly, gains the fourth row (row S14 above). No other existing row is edited.
- Unchanged and still true, because each asserts one field, a row by label, a count scoped to another region, or equality of two runs: `money-picture.test.ts` M1 to M16 (M13 now also compares the new field across two runs); `week-sheet.test.ts` S1 to S28 (S28 reads the balances rows only; S23's three index checks read the first three rows, which keep their places); `fictional-example.spec.ts` F2 (the day table keeps its 15 rows; the new section has no table), F3 (`main` does not contain `runs short first`: Dana's `pocketAfterPlan` is null by row H1), F5 (Renee's picture has no `Card access` text) and F16 (both pictures pass the accessibility checks with the new region); `enter-costs.spec.ts` C1 (the loaded and typed pictures both carry the same section); `enter-balances.spec.ts` B8 (reads the `Money counted` region only); `week-sheet.spec.ts` K1, K2, K7 and K10 (page caps stay 4 and the `h2` list of sections is the same); `review-fixes.spec.ts` R11 (no word of Dana's sheet breaks; it must still pass with the new row) and R12 (no figure splits across lines; the new region holds no `$` figure for Dana and wraps as the other sections do); `guest-paths.spec.ts` (no money entered, so no picture).
- If an existing row fails for another reason, stop and ask the owner. Do not edit its expected value.

## Readings

The ticket is built on these defaults. The owner confirms or changes each.

| Reading | Default taken |
|---|---|
| The function takes a `ForecastInput`, not a session | `howLong(input)`. Both callers already hold the input from `toForecastInput`, and the unit rows use the fixtures |
| How the result shares the arithmetic | `forecast.ts` exports two internal helpers, `stepLedgers` and `scanShortfalls`, and `index.ts` exports only `forecast` from it. The same code runs for 14, 21 and 180 days |
| After-plan dates | Written with `dayLabel`: weekday, month, day and year, with no day number (`Sat May 29, 2027`). The look-ahead end is named by its date and by "180 days from Day 1" |
| Where the section sits | Directly under the lead, before `Payment method unresolved`, in every state |
| First short day inside the plan | Not repeated. The section says "shown above" and prints no figure. The money left on the last covered day is never printed, because a partial figure cannot appear without its lines |
| Pocket row after the plan | Shown only when it is after the plan end and comes before the combined first short day (or the money is not short). A pocket short inside the plan stays the lead's own row |
| What counts as carried | A daily cost with an applied occurrence after the plan end. Its line gives its own amount and the last date it counts. A carried cost with an unknown amount is listed and says `I don't know` |
| When the counting note prints | Whenever the result is beyond the plan: short after the plan end, or not short. It is not printed when the first short day is inside the plan, or with no figure |
| Wording for a zero balance | `covers` and `is not short` are used. "Covered" after "is" and "safe" are not used. A day at exactly $0 is covered. No balance figure is printed, and the page's closing line `These figures cover the listed costs only. They are not an all-clear.` stays |
| Plan length hint | The existing sentence `Choose 21 days when pay is delayed.` is kept, and the owner's sentences follow it |
| Paper layout | One row, plus up to two rows, one block and one paragraph inside the existing first gap section. The label is `How long my money lasts`, the same as the screen's heading |
| Page cap for a sheet beyond the plan | At most 5 pages, asserted by row L4 on one typed session. Dana stays at 4. Nothing else is capped. A sheet with several added sections ticked together is measured by ticket 24 |
| Words checked against banned phrases | Every string is written out in this ticket. The owner reads them at the Gate 2 review: the seven answers, `This leaves something out.`, the four labels, the carried heading, the note and the hint |
| The row for a pocket after the plan, same day | Not shown. A pocket that runs short on the same day as the combined figure adds no row |
| Costs dated after Day 180 | Left out of the result. The note says the count stops at 180 days |
| A short day after the plan with no covered day before it | Cannot happen. `describeHowLong` throws a fixed `Error` (row V14) instead of printing a guess |
| Axe labels and browser setup | Written out in the row notes: viewport 360 by 740, fixed clock, the helpers named there |

## Not in this ticket

- A third plan length, a change to the plan end, or any change to `forecast`'s result, to `PlanWindow` or to a frozen type.
- A control that lets the person choose a scenario, a number of days or a daily amount. The look-ahead is the constant 180.
- A typed field, a seed, a new screen id or a new Tab stop. Nothing is typed back from the new rows, and the return values and the Check line do not carry them.
- Any figure of money left on the last covered day, a per-day table beyond the plan, a chart, or advice about work or income.
- Expected pay in any figure. The blank week sheet.

## For the tickets after this one

Tickets 16 to 35 were written before this result existed. An implementer who meets an exact list of the money picture's lines, of the first gap section's rows or blocks, or of a sheet's page count in one of them adds this ticket's lines to it and says so in the Done note. Tickets 16 and 18 add effective terms to the forecast input and need no change here; their rows may cite row H4. Ticket 22's five-page cap and ticket 24's page measurements include the rows this ticket adds. If a later ticket makes a page cap fail with these rows present, it stops and asks the owner instead of cutting text.

## Comments

- Done 2026-12-01: `vp run check` exit 0 on 5457d66, rerun by the coordinator (734 unit tests in 43 files, 225 Chromium browser tests, 224 on WebKit with P9 skipped; first load 110,511 bytes gzip); matrix: H1 to H28 and P1 to P7 in `how-long.test.ts`, V1 to V14 in `words.test.ts`, M17 to M24 in `money-picture.test.ts`, S14 edited and S29 to S36 in `week-sheet.test.ts`, L1 to L4 and L6 to L10 in `e2e/how-long.spec.ts`, L5 as the seeded journey in `e2e/privacy-guard.spec.ts`, all tested; review at 56bcc27 by three opus reviewers with a skeptic: an independent day-by-day reference that imports no product code agreed with `howLong` on 27,000 generated cases; `forecast` at 8c76847 and at 56bcc27 gave identical results on 3,605 inputs, and inside the plan `howLong` equals `forecast` day for day; the screen, the preview and the PDF agreed in 18 typed states at 360 and 1280. No figure was wrong. One design gap was found and fixed in 5457d66 on the owner's decision of 2026-12-01: when cash or card runs short before the combined figure, or the combined figure is never short, the answer opens with `<Cash|Card> runs short first on <date>, shown <above|below>. Counting cash and card together, ` followed by the answer this ticket's Words table gives, with its first letter in lower case; `HowLong` gained the field `pocketFirst` for it. That rule is not in the Words table above and stands as written here. 5457d66 itself rests on its rows P1 to P7 and L10, the full check and the coordinator's hand check of rows P2 and P3, with no further independent review. Other departures: the extraction is its own commit, 5baca86; row S34's screen half is row "M24 screen and paper agree" in `money-picture.test.ts`, because a sheets test may not import the screens; "the W10 session" in M24 is `withdrawalSession(available)`; rows H9 to H12 assert the whole outcome with `toEqual`. Pages: Dana 4, a sheet whose answer reaches past the plan 4. Open: with a plan length that is neither 14 nor 21, which no session can hold, `forecast` now throws a different message and `howLong` does not throw; the result gives a date and not a count of days. Not deployed: the demonstration address still serves d4d7953.
- Follow-up 2026-12-01, on the owner's instruction after trying the demonstration address: the result was not findable from the plan question and gave a date with no count of days. Built in 96a0372 and 9c2b4a0; `vp run check` exit 0 on 9c2b4a0, rerun by the coordinator (749 unit tests in 43 files, 229 Chromium browser tests, 228 on WebKit with P9 skipped). What changed against the text above: the plan question has a third choice, `I'm not sure. Show me how long my money will last`, which is a choice on the form only and sets a 14 day plan; while it is checked the line `The plan is set to 14 days. After Review, the money picture shows how long this money covers the costs I entered, up to 180 days.` shows under the group and is read with it; the choice is kept only across the entry screen's own accepted Review of the same session; the group's hint is `Choose 21 days when pay is delayed.` again, so the Entry hint section above no longer holds; every answer that names a last covered date also says ` for <N> days from the day I counted it,` before `through <date>`, with `1 day` in the singular, counted from the count day through the last covered day, both included; `HowLong` gained `asOfDay`. The expected strings of rows V1, V2, V4, V5, V8, V9, V12, V13, P2, P3, P5, P6, M17 to M19, M21, S14, S29, S30 and L7 were changed for this, each with its count worked by hand, on the owner's instruction. Rows added: D1 to D6, U1 to U9, L11 to L14. Review at 96a0372 by one opus reviewer: its own date arithmetic matched the count in 3,000 generated cases, the third choice gave results identical to 14 days in every probe, and at 360px the result starts 391px down the money picture; approve with three follow-ups, all fixed in 9c2b4a0, which had no further independent review. Deployed on the owner's word: the demonstration address serves `build-commit` 9c2b4a0.
