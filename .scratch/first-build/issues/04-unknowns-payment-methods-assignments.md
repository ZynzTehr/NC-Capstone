# 04: Unknowns, payment methods, assignments

**What to build:** The part of the engine that keeps a picture honest when something is not known or cannot be paid from a pocket. When a person leaves an amount blank or says "I don't know", has no card, cannot use their card, has a bill that needs a bank, or has not said which pocket pays a cost, the forecast names what it leaves out and never shows a partial figure as complete. A cost that no pocket can be shown to pay still counts in the combined gap and is listed as unresolved. The person can assign a cost that accepts either pocket to cash or to card, as a whole. This ticket finishes `forecast` for every row of the spec's unknowns table, builds the `assignCost` command, and proves the PRD's pre-withdrawal case: cash is $40 short on Day 5 while the card still holds $95.

**Blocked by:** 03

**Status:** done

**Claimed by:** claude@local, 2026-11-30

**Baseline:** edfafa607a5b8b49e83f1b24f3b00663fa3c4180

**Phase:** 1

**Verify:** 2

**Decision references:** spec: Forecast rules, with the table "How an unknown reaches each ledger" and the paragraph beneath it; Domain model (amount states, the `missing` reasons); Open Points rows on Dana's pockets and on the two lines beneath the headline; Testing Decisions. PRD: FR02, FR03, AC3, AC5 (the bank-required or unknown route), the Dana fixture. `CONTEXT.md`: Key decisions on the bank-only route, on one pocket per cost, and on blank, "I don't know" and "No card". `DESIGN.md`: States (Partial, Unresolved). `.agents/rules/product-invariants.md`: 1, 2, 4. Ticket 03: Types, Functions, Cases this ticket leaves unbuilt. Review round 2: F100 (first half), F108.

- [x] `forecast` follows rules U1 to U12 below, and the `unbuilt()` calls for the eight cases that ticket 03 marks "Built in 04" are removed.
- [x] `apply` handles `assignCost` as written below and no longer calls `unbuilt('assignCost')`.
- [x] The named check passes: `pnpm check` runs the unit suite `payment-methods` (file `src/packages/domain/payment-methods.test.ts`), and its row P1 shows cash at −$40 on Day 5 with $95 on the card.
- [x] Every row in the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids the test file covers.
- [x] No type, field or name from ticket 03 is renamed, removed or given a new meaning. If a row cannot pass without that, the ticket stops and asks the owner.
- [x] No row's expected value is edited to match the code. Rows P1 to P6 use the PRD's and the spec's literals.
- [x] Unknown, not entered and not applicable are never read as zero anywhere in `forecast`.
- [x] A cost whose route needs a bank, or is unknown, is never assigned to cash or card by the engine.
- [x] The suite `forecast-fixtures` from ticket 03 still passes unchanged.
- [x] One independent review of the diff is recorded in the ticket before it is marked done.

## Target files

| File | Change |
|---|---|
| `src/packages/domain/forecast.ts` | Add rules U1 to U12. Remove the eight `unbuilt()` calls this ticket owns |
| `src/packages/domain/apply.ts` | Build `assignCost` |
| `src/packages/domain/payment-methods.test.ts` | New. Rows P1 to P6, M1 to M18, U1 to U24 |

No file outside `src/packages/domain/` changes.

## Rules

The types, the list orders and rules 1 to 14 are in ticket 03. These rules extend them. "Not known" means an amount whose kind is `unknown` or `notEntered`. The two kinds behave the same in every rule.

**Starting balances.** These are checked in this order, and the first that matches decides the card ledger and the combined start.

- U1. Cash not known: the cash ledger is `unavailable` with `cashAmountMissing` on every day, and so is combined. The card ledger follows U2 to U5 on its own.
- U2. No card, which is a card amount of `notApplicable`: the card ledger is `none`. Combined starts at the cash cents. Access is not read.
- U3. Card access `unavailable`: the card ledger is `unavailable` with `cardAccessUnavailable`. Combined starts at the cash cents and is complete. The card amount is not read.
- U4. Card access `unknown`: the card ledger is `unavailable` with `cardAccessUnconfirmed`. Combined starts at the cash cents and is partial with `cardAccessUnconfirmed` on every day. The card amount is not read.
- U5. Card access `available` and the card amount not known: the card ledger is `unavailable` with `cardAmountMissing`, and so is combined. Cash is unaffected.
- `usableTotal` is the combined start under these rules. An `unavailable` ledger keeps only its starting reasons in `missing` and takes no further entries.

**Costs.** "From its day on" means from the day of the cost's first applying occurrence through the last plan day.

