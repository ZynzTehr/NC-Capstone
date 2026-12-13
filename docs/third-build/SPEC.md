# What a person must be able to do

A person arriving after release may have a card they cannot use, a payment they have only heard about, a bill due first and a few minutes on a borrowed phone. The guide must answer **“What do I have today, what is due next, and what can I do about it?”** It must also work for someone here only to learn about a card, credit or food.

## Entry and return

Keep the current film, skip action, motion choices and handoff focus. Once inside, match [the cover](plates/1280x720/01-cover.png). A person can start a plan, open a topic, choose “Where do I start?”, try a fictional example or resume from their own sheet. No sign-up, location request or device question blocks the cover. Brief guidance opens on demand. Use short verbs, currency with a date, familiar labels and one main next action. Keep the reason and undo path close to a change.

Starting an example never replaces real work silently. Label examples throughout the screen, Wren, copies and return paths. Preserve the separation between practice and the real session. Move focus to the current heading or active editor and restore the trigger on close. Ordinary navigation preserves the plan, scroll, draft and place. Show a warning only if the next action would lose work. See [device rules](PRIVACY.md) and [personal saving](PRIVATE-SAVE.md).

## Coverage of the existing shell

Keep the closed [screen list](../../src/ui/shell/screen-ids.ts), navigation contracts, About, external-link confirmation, example badge, source dates, accessibility and failure states. Grouping several views into a composition must preserve their entry points, return paths and audit coverage.

| Existing IDs | Visible task and exit |
| --- | --- |
| `start`, `guided`, `examples` | Browse chapters, choose one need, try a marked example, skip a question, return where you left off. |
| `enter` | Choose what you have. Show only the relevant questions. Review and correct before using the numbers. |
| `picture` | Read usable money, today’s costs, first gap and the two forecasts. Expand the day list, calendar, purchase and late-pay trials or record received money. |
| `update` | Review balances as of a date. Add, edit or remove bills, costs, fees and pay. Extend the end date and reconcile changes. |
| `card-guide`, `bank` | Find the balance, access status, costs, ways to get remaining money and options for an existing or new account. Carry confirmed details into the plan. |
| `card-bill` | Ask the bill issuer about a smaller payment, a pause or a new date. Track the answer and next contact. |
| `routes`, `food` | Find people, food today, benefits, official contacts, cash assistance and documents. Keep a route available without entering a budget. |
| `credit`, `credit-route` | Read a sample report. Distinguish mistakes, identity theft, unfamiliar accounts and separate support questions. Open the relevant reviewed step. |
| `record` | Save a call or action in this tab, check the date and see what remains unresolved. |
| `week-sheet`, `sheet`, `copy` | Choose contents, preview actual pages, print, write down key facts or include an optional return code. |
| `continue` | Type return words, use the existing scan path or explicitly unlock a personal encrypted copy. Review what came back before replacing work, then update changes. |
| `clear` | Explain the scope, keep a copy, lock, cancel or clear memory. Delete a saved device copy only by a distinct confirmed action. |

Also test the error screen, empty session, About, stale and withdrawn information, missing assets, denied camera, invalid code, dirty dialogs, print and the full family of Wren states. These are easy places to lose the new experience.

## Build and update the plan

