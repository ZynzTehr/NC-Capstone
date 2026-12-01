# 16: Timing-request rules

**What to build:** The rules for a voluntary timing request in `src/packages/domain/`, with no screen. A person can ask to split or move one voluntary household payment. The plan changes only when they report that someone agreed. A refusal or no answer keeps the original terms and all work. Unit tests sit in `src/packages/domain/timing-request.test.ts`.

**Blocked by:** 03

**Status:** needs-info

**Phase:** 3

**Verify:** 2

**Decision references:** spec Requests (timing request), Forecast rules, Domain model, Module layout (frozen contracts), Open Points (a cost that has a request; one-time costs only); PRD FR04a, AC4, the Dana fixture; product invariants 1, 3 and 4; review finding F109.

- [ ] `apply` accepts a timing request only for a one-time `voluntaryHousehold` cost with a known amount and a known date. A daily cost, any other kind, an unknown amount or an unknown date is a typed rejection with the session untouched.
- [ ] A `courtOrdered` or `uncertain` cost is rejected and keeps its date and amount.
- [ ] There is one request per cost. A second request on the same cost is rejected.
- [ ] A split is two installments: the first on the original date and the second on one later date. A full move is one installment on the later date. In both, the installments total the original amount, or the command is rejected.
- [ ] Original, proposed and effective installments are separate. While the status is `drafted`, `asked`, `refused` or `noAnswer`, the original terms stay in effect.
- [ ] `agreedInFull` makes the proposed installments effective. `agreedInPart` carries the agreed installments the person enters, under the same shape and total rules.
- [ ] Any status can follow any other. The proposed and agreed terms are kept when a status moves away and back.
- [ ] `toForecastInput` replaces the linked occurrence with the effective installments once. The later payment is never charged in addition to the full original.
- [ ] An installment after the plan end is listed as owed later and stays out of the end balance.
- [ ] While a cost has a request, `apply` rejects a change to its amount, date or kind, and rejects deleting it, until the request is removed.
- [ ] The Dana sessions for the request scenarios are added to the fixtures. Every expected value is a literal from the PRD's Dana table and is never edited to fit the code.
- [ ] Anything added to a contract frozen in ticket 03 is an addition. A rename, a removal or a change of meaning stops the ticket, which asks the owner.
- [ ] Named check: unit `timing-request` passes in `pnpm check`, with a row for a full move and a row for a split.

## I/O and edge cases

All rows use Dana's post-withdrawal snapshot, $140 cash and $38 card, with the $60 cash-only contribution on Day 5.

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | No request | Day 7 end $33, Day 14 end −$37, first short day Day 11 at −$7, no deferred amount |
| E2 | Request `drafted`, `asked`, `refused` or `noAnswer` | The same figures as E1, and the request is kept |
| E3 | Agreed $20 deferral: $40 on Day 5, $20 on Day 15 | Day 7 end $53, Day 14 end −$17, first short day Day 13 at −$7, $20 owed later on Day 15 |
| E4 | Agreed $37 deferral: $23 on Day 5, $37 on Day 15 | Day 7 end $70, Day 14 end $0, no short day before Day 15, $37 owed later on Day 15 |
| E5 | E4 on a 21 day plan, with pay usable Day 22 | First short day Day 15 at −$47, Day 21 end −$107, which includes the deferred $37 |
| E6 | A request on a daily voluntary household cost | Rejected, session untouched |
| E7 | A request on a court-ordered or uncertain cost | Rejected, and the cost keeps its date and amount |
| E8 | Installments that do not total $60 | Rejected, session untouched |

## To fill in at Gate 2

- The full command and rejection-kind names, written against ticket 03's types as built.
- The expected figures for the full-move row. The PRD's table has none, so the owner supplies or approves them.
- Which PRD row the agreed-in-part test uses.
- Whether the later date must fall after the original date, and whether it may be unknown.
- The exact file names of the rule module and the fixture sessions.
