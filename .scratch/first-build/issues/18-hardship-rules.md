# 18: Hardship rules

**What to build:** The rules for a credit card hardship request in `src/packages/domain/`, with no screen. A person records a request to their card's original issuer for a temporary lower minimum. The forecast changes only when they report that the issuer confirmed the payment and its dates. An offer or an acceptance alone changes nothing. Unit tests sit in `src/packages/domain/hardship.test.ts`.

**Blocked by:** 03

**Status:** needs-info

**Phase:** 3

**Verify:** 2

**Decision references:** spec Requests (hardship request), Forecast rules (the unknown cost amount row), Domain model, Module layout (frozen contracts), Open Points (the eight statuses; an unknown through date and a second request; a cost that has a request); PRD FR04b, AC5, the Renee fixture; product invariants 1, 3 and 4; review finding F109.

- [ ] `apply` accepts a hardship request only for a `currentCardMinimum` cost whose issuer is `original`. A cost of kind `oldDormant`, `collector`, `courtOrdered`, `uncertain` or `otherBill`, or an issuer of `other` or `unknown`, is a typed rejection, and the cost keeps its reported facts.
- [ ] There is one hardship request per session. A second is rejected until the first is removed.
- [ ] The eight statuses stay distinguishable: drafted, asked, pending, offered, accepted, confirmed-effective, refused and no answer. Any status can follow any other, and the terms are kept when a status moves away and back.
- [ ] Only confirmed-effective changes the forecast. It needs a known confirmed payment and a known from date. The through date may be unknown.
- [ ] Confirmed terms apply once, to an occurrence of the request's own cost dated inside the from and through dates, or on or after the from date when the through date is unknown. The original charge is never applied in addition to the confirmed one.
- [ ] With an unknown through date the affected results are partial and name the unknown end date.
- [ ] A reported fee or catch-up amount is added once to its occurrence. A fee whose amount is unknown keeps the affected results partial.
- [ ] A later minimum inside the plan is a separate cost. When its amount is unknown, the results from its date on are partial.
- [ ] Nothing is inferred from the difference between two minimums: no interest, payoff, forgiveness or catch-up.
- [ ] While a cost has a request, `apply` rejects a change to its amount, date or kind, and rejects deleting it.
- [ ] The Renee sessions for the request scenarios are added to the fixtures. Every expected value is a literal from the PRD's Renee table.
- [ ] Named check: unit `hardship` passes in `pnpm check`, with the row where a Day 15 start leaves Day 9 unchanged.

## I/O and edge cases

All rows use Renee: $150 cash, no card, $10 a day for Days 1 to 14 and a $40 minimum on Day 9.

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | No request, or status drafted, asked, pending, offered, accepted, refused or no answer | Day 9 end $20, Day 13 end −$20, Day 14 end −$30, first short day Day 12 at −$10, Day 11 is $0 |
| E2 | Confirmed-effective, $15 payment, effective for Day 9 | Day 9 end $45, Day 13 end $5, Day 14 end −$5, first short day Day 14 at −$5 |
| E3 | Confirmed-effective with a from date of Day 15 | Day 9 is unchanged: Day 9 end $20 |
| E4 | E2 with a reported fee of unknown amount | The affected results are partial and name the fee |
| E5 | A later minimum inside the plan with an unknown amount | Partial from its date on: does not include it |
| E6 | A request on an old, dormant, collector, court-ordered or uncertain debt | Rejected, facts kept |
| E7 | A second hardship request | Rejected until the first is removed |

## To fill in at Gate 2

- The full command and rejection-kind names, written against ticket 03's types as built.
- The closed list of `unknownTerms` ids, which must match the worksheet questions in ticket 19.
- The figures for the reported-fee-added-once row. The PRD's table has none, so the owner supplies or approves them.
- The exact file names of the rule module and the fixture sessions.
