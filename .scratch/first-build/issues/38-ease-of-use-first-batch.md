# 38: Ease of use, first batch

**What to build:** Two rules from the Ease of use section of `DESIGN.md`, UX1 and UX2. A person whose figures leave something out reads that first under "How long my money lasts", on the money picture and on the week sheet, before any sentence that says the money covers the costs. A person who has listed no cost is told that, and is no longer told that the money is not short on any of the 180 days. A person looking at a preview of their own sheet has a button back to the screen that holds its choices: "Change what prints" on a week sheet preview, and "Back to food assistance" on a route card or food checklist preview. No amount, day or date is worked out differently. The owner approved these recommendations on 2026-12-02 and chose UX1 and UX2 as the first batch.

**Blocked by:** 08, 23, 36

**Status:** done

**Phase:** 3

**Verify:** 2

**Claimed by:** claude@local, 2026-12-02

**Baseline:** 23db80377b25adb7e96dbd8859005013cd9a4801

**Decision references:** the owner's approval of 2026-12-02; `DESIGN.md`: Ease of use (UX1, UX2 and their rows under Checks), Words, States (Partial), Print, Interaction and accessibility; spec: Sheets and print, Shared parts and accessibility, Privacy by construction; product invariants 1, 2, 4 and 5; authored-content rule 6. Ticket 36: the Words, Screen and Sheet sections and both of its comments, which this ticket changes in the places named under Words. Ticket 09: the preview and its buttons. Ticket 23: My week sheet and its chooser. Tickets 07 and 08: the route page, the route card and the food checklist.

The owner's decisions, in the words of the recommendation the owner approved and of `DESIGN.md`:

- A partial answer opens with `These figures leave something out.`, then the line naming what is missing, then the answer. The words ` This leaves something out.` at the end of the answer go, because the opening sentence has said it.
- With no cost listed, the answer is `No costs are listed, so how long my money lasts cannot be worked out.` The sentence about the 180 days and the paragraph about how the count is made are not shown.
- A complete answer with one cost or more keeps its words. The lead of the money picture does not change.
- A preview keeps `Print this sheet` as its one primary button and keeps `Back to start`. Its new button sits before `Back to start`, and after `Copy by hand instead` where that shows. A preview of the blank week sheet gains no button.

Those sentences leave five points open, and the build needed an answer to each. The Readings section gives the answer taken. None of the five is the owner's decision yet.

- [x] `describeHowLong` returns `partialNote` and takes the number of costs listed, as the Words section gives them. Each caller passes the number of costs in the list, counted or not (rows EU26 and EU27). `how-long.ts`, `forecast.ts` and `how-long.test.ts` are not changed, so no figure, day or date is worked out differently.
- [x] A partial answer has `partialNote` set and no longer ends with ` This leaves something out.` (rows EU2, EU3, EU7, and the edited rows V9, V12, P7, M21 and the count row D6). The note follows the combined figure of the count, not a pocket figure (row EU24). The lead's sentence makes the same test on the figure at the plan end, so something left out after the plan end sets the note under a lead that leaves nothing out (row EU29).
- [x] With no cost listed and no short day, the answer is the no-costs sentence, with no counting note, whether the figure is complete or partial (rows EU1, EU4, EU5, EU28 and the edited row V10).
- [x] With no cost listed and a short day, the short answers of ticket 36 stand (rows EU6 and EU23).
- [x] Complete answers with one cost or more keep every word: rows V1 to V8, V13, P1 to P6, the count rows D1, D2, D4 and D5, M17 to M20, S14, S29, S30 and S32 pass with no expected sentence changed. Dana's and Renee's answers are the same as before.
- [x] The money picture prints the note, then the left out lines, then the answer (rows EU14, EU15). The sheet's row prints them in the same order (rows EU9 to EU11 and the edited row S31). Screen and paper agree (rows S34 and M24, with the new order).
- [x] The lead of the money picture, the Check line, the return lines and the copy-by-hand text are unchanged (rows EU12, EU13 and S35).
- [x] A week sheet preview shows `Change what prints`, which opens My week sheet with the same boxes ticked and the same figures (rows EU17, EU18). A part ticked there is on the next preview (row EU25).
- [x] A route card preview and a food checklist preview show `Back to food assistance`, which opens the route page of the place the sheet was built for (rows EU19 to EU21).
- [x] No other preview gains a button: the blank week sheet, with or without work in memory (row EU22), and every kind the preview cannot build yet (row EU16).
- [x] Each new button is a plain text button of at least 44 by 44 CSS pixels, on a line of its own at 320 and at 1280 pixels wide, with no sideways scroll at 320 pixels wide or at 200 percent text (the accessibility fixture and the own-line check, in rows EU17 and EU19). Tab reaches it in the order the screen shows, and Enter on it moves focus to the heading of the screen it opens and sets the page title, as every screen change does (rows EU17, EU19).
- [x] Every new string is checked against `bannedPhrases` by a test: the two sentences and every `partialNote` in row M24, and the two button labels in row EU16.
- [x] Nothing here writes to storage, the address, the title, the console or an error message, or adds a field to an entry state. Each new button adds one history entry, as `Back to start` does. The working name of the site appears in no file this ticket adds or changes.
- [x] The named checks pass: `vp run check` runs the unit files `words.test.ts`, `money-picture.test.ts`, `week-sheet.test.ts` and `build-sheet.test.ts`, and the browser suites `how-long`, `week-sheet`, `food-maintained` and `blank-print`, whose rows run under the privacy guard and the accessibility fixture.
- [x] Every row in the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids each test file covers.
- [x] Expected values are literals written in the rows. None is computed by the code under test, except in the agreement rows S34 and M24, which compare the sheet and the picture with what `describeHowLong` returns for the same session; the words of `describeHowLong` are pinned by the literal rows of `words.test.ts`, and the sheet's order by S31, EU9 to EU11, EU27 and the paper halves of EU28 and EU29. No figure of an earlier ticket is edited. A failing figure stops the ticket, which asks the owner.
- [x] `DESIGN.md` says that UX1 and UX2 are built, names the rows that check them, and states the readings marked "written into the brief" under Readings.
- [x] One independent review of the diff is recorded in the ticket before it is marked done.

