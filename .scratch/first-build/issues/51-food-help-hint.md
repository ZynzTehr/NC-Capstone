# 51: Food help you can ask for, on the money picture

**What to build:** The money picture gains one section, "Food help you can ask for". It compares the person's own entered numbers with the official CalFresh limits for one person, says that only the county decides, points to the in-app food help for applying, notes when help within 3 days may apply, and on a short day points to food banks. It never says that the person qualifies or does not qualify.

**Blocked by:** 46, 47, 49

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-05

**Baseline:** d03bc29

**Phase:** 3

**Verify:** 2

**Decision references:** the owner's words of 2026-12-05: "do we have the info on what it takes to be elegible? we can assume that a single person is using our app. and if think they can qualify just say hey based on the info you provided we think you might be elegible to apply for assistance, and since you're short on this date(if they are) here's a way you might be able to find food so save some money(food bank stuff)". The owner then chose "Hint, with a rule change" and approved the change to content rule 6 (commit d03bc29). The coordinator's decisions below are by recommendation, under the owner's standing instruction of 2026-12-04, for the owner's read at Gate 3.

## The official figures

- Source: California Department of Social Services, All County Information Notice I-40-26, Attachment I, "CalFresh program, October 1, 2026 – September 30, 2027". https://cdss.ca.gov/Portals/9/Additional-Resources/Letters-and-Notices/ACINs/2026/I-40_26.pdf
  - Gross monthly income, 200 percent of poverty (the limit most households are screened against), household of 1: **$2,660**.
