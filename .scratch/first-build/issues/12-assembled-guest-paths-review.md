# 12: Assembled guest paths review

**What to build:** A review of the guest paths as one assembled experience: Start to food help, a loaded fictional example with its money picture, and the blank week sheet. The person types nothing on these paths. The `guest-paths` browser suite is built in ticket 13, so this ticket is the experience review against `DESIGN.md` and the performance lab run. It changes code only to fix a defect the review finds.

**Blocked by:** 13

**Status:** needs-info

**Phase:** 3

**Verify:** 2

**Decision references:** spec Experience Acceptance; spec Open Points (the lab run row); spec Planned tickets; spec Shared parts and accessibility; `DESIGN.md` Screens, States, Performance and Acceptance; PRD FR01, FR09, AC2; review findings F85, F114, F117.

- [ ] Named check: e2e `guest-paths` passes in `pnpm check` on the commit under review, under the privacy guard and the shared accessibility fixture.
- [ ] Named check: an experience review against `DESIGN.md` is recorded in this ticket, one line per screen and state on the guest paths, each marked pass, defect or unverified. Missing browser evidence is never recorded as a pass.
- [ ] The screens reviewed are Start, Choose my assistance route, Start food assistance for each of the three places, Will my money last? as a loaded example, My week sheet as the blank sheet, Clear my work, and About and limits.
- [ ] The states reviewed are empty, fictional, after print and outside link. Stale content and withdrawn route are recorded as not yet built until ticket 29.
- [ ] The lab run measures the timing budgets in `DESIGN.md` Performance. `pnpm check` asserts only the size.
- [ ] The lab run procedure is: build the export, serve it with `serve-out`, open Start in Chromium through the installed browser tooling, with the processor slowed four times and the network held to 1.6 Mbps down, 750 Kbps up and 150 ms of delay. No new dependency is added without the owner's word.
- [ ] The device profile, the network profile and each result are recorded beside the budgets, and the report is saved under `artifacts/`.
- [ ] A budget overrun stops the ticket, which asks the owner what is cut.

## I/O and edge cases

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | Start, then food help, with no money entered | The official route is reached in two actions |
| E2 | An outside link opened from a loaded example | The session is intact in the original tab, no action record exists, and the handoff has no Referer |
| E3 | First load of the export | No larger than 200 KB compressed, counted as 200,000 bytes, with no font or image request |
| E4 | Lab run, largest contentful paint | Under 2.5 seconds |
| E5 | Lab run, interaction to next paint | Under 200 milliseconds |
| E6 | Lab run, cumulative layout shift | Under 0.1 |
| E7 | Any guest screen at 320px wide and at 200 percent text size | No sideways scroll, every control at least 44 by 44 CSS pixels |
| E8 | A loaded example, on screen and on every printed page | The strip reads FICTIONAL |

## To fill in at Gate 2

- The spec and `DESIGN.md` record the budgets at Gate 1, but this ticket is now phase 3. The owner says whether the Gate 1 lab run was done in ticket 13, and whether this run repeats it.
- The exact tooling command for the throttled run, and how interaction to next paint is driven.
- The review record's file name under `artifacts/` and its column layout.
- Whether the review also covers the phase 2 screens that exist by then.
