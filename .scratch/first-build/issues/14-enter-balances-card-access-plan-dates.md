# 14: Enter balances, card access, plan dates

**What to build:** A person opens Work on my money from the start screen and fills in the top of the Enter money and costs screen: the date of Day 1, a 14 or 21 day plan, the cash they hold, the money on their release card, whether the card can be used, any cash they took out of the card with its fee, and any pay they expect. Every amount can be left blank or answered "I don't know", and the card can be answered "No card". Pressing Review my money picture saves the answers into the in-memory session and opens the money picture. A typing mistake shows a message in words beside its field and changes nothing else. This ticket also writes `parseMoney`, the five shared field parts, the fixed words for choices, and the pure functions that turn the form into session commands. Ticket 15 adds the costs section to the same screen.

**Blocked by:** 05, 10

**Status:** done

**Claimed by:** claude@local, 2026-12-01

**Baseline:** f80d8565797f06633cf23044a5a078bad62a7049

**Phase:** 2

**Verify:** 2

**Decision references:** spec: Revised Plan; Domain model (amount states, snapshot, withdrawal, income expectation, the last bullet on `parseMoney`); Forecast rules (Day 1, the plan window, withdrawals, usable total); Session and updates (first two bullets); Shared parts and accessibility; Privacy by construction (the seeded journey); Content register (last bullet, on fields); Sheets and print (the return block table, lines 1 to 8, which set the order of this form); Open Points rows on a day outside the plan and on the Day 1 lock; Build, check and deploy (withdrawal and expected pay entry in ticket 14). PRD: FR01, FR02, FR03, FR07, FR08, FR09, AC3, AC11 (unknown card access is partial), the Dana fixture. `DESIGN.md`: Words; Screens (Enter money and costs, sketch w4); States (Empty, Filled, Partial, Error); Interaction and accessibility. `docs/stack.md`: Styling, Browser tests. `.agents/rules/product-invariants.md`: 1, 2, 5, 9. Tickets 03, 04 and 05: types, `apply`, the withdrawal rules, the fixtures. Review round 2: F107 (the withdrawal rules reach the form), F116 (work in memory).

- [x] `src/packages/domain/parse-money.ts` holds `parseMoney` with the signature and rules in the parseMoney section, and `index.ts` exports it with its two types.
- [x] `src/packages/domain/words.ts` holds the five word maps and the two words in the Words section, value for value, and `index.ts` exports them.
- [x] The five parts `MoneyField`, `DayPicker`, `DateField`, `TextField` and `StatusChoice` exist under `src/ui/parts/` with the props and behaviour in the Shared parts section. Every control on the screen is rendered through one of them or is a native button.
- [x] `entry-form.ts` holds the types and functions in the Entry form section. It has no React import.
- [x] The screen follows the Screen section: its sections, labels, order, fixed lines and buttons.
- [x] The start screen shows Work on my money, and it opens this screen. The money picture has the text button `Change my money and costs`, which opens this screen.
- [x] The named checks pass: `pnpm check` runs the unit suite `amount-input` (file `src/packages/domain/amount-input.test.ts`) and the browser suite `enter-balances` (file `e2e/enter-balances.spec.ts`), and both are green.
- [x] Every row in the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids each test file covers.
- [x] Expected values in tests are literals. None is computed by the code under test and none is edited to make a test pass. A failing expectation stops the ticket, which asks the owner.
- [x] Money is never held as a float. `parseMoney` reads digits as text and builds integer cents. No blank or unknown amount becomes zero.
- [x] Every field has `autocomplete="off"` and `spellcheck` false. No field asks for a name, an address or any identifier.
- [x] The session changes only through `apply`. A failed Review leaves the session the same object and leaves every typed value on the screen.
- [x] A draft that was not reviewed is dropped when the document is left, when it is restored from the back/forward cache, and when a `clear` command is accepted, as The draft section says.
- [x] The seeded journey in the `privacy-guard` suite types the six seeds in the Seeds section through this screen and still passes.
- [x] The browser suite runs under the privacy guard and the shared accessibility fixture on every state it visits.
- [x] No type, field or name from tickets 03, 05, 06, 09 or 10 is renamed, removed or given a new meaning. If a row cannot pass without that, the ticket stops and asks the owner.
- [x] The working name of the site appears in no file this ticket adds or changes.
- [x] One independent review of the diff is recorded in the ticket before it is marked done.

## Target files

`<entry>` below is the id that ticket 06's screen id table gives to the Enter money and costs screen. This ticket does not add a screen id.

