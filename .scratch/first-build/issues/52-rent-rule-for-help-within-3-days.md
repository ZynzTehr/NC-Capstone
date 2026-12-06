# 52: The rent rule for help within 3 days

**What to build:** The "Help within 3 days" part of the money picture's food help section gains the second official test: rent and utilities more than income plus money on hand. When the person has entered a rent cost and it is more than the money they have, with or without their expected income, the part says so with their own numbers. It never says that the person qualifies.

**Blocked by:** 51

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-05

**Baseline:** c67fdc3

**Phase:** 3

**Verify:** 2

**Decision references:** the owner's words of 2026-12-05: "add the rent rule for help within 3 days too". Ticket 51 left it out ("Not built: the second expedited test"). The coordinator's decisions below are by recommendation, under the owner's standing instruction of 2026-12-04, for the owner's read at Gate 3.

## The official rule

Expedited service also applies when the household's monthly rent or mortgage and utilities are more than its gross monthly income plus its liquid resources. Source: CDSS "CalFresh Eligibility: Basics" ("Housing costs (rent/mortgage & utilities) exceed the monthly gross income & money in checking or savings"), already a source of the `calfresh-limits` record, and the county fact sheets that repeat it. The rule has no dollar figure of its own.

## Coordinator's decisions

1. **Which cost is rent.** The app has no rent kind; a rent bill is a cost whose name the person gave it. A cost counts as rent when its name, trimmed and lower-cased, is exactly one of: `rent or housing` (the guided start's own name), `rent`, `housing`, `mortgage`, `rent or mortgage`. Nothing else is guessed from a name. When several costs match, their amounts are added.
2. **The rent amount** (revised 2026-12-05 after review) is a month's rent, so the schedule matters:
   - a matching cost that repeats every month counts;
   - a matching cost entered once counts when its date falls from Day 1 through Day 30 (the same month as the income), or when it has no date yet;
   - a matching cost entered once on a later day does not count, so next month's rent is not added to this month's;
   - a matching cost paid every day does not count: a nightly rate is not a month's rent, and the app does not multiply it.
   The counted amounts are added. The rent amount is known only when every counted cost has a known amount; an unknown amount makes it not known, never zero. When no cost counts, there is no rent amount and no rent line.
3. **Utilities are not asked.** Rent alone is compared. Utilities only add to the rent side, so rent alone being more is enough for the comparison to hold; the app never says the test fails.
4. **The comparison**, when the record's figures are current (ticket 51's gate) and the CalFresh part shows (income is not known to be at or over the limit):
   - Rent known, money on hand known, income known, and money on hand plus income is less than rent: S14a.
   - Rent known, money on hand known, income not known, and money on hand is less than rent: S14b.
   - Otherwise: nothing new.
5. **Where.** Under S12 "Help within 3 days", after S8a or S8b when one of them shows. S12 shows when S8a, S8b, S14a or S14b shows.
6. **Stale or withdrawn record:** no 3-day part, as in ticket 51.
7. **Amounts in the strings** are the person's own, written by the app's money formatter (`$600`, `$160`). They appear on the person's own screen only: never in an address, storage, a request, a log or the title, and not on the printed sheet.
8. **Nothing else changes.** Ticket 51's rows FH1 to FH17 keep their results, except that a session with a rent cost may now also show S14a or S14b. Dana and Renee figures are untouched; if either holds a cost named as in decision 1, the section may gain the new line, and that is reported, not hidden.

## Strings

| Id | Text |
| --- | --- |
| S14a | Your rent of {rent} is more than the {total} you have in cash, card and bank money and expect as income this month. Counties can give help within 3 days when rent and utilities are more than income plus money on hand. They check every application for it. Answer the application's questions about your rent and the money you have now. |
| S14b | Your rent of {rent} is more than the {hand} you have in cash, card and bank money. If your income this month plus that money is less than your rent and utilities, counties can give help within 3 days. They check every application for it. Answer the application's questions about your rent and the money you have now. |

## I/O and edge cases