## Target files

| File | Change |
|---|---|
| `src/packages/domain/words.ts` | Add `howLongPartial` and `howLongNoCosts`. `HowLongText` gains `partialNote`. `describeHowLong` gains the parameter `costCount` and the rules of the Words section |
| `src/packages/domain/words.test.ts` | Edit rows V9, V10, V12 and P7 and the count row D6. Add rows EU1 to EU8, EU23, EU24 and EU28. Every call passes the cost count |
| `src/ui/screens/money/money-picture.ts` | Pass the cost count to `describeHowLong`. The lead's line for a partial figure takes its second sentence from `howLongPartial`, with no word changed |
| `src/ui/screens/money/money-picture.test.ts` | Edit rows M21 and M24. Add rows EU12, EU13, EU26 and EU29 |
| `src/ui/screens/money/money.tsx` | The section prints the note, then the lines, then the answer |
| `src/packages/sheets/week-sheet.ts` | Pass the cost count. The row `How long my money lasts` takes the new order |
| `src/packages/sheets/week-sheet.test.ts` | Edit rows S31 and S34. Add rows EU9 to EU11 and EU27, and the paper half of rows EU28 and EU29 |
| `src/ui/screens/preview/build-sheet.ts` | Add `WayBack` and `wayBack` |
| `src/ui/screens/preview/build-sheet.test.ts` | Add row EU16 |
| `src/ui/screens/preview/preview.tsx`, `preview.module.css` | The new button. The class `second` of `preview.module.css`, which puts a text button on its own line, is renamed `stacked` and is then on two buttons. `food.module.css` has its own class of that name and is not touched |
| `e2e/how-long.spec.ts` | Add rows EU14 and EU15 |
| `e2e/week-sheet.spec.ts` | Add rows EU17, EU18 and EU25 |
| `e2e/food-maintained.spec.ts` | Add rows EU19 to EU21 |
| `e2e/blank-print.spec.ts` | Add row EU22 |
| `DESIGN.md` | The Ease of use section: what is built, the rows that check it, and the readings. The rest of the section was written on 2026-12-02 before this ticket, on the owner's permission to change the brief, and goes into its own commit before this ticket's |

No screen id is added. `how-long.ts`, `forecast.ts`, `types.ts`, `return-values.ts`, `src/packages/sheets/types.ts`, the screen registry, the shell, `app.config.ts`, `CONTEXT.md` and the PRD are not touched. The term "How long my money lasts" in `CONTEXT.md` still holds.

## Words

Every string a person reads in this result still lives in `src/packages/domain/words.ts`, and the money picture and the sheet print what `describeHowLong` returns.

```ts
export const howLongPartial = 'These figures leave something out.'
export const howLongNoCosts = 'No costs are listed, so how long my money lasts cannot be worked out.'

export type HowLongText = {
  /** The sentence that opens a partial answer, or null. The screen and the sheet print it before the lines and the answer. */
  partialNote: string | null
  answer: string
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
  costCount: number,
): HowLongText
```

`costCount` is the number of costs in the list the person sees under "Costs listed": `session.costs.length`, which is `input.costs.length` of the forecast input. A cost with no amount or no date is in the list and is counted here.

These rules replace the matching ones in ticket 36. Everything else in its Words section, and in its two comments, stands.

- `partialNote` is `howLongPartial` when `how` is not null and `outcome.projected.kind` is `'partial'`. It is null otherwise, and it is null when `how` is null. This is the same test ticket 36 used for the words at the end of the answer. The lead makes the same test on its own figure, at the plan end, when it says `No short day shows yet. These figures leave something out.` The count runs on past the plan end, so the two can differ: a cost with no amount dated after the plan end sets the note while the lead says `No short day in this plan for the costs listed.` (row EU29). A pocket figure that leaves something out, beside a combined figure that is complete, sets no note. Its line stays beneath that figure, in the lead or in the row after the plan (row EU24).
- ` This leaves something out.` is no longer added to `answer`, in any row.
- When `how` is null the answer is `No figure yet, so how long my money lasts cannot be worked out.`, whatever `costCount` is.
- When `costCount` is 0 and the outcome is `notShort`, `answer` is `howLongNoCosts` and `counting` is null. `leftOut` is the `lines` of the figure, as the not short rows of ticket 36 give it. `firstShortAfterPlan` is null.
- When that answer has a pocket sentence in front (`how.pocketFirst` is set), the two are separate sentences: `<Cash|Card> runs short first on <date>, shown above. No costs are listed, so how long my money lasts cannot be worked out.` The words `Counting cash and card together, ` are not used there, because the sentence that follows is not about a combined figure.
- When `costCount` is 0 and the outcome is `short`, the short answers of ticket 36 stand, word for word. A withdrawal fee larger than the money counted does this, on the day the money was counted (row EU6) or on a later day of the plan (row EU23).
- With no cost listed nothing moves after the plan end, because a withdrawal is counted only on a day inside the plan. So with `costCount` 0 a short day is always inside the plan, `pocketFirst` is always a day inside the plan, and `pocketAfterPlan` is null and `carried` is empty. The no-costs answer returns those two fields empty without reading them, as rows EU1, EU4 and EU5 assert.
- Every other row of ticket 36's table keeps its `answer`, without the suffix, and its other fields.

