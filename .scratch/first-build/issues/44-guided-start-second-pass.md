# 44: Guided start, second pass

**What to build:** The guided start of ticket 43, redone in the owner's quiz style so that it reaches the calendar faster. Each step is one bordered panel with a header (`Step N of 6`, a segmented progress bar and `N answered`), the question, and a footer with `← Back` on the left and `Next →` on the right. The things a person can answer are buttons in one wrapping row: Release card, Cash and Bank account on step 2; Food, Bus or transport and Add another cost on step 3; Rent or housing, Phone, Child support, Collection payment, Credit card bill and Add another bill on step 4; the four incomes on step 5. Pressing one opens its fields below the row, one at a time; pressing another switches. An option whose fields hold any entered information turns green and stays green, with a check mark and a hidden "has answers", so a person can see what they have filled in. Each open panel has a `Remove` button that clears its answers. The Release card panel opens with the advisory text and then asks for the amount, the card access and any card fees, and "Add a card fee" adds a fee that has an amount (or "I don't know") and a time: one day, every day or every month. Phone and Rent or housing move to Payments I owe, and the bills there ask for a real due date and "Repeats every month" or "Just once", using the monthly schedule of ticket 45. "Add another cost" and "Add another bill" take a name and can be added more than once. The finish still creates the session through Enter's own commands and opens the money picture. The mockup carries the same design and its two defects are fixed. On step 2 the line above the plan length question is split in two: "Day 1 is today, the day you count this money." stands as the lead line, and "You can change it afterwards with Change my money and costs." sits under it in muted ink, as a field hint does.

**Blocked by:** 14, 15, 28, 42, 43, 45

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-04

**Baseline:** 268f5df1c2e1b8e8771e96b50d2ebad887fe42ca

**Phase:** 3

**Verify:** 2

**Decision references:** the owner's words of 2026-12-04 with a screenshot of a quiz card (a dark rounded panel: "Question 1 of 12 · Attempt 2", a bar of 12 segments with the first filled, "0 answered", the question, radio options, a footer with "← Back" subdued on the left and "Next →" prominent on the right): "i would of liked it to be more in this style. with the options like release card, cash and such inline where if i select one, then it expands down to add items. hover and active can be one color, green when it has info that has been entered to show user they put information and its still there. this is supposed to speed up the process of getting to the results on the calendar. move this text to be the first child -> "A release card can charge fees. Which fees, and how much, depends on the card's own terms. Ask the card company how you can get your balance out and what each way costs. Asking early gives you time to decide. If you know of a fee, you can add it as a cost." I can't add card fees either (i tried). consolidate phone and rent of housing under payments I owe. other bill under everyday costs shold be called add another cost and add other costs user may have. think this through. on bills i can't even select a day to pay, it just says everyday or on day 5, bills don't work like that". The coordinator's decisions below, taken under the owner's instruction to decide by recommendation until Gate 3. Ticket 43 (every row of it that this ticket does not name stays), ticket 45 (the monthly schedule). `docs/product/PRD.md`: the start screen, FR02, FR03, FR04a, AC11. `DESIGN.md`: Direction, Colour, Layout, Words, Interaction and accessibility, States. `CONTEXT.md`: Pocket, Everyday cost, Unresolved. Product invariants 1, 2, 4, 5, 6, 8; authored-content rules 2, 6 and 7. The owner's quiz link was not fetched; the screenshot is the style reference.

## Coordinator's decisions

Each is the coordinator's, by recommendation, for the owner's read at Gate 3. None is an owner decision yet.

