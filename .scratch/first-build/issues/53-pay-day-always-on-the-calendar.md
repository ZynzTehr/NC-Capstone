# 53: The pay day always shows on the calendar, and the mockup's money picture catches up

**What to build:** When a person has entered an expected income with a known day, the calendar always shows that day's "Pay expected" mark. Three gaps in the built app hide it or its green ring today, and the mockup's money picture differs from the app in four ways that made the owner's own test read wrongly.

**Blocked by:** 46, 49, 52

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-05

**Baseline:** 7580261

**Phase:** 3

**Verify:** 2

**Decision references:** the owner's words of 2026-12-05, after a test in the mockup with screenshots: "i put that i was gonna get paid 600 … with other expenses and stuff. and it only showed me being short on the 25th of january, no expexted pay on the 26th or green by the 27th". The entries: "I'm not sure"; release card $200, not available; cash $4,000; checking $1,000 and savings $300, both counted; Food $40 and Bus or transport $20 every day; Rent or housing $600 and Phone $50 every month from Jan 2, 2027, "Needs a bank or another way"; pay from a job $600, expected Jan 26, usable Jan 27, direct deposit. The coordinator's decisions below are by recommendation, under the owner's standing instruction of 2026-12-04, for the owner's read at Gate 3.

## What the coordinator found

- The mockup left the counted bank money out (usable $4,000, short Jan 25) and wrote "access not confirmed" for a card marked not available. The built app counts it (usable $5,300, short Fri Feb 5) and writes "Card access: Not available".
- The mockup draws an "I'm not sure" calendar to the first short day and no further, so a pay day after it never shows, and it ignores "Day I can use it".
- In the built app, with the owner's entries: the pay day (Jan 26) comes before the first short day (Feb 5), so there is nothing to ring; that is right. But January is drawn as a month summary, so the "Pay expected" mark on the 26th is hidden behind "More info".
- In the built app, when the pay day comes after the first short day under "I'm not sure", the calendar reaches the pay day only when a back-on-track ring results (`calendarDays` with a marked date). With no ring, the calendar stops at the first short day and the pay mark does not show.
- In the built app, income paid by direct deposit never rings (`back-on-track.ts`: "bank money is in no cash or card figure"). Since ticket 46 a counted bank account is in the combined figure, so that reason no longer holds for a person who counts a bank account.

## Coordinator's decisions

1. **Reach of the calendar under "I'm not sure".** The days drawn run through the later of: the first short day (as today), and, when the kept income has a known day inside the 180 days counted, seven days after its pay day. The pay day is the later of its known "expected" and "usable" days. This holds whether or not a ring results, so the "Pay expected" mark always shows. With no short day at all the calendar already draws 180 days. A plan end the person chose is unchanged: its own days and no more.
2. **A month that holds the pay-expected day or the back-on-track day is drawn as a grid**, not as a summary, as a month with a short day already is.
3. **Direct deposit** can ring when at least one bank account is counted toward the plan. With no counted bank account it gives no ring, as today.
4. **The ring's own rule does not change:** the first drawn day on or after the pay day whose what-if, and that of every later drawn day through seven days after the pay day, is zero or above, with the first short day on or before it. A cost that puts the money short again inside those seven days means no ring. Recorded for the owner: in the mockup's figures (short Jan 25, usable Jan 27, rent on Feb 2) this rule gives no ring on Jan 27, because the rent six days later goes short again.
5. **No wording changes** and no figure changes. Dana and Renee are untouched: if either's expected value changes, the builder stops and reports.
6. **The mockup** (`.scratch/first-build/team/mockups/2026-12-02-redesign/index.html`, git-ignored) catches up with the app:
   - counted checking and savings are in the usable total, listed under Assets as the app lists them ("Checking: $1,000, counted"), and an uncounted account is listed and in no figure;
   - a card marked "Not available" reads "Not available", "I don't know" reads "access not confirmed";
   - "Day I can use it" is kept and is the pay day when known;
   - the reach, month-grid, direct-deposit and ring rules above.

## I/O and edge cases

Day 1 is Tue Dec 1, 2026, and the plan is "I'm not sure" unless a row says otherwise.