| File | Change |
|---|---|
| `src/packages/domain/parse-money.ts` | New. `parseMoney`, `MoneyParse`, `MoneyParseError` |
| `src/packages/domain/words.ts` | New. The five word maps and the two words |
| `src/packages/domain/index.ts` | Export the new names |
| `src/packages/domain/amount-input.test.ts` | New. Rows A1 to A30 |
| `src/ui/parts/field-values.ts` | New. `MoneyDraft`, `DayDraft`, `amountOfDraft`, `draftOfAmount`. No React import |
| `src/ui/parts/money-field.tsx`, `day-picker.tsx`, `date-field.tsx`, `text-field.tsx`, `status-choice.tsx` | New. One part each, with a CSS Module of the same name beside it |
| `src/ui/screens/<entry>/entry-form.ts` | New. The draft types and the pure functions |
| `src/ui/screens/<entry>/entry-form.test.ts` | New. Rows F1 to F23 |
| `src/ui/screens/<entry>/` | The screen component and its CSS Module, in the file names ticket 06 uses for a screen |
| `src/ui/shell/memory.tsx` from ticket 06 | Add the draft slot and `dropEntryDraft`, as The draft section says |
| `src/ui/shell/leave-rules.ts` from ticket 10 | `useLeaveRules` calls `dropEntryDraft` on `pagehide` and on a `pageshow` with `persisted` true |
| The Clear my work screen from ticket 10 | Call `dropEntryDraft` after its `clear` command is accepted |
| The start screen from ticket 06 | Show Work on my money |
| The money picture screen from ticket 10 | Add the text button `Change my money and costs` beneath its primary button, above `Back to start` |
| `src/ui/screens/money/money-picture.ts` from ticket 10 | Changed: the card access line, the pay method and the confirmed line read `cardAccessWords`, `payMethodWords` and `triWords` in place of ticket 10's literals. The words are the same, so no text on the money picture changes and ticket 10's rows M1, M5 and F4 still pass |
| `e2e/enter-balances.spec.ts` | New. Rows B1 to B19 |
| The seeded journey in the `privacy-guard` suite | Add the six seeds |

If a part listed here already exists because an earlier ticket reached it first, this ticket reuses it and adds only what is missing.

## parseMoney

```ts
// src/packages/domain/parse-money.ts
import type { Cents } from './types'

export type MoneyParseError = 'notANumber' | 'negative' | 'tooManyDecimals' | 'tooLarge'
export type MoneyParse =
  | { ok: true; amount: { kind: 'known'; cents: Cents } | { kind: 'notEntered' } }
  | { ok: false; error: MoneyParseError }

export function parseMoney(text: string): MoneyParse
```

`parseMoney` reads what a person typed in an amount box. "I don't know" and "No card" are choices on the field, not text, so `parseMoney` never returns them. The checks run in this order, and the first that matches is the result.

1. Leading and trailing white space is removed. If nothing is left, the result is `notEntered`.
2. If the first character is a hyphen `-` or the minus sign U+2212: when the rest, with white space removed from its start, has the shape in step 3 with any number of digits after the point, the error is `negative`. Otherwise the error is `notANumber`.
3. The shape is: an optional `$`; optional spaces; then whole dollars; then an optional point with digits. Whole dollars are either ASCII digits only, or one to three digits followed by one or more groups of a comma and exactly three digits. Whole dollars may be missing when a point and at least one digit follow, as in `.50`. A point with no digit after it is allowed when whole dollars are present, as in `12.`. Text with any other character, with a space inside the number, with no digit at all, or with a comma in any other place gives `notANumber`.
4. More than two digits after the point gives `tooManyDecimals`.
5. The commas and any leading zeros are removed from the whole dollars. If more than six digits remain, the error is `tooLarge`.
6. The cents are the whole dollars times 100 plus the digits after the point, where one digit counts as tens of cents and no digit as zero. The work is done on integers parsed from the digit text. No `parseFloat`, no `Number` on text with a point, and no multiplication of a fraction.

The largest accepted amount is `999999.99`, which is `MAX_CENTS`.

## Words

The same word is used on the screen and, from ticket 23, on paper. Ticket 15 adds the maps for costs to this file.

```ts
// src/packages/domain/words.ts
import type { CardAccess, PayMethod, Tri } from './types'

export const planLengthWords: Record<14 | 21, string> = { 14: '14 days', 21: '21 days' }
export const cardAccessWords: Record<CardAccess, string> =
  { available: 'Available', unavailable: 'Not available', unknown: "I don't know" }
export const reflectedWords: Record<'yes' | 'no', string> =
  { yes: 'Yes, already included', no: 'No, not yet' }
export const payMethodWords: Record<PayMethod, string> =
  { cash: 'Cash', check: 'Check', directDeposit: 'Direct deposit', payCard: 'Pay card', other: 'Another way', unknown: "I don't know" }
export const triWords: Record<Tri, string> = { yes: 'Yes', no: 'No', unknown: "I don't know" }
export const unknownAmountWord = "I don't know"
export const noCardWord = 'No card'
```

## Shared parts

Each part renders a native control, takes its value and an `onChange` from its parent, and holds no state of its own. Each sets `autocomplete="off"` and `spellcheck={false}` on any text input. When `error` is set, the part renders it as text in an element with id `<id>-error`, sets `aria-invalid="true"` on the control and points `aria-describedby` at the error. A `hint` is rendered as text with id `<id>-hint` and is also named in `aria-describedby`. Every control is at least 2.75rem tall and uses the focus outline from ticket 06. Styles come from a CSS Module and the custom properties of ticket 06. No part uses a `style` attribute.

```ts
// src/ui/parts/field-values.ts
import type { Amount, LocalDate, MoneyParse } from '../../packages/domain'

export type MoneyDraft = { text: string; choice: 'typed' | 'unknown' | 'noCard' }
export type DayDraft =
  | { kind: 'none' }                   // nothing chosen yet
  | { kind: 'day'; date: LocalDate }   // picked from the list of plan days
  | { kind: 'other'; date: string }    // typed in a DateField. '' while empty
  | { kind: 'unknown' }                // the "I don't know" or "No date" option
  | { kind: 'planEnd' }                // the "Through plan end" option

/** typed: parseMoney(text). unknown: ok with { kind: 'unknown' }. noCard: ok with { kind: 'notApplicable' }. */
export function amountOfDraft(draft: MoneyDraft):
  | { ok: true; amount: Amount }
  | { ok: false; error: import('../../packages/domain').MoneyParseError }
/** known: text is formatAmount(amount), choice 'typed'. notEntered: text '', 'typed'.
 *  unknown: text '', 'unknown'. notApplicable: text '', 'noCard'. */
export function draftOfAmount(amount: Amount): MoneyDraft
```

