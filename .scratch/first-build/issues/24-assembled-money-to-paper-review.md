# 24: Assembled money-to-paper review

**What to build:** One browser journey, `money-journey`, that walks the second core path end to end as a person would: Start, money entry, a request and its answer, and a printed week sheet. It proves that the screens from tickets 14 to 23 work together on the sealed export. It adds no feature. It changes code only to fix a defect the journey finds.

**Blocked by:** 17, 18, 19, 20, 21, 22, 23

**Status:** needs-info

**Phase:** 3

**Verify:** 2

**Decision references:** spec Experience Acceptance (the three core paths), Testing Decisions (seam B, the privacy guard, print), Sheets and print, Phases (the phase 3 Exit); `DESIGN.md` Acceptance (the first row, and "Screen and paper agree"), States, Print; PRD AC3, AC4, AC5, AC8, both fixtures; product invariants 3, 4 and 5.

- [ ] The journey runs at 360px wide and at desktop width, driven by role and label, with no account.
- [ ] It runs under the privacy guard and the shared accessibility fixture on every screen and state it visits.
- [ ] The Dana leg types Dana from the fixture's literal values, prepares a timing request, records an agreement and ends on a filled week sheet preview.
- [ ] The Renee leg types Renee, prepares a hardship request, records a pending status and then a confirmed one, and ends on a filled preview.
- [ ] The sheet's requests section shows original, proposed and effective terms. Renee's pending and confirmed states read differently on the sheet.
- [ ] The preview and the print-media render show the same figures, with the strip and the footer present.
- [ ] Print is tested under print media with a stubbed print call, and each sheet is written to a PDF artifact under `artifacts/`.
- [ ] After print the app shows the one neutral line and claims nothing. A cancelled print keeps the session.
- [ ] After every step the address is the origin alone, nothing is in storage, and every request is a same-origin static GET.
- [ ] Every expected value is a literal from the PRD's tables. A failing expectation is a defect or a question for the owner.
- [ ] Named check: e2e `money-journey` passes in `pnpm check`.

## I/O and edge cases

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | Dana typed in, no request | Day 7 end $33, Day 14 end −$37, first short day Day 11 at −$7 |
| E2 | Dana, agreed $37 deferral | Day 5 payment $23, Day 7 end $70, Day 14 end $0, $37 owed later on Day 15 |
| E3 | Dana, agreed $20 deferral | Day 5 payment $40, Day 7 end $53, Day 14 end −$17, first short day Day 13 at −$7 |
| E4 | Renee typed in, request pending | Day 9 end $20, Day 14 end −$30, first short day Day 12 at −$10 |
| E5 | Renee, issuer-confirmed $15 payment effective for Day 9 | Day 9 end $45, Day 13 end $5, Day 14 end −$5, first short day Day 14 at −$5 |
| E6 | The filled sheet under print media | The same figures as the preview, black on white, no meaning carried by colour |
| E7 | Print is cancelled | The session is kept, and the copy-by-hand view shows the return block |

## To fill in at Gate 2

- The exact step list of each leg, with the screen ids from ticket 06's table as built.
- Which sheet sections each leg selects, and whether the card guide and an action record are visited.
- The PDF artifact file names.
- Whether this ticket also records the assembled experience review of the phase 3 screens against `DESIGN.md`.