## Screen

In `src/ui/screens/money/money.tsx` the section `How long my money lasts` prints its children in this order, each only when it applies:

1. `<p>` holding `partialNote`.
2. `Lines` of `leftOut`.
3. `<p>` holding `answer`.
4. The two figure rows, the carried heading and list, and the counting note, as ticket 36 gives them.

The section still holds no button, link or field. `moneyPicture` passes `session.costs.length` as the fourth argument. No other field of the picture changes, and the lead still reads `No short day shows yet. These figures leave something out.` for a partial figure with no short day. Its second sentence now comes from `howLongPartial`, so the two cannot come to word it differently.

## Sheet

In `week-sheet.ts`, `factsOf` passes `input.costs.length`. The text of the row `How long my money lasts` is, joined by single spaces: `partialNote` when it is not null, each `leftOut` line in round brackets, then `answer`. The rows after it, the carried block, the counting paragraph and the closing paragraph are built as before, so a sheet with no cost listed has no counting paragraph. Nothing else on the sheet changes: the Check line, `returnLines`, the return block, the copy-by-hand text, `weekSheetFigures` and the blank week sheet are as they were.

Page caps: Dana's and Renee's rows are unchanged, so rows K1 and L4 are untouched. A partial sheet's row gains 8 characters. If a page cap fails, stop and ask the owner. Do not cut text.

## Preview

`src/ui/screens/preview/build-sheet.ts` gains:

```ts
/** Where a preview's own way back leads. */
export type WayBack = { label: string; to: ScreenId; subject: Partial<Subject> }
/** Null for a sheet that holds none of the person's choices, and for a kind the preview cannot build yet. */
export function wayBack(subject: SheetSubject | null): WayBack | null
```

| Subject | Result |
|---|---|
| `null` | `null` |
| `weekSheet` | `{ label: 'Change what prints', to: 'week-sheet', subject: {} }` |
| `routeCard` or `foodNowChecklist` with a `ref` | `{ label: 'Back to food assistance', to: 'food', subject: { place: ref } }` |
| `routeCard` or `foodNowChecklist` with `ref` null | `null` |
| `blankWeekSheet` | `null` |
| `assistanceWorksheet`, `timingRequest`, `hardshipRequest`, `cardGuide` | `null`. The preview cannot build these yet. Tickets 21, 17, 19 and 20 build them |

These are the eight kinds of `SheetKind`. The function switches on `subject.kind` and ends with a `never` check, as `sheet-view.tsx` does, so a kind added later does not compile until it has a case.

`preview.tsx` reads `wayBack` once, when it builds the sheet, from the same subject. The button therefore always belongs to the sheet on screen. When the result is not null it shows one button with the class `controls.plain`, on its own line, after `Copy by hand instead` (when that shows) and before `Back to start`. Pressing it calls `navigate(to, subject)`. Nothing else on the preview changes: the heading, the line under it, `Print this sheet`, the after-print line and the sheet itself.

- `Change what prints` leaves the subject as it is. My week sheet already reads the ticked parts from the subject's `options`, so the same boxes are ticked.
- `Back to food assistance` sets the place to the sheet's own `ref`. The route page is then the one the sheet was built for, even if another place was opened after the sheet was built and the person came back to the preview with the browser's Back (row EU21).
- The entered work is in the session, which neither button touches.

One sheet is held at a time, and only in memory. That is how the build works today, and this ticket does not change it. A preview shows the sheet now held, whichever entry of the browser's history it is reached from, as the route page shows the place now held (row M16 of `food-maintained`). A sheet opened later, the blank week sheet from the foot of the screen among them, takes the place of the one held. My week sheet reached afterwards with the browser's Back then starts from its usual boxes, as it does today.

## I/O and edge cases

Plans start on 2026-12-01, a Tuesday, and are 14 days long, so Day 4 is Fri Dec 4, Day 5 is Sat Dec 5, Day 12 is Sat Dec 12, Day 13 is Sun Dec 13, Day 16 is Wed Dec 16, Day 17 is Thu Dec 17, Day 29 is Tue Dec 29 and Day 30 is Wed Dec 30. The note is `These figures leave something out.` The no-costs sentence is `No costs are listed, so how long my money lasts cannot be worked out.` The card line is `does not include: card money, access not confirmed`. "The counting note" is `howLongCounting`.

Session X is $100 cash and a $200 card with access `I don't know`, with no cost. Only the $100 counts. Session Y is X with Food at $6 every day from Day 1 through the plan end, cash only: 100 − 6 × 16 = $4 on Day 16 and 100 − 6 × 17 = −$2 on Day 17, after the plan end. Session Z is X with Food at $8 every day: 100 − 8 × 12 = $4 on Day 12 and 100 − 8 × 13 = −$4 on Day 13, inside the plan.