1. **Choose what applies.** Cash, release card, bank accounts, everyday costs, bills and other costs, expected pay. Keep “I’m not sure” separate from $0 and an untouched field. Avoid an empty questionnaire. Skipping a section must preserve its existing entries until removal is confirmed. A card balance can be known while access is unknown.
2. **Choose the end.** Offer a relevant date such as the next payment when known, a date the user chooses or the existing first-week start. Show both dates and the number of days. Preserve 1–180 inclusive local calendar days and extensions. Avoid arbitrary 14- or 21-day commitments. A longer range for printing is a layout decision.
3. **Review today.** Show usable cash, available release funds and counted checking/savings separately. Explain exclusions with a nearby action. Unknown, unavailable, missing, restricted and explicitly zero stay distinct. A partial picture must say what is missing. Never imply all displayed cash can cover a card-only obligation. Keep exact cents and local dates throughout.
4. **Show the answer first.** Distinguish usable now, what is left after today’s entered costs and any gap through the plan end. If a future bill will be short, say so beside today’s amount. Never present today’s balance as a guarantee of discretionary money. Offer “See what happens if I buy it” and “Show my options.” Keep the summary easy to find from the calendar, Wren, editor and return journey.
5. **Edit in place.** Pre-fill the current values. Add a one-time cost without repeating setup. Group repeated costs and expected payments and distinguish one occurrence from future occurrences. Review amount, funding source and date before applying. Cancel does not mutate the plan. Give a clear undo or an explicit correction for every applied change. Do not replay already-paid costs or receipts when updating from today.

### One set of money rules

Use [domain](../../src/packages/domain) and its existing commands as the sole authority. Extend typed commands and pure projections with tests first. No second ledger in components, animation, Wren, screen copy, return or print. Compare both forecasts from one immutable snapshot. Preserve the Dana and Renee cases in the [PRD](../product/PRD.md), including Dana’s $7 day 11 gap and Renee’s $10 day 12 gap, then $5 day 14 after a confirmed $15 change. Inspect the PRD before editing code. Escalate actual conflicts with those oracles instead of rewriting expectations.

| Feature | Behavior to prove |
| --- | --- |
| Expected payments | Preserve six-income support and once, weekly, every two weeks and monthly intervals. Ask the amount after deductions, expected date, first usable date, method and what is still unknown. Carry the date gap forward. Only counted cash and deposits to counted accounts can affect “With pay.” Explain why a check, pay card, uncounted bank or unclear method stays listed. Expected never becomes cash on hand automatically. |
| Calendar | “Without new pay” excludes still-expected money. “With pay” shows the projection if eligible payments arrive. Both show bills, fees, repetitions and date details. Show “Pay expected” and “Pay available” on the right days, one clear marker when they coincide. Say “Check funds” and explain uncounted items. Unknown availability never gets a made-up “Pay available” date. Preserve selected date and forecast between list and grid. |
| Release card | Demonstrate the card front and back with fictional details. Ask what the person can use. Explain how to check fees first, then record actual or planned ATM, operator, purchase, service and recurring maintenance charges. Show amount, frequency and date, how to avoid or reduce the next cost and what is uncertain. Explain cash safety, issuer return options and checking an existing or new bank account. No blanket instruction to withdraw everything. |
| Fees once | One fee identity per event shared by lesson, editor, withdrawal, forecast, print and return. A $20 withdrawal and $3 + $2 in fees move $20 to cash, reduce the available card by $25 and reduce total funds by $5. A posted fee already in a new balance must not be charged again. No phantom withdrawal against inaccessible funds. Both forecasts include real fees, neither includes a practice choice. |
| Purchase trial | Ask the price, payment source if relevant and any extra fee. Compare before and after today and first short day. A trial never edits the plan. Explicit “Add this cost” opens a populated review, commits once and can be corrected. |
| Late pay | Select the actual occurrence and a later usable date. Show the first affected bill, short amount and recovery day, including when pay moves outside the plan. Keep the original unchanged until an explicit edit. |
| Received money | Select one occurrence. Ask what is usable now, where it went and whether it is already in the balance. Reconcile partial, full, delayed and remaining amounts. Do not double count or silently cancel later repeats. Confirm, then provide undo that restores the exact prior picture. |
| Bill hardship | Offer a call script and a smaller amount, pause or date change where supported. Asked, pending, no answer, refused and confirmed remain distinct. Only an applicable confirmed change alters amounts. Keep the original due date visible while waiting. Remove the family split/request journey, including suggestions, Wren routes and print entry points. Preserve old records and regression fixtures without advertising the retired action. |

