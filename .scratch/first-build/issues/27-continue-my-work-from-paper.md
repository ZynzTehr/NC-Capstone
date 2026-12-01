# 27: Continue my work from paper

**What to build:** A person opens Continue my work from Start in a fresh browser, types the numbered values from the return block of their week sheet, and sees the same remaining forecast the sheet printed. They may type today's balances and today's day from the sheet's new-values column instead. Nothing is stored or loaded from a file. After re-entry the site shows the rebuilt end figure and first short day beside a prompt to compare them with the sheet's check line.

**Blocked by:** 23, 26

**Status:** needs-info

**Phase:** 3

**Verify:** 2

**Decision references:** spec Session and updates, Sheets and print (the return block table and the ceiling), One static document, Shared parts and accessibility, Privacy by construction, and the Open Points rows on the Day 1 lock and the ceiling. `DESIGN.md` Screens (Continue my work, sketch w1), States, Words. PRD FR06, FR07, AC8, AC11 and both fixtures. Product invariants 4, 5 and 9.

- [ ] The browser suite `paper-return` under `e2e/` passes inside `pnpm check`. It types each return state, Dana's Day 7 first, through Continue my work from the fixture's literal values, prints the sheet, and re-enters the printed block in a new browser context. It does not use Update from today.
- [ ] The screen lives in `src/ui/screens/<id>/`, with the id that ticket 06's screen table gives Continue my work. Start shows its entry from this ticket on.
- [ ] The form is the entry form of tickets 14 and 15, built from the same shared parts. Its fields follow the return block line by line, in the order of the spec's return block table.
- [ ] The day the balances were counted is its own field. The time is not typed. Source versions and the check line are not typed. A note is never re-entered.
- [ ] After the lines first entry has, short sections take each request's status and terms with their paid marks, and any action summary the person chooses to copy.
- [ ] A one-time cost dated before the counted-on day is asked about as at an update, under ticket 26's rules.
- [ ] The session is rebuilt only through `fromReturnValues`, and it starts with Day 1 locked.
- [ ] The rebuilt end figure and first short day are shown beside one fixed compare prompt. The prompt says both things: if the printed values were typed unchanged, a difference means a mistyped value, and if today's values were typed, the figures may differ.
- [ ] `paper-return` counts field entries, meaning every value typed or chosen, on Dana's agreed $37 sheet and fails above 40.
- [ ] Card access typed on re-entry is kept as typed. `paper-return` asserts the access flag for AC11.
- [ ] The suite runs under the privacy guard and the shared accessibility fixture. This ticket adds a seed to the seeded journey for each field it adds.

## I/O and edge cases

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | Dana, agreed $37 sheet. Typed in a new context: plan start 2026-12-01, 14 days, counted on Day 7, $70 in total, costs for Days 8 to 14, $37 due Day 15 | Day 14 end is $0. The plan end stays Day 14, Mon Dec 14. $37 is owed later on Day 15 |
| E2 | Dana, agreed $37, mid-day Day 7: $74 in total, food paid, bus unpaid | Only the $4 bus is subtracted on Day 7. Day 14 end is $0 |
| E3 | Renee, confirmed $15 payment. Typed: counted on Day 9, $45 cash, "No card", the confirmed occurrence marked paid | $50 is subtracted for Days 10 to 14. Day 14 end is −$5. Neither Day 9 minimum is charged again |
| E4 | Renee's pending sheet typed unchanged from Day 1 | Day 9 end $20, Day 13 end −$20, Day 14 end −$30. First unmet need Day 12 at −$10. The status reads `[PENDING]` |
| E5 | Renee's confirmed sheet typed unchanged from Day 1 | Day 9 end $45, Day 13 end $5, Day 14 end −$5. First unmet need Day 14 at −$5. The status reads `[CONFIRMED]` |
| E6 | A sheet whose card access line reads unknown | The rebuilt result is partial and names card money as not included |
| E7 | The new browser context before typing | Storage is empty, no file is asked for, and the forecast is rebuilt from typed values alone |

## To fill in at Gate 2

- The fixed wording of the compare prompt and of each field label, read by the owner.
- The real field-entry count on Dana's agreed $37 sheet. If it is above 40 the cuts come in this order: expected pay, action summaries, then kind and issuer.
- The error rows: a required line left blank, a counted-on day outside the plan, a request block that names a missing cost line.
- Whether the Dec 7 shrink applies, merging this screen with ticket 28's as sketch w3 shows.