| Part | Props | Renders |
|---|---|---|
| `TextField` | `id`, `label`, `hint?`, `value: string`, `onChange(value: string)`, `maxLength: number`, `error?` | A `label` and an `input type="text"` with `maxLength` |
| `DateField` | `id`, `label`, `hint?`, `value: string`, `onChange(value: string)`, `error?` | A `label` and an `input type="date"`. The value is `'YYYY-MM-DD'` or `''` |
| `StatusChoice` | `id`, `legend`, `hint?`, `options: { value: string; label: string }[]`, `value: string \| null`, `onChange(value: string)`, `error?` | A `fieldset` with a `legend` and one native radio input with its `label` for each option, all sharing the name `id` |
| `MoneyField` | `id`, `label`, `hint?`, `value: MoneyDraft`, `onChange(value: MoneyDraft)`, `allowUnknown: boolean`, `allowNoCard?: boolean`, `error?` | A `fieldset` whose `legend` is the label. Inside: an `input type="text" inputmode="decimal"` with the visible label `Amount in dollars`; when `allowUnknown`, a native checkbox labelled `I don't know`; when `allowNoCard`, a native checkbox labelled `No card` |
| `DayPicker` | `id`, `label`, `hint?`, `plan: PlanWindow \| null`, `from?: LocalDate`, `value: DayDraft`, `onChange(value: DayDraft)`, `otherDate?: { optionLabel: string; fieldLabel: string }`, `unknownLabel?: string`, `planEndLabel?: string`, `error?` | A `label` and a native `select`. When the value is `other`, a `DateField` beneath it with the label `fieldLabel` |

Where the id sits. The part's `id` goes on the control that takes focus, and that control carries `aria-invalid` and `aria-describedby`. When a field has an error, focus moves to this control.

- `TextField` and `DateField`: the input.
- `MoneyField`: the text input. The fieldset has no id.
- `DayPicker`: the select. The `DateField` beneath it has the id `<id>-date`.
- `StatusChoice`: the fieldset, which carries `aria-describedby`. `aria-invalid` is not valid on a fieldset, so it is set on each radio input. Focus for an error moves to the first radio input.

Rules for `MoneyField`:

- Ticking `I don't know` sets the choice to `unknown`. Ticking `No card` sets it to `noCard`. Ticking one unticks the other. Unticking sets the choice back to `typed`.
- While the choice is not `typed`, the text input is disabled and its text is kept, so unticking brings the text back.
- Typing sets the text and leaves the choice `typed`.

Rules for `DayPicker`:

- The first option is `Choose a day` and stands for `none`.
- Then one option for each plan day from `from`, or from the plan start when `from` is not given, through the plan end. The option's text is `dayLabel(plan, date)`, for example `Day 5, Sat Dec 5`.
- Then, each only when its prop is given, in this order: the `planEndLabel` option, the `otherDate.optionLabel` option and the `unknownLabel` option.
- When `plan` is null the select is disabled and the hint reads `Enter Day 1 first.`

## Entry form

```ts
// src/ui/screens/<entry>/entry-form.ts
import type { CardAccess, LocalDate, PayMethod, Session, Tri, WithdrawalId } from '../../../packages/domain'
import type { DayDraft, MoneyDraft } from '../../parts/field-values'

export type WithdrawalDraft = {
  id: WithdrawalId | null     // null for one not saved yet
  key: string                 // the id, or 'new1', 'new2' and so on for an unsaved one
  on: DayDraft
  cashReceived: MoneyDraft
  fee: MoneyDraft
  reflected: boolean | null   // null means not answered
}
export type IncomeDraft = {
  expectedOn: DayDraft
  amount: MoneyDraft
  usableOn: DayDraft
  method: PayMethod
  confirmed: Tri
}
export type EntryDraft = {
  planLocked: boolean
  start: string               // the DateField value. '' while empty
  lengthDays: 14 | 21
  time: string
  asOf: LocalDate | null      // the stored snapshot's as-of date, or null when there is no snapshot
  cash: MoneyDraft
  card: MoneyDraft
  cardAccess: CardAccess | null   // null means not answered
  withdrawals: WithdrawalDraft[]
  income: IncomeDraft | null
}

export type FieldKey = string
export type FieldError = { field: FieldKey; message: string }
export type SubmitResult =
  | { ok: true; session: Session; commands: import('../../../packages/domain').Command[] }
  | { ok: false; errors: FieldError[] }

export function toEntryDraft(session: Session, today: LocalDate): EntryDraft
export function setDraftPlan(draft: EntryDraft, start: string, lengthDays: 14 | 21): EntryDraft
export function formAsOf(draft: EntryDraft, session: Session): string
export function submitEntry(draft: EntryDraft, session: Session): SubmitResult
export function errorSummary(count: number): string
```

Field keys: `start`, `lengthDays`, `time`, `cash`, `card`, `cardAccess`, `w:<key>:on`, `w:<key>:cashReceived`, `w:<key>:fee`, `w:<key>:reflected`, `pay:expectedOn`, `pay:amount`, `pay:usableOn`, `pay:method`, `pay:confirmed`. A field key is also the `id` of that field's part.

### toEntryDraft

