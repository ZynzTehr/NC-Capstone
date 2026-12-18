# California re-check

> **Archived on 2026-12-17 (ADR 0005):** The 58-county per-county CalFresh records and 30-day manual recheck routine were retired by [docs/adr/0005-post-capstone-consolidation.md](adr/0005-post-capstone-consolidation.md). California food assistance now uses statewide official starting points (`src/content/records/california.ts`) with a 90-day freshness window and weekly automated checks via `.github/workflows/content-check.yml` (`vp run check:content` and `vp run check:links`). The document below is kept as the historical record of the first build.

How the 59 California records (the statewide record and the 58 counties) are re-read every 30 days.

## Why

A record's checked date is good for 30 days. Day 30 after that date is the last day the record is current, and day 31 is stale. On day 31 a person who picks that county sees a warning and the county's official page, and does not see the county's ways to apply. A stale record that is not withdrawn also fails `check-content`, so the next deploy is refused until the record is re-read or withdrawn.

For the records checked on 2026-12-03 the last current day is Saturday 2027-01-02. Day 31 is Sunday 2027-01-03.

## Who

The owner, or a person the owner names in the working session. An agent prepares the report and makes the edits the person dictates. An agent never confirms a record, never corrects one on its own reading and never sets a checked date by itself.

## When

A cycle starts on day 21 after the oldest checked date. That is nine days before the last current day, so the cycle has time to finish. The first cycle starts by Thursday 2026-12-24 and ends by Saturday 2027-01-02, the last current day.

## The steps

1. The owner, or the person the owner names, starts the cycle on day 21.
2. An agent runs `node scripts/check-content.ts --due` and `node scripts/recheck-california.ts` on the owner's machine, with the owner's word in the working session that the run may request the official sites. The first lists every record with its last current day and its days left, fewest first, and marks the records with 9 days left or fewer. The second writes a report to `artifacts/recheck/<today>.md` and prints where it wrote it. The agent tells the owner where the report is. `vp run recheck:california` runs the same script.
3. The owner or the named person reads each county's official page against its card, in a browser, using the report to know where to look. They give one answer for each record: confirmed, corrected or withdrawn, and the date read.
4. An agent makes only the edits the person dictates, one record at a time: the checked date; a version raised by exactly one when the wording, a value or a source changed; and an edited value copied from the official page's own words. A value the page no longer states is removed. Nothing is inferred and no address is added.
5. An agent runs `node scripts/check-content.ts`, then `vp run check`, and appends one line to the Cycles table below.
6. The owner reads the line. A redeploy of the changed content happens only on the owner's word in the current conversation.

The script is a hand-run tool. The page, `vp run check`, the build, the deploy script and the test run never call it. It sends one plain GET for each distinct address, one at a time with a second between requests, with no cookie and no user data, and follows at most five redirects. It never edits a record.

## What a read covers

For each of the phone, mail, fax, in person and proof ways that a card shows:

- The county's page says it.
- The value on the card matches the page.
- Any caution on the card is still true.

Also, the county's own page address still opens.

On the statewide record: BenefitsCal, the state's phone line, form CF 285 and the food bank finder.

The report lists the phone and fax numbers, the P.O. Box numbers and the ZIP codes the record holds and says for each whether the page at the way's source holds it. It does not check a street address, an hour, a caution or the wording of a value. A page that draws its text with a script shows its numbers as missing however current it is, and its verdict is `check by hand`. A page that blocks the request reads as `blocked`. Only `ok` means the numbers were on the page. The report is advice: no verdict, `ok` included, confirms a record, and none stands in for a person's read. It also lists the addresses that no way uses (a county's page address, an office list, the statewide pages) with their status, so a gone or blocked page there is not missed.

## The hand-read record

Lassen County is the one record that needs a hand read before launch, for every way. Its page did not load in the owner's browser read of 2026-12-03, so its card still comes from a copy of the page dated 2025-12-09, about a year old, and it shows the read note. The owner reads the live page. Then the `readNote` is removed and the version is raised by one. Clearing the `readNote` means a person has read the live page and the card no longer says it came from a copy.

Fourteen counties were read live in the owner's browser on 2026-12-03: Riverside, Amador, Butte, Fresno, Humboldt, Madera, Marin, Mendocino, Merced, Santa Barbara, Santa Clara, Shasta, Tuolumne and Ventura. The owner accepted that as their hand read. They keep that date, carry no read note, and follow the same steps as every other record in the first cycle. Imperial's two El Centro street numbers are read live as well, for the caution on them, though Imperial has no `readNote`.

Seven counties had their page address alone read from a copy: El Dorado, Glenn, Kern, Kings, Sutter, Tehama and Tulare. Their pages blocked the research's tools, so the owner opens each address in the first cycle.

Every other record follows the same steps with its own date.

## The 11 cautions

Each caution stays on its card until a read shows it is no longer true. Where two pages of one county list different numbers, the card keeps both numbers and the caution, as the owner chose on 2026-12-03.

| County | Way | Caution |
| --- | --- | --- |
| Amador | mail | The county page gives two ZIP codes for this address, 95685 and 95665. Confirm with the county. |
| Butte | mail | The county's own pages disagree: one lists these street addresses, others list P.O. Box 1649, Oroville, CA 95965. Ask the county before you mail. |
| Butte | fax | Other county pages list different fax numbers. Call the county before you fax. |
| Imperial | in person | The two El Centro street numbers are as the county prints them. Confirm before you go. |
| Sacramento | fax | The county's two pages list different fax numbers. (916) 854-9225 is on both. |
| San Benito | fax | The county's pages disagree: 831-636-9754 and (831) 637-9754. Call before you fax. |
| Santa Barbara | in person | The county lists two Santa Maria addresses. Confirm before you go. |
| Santa Clara | in person | One county page gives the Gilroy office as 1879 Tomkins Ct. Confirm before you go. |
| Sonoma | fax | The county's contact block lists a different fax, (707) 565-2929. Call to confirm. |
| Tuolumne | phone | The county's pages list more than one number. Confirm before you call. |
| Ventura | mail | Confirm the full address with the county. |

## On expiry

A record that is not re-read by day 30 is stale on day 31. A person who picks that county sees the warning and the official page, not its ways. `check-content` fails for a stale record that is not withdrawn, so a deploy that carries it is refused.

There are two ways out. Re-read the record and set a new checked date. Or withdraw it: a withdrawn county shows its notice and its official sources, and `check-content` no longer fails for it. Withdrawing is an edit and a redeploy, and the redeploy needs the owner's word in the current conversation.

## Other records

The seven records that are not California (`somewhere-else`, `timing-request`, `hardship-request`, `card-guide`, `jpy8`, `release-pay` and `assistance-worksheet`) follow the same steps with their own dates. Each has its own checked date, and `node scripts/check-content.ts --due` shows its last current day. The command lists them with the California records, and a record is marked when its own days left reach 9. The recheck script covers the California records only.

## Cycles

| Date | Who read | Confirmed | Corrected | Withdrawn | Notes |
| --- | --- | --- | --- | --- | --- |
