# 19: Ask about my card bill

**What to build:** The Ask about my card bill screen. A person reaches it from Start with no other route completed, enters the card minimum there, prepares a call or message worksheet for the original issuer, prints it, and records what the issuer said. The screen says that an offer is not effective relief and that the debt is still owed. Other bills and debts that do not fit get questions or official help links, with no instruction to acknowledge or pay.

**Blocked by:** 15, 18

**Status:** needs-info

**Phase:** 3

**Verify:** 2

**Decision references:** spec Requests (hardship request), Sheets and print, Shared parts and accessibility, Content register (fixed strings), Open Points (the eight statuses; bracket words; dates outside the plan; other bills); `DESIGN.md` Screens (Ask about my card bill, sketch w5), Words, States, Print; PRD FR01, FR04b, AC4, AC5, the Renee fixture; authored-content rules 2, 6 and 7.

- [ ] The screen opens from Start with nothing else completed, and the minimum is entered on it.
- [ ] The typed answers are the proposed payment, the status, the confirmed payment with its from and through dates, any reported fee or catch-up amount, and the confirmation date. Everything else is printed questions.
- [ ] The call or message wording is editable. An optional generic reason can be added, so no personal history is typed.
- [ ] The worksheet asks about dates, required payments, interest, fees, restrictions, credit reporting, later catch-up terms and confirmation.
- [ ] The eight statuses are offered, each with the meaning in Open Points. Tags are `[DRAFTED]`, `[ASKED]`, `[PENDING]`, `[OFFERED]`, `[ACCEPTED]`, `[CONFIRMED]`, `[REFUSED]` and `[NO ANSWER]`, the same on screen and paper.
- [ ] Only confirmed-effective changes the money picture. Refused and no answer keep the original minimum and all work, and offer food help.
- [ ] The debt-owed note is fixed wording on screen and paper. The wording never calls a lower minimum forgiveness and promises no free relief or credit-score result.
- [ ] An old, dormant, collector, court-related or uncertain debt, and a card minimum whose issuer is not the original issuer or is unknown, do not open the template. They keep their facts and get the two official help links the PRD names, through `ExternalLink`.
- [ ] A cost of kind `otherBill` opens neither template and shows the general questions only, with no link, until the owner names a source.
- [ ] A date outside the plan, or with no plan at all, is typed in a `DateField`.
- [ ] The request prints on ticket 09's layout. The week sheet's requests section shows the confirmed payment and dates, the unknown terms and the debt-owed note.
- [ ] This ticket builds `CheckList` in `src/ui/parts/`. The seeded journey gains a seed for each new field.
- [ ] Named check: e2e `card-bill-journey` passes in `pnpm check` with both Renee rows, a case for `otherBill` and a case for a non-original issuer.

## I/O and edge cases

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | Renee typed in, request pending, offered, accepted, refused or no answer | Day 9 end $20, Day 13 end −$20, Day 14 end −$30, first short day Day 12 at −$10 |
| E2 | Renee reports the issuer confirmed a $15 payment effective for Day 9 | Day 9 end $45, Day 13 end $5, Day 14 end −$5, first short day Day 14 at −$5, debt-owed note shown |
| E3 | A collector or court-related debt | No template, facts kept, official help links, no instruction to acknowledge or pay |
| E4 | An `otherBill` cost | General questions only |
| E5 | A cost that needs a bank, with positive cash and card totals | Stays "payment method unresolved" |

## To fill in at Gate 2

- The fixed strings: the debt-owed note, the generic reasons, the general questions for other bills, and the worksheet's fixed questions with their ids.
- The register records for the two CFPB links, with ids, versions and starting status.
- The screen id and precondition, from ticket 06's table as built.
- The return-block lines this ticket adds for a hardship request, against ticket 23 as built. If ticket 09's Done note records the fallback, use its seven return sections and keep two cost lines per section. Those sections are `returnBlock`, `returnBlockPay`, `returnBlockCosts1` to `returnBlockCosts4` and `returnBlockMore`, and the fields block `If it is a card bill request` is in `returnBlockMore`, not in one `returnBlock` section.