- With no plan: `start` is `today`, `lengthDays` is 14 and `planLocked` is false. With a plan: its start and length, and `planLocked` is `session.dayOneLocked`.
- With no snapshot: `time` is `''`, `asOf` is null, cash and card are `{ text: '', choice: 'typed' }` and `cardAccess` is null. With a snapshot: `time` is its time or `''`, `asOf` is its date, cash and card are `draftOfAmount` of their amounts, and `cardAccess` is the stored access, or null when the card amount is `notApplicable`.
- One `WithdrawalDraft` for each stored withdrawal, in stored order, with `key` equal to its id. `on` is `{ kind: 'day' }` when the date is inside the plan and on or after the as-of date, and `{ kind: 'other' }` otherwise.
- `income` is null when the session has none. Otherwise each date is `{ kind: 'unknown' }` when unknown, `{ kind: 'day' }` when inside the plan, and `{ kind: 'other' }` when outside it.

### setDraftPlan

Returns the draft with the new start and length. Every `DayDraft` of kind `day` in the draft whose date is no longer inside the new plan, or for which the new start is not a valid date, becomes `{ kind: 'none' }`.

### formAsOf

`formAsOf(draft, session)` gives the form's as-of date. `session` is the session the draft was built from. The screen and `submitEntry` both read the date from this function.

- It is `draft.start` when `draft.asOf` is null.
- It is `draft.start` when `planLocked` is false and `draft.asOf` equals the stored plan's start. Day 1 and the first count are one field, so a changed Day 1 moves the as-of date with it. `apply` does the same on an accepted `setPlan`, as ticket 03 says, so no command is needed to move the stored date.
- Otherwise it is `draft.asOf`.

### submitEntry

The form's as-of date is `formAsOf(draft, session)`.

Step 1, the form's own checks. Every failing check adds an error, in the order of the form. If any error was added, the result is `{ ok: false, errors }` and no command is built.

| Field | Check | Message |
|---|---|---|
| `start` | Empty, when `planLocked` is false | `Enter the date for Day 1.` |
| Any amount | `amountOfDraft` gives `notANumber` | `Enter an amount in dollars, such as 12 or 12.50.` |
| Any amount | `negative` | `Enter an amount of $0 or more.` |
| Any amount | `tooManyDecimals` | `Use no more than two digits after the point.` |
| Any amount | `tooLarge` | `Enter an amount up to $999,999.99.` |
| `w:<key>:on` | Kind `none` | `Choose the day of the withdrawal.` |
| `w:<key>:on`, `pay:expectedOn`, `pay:usableOn` | Kind `other` with an empty date | `Enter the date.` |
| `w:<key>:cashReceived` | Blank | `Enter the cash received.` |

Step 2, the commands. They are built in this order and each is sent only when its rule says so.

1. `removeWithdrawal` for each stored withdrawal whose id is in no draft.
2. `setPlan` with the draft's start and length, when `planLocked` is false and the session has no plan or its plan differs from the draft.
3. `setSnapshot`, when the session has no snapshot, or the time, the cash amount, the card amount or the card access would differ from what is stored. The time is the draft's time, and an empty time or one of spaces only compares equal to a stored null. The card access sent is `cardAccess`, or `unknown` when it is null or the card choice is `noCard`, and the access compared is the access sent. A changed as-of date alone does not send `setSnapshot`: `setSnapshot` keeps the stored date, and `setPlan` has already moved it.
4. `editWithdrawal` for each draft with an id whose date, cash received, fee or flag would differ from what is stored.
5. `addWithdrawal` for each draft with no id, in draft order.
6. `clearIncome` when the draft has no income and the session has one. `setIncome` when the draft has income that differs from what is stored.

Building a value:

- A withdrawal's `on` is the date of a `day` or `other` draft. Its `reflected` is the draft's value, which may be null. `apply` sets or checks it by the date, as ticket 05 says.
- A withdrawal's fee and every other amount is the amount from `amountOfDraft`. The cash received is that amount's cents.
- For expected pay, a `DayDraft` of kind `none` or `unknown` is `{ kind: 'unknown' }`, and `day` or `other` is a known date.

Step 3. The commands are run through `apply` one after another, starting from the session given. The first rejection ends the run: the result is `{ ok: false, errors }` with one error, whose field and message come from the table below. When every command is accepted the result is `{ ok: true, session, commands }` with the last session. When no command was built, `session` is the same object that was given and `commands` is empty.

| Rejection | Field | Message |
|---|---|---|
| `dateInvalid` | The field the rejection names, on the part the command came from | `Enter a real date.` |
| `amountInvalid`, field `cashReceived` | `w:<key>:cashReceived` | `Enter the cash received as an amount above $0.` |
| `amountInvalid`, any other field | That field | `Enter an amount from $0 to $999,999.99.` |
| `timeTooLong` | `time` | `Keep the time to 20 characters or fewer.` |
| `planStartInUse` | `start` | `Day 1 cannot change while costs or withdrawals are listed. Remove them first, or clear my work and start again.` |
| `planLengthInUse`, when the stored snapshot's as-of date is after the last day of the 14 day plan | `lengthDays` | `My latest count is dated after Day 14. A count cannot be removed, so keep 21 days.` |
| `planLengthInUse`, in any other case | `lengthDays` | `A cost or withdrawal is dated after Day 14. Change or remove it first, then choose 14 days.` |
| `dateBeforePlanStart` from `setPlan` | `start` | `A cost is dated before this Day 1. Change that cost first.` |
| `dayOneLocked` | `start` | `The plan dates are fixed because a sheet was printed with them.` |
| `withdrawalAfterPlanEnd` | `w:<key>:on` | `This date is after the plan ends. Choose a day inside the plan.` |
| `withdrawalNoCard` | `w:<key>:on` | `A withdrawal needs a card. The card line says No card.` |
| `withdrawalCardNotUsable` | `w:<key>:on` | `A withdrawal needs a card that can be used. Card access is not marked Available.` |
| `reflectedNotAnswered` | `w:<key>:reflected` | `Say whether the balances already include this withdrawal.` |
| Any other rejection | The first field of the part the command came from | `This could not be saved. Check this part and try again.` |

