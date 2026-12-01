# 21: Static assistance worksheet in the print layout

**What to build:** The blank assistance worksheet. A person opens it from any of the three places, Somewhere else included, before any field and with nothing typed, then prints it or copies it by hand and keeps working on paper. It is authored content in ticket 09's print layout. It adds no screen of fields, no proof form and no tracker. This ticket also adds the worksheet offer to the screens that tickets 07 and 08 built, which ship without it in phase 1.

**Blocked by:** 08, 09

**Status:** needs-info

**Phase:** 3

**Verify:** 2

**Decision references:** spec Content register, Sheets and print, Module layout (`content` exports the assistance worksheet); `DESIGN.md` Screens (Start food assistance), Print; PRD "Start the official food assistance route", FR01, FR05, AC12; authored-content rules 1, 2, 6 and 7; review finding F112.

- [ ] The worksheet is one record in the register with id, version, owner, primary source, checked date, review status, applicability and tier.
- [ ] Each of the three places offers the worksheet before any field. It opens with no amount, date, account or typing.
- [ ] It has handwriting space for the reported filing date, the notice date and the proof due date copied from the notice.
- [ ] It has rows for requested items, each with have, handed in and help needed, and space for unknown dates and missing receipts.
- [ ] It has space for the help request, the interview arrangement as not arranged, requested or scheduled, the answer, and the chosen next check date. The notice's proof due date and the chosen check date are separate and labelled as different things.
- [ ] It prints the ready-made questions the PRD lists: what alternative proof the agency accepts, how to get help obtaining it, whether expedited screening occurred, and how to arrange an interview and receive notices without a personal phone.
- [ ] It prints the trip checks and each follow-up channel's prerequisites as the PRD lists them, and a place to mark access unresolved when none is usable.
- [ ] It says it is optional and is not an official form, substitute proof, an eligibility decision or a confirmed appointment. Submitted is not written as accepted.
- [ ] It carries no San Mateo or California instruction and no Indiana proof-return detail.
- [ ] Write-in lines are at least 8mm apart, rows do not split across pages, and the footer carries the site address, the sheet date, the content version and "Self-prepared and user-reported".
- [ ] A stale worksheet keeps its text and adds the warning.
- [ ] Named check: e2e `assistance-worksheet` passes in `pnpm check`, from Start to the worksheet with zero typing, from the entry-only route as well, with the sheet test under print media and a PDF artifact.

## I/O and edge cases

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | Start, a place, then the worksheet, nothing typed | The preview opens and prints |
| E2 | The same from Somewhere else | The same worksheet, with no local instruction |
| E3 | A missing-proof, no-phone case filled by hand | Have, handed in, help needed, receipt held, interview state and agency acceptance are separate marks |
| E4 | Unknown dates, a missing receipt or no paystub | Nothing blocks a report, and a help request is not shown as proof |
| E5 | No follow-up channel is usable | Access is marked unresolved, with no promise of a response |
| E6 | The Indiana route | No proof-return detail appears |
| E7 | Print is cancelled | The preview stays on screen to copy by hand |

## To fill in at Gate 2

- The fixed strings: every row, label and question on the worksheet, drafted from the PRD's text only.
- The record id and the worksheet's primary source.
- The exact place of the offer on the route chooser and on each Start food assistance screen.
- The script for the paper walkthrough that AC12 asks the owner to do.