**Resolve these gaps before changing any numbers.** The shipped `income.ts` can use a known expected date when usability is unknown, and uses the later known day when dates differ. The reference can omit uncertain pay. Retain shipped calculations and clearly mark the assumption in “With pay” pending an explicit decision. The reference’s weekly bus pass exceeds the shipped `Once | Daily | Monthly` expense schedule. Exercise two dated costs in the comparison case first. Add true weekly editing, recurrence boundaries, backwards-compatible return and print coverage before claiming weekly parity. The controls study uses a simplified paid-date range only for demonstration. It must not add production constraints.

### Reproducible comparison case

Use noon in Los Angeles on **Dec 13, 2026**. Day 1 through Dec 24 inclusive. $40 cash, $35 counted checking, no release card, $9 every day, $12 bus passes on Dec 14 and 21, $20 credit card minimum Dec 18. A $120 direct deposit is expected Dec 16 and available Dec 18. Use a new fixture for each trial.

| Observation | Expected result |
| --- | --- |
| Start | $75 usable now. $66 after today’s $9. |
| Dec 16 | Pay expected. No $120 usable yet. |
| Dec 18 | $18 before the day. $20 bill plus $9 daily costs. $11 short without new pay or $109 left with pay. |
| Dec 24 | $77 short without new pay or $43 left with pay. |
| Buy for $10 plus a $2 fee today | $54 left today and $23 short Dec 18 without new pay. Cancel restores $66 and $11. |
| Pay three days late | $11 short on Dec 18. $70 left on Dec 21 after the delayed payment and that day’s costs. Still $43 left Dec 24. Moving past Dec 24 leaves $77 short. |
| Receive $40 today, not yet in checking | $115 on hand, $80 outstanding. If the $40 was already included, no balance increase. Undo restores the original occurrence. |

## Learn, act and come back

**Food and practical help.** Lead with a fast path to food today and human help, including when a person has no plan. Keep “You’re not alone” available for food, cash assistance, nonprofit money help and finding a fiduciary advisor. Give a phone or in-person alternative where verified. Never imply all providers are free or vetted fiduciaries. Display names, purpose and a clear external handoff. No automatic sharing of ZIP, location or plan.

**Assistance.** Keep the existing `food-help.ts` comparisons and approved content gates. Offer editable, explicitly confirmed household details, gross monthly income, available funds, rent and utilities. Label suggested values and distinguish gross income from take-home pay. Preserve the first short day, low-resource and housing comparisons, unknown inputs and current jurisdiction limits. Use “You may qualify” with a reason and next step only when the approved rule applies. Never promise approval, disqualify someone on missing data or count possible assistance as income. Household sizes beyond the live rule require reviewed, dated coverage. No prototype threshold becomes a production fact. Offer a checklist of possible proof of identity, address, income, resources and housing or utilities only as supported by the program source. Include a route for missing papers. Ask no one to upload documents.

**Credit and identity.** Show a realistic fictional report built from readable text with numbered callouts for identity, account, balance, payment history and unfamiliar entries. A tap highlights one example and gives one next step. Provide text equivalents. Distinguish a report from a score, identity theft from a mistake, and a support order from a consumer debt. Keep reviewed sources, no real report intake, no account identifiers and no legal promises.

**Wren.** Use the existing local scripted matcher and target registry. Offer short questions related to the current step and optional free text. Explain one thing, then point to a real available control. Basic budgeting works without Wren. Keep the avatar and speech out of the way of money and actions. Never silently commit, guess a figure, infer a fee from a number alone or claim to have called anyone. The [verification guide](VERIFICATION.md) has dialogue tests.

**Paper.** Preview selected contents. Show what a code contains and let the person decline it. Preserve handwriting, accessible text, printed return words and manual re-entry even when a device cannot scan. Actual notes capacity depends on the content, code, page size, font and printer settings. Keep complete rows together, move the code as one block and fill the remaining space with writable lines. See [print acceptance](VISUAL.md).