Ticket 03 rejects a change from 21 days to 14 with `planLengthInUse` for a cost, a withdrawal or the snapshot's as-of date after the new end, and the rejection does not say which. `submitEntry` tells the count apart by reading the session it was given: the count row applies when that session's snapshot has an `asOf` after the 14th day from the plan start.

`errorSummary(1)` is `1 thing to fix. Nothing was saved yet.` For any other count it is `<count> things to fix. Nothing was saved yet.`

## Screen

The page heading is `Enter money and costs`, and the page title is the same. The sections come in the order of the return block, so that the paper and the form match.

**Intro.** One line: `Type what I have now. Leave a box blank, or choose I don't know, when I am not sure. Nothing is saved on this computer.`

**Section `Plan dates`.**

- `DateField`, id `start`, label `Day 1: the day I counted this money`.
- `StatusChoice`, id `lengthDays`, legend `How long is this plan?`, options `14 days` and `21 days`, hint `Choose 21 days when pay is delayed.` 14 days is chosen at first.
- A line of text: `Plan end: ` followed by the day label of the last plan day, for example `Plan end: Day 14, Mon Dec 14`. It is shown only while the start is a valid date.
- `TextField`, id `time`, label `Time I counted it (optional)`, `maxLength` 20.
- When `planLocked` is true, the first two fields are replaced by the text `Plan: ` followed by the day label of Day 1, ` to `, the day label of the last day, and the fixed line `These dates are fixed because a sheet was printed with them.` No `setPlan` is sent.
- When the form's as-of date differs from the start, a line of text reads `Balances counted on: ` followed by the day label of the form's as-of date.
- Changing the start or the length calls `setDraftPlan`.

**Section `Money I have now`.**

- `MoneyField`, id `cash`, label `Cash`, with `I don't know`.
- `MoneyField`, id `card`, label `Money on my release card`, with `I don't know` and `No card`.
- `StatusChoice`, id `cardAccess`, legend `Card access`, hint `Can the card be used today?`, options from `cardAccessWords` in the order `Available`, `Not available`, `I don't know`. Nothing is chosen at first. It is not rendered while the card choice is `noCard`.

**Section `Cash I took out of the card`.**