Words rows are in `words.test.ts`, built with the `plain` helper that file already has.

| Row | Input or state | Expected outcome |
|---|---|---|
| EU1 | Session X, `costCount` 0 | `partialNote` is the note. `leftOut` is the card line. `answer` is the no-costs sentence. Both rows null, `carried` empty, `counting` null |
| EU2 | Session Y, `costCount` 1 | `partialNote` is the note. `answer` `If the costs I entered keep going after the plan, my money covers them for 16 days from the day I counted it, through Wed Dec 16, 2026.` `leftOut` empty. `firstShortAfterPlan` `{ label: 'First short day after the plan', date: 'Thu Dec 17, 2026', money: { figure: '−$2 short', lines: [the card line] } }`. `pocketAfterPlan` null. `carried` `[{ label: 'Food', value: '$6, each day through Sat May 29, 2027' }]`. `counting` is the counting note |
| EU3 | Session Z, `costCount` 1 | `partialNote` is the note. `answer` `My money covers the costs I entered for 12 days from the day I counted it, through Day 12, Sat Dec 12. The first short day is shown above.` Every other field empty or null |
| EU4 | $100 cash, no card, no cost, `costCount` 0. The figure is complete | `partialNote` null. `answer` is the no-costs sentence. `leftOut` empty, both rows null, `carried` empty, `counting` null |
| EU5 | No cost and a pocket short first. $0 cash, a $50 card that is available, a withdrawal of $100 cash received with a $2 fee on Day 1, not yet in the balances. Card: 50 − 102 = −$52 on Day 1. Combined: 50 − 2 = $48 on every day | `answer` `Card runs short first on Day 1, Tue Dec 1, shown above. No costs are listed, so how long my money lasts cannot be worked out.` `partialNote` null. `leftOut` empty, both rows null, `carried` empty, `counting` null |
| EU6 | No cost and short on the day the money was counted. $0 cash, a $1 card that is available, the same withdrawal. Combined: 1 − 2 = −$1 on Day 1 | `answer` `My money does not cover the costs I entered from the day I counted it. The first short day is shown above.` `partialNote` null. Every other field empty or null |
| EU7 | A cost is listed and nothing can be counted for it. $100 cash, no card, one cost named Phone with the amount `I don't know` and no date, `costCount` 1 | `partialNote` is the note. `leftOut` `['does not include: Phone, no date']`. `answer` `None of the daily costs I entered goes on after the plan. My money is not short on any of the 180 days from Day 1, through Sat May 29, 2027.` Both rows null, `carried` empty. `counting` is the counting note. The no-costs sentence is not used, because a cost is listed |
| EU8 | `how` null with `costCount` 0 | `answer` `No figure yet, so how long my money lasts cannot be worked out.` `partialNote` null. Every other field empty or null |
| EU23 | No cost and short on a later day of the plan. $0 cash, a $1 card that is available, a withdrawal of $100 cash received with a $2 fee on Day 5, not yet in the balances, `costCount` 0. Combined: $1 through Day 4, then 1 − 2 = −$1 on Day 5 | `answer` `My money covers the costs I entered for 4 days from the day I counted it, through Day 4, Fri Dec 4. The first short day is shown above.` `partialNote` null. Every other field empty or null |
| EU28 | No cost, a partial figure and a pocket short first. $0 cash, a $50 card that is available, a withdrawal of $100 cash received on Day 1 whose fee is `I don't know`, not yet in the balances, `costCount` 0. Card: 50 − 100 = −$50 on Day 1 before any fee. Combined: $50 less the fee, so the figure leaves the fee out | `partialNote` is the note. `leftOut` `['does not include: a withdrawal fee, amount not known']`. `answer` `Card runs short first on Day 1, Tue Dec 1, shown above. No costs are listed, so how long my money lasts cannot be worked out.` Both rows null, `carried` empty, `counting` null |
| EU24 | A pocket figure leaves something out and the combined figure does not. $300 cash, a $50 card that is available, Food at $12 every day from Day 1 through the plan end, `Card only`, and Bus at $1 on Day 2, `Cash or card` and `Not decided`, `costCount` 2. Card: 50 − 12 × 5 = −$10 on Day 5, without Bus. Combined: 350 − 12 × 29 − 1 = $1 on Day 29 and 350 − 12 × 30 − 1 = −$11 on Day 30 | `partialNote` null. `answer` `Card runs short first on Day 5, Sat Dec 5, shown above. Counting cash and card together, if the costs I entered keep going after the plan, my money covers them for 29 days from the day I counted it, through Tue Dec 29, 2026.` `leftOut` empty. `firstShortAfterPlan` `{ label: 'First short day after the plan', date: 'Wed Dec 30, 2026', money: { figure: '−$11 short', lines: [] } }`. `pocketAfterPlan` null. `carried` `[{ label: 'Food', value: '$12, each day through Sat May 29, 2027' }]`. `counting` is the counting note |

Sheet rows are in `week-sheet.test.ts`, and picture rows in `money-picture.test.ts`. Sessions are built with `apply` commands, as those files do today.