1. **The panel.** Each step is a bordered, rounded container with Field fill, the Field border and no shadow, like Enter's boxed fields. DESIGN.md is amended for the guided start only (proposed below). The header holds `Step N of 6` (in the polite live region, as in 43), a bar of six segments aria-hidden with one segment for each step, filled for the current step and every earlier one, and `N answered` on the right. `N` counts the steps from 2 to 5 that hold any entered information (a plan length other than 14 days counts for step 2). `N answered` is not in a live region, so typing does not announce it. The question is the step's heading and, on steps 2 to 5, the line "Choose everything that applies." (steps 2 to 4) or "Money I expect to receive" (step 5), as in 43. The "Attempt" counter and any score of the quiz are not used.
2. **The footer.** `← Back` is a subdued plain button on the left. On step 1 it returns to Start, as before. `Next →` is the one primary button, on the right and not full width (guided start only). The arrows are text characters with `aria-hidden`, so the names are "Back" and "Next". Step 1 keeps "Skip to entering my money". Step 6's primary button is "See my money picture", or "Skip to entering my money" when nothing was answered, with no arrow.
3. **The options.** Each option is a `<button type="button">` with `aria-expanded` and `aria-controls` naming its panel. They sit in one wrapping row (a flex row that wraps at 320 pixels). Pressing one opens its panel below the row and closes any other: only one panel is in the page at a time. Pressing the open one again closes it. The panels start closed on every arrival at a step, and the holder does not keep which was open. Focus stays on the button when a panel opens; Tab goes into the panel. The panel is a `fieldset` named by the option.
4. **The colours.** An option's states, from the DESIGN tokens: at rest, Field fill and Field border, Ink text. Hover and pressed share one colour, Rule (`#CBD3CC`) as a fill with Ink text, about 10 to 1; hover applies only where `hover: hover` matches, so touch does not stick. An option that holds information is Action (`#315E48`) as a fill with white text (7.4 to 1), and stays so while hovered, pressed or open. An option whose panel is open has a 3 pixel Ink border, so open and answered can show together. The check mark `✓` and the words "has answers" make the answered state readable without colour. The focus ring is the global one.
5. **What counts as information.** An option holds information when any of its fields differs from a fresh one: an amount typed or marked "I don't know", a choice made, a date picked, a name typed, a card fee added with anything in it. A bill's "Repeats" choice alone does not count, because it starts on a default. Opening a panel and typing nothing is not an answer and creates no cost. Bank account has one tick box, "I have a bank account", and holds information when it is ticked.
6. **Remove.** Each panel has a `Remove` text button (accessible name "Remove {option}") that clears every answer of that option, closes its panel and returns focus to the option. For Release card it clears the amount, the access and every fee. For Add another cost and Add another bill the buttons are "Remove this cost" and "Remove this bill" on each added item; removing the last item leaves one blank item, so the panel stays usable, and the option turns plain again.
7. **Release card.** The panel's first child is the owner's text, exactly as quoted, drawn as the three paragraphs G16 to G18 (a bordered block as in 43). Then "Money on my release card", "Card access", then the fees. "Add a card fee" is always shown below the fees. Each fee is a group named "Release card fee" (or "Release card fee, 1 of 2" when there are several) with Amount, "I don't know", How often (Every day, Every month, Once, on a date), the matching date, and "Remove this fee". A fee is a card-only cost of kind "Another bill", as in 43. A fee with nothing in it makes no cost.
8. **Why "Add a card fee" failed for the owner.** In the mockup the button is a stub: it shows a message and adds nothing (`data-toast`), and the mockup's bills cannot take a day (a day 5 is fixed in the code of `gfinish`). In the built screen row GB5 of ticket 43 passes in both browsers, so I found no defect by reading it. The builder reproduces the owner's steps against the built `out/` first. If the built screen fails, the cause is fixed and named in the Done note. If it does not, the Done note says the owner's report was the mockup. Either way rows QB5, QF1 to QF6 and MK2 are the regression rows. One thing in the built screen can read as "it did nothing": the fee's When is checked only at the last step, so a fee left unfinished shows its error there. This ticket moves that check to Next on step 2 (row QE1).
9. **Groupings.** Step 3 "Everyday costs": Food, Bus or transport, Add another cost. Step 4 "Payments I owe": Rent or housing, Phone, Child support, Collection payment, Credit card bill, Add another bill. Phone keeps the kind "Everyday (food, transport or contact)" and Rent keeps "Another bill", as in 43. Add another cost takes the kind "Everyday"; Add another bill takes "Another bill". Child support is "Court-ordered payment" and G27 stays; Collection payment is "Debt with a collector" and G28 stays; Credit card bill is "Credit card minimum" with the issuer left unanswered.
10. **Bills.** Every bill asks for Amount (Minimum payment for the credit card bill), Due date, How often (Repeats every month, Just once) and Can be paid by. Due date is a native date field (`input type="date"`) with the hint "Choose the next day it is due.", plus a tick "I don't know the date" that makes the cost "No date yet". Repeats every month starts selected for Rent or housing and Phone; Just once starts selected for Child support, Collection payment, Credit card bill and Add another bill. Picking the date and "Repeats every month" maps to ticket 45's monthly schedule, and "Just once" to a one-time cost on that date.
11. **Costs and fees.** Food, Bus or transport, Add another cost and a card fee ask for Amount, How often and Can be paid by (a fee is card only and does not ask it). How often has Every day (First day, from Enter's day list, through plan end as in 43), Every month (First due date, a date field) and Once, on a date (Date, a date field). All three offer "I don't know the date" on their date, except Every day.
12. **Add another.** "Add another cost" and "Add another bill" each open a panel with one blank item and "Add one more cost" or "Add one more bill". An item has "What it is" (Enter's label and hint, "A word or two, such as Food or Bus. No names or account numbers.", at most 60 characters), then the fields above. An item with nothing in it makes no cost. An item with anything in it and no name is refused at Next with Enter's "Write what this cost is.".
13. **Step 5.** Income keeps its fields and mapping. Its four options use the same button row and panel, and "Remove".
14. **The mockup.** It gets the same design and its two defects fixed (rows MK1 to MK6). It is not shipped.
15. **The plan line on step 2 (the owner's words of 2026-12-04, after the first plan: "`Day 1 is today, the day you count this money. You can change it afterwards with Change my money and costs.` should be separated like `Day 1 is today, the day you count this money.` and `You can change it afterwards with Change my money and costs.` as a subheading or muted text (what ever looks best) looks like too much text right now").** Ticket 43's one paragraph (G13) becomes two. The first sentence is the lead line, in the body register (`<p>`, Ink). The second sentence is a separate `<p>` directly under it in the muted hint style of a field hint (Muted ink, the size and spacing of `date-field.module.css`'s `.hint`; the guided screen gets its own class with the same tokens, not a new colour). I chose muted text over a subheading because a subheading would compete with the step's heading and with the legend of the plan question, and DESIGN.md allows three registers only. The words are exactly the owner's and are not changed. Both lines stay above the plan length question, in this order, and neither is in a live region. The muted line is read by a screen reader as the next paragraph; it is not `aria-hidden` and is not tied to the question with `aria-describedby`, because it is about Day 1 and not about the plan length. Muted ink on Paper must meet 4.5 to 1, which row QA7 checks.
16. **Ticket 46 (bank accounts) changes step 2's Bank account option, and ticket 47 (plan end date) replaces the plan length question.** This ticket does not wait for either and does not build any of their fields. Until 46 is built, the Bank account option keeps its note-only behaviour as written above: one tick, "I have a bank account", the note beside "Needs a bank or another way", and one summary line. Until 47 is built, the plan question is the current one, "How long is this plan?" with 14 days, 21 days and "I'm not sure. Show me how long my money will last". The split of decision 15 does not depend on either. When 46 or 47 is built, its ticket names the step 2 rows it rewrites; a builder of this ticket leaves a seam for them (the Bank account panel and the plan question are each one component) but writes no code for fields that do not exist yet. 46 and 47 are built only if this ticket is done with time left before the freeze, so a later reader can find step 2 in either state.

## Where this conflicts with the rules, and how the ticket handles it

| Where | Conflict | How this ticket handles it |
|---|---|---|
| `DESIGN.md`, Layout: "There are no shadows, cards, icons that carry meaning alone, images or animation" | A panel with a header and a footer in the style of a quiz card | The panel is a bordered, rounded container with Field fill and Field border, no shadow, no image and no motion, like Enter's boxed fields. The only glyphs are the text characters `←`, `→` and `✓`, each beside or with words. Proposed amendment below |
| `DESIGN.md`, Layout: "Each screen has one primary button, full width" | `Next →` on the right of the footer | It is the one primary button and the only filled one, not full width, on this screen only |
| `DESIGN.md`, Colour: Rule is for dividers only; Action is for the one primary button | Rule as the hover and pressed fill; Action as the fill of an answered option | Both are DESIGN tokens and nothing new is introduced. Deep green stays the only accent. Both pairs are checked in `tokens.test.ts` (row QA6). Proposed amendment below |
| `DESIGN.md`, Interaction and accessibility: "Days inside the plan are chosen from a list. Only the plan start is typed as a date" | A due date is a date field | The owner asked to pick a real date for a bill. The list stays for Every day. Ticket 45 proposes the same amendment |
| `DESIGN.md`: "icons that carry meaning alone" | The answered state is green with a check mark | Four cues, none alone: the fill, the `✓`, the hidden words "has answers" and the accessible name. The `✓` is text, `aria-hidden` |
| Ticket 43, Acceptance: boxes are checkboxes with the word "Selected" (G12); a chosen box keeps its typed values when unchosen; "Not in this ticket: a free-text name for a cost, or any text field" | The owner wants buttons, `Remove`, and a name for Add another | "Selected" and G12 are retired. Opening a panel is not choosing: an answer exists when information is typed. `Remove` clears it for good. The one text field is a cost's name, Enter's own "What it is" with Enter's hint and 60 character limit; no field asks for a person's name, a birth date, an address, a number or an upload (authored-content rule 7). The private-data seeds of row QB9 include a typed name |
| Ticket 43's step 3 and 4 contents (Phone and Other bill under Everyday costs) | Phone and Rent move; Other bill becomes Add another cost | The new grouping in decision 9. Ticket 43's rows that name them are rewritten, with the same expected costs (rows QM12 to QM24) |
| `authored-content.md` rule 2 and 6; PRD: "Do not recommend a universal cash-out order or guarantee a fee waiver" | The owner's advisory text, which says ask the card company and asks early | It is the text of 43 (G16 to G18), which the owner has now quoted back word for word. It names no fee type or amount, hurries no one and promises no waiver. It moves from after the fields to the panel's first child. No word of it changes |
| Product invariant 2 and FR03 (no bank-balance engine) | Bank account is now a tick box | It adds no money and no field. "I have a bank account" only turns on the note beside "Needs a bank or another way" and one summary line, as 43's Bank account did |
| Product invariant 5 | A name is typed into a field | The name is a cost's label, held in memory like every other answer, in no URL, history state, storage, log or request. Row QB9 types one |
| Invariant 4 (Dana and Renee are oracles) | Mapping rows are rewritten | Expected values of the Dana-like and Renee-like journeys stay literal and are not edited (rows QM12, QM13, QM24, QB1, QB11). A failing oracle row stops the ticket and asks the owner |
| PRD start screen: no questionnaire | The panel looks like a quiz | Same answer as 43: it asks only what Enter asks, every step is optional, and there is no score, no "Attempt", and no gate |

## Size and schedule risk

Size, my estimate and unverified: large. It rewrites the guided screen (about 540 lines), `guided-form.ts` (the answers, the rows, the mapping, the summary, the errors), the cost fields part and the browser spec that 43 wrote (21 rows, most of which choose boxes and so change from checkboxes to buttons), adds a new part for the option row, and ports the design to the mockup. The domain is not touched. About 2 to 3 working days, after ticket 45. The regression surface is the 21 guided rows in Chromium and WebKit and the a11y states `guided/empty`, `guided/filled`, `guided/error`.

Dates. Today is Fri Dec 4. The feature freeze is Tue Dec 8, the owner re-reads on Wed Dec 9, ticket 34 and Gate 3 are Thu Dec 10. With ticket 45 first (2.5 to 3.5 days, Sat Dec 5 to Mon Dec 7), this ticket would be built Mon Dec 7 to Wed Dec 9, a day after the freeze and the same day as the owner's re-read. That does not fit without a cut or a later freeze; the coordinator and the owner decide which. Dec 10 is the deadline, so a build that changes on Dec 9 gives the audits and the walk a moving target.

**Cut, if Dec 8 is at risk, in this order.** A cut is the coordinator's call, not the builder's.
1. The repeatable "Add one more cost" and "Add one more bill": each option holds one item. About 0.4 day. Rows QB6, QM22 and the "Add one more" strings go.
2. The mockup port is limited to steps 2 and 4, with the chip fix and the working card fee. About 0.5 day.
3. Split the ticket in two with no loss: 44a is everything that does not read the monthly schedule (the panel, the header and footer, the option row and its colours, Remove, the Release card panel and its fees, steps 2, 3 and 5, the groupings of step 4 with the old one-day bills) and can be built before 45 is done; 44b is the bills' due date and "Repeats every month". The board edge to 45 would then move to 44b.
Never cut: the privacy rows, the accessibility rows, the Dana and Renee rows, the card fee regression rows, and the advisory text as the first child.

## Acceptance

A box is ticked only with a test that ran and passed. The builder starts a row by seeing it fail.

- [x] Every step is one panel with a header (`Step N of 6` in a polite live region, six aria-hidden segments with the first N filled, `N answered` outside the live region), the question, the step's content and a footer with `← Back` and `Next →`. The arrows are `aria-hidden`; the names are "Back" and "Next". Back on step 1 returns to Start; step 1 still offers "Skip to entering my money". Focus goes to the step heading on every Next and Back. Rows QS1 to QS5, QB1, QB8, QB10.
- [x] The options of a step sit in one wrapping row of `<button>`s with `aria-expanded` and `aria-controls`. Pressing one opens its fields below the row, and any other closes; one panel at a time; pressing the open one closes it; focus stays on the button. Rows QO1 to QO6, QB1.
- [x] An option that holds information turns Action green with white text, `✓` and the hidden words "has answers", and stays so after its panel closes, after Next and Back, and while hovered, pressed or open. Hover and pressed on any other option share one colour, Rule. Rows QO7 to QO10, QB2, QB3, QA6.
- [x] Each open panel has `Remove`, which clears its answers, closes the panel and returns focus to the option. Add another cost and Add another bill remove one item at a time. Rows QO11 to QO14, QB4.
- [x] The Release card panel's first child is G16 to G18, word for word as the owner quoted it. It then asks Money on my release card, Card access and the fees. "Add a card fee" adds a group, any number of times; each group has Amount or "I don't know", How often with its date, and "Remove this fee". Fees map to card-only costs of kind "Another bill". Rows QF1 to QF8, QM9, QM10, QB5, MK2.
- [x] Step 3 offers Food, Bus or transport and Add another cost (repeatable, with a name). Step 4 offers Rent or housing, Phone, Child support, Collection payment, Credit card bill and Add another bill (repeatable, with a name). Every bill asks Due date (a date field), How often and Can be paid by. Rent and Phone start on "Repeats every month", the others on "Just once". Rows QM12 to QM24, QB6, QB7.
- [x] `applyGuidedAnswers` maps the new answers to an Enter draft with no second draft-to-commands code. Costs are appended in the fixed order of rows QM22. A cost with no information is not made. A date in the plan is a `day`, any other an `other`, as Enter's own `dayDraftOfDate` does. Nothing unanswered is filled and no amount is ever zero.
- [x] Errors: Next on a step refuses an amount that does not read as money and a fee, cost or bill that holds information but lacks its How often, its date, its name or its way of paying, with Enter's messages or the two new ones, beside the field, with focus on the first. The finish routes any remaining Enter error to its step. Rows QE1 to QE8, QB11.
- [x] Step 5 and step 6 behave as in ticket 43 on the new answers: the income mapping, the several-incomes line and the summary, with one line for each filled item. Rows QM25, QS6, QS7.
- [x] Privacy. The answers, including a typed name and every date, live in the one guided holder in memory, are dropped by `dropWork`, and appear in no URL, history state, storage, log or request. `history.state` stays `{ app: true, screen, load }`. Row QB9.
- [x] Accessibility. Axe at `guided/empty` (step 2, a panel open, nothing answered), `guided/filled` (step 6 with answers and a step with a green option and an open panel) and `guided/error`; at 320 by 640, 1280 by 800 and 640 by 800 at 200 percent text; no control under 44 by 44 (option buttons, Remove, Add, Back, Next, the date fields); no sideways scroll at 320; keyboard only. The a11y table's row for `guided` is updated. Rows QB10, QB12, QA1 to QA6.
- [x] Step 2's plan line is two lines, in this order above the plan question: `Day 1 is today, the day you count this money.` in the body register, then `You can change it afterwards with Change my money and costs.` in muted ink, each its own paragraph and word for word. Rows QS9, QW6, QA7, QB14, MK7.
- [x] Wording promises nothing: no string trips `findBannedPhrases`, none names a fee type, an amount or a brand, none says to hurry, none says safe, covered or fine. Rows QW1 to QW6.
- [x] Dana's and Renee's figures are unchanged: the journeys of rows QB1 and QB11 reach the PRD's figures, and every row of `forecast-fixtures.test.ts`, `how-long.test.ts`, `calendar-days.test.ts` and `apply.test.ts` passes with no expected value edited. The domain, `submitEntry` and Enter are not edited.
- [x] The mockup carries the same design, with a working "Add a card fee", a due date field on bills, and the "Pay expected, not counted" chip kept inside its cell. Rows MK1 to MK6, by the capture script, by eye.
- [x] `vp run check` exits 0 on the final tree.

## Target files

| File | Change |
|---|---|
| `src/ui/parts/option-row.tsx`, `option-row.module.css`, `option-row.test.ts` | New. The row of option buttons, one panel at a time, the colours of decision 4, the `✓` and the hidden words. Replaces `option-box.tsx` and `option-box.module.css`, which only the guided screen used; they are deleted. Rows QO1 to QO10, QA6 |
| `src/ui/screens/guided/guided-form.ts`, `guided-form.test.ts` | The new answers (see Build notes), `hasInfo`, `answeredCount`, `rowsOf`, `applyGuidedAnswers`, `stepErrors`, `errorStep`, `controlOf`, `guidedSummary`. Rows QM, QS, QE, QF |
| `src/ui/screens/guided/guided.tsx`, `guided.module.css` | The panel, the header, the footer, the option rows, the panels, Remove, and the two lines of the plan line (a `<p>` and a muted `<p>` with its own class). The finish path is unchanged |
| `src/ui/screens/guided/cost-fields.tsx` | The cost fields: Amount, How often, the date, Can be paid by. A new `bill-fields.tsx` for the bill fields (Due date, How often, the tick, Can be paid by) |
| `src/ui/screens/guided/guided-words.ts` | The strings of this ticket. G12 ("Selected"), G10's use on step 5 and G26's "Due day" are retired, and `PLAN_LINE` (G13) is replaced by `PLAN_LEAD` and `PLAN_HINT` (Q22 and Q23). The one place the owner's changes land |
| `src/ui/shell/guided-slot.ts`, `guided-slot.test.ts`, `memory.tsx` | `GuidedState` holds the new answers; nothing else changes. Rows QS8 |
| `src/ui/tokens.test.ts` (or the file that holds the colour checks) | Rows QA6: Rule against Ink; Action against Paper and Field; white on Action |
| `e2e/guided-start.spec.ts` | The rows of ticket 43 that choose a box are rewritten for buttons: GB1 to GB6, GB8 to GB10, GB12 to GB18. Rows QB1 to QB12 are new |
| `e2e/support/a11y-states.ts`, `a11y-table.ts` | `guided/empty`, `guided/filled`, `guided/error` use the new screen |
| `e2e/support/seeded-journey.ts` and any spec that walks the guided start | Same expected values; the helper presses buttons |
| `.scratch/first-build/team/mockups/2026-12-02-redesign/index.html` | The quiz-style panel, option buttons, answered state, `N answered`, a working card fee, a date field and repeat choice on bills, the chip fix. Marked Draft |
| `src/packages/domain/*`, `src/ui/screens/enter/*` | Not edited |
| `docs/product/PRD.md`, `.agents/`, `docs/agents/` | Not edited |

## Build notes

**The answers.** `GuidedAnswers` becomes:

```ts
type CostAnswer = {            // Food, Bus or transport, an added cost, a card fee
  name: string                 // '' except for an added cost
  amount: MoneyDraft           // { text: '', choice: 'typed' } when untouched
  when: 'daily' | 'monthly' | 'once' | null    // null means not answered
  first: DayDraft              // read when `when` is 'daily': Enter's day list
  date: string                 // read when `when` is 'monthly' or 'once': 'YYYY-MM-DD' or ''
  dateUnknown: boolean         // "I don't know the date": read when `when` is 'monthly' or 'once'
  permitted: PermittedMethod | null
}
type BillAnswer = {            // Rent or housing, Phone, Child support, Collection payment, Credit card bill, an added bill
  name: string                 // '' except for an added bill
  amount: MoneyDraft
  due: string                  // 'YYYY-MM-DD' or ''
  dueUnknown: boolean
  repeats: 'monthly' | 'once'  // starts 'monthly' for Rent and Phone, 'once' for the rest
  permitted: PermittedMethod | null
}
type GuidedAnswers = {
  bank: boolean                // "I have a bank account"
  cash: MoneyDraft
  card: MoneyDraft
  cardAccess: CardAccess | null
  cardFees: CostAnswer[]       // [] until "Add a card fee"
  length: LengthChoice         // starts '14'
  everyday: { food: CostAnswer | null; transport: CostAnswer | null }
  extraCosts: CostAnswer[]     // each with a name
  bills: { housing: BillAnswer | null; phone: BillAnswer | null; childSupport: BillAnswer | null;
           collection: BillAnswer | null; creditCard: BillAnswer | null }
  extraBills: BillAnswer[]     // each with a name
  income: Record<IncomeBox, IncomeAnswer | null>     // unchanged from 43
}
```

A box's entry is `null` until it is first edited, and is set to a fresh answer then. `hasInfo(answer)` is the test of decision 5. An answer that is not `null` and has no information is kept in state but is not an answer: it makes no cost, does not turn its option green and does not count in `N answered`. `Remove` sets it back to `null` (or `[]`, or a single blank item).

**The mapping.** `applyGuidedAnswers(base, answers)` is pure and returns a new `EntryDraft`.

| Answer | Draft field | Value |
|---|---|---|
| `cash` holds information | `cash` | the `MoneyDraft` unchanged |
| `card` or `cardAccess` or a fee holds information | `card`, `cardAccess` | the `MoneyDraft` unchanged and the access (null when not answered) |
| `bank` ticked | none | nothing; it turns on G24 and one summary line |
| Length `21`, `unsure` | `lengthDays`, `unsure` | `chooseDraftLength`, as in 43 |
| A card fee that holds information | one cost | label `Release card fee`, kind `otherBill`, permitted `card` through `setCostPermitted`, issuer null |
| Food, Bus or transport | one cost | labels `Food`, `Bus or transport`, kind `everyday` |
| An added cost that holds information | one cost | label the name, kind `everyday` |
| Rent or housing | one cost | label `Rent or housing`, kind `otherBill` |
| Phone | one cost | label `Phone`, kind `everyday` |
| Child support | one cost | label `Child support`, kind `courtOrdered` |
| Collection payment | one cost | label `Collection payment`, kind `collector` |
| Credit card bill | one cost | label `Credit card bill`, kind `currentCardMinimum`, issuer null |
| An added bill that holds information | one cost | label the name, kind `otherBill` |
| Income | `income` | as in 43 |

A cost row takes `amount` unchanged and its schedule from the answer. For a `CostAnswer`: `daily` is `when: 'daily'`, `first` the answer's day and `last: { kind: 'planEnd' }`; `monthly` is `when: 'monthly'` with `due` the date, or `when: 'noDate'` when `dateUnknown`; `once` is `when: 'once'` with `on` from the date by Enter's `dayDraftOfDate` (a date inside the plan is `day`, any other `other`), or `noDate` when `dateUnknown`; `when` null is Enter's own new-cost default (once, no day), which `submitEntry` rejects. For a `BillAnswer`: `monthly` is `when: 'monthly'` with `due`; `once` is `when: 'once'` with `on` as above; `dueUnknown` is `noDate`; an empty `due` gives Enter's default, which is rejected. `permitted` is the answer's, or fixed `card` for a fee. Rows are appended in this order whatever order they were filled in: the card fees, Food, Bus or transport, the added costs, Rent or housing, Phone, Child support, Collection payment, Credit card bill, the added bills; keys `newc1`, `newc2` and so on from `nextCostKey`.

**The errors.** `stepErrors(answers, step)` returns an amount that does not read as money, as in 43, and now also a missing `when` (`Choose how often.`) on a cost that holds information, a missing date (`Choose the date.` for a cost or fee that is Once, on a date; `Choose the first due date.`, ticket 45's own line, for one that is Every month; `Choose the due date.` for a bill), a missing name (Enter's `Write what this cost is.`) and a missing way of paying (Enter's `Choose how this can be paid.`), for every row on that step. So a fee left unfinished is refused at Next on step 2, not at the finish. A date before Day 1 and any other Enter error still come back from `submitEntry` at the finish and are routed to their step by `errorStep`, as in 43. Field ids are `g:cardFees:<n>:<field>`, `g:everyday:food:<field>`, `g:extraCosts:<n>:<field>`, `g:bills:housing:<field>`, `g:extraBills:<n>:<field>`.

**The panels.** The open option is screen state, not part of the holder. `OptionRow` takes `options: { id, label, answered, panel }[]`, `open`, `onOpen`. Its buttons carry the `✓` and the hidden words only when `answered`. A panel is rendered only while open; `aria-controls` points to its id. Axe accepts `aria-controls` on a closed (`aria-expanded="false"`) button to a missing id; if it does not, a closed panel is rendered with `hidden`.

**Focus.** On Next and on Back the step heading takes focus. After "Add a card fee", "Add one more cost" or "Add one more bill" the new item's first field takes focus. After a fee's "Remove this fee", focus goes to "Add a card fee"; after an item's remove, to "Add one more cost" or "Add one more bill"; after a panel's `Remove`, to its option.

**The mockup.** Its guided start is built from the same strings. `data-toast` on the card fee button is replaced by adding a fee group; bills take a date field and the two repeat choices; the picture draws a monthly bill on the days of the plan it falls on (the mockup has no 180 day run, which its notes already say). The "Pay expected, not counted" chip on the back-on-track scenario's Day 13 overflows because `.day .cchip` is `white-space: nowrap` at a fixed width in a narrow cell; the fix is to let it wrap (`white-space: normal`, `overflow-wrap: anywhere`, `min-width: 0` on the cell) and to check `scrollWidth <= clientWidth` at 390, 768 and 1280 pixels.

## Strings

Every user-facing sentence this ticket adds or changes, word for word, for the owner's read at Gate 3. Strings of ticket 43 not listed here are unchanged: G1 to G6, G7 and G8 (as the names of the buttons), G9, G14 to G25, G27 to G41. G13 is replaced by Q22 and Q23. Enter's fields, labels and messages are reused.

| Id | Where | Text |
|---|---|---|
| Q1 | The header's right side | `{n} answered`, for example `0 answered`, `1 answered`, `3 answered` |
| Q2 | The footer's left and right buttons, visible text | `← Back` and `Next →`. The arrows are `aria-hidden`; the names are `Back` and `Next` |
| Q3 | The answered mark of an option | `✓` (`aria-hidden`) and, visually hidden, `has answers` |
| Q4 | A panel's remove button, visible and accessible name | `Remove` and `Remove {option}`, for example `Remove Release card` |
| Q5 | Step 3 options | Food; Bus or transport; Add another cost |
| Q6 | Step 4 options | Rent or housing; Phone; Child support; Collection payment; Credit card bill; Add another bill |
| Q7 | The Bank account panel's tick | I have a bank account |
| Q8 | Buttons inside the added panels | Add one more cost; Remove this cost; Add one more bill; Remove this bill |
| Q9 | The legend of the choice of when, for costs and fees | How often |
| Q10 | The options of Q9 for a cost or a fee | Every day; Every month; Once, on a date |
| Q11 | The date labels | Every day: `First day`. Every month: `First due date`. Once, on a date: `Date`. A bill: `Due date` |
| Q12 | The hint under a bill's Due date and under a monthly cost's First due date | Choose the next day it is due. |
| Q13 | The tick under a date | I don't know the date |
| Q14 | The options of How often for a bill | Repeats every month; Just once |
| Q15 | The label of a bill's amount | Amount, and for the credit card bill `Minimum payment` (G26 as before) |
| Q16 | Error, a cost or fee that holds information has no How often | Choose how often. |
| Q17 | Error, a cost's date is empty | Choose the date. |
| Q18 | Error, a bill's due date is empty | Choose the due date. |
| Q19 | The name field of an added cost or bill | `What it is`, with Enter's hint `A word or two, such as Food or Bus. No names or account numbers.` |
| Q20 | The question line | Steps 2 to 4: `Choose everything that applies.` (G10). Step 5: `Money I expect to receive` (G32). Both as before |
| Q22 | Step 2, above the plan length question, the lead line (replaces the first sentence of G13) | Day 1 is today, the day you count this money. |
| Q23 | Step 2, directly under Q22, muted (replaces the second sentence of G13) | You can change it afterwards with Change my money and costs. |
| Q21 | The advisory, the first child of the Release card panel | `A release card can charge fees. Which fees, and how much, depends on the card's own terms.` `Ask the card company how you can get your balance out and what each way costs. Asking early gives you time to decide.` `If you know of a fee, you can add it as a cost.` (G16 to G18, unchanged) |

Retired: G13 as one paragraph (Q22 and Q23 are its two sentences, unchanged, one to a line), G12 `Selected`, the checkboxes' use of G11 and G22, G23's old lists (they are Q5 and Q6), G26's `Due day` (replaced by `Due date`; `Minimum payment` stays). Patterns: in G36's summary a monthly cost reads with ticket 45's words, for example `Rent or housing: $600; Every month on the 5th, from Day 5, Sat Dec 5; Can be paid by: Cash only; Paid from: Cash; Kind: Another bill`.

## I/O and edge cases

Day 1 is Tue 2026-12-01 in every row. The plan is 14 days unless a row says otherwise. The base draft is `toEntryDraft(emptySession, '2026-12-01')`. A blank money is `{ text: '', choice: 'typed' }`. Day 5 is Sat 2026-12-05, Day 9 is Wed 2026-12-09, Day 12 is Sat 2026-12-12. A date inside the plan is a `day` draft, any other an `other` draft.

### Mapping (`guided-form.test.ts`)

| Row | Answers | Expected draft |
|---|---|---|
| QM1 | Nothing | Equal to the base draft, field by field |
| QM2 | Cash `40` | `cash` `{ text: '40', choice: 'typed' }`; everything else as the base |
| QM3 | Cash "I don't know" | `cash` `{ text: '', choice: 'unknown' }` |
| QM4 | The Cash panel opened and nothing typed | Equal to the base draft. It is not an answer |
| QM5 | Release card `140`, access `available` | `card` `{ text: '140', choice: 'typed' }`, `cardAccess` `'available'` |
| QM6 | Release card access `unavailable`, amount blank | `card` blank, `cardAccess` `'unavailable'`: access is an answer |
| QM7 | Release card `140`, access `available`, a fee, then `Remove` | `card` blank, `cardAccess` null, `cardFees` `[]`, and the draft equals the base |
| QM8 | "I have a bank account" ticked | Equal to the base draft. The summary has the line `Bank account: not counted in cash or card` |
| QM9 | Release card; fee 1: amount "I don't know", Once, on a date `2026-12-02`; fee 2: amount `3`, Every month, First due date `2026-12-20` | Two costs: `newc1` label `Release card fee`, amount `{ text: '', choice: 'unknown' }`, `when` `'once'`, `on` `{ kind: 'day', date: '2026-12-02' }`, `permitted` `'card'`, `kind` `'otherBill'`, `issuer` null; `newc2` label `Release card fee`, amount `{ text: '3', choice: 'typed' }`, `when` `'monthly'`, `due` `'2026-12-20'`, `permitted` `'card'`. After `submitEntry` both are assigned to `card` |
| QM10 | A fee with nothing in it; and fee 1 with nothing and fee 2 with amount `3`, Every day, First day Day 3 | No cost; and one cost, `newc1`, `when` `'daily'`, `first` `{ kind: 'day', date: '2026-12-03' }`, `last` `{ kind: 'planEnd' }`, `amount` `'3'` |
| QM11 | Plan `21`; plan `unsure` | `lengthDays` 21, `unsure` false; `lengthDays` 14, `unsure` true |
| QM12 | Food `6`, Every day, First day Day 1 (2026-12-01), `either` | One cost: label `Food`, amount `'6'`, `when` `'daily'`, `first` `{ kind: 'day', date: '2026-12-01' }`, `last` `{ kind: 'planEnd' }`, `permitted` `'either'`, `assigned` `'unassigned'`, `kind` `'everyday'` |
| QM13 | Bus or transport `4`, Every day, Day 1, `cash` | One cost: label `Bus or transport`, amount `'4'`, daily, `permitted` `'cash'`, `kind` `'everyday'` |
| QM14 | Add another cost: name `Laundry`, `5`, Every day, Day 1, `cash`. Then name `Transit pass`, `20`, Every month, First due date `2026-12-15`, `cash`. Then name `Haircut`, `15`, Once, on a date `2026-12-09`, `cash` | Three costs of kind `everyday`: `Laundry` daily; `Transit pass` `when` `'monthly'`, `due` `'2026-12-15'`; `Haircut` `when` `'once'`, `on` `{ kind: 'day', date: '2026-12-09' }` |
| QM15 | Once, on a date `2027-01-09` | `on` `{ kind: 'other', date: '2027-01-09' }` |
| QM16 | Rent or housing `600`, Due date `2026-12-05`, How often left on its start, `cash` | One cost: label `Rent or housing`, amount `'600'`, `when` `'monthly'`, `due` `'2026-12-05'`, `permitted` `'cash'`, `kind` `'otherBill'` |
| QM17 | Phone `40`, Due date `2026-12-12`, left on its start, `cash` | One cost: label `Phone`, `when` `'monthly'`, `due` `'2026-12-12'`, `kind` `'everyday'` |
| QM18 | Child support `50`, Due date `2026-12-05`, left on its start, `cash` | One cost: label `Child support`, amount `'50'`, `when` `'once'`, `on` `{ kind: 'day', date: '2026-12-05' }`, `permitted` `'cash'`, `kind` `'courtOrdered'`, `issuer` null. Equal to row GM14 of ticket 43. With "Repeats every month" chosen, `when` is `'monthly'` and `due` `'2026-12-05'` |
| QM19 | Collection payment: amount "I don't know", "I don't know the date" ticked, `unknown` | One cost: label `Collection payment`, amount `{ text: '', choice: 'unknown' }`, `when` `'noDate'`, `permitted` `'unknown'`, `kind` `'collector'`. Equal to row GM15 |
| QM20 | Credit card bill: Minimum payment `40`, Due date `2026-12-09`, left on its start, `cash` | One cost: label `Credit card bill`, `when` `'once'`, `on` `{ kind: 'day', date: '2026-12-09' }`, `permitted` `'cash'`, `kind` `'currentCardMinimum'`. After `submitEntry` the stored `issuer` is `'unknown'`. Equal to row GM16. With "Repeats every month" chosen, `when` is `'monthly'` and `due` `'2026-12-09'` |
| QM21 | Rent or housing with only a Can be paid by chosen; and a bill with only Repeats changed | A cost exists for the first, and `stepErrors` for step 4 has one error, `Choose the due date.`, at its Due date. The second has no information and makes no cost |
| QM22 | Filled in the order: Add another bill `Storage unit` `35` Due date `2026-12-20` Repeats every month `cash`; Phone as QM17; Food as QM12; a card fee `3` Every day Day 3; Rent as QM16; Add another cost `Laundry` as QM14 | Costs in the fixed order: `Release card fee` (`newc1`), `Food` (`newc2`), `Laundry` (`newc3`), `Rent or housing` (`newc4`), `Phone` (`newc5`), `Storage unit` (`newc6`, kind `otherBill`, monthly, `due` `'2026-12-20'`) |
| QM23 | The Dana-like answers: cash `40`; card `140`, `available`; Food `6` as QM12; Bus or transport `4` as QM13 | `cash` `'40'`, `card` `'140'`, `cardAccess` `'available'`, and two costs. `submitEntry` accepts it and the costs equal in amount, schedule, `permitted` and `kind` to those of `typed-dana` (Food `'6'` every day cash or card; `'4'` every day cash only). The second label is `Bus or transport` where `typed-dana` has `Bus`, as in row GM21 |
| QM24 | The Renee-like answers: cash `150`; Food `10` Every day Day 1 `cash`; Credit card bill `40` Due date `2026-12-09` Just once, `cash` | `cash` `'150'`, no card, two costs, `Food` then `Credit card bill` (once on 2026-12-09), equal to row GM29 |
| QM25 | Income as GM22 to GM28 | Unchanged. The box is now a button |

### Steps, counts and the holder (`guided-form.test.ts`, `guided-slot.test.ts`)

| Row | State or input | Expected outcome |
|---|---|---|
| QS1 | `answeredCount` for: nothing; Cash `40`; and Food `6`; and a bill with its due date; and an income | 0; 1; 2; 3; 4 |
| QS2 | `hasInfo`: cash blank; cash `  ` (spaces); cash "I don't know"; a cost with only a name; a bill with only `Repeats` changed; a bill with only a due date | false; false; true; true; false; true |
| QS3 | `answeredCount` with the plan length changed to `21` and nothing else | 1 |
| QS4 | `progressSegments(step)` | For step 2: filled, filled, plain, plain, plain, plain. For step 6: all filled. For step 1: one filled |
| QS5 | `STEPS` | The six steps of ticket 43 with the same headings. `nextStep`, `previousStep` as GN2, GN3. `progressLine(3)` is `Step 3 of 6` |
| QS6 | The summary for QM9 | Lines `Release card fee: I don't know; One day: Day 2, Wed Dec 2; Can be paid by: Card only; Paid from: Card; Kind: Another bill` and `Release card fee: $3; Every month on the 20th, from Sun Dec 20, 2026; Can be paid by: Card only; Paid from: Card; Kind: Another bill` |
| QS7 | The summary for QM16 and QM18 | `Rent or housing: $600; Every month on the 5th, from Day 5, Sat Dec 5; Can be paid by: Cash only; Paid from: Cash; Kind: Another bill`; `Child support: $50; One day: Day 5, Sat Dec 5; Can be paid by: Cash only; Paid from: Cash; Kind: Court-ordered payment` |
| QS8 | The holder written with the new answers at step 4 and read back | The same answers and step 4. `dropWork` empties it |
| QS9 | Step 2 rendered | Two paragraphs sit above the plan length question, in this order: `Day 1 is today, the day you count this money.` and then `You can change it afterwards with Change my money and costs.`. The first is not muted and the second is. Neither is in a live region. Their texts joined by one space equal ticket 43's G13 word for word |

### The options (`option-row.test.ts`)

| Row | State or input | Expected outcome |
|---|---|---|
| QO1 | Three options, none open | Each button has `aria-expanded` `'false'`. No panel is rendered |
| QO2 | Press Release card | Release card `aria-expanded` `'true'`, its panel rendered, `aria-controls` equal to the panel's id |
| QO3 | Then press Cash | Release card `'false'` and its panel gone; Cash `'true'` and its panel rendered. One panel is in the page |
| QO4 | Press the open option | It closes; no panel is rendered |
| QO5 | Open a panel | Focus stays on its button |
| QO6 | The row at 320 px | The buttons wrap onto more lines and none is clipped (`scrollWidth <= clientWidth`) |
| QO7 | An option with `answered` true | Renders `✓` with `aria-hidden` and the hidden words `has answers`; its accessible name is `{label} has answers` |
| QO8 | An option with `answered` false | Renders neither |
| QO9 | The answered option, its panel closed, after Next and Back | Still answered |
| QO10 | Remove on Release card with answers | Its answers are cleared, its panel closes, its button is plain, and focus is on it. Pressing Remove on an option with no answers does the same and changes nothing |
| QO11 | Add another cost with one item; remove it | The item is blank, not gone; the option is plain; no cost is made |
| QO12 | Add another cost with two items; remove the first | One item remains, the second, with its answers; focus is on "Add one more cost" |
| QO13 | Step 5 options | Same as QO2 to QO10 |
| QO14 | Hover and pressed | Both compute the same background colour, Rule; an answered option stays Action under both |

### Card fees (`guided-form.test.ts`)

| Row | State or input | Expected outcome |
|---|---|---|
| QF1 | "Add a card fee" once | `cardFees` has one blank fee; the group named `Release card fee` is shown with Amount, How often and `Remove this fee` |
| QF2 | "Add a card fee" twice | Two groups named `Release card fee, 1 of 2` and `Release card fee, 2 of 2` |
| QF3 | Remove the first of two | The second remains, now named `Release card fee`; focus is on "Add a card fee" |
| QF4 | Fee 1 with an amount only; then Next | Refused at Next: `Choose how often.` beside How often, focus on it, `1 thing to fix. Nothing was saved yet.`, the step does not change |
| QF5 | Fee 1 Once, on a date with no date | `Choose the date.` beside Date |
| QF6 | Fee 1 amount `abc` | Enter's not-a-number message beside Amount |
| QF7 | A fee, then Release card's `Remove` | `cardFees` is `[]` |
| QF8 | A fee on a release card that holds no other answer | The Release card option is answered (the fee has information) and the draft's `card` is blank, `cardAccess` null |

### Errors (`guided-form.test.ts`)

| Row | Input | Expected outcome |
|---|---|---|
| QE1 | A fee with an amount only, Next on step 2 | As QF4 |
| QE2 | Add another cost with `5` and no name | `Write what this cost is.` beside What it is, on step 3 |
| QE3 | Add another cost with a name only; Next | `Choose how often.` and `Choose how this can be paid.` |
| QE4 | Rent with an amount only; Next | `Choose the due date.` beside Due date and `Choose how this can be paid.` |
| QE5 | Rent Due date `2026-11-30`; "See my money picture" | Not created. The screen moves to step 4, shows `Step 4 needs a change before your money picture can show.`, `1 thing to fix. Nothing was saved yet.` and `This date is before Day 1. Choose Day 1 or later.` beside Due date, with focus on it |
| QE6 | A draft that holds a monthly First due date `2026-02-30`, which a date field cannot produce (a unit row, not a browser row) | `submitEntry` refuses it with `Enter a real date.` at its date, and the screen shows it beside the field |
| QE7 | Two errors on different steps | The screen moves to the first, in step order |
| QE8 | A bill that holds information, "I don't know the date" ticked and nothing else but a way of paying | `when` `'noDate'`; no error for the date |

### Words (`guided-form.test.ts`)

| Row | Input | Expected outcome |
|---|---|---|
| QW1 | Every string of Q1 to Q23 and the unchanged strings of 43 | Equals the tables, word for word |
| QW2 | The same | `findBannedPhrases` finds none |
| QW3 | The advisory | The first child of the Release card panel, and its three paragraphs joined by one space read exactly as the owner's quoted text |
| QW4 | G16 to G18, G27, G28 | None contains a number, a dollar sign, a brand, `waive`, `free`, `avoid`, `hurry`, `ASAP`, `must` or `should`, or a fee type (`monthly`, `inactivity`, `maintenance`, `ATM`). `monthly` is allowed in Q10, Q14 and ticket 45's strings and is not in these |
| QW5 | The strings | None contains the working name of the product |
| QW6 | Q22 and Q23 | Q22 is exactly `Day 1 is today, the day you count this money.` and Q23 exactly `You can change it afterwards with Change my money and costs.`. Neither contains a digit, a dollar sign, a fee type or any of the banned phrases, and the old one-paragraph G13 string is not exported any more |
| QW6 | Q1, Q3, Q4 | None contains `safe`, `covered`, `fine`, `all set`, `guaranteed` or `you are` |

### Accessibility, colour (`tokens.test.ts`)

| Row | Input | Expected outcome |
|---|---|---|
| QA1 | Ink on Rule | At least 4.5 to 1 (about 10 to 1) |
| QA2 | White on Action | At least 4.5 to 1 (7.4 to 1) |
| QA3 | Action against Paper, and against Field | At least 3 to 1 |
| QA4 | The Ink 3 pixel border of an open option against Paper | At least 3 to 1 |
| QA5 | Field border of a plain option against Paper | At least 3 to 1 (4.0 to 1) |
| QA6 | The pairs of QA1 to QA5 | Read from the tokens file the CSS uses, so a changed token fails the row |
| QA7 | Muted ink (the colour of Q23) against Paper | At least 4.5 to 1, read from the same tokens file |

### Browser rows (`e2e/guided-start.spec.ts`, Chromium and WebKit)

The clock is `2026-12-01`. Every row runs under the privacy guard. Dates are typed into date fields as `YYYY-MM-DD`.

| Row | Journey | Expected outcome |
|---|---|---|
| QB1 | Start, "Work on my money", Next. Step 2: press Release card, type `140`, choose "Available"; press Cash, type `40`. Next. Step 3: press Food, type `6`, How often "Every day", First day "Day 1, Tue Dec 1", "Cash or card"; press Bus or transport, type `4`, "Every day", "Day 1, Tue Dec 1", "Cash only". Next, Next, Next. "See my money picture". Then "Change my money and costs": add Contact `15` on Day 1 "Cash or card", Family contribution `60` on Day 5 "Cash only" of kind "Household payment I choose to make", the $100 withdrawal with a $2 fee on Day 1, and "Review my money picture" | The PRD's Dana figures: Day 7 end $33, Day 14 end −$37, first unmet need Day 11 at −$7. The picture opens with focus on `Will my money last?` |
| QB2 | Step 2: the three options, then press Release card | The three buttons share one row at 1280 and wrap at 320. Release card has `aria-expanded` true and its panel's first child is the three paragraphs of Q21, word for word. Press Cash: Release card is closed and Cash is open. Only one panel is in the page |
| QB3 | Release card panel: type `140`. Press Cash and type nothing. Press Food and type nothing | Release card is green (computed background `rgb(49, 94, 72)`), shows `✓`, its accessible name is `Release card has answers`. Cash and Food, opened with nothing typed, are not green. Press Cash again and type `40`: it turns green. Unanswered options hovered and pressed both compute `rgb(203, 211, 204)`; the answered ones stay green |
| QB4 | Press `Remove Release card` | Its answers are gone, the panel closes, the button is plain and has focus. The header reads one less in `N answered` |
| QB5 | Release card, press "Add a card fee" twice. Fee 1: amount "I don't know", How often "Once, on a date", Date `2026-12-02`. Fee 2: amount `3`, How often "Every month", First due date `2026-12-20`. Remove fee 1, press "Add a card fee", fee: `2`, "Every day", First day "Day 3, Thu Dec 3". Next to step 6 and finish | The groups are named `Release card fee, 1 of 2` and `Release card fee, 2 of 2`; after Remove only one remains. The picture opens. In "Change my money and costs" two costs named `Release card fee`, Can be paid by "Card only" |
| QB6 | Step 3: press Add another cost. Name `Laundry`, `5`, Every day, Day 1, Cash only. Press "Add one more cost": name `Transit pass`, `20`, Every month, First due date `2026-12-15`, Cash only. Finish | Enter lists `Laundry: $5; Every day from Day 1, Tue Dec 1 through plan end; ...` and `Transit pass: $20; Every month on the 15th, from Tue Dec 15, 2026; ...` |
| QB7 | Step 4: Rent or housing `600`, Due date `2026-12-05`, Cash only (left on Repeats every month). Phone `40`, Due date `2026-12-12`, Cash only. Child support `50`, Due date `2026-12-05`, Cash only (left on Just once). Add another bill: name `Storage unit`, `35`, Due date `2026-12-20`, Repeats every month, Cash only. Step 2 has Cash `1000`. Finish, then "Change my money and costs", tick "No card" and "Review my money picture" | Step 6 lists the four bills with ticket 45's words. The Due date field is a date input and keeps its value on Back and Next. The Day 5 cell lists Child support −$50 as one-off and Rent as `monthly cost: Rent or housing −$600`. Child support's row in Enter has kind "Court-ordered payment", and the picture offers no request for it |
| QB8 | Back and Next: step 2, type Cash `40`, Next, Next, Back, Back, Back | Back on step 3 returns to step 2 with Cash green and `40`; from step 1 Back opens Start. Each press puts focus on the step's heading. The progress line reads `Step 2 of 6`, then `Step 1 of 6`, and its live region holds only that text. `N answered` is not in it |
| QB9 | The privacy guard: seeds `731.19` as Cash, `268.43` as the card, `412.77` as an income, `598.61` as a rent, `38.27` as a card fee, a name `Zq Locker` for an added cost, and the dates `2026-12-09` and `2027-02-03`, through all six steps and "See my money picture" | No network request after the first load, no entry in any storage, `page.url()` unchanged on every step, `history.length` rises by at most one for the screen and one for the picture, `history.state` is `{ app: true, screen: 'guided', load: <16 hex> }` then the same three keys on the picture. No seed appears in a URL, state, title or log |
| QB10 | Axe at `guided/empty` (step 2, Release card open, nothing answered), `guided/filled` (step 4 with Rent answered and green and another panel open; and step 6 with answers) and `guided/error` (step 2 after Next with an unfinished fee) | No violation and no duplicate control name at 320 by 640, 1280 by 800 and 640 by 800 at 200 percent text |
| QB11 | Renee: step 2 Cash `150`; step 3 Food `10` Every day Day 1 Cash only; step 4 Credit card bill, Minimum payment `40`, Due date `2026-12-09`, left on Just once, Cash only; finish; "Change my money and costs", tick "No card", "Review my money picture" | The PRD's Renee figures: Day 9 end $20, Day 13 end −$20, Day 14 end −$30, first unmet need Day 12 at −$10 |
| QB12 | Keyboard only: Tab to an option, press Space or Enter to open it, Tab into its fields, type, Tab to Next, press Enter. Also at 320 by 640 with every option answered | The panel opens and works; Tab order is the page order; the focus ring is visible; no sideways scroll; no control under 44 by 44 (option buttons, Remove, Add, Back, Next, the date inputs) |
| QB14 | Step 2 at 320 by 640 and 1280 by 800 | Q22 and Q23 are two separate lines, one under the other, with Q23 in the muted colour and at the size of a field hint. Q22 has the body colour. At 200 percent text neither is clipped and there is no sideways scroll. Axe has no violation at `guided/empty` |
| QB13 | Rows GB3, GB10, GB11, GB14, GB16, GB17, GB18 of ticket 43, with the new controls. GB13 becomes: step 3, press Food, type `6` and answer nothing else, Next | The same expected values. GB13 now refuses at Next with `Choose how often.` and `Choose how this can be paid.` beside Food's fields, `2 things to fix. Nothing was saved yet.`, and focus on the first; answer them and Next works |

### Mockup (`index.html`, by the capture script and by eye)

| Row | Check | Expected |
|---|---|---|
| MK1 | Guided step 2 | Three option buttons in one row; Release card opens its panel with the advisory first; Cash switches; answered options are green with a check mark; header shows `Step 2 of 6`, six segments and `N answered`; the footer shows `← Back` and `Next →`. Marked Draft |
| MK2 | "Add a card fee" | Adds a fee group (Amount, How often, Remove this fee), any number of times; Remove works; the fees show in step 6 and in the picture |
| MK3 | Bills | Due date is a date input; Rent and Phone start on Repeats every month; the summary and the picture reflect the date |
| MK4 | The back-on-track scenario, Day 13 | The "Pay expected, not counted" chip stays inside its cell at 390, 768 and 1280 pixels (`scrollWidth <= clientWidth`) |
| MK5 | The six steps and the groupings | Phone and Rent or housing on step 4; Add another cost on step 3; Add another bill on step 4 |
| MK6 | Every string | Equals the Strings of this ticket and ticket 43 |
| MK7 | Guided step 2 | The plan line is two lines as in row QS9, the second muted |

### Edge cases the rows above rest on

- A panel opened and left empty makes no cost, does not count and is not green.
- A fee, cost or bill that holds only a name or only a way of paying is an answer and is refused at Next until its date and How often are filled.
- A date before Day 1 is refused at the finish by Enter's own rule, with its message beside Due date.
- A monthly bill whose first due date is after the plan end is listed as owed later (ticket 45).
- Reload loses every answer, as it does for every draft.

## Tests whose pinned wording or path changes

| Test | Change |
|---|---|
| `guided-form.test.ts` rows GM1 to GM29, GN, GV, GS, GF of ticket 43 | Rewritten against the new answers under the row ids QM, QS, QE, QF. The Dana-like and Renee-like rows keep their literal expected costs (QM23, QM24). The Phone and Other bill rows (GM20, GF4) move with their boxes. No expected oracle value is edited |
| `e2e/guided-start.spec.ts` GB rows | Controls change from checkboxes to buttons; expected values are the same |
| `e2e/support/a11y-states.ts` | The `guided` states are reached through the new controls |
| `guided-slot.test.ts` | New answers' shape |
| `guided-form.test.ts`, the row that pins G13 as one string (`G13: 'Day 1 is today, the day you count this money. You can change it afterwards with Change my money and costs.'`) | Pins Q22 and Q23 as two strings in their place; the joined text is unchanged |
| Any test that reads `HAVE_BOXES`, `EVERYDAY_BOXES`, `OWED_BOXES` or `SELECTED` | Reads the new constants |

## Readings

The ticket is built on these defaults. The owner confirms or changes each at Gate 3. None blocks building.

| Reading | Default taken |
|---|---|
| "Green" | The answered state is Action, deep green, as a fill with white text. Hover and pressed are one colour, Rule |
| "Hover and active can be one color" | Read as: hover and pressed share a colour; green is only for an answered option |
| "When I select one it expands down" | One panel at a time, below the row, so a step stays short |
| `N answered` | The number of steps from 2 to 5 that hold information, not of questions |
| Step 1 and step 6 | Never count as answered |
| The progress bar | One segment for each step, filled up to the current step |
| "Remove" on an added item | The last item is blanked, not deleted |
| Repeats-every-month default | On for Rent or housing and Phone only, as the coordinator said. Credit card bill, Child support, Collection payment and added bills start on Just once, so the Renee journey (a one-time card minimum) reaches the PRD's figures without a second tap, and a person who pays them monthly taps once |
| A bill's date is required | Unless "I don't know the date" is ticked, which makes the cost "No date yet" |
| An added cost is kind Everyday; an added bill is Another bill | The person can change the kind in Enter |
| A fee has no "Can be paid by" | It is card only, as in 43 |
| The advisory text | Unchanged words, moved to the first child of the Release card panel |
| Phone's kind | Stays "Everyday (food, transport or contact)" though it is now under Payments I owe, so it is still never part of a request |
| Bank account | One tick box, "I have a bank account", because it has no field to fill |
| The date field | The browser's own date field, which shows the browser's own picker |

## Not in this ticket

- A change to the domain, to Enter, to any figure, or to the finish path. The monthly schedule is ticket 45.
- More than one expected income; a type for an income; a recurring income.
- A "No release card" option (still the owner's Question 1 of ticket 43).
- Withdrawals, "Has the employer confirmed it?" and Day 1 stay on Enter.
- A score, an "Attempt" counter, a timer, animation, icons other than the three text characters, or images.
- A text field other than a cost's name. No other name, birth date, address, number or upload is asked.
- Saving or resuming the interview. A reload loses it.
- A second copy of any mapping or draft-to-commands code.

## Questions for the owner

None blocks building. Each has a default.

1. The repeat default for bills other than Rent and Phone. **Default: Just once.** The alternative is Repeats every month for all, which changes what row QB11 (Renee) must press.
2. "N answered" counts steps, not questions. **Default: steps.** The alternative is one for every option answered.
3. A "No release card" option and G21's "card line" wording (ticket 43, Questions 1 and 2). **Default: unchanged.**
4. Should "Add another cost" and "Add another bill" be repeatable beyond one item each? **Default: yes.** This is the first cut if the time is short.
5. Is green plus a check mark enough, or should the word "Answered" show too? **Default: green and the check mark; the words are hidden.**

## Proposed changes to DESIGN.md and CONTEXT.md

Proposed, not made. The coordinator edits both.

- `DESIGN.md`, Layout: after the sentence on shadows and cards, add "The guided start's steps are bordered, rounded panels with Field fill and Field border and no shadow. The next button there is the one primary button and sits at the right of the footer, not full width."
- `DESIGN.md`, Colour: add "On the guided start, hover and pressed use Rule as a fill. An option that holds information is Action with white text, a check mark and the hidden words 'has answers'."
- `DESIGN.md`, Interaction and accessibility: add "A bill's due date is picked as a real date." (also proposed by ticket 45).
- `DESIGN.md`, Screens: update "The guided start": six steps, each one panel with `Step N of 6`, a segmented bar and `N answered`, a row of option buttons that open their fields below it one at a time, `← Back` and `Next →`.
- `CONTEXT.md`, Domain terms, Guided start: add "Options open inline, one at a time, and turn green when they hold an answer".

## For the tickets after this one

- Tickets 34 and 35 list 44 and 45 in "Blocked by". The coordinator makes that edit. Ticket 34 walks the guided start through both ways of leaving (finish and skip) and a monthly bill.
- Ticket 31's audit re-runs on the final build (the guided screen's journey J1, D7, D8 gain a typed name and a date).
- Ticket 30's fixture covers `guided/empty`, `guided/filled` and `guided/error` on the new controls.
- Ticket 33 (the README) describes the guided start; if it names the first step, it needs the new words.

## Comments

- Drafted 2026-12-04 by the planning session for the owner's words of the same day, from the built code in `src/ui/screens/guided/`, `src/ui/parts/option-box.tsx`, `src/ui/screens/enter/`, `src/ui/parts/day-picker.tsx` and the mockup `index.html`. Nothing was built, run or committed. The quiz link was not fetched. The owner's screenshot is the style reference.
- Cause of the card fee report, as far as reading finds it: the mockup's "Add a card fee" is a message stub (`data-toast`) and its bills use a fixed day 5, which is also why the owner could not pick a day. In the built screen, row GB5 passes and the code path (`holdGuided` of a new `CostAnswer`, then `CostFields`) adds a group. Not run by me. A second place in the built screen where a person cannot pick a day for a bill: ticket 43's cost fields offer only the plan's 14 days for "One day" and for a credit card's due day, with no "date after the plan ends" option as Enter has, so a bill due next month cannot be chosen. This ticket's date fields fix both.
- Could not determine: whether axe accepts `aria-controls` to an absent id on a closed button (the builder checks and renders a hidden panel if not); whether any other spec presses a guided checkbox by role (the builder searches for `getByRole('checkbox'` in the guided specs and the seeded journey); how Chromium and WebKit fill a date input in the pinned Playwright version (the builder checks `fill('2026-12-05')`).
- Amended 2026-12-04 (before this ticket was built) by the planning session: the plan line of step 2 is split in two (decision 15, strings Q22 and Q23, rows QS9, QW6, QA7, QB14, MK7), for the owner's words that it "looks like too much text right now". The wording is the owner's, unchanged. The choice of muted text over a subheading is the coordinator's by recommendation.
- Ticket 46 (bank accounts) changes step 2's Bank account option, and ticket 47 (plan end date) replaces the plan length question. This ticket builds without either: the Bank account option keeps its note-only behaviour (one tick, `I have a bank account`, the note beside "Needs a bank or another way", one summary line) and the plan question stays 14 days, 21 days and "I'm not sure" until they land. If they are built, they edit step 2 after this ticket is done and name the rows they rewrite (QM8 and Q7 for 46; QM11, QS3 and the plan question for 47). Nothing in this ticket should be built twice, and nothing here should be removed in advance for them.
- The decisions in "Coordinator's decisions" are the coordinator's by recommendation, for the owner's read at Gate 3.
- Done 2026-12-04: `vp run check` exit 0 on the working tree over a8617df (1843 unit tests in 98 files, 5 todo; export checks pass; Chromium 603 passed, 2 skipped; WebKit 601 passed, 4 skipped; a11y coverage verified). Three earlier runs had timeouts outside the guided suites while the machine was loaded (load average 6 to 9). WebKit paper-return passed alone, 50 of 50, and the full rerun passed. Watch these suites for flakiness under load.
  - Matrix: QM1-QM25, QS1-QS9, QF1-QF8, QE1-QE8, QW1-QW6 (Q1-Q25), QA1-QA7, the option-row rows, `errorsAfterRemoval`, QB1-QB15, QB12b, QO1-QO14, and the kept GB rows. Unit rows were seen failing first; browser rows were written after the screen, except QB12 and QB15, which were seen failing first.
  - Card fee: the mockup's button was a stub, and the app held only one fee. Fees are now a list with "Remove this fee", refused at Next when unfinished (QB5, QF4, MK2).
  - Review: independent tier-2 review (reviewer agent, Opus 5.5), pass with fixes. The coordinator decided them under the owner's standing instruction:
    - the open panel follows its button in the DOM, so one Tab enters it;
    - an option holding an error shows `Needs a change` in its button and name;
    - `aria-controls` is set only on the open option;
    - Remove clears only that item's errors.
  - DESIGN.md's date line is widened to name the guided start's date fields.
  - New words: Q24 `Needs a change`, and Q25 `Cost`, `Bill` and `Release card fee` as group names.
  - Unverified: real devices, screen readers, touch hover, and native date pickers.

- 2026-12-05, after Done: the owner saw an open option's fields push the later options below them ("that shouldn't happen"). Decision 3 asked for both "opens its panel below the row" and "Tab goes into the panel", which cannot both hold once a row has options after the open one. The coordinator chose the row, under the owner's standing instruction: the open panel now renders after the whole row of options (`src/ui/parts/option-row.tsx`, and the mockup), focus still stays on the pressed option, and Tab passes the remaining options before it enters the panel. Visual order and Tab order stay the same. QB12 now asserts the panel starts below every option and Tabs through Cash and Bank account into the panel. For the owner at Gate 3.