- The fixed line `A withdrawal moves money from the card to cash. Only the fee is lost.`
- A text button `Add a withdrawal`. Each press adds one group, boxed, with the legend `Withdrawal`. The button stays, so more than one can be added. The new draft is `{ id: null, key: 'new' + n, on: { kind: 'none' }, cashReceived: { text: '', choice: 'typed' }, fee: { text: '', choice: 'typed' }, reflected: null }`, where n is one more than the count of unsaved withdrawals ever added to this draft. The count starts at 0 for a new draft and does not go down when a withdrawal is removed, so a key is never used twice.
- In each group: a `DayPicker`, id `w:<key>:on`, label `Day I took the cash out`, listing the plan days from the form's as-of date, with the other-date option `An earlier date` and the field label `Date I took the cash out`. A `MoneyField`, id `w:<key>:cashReceived`, label `Cash I received`, with no choices. A `MoneyField`, id `w:<key>:fee`, label `Fee`, with `I don't know`. A `StatusChoice`, id `w:<key>:reflected`, legend `Do the balances above already include this withdrawal?`, options from `reflectedWords`, rendered only while the chosen date equals the form's as-of date. A text button `Remove this withdrawal`.
- The transfer line. It is rendered under a group when the draft's plan, cash, card, card access and that withdrawal all pass step 1, and running `submitEntry` on a draft that holds only the plan, the money and that one withdrawal, against `emptySession`, is accepted. The screen then calls `forecast(toForecastInput(session))` on that result and reads the `days` entry for the withdrawal's date.
  - When the stored withdrawal is not reflected and the fee is known: `After this transfer: cash <cash figure>, card <card figure>. Only the <fee> fee is lost.` The two figures are printed by `ProjectedAmount`, and the fee by `formatAmount`.
  - When it is not reflected and the fee is not known: `After this transfer: cash <cash figure>, card <card figure>.` The card figure carries its `does not include` line.
  - When it is reflected: `The balances already include this withdrawal. Nothing more is taken off.`
  - Otherwise no line is rendered.

**Section `Pay I expect`.**

- The fixed line `Expected pay is written down and not counted. The plan uses only money I have received.`
- A text button `Add pay I expect`. Pressing it shows the group and hides the button. The group starts with every day `none`, a blank amount, method `unknown` and confirmed `unknown`.
- In the group: a `DayPicker`, id `pay:expectedOn`, label `Day I expect it`, listing every plan day, with the other-date option `Another date`, field label `Date I expect it`, and the unknown option `I don't know`. A `MoneyField`, id `pay:amount`, label `Amount`, with `I don't know`. A `DayPicker`, id `pay:usableOn`, label `Day I can use it`, with the same options and the field label `Date I can use it`. A `StatusChoice`, id `pay:method`, legend `How it will be paid`, options from `payMethodWords` in the order of the `PayMethod` type. A `StatusChoice`, id `pay:confirmed`, legend `Has the employer confirmed it?`, options from `triWords` in the order Yes, No, I don't know. A text button `Remove expected pay`.

**Foot of the form.**

- An error summary in a polite live region, empty until a Review fails.
- The primary button `Review my money picture`.
- A text button `Print a blank week sheet`, which opens the blank week sheet the way the start screen does.

**Review.** Pressing the primary button calls `submitEntry(draft, session)`.

- On failure: each error's message is passed to its field, the summary shows `errorSummary(count)`, and focus moves to the first field with an error. The session is not touched. Every typed value stays.
- On success: the screen sends `commands`, in order, through the session store's dispatch from ticket 10, in one event handler. They were just accepted against the same session, so none is rejected. The screen then opens the money picture.

**The draft.** The draft lives in the shell's in-memory holder from ticket 06, stored with the session object it was built from. When the screen opens and the holder has no draft, or the current session is not the same object as the stored one, the screen builds a new draft with `toEntryDraft(session, today)`. So a draft survives Back and Forward inside one page load, and is rebuilt after any accepted command, an example load or a clear. `today` comes from `todayLocal()` in `src/ui/shell/today.ts`, the helper ticket 09 uses for the sheet date. This ticket does not add a second way to read the device date.

The holder's `Memory` gains one slot for this, which is null when there is no draft. The slot holds the draft, the session object it was built from, and the count of unsaved withdrawals added to it. `src/ui/shell/memory.tsx` also gains `dropEntryDraft`, which sets the slot to null. Nothing that ticket 06 or ticket 10 wrote in the holder is renamed, removed or given a new meaning.

A draft that was never reviewed must not outlive the session. A person who types amounts and does not press Review leaves the session as `emptySession`, and the leave rules of ticket 10 set the store to that same object, so the rule above would keep the draft. The draft is therefore dropped with `dropEntryDraft` in three places:

- On `pagehide`. `useLeaveRules` from ticket 10 gains this call beside L4.
- On a `pageshow` with `persisted` true. `useLeaveRules` gains this call beside L5.
- Whenever a `clear` command is accepted. The Clear my work screen from ticket 10 makes this call after its dispatch returns ok. This covers a draft typed on an empty session, followed by an example load and a clear, which brings back `emptySession`.

`useLeaveRules` stays the only code outside ticket 06's history code that touches `window` events. While the session is empty the foot line shows no `Clear my work`, as ticket 10 says, so a typed draft that was not reviewed stays in memory until the document is left. That is reading 2 in ticket 25, which the owner confirms.

## Seeds

The seeded journey gains these values, typed through this screen: cash `731.19`, card `268.43`, time `SEED-TIME-R4`, withdrawal cash received `417.07`, withdrawal fee `3.61`, expected pay amount `592.83`.

## I/O and edge cases

Amounts in the F and B rows are dollars as the PRD prints them. The Dana rows use the PRD's literals. "The plan" in the F and B rows starts on 2026-12-01 for 14 days unless the row says otherwise.

| Row | Input or state | Expected outcome |
|---|---|---|
| A1 | `parseMoney('')` and `parseMoney('   ')` | ok, `notEntered` |
| A2 | `'0'`, `'000'` | ok, known 0 |
| A3 | `'12'` | ok, known 1200 |
| A4 | `'12.5'` | ok, known 1250 |
| A5 | `'12.50'` | ok, known 1250 |
| A6 | `'12.'` | ok, known 1200 |
| A7 | `'.5'`, `'0.5'`, `'.50'` | ok, known 50 |
| A8 | `'$33'`, `'$ 33'`, `'  $33  '` | ok, known 3300 |
| A9 | `'1,250'`, `'$1,250'`, `'1250'` | ok, known 125000 |
| A10 | `'731.19'`, `'$731.19'` | ok, known 73119 |
| A11 | `'1,250.5'` | ok, known 125050 |
| A12 | `'007'` | ok, known 700 |
| A13 | `'999999.99'`, `'999,999.99'` | ok, known 99999999 |
| A14 | `'0.07'` | ok, known 7 |
| A15 | `'1000000'`, `'1,000,000'`, `'12345678'` | Error `tooLarge` |
| A16 | `'0000000012'` | ok, known 1200, because leading zeros do not count |
| A17 | `'12.345'`, `'12.500'`, `'.123'` | Error `tooManyDecimals` |
| A18 | `'-5'`, `'−5'` with U+2212, `'-12.345'`, `'- 5'`, `'-0'` | Error `negative` |
| A19 | `'-abc'`, `'-'` | Error `notANumber` |
| A20 | `'abc'`, `'12a'`, `'a12'` | Error `notANumber` |
| A21 | `'$'`, `'.'`, `'$.'` | Error `notANumber` |
| A22 | `'12 50'`, `'1 250'` | Error `notANumber` |
| A23 | `'1,25'`, `'12,5'`, `'1,2345'`, `',123'`, `'1,,250'`, `'1234,567'` | Error `notANumber` |
| A24 | `'1e3'`, `'+5'`, `'(5)'` | Error `notANumber` |
| A25 | `'5$'`, `'5 USD'`, `'$$5'` | Error `notANumber` |
| A26 | `'１２'`, typed with full-width digits | Error `notANumber` |
| A27 | `'12.5.0'`, `'1.2.3'` | Error `notANumber` |
| A28 | `'0.1'` added to `'0.2'` by parsing each and adding the cents | 30 cents exactly |
| A29 | `parseMoney(formatAmount(a))` for a known 0, 50, 1205, 3300, 125000 and 73119 | ok, with the same cents each time |
| A30 | `"I don't know"`, `'No card'` typed as text | Error `notANumber`. They are choices, not text |
| F1 | `toEntryDraft(emptySession, '2026-12-01')` | `start` is `2026-12-01`, `lengthDays` 14, `planLocked` false, `time` `''`, `asOf` null, cash and card are blank and `typed`, `cardAccess` null, no withdrawals, `income` null |
| F2 | `toEntryDraft(danaExampleSession, '2026-12-20')` | `start` is `2026-12-01`, cash text `$140`, card text `$38`, `cardAccess` `available`, `asOf` `2026-12-01`. Income: `expectedOn` is `other` with `2026-12-15`, amount choice `unknown`, `usableOn` `unknown`, method `unknown`, confirmed `no` |
| F3 | `toEntryDraft(reneeExampleSession, '2026-12-01')` | Cash text `$150`, card choice `noCard`, `cardAccess` null |
| F4 | The F1 draft with cash `140`, card `38`, access `available`, submitted against `emptySession` | ok. `toForecastInput` of the result has the window 2026-12-01 for 14 days, cash known 14000, card known 3800 with access `available`, and no costs or withdrawals. Its forecast's `usableTotal` is complete $178 |
| F5 | The F1 draft with cash `40`, card `140`, access `available`, and a withdrawal on day 2026-12-01, cash received `100`, fee `2`, reflected false | ok. `toForecastInput` of the result deep-equals `danaWithdrawalOnly`. The forecast's Day 1 is cash $140, card $38, combined $178, and `usableTotal` is $180 |
| F6 | The F1 draft with cash `140`, card `38`, access `available`, and the same withdrawal with reflected true | ok. `toForecastInput` of the result deep-equals `danaPostWithdrawalReflected`. Day 1 is cash $140, card $38, combined $178 |
| F7 | The F5 draft with reflected null | Not ok. One error on `w:new1:reflected`: `Say whether the balances already include this withdrawal.` |
| F8 | The F4 draft with cash `abc` | Not ok. One error on `cash`: `Enter an amount in dollars, such as 12 or 12.50.` No command is built |
| F9 | The F4 draft with start `''` and cash `abc` | Not ok. Two errors in this order: `start` with `Enter the date for Day 1.`, then `cash` |
| F10 | The F5 draft with the card choice `noCard` | Not ok. One error on `w:new1:on`: `A withdrawal needs a card. The card line says No card.` |
| F11 | The F1 draft with cash `40`, card `140` and access not answered | ok. The stored access is `unknown`. `usableTotal` is partial $40 with `cardAccessUnconfirmed` |
| F12 | The F1 draft with cash blank, card `38`, access `available` | ok. The stored cash is `notEntered`. `usableTotal` is `unavailable` with `cashAmountMissing` |
| F13 | `danaExampleSession` after `lockDayOne`: its draft, with cash changed to `150` | The draft's `planLocked` is true. Submit is ok, `commands` holds one `setSnapshot` and no `setPlan`, and the plan is unchanged |
| F14 | The draft of `danaExampleSession` with start changed to `2026-12-02` | Not ok. One error on `start`: `Day 1 cannot change while costs or withdrawals are listed. Remove them first, or clear my work and start again.` |
| F15 | The draft of `danaExampleSession` with `income` set to null; and the F4 draft with expected pay added and left untouched | First: ok, and the session's `income` is null. Second: ok, and the stored income has amount `notEntered`, both dates unknown, method `unknown` and confirmed `unknown` |
| F16 | The draft of `danaExampleSession`, submitted unchanged | ok. `commands` is empty and `session` is the same object |
| F17 | The F4 draft with a withdrawal on the typed date `2026-11-28`, cash received `50`, fee blank, reflected null | ok. The withdrawal is stored as reflected with fee `notEntered`, and the forecast's Day 1 is cash $140, card $38 |
| F18 | The F4 draft with `lengthDays` 21 | ok. The forecast's `window.end` is 2026-12-21 and `days` has 21 entries |
| F19 | The F5 draft with cash received blank; and with cash received `0` | First: error on `w:new1:cashReceived`, `Enter the cash received.` Second: error on the same field, `Enter the cash received as an amount above $0.` |
| F20 | `setDraftPlan` on the F5 draft, with the start changed to `2026-12-05`; and with the start changed to `''` | In both cases the withdrawal's `on` becomes `{ kind: 'none' }` |
| F21 | The F4 draft submitted. Then the draft of that result, with the start changed to `2026-12-02` by `setDraftPlan`, submitted against that result | ok. `formAsOf` of the changed draft is `2026-12-02`. `commands` is one `setPlan` and no `setSnapshot`. The stored as-of date is 2026-12-02, the forecast's `window.end` is 2026-12-15, and `usableTotal` is complete $178 |
| F22 | The F4 draft submitted. Then the draft of that result, with `cardAccess` changed to `unknown`, submitted against that result | ok. `commands` is one `setSnapshot`. The stored access is `unknown`, and `usableTotal` is partial $140 with `cardAccessUnconfirmed` |
| F23 | A session written as plain data, as in ticket 03's row E49b: a 21 day plan from 2026-12-01 with a snapshot whose `asOf` is 2026-12-18, cash known 14000, no card, and nothing else. Its draft with `lengthDays` changed to 14, submitted against that session | Not ok. One error on `lengthDays`: `My latest count is dated after Day 14. A count cannot be removed, so keep 21 days.` |
| B1 | Open the site and press Work on my money | The heading `Enter money and costs` has focus, the page title matches, and the address is still the origin |
| B2 | Type Day 1 2026-12-01, cash `140`, card `38`, choose `Available`, press Review my money picture | The money picture opens and shows `$178` |
| B3 | Type cash `40`, card `140`, `Available`. Add a withdrawal on `Day 1, Tue Dec 1`, cash received `100`, fee `2`, `No, not yet` | The line `After this transfer: cash $140, card $38. Only the $2 fee is lost.` appears. After Review the money picture shows `$178` |
| B4 | Type cash `140`, card `38`, `Available`, and the same withdrawal with `Yes, already included` | The line `The balances already include this withdrawal. Nothing more is taken off.` appears. After Review the money picture shows `$178` |
| B5 | Type cash `abc`, card `38`, time `9:30 am`, press Review | The screen stays. `Enter an amount in dollars, such as 12 or 12.50.` shows beside Cash, the cash input has `aria-invalid`, the summary reads `1 thing to fix. Nothing was saved yet.`, focus is on the cash input, and card still reads `38` and time `9:30 am`. Changing cash to `140` and pressing Review opens the money picture |
| B6 | Tick `I don't know` on Cash, card `38`, `Available`, Review | The money picture shows `no figure yet` and `missing: the cash amount` |
| B7 | Type cash `140`, tick `No card` | The Card access question is not on the page. After Review the money picture shows `$140` |
| B8 | Type cash `40`, card `140`, choose `I don't know` for Card access, Review | The money picture shows `$40` with the line `does not include: card money, access not confirmed` |
| B9 | After B2, press `Change my money and costs` on the money picture | The entry screen opens with cash `$140`, card `$38` and `Available` chosen |
| B10 | Type Day 1 2026-12-01 and choose `21 days` | The line `Plan end: Day 21, Mon Dec 21` shows. With `14 days` it reads `Plan end: Day 14, Mon Dec 14` |
| B11 | The B2 entries, then Add pay I expect: `Another date` 2026-12-15, amount `I don't know`, usable day `I don't know`, confirmed `No`, Review, then `Change my money and costs` | The money picture still shows `$178`. Back on the entry screen the pay group shows the date 2026-12-15 and the same choices |
| B12 | B2 done with the keyboard only, at 360px wide | Every field is reached with Tab, the focus outline is visible on each, and the money picture opens with `$178` |
| B13 | Inspect the fields | Each amount input has `inputmode="decimal"`. Every text and date input has `autocomplete="off"` and `spellcheck="false"` |
| B14 | The seeded journey types the six seeds and presses Review | The privacy guard reports no request beyond same-origin static GETs, no storage write, the origin as the address, and no seed in `history.state` |
| B15 | After B2, press the browser's Back, then Forward | Back shows the entry screen and Forward the money picture, with no reload, and the figure `$178` is still shown |
| B16 | Type cash `140` without pressing Review, open About and limits from the foot of the screen, then press Back | The cash input still reads `140` |
| B17 | Remove a withdrawal that was saved, then Review | The withdrawal is gone from the entry screen when it is opened again |
| B18 | Type cash `140` without pressing Review. In the page, a `pagehide` event, then a `pageshow` event with `persisted` true. Press Work on my money | Start is shown first. On the entry screen the cash input is empty and Day 1 holds today's date |
| B19 | Type cash `140` without pressing Review. Press the browser's Back, load the Dana example, press `Clear my work` in the foot line and then `Clear my work now`. Press `Back to start`, then Work on my money | The cash input is empty and the card input is empty |