| Row | Input or state | Expected outcome |
|---|---|---|
| EU9 | Session X, sheet | The row `How long my money lasts` reads `These figures leave something out. (does not include: card money, access not confirmed) No costs are listed, so how long my money lasts cannot be worked out.` There is no block headed `Daily costs carried past the plan end` and no counting paragraph. The last block is the closing paragraph |
| EU10 | Session Y, sheet | The row reads `These figures leave something out. If the costs I entered keep going after the plan, my money covers them for 16 days from the day I counted it, through Wed Dec 16, 2026.` The next row is `['First short day after the plan', 'Thu Dec 17, 2026, −$2 short (does not include: card money, access not confirmed)']`. The carried block holds `[['Food', '$6, each day through Sat May 29, 2027']]`. The second-last block is the counting paragraph |
| EU11 | Session Z, sheet | The row reads `These figures leave something out. My money covers the costs I entered for 12 days from the day I counted it, through Day 12, Sat Dec 12. The first short day is shown above.` |
| EU12 | Session X, picture | `picture.howLong` deep-equals EU1's text. `picture.end.money` is `{ figure: '$100', lines: [the card line] }`. `picture.firstShort` is null and `picture.noShortLine` is `No short day shows yet. These figures leave something out.` |
| EU13 | Session Y, picture | `picture.howLong` deep-equals EU2's text. `picture.end.money` is `{ figure: '$16', lines: [the card line] }` (100 − 6 × 14). `picture.noShortLine` is as in EU12 |
| EU26 | EU7's session built with `apply` commands: $100 cash, no card, one cost named Phone with the amount `I don't know` and no date. Picture | `picture.howLong` deep-equals EU7's text: the note, `['does not include: Phone, no date']`, the sentence about the 180 days and the counting note. The no-costs sentence is not used, because `moneyPicture` passes the number of costs listed |
| EU27 | The same session, sheet | The row `How long my money lasts` reads `These figures leave something out. (does not include: Phone, no date) None of the daily costs I entered goes on after the plan. My money is not short on any of the 180 days from Day 1, through Sat May 29, 2027.` There is no list headed `Daily costs carried past the plan end`. The second-last block is the counting paragraph and the last is the closing paragraph |
| EU29 | $100 cash, no card, and one cost named Phone with the amount `I don't know` on Sun Dec 20, after the plan end. Picture | The lead's figure stops at the plan end: `picture.end.money` is `{ figure: '$100', lines: [] }`, `picture.firstShort` is null and `picture.noShortLine` is `No short day in this plan for the costs listed.` The count runs on past Dec 20: `picture.howLong` is the note, `['does not include: Phone, amount not known']`, `None of the daily costs I entered goes on after the plan. My money is not short on any of the 180 days from Day 1, through Sat May 29, 2027.`, both rows null, `carried` empty and the counting note. On paper the row `First short day` reads `none inside this plan` and the row `How long my money lasts` reads `These figures leave something out. (does not include: Phone, amount not known) None of the daily costs I entered goes on after the plan. My money is not short on any of the 180 days from Day 1, through Sat May 29, 2027.` |
| EU28, paper | EU28's session built with `apply` commands. Sheet | The row `How long my money lasts` reads `These figures leave something out. (does not include: a withdrawal fee, amount not known) Card runs short first on Day 1, Tue Dec 1, shown above. No costs are listed, so how long my money lasts cannot be worked out.` |

Browser rows. Each fixes the clock as its suite does and stubs `window.print`.

| Row | Input or state | Expected outcome |
|---|---|---|
| EU14 | `how-long`. Press `Work on my money`, type $100 cash and $200 on the card, choose `I don't know` under `Card access`, add no cost, press `Review my money picture` | The lead shows `$100` and `No short day shows yet. These figures leave something out.` In the region `How long my money lasts` the paragraphs are, in order, the note and the no-costs sentence, and the one list item, the card line, sits between them. The region holds neither `my money covers` nor `not short on any`, and not the counting note. Then `My week sheet` and `Preview and print`: the sheet's row `How long my money lasts` holds EU9's text |
| EU15 | `how-long`. The same with one cost, Food $6 every day from Day 1, `Cash only` | The region's paragraphs are, in order: the note, EU2's answer, `Daily costs carried past the plan end` and the counting note. The row `First short day after the plan: Thu Dec 17, 2026` holds `−$2 short` and the card line. The sheet's row holds EU10's text |
| EU16 | Unit, `build-sheet.test.ts`. `wayBack` for `null` and for each of the eight kinds, the two route kinds with `ref` `'san-mateo'` and with `ref` null | The results the table in the Preview section gives, each asserted whole. `findBannedPhrases` finds nothing in either label |
| EU17 | `week-sheet`. Load Dana's example, open My week sheet, untick `Handwriting space`, tick `Facts for an official application (money on hand, not income)` and `Cash on hand`, press `Preview and print` | The buttons above the sheet are, in order, `Print this sheet`, `Copy by hand instead`, `Change what prints`, `Back to start`, each on a line of its own below the one before it at 320 by 640 and at 1280 by 800, and Tab from `Print this sheet` stops on the other three in that order. Enter on `Change what prints` shows My week sheet with its heading focused and the title `My week sheet`. `Handwriting space` is not ticked, the other four parts and the application box are ticked, `Cash on hand` is ticked and the other two facts are not, and the row `End of plan, Day 14, Mon Dec 14` holds `−$37 short` |
| EU18 | `week-sheet`. From EU17's end, the browser's Back | The preview shows again, with the title `Sheet preview` and the application section on its sheet, so the button added an entry and took none away |
| EU19 | `food-maintained`. San Mateo County, `Print this route card` | The buttons above the sheet are, in order, `Print this sheet`, `Back to food assistance`, `Back to start`, each on a line of its own below the one before it at 320 by 640 and at 1280 by 800, and Tab from `Print this sheet` stops on the other two in that order. Enter on `Back to food assistance` shows Start food assistance with its heading focused and `San Mateo County, California · CalFresh` on the page. The browser's Back then shows the preview again |
| EU20 | `food-maintained`. Indiana, `Print the food checklist`, then `Back to food assistance` | Start food assistance shows `Indiana · SNAP` |
| EU21 | `food-maintained`. San Mateo County, `Print this route card`, `Back to start`, `Start food assistance`, Indiana, then the browser's Back three times, which shows San Mateo County's route card preview again. No other sheet is opened on the way. Press `Back to food assistance` | Start food assistance shows `San Mateo County, California · CalFresh` and not `Indiana · SNAP` |
| EU22 | `blank-print`. `Print a blank week sheet` from Start. Then, with Dana's example loaded, `Print a blank week sheet` from the money picture. Then the browser's Back, `My week sheet`, `Preview and print`, which shows `Change what prints`, and `Blank sheet to print` at the foot of that preview | All three times the buttons above the blank sheet are `Print this sheet`, `Copy by hand instead`, `Back to start`, and no button reads `Change what prints` or `Back to food assistance`. The third time a filled week sheet was held just before, so the button follows the sheet on screen |
| EU25 | `week-sheet`. EU17's preview, whose sheet has no section `Notes by hand`. Press `Change what prints`, tick `Handwriting space`, press `Preview and print` | The sheet has one section `Notes by hand`, its application section still holds `Cash on hand`, and its Check line is Dana's, unchanged |