- Expedited service (benefits by the third calendar day): household gross monthly income under **$150** and liquid resources of **$100 or less**; or gross monthly income plus liquid resources less than rent or mortgage plus utilities. Every application is screened for it. Sources: CDSS "CalFresh Eligibility: Basics" (https://cdss.ca.gov/Portals/9/CalFreshOutreach/CalFreshEligibilityBasics_InteractiveSlideDeck.pdf) and the county fact sheets that repeat it.
- Read by the coordinator on 2026-12-05 through a web search; the owner reads I-40-26 and the Basics deck on Dec 9 with the other sources (ticket 32). The state's own eligibility page, calfresh.dss.ca.gov/food/eligibility, still shows last year's $2,610; the site does not cite it.
- The figures are valid through **2027-09-30**. They live in one content record with that end date, and `check-content` fails after it.

## Coordinator's decisions

1. **Where.** One section on the money picture, after the calendar and its panel and before the actions that lead to printing. Heading level 2: "Food help you can ask for". Screen only; the printed sheet is unchanged.
2. **One person.** The figures are for a household of one, as the owner said. A muted line under the heading says so (S2).
3. **Income this month.** The kept expected income (the app keeps one) counts when its amount is known and its expected day falls from Day 1 through Day 30. Its amount is that month's income. When no expected income is entered, or its amount or day is unknown, the income is not known: it is never taken as zero (product invariant 1).
4. **The CalFresh part.**
   - Income known and under $2,660: S4, then S6 and the link S7.
   - Income not known: S5, then S6 and S7.
   - Income known and $2,660 or more: no CalFresh part at all. The site never says the person does not qualify.
5. **Help within 3 days.** Money on hand is cash plus the release card amount plus every bank account, counted toward the plan or not, because the agency counts all of it. It is known only when each of those that was entered is known; "No card" adds nothing; an unknown amount makes it not known.
   - Money on hand known and $100 or less, income known and under $150: S8a.
   - Money on hand known and $100 or less, income not known: S8b.
   - Otherwise: no 3-day part. The rent test is not built (later list).
6. **Short day.** When the money picture has a first short day, the section ends with S9 (its date written as the picture writes it), S10 and the link S11. Without a short day, that part is absent.
7. **Links.** S7 opens the app's own food help (the California county or ZIP route), as Start's "Start food assistance" does. S11 is the existing official link to https://www.cafoodbanks.org/find-food/, through `ExternalLink` (new tab, no referrer, nothing typed in it).
8. **The section shows** whenever at least one of its parts shows; otherwise it is absent.
9. **Nothing else changes.** No figure, no domain arithmetic, no other screen, no sheet line. Dana and Renee untouched. Nothing typed reaches a URL, storage, a request, a log or the title.

## Strings

Every string is new. None promises anything; each eligibility line compares the person's own numbers with a named, dated official limit and is followed by S6 (rule 6 as changed on 2026-12-05).

| Id | Text |
| --- | --- |
| S1 | Food help you can ask for |
| S2 | For one person who buys and makes food on their own. |
| S3 | CalFresh |
| S4 | From what you entered, your expected income this month is under the CalFresh limit for one person: $2,660 a month before taxes (California Department of Social Services, from Oct 1, 2026). |
| S5 | For one person, the CalFresh limit is $2,660 a month before taxes (California Department of Social Services, from Oct 1, 2026). |
| S6 | Only the county decides who gets CalFresh. Applying is free. |
| S7 | How to apply in my county |
| S12 | Help within 3 days |
| S8a | You have $100 or less, and you expect under $150 this month. Counties check every application for help within 3 days. Answer the application's questions about the money you have now. |
| S8b | You have $100 or less right now. If you also expect under $150 this month, counties can give help within 3 days. They check every application for it. Answer the application's questions about the money you have now. |
| S9 | Money runs short {date} |
| S10 | Food banks and food pantries give food at no cost. |
| S11 | Find food near you |
| S13 | These limits were last checked on {date}. They may have changed, so they are not shown here. Use the official sources below. |

S3, S12 and S9 are subheadings (level 3). S2 is muted.

## I/O and edge cases

| Row | Entered | Shows |
| --- | --- | --- |
| FH1 | Cash $40, no card, no bank, no income, no short day | S1, S2, S3, S5, S6, S7, S12, S8b |
| FH2 | Cash $40, income $120 on Day 9 | S4, S6, S7, S8a |
| FH3 | Cash $40, income $1,200 on Day 15 | S4, S6, S7; no 3-day part (income known, not under $150) |
| FH4 | Cash $40, income $3,000 on Day 15 | no CalFresh part; S12 absent (income known, not under $150); section absent when no short day |
| FH5 | Cash $40, income $500 on Day 40 (outside 30 days) | S5 (income this month not known), S8b |
| FH6 | Cash "I don't know" | S3 part per income; no 3-day part (money on hand not known) |
| FH7 | Cash $40, release card $140 | money on hand $180: no 3-day part |
| FH8 | Cash $40, savings $500 not counted | money on hand $540: no 3-day part |
| FH9 | Cash $40, checking "I don't know" | no 3-day part |
| FH10 | Dana | her figures unchanged; S9 with her first short day, Fri Dec 11; the rest per her entries |
| FH11 | Income amount "I don't know", Day 9 | S5, S8b when money on hand is $100 or less |
| FH12 | Exactly $100 on hand, income exactly $150 | S8b's condition on hand holds; income is not under $150, so no 3-day part |
| FH13 | Income exactly $2,660 | no CalFresh part |
| FH14 | S7 pressed | the food help screen opens, as from Start |
| FH15 | S11 | an `ExternalLink` to cafoodbanks.org/find-food with no typed value in it |

## Acceptance

- [ ] The section and its parts follow decisions 1 to 8 and rows FH1 to FH15, with the strings word for word.
- [ ] A content record holds the four figures, their sources and the valid-through date 2027-09-30; `check-content` fails after that date.
- [ ] Every string passes the banned-phrase check; no string says qualify, eligible, approved, guaranteed or will get.
- [ ] axe passes on the money picture with the section; headings in order; links named; 44 by 44 kept; no sideways scroll at 320.
- [ ] The privacy guard sees no new request and no typed value in any link.
- [ ] Dana and Renee figures unchanged. `vp run check` exits 0, first load within 205,000 bytes.

## Proposed changes to DESIGN.md, CONTEXT.md and the spec

- DESIGN.md line 11: "It has no signup, no history questions and no eligibility screening." becomes "It has no signup and no history questions. It never decides eligibility: the money picture may compare a person's own numbers with an official CalFresh limit for one person, with its source and date, and says that only the county decides."
- CONTEXT.md Key decisions: "The money picture compares the person's own numbers with the official CalFresh limits for one person and points to food banks on a short day; it never says the person qualifies | The owner asked for it; content rule 6 was narrowed to allow a sourced comparison (2026-12-05) | 2026-12-05".
- The spec's Revised Plan gains a dated entry. The PRD is not edited (FR and limits lines stay as written; this record is the departure).
- The owner's Dec 9 checklist gains ACIN I-40-26 and the CDSS Basics deck.

## Comments

- Drafted 2026-12-05 by the coordinator from the owner's words of the same day. The figures were read through a web search the same day and are not yet read by the owner.
- 2026-12-05, after the first review: the section follows content rule 4 while the app runs. When the limits record is more than 30 days past its checked date, past its valid-through date, or the date cannot be read, the CalFresh part shows S13 with the record's official sources in place of S4 or S5, then S6 and S7, and the 3-day part does not show. When the record is withdrawn, neither part shows. The short-day part does not depend on the record. S13 is one sentence that is true on all three paths; the date is written as the other stale warnings write it ("December 5 2026"). The existing "steps for this place" warning was tried first and read wrongly for limits.
- Done 2026-12-05: `vp run check` exit 0 on the working tree over d03bc29 (2071 unit tests in 109 files, 5 todo; export checks pass at 203,946 of 205,000 bytes; Chromium 664 passed, 2 skipped; WebKit 662 passed, 4 skipped; a11y coverage verified).
  - Rows: unit FH1 to FH13 with boundary rows, the view rows (fresh, day 30, day 31, expired, withdrawn, unreadable date) and the string pins S1 to S13; e2e FH1, FH2, FH4, FH10 (Dana), FH14, FH15, FH16 and FH17 (stale), and F11 (a clock that throws). The Dana and Renee oracles are untouched; Dana's "(Money runs short Fri Dec 11)" is unchanged.
  - The builder's readings, accepted: Day 1 to 30 is counted from the plan's Day 1, and a known $0 income is known; money on hand counts the card whatever its access, and every bank account; the short day is the picture's own first short day in the 180-day run, written by one shared function (`runsShortDate`); S2 is hidden when only the short-day part shows.
  - Pre-existing tests changed, each judged in review to keep its intent: `route-content` RG1, RG9, RG10 (the new record); the a11y table's picture row (an outside link now exists; `picture/stale` is visited); `money-calendar` CB37b (no month heading as h3); `fictional-example` F12 (excludes the section's two food lines; a second reviewer confirmed it still catches a leftover Dana cost).
  - Review: four independent reviewers (logic, wording and record, screen and privacy, tests) with one skeptic per finding, then a second round of two on the fixes (reviewer agents, Fable 5.2; builder Sonnet 5.5). First round, fixed: no runtime gate on the record (rule 4); h3s larger than the h2; S9's date not shared with the picture's line; two test nits. Second round, fixed: the reused stale warning misdescribed limits and could be false, replaced by S13; the stale branch could fall through to a figure, now fails closed; a misplaced comment; two more stale tests.
  - The record's checked date is 2026-12-05, from the coordinator's web search. The owner has not read the two sources; they are on the Dec 9 checklist (ticket 32), and the figures stop showing on 2027-01-05 unless the record is re-checked.
  - Not built: the second expedited test (rent and utilities above income plus money on hand). Later list.
  - Unverified: a real screen reader on the section; the two CDSS sources by the owner's own read.
