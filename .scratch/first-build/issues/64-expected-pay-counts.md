# 64: Expected pay counts in the day figures

**What to build:** A known expected pay is added to the day figures from the day it can be used, so a day the pay brings back to $0 or above shows that positive figure and not a negative one. Every figure that counts pay says so on screen and on paper, says what the end of the plan reads without it, and says where a person whose pay did not come removes it or changes its day. The usable total (money on hand now) stays money received. Pay with an unknown amount or day, pay by check, pay card, another way or a way not known, and a direct deposit with no counted bank account are listed, not counted, and the screen says why. Dana and Renee do not change.

**Status:** done

**Phase:** 3

**Verify:** 2

**Blocked by:** none

**Decision references:** The owner's words of 2026-12-07: "if the day has a green circle because it balances the budget and brings the money above 0 it should not reflect a negative number, and pay expected is counted, our users can come back and continue or make adjustments if they have to in case the income never came." Shown the design page the same day, the owner chose **treatment C** (a green bar under each day that counts the pay), **only cash pay and direct deposit into a counted bank account count**, and **a pay marked Confirmed: No or I don't know still counts, with its answer shown**. The owner's decision is the word to change the rules file. This replaces the 2026-12-04 row of `CONTEXT.md` ("Expected income is never counted in a figure ... Counting income in figures is an owner question for Gate 3"), `.agents/rules/product-invariants.md` rule 2 for day figures only, and ticket 43 Q7. The design page is `.scratch/first-build/team/prototypes/2026-12-07/counted-pay/index.html` (git-ignored); the scratch diff against 4078642 is `prototype.diff` beside it and `figures.md` holds every day of every person.

## What the design found

Built in a scratch copy of 4078642; nothing in the repository changed. Figures were computed by the app's domain code and recomputed by a separate script from the inputs: nine runs agree on every day. The 138 oracle tests (forecast-fixtures, how-long H1/H2, calendar-days CD1/CD4/CD8, payment-methods P1 to P6) pass unedited.

1. **One change in the ledger run makes every screen follow.** `ForecastInput` gets an optional `pay` list (key absent when none, so every fixture and spread keeps working). `stepLedgers` adds each payment to the combined money, and to the cash or bank ledger when that one is live, on its day, before that day's costs. `usableTotal` is computed before the loop, so it stays received money. Forecast, how-long, calendar days, the grid, the week sheet and Enter's live pieces need no other edit. `DayFlow` gains `credits`, because "available minus debits is the day's figure" stops being true on a pay day.
2. **A payment's day** is the later of its pay day and its usable day (as today), and a usable day past Day 180 now means it is not counted (it used to credit the earlier pay day).
3. **The green circle** is the first day of the final run of days at $0 or above, only when an earlier drawn day is negative; its figure is the day's own. `paidOf`, `whatIfSeries` and the what-if overlay are deleted. A pay and a cost on one day leave no short day and so no circle (BT4 pinned the opposite).
4. **The working rule was wrong in one place.** "Unknown method: not counted, and the screen says so as today" is false today: the circle counts every method except a direct deposit with no counted bank (BT15). The prototype kept that eligibility with combined-only credit; the owner chose the strict rule instead (decision 2), so a pay always lands in a pocket.
5. **Nothing reads `confirmed`** (the owner: unconfirmed pay counts and the panel shows its answer), and a pay dated on the count day counted on top of a typed balance that may hold it (decision 3).
6. **Honesty fixes made in the scratch copy after review:** the Pay I expect line says why a pay is not counted (unknown amount, no counted bank, no day, before the day counted); a headline note says the figures count the pay and what the end reads without it; cover sentences carry "if the pay I expect comes"; the green circle's words carry the same "if"; the paper Gap row no longer reads $0 beside a short day; Wren's Show me for Pay expected has one target again.
7. **Update from today cannot edit pay.** The person who recounts needs no edit for a pay already past (it drops by itself); a pay still ahead is removed in Enter.

## Strings

