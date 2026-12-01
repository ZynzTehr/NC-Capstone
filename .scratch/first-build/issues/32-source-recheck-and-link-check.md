# 32: Source re-check and link check

**What to build:** The owner opens every official link the site ships, reads each source again, and stamps each content record with the date it was checked. After this ticket no record has a checked date before 2026-12-09, so the demonstration stays current past the deadline. This ticket is owner-only. An agent may list the links and make the edits the owner dictates. An agent never confirms a source and never stamps a date by itself.

**Blocked by:** 29

**Status:** needs-info

**Phase:** 3

**Verify:** 1

**Decision references:** spec Content register, Risks and Limits (the 2026-11-25 row and the broken link row), Alternatives Considered (Broken links), Who Does What. PRD FR10, AC2, AC10, AC11, and the official links in its text. `.agents/rules/authored-content.md` rules 1, 2 and 4.

- [ ] Named check: every official link opens, and no checked date is before Dec 9.
- [ ] The owner opens each official address in the register and the two national links written in `index.html`, by hand, in a browser.
- [ ] The owner confirms each record against its source: both maintained routes, the national route, the food-now step, both request templates, the assistance worksheet, the card guide and both card examples.
- [ ] For the card examples the owner re-checks JPY8's before-use provision against its cancellation provision, and Release Pay's documented request channels.
- [ ] Each confirmed record's checked date is set to the day the owner read it, on or after 2026-12-09.
- [ ] A record whose wording or source changed has its version raised by one.
- [ ] A source that has moved, changed or gone is handled by the owner's choice of two: correct the record from the official page's own text, or mark it withdrawn. Nothing is inferred.
- [ ] No fee, phone number, address, deadline or office is added unless the source states it for that exact place, and the PRD's text allows it.
- [ ] `node scripts/check-content.ts` passes with the real date.
- [ ] `pnpm check` passes after the edits, including the test that compares the `index.html` addresses with the register.
- [ ] This ticket holds a table with one line per record: id, address, opened or not, date read, and version before and after.
- [ ] A redeploy of the changed content happens only on the owner's word in the current conversation.

## To fill in at Gate 2

- When made ready, the Status becomes `ready-for-human`, so an unattended run never claims it.
- The full list of record ids and addresses, taken from the register as it stands at Gate 2.
- Whether an agent prepares the table and the edits, or the owner does all of it.
- What is recorded when a source cannot be reached on the day.