- U6. A cost whose amount is not known is not subtracted from any ledger. From its day on, the ledger of its assigned pocket is partial with `costAmountMissing`, and combined is partial with `costAmountMissing`.
- U7. A once cost with no date has no occurrence. It is listed in `unscheduled`. On every day in `days`, the ledger of its assigned pocket is partial with `costDateMissing`, and combined is partial with `costDateMissing`. This holds whether or not its amount is known.
- U8. A cost that permits either pocket and is unassigned, as ticket 03's rule 9 says: combined subtracts it and stays complete, both pocket ledgers are partial with `costUnassigned` from its day on, and it is listed in `unresolved` with why `unassigned`. When that cost also has an amount that is not known, combined follows U6 and the pocket ledgers carry `costUnassigned` only. When that cost has no date, combined follows U7 and both pocket ledgers carry `costUnassigned` on every day.
- U9. A cost whose `permitted` is `otherOrBank` or `unknown` touches neither pocket ledger. Combined subtracts each applying occurrence and is partial with `methodUnresolved` from its day on. The cost is listed in `unresolved` with why `needsBankOrOther` or `methodUnknown`. When its amount is not known, combined carries `costAmountMissing` in place of `methodUnresolved`, because the cost is not in the sum. When it has no date, combined carries `costDateMissing` on every day. In both cases it stays in `unresolved`.
- U10. A cost assigned to card when there is no card, when card access is `unavailable` or when card access is `unknown`: the cash ledger is unaffected, the card ledger stays `none` or `unavailable`, and combined subtracts each applying occurrence and is partial with `methodUnresolved` from its day on. The cost is listed in `unresolved` with why `cardNotUsable`. The amount and date exceptions in U9 apply here too.
- U11. A cost assigned to card when access is `available` and the card amount is not known is not unresolved. Card and combined are already `unavailable` under U5.

**Withdrawals.**

- U12. A withdrawal that applies and has a fee that is not known: cash rises by the cash received and stays complete. Card falls by the cash received only and is partial with `feeMissing` from that day on. Combined is unchanged in cents and is partial with `feeMissing` from that day on.

The spec's twelfth row, not applicable on any amount but the card amount, reaches no ledger because `apply` rejects it. Ticket 03 builds that check, and rows U21 to U23 prove it here.

**Reading of two table rows.** The spec's row for an unassigned cost says the pocket ledgers are "Partial" without a day. This ticket reads it as partial from the cost's day on, the same as the row above it. The row for a cost that needs a bank says combined is "Partial: payment method unresolved", and this ticket keeps that: the combined figure is partial, and the cost is also in the `unresolved` list.

**Both lines.** The earliest pocket shortfall and the unresolved list are separate fields of the result. Both are filled whenever both apply, so an unresolved cost never hides an earlier pocket shortfall. Row P6 proves it.

### assignCost

`{ type: 'assignCost'; id; assigned }`. Checks, in order: an unknown id gives `unknownCost`. The pair of the cost's stored `permitted` and the `assigned` sent follows the matrix below, and a pair marked rejected gives `assignmentNotPermitted`. On success the cost's `assigned` becomes the stored value and nothing else changes. Assigning a cost to card is allowed when there is no usable card. Rule U10 then lists it as unresolved.

## The matrix of permitted and assigned payment methods

This matrix is the rule for `addCost`, `editCost` and `assignCost`. The engine never chooses a pocket for a cost that accepts either, and never assigns a bank or unknown route to cash.

| permitted | assigned sent | Stored | In the forecast |
|---|---|---|---|
| cash | cash | cash | Lowers cash and combined |
| cash | unassigned | cash | Lowers cash and combined |
| cash | card | Rejected `assignmentNotPermitted` | Nothing changes |
| card | card | card | Lowers card and combined with a usable card. Otherwise rule U10 |
| card | unassigned | card | The same |
| card | cash | Rejected `assignmentNotPermitted` | Nothing changes |
| either | cash | cash | Lowers cash and combined |
| either | card | card | Lowers card and combined with a usable card. Otherwise rule U10 |
| either | unassigned | unassigned | Rule U8: combined only, pockets partial, listed as unresolved |
| otherOrBank | unassigned | unassigned | Rule U9: combined only and partial, listed as unresolved |
| otherOrBank | cash | Rejected `assignmentNotPermitted` | Nothing changes |
| otherOrBank | card | Rejected `assignmentNotPermitted` | Nothing changes |
| unknown | unassigned | unassigned | Rule U9, with why `methodUnknown` |
| unknown | cash | Rejected `assignmentNotPermitted` | Nothing changes |
| unknown | card | Rejected `assignmentNotPermitted` | Nothing changes |

## I/O and edge cases