| Row | Entered | Shows under S12 |
| --- | --- | --- |
| RR1 | Cash $40, income $120 on Day 9, "Rent or housing" $600 | S8a, then S14a with `$600` and `$160` |
| RR2 | Cash $400, income $120 on Day 9, Rent $600 | S14a with `$600` and `$520`; no S8a |
| RR3 | Cash $400, no income, Rent $600 | S14b with `$600` and `$400`; no S8b |
| RR4 | Cash $40, no income, Rent $600 | S8b, then S14b with `$600` and `$40` |
| RR5 | Cash $700, income $120, Rent $600 | no 3-day part |
| RR6 | Cash $400, income $200 exactly making $600, Rent $600 | no S14a (not less than) |
| RR7 | Cash $400, income $120, Rent amount "I don't know" | no S14 line |
| RR8 | Cash "I don't know", Rent $600 | no S14 line |
| RR9 | Cash $400, income $120, a cost named "Car rental" $600 | no S14 line |
| RR10 | Cash $400, income $120, costs "Rent" $400 and "Mortgage" $300 | S14a with `$700` and `$520` |
| RR11 | Cash $400, release card $300, income $120, Rent $600 | no S14 line (money on hand $700) |
| RR12 | Cash $400, income $3,000, Rent $4,000 | no CalFresh part and no 3-day part |
| RR13 | RR2 with the record stale or withdrawn | no 3-day part |
| RR14 | Name " RENT  " with spaces and capitals | counts as rent |
| RR15 | Cash $30, no income, "Rent" $40 paid every day | no S14 line (a daily cost is not a month's rent) |
| RR16 | Cash $700, no income, "Rent" $600 once on Day 1 and "Rent" $600 once on Day 32 | no S14 line (this month's rent is $600) |
| RR17 | Cash $400, no income, "Rent" $600 once on Day 30 | S14b with `$600` and `$400` |
| RR18 | Cash $400, no income, "Rent" $600 once on Day 31 | no S14 line |
| RR19 | Cash $400, no income, "Rent" $600 once with no date yet | S14b with `$600` and `$400` |
| RR20 | Cash $400, no income, "Rent" $600 every month and "Rent" $40 every day | S14b with `$600` and `$400` |
| RR21 | Cash $100, release card $300 marked not available, no income, Rent $600 every month | S14b with `$600` and `$400`: the line names cash, card and bank money |

## Acceptance

- [ ] Rows RR1 to RR14, with S14a and S14b word for word and the amounts from the money formatter.
- [ ] Ticket 51's rows keep their results; no figure changes; Dana and Renee oracles untouched.
- [ ] Both strings pass the banned-phrase check and hold none of qualif, eligible, approved, guarantee, will get.
- [ ] The privacy guard sees no typed amount in any address or request; the printed sheet is unchanged.
- [ ] axe passes on the money picture with the new lines.
- [ ] The first load stays within 205,000 bytes; if it cannot, the builder stops and reports, and does not change the limit.
- [ ] The mockup's food help section matches.
- [ ] `vp run check` exits 0.

## Comments

- Drafted 2026-12-05 by the coordinator from the owner's words of the same day, on the built app at c67fdc3 (first load 203,946 bytes).
- 2026-12-05, after the first review: decision 2 was wrong as first written ("date and schedule do not matter"). A nightly rate read as a month's rent, and two months' rent were added. Decision 2 is revised above, with rows RR15 to RR20. S14a and S14b now name what the amount holds ("in cash, card and bank money"), because money on hand counts card money whatever its access, as the agency does, and "you have right now" read wrongly for a card that cannot be used yet (row RR21).
- Done 2026-12-05: `vp run check` exit 0 on the working tree over c67fdc3 (2101 unit tests in 109 files, 5 todo; export checks pass at 204,414 of 205,000 bytes; Chromium 673 passed, 2 skipped; WebKit 671 passed, 4 skipped; a11y coverage verified).
  - Rows: unit RR1 to RR21 comparing the whole hint, with boundary rows (equal to the rent, $1 under, Day 1 and the day before it, a counted against an uncounted unknown amount, no plan); e2e RR1 to RR4, RR9, RR12, RR13 and RR16, and a row that the printed sheet and preview hold neither line. Ticket 51's FH rows are unchanged. Dana and Renee hold no cost named as in decision 1, a unit test pins that, and their oracles are untouched.
  - The builder's readings, accepted: with no plan, a dated one-time rent cannot be placed and is not counted, while an undated or monthly one is; an income outside Day 1 to Day 30 is not known and gives S14b; the day count is one helper shared with the income rule.
  - Review: two independent reviewers on the first build, a fix round, a recheck, then a verifier on the revision (reviewer agents, Fable 5.2; builder Sonnet 5.5). Found and fixed: decision 2 as first written made a nightly rate read as a month's rent and added two months' rent (the coordinator's error, revised above); "you have right now" read wrongly for card money that cannot be used yet (wording revised); RR unit rows compared part of the result (now the whole hint); two e2e rows checked one sentence (now the whole line); two misleading test comments.
  - Unverified: a real screen reader on the new lines. The mockup has no bank accounts, so its money on hand is cash and card.
  - The first load is 586 bytes under its limit.
- 2026-12-05, the owner: "raise the limit to 210 KB". Ticket 52 left the first load at 204,414 of 205,000 bytes. `FIRST_LOAD_LIMIT_BYTES` in `scripts/export-checks.ts`, DESIGN.md's Budgets and the spec's check line now say 210 KB.
