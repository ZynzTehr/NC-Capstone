# 29: Content status and recovery

**What to build:** Every route, template, worksheet and card example shows its status honestly. More than 30 days after its checked date, a maintained route or card example shows a warning and the official source in place of its steps or rates. A withdrawn route is not offered for new use, and an action record that names it is kept and shown with the withdrawal notice and the source index. A record that is historical, unknown or in conflict shows its questions and its source and no rate. A broken link never costs the person their work.

**Blocked by:** 08, 20, 22, 27

**Status:** needs-info

**Phase:** 3

**Verify:** 2

**Decision references:** spec Content register, Module layout (`content`), Testing Decisions, the Open Points row on the withdrawn state, and review finding F78. `DESIGN.md` States (Stale content, Withdrawn route, Outside link). PRD FR08, FR10, AC10. `.agents/rules/authored-content.md` rules 2 and 4.

- [ ] The unit suite `content-status` is `src/packages/content/content-status.test.ts`, takes `today` as an injected date, runs inside `pnpm check`, and covers rows E1 to E5.
- [ ] The browser suite `stale-and-withdrawn` under `e2e/` passes inside `pnpm check` on the sealed export. It reaches the stale state by fixing the clock, and covers rows E2 and E6.
- [ ] Freshness uses the device date at view time. Day 30 after the checked date is current and day 31 is stale.
- [ ] A stale maintained route or card example shows the warning and the official source in place of its detailed steps or rates.
- [ ] A stale template, worksheet, guide question list or entry-only route keeps its text and adds the warning.
- [ ] A withdrawn route is not offered on the route chooser. An action record that names it, typed in this session or re-entered from paper, is kept and shown with the withdrawal notice and the source index.
- [ ] The withdrawn, conflict and historical states are proved at seam A, by passing a test register as the last parameter of the content functions. There is no second export. The withdrawn state in a browser is recorded as unverified in this ticket and in ticket 35.
- [ ] A record that is a historical lead, unknown or in conflict shows its questions and its official source and no rate. No place or brand input selects a card example.
- [ ] Every outside link keeps its "Link not working?" line, which leads to the source index with the session intact.
- [ ] `scripts/check-content.ts`, run as `node scripts/check-content.ts`, still fails on a stale record that is not withdrawn, and passes when that record is withdrawn.
- [ ] No fee, phone number, address, deadline or office is added. The warning and the notice link to the official page the record already names.

## I/O and edge cases

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | A maintained route checked 2026-11-25, viewed with `today` 2026-12-25 | Current. Its steps are shown |
| E2 | The same route viewed with `today` 2026-12-26 | Stale. The warning and the official source replace the steps |
| E3 | A test register in which a route is withdrawn | The route is not offered for new use. An existing action record that names it is kept, with the notice and the source index |
| E4 | A test register in which a card example is historical or in conflict | Its questions and source are shown. No rate is shown and none reaches a calculation |
| E5 | A place or brand that matches a card example's state or brand | No example and no fee is selected |
| E6 | A person with work in memory follows "Link not working?" | The source index is shown and the work is still there |

## To fill in at Gate 2

- The fixed wording of the stale warning and of the withdrawal notice, read by the owner.
- The owner's word on dropping the second export, which departs from the spec's Open Points reading.
- Which screens ticket 08, 20 and 22 built that need a stale or withdrawn state added, by screen id.
- Whether the Dec 7 shrink applies: the rules and one visible state each.