Rows P1 to P6 use the Dana fixtures from ticket 03 and the PRD's and spec's figures. The other forecast rows use base B: a 14 day plan from 2026-12-01, a snapshot on 2026-12-01 with cash $100 and card $50 with access `available`, and no costs, withdrawals, installments or confirmed terms unless the row adds them. Base B's figures are plain sums of the row's own inputs. "Day N" is the `days` entry whose `day` is N.

| Row | Input or state | Expected outcome |
|---|---|---|
| P1 | `forecast(danaPreWithdrawalCardFood)`: cash $40, card $140, food and contact assigned to card | Day 5 cash is complete −$40. Day 5 card is complete $95. `pocketShortfall` is cash, Day 5, −$40. `unresolved` is empty |
| P2 | `forecast(danaOriginal)`: food and contact unassigned | Combined Day 14 is complete −$37 and `firstShortDay` is Day 11 at −$7. `unresolved` is `c1` and `c3` with why `unassigned`. Cash and card are partial on every day. `pocketShortfall` is null |
| P3 | `danaExampleSession`, then `assignCost` c1 to cash and c3 to cash | Cash is complete on every day. `pocketShortfall` is cash, Day 7, 2026-12-07, −$5. `unresolved` is empty. Combined Day 14 is still −$37 |
| P4 | `danaExampleSession`, then `assignCost` c1 to card and c3 to card | Card is complete on every day. `pocketShortfall` is card, Day 4, 2026-12-04, −$1. `unresolved` is empty. Combined Day 14 is still −$37 |
| P5 | `danaExampleSession`, then `assignCost` c1 to cash only | `unresolved` is `c3` only. Card is partial with `costUnassigned` for `c3` only. Combined Day 14 is still complete −$37 |
| P6 | `danaExampleSession`, then `assignCost` c1 to card, with c3 left unassigned | `pocketShortfall` is not null and `unresolved` holds `c3`, so both are reported together |
| M1 | `addCost` permitted cash, assigned cash | ok, stored cash |
| M2 | `addCost` permitted cash, assigned unassigned | ok, stored cash |
| M3 | `addCost` permitted cash, assigned card | Rejected `assignmentNotPermitted`. The session is the same object |
| M4 | `addCost` permitted card, assigned card | ok, stored card |
| M5 | `addCost` permitted card, assigned unassigned | ok, stored card |
| M6 | `addCost` permitted card, assigned cash | Rejected `assignmentNotPermitted` |
| M7 | `addCost` permitted either, assigned cash | ok, stored cash |
| M8 | `addCost` permitted either, assigned card | ok, stored card |
| M9 | `addCost` permitted either, assigned unassigned | ok, stored unassigned |
| M10 | `addCost` permitted otherOrBank, assigned unassigned | ok, stored unassigned |
| M11 | `addCost` permitted otherOrBank, assigned cash, and assigned card | Both rejected `assignmentNotPermitted` |
| M12 | `addCost` permitted unknown, assigned unassigned | ok, stored unassigned |
| M13 | `addCost` permitted unknown, assigned cash, and assigned card | Both rejected `assignmentNotPermitted` |
| M14 | `editCost` that changes a cost from either and card to permitted cash with assigned card | Rejected `assignmentNotPermitted`. The cost is unchanged |
| M15 | `assignCost` on an either cost: to cash, then to card, then to unassigned | Each ok, and the stored value follows each time |
| M16 | `assignCost` to cash on a cost that permits otherOrBank, and on one that permits unknown | Both rejected `assignmentNotPermitted` |
| M17 | `assignCost` with id `c99` | Rejected `unknownCost` |
| M18 | `assignCost` to card on an either cost in a session with no card | ok, stored card. The forecast lists the cost in `unresolved` with why `cardNotUsable` |
| U1 | Base B with cash `unknown` | Cash is `unavailable` with `cashAmountMissing` on every day. Card is complete $50. Combined is `unavailable` with `cashAmountMissing`. `usableTotal` is `unavailable`. `gapCents` is null and `firstShortDay` is null |
| U2 | Base B with cash `notEntered` | The same as U1 |
| U3 | Base B with no card | Card is `none` on every day. Combined is complete $100. `usableTotal` is complete $100. Cash is complete $100 |
| U4 | Base B with card access `unavailable` | Card is `unavailable` with `cardAccessUnavailable`. Combined is complete $100. `usableTotal` is complete $100 |
| U5 | Base B with card access `unknown` | Card is `unavailable` with `cardAccessUnconfirmed`. Combined is partial $100 with `cardAccessUnconfirmed` on every day. `usableTotal` is partial $100 |
| U6 | Base B with the card amount `unknown`, and again with `notEntered`, access `available` | Card is `unavailable` with `cardAmountMissing`. Combined is `unavailable` with `cardAmountMissing`. Cash is complete $100 |
| U7 | Base B with the card amount `unknown` and access `unavailable` | Combined is complete $100, because the access row comes first. Card is `unavailable` with `cardAccessUnavailable` |
| U8 | Base B with the card amount `unknown` and access `unknown` | Combined is partial $100 with `cardAccessUnconfirmed`. Card is `unavailable` with `cardAccessUnconfirmed` |
| U9 | Base B with a once cost on 2026-12-03, amount `unknown`, cash only | Cash Days 1 and 2 are complete $100. Cash Days 3 to 14 are partial $100 with `costAmountMissing`. Card is complete $50 on every day. Combined Days 1 and 2 are complete $150, and Days 3 to 14 are partial $150 with `costAmountMissing` |
| U10 | The same cost, card only | Card Days 3 to 14 are partial $50 with `costAmountMissing`. Cash is complete $100 on every day. Combined is as in U9 |
| U11 | The same cost with amount `notEntered` | The same as U9 |
| U12 | Base B with a once cost of $20, cash only, with no date | `unscheduled` holds the cost with a known $20. Cash is partial $100 with `costDateMissing` on every day. Card is complete $50. Combined is partial $150 with `costDateMissing` on every day. Nothing is subtracted |
| U13 | The same cost, card only | Card is partial $50 with `costDateMissing` on every day. Cash is complete $100 |
| U14 | Base B with a once cost of $20 on 2026-12-03 that permits either and is unassigned | Cash Days 3 to 14 are partial $100 with `costUnassigned`. Card Days 3 to 14 are partial $50 with `costUnassigned`. Combined Day 2 is complete $150 and Day 3 is complete $130. `unresolved` holds the cost with why `unassigned` |
| U15 | The U14 cost with amount `unknown` | Combined Days 3 to 14 are partial $150 with `costAmountMissing`. Both pockets carry `costUnassigned` and not `costAmountMissing`. The cost is in `unresolved` |
| U16 | Base B with a once cost of $20 on 2026-12-03 that permits `otherOrBank` | Cash is complete $100 and card is complete $50 on every day. Combined Day 2 is complete $150. Combined Days 3 to 14 are partial $130 with `methodUnresolved`. `unresolved` holds the cost with why `needsBankOrOther`. `usableTotal` is complete $150, so the totals are positive and the cost is still unresolved |
| U17 | The U16 cost with `permitted` `unknown` | The same figures, with why `methodUnknown` |
| U18 | Base B with no card and a once cost of $20 on 2026-12-03 that is card only | Cash is complete $100. Card is `none`. Combined Days 3 to 14 are partial $80 with `methodUnresolved`. `unresolved` holds the cost with why `cardNotUsable` |
| U19 | Base B with card access `unavailable` and the same card-only cost | Card is `unavailable`. Combined Days 3 to 14 are partial $80 with `methodUnresolved`. Why is `cardNotUsable` |
| U20 | Base B with card access `unknown` and the same card-only cost | Combined Days 1 and 2 are partial $100 with `cardAccessUnconfirmed`. Days 3 to 14 are partial $80 with `cardAccessUnconfirmed` then `methodUnresolved`, in that order. Why is `cardNotUsable` |
| U21 | `setSnapshot` with cash `notApplicable` | Rejected `notApplicableNotAllowed`, field `cash`. The session is the same object and no ledger is produced |
| U22 | `addCost` and `editCost` with amount `notApplicable` | Both rejected `notApplicableNotAllowed`, field `amount` |
| U23 | `setIncome` with amount `notApplicable` | Rejected `notApplicableNotAllowed`, field `amount` |
| U24 | Base B with a withdrawal on 2026-12-02, cash received $40, fee `unknown`, not reflected. The input is built as plain data, because ticket 05 builds the command | Day 1 is cash $100, card $50, combined $150, all complete. Day 2 cash is complete $140. Day 2 card is partial $10 with `feeMissing`. Day 2 combined is partial $150 with `feeMissing`. The partial mark holds through Day 14 |

## Comments

- Done 2026-11-30: `vp run check` exit 0 on 24d8d8b, rerun by the coordinator (284 unit tests in 13 files, 35 Chromium browser tests); matrix: P1 to P6, M1 to M18 and U1 to U24 in `payment-methods.test.ts`, all tested; review: code review by the reviewer agent on opus, pass with follow-ups, fixed in 24d8d8b (combined names only the missing cash when cash is unknown, as U1 says; U11 and U17 fully asserted; a daily unknown-amount test added). No addition to `types.ts`. Decisions the ticket left open: the unbuilt-commands test in `apply.test.ts` now uses `removeWithdrawal`; an undated once cost with effective installments follows its installments; unknown-amount marks are added at each applying occurrence; unverified: a withdrawal with an available card of unknown amount, which ticket 05's row W17 tests.
