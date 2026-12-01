# 17: Prepare, print and answer a voluntary request

**What to build:** The Prepare my request screen. A person picks a voluntary household payment, proposes a later date or a split, edits the wording, prints the request, and later records the answer. The money picture changes only on a reported agreement. A refusal or no answer keeps all work and offers food help. No name or contact detail is asked for.

**Blocked by:** 15, 16

**Status:** needs-info

**Phase:** 3

**Verify:** 2

**Decision references:** spec Requests (timing request), Sheets and print, Shared parts and accessibility, Content register (fixed strings), Open Points (bracket words; dates outside the plan; one-time costs only); `DESIGN.md` Screens (Prepare my request, sketch w2), Words, States, Print; PRD FR04a, AC4, the Dana fixture; authored-content rules 6 and 7.

- [ ] The screen shows original and proposed terms, editable wording, a print action and "What answer did I receive?".
- [ ] The person chooses a recipient role, the amounts and the wording. No field asks for a name or contact detail. Every field has autocomplete and spellcheck off.
- [ ] The later date is picked from the day list when it is inside the plan, and typed in a `DateField` when it is outside.
- [ ] A daily voluntary household cost is refused with a line that says so. A court-ordered or uncertain cost cannot open the screen and keeps its date and amount.
- [ ] The answers offered are agreement in full, agreement in part, refusal and no answer. For agreement in part the person enters the agreed installments.
- [ ] A request that is asked with no answer yet shows `[PENDING]`. Refusal shows `[REFUSED]` and no answer shows `[NO ANSWER]`. A drafted request shows `[DRAFTED]`. The tag is the same on screen and paper.
- [ ] Refusal and no answer keep the original terms and all work, and offer food help, which links to Choose my assistance route.
- [ ] The request prints on ticket 09's print layout as its own sheet, and the week sheet's requests section shows original, proposed and effective terms.
- [ ] The wording never calls a deferral savings or a zero buffer safe. The banned-phrase test covers the request wording.
- [ ] This ticket builds `TextArea` in `src/ui/parts/`. The seeded journey gains a seed for every amount and free-text field this screen adds.
- [ ] Named check: e2e `timing-journey` passes in `pnpm check` with the $20 and $37 rows, under the privacy guard and the accessibility fixture.

## I/O and edge cases

All rows start from Dana typed in, $140 cash and $38 card, with the $60 contribution on Day 5.

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | Request drafted or asked, no answer | Day 14 end −$37, first short day Day 11 at −$7, tag `[PENDING]` once asked |
| E2 | Agreed $20 deferral | Day 5 payment $40, Day 7 end $53, Day 14 end −$17, first short day Day 13 at −$7, $20 owed later on Day 15 |
| E3 | Agreed $37 deferral | Day 5 payment $23, Day 7 end $70, Day 14 end $0, no short day before Day 15, $37 owed later on Day 15 |
| E4 | Refusal or no answer | Day 7 end $33, Day 14 end −$37, Day 11 at −$7, work kept, food help offered |
| E5 | A person with no request goes from Start to food help | Reached with no family step |
| E6 | Print is cancelled | The session is kept and the neutral after-print line shows |

## To fill in at Gate 2

- The fixed strings: the default request wording and the list of recipient roles. The owner reads them at the gate.
- The bracket words for agreement in full and in part. The spec's reading gives the status name in capitals.
- The exact wording of the zero-buffer line on the $37 row and of the daily-cost refusal line.
- The screen id and its precondition, from ticket 06's table as built.
- The return-block lines this ticket adds for a timing request, against ticket 23 as built. If ticket 09's Done note records the fallback, use its seven return sections and keep two cost lines per section. The return lines then live in `returnBlock`, `returnBlockPay`, `returnBlockCosts1` to `returnBlockCosts4` and `returnBlockMore`, not in one `returnBlock` section, and the `Request block` and `If it is a payment timing request` fields blocks are in `returnBlockMore`.