| Row | Entered | Expected |
| --- | --- | --- |
| PD1 | Cash $550; Food $10 every day; income $600 in cash, expected Day 57 (Jan 26), usable Day 58 (Jan 27) | First short day Day 56 (Jan 25). Drawn through Day 65 (Feb 3). "Pay expected" on Jan 26. Ring on Jan 27 |
| PD2 | PD1 plus a one-time cost of $700 on Day 64 (Feb 2) | No ring. Still drawn through Day 65. "Pay expected" on Jan 26 |
| PD3 | PD1 with the income amount "I don't know" and no usable day | No ring. Drawn through Day 64 (Jan 26 plus seven). "Pay expected" on Jan 26 |
| PD4 | Cash $4,000; Food $10 every day; income $600 on Day 10 | Drawn as today (180 days, never short). "Pay expected" on Day 10 |
| PD5 | PD1 with the plan end chosen as Day 14 | Days 1 to 14 only, as today; no pay mark, no ring |
| PD6 | PD1 with the income's day "I don't know" | Drawn through Day 56 as today; no pay mark |
| PD7 | PD1 with the income by direct deposit, and checking $0 counted | Ring on Jan 27, as PD1 |
| PD8 | PD1 with the income by direct deposit and no bank account, and again with checking entered but not counted | No ring. Drawn through Day 65. "Pay expected" on Jan 26 |
| PD9 | The owner's entries (decision references) | Usable $5,300. First short day Fri Feb 5. January is a grid with "Pay expected" on Jan 26. No ring |
| PD10 | PD1 | January (the pay day and ring month) is a grid; February shows its days through Feb 3 |
| PD11 | Income expected Day 175, usable Day 178, first short day Day 56 | Drawn through Day 180 (never past the 180 counted) |

## Acceptance

- [ ] Rows PD1 to PD11 in unit tests of the domain (`calendar-days`, `back-on-track`, the month grid), and PD1, PD2, PD8 and PD9 in the browser.
- [ ] No existing expected figure changes; Dana and Renee oracles untouched; the printed sheet unchanged.
- [ ] The calendar's key, the day panel and the accessible names for the pay day and the ring are unchanged in wording.
- [ ] axe passes; the privacy guard is quiet.
- [ ] The mockup matches decision 6 and prints `oracle ok: true`; with the owner's entries it shows usable $5,300 and Fri Feb 5.
- [ ] `vp run check` exits 0, first load within 210,000 bytes.

## Comments

- Drafted 2026-12-05 by the coordinator from the owner's test and screenshots of the same day, and a run of the same entries in the built app at 7580261.
- 2026-12-05, after the first review round, three decisions by the coordinator:
  - Decision 7: the heading "Assets can cover {first month} → {last month}" must stay true now that the calendar can reach past the first short day. Its last month is the month of the first short day when there is one, as it was before this ticket, and the month of the last drawn day only when no day is short. The month bar still lists every drawn month. No wording changes.
  - Decision 8: the ring's pay day is the same day as the calendar's reach: the later of the known expected and usable days inside the 180 counted. For an income whose usable day is on or after its expected day, which is the ordinary case, nothing changes. For a usable day entered earlier than the expected day, the ring can no longer sit before the "Pay expected" mark.
  - Dana under "I'm not sure" (browser row CB22b) now draws 22 days, not 11, because her income is expected on Dec 15 and the calendar reaches seven days past it. No figure of hers changes and the PRD tables are untouched. Accepted as the consequence of decision 1, for the owner's read at Gate 3.
- 2026-12-05, after the second review round: the ring measured its pay day from the day the money was last counted, not from Day 1, so after a recount the ring and the reach could disagree and the ring was lost. `backOnTrack` now measures from Day 1 (row PD14). The Dana note above also covers the unit rows that follow from decision 1: CK4b and CK4e in `back-on-track-calendar.test.ts`, PL11 in `money-picture.test.ts` and the listed days in `back-on-track-picture.test.ts` (day counts, no money figure).
- Done 2026-12-05: `vp run check` exit 0 on the working tree over 7580261 (2125 unit tests in 111 files, 5 todo; export checks pass at 204,575 of 210,000 bytes; Chromium 677 passed, 2 skipped; WebKit 675 passed, 4 skipped; a11y coverage verified).
  - Rows: unit PD1 to PD14, BT16 and BT17, the heading rows of decision 7 and the month-grid rows; browser PD1, PD2, PD8 and PD9 (the owner's own entries: usable $5,300, "(Money runs short Fri Feb 5)", January a grid with the pay mark on Jan 26, no ring).
  - Review: two independent reviewers on the first build, a fix round, a recheck, then a verifier on decisions 7 and 8 (reviewer agents, Fable 5.2; builder Sonnet 5.5). Found and fixed: a usable day past Day 180 dropped the whole reach; with usable before expected the ring was judged on fewer days than were drawn; "Assets can cover" named months the money does not reach (decision 7); the ring could sit before the pay mark (decision 8); the recount case above. The new browser rows now check the key's pay entry and run axe on the month-as-grid state.
  - The mockup's money picture now counts bank money, writes the card's access as chosen, uses "Day I can use it", and follows the same reach, grid, direct-deposit and ring rules; with the owner's entries it shows usable $5,300 and Fri Feb 5.
  - For the owner at Gate 3: the ring still needs the what-if to stay at zero or above for seven days after the pay day (decision 4); when a ring pushed the days past the first short day's month, the heading now names the first short day's month, not the ring's.
  - Unverified: a real screen reader on the longer calendar.
