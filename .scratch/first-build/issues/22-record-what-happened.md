# 22: Record what happened

**What to build:** The Record what happened screen. A person notes one outside action as separate facts: what was started, what they reported as submitted, what evidence they hold, whether proof was asked for, the response, and whether a benefit was issued and is usable. No fact changes another, and none changes a balance. An unknown date and no receipt are allowed. A card balance-return request or check is recorded the same way.

**Blocked by:** 08, 10, 14

**Status:** needs-info

**Phase:** 3

**Verify:** 2

**Decision references:** spec Action records, Domain model (action record), Forecast rules, Sheets and print, Revised Plan (the note), Open Points ("confirm card access again"; dates outside the plan), Scope control (the Dec 6 shrink); `DESIGN.md` Screens (sketch w4), States; PRD "Record what happened and continue", FR03, FR05, AC6, AC11, AC12; product invariants 2 and 5.

- [ ] An action record holds the route and channel, the date started, the reported submission or request date or unknown, whether evidence is held, whether a verification request was reported with its date or unknown, the response and its date, and issued, usable and access status.
- [ ] The seven facts are independent: started, reported submitted, evidence held, verification requested, response, issued and usable. Setting one alone leaves the others unchanged.
- [ ] A submission or hand-in can be reported with no receipt and with an unknown date. A later verification request does not undo it.
- [ ] Action records are not part of the forecast input type. Pending or approved aid, a pending request, a transfer or a check that cannot be used adds no cash.
- [ ] Opening an outside link creates no record and changes no status.
- [ ] Issued-benefit status never offsets a food cost.
- [ ] A record can hold a card balance-return request or check. It offers "confirm card access again", which sends the person to the entry screen, where balances are entered. The record stores nothing that changes a balance.
- [ ] Newly usable money enters only through a new snapshot.
- [ ] A note is one optional free-text field on the record. It prints only when selected and is never re-entered.
- [ ] A date inside the plan is picked from the day list. A date outside the plan, or with no plan at all, is typed in a `DateField`. "Date not known" is a choice.
- [ ] The week sheet gains the action summaries section, with only the records the person chose to print.
- [ ] There is no per-document tracker and no upload. The seeded journey gains a seed for the note and every other free-text field.
- [ ] Named checks: unit `action-record` in `src/packages/domain/action-record.test.ts` and e2e `record-what-happened` pass in `pnpm check`.

## I/O and edge cases

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | $0 cash, $50 card with access unavailable, a pending $50 check recorded | Usable total $0 |
| E2 | E1, then the check is recorded as received and not usable | Usable total still $0 |
| E3 | A new snapshot of $50 cash and $0 card | $50 is counted once |
| E4 | Card access unknown | The result is partial: does not include card money |
| E5 | An official portal is opened and nothing is recorded | Nothing is marked submitted, and no record exists |
| E6 | Submission reported with no receipt and an unknown date | Accepted and kept |
| E7 | A verification request is reported after a submission | The reported submission is unchanged |
| E8 | A record marked approved or issued | No balance changes |

## To fill in at Gate 2

- The full action record type, its commands and rejection kinds, written against ticket 03's types as built.
- The closed lists for channel, response and the issued, usable and access statuses, and each field's label.
- The screen id and precondition, from ticket 06's table as built.
- The return-block lines for an action summary, against ticket 23 as built. If ticket 09's Done note records the fallback, use its seven return sections and keep two cost lines per section. The return lines then live in `returnBlock`, `returnBlockPay`, `returnBlockCosts1` to `returnBlockCosts4` and `returnBlockMore`, not in one `returnBlock` section, and the `Action summary` fields block is in `returnBlockMore`.
- Whether the Dec 6 shrink applies, which makes this one compact form.