Treatment C (the owner's choice: a green bar and the words With pay). `${...}` is filled by the code. Every string passes the banned-phrase and promise-word tests (B03, B10); none says safe, covered or all-clear.

| Id | Where | Old text | New text |
|---|---|---|---|
| P1 | Ring key, cell name suffix, panel line (`backOnTrackWords`) | `Back on track if my income arrives` / `, back on track if my income arrives` / panel `If my income arrives:` + figure | `Back at $0 or above if the pay I expect comes` / `, back at $0 or above if the pay I expect comes` / `Back at $0 or above on this day if the pay I expect comes.` |
| P2 | Pay-day chip, wide / narrow / tiny | `Pay expected, not counted` / `Pay, not counted` / `Pay` | counted pay: `Pay, counted` / `Counted` / `Pay`; not counted pay is unchanged |
| P3 | Key entries | `Pay expected, not counted` | `Pay expected, counted` (new, shown when a counted pay day is drawn); `Pay expected, not counted` stays for pay left out; `Green bar: figure counts the expected pay` (new) |
| P4 | Later day under its figure (wide cells only) | none | `With pay` |
| P5 | Cell accessible name | `, pay expected, not counted` | counted: `, pay expected, counted +$150` on the pay day; later days `, counts expected pay`; several incomes: `, pay expected from N incomes, counted` / `not counted` / `K counted` |
| P6 | Under the calendar | `Expected pay is not in any figure on this page.` (day panel and money screen) | `The green bar under a day means its figure counts the expected pay ($150 on Thu Dec 10), from Thu Dec 10.` then PAY_DID_NOT_COME (P7); several pays: `the N expected payments` |
| P7 | Where to correct (`PAY_DID_NOT_COME`) | none | `If it does not come, choose Change my money and costs, then under Pay I expect choose Remove expected pay or change its day.` |
| P8 | Not-counted sentence (`payNotCountedNote`), only when a pay is left out | none | `Pay I expect is listed and not counted when its amount or day is not known, when it is paid by check, pay card, another way or a way I do not know, when it is paid by direct deposit with no bank account counted, or when it can be used only after the 180 days counted.` |
| P9 | Day panel money rows | Money available, Debits, Money leftover | Money available, `Pay counted +$150` (green), Debits, Money leftover; green bar on Money leftover on counting days |
| P10 | Day panel note | none | pay day: `Counting the expected pay ($150 on Thu Dec 10).`; later: `Counting ..., from Thu Dec 10.`; each followed by P7 |
| P11 | Day panel pay block tag | `Pay expected, not counted.` | `Pay expected, counted.` (not counted pay keeps its tag and `This pay is not in any figure.`) |
| P12 | Pay I expect block, one line per income (money screen) | none | `In the figures: counted from the day it can be used` / `In the figures: counted from the day it is paid` (counted pay with no known day it can be used) / `In the figures: not counted, the amount is not known` / `... no bank account is counted` / `... the day it can be used is not known` / `... it is before the day I counted` / `... it is paid by check, pay card or another way` / `... how it will be paid is not known` / `... it can be used only after the 180 days counted` (dated the count day reads `... it is on the day I counted`) |
| P13 | Money screen section heading and sentence | `Expected pay, not counted` / `Expected pay is not in any figure on this page.` | `Expected pay` / `Pay I expect counts from the day I can use it when its amount and day are known and it is paid in cash, or by direct deposit into a bank account I count. Other pay is listed and not counted.` |
| P14 | Headline note (new, under the lead) | none | `These figures count the pay I expect, from Thu Dec 10. Without that pay, Day 14, Mon Dec 14 reads -$62 short.` |
| P15 | Lead with no short day and counted pay in the plan | `No short day in this plan for the costs listed.` | `No short day in this plan for the costs listed, if the pay I expect comes.` |
| P16 | How long it lasts | `Covers your listed costs for N days.` / `... through the 180 days counted.` | add `, if the pay I expect comes` before the full stop when counted pay is before the last covered day, or when the 180-day line rests on counted pay |
| P17 | Month summary (a month shown as a summary) | none | `+$X` credit row; `Pay expected, counted: Fri Jan 1, ...` and `Pay expected, not counted: ...` (`laterPaysLine`) |
| P18 | `howLongCounting` (about page, money screen, week sheet) | `Pay I expect is not counted.` | `Pay I expect counts from the day I can use it when its amount and day are known and it is paid in cash, or by direct deposit into a bank account I count. Other pay is listed and not counted.` |
| P19 | Enter, Pay I expect | `Expected pay is written down and not counted. The plan uses only money I have received.` | `Pay I expect counts from the day I can use it, when its amount and day are known and it is paid in cash, or by direct deposit into a bank account I count. The money I have now counts only what I have received.` |
| P20 | Continue, line 8 intro | `Line 8 is expected pay. It is written down and not counted. The plan uses only money I have received.` | `Line 8 is expected pay. It counts from the day I can use it, when its amount and day are known and it is paid in cash, or by direct deposit into a bank account I count. The money I have now counts only what I have received.` |
| P21 | Update from today, pay step and recorded line | `... Expected pay is not counted until it is in a balance I type here.` / `Expected pay, not counted: ${words}` | step ends `A pay from before the day I count again is not added again. If a pay did not come, choose Change my costs, then under Pay I expect choose Remove expected pay or change its day.` / `Expected pay: ${words}` |
| P22 | Guided income line (G30) and key words (G40, G41) | `Expected income is not counted in any figure. If a day runs short, the calendar can mark the day your income would cover it.` | `Expected income counts in the figures from the day I can use it, when its amount and day are known and it is paid in cash, or by direct deposit into a bank account I count. If a day runs short, the calendar can mark the day it brings the money back to $0 or above.` (G41's `If my income arrives: $X` line is removed) |
| P23 | Alma's note | `Fictional example. The made-up job pay is only expected, so no figure counts it. The green circle marks the day the money would be back on track if it arrives. Real pay can come late or be a different amount.` | `Fictional example. The made-up job pay is expected, and the figures from its day count it. The green circle marks the day it brings the money back to $0 or above. Real pay can come late, or be a different amount, or not come.` |
| P24 | Wendell's note | `... pay by direct deposit is expected, not counted. ...` | `... The made-up pay by direct deposit is expected, and the figures from each pay day count it, because the checking account is counted. ...` |
| P25 | Week sheet, Assets row | `Expected pay, not counted` | counted pay: `Expected pay, in the day figures only`; not counted pay unchanged |
| P26 | Week sheet, pay-day tag | `Pay expected, not counted` | counted: `Pay expected, counted`; later days `Counts pay` |
| P27 | Week sheet, sentence under the calendar | none | `Under a day, "Counts pay" means that day's figure includes the expected pay ($150 on Thu Dec 10), from Thu Dec 10.` then P7 |
| P28 | Week sheet, Gap row when a short day was made up by counted pay | `Gap through Day 14, Mon Dec 14: $0` beside a short day | `Short at the end of Day 14, Mon Dec 14: No. The money is $0 or above, with the pay I expect counted`, and a new row `Short days before then: Mon Dec 7 to Wed Dec 9` |
| P29 | Wren W16 chip answer | `No. Pay you expect is written down and is not counted. The plan uses only money you have received.` | `Yes, when it can be counted. Pay you expect counts in the day figures from the day you can use it.` / `It counts when its amount and day are known and it is paid in cash, or by direct deposit into a bank account you count. Other pay is listed and not counted.` / `The money you have now counts only what you have received.` |
| P30 | Wren W28 | `The page counts the days your money covers the costs you listed, then names the first short day.` | `The page counts the days your money covers the costs you listed, with any pay you expect that it counts, then names the first short day.` |
| P31 | Wren W32 | `Pay expected marks a day when pay you listed is due. It is written down and is not counted in any figure.` | `Pay expected marks a day when pay you listed can be used. When it is counted, the figures from that day include it.` / `When its amount or day is not known, or it is not paid in cash or by direct deposit into a counted bank account, it is listed and not counted.` |
| P32 | Wren W33 | chip `What is Back on track?`; `Back on track if my income arrives is a what-if beside the figures. ...` / `That pay is not counted in any figure.`; names `Back on track` | chip `What is the green circle?`; `The green circle marks the first day the money is back at zero or above and stays there for the days drawn, with the expected pay counted.` / `If the pay does not come, the figures from that day are lower.`; callout `The green circle is marked like this.`; names `Back at $0 or above`; keyword `green circle` added |

Left unchanged on purpose: Wren W25 and W29 and the blank sheet's `Count only money already received. Expected pay, pending aid and a check that cannot be used yet are not counted.` (all about the typed balance and the usable total, which stay true); the application facts `Expected pay, not received` and `Money on hand, not income`; the food help hint (it reads income by itself for the CalFresh limit).

## Decisions

1. **Counted pay is part of `ForecastInput`** as an optional `pay` list of `{on, cents, pocket}`; `countedPayments(incomes, dayOne, bankCounted)` in `income.ts` builds it for both the forecast and the calendar's pay marks. The comments in `types.ts` (ForecastInput, IncomeExpectation), `income.ts`, `calendar-days.ts` and `money-picture.ts` that say income reaches no figure are rewritten.
2. **Eligibility** (the owner, 2026-12-07): a known amount, a known day, and a route into a pocket: cash into cash, direct deposit into a counted bank account. Check, pay card, other and unknown are listed, not counted, and say why (P8, P12). The prototype's combined-only credit is not built. `confirmed` is not read for eligibility: a pay marked No or I don't know counts, and the day panel shows `Confirmed: No` or `Confirmed: I don't know` as it does now. A pay that is not counted gets no circle; the what-if circle is gone.
3. **Pay on the count day** (the coordinator's call on the owner's standing word): counted only strictly after the count day, since the typed balance is the truth for that day (`pay.on > asOf` in `stepLedgers`). Update from today says so (P21). The prototype counts on the day.
4. **Treatment C** (the owner, 2026-12-07). The switch `pay-treatment.ts`, the A and B branches, and `countedPayWords` are scaffolding in the prototype and are not built.
5. **Wendell** (the coordinator's call, so he still shows the circle he was made for): his first deposit moves to Thu Dec 11, weekly after that, so he keeps a short day (Dec 10) and a circle on Dec 11. Worked by hand, not run: Dec 10 -$10, Dec 11 $98, then $86, $74, $62. The builder derives his whole table with the code and with a separate script that does not import the forecast; if the two disagree, stop and report. His Examples line X3 does not name a day and does not change; his `figures.md` table in the team folder is re-pinned by the test, not edited by hand.
6. **Docs updated with the owner's words** (the owner's decision of 2026-12-07 is the word for the rules-file change): `.agents/rules/product-invariants.md` rule 2 (add that expected pay enters day figures from its day when counted, never the usable total, and every figure that counts it says so and where to remove it), `CONTEXT.md` (the 2026-12-04 row is replaced; the 2026-12-05 row's "earn the ring" wording), `DESIGN.md` line 81, `.scratch/first-build/spec.md` lines 501 and 515. The PRD is not edited; FR03 is noted as superseded for day figures in `CONTEXT.md`.
7. **Ticket 58's table** already carries rows W16, W28, W32 and W33 as P29 to P32 (the coordinator edited it before the build; W16's last sentence is a second line, and W33 keeps its old keywords and gains `green circle`, `circle`, `back at zero`). `scripts/wren-words-pin.test.ts` reads it as the oracle, so the code matches the table, not the other way round.
8. **Old paper:** a sheet printed before this ships, for someone with counted pay, will not match the site's Check line. Nothing has been deployed since the resume code changed, so no change. Words: "counted" stays for pay (the owner's own word); the headline note P14 stays.
9. **The no-person run (NP1 and the video's scene 3)** chooses `How it will be paid: Cash` in the guided start's income step. Left at I don't know, the pay is listed and not counted (CP3b).

## I/O and rows

| Row | Input | Expected |
|---|---|---|
| CP1 | Alma | Dec 7 to 9 -$6, -$14, -$22 short (red); Dec 10 to 14 $120, $112, $104, $96, $88; end $88; first short Day 7 -$6; cash runs short first Day 7; usable $80; ring Dec 10 with $120; headline note P14 reads `... Without that pay, Day 14, Mon Dec 14 reads -$62 short.`; bar under Dec 11 to 14 and `With pay` on wide cells |
| CP2 | Wendell, first deposit Thu Dec 11 (decision 5) | short Dec 10 (-$10 by hand); ring Dec 11 ($98 by hand); every day equal in the code and the separate script; savings never counted; usable $200 |
| CP3 | No-person run NP1 with `How it will be paid: Cash` | Day 11 -$8 first short, Day 12 -$16, Day 13 $76 with the circle and the bar, Day 14 $68; end $68; usable $80 |
| CP3b | The same run left at `I don't know` | Day 11 -$8, -$16, -$24, -$32; no circle; Day 13 reads `Pay expected, not counted`; the Pay I expect line reads `In the figures: not counted, how it will be paid is not known` |
| CP22 | A pay marked Confirmed: No | counted; the day panel shows `Confirmed: No` |
| CP23 | Pay by check, pay card or another way | listed, not counted, with its own reason in P12; no circle from it |
| CP4 | Dana, Renee, Tomas, Noor, Lena, Gus | every figure identical; Gus's Dec 13 reads `Pay expected, not counted` with `In the figures: not counted, the amount is not known` |
| CP5 | Pay with unknown amount, direct deposit with no counted bank, no known day, usable day past Day 180, dated before the count day | not counted, never as zero; each says its own reason in P12; no figure moves |
| CP6 | Pay usable later than its pay day | credited on the usable day; the ring and the bar start there |
| CP7 | Weekly pay | each payment counts once; cover sentences carry P16 |
| CP8 | Pay and a cost on one day | no short day, no ring |
| CP9 | Pay too small to reach $0 | figures lower, still short, no ring, bar and P6 still show |
| CP10 | Money short again after the pay | short again and red; no second mark; no ring if it never recovers |
| CP11 | Two incomes on one day, one counted | credits summed; cell name `K counted`; the not-counted sentence P8 shows |
| CP12 | Pay after the plan's last day | drawn figures unchanged; counted in how long it lasts; P12 says counted |
| CP13 | Pay dated the count day | per decision 3: not added; its line reads `... it is on the day I counted`; the Update step says so |
| CP14 | Usable total in every case above | received money only; never holds pay |
| CP15 | Day panel arithmetic | available + credits - debits = leftover on every day; the month summary the same |
| CP16 | Week sheet, Alma | tag P26 on Dec 10, `Counts pay` on Dec 11 to 14, sentence P27, Assets row P25, Gap rows P28; Check line equals the site's |
| CP17 | Phone width 320 and 390 | the chip fits its cell, the bar shows, `With pay` is hidden, no figure is covered, last plan day shows the bar and the Plan ends band without overlap at 1280 |
| CP18 | Wren Show me for `What does Pay expected mean?` and `What is the green circle?` | one target each on a picture with counted pay; labels equal the key text |
| CP19 | Correcting | Remove expected pay in Enter returns every figure to today's; Continue my work rebuilds the same pay from a code |
| CP20 | Privacy | nothing typed reaches a URL, storage or a log; counted pay is in memory only; no AI; no eligibility line added |
| CP21 | Dana and Renee oracle tables | every existing oracle row passes unedited |

## Target files

Domain: `types.ts` (CountedPay, ForecastInput.pay, DayFlow.credits), `income.ts` (`countsInFigures`, `countedPayments`, `payMarks` with amounts, `dayOfPayment` for a usable day past Day 180), `to-forecast-input.ts`, `forecast.ts` (`stepLedgers` credit loop), `calendar-days.ts` (`credits` on CalendarDay and MonthTotals), `back-on-track.ts` (new circle rule; `BackOnTrack` is `{day, date, figure}`), `calendar-grid.ts` (payCounted, payText, includesPay, payNote, payNotePaper, payWhat, laterPaysCounted; names P5), `words.ts` (P1, P6 to P8, P17, P18, `describeHowLong` pay argument, P16), `fixtures.ts` (Wendell's first deposit, decision 5). UI: `money-picture.ts` (P9 to P15, P23, P24, `headlinePayNote`, the Pay I expect lines), `money.tsx`, `calendar.tsx` and `calendar.module.css` (bar, With pay, chip, Plan ends order), `calendar-key.ts`, `cell-height.ts`, `day-panel.tsx` and css, `src/ui/screens/enter/enter.tsx` (P19), `continue-words.ts` (P20), `update-words.ts` and `update.tsx` (P21), `guided-words.ts` (P22), `src/ui/wren/answers/money.ts` and `targets.ts` (P29 to P32; the counted key entry carries `picture-key-pay`). Sheets: `week-sheet.ts` (P25 to P28, `describeHowLong` pay argument). Docs: as decision 6. Ticket 58's table.

Unit tests that change, and why (the pay is now in the figures, not beside them):

- `back-on-track.test.ts` BT1 to BT4, BT8, BT11, BT13, BT15 (the method matrix; now only cash and direct deposit into a counted bank count), BT16, BT17 call the overlay with a no-pay series, and BT14 and IR9 assert "income is in no figure". Rewrite on the counted series and the new rule; BT4's expected value flips (no circle).
- `back-on-track-calendar.test.ts` CK1, CK2, CK4, CK4c, CK4e, CK4f and "Renee not sure"; `pay-day-calendar.test.ts` PD2, PD13, IR2 to IR8, IR10 to IR13, IC1, IC4, IU3 (and the "figures are the same with and without the income" test, rename); `pay-day-picture.test.ts` PD9; `back-on-track-picture.test.ts` CK4, CK5, CK5b, CK8, CK10; `money-picture.test.ts` IM6, IM8; `example-people.test.ts` EX2 to EX4 for Alma and Wendell and the CAST table; `card-access.test.ts` C2, `return-update.test.ts` N1, `guided-form.test.ts` IG9 (the input shape now carries `pay`); `continue-form-incomes.test.ts` and `code-form.test.ts` RN9 ("six expected incomes change no figure" and "the Check line holds no income" become false).
- Wording pins: `words.test.ts` IW4, IW5, `how-long-monthly.test.ts` MH1 and MH4, `week-sheet.test.ts` S12, S13, IP8, IP9, `update-form.test.ts`, `entry-form.test.ts`, `answers.test.ts`, `calendar-key-monthly.test.ts`, `back-on-track-picture.test.ts` CK7, `scripts/wren-words-pin.test.ts` (with ticket 58's table).
- New: a payment's day (usable later, usable past Day 180, before the count day, on it), weekly pay, unknown amount changes nothing, direct deposit with and without a counted bank, same-day pay and cost, pay too small, short again, two incomes one day, usable total ignores pay, panel and month arithmetic, `countedPayments` against Dana (empty) and Renee (empty), no pay in a typed-session leak.

End-to-end rows that change: `example-people.spec.ts` EX3, EX4, NP1; `guided-start.spec.ts` GB16, GB17, GB18, PD1, PD8, PD9; `incomes.spec.ts` IB1, IB2, IB4, IB5, IB11; `money-calendar.spec.ts` CB29, CB47, CB48; `money-fit.spec.ts` FIT1; `money-layout.spec.ts` PL3d; `update-from-today.spec.ts` V15; `fictional-example.spec.ts` F4; `wren.spec.ts` ST3, W33 label rows and TG2 to TG4; `enter-mockup.spec.ts` EM6 hint text; `how-long.spec.ts` and `start.spec.ts` (the counting sentence). Add one row for the Wren Show me targets (CP18) and rows CP1 to CP21 that are not already covered. Test the security policy only against the built `out/` folder.

## Not in this ticket

Counting income in the CalFresh food help comparison (it stays its own reading). A way to edit pay inside Update from today. Any eligibility claim. A change to how Dana's PRD tables read. The "in the figures" rename of "counted" for pay. Crediting check, pay card or other pay to the combined money. A what-if circle for pay that is not counted.

## Owner answers (2026-12-07)

1. Treatment: C, the green bar.
2. Ways of being paid that count: cash into cash and direct deposit into a counted bank account only.
3. Unconfirmed pay: counts, and its answer shows.

Settled by the coordinator under the owner's standing word, open to the owner's change: pay on the count day is not added (decision 3); Wendell's first deposit moves to Dec 11 (decision 5); "counted" stays and the headline note stays (decision 8).

## Size and schedule

About 6 to 8 hours with review: the domain change is about 35 lines in four files plus the calendar mark and panel arithmetic; most of the time is rewriting about 46 unit tests, about 15 e2e rows, the Wren table and the docs. The feature freeze is the end of Wed Dec 9.

## Comments

**2026-12-07, built (on 4078642).** All rows pass: CP1 to CP23 (with CP3b and the review rows CP24 and CP24b) in `src/packages/domain/expected-pay-counts.test.ts`, `src/ui/screens/money/expected-pay-picture.test.ts`, `back-on-track*.test.ts`, `pay-day-calendar.test.ts`, `example-people.test.ts`, `week-sheet.test.ts` and `tokens.test.ts`, and in e2e NP1, CP3b, CP17, CP18, CP19, EX2 to EX4 and EX9. The Dana and Renee oracles and the PRD oracle tests pass unedited, and Tomas, Noor, Lena and Gus do not change.

- **Figures.** Alma: Dec 7 to 9 −$6, −$14, −$22; Dec 10 to 14 $120, $112, $104, $96, $88; circle Dec 10; end $88. Wendell (first deposit Fri Dec 11, decision 5; the ticket's "Thu" was a slip): Dec 10 −$10, Dec 11 $98 with the circle, then $86, $74, $62. Wendell's and Alma's tables were derived by the code and by a separate script that imports nothing from the forecast, and they agree on every day. NP1 with Cash: Day 11 −$8, Day 13 $76 with the circle and the bar, Day 14 $68; left at I don't know, no circle.
- **Strings.** P1 to P32 as the table says, with three lines the coordinator added after review: `In the figures: counted from the day it is paid` (counted pay with no known day it can be used, which counts from its pay day), `... it can be used only after the 180 days counted` (P12), and P8's closing clause for that case. W16 and W32 are split into shorter lines so every Wren line keeps ticket 58's 200-character limit; W33's list keeps `Back at $0 or above`, which ST2 keeps out of the answer text, and ticket 58's AN7 row records that one exception. The month view shows a `Pay counted` row (the P9 label) so its arithmetic adds up on screen.
- **Review.** Three lenses, one round; 16 findings, all fixed or settled above. Fixed: a counted line under a not-counted tag, a panel naming more payments than its figure held, a headline note about pay after the plan end, `With pay` contrast on a short day (now Ink), a mixed day's tags, the sheet's runs of short days, and the Assets row for pay dated on the count day or past Day 180.
- **Limits.** `ITEM_INCOME_LIMIT` in `e2e/guided-layout.spec.ts` went from 925 to 945 px for the longer P22 line. First load is about 283,200 bytes against 285,000, no raise. DESIGN.md line 43 was also rewritten for the circle and the bar, beside line 81 (decision 6).
- **Still open.** On a 320-wide phone the `Counted` chip shortens to `Pay`, because the word did not fit the cell.
- Done 2026-12-07: `vp run check` exit 0 on 0e12122 (554 files lint and types clean; 2855 unit tests; export checks; Chromium 1076 passed; WebKit 1060 passed; a11y coverage); matrix: CP1 to CP23 with CP3b, CP24 and CP24b tested; review: ticket-stage workflow, three lenses (behaviour, rules, look) on opus, one fix round; unverified: a real phone, a spoken screen-reader pass, and a pay usable past Day 180 in a browser row.