Row notes:

- Each words row asserts the whole `HowLongText` with `toEqual`, and rows EU12, EU13, EU26 and EU29 assert `picture.howLong` the same way. Rows EU9 to EU11, EU27 and the paper halves of EU28 and EU29 assert the row's text with `toBe`.
- The browser rows run under the privacy guard and the accessibility fixture. A call of `a11y.check` runs at 320 by 640, at 1280 by 800 and at 640 by 800 with 200 percent text, and fails on a control under 44 by 44, on sideways scroll and on an axe finding. EU14 calls `a11y.check('picture/partial')` on the money picture and `a11y.check('sheet/partial')` on the preview. EU15 calls `a11y.check('picture/partial')` on the money picture. EU17 calls `a11y.check('sheet/fictional')` and EU19 calls `a11y.check('sheet/filled')`, each on the preview that holds the new button. The other five call `a11y.notApplicable`: `EU18 repeats the preview that EU17 checks`, `EU20 repeats the preview that EU19 checks`, `EU21 repeats the preview that EU19 checks`, `EU22 repeats the preview, which P2 checks` and `EU25 repeats the preview that EU17 checks`.
- The fixture does not look at the focus ring. Every button takes it from the one `:focus-visible` rule of the base styles, and the rendered review of this ticket looks at it.
- EU14 reads the lead from its row `Money left at the end of Day 14, Mon Dec 14`, which holds `$100` and the card line.
- EU14 and EU15 choose `I don't know` themselves. They say nothing about an untouched Card access, which row F11 of ticket 14 covers and which stays the owner's open question.

## Existing rows

These existing rows hold a sentence or a list this ticket changes. I read `words.test.ts`, `money-picture.test.ts`, `week-sheet.test.ts`, `build-sheet.test.ts` and the suites under `e2e/`.

`words.test.ts` has two sets of rows named D. The rows under `describeCost` (D1 to D6) and under `the word maps` (D7, D8) are not touched. The rows under `describeHowLong, the count of days` are D1, D2, D4, D5 and D6, with no D3. "The count row D6" below is the last of those.