## Comments

- Done 2026-12-01: `vp run check` exit 0 on 1527f6b, rerun by the coordinator (575 unit tests in 36 files, 171 Chromium browser tests, 170 on WebKit with P9 skipped; first load 100,598 bytes gzip); matrix: A1 to A30 in `amount-input.test.ts`, F1 to F29 in `entry-form.test.ts`, B1 to B13 and B15 to B20 in `e2e/enter-balances.spec.ts`, B14 as the seeded journey in `e2e/privacy-guard.spec.ts`, L1 to L5 in `leave-rules.test.ts`, G47 to G49 in the guard, all tested; review: code review by the reviewer agent on opus, rejected at 7a604c9 on one blocker (the "already include" question was missing for a typed as-of date), fixed in 052cd98, second review approve with two follow-ups, both fixed in 1527f6b. Departures: with a stored plan, `dateBeforePlanStart` from `setPlan` shows the Day 1 in-use message (row F14); an error on a choice is marked with `role="radiogroup"` and `aria-invalid` on the fieldset, because lint rejects `aria-invalid` on a radio; the `Plan end:` line is hidden while the plan is locked; rows F24 to F29, B20, L1 to L5 and G47 to G49 were added in review; the draft slot moved to `src/ui/shell/entry-slot.ts` and the clear step to `clear-work.ts`; the guard blanks a 16-hex history-state load id before the seed scan and nothing else; the "already included" answer clears when the withdrawal date or the as-of date changes, and the saved answer stands only when both are back at their saved values. Two strings not in the ticket: the pay group's legend `Pay I expect` and the fallback `This could not be saved. Check the form and try again.` Open: B12 walks the plain state only, not the withdrawal and pay boxes; no test checks that the screen and the leave rules are wired to the real slot. Deployed to the demonstration address on the owner's word, `build-commit` 1527f6b.