- Edited, because the owner's rule changes the words: V9, V12, P7 and the count row D6 lose the suffix and gain the note. V10 has no cost, so its answer becomes the no-costs sentence and its `counting` becomes null. M21 loses the suffix and also expects the note. S31 takes the new order and the no-costs sentence, and expects no counting paragraph and no list headed `Daily costs carried past the plan end`. S34 and the picture half of M24 compare the sheet's row and the picture with `describeHowLong`, called with the cost count, in the new order, and each list of sessions gains the sessions of rows EU26 (EU27 on paper), EU28 and EU29, so a pocket sentence before the no-costs sentence, and a note under a lead that leaves nothing out, are each printed as the words give them. The banned-phrase half of M24 gains the two new sentences and each `partialNote`, and its count of texts is not lowered.
- Edited mechanically, with no sentence changed: every `HowLongText` asserted whole gains `partialNote: null` (V1 to V8, V11, M17 to M20, M22), and every direct call of `describeHowLong` in a test passes the cost count: the `words` helper of `words.test.ts`, rows V11 and V14, both halves of M24, and S34.
- Unchanged and still true: every row of `how-long.test.ts`; in `words.test.ts` the rows under `describeCost`, `the word maps` and `describePay`, and the answers of V13, P1 to P6 and the count rows D1, D2, D4 and D5; `money-picture.test.ts` M1 to M16 and M23; `week-sheet.test.ts` S1 to S30, S32, S33, S35 and S36; `e2e/how-long.spec.ts` L1 to L14 (L9 lists the region's paragraphs for a session with no figure, which has no note; L10's first paragraph is a complete answer); `e2e/week-sheet.spec.ts` K1 to K12 (K7's sheet is partial and short inside the plan, and its four-page cap must still hold); every row of `blank-print`, `food-maintained`, `food-entry-only`, `guest-paths`, `review-fixes`, `fictional-example`, `enter-balances`, `enter-costs`, `start`, `smoke` and `privacy-guard`, none of which lists the preview's buttons whole or reads the changed sentences.
- If an existing row fails for another reason, stop and ask the owner. Do not edit its expected value.

## Readings

The ticket is built on these defaults. The owner confirms or changes each. The first five are the readings of UX1 that `DESIGN.md` lists as not yet confirmed.

| Reading | Default taken |
|---|---|
| What "the cost list is empty" means | No cost in the list under "Costs listed". A cost with no amount or no date is listed, so its answer keeps the 180 days sentence, after the note and its line (rows EU7, EU26 and EU27). That sentence is then about no counted cost at all. The same holds, with no note when nothing else is left out, for a listed cost the count skips because it is marked paid or dated before the day the money was counted. Saying so would need a new sentence, for example `No cost I listed can be counted yet, so how long my money lasts cannot be worked out.`, and the owner has not chosen one. Written into the brief as a reading to confirm |
| What makes an answer partial | The combined figure of the count leaves something out. This is the test ticket 36 used. The lead makes the same test on its own figure, which stops at the plan end, so something left out after the plan end opens the section with the note under a lead that says `No short day in this plan for the costs listed.` (row EU29). Ticket 36 showed the same pair, with ` This leaves something out.` at the end of the answer. A pocket figure that leaves something out, with a complete combined figure, gets no note, and its line stays beneath it (row EU24). Written into the brief as a reading to confirm |
| Where the line that names what is missing goes when a figure row already carries it | Beneath its figure only, as ticket 36 placed it, and not repeated after the note. `leftOut` holds only the lines that no figure row carries. The recommendation read "then the line naming what is missing, then the answer", and that is the order when no short day shows (rows EU1, EU9, EU14). When a short day shows, the section reads the note, the answer, and the line beneath the first short day's figure, which is in the lead for a day inside the plan and below the answer for a day after it (rows EU2, EU3, EU10, EU11, EU15). Repeating the line after the note would print it twice. Written into the brief as a reading to confirm |
| No cost listed and the money is short anyway | The short answers of ticket 36 stand (rows EU6 and EU23). They agree with the lead, which shows the short day. They say "the costs I entered" when none is listed, because a fee made the day short, and other words would be new words for the owner to choose. The new sentence replaces only the sentence about the 180 days. Written into the brief as a reading to confirm |
| No cost listed and one pocket short first | The pocket sentence and the no-costs sentence are two sentences, without `Counting cash and card together, ` (rows EU5 and EU28). No word is new. Written into the brief as a reading to confirm |
| No figure and no cost | `No figure yet, so how long my money lasts cannot be worked out.` (row EU8) |
| The line under the third plan-length choice | Unchanged. It says the money picture shows how long the money covers "the costs I entered". With no cost entered the picture says that none is listed |
| How `describeHowLong` learns that no cost is listed | A fourth argument, the count. `HowLong` is not given a new field, so the rows of `how-long.test.ts` that assert a whole result, Dana's and Renee's among them, are not edited |
| The note on screen and on paper | Its own paragraph at the top of the section. On paper it starts the row's text |
| The lead with no cost listed | Unchanged, as UX1 says: `No short day in this plan for the costs listed.` for a complete figure |
| What `Change what prints` does to history | It adds an entry, as every button on a screen does. The browser's Back from My week sheet returns to the preview |
| What `Change what prints` is named for | What the person goes back to do, in the words of the list on My week sheet, `What prints on my sheet`. It is not the screen's own name, which the preview's heading already shows |
| Which place `Back to food assistance` opens | The place the sheet was built for |
| One sheet held at a time | Unchanged, as the Preview section says. The button belongs to the sheet on screen |
| A blank assistance worksheet, a request, a card bill request and a card guide | No button from this ticket. Tickets 21, 17, 19 and 20 build those sheets and decide their case of `wayBack` |
| Where the two button labels live | In `build-sheet.ts`, beside the function that returns them |
| Where the rule is tested | `describeHowLong`, `moneyPicture`, `weekSheet` and the browser are the places tickets 36 and 23 test. `wayBack` is tested in `build-sheet.test.ts`, beside the functions that decide what the preview can show |
| Fixed strings the owner reads at Gate 3 | `These figures leave something out.` in its new place, `No costs are listed, so how long my money lasts cannot be worked out.`, `Change what prints` and `Back to food assistance` |

## Not in this ticket

- UX3, UX4, UX5 and UX6 of `DESIGN.md`. Each needs its own ticket.
- An untouched Card access saved as "I don't know" (ticket 14, row F11), and an undo for Remove. Both stay the owner's decisions.
- Any change to a figure, a day, a date, the lead, the Check line, the return values or the copy-by-hand view.
- A way back on the copy-by-hand view, on Clear my work or on the error screen.
- The request preview's `Back to my request`, which ticket 17 builds.
- Holding more than one sheet, or the ticked boxes, apart from the one sheet in memory.

## For the tickets after this one

Tickets 16 to 35 were written before this one. An implementer who meets an exact list of the lines under "How long my money lasts", of the first gap section's `How long my money lasts` row, or of the preview's buttons in one of them applies this ticket to it and says so in the Done note. In particular:

- Ticket 17's `Back to my request` is the `timingRequest` case of `wayBack`: `{ label: 'Back to my request', to: 'request', subject: { costId } }`. It sits where this ticket puts the button, which is where ticket 17 puts it.
- Tickets 19 and 20 build the `hardshipRequest` and `cardGuide` sheets. Neither gives its preview a button back today. Each implementer asks the owner whether it takes one, and writes its case of `wayBack` either way.
- Ticket 21's preview of the blank assistance worksheet is opened from a route page. Its implementer asks the owner whether it takes `Back to food assistance`, and row A13 of that ticket lists the Tab stops either way.
- Ticket 24's row for the Sheet preview lists `Print this sheet`, `Copy by hand instead`, `Back to my request`, `Back to start`. It gains `Change what prints` and `Back to food assistance`.
- Tickets 27 and 28 show a money picture for a session re-entered from paper. Its "How long my money lasts" section follows this ticket.
- Ticket 30 walks previews with the keyboard. A week sheet preview and a route sheet preview each have one more Tab stop before `Back to start`.

## Comments

- Review 2026-12-02: `.agents/skills/code-review/SKILL.md`, two axes (standards, spec) and four lenses (edge-case-hunter, verification-gap, intent-alignment, blind-hunter), with a skeptic behind the spec, edge-case and blind reports. Every reviewer and skeptic ran on the `reviewer` agent, Claude Opus 5.5. The build and the round-1 fixes were written on Claude Fable 5.2; the fixes after round 1 were written on Claude Opus 5.5, the reviewers' model. Four rounds on the working tree against 23db803. Round 1: no blocker; concerns S1, S2, P1, P2 and nits S3 to S7, P3 to P5, fixed (rows EU26 to EU28, five readings marked the owner's to confirm, re-captured screens). Round 2: no blocker; concerns S8 (the brief said the section's note and the lead follow one figure; the lead stops at the plan end, row EU29), S9 (no check that each new button is on its own line; added to EU17 and EU19, and a mutation that drops `stacked` fails EU17), P6 (the no-costs rule contradicted reading 4) and P7 (UX6 said to set direction without the owner's ruling), and nits S10, S11, all fixed. Rounds 3 and 4 clean (nits S12 and P8 fixed), so the review stopped. Text corrections made after round 4 and not re-reviewed: P8, reading 3 naming costs the count skips, and the wording of the box on expected values. Rejected as false, unreachable or following the project's conventions: findings on a local `unreachable`, the separate `costCount`, per-spec helpers, the agreement rows S34 and M24, and history and remount paths; evidence in each round's triage. For the owner: readings 1 to 5, the note read twice, the lead and the section about different days (EU29), the label `Change what prints`, and UX4's name. 20 findings recorded as evidence, outcome open.
- Paused 2026-12-02: `vp run check` exit 0 on the working tree over 23db803 (773 unit tests in 43 files, export checks, Chromium 238 passed, WebKit 237 passed and 1 skipped, P9); matrix: `words.test.ts` EU1 to EU8, EU23, EU24, EU28 and the edited V9, V10, V12, P7 and count row D6; `money-picture.test.ts` EU12, EU13, EU26, EU29, M21, M24; `week-sheet.test.ts` EU9 to EU11, EU27, the paper halves of EU28 and EU29, S31, S34; `build-sheet.test.ts` EU16; `e2e/how-long.spec.ts` EU14, EU15; `e2e/week-sheet.spec.ts` EU17, EU18, EU25; `e2e/food-maintained.spec.ts` EU19 to EU21; `e2e/blank-print.spec.ts` EU22; review: code-review on the reviewer agent, Claude Opus 5.5; unverified: a real phone, a screen reader, a printer at paper width, intended users. Resume on the owner's word: commit the Ease of use section of `DESIGN.md` on its own, then the code and tests, then write the Done line, set Status done, tick the Done-note box and commit `Done 38: Ease of use, first batch`.
- Done 2026-12-02: `vp run check` exit 0 on c8d8f64, rerun by the coordinator after the commit (773 unit tests in 43 files, export checks, Chromium 238 passed, WebKit 237 passed and 1 skipped, P9); matrix: `words.test.ts` EU1 to EU8, EU23, EU24, EU28 and the edited V9, V10, V12, P7 and count row D6; `money-picture.test.ts` EU12, EU13, EU26, EU29, M21, M24; `week-sheet.test.ts` EU9 to EU11, EU27, the paper halves of EU28 and EU29, S31, S34; `build-sheet.test.ts` EU16; `e2e/how-long.spec.ts` EU14, EU15; `e2e/week-sheet.spec.ts` EU17, EU18, EU25; `e2e/food-maintained.spec.ts` EU19 to EU21; `e2e/blank-print.spec.ts` EU22; review: code-review, Claude Opus 5.5; unverified: a real phone, a screen reader, a printer at paper width, intended users. The design brief is 9c57d43 and the code and tests c8d8f64, committed on the owner's word of 2026-12-02. The five readings, the note read twice, the EU29 pair and the two names stay the owner's to confirm.
- 2026-12-03: the rows of this ticket that name `San Mateo County, California · CalFresh`, Indiana or the `build-sheet` ref `'san-mateo'` are read through the table in `spec.md`, Revised Plan, entry 2026-12-03 and are replaced where ticket 40 rewrites them (its rows U3 to U6 and K1 to K29). The Ease of use rules and their other rows are unchanged. No box is changed and the ticket is not reopened.
