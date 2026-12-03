# 39: California statewide and county records

**What to build:** The content behind the California food screen, in the content package only. One statewide record, `california`, and one record for each of the 58 counties, written from the verified research of 2026-12-03 and from nothing else. A ZIP table from the Census file, and the functions that read both: a ZIP lookup, the list of counties, and a county view. A county value enters a record only when that county's own official page states it, or the state's page states it for every county. Where neither does, the value is left out and the card says nothing about it. This ticket changes no screen and no shipped behaviour. It does not touch `register.ts`, so San Mateo and Indiana still ship until ticket 40 swaps them out.

The owner's words of 2026-12-03: "lets remove san mateo county, i'm not sure why that one got picked in the first place. i was looking for the state of california as a whole, i'm glad you dropped indiana. let change it to be zip code based with the ways to apply displayed so that we do not fail users. verify information". On Indiana: "take it out". On the fax numbers that two pages of one county disagree about (Sacramento, San Benito, Butte): "keep that". The spec entry "2026-12-03: California-wide food assistance" in `Revised Plan` records the decision and what it replaces.

**Changed 2026-12-03, later the same day (browser read).** The owner read 15 county CalFresh pages in their own browser. Fourteen loaded: Riverside, Amador, Butte, Fresno, Humboldt, Madera, Marin, Mendocino, Merced, Santa Barbara, Santa Clara, Shasta, Tuolumne and Ventura. Lassen's did not. The evidence is `.scratch/first-build/team/research/calfresh-ca/chrome-verify-report-2026-12-03.md`, and `ca-calfresh-ways.json` was updated from it (the earlier file is `ca-calfresh-ways.before-browser-read.json` in the same folder). The owner answered "1. yes 2. add it 3. yes"; the spec's Revised Plan records the three answers. What changes here: the browser read counts as the owner's hand read for those 14 counties; Riverside becomes a maintained county record with its own values; the read note stays on Lassen only; Santa Barbara gains a fax and its phone is re-sourced to the county directory; Amador's mail caution and in-person way, Shasta's in-person way and Ventura's proof way carry the new values; Butte's `530-879-3614` stays off the card. The ability to hold an entry-only county stays in the types and the checks, and no shipped county uses it. Where an older line below disagrees, this note and the research file win.

**Blocked by:** 07, 08

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-03

**Baseline:** cabad65a0edcdedb24cf226ac39e666480163a84

**Phase:** 3

**Verify:** 2

**Decision references:** spec: Revised Plan, entry 2026-12-03; Content register (every record has the rule 1 fields; freshness at day 30 and day 31; the withdrawn mark); Privacy by construction (the ZIP lookup runs in the page from bundled data). `.agents/rules/authored-content.md` rules 1, 2, 3, 4 and 6; `.agents/rules/product-invariants.md` invariants 5 and 7. `DESIGN.md`: Words, States (Stale content, Withdrawn route), the California food screen paragraph under Screens. `CONTEXT.md`: Route, Entry-only, County record, ZIP table. Research, local and git-ignored, read as input to authoring and never imported: `.scratch/first-build/team/research/calfresh-ca/` (`REPORT.md`, `ca-calfresh-ways.json`, `chrome-verify-report-2026-12-03.md`, `statewide.json`, `ca-zip-county.json`, `verified-1.json` to `verified-8.json`). Tickets 07 and 08 for the register, the route views and the checks this ticket extends.

- [x] `src/packages/content/types.ts` gains `CountyRecord` and `CountyWay`, and `ContentRecord` becomes `RouteRecord | CountyRecord`. No existing type or field is renamed or given a new meaning. Rows CA1, CA2.
- [x] `src/packages/content/records/california.ts` holds the statewide record `california`, a `RouteRecord`, exported as `californiaRecord`, value for value as written under The statewide record. It is a maintained guide, version 1, checked `2026-12-03`. Rows CA3 to CA6.
- [x] `src/packages/content/records/counties/` holds one file for each of the 58 counties, named by the county's id without `ca-` (`alameda.ts`, `san-mateo.ts`, `del-norte.ts`), and `index.ts`, which exports `californiaCounties`, the 58 records in county name order. Each file exports one record, named `ca` and the words of its id in camel case: `caAlameda`, `caSanMateo`, `caDelNorte`. Each is a `CountyRecord` with id, version 1, owner `project owner`, primary source, checked `2026-12-03`, review status, applicability and tier. Rows CA7 to CA10.
- [x] Each county value is the research value of the same field, status `verified` or `corrected` in `ca-calfresh-ways.json`, and no other. Where the research value is `null` the field is `null` and nothing replaces it. The county's online text is not stored: the card shows the statewide BenefitsCal link for every county. Rows CA11 to CA16.
- [x] Nothing is inferred. A value has a `source` that is one of its record's own links. No record holds a phone number, address, hour or office that the research does not hold for that county. The checks are structural (row CA11) and by pinned values: a sample of values is written in the test as literals with their sources (CA12), the counts of values per channel equal the research's (CA13), the fields the research could not find are absent (CA14), and the values the verifier removed are absent (CA15). Rows CA11 to CA15.
- [x] The conflict notes are kept. The 11 `caution` lines of the research are on the same fields, word for word. The owner said "keep that" about the fax numbers of Sacramento, San Benito and Butte. What each record holds: Sacramento and San Benito hold both numbers in the value, as the research has them, and the caution says the pages disagree. Sonoma holds one number in the value and the second, (707) 565-2929, in the caution. Butte holds the Chico and Oroville numbers from its CalFresh page, and a caution that says other county pages list different numbers. The browser read found the third number, `530-879-3614`, in the department-wide contact block of a general page (`https://www.buttecounty.net/359/Employment-Social-Services`), not on the CalFresh page. The owner decided it stays off the card, so it is not stored (spec owner question 16, answered 2026-12-03). Butte's mail value holds two street addresses, and its caution holds P.O. Box 1649. Row CA16.
- [x] Riverside is a maintained county record (tier `maintainedGuide`, status `currentGuidance`) with a `page`, a `phone`, a `mail`, a `fax` and an `inPerson` way and no `proofReturn`, each value the research value from the browser read of 2026-12-03. Its page gives no single mailing address and no single fax number, so its mail, fax and in-person values point at the office list: the address moves to the link `offices`, as the table of 26 values says. Riverside is not listed for a hand check: the owner accepted the browser read as the hand read. Row CA8.
- [x] `ca-lassen` alone carries `readNote` set to the sentence S16. Before the owner's browser read of 2026-12-03, 14 counties had a way read from a copy of the page or a search extract: Amador, Butte, Fresno, Humboldt, Lassen, Madera, Marin, Mendocino, Merced, Santa Barbara, Santa Clara, Shasta, Tuolumne and Ventura. The browser read loaded the live page of 13 of them (all but Lassen), and the owner accepted it as the hand read for those 13 and for Riverside, so their `readNote` is null and their `version` stays 1, because they were not shipped. Lassen's page did not load, so its ways still come from a copy dated 2025-12-09, about a year old, and it keeps the note. Seven more counties had only their county page address read from a copy (El Dorado, Glenn, Kern, Kings, Sutter, Tehama and Tulare). Their ways were read live, so they carry no `readNote`, and ticket 41 has the owner open those seven pages in the first cycle. Every other county has `readNote` null. Lassen is the one county listed for a hand read before launch (tickets 32 and 41). The `checked` date of every record stays `2026-12-03`: for the 14 counties read live, the day the owner's browser read the page; for the others, the day the research read it. S16 is what tells a person that Lassen's read was not live. Row CA10.
- [x] `src/packages/content/california-zips.ts` holds the ZIP table: 1,802 ZIP areas, each with the ids of its counties in order of land share, largest first, and the table's own source line, version, owner and checked date. It holds 58 distinct counties and 165 ZIP areas in more than one. It leaves out two things that are in the Census file, and says so in its source line: six ZIP areas whose codes are outside California's range of 90001 to 96162 (89010, 89019, 89060, 89061, 89439 and 97635, which belong to Nevada and Oregon), and the county entries whose land share is 0.0 (three ZIP areas lose one entry each). Spec owner question 13 asks the owner to confirm. Rows ZP1 to ZP5, ZP12.
- [x] `src/packages/content/california.ts` exports `californiaRecords` (the statewide record, then the 58 counties), `californiaIds` (the 59 ids of `californiaRecords`, in that order), `lookupZip`, `countyChoices`, `countyView` and `zipTableSource`, as the Functions section gives them. `index.ts` exports all six. `isStale` is exported from `dates.ts` and `linkOf` and `sourceIndexOf` from `links.ts`, built here as ticket 17 writes them (see Target files). Rows ZP6 to ZP11, CV1 to CV14.
- [x] `validateRegister` and `checkContent` accept the new kind. For a county record they check the rule 1 fields, the address form of every link, that every value's `source` and every link id it names is in the record's `links`, that the primary source is in `links`, that a maintained county has a status of `currentGuidance` and an entry-only county of `directoryEntry`, and that no text is empty. No shipped county is entry-only, so the entry-only half of these checks is proved on the entry-only fixture (see The county records). Behaviour for a route record is unchanged. Rows CA1, CA2, CV11.
- [x] No fee, deadline, timing, eligibility statement or office hour is written beyond what a county's own value says. No name, line, caution or label holds `getcalfresh`, and no address holds it except the one address of the link `food-source`, which is the state's own CalFresh outreach page. No address that the research marks as not an official way to apply is stored. Rows CA6, CA15, CA17.
- [x] Every address passes the address check (`https://`, no query, no fragment, no user name). Two research addresses do not, and they are handled as the section Two addresses the check cannot take says: Mariposa's `http://` addresses and Napa's office-list address with `?did=36`. Row CA18.
- [x] `register.ts`, every screen and every existing test are unchanged. `vp run check` passes with the shipped register still `[sanMateo, indiana, somewhereElse]`. Nothing imports the records or the ZIP table yet, so the first load does not grow here, and the Done note records the size to show it (110,511 bytes gzip at ticket 36). The size limit that the data must meet once bundled is ticket 40's.
- [x] Named checks: the unit suites `california-content` (`src/packages/content/california-content.test.ts`), `california-zips` (`src/packages/content/california-zips.test.ts`) and `county-view` (`src/packages/content/county-view.test.ts`) pass in `vp run check`.
- [x] Every row of the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids each test file covers, and lists what is unverified.
- [x] Expected values are literals from the research, from the strings in this ticket, or plain counts of a row's own inputs. None is computed by the code under test and none is edited to make a test pass. A failing expectation stops the ticket, which asks the owner.
- [x] The working name of the site appears in no file this ticket adds or changes.
- [x] One independent review of the diff is recorded in the ticket before it is marked done.

## How the records are written

The records are plain TypeScript data, committed in `src/`. An agent writes them with a throwaway script that is kept outside the repository, reading `ca-calfresh-ways.json` and `statewide.json`. The script, the research files and the Census file are never imported by the app, never copied into the repository and never shipped. The agent reads the generated files against the research before the tests are written. The records are authored content, and the owner reads each county's card at Gate 3.

Rules for turning a research value into a record:

1. The text is the research value. A value that holds no address is copied with no change. A value that holds an address is written as the table The 26 values that hold an address gives it, and that table wins over these words. The edits are only these: the address moves into `links`; the marks and words that tie it to the text go with it (a colon, a semicolon or a comma just before it, the words `Office list:`, `office list:`, `County office list:`, `offices listed at` and `at`, a space left at the end of the text, and brackets that held only an address or an introducer and an address); brackets that hold other text go only when nothing but the address came before them; and the first letter of a line that was inside brackets is a capital. No other word, number or mark changes. A value that is only an address becomes `lines: []` with the link.
2. Each moved address is a link of the record. Its id and label, with `<County name>` the research key such as `San Mateo County`: an office list is `offices`, labelled `<County name>: office list`; Orange County's regional locator is `regions`, labelled `Orange County: find your Regional Center`; a BenefitsCal upload address is `upload`, labelled `<County name>: upload documents on BenefitsCal`.
3. Each value has one `source`, the link whose address is the research `source` of that field. A research `calfresh_page` is the link `page`, labelled `<County name>: CalFresh page`. Any other research `source` is a link with the id `source-a`, `source-b` or `source-c`, in the order the fields first name it (phone, mail, fax, in person, proof), labelled `<County name>: page for <fields>`, where `<fields>` are the fields that name it, as `phone`, `mail`, `fax`, `in person` and `proof`, in that order, joined by commas and `and` (for example `Alameda County: page for phone, mail, fax and in person`). One address is one link: when a source address is also the page address or a moved address, that one link serves both, with the id and label of the first rule that applies in the order `page`, then the moved role, then `source-x`. A record's `links` holds every distinct address once: the page, every source, every moved address, and nothing else.
4. `caution` is the research caution, word for word, or `null`.
5. A value the research marks `corrected` is the corrected value. The record holds nothing the verifier dropped.
6. The fields are `phone`, `mail`, `fax`, `inPerson` and `proofReturn`. Each is `CountyWay | null`. There is no `online` field.

### The 26 values that hold an address

These are all the research values that hold an address, 22 in person values, two proof values, one mail value and one fax value, by the research as read on 2026-12-03 and updated from the browser read the same day. `lines` is the final text of the way. Rows 24 to 26 are Riverside's, added after the browser read and put at the end so that the earlier row numbers stay. Rows CA12 and CA19 pin every row of the table as literals.

| # | Record, field | Final `lines` | Moved links (id, address) |
|---|---|---|---|
| 1 | `ca-alameda` inPerson | none | `offices` `https://socialservices.alamedacountyca.gov/contact-us/Our-Offices` |
| 2 | `ca-contra-costa` inPerson | `At any district office location` | `offices` `https://ehsd.org/overview/find-an-office/` |
| 3 | `ca-fresno` inPerson | none | `offices` `https://www.fresnocountyca.gov/Departments/Social-Services/Assistance-Programs/Locations-and-Services` |
| 4 | `ca-kern` inPerson | `Department address on the page: 100 E. California Ave Bakersfield, CA 93307`; `Offices open Monday through Friday, 7:30 a.m. - 4:00 p.m.` | `offices` `https://www.kcdhs.org/about-dhs/about-us/office-hours-and-locations`. It is also the source of Kern's proof value, so one link serves both |
| 5 | `ca-los-angeles` inPerson | none | `offices` `https://dpss.lacounty.gov/en/resources/offices.html` |
| 6 | `ca-mariposa` inPerson | `5362 Lemee Lane, Mariposa, CA 95338; 5026 Broadway, Coulterville, CA 95311` | `offices` `https://www.mariposacounty.gov/2597/Locations-and-Services` (the research writes `http://`; see Two addresses the check cannot take) |
| 7 | `ca-napa` inPerson | `Napa South Campus, 2751 Napa Valley Corporate Drive, Building A, Suite 108; American Canyon, 4381 Broadway, Suite 101; Calistoga, 913 Washington Street` | none (the research address ends `?did=36` and is left out; see Two addresses the check cannot take) |
| 8 | `ca-napa` proofReturn | `Upload documents on BenefitsCal; the forms page says forms can be submitted in person, by mail, fax, or online` | `upload` `https://benefitscal.com/ApplyForBenefits/ABADU` |
| 9 | `ca-nevada` inPerson | `Nevada City office: 950 Maidu Avenue Suite 120, Nevada City, CA 95959` | `offices` `https://www.nevadacountyca.gov/903/Public-Assistance-Offices` |
| 10 | `ca-orange` inPerson | `Find your Regional Center by city or zip code` | `regions` `https://ssaregionlocator.ocssa.net/`; `offices` `https://ssa.ocgov.com/about-us/office-locations/office-location-list` |
| 11 | `ca-orange` proofReturn | `Upload through BenefitsCal; no BenefitsCal account needed to upload documents` | `upload` `https://benefitscal.com/` |
| 12 | `ca-sacramento` inPerson | `Locations: 5747 Watt Ave., North Highlands; 2450 Florin Road, Sacramento; 3960 Research Dr., Sacramento; 2700 Fulton Ave., Sacramento; 210 N. Lincoln Way, Galt` | `offices` `https://ha.saccounty.gov/us/en/contact-us.html`, which is also its source |
| 13 | `ca-san-bernardino` inPerson | none | `offices` `https://wp.sbcounty.gov/tad/find-an-office/` |
| 14 | `ca-san-diego` inPerson | none | `offices` `https://www.sandiegocounty.gov/content/sdc/hhsa/programs/ssp/food_stamps/family_resource_centers.html` |
| 15 | `ca-san-francisco` inPerson | `Service Centers: 1460 Mission Street, 1440 Harrison Street, 3120 Mission Street, 170 Otis Street; 2 Gough Street for older adults and people with disabilities; also the Mobile Benefits Center` | `offices` `https://www.sfhsa.org/contact-us/locations` |
| 16 | `ca-san-luis-obispo` inPerson | none | `offices` `https://www.slocounty.ca.gov/departments/social-services/our-locations` |
| 17 | `ca-san-mateo` inPerson | `Daly City 271 92nd St; East Palo Alto 2415 University Avenue, 3rd Floor; Redwood City 2500 Middlefield Rd; San Mateo 1500 Fashion Island Blvd` | `offices` `https://www.smcgov.org/hsa/office-locations`, which is also its source |
| 18 | `ca-santa-barbara` inPerson | `Visit the office nearest you.`; `Santa Barbara 234 Camino del Remedio; Lompoc 1100 W Laurel Ave; Santa Maria has two addresses in the county listing, 1444 S Broadway and 2125 S. Centerpointe Pkwy., so confirm with the county` | `offices` `https://www.countyofsb.org/dss-directory-social-services` |
| 19 | `ca-santa-clara` inPerson | `Benefits Assistance Center, 1867 Senter Road, San Jose, CA 95112; other offices (North County: 1330 W. Middlefield Road, Mountain View; South County: 379 Tomkins Court, Gilroy)` | none of its own: the address is the page address, so the link is `page` |
| 20 | `ca-shasta` inPerson | `Regional offices (Anderson, Burney, Enterprise (Churn Creek), South Redding (Breslauer Way), Redding (Park Marina Drive)); open 8 a.m. to 4:30 p.m.` | `offices` `https://www.shastacounty.gov/health-human-services/page/contacts-and-locations`, which is also its source (the page that lists the Park Marina Drive office) |
| 21 | `ca-solano` inPerson | `Fairfield: 275 Beck Ave., Fairfield, CA 94533; Vallejo: 365 Tuolumne St., Vallejo CA 94590; Vacaville: 1119 E. Monte Vista Ave., Vacaville, CA 95688; Monday - Friday 8:00 AM to 5:00 PM.` | `offices` `https://www.solanocounty.gov/government/health-social-services-hss/employment-eligibility/office-hours-locations` |
| 22 | `ca-sonoma` inPerson | `Economic Assistance, 2550 Paulin Drive, Santa Rosa; Human Services South County Center, 5350 Old Redwood Highway, Suite 100, Petaluma.` | `offices` `https://sonomacounty.gov/health-and-human-services/human-services/call-us-or-visit-us` |
| 23 | `ca-ventura` inPerson | `Community Service Centers (for example Ventura: 4651 Telephone Road)` | `offices` `https://www.venturacounty.gov/human-services-agency/locations-ways-to-apply/`, which is also its source and the source of Ventura's phone |
| 24 | `ca-riverside` mail | `Applications can be mailed to your DPSS office location (the page gives no single mailing address).` | `offices` `https://rivcodpss.org/dpss-office-locations-calworks-calfresh-child-care-general-assistance-medi-cal-welfare-work` |
| 25 | `ca-riverside` fax | `Each DPSS office has its own fax number.` | `offices`, the same address |
| 26 | `ca-riverside` inPerson | `DPSS offices, Monday through Friday from 8 a.m. to 5 p.m., closed on holidays.` | `offices`, the same address, which is also its source |

The build agent counts the research values that hold `://` before it starts. If the count is not 26, or an address is not in this table, the ticket stops and asks the owner.

### Two addresses the check cannot take

The address check (`https://`, no query, no fragment) rejects two research addresses. Rule 2 of the content rules allows no inferred address, so each has a default and a stop.

- Mariposa's page address, which is also the source of its phone, mail, fax and in-person values, and its office list are written `http://www.mariposacounty.gov/...`. The planning author opened both `https://www.mariposacounty.gov/338/CalFresh-Food-Stamps` and `https://www.mariposacounty.gov/2597/Locations-and-Services` on 2026-12-03: each answered 200 with no redirect, and the CalFresh page text holds Mariposa's phone area code 209, `Lemee`, `Coulterville`, a fax line and `PO Box`. The default: the build agent opens both `https` addresses again, confirms the CalFresh page still states the phone, mail and fax values the research quotes, and writes the `https` addresses with the same paths. The Done note records what it read. If the page does not state them, or an address does not answer, Mariposa is made an entry-only record, shaped like the entry-only fixture (every way `null`, the one link `state-county-list`), and the owner is told.
- Napa's office-list address is `https://www.napacounty.gov/Directory.aspx?did=36`. The default: the link is left out, and Napa's in-person way keeps its three office lines (row 7 of the table) with the Food Assistance page as its page. The owner may instead allow that one address with its query. That is an owner decision about the address check, not a build decision.

Row CA18 proves both defaults.

### One address the research stored with a query

The statewide link `cdss-letter` is the research address `https://cdss.ca.gov/Portals/9/Additional-Resources/Letters-and-Notices/ACWDL/2024/CL_05-14-24.pdf?ver=2024-05-24-151631-017` with its `?ver=2024-05-24-151631-017` part removed, because the address check rejects a query. The research opened the address with the query, not without it, and the planning author has not opened the stripped address. The build agent opens `https://cdss.ca.gov/Portals/9/Additional-Resources/Letters-and-Notices/ACWDL/2024/CL_05-14-24.pdf` and confirms that it returns the state's letter dated May 14 2024 (the letter that says BenefitsCal is available in all 58 counties). If it does not, or does not answer, `cdss-letter` is left out of `links`, the statement S3 stays as text, the owner is told, and row CA5 reads seven links. The Done note records what the agent read.

## Types

```ts
export type CountyWay = {
  /** The research text, with any address moved to links. Empty when the value was only an address. */
  lines: string[]
  /** Link ids from the record's links, for the addresses that were inside the value. */
  links: string[]
  /** The id of the link whose page states the value. */
  source: string
  /** The research caution, or null. */
  caution: string | null
}

export type CountyRecord = RecordMeta & {
  kind: 'county'
  /** 'San Mateo County'. */
  name: string
  /** 'San Mateo County, California'. The route card's place. */
  place: string
  /** Always 'CalFresh'. */
  program: string
  /** The id of the statewide record, 'california'. */
  parent: string
  /** The Census county code, '06081'. */
  fips: string
  /** The agency as the research names it. */
  agency: string
  /** The link id of the county's CalFresh page. Null only for an entry-only county, and none ships. */
  page: string | null
  phone: CountyWay | null
  mail: CountyWay | null
  fax: CountyWay | null
  inPerson: CountyWay | null
  proofReturn: CountyWay | null
  /** The sentence S16 for Lassen, whose page did not load in the browser read. Otherwise null. */
  readNote: string | null
}
```

`RecordMeta` is ticket 07's. A county record's `links` is every address its values name, the county's page, and, for an entry-only county, the state's county list. `applicability` is `{ state: 'California', county: <name>, facility: null, program: 'CalFresh', channels: [...] }`, where `channels` lists the ids of the ways the record holds, from `phone`, `mail`, `fax`, `in-person`, `proof-return`.

## The statewide record

`src/packages/content/records/california.ts`, a `RouteRecord`. Source: `statewide.json`, checked 2026-12-03.

| Field | Value |
|---|---|
| id, version, owner | `california`, 1, `project owner` |
| tier, status, withdrawn | `maintainedGuide`, `currentGuidance`, false |
| checked | `2026-12-03` |
| place, program | `California`, `CalFresh` |
| applicability | state `California`, county null, facility null, program `CalFresh`, channels `online`, `phone`, `mail`, `fax`, `in-person`, `paper-form` |
| primarySource | `state-calfresh` |
| links | `state-calfresh` "California CalFresh: how to apply" `https://calfresh.dss.ca.gov/food/index.html`; `benefitscal` "BenefitsCal" `https://benefitscal.com`; `cdss-letter` "California Department of Social Services: BenefitsCal in all 58 counties, letter of May 14 2024" `https://cdss.ca.gov/Portals/9/Additional-Resources/Letters-and-Notices/ACWDL/2024/CL_05-14-24.pdf` (the research's address with its `?ver=` part removed; see One address the research stored with a query); `cf285` "CF 285, Application for CalFresh Benefits" `https://cdss.ca.gov/Portals/9/FMUForms/A-D/CF285.pdf`; `county-list` "California Department of Social Services: contact your county" `https://www.cdss.ca.gov/county-offices`; `office-finder` "California CalFresh: office finder" `https://calfresh.dss.ca.gov/food/officelocator/`; `food-banks` "California Association of Food Banks: find food" `https://www.cafoodbanks.org/find-food/`; `food-source` "California Department of Social Services: CalFresh outreach page" `https://cdss.ca.gov/inforesources/cdss-programs/calfresh-outreach/getcalfresh-transition` |
| chooserLines | The one line in Strings, S1 |
| intro | The one line in Strings, S2 |
| channels | In order: `online` (kind `online`, label `Online`, lines S3, action S4, link `benefitscal`); `phone` (kind `phone`, label `By phone`, lines S5 and S6, action `Open the state CalFresh page`, link `state-calfresh`); `mail` (kind `mail`, label `By mail`, lines S7, action `Open the state county list`, link `county-list`); `fax` (kind `fax`, label `By fax`, lines S8, same action and link); `in-person` (kind `inPerson`, label `In person`, lines S9, same action and link); `paper-form` (kind `paperForm`, label `Paper form`, lines S10, action `Open form CF 285`, link `cf285`) |
| proofReturn, beforeTrip | `null`, `[]` |
| foodNow | heading `Food needed before benefits arrive`, lines S11, action `Open the food bank finder`, link `food-banks` |

The statewide record names GetCalFresh nowhere in its words. The state's current guidance is to apply on BenefitsCal and to use GetCalFresh for information only, and its tool stopped sending applications to BenefitsCal after June 30 2025. `food-source` is the one exception, and it is an address, not a name: the state's own CalFresh outreach page, where the state's pointer to the food bank finder sits, has an address that ends `getcalfresh-transition`. Row CA6 scans every name, line, caution and label of every record for `getcalfresh` in any case and fails on a hit, and scans every address and fails on a hit except that one address, written out in the row.

## The county records

- Ids are `ca-` and the county name in lower case without `County`, words joined by hyphens: `ca-alameda`, `ca-del-norte`, `ca-san-luis-obispo`, `ca-san-mateo`. `name` is the research key (`San Mateo County`). `place` is `<name>, California`. `fips` is the Census code from `ca-zip-county.json`.
- `tier` is `maintainedGuide` and `status` is `currentGuidance` for all 58 counties. Riverside's `agency` is `Department of Public Social Services`, its `page` is the link `page` (`Riverside County: CalFresh page`, `https://rivcodpss.org/calfresh-food-assistance`, also its primary source), and its `links` are `page` and `offices` (`Riverside County: office list`, `https://rivcodpss.org/dpss-office-locations-calworks-calfresh-child-care-general-assistance-medi-cal-welfare-work`, which is also the source of its in-person way), and nothing else. Its `proofReturn` is `null`.
- An entry-only county stays possible. The type, `validateRegister` and `countyView` still handle `entryOnly` with `directoryEntry`, and a county can fall back to it (Mariposa, if its `https` address cannot be confirmed). No shipped county uses it. A row that needs one builds a fixture in the test, `entryOnlyFixture`: a copy of `caAlpine` with id `ca-fixture-entry-only`, tier `entryOnly`, status `directoryEntry`, `page`, `phone`, `mail`, `fax`, `inPerson` and `proofReturn` all `null`, `readNote` null, `applicability.channels` `[]`, `links` the one link `state-county-list` (`California Department of Social Services: contact your county`, `https://www.cdss.ca.gov/county-offices`) and `primarySource` `state-county-list`; its `name`, `place`, `fips` and `agency` stay Alpine's. It is passed as the register, `[entryOnlyFixture]`, and is in no shipped file. Each test file that needs it builds it inline, and no helper file is added.
- A maintained county's `primarySource` is its `page`.
- The research's own tools could not read Riverside's pages: they returned HTTP 403 to every automated tool. The owner's browser read of 2026-12-03 loaded its CalFresh page and its office list, and its values are from that read. The page lists four ways (online, in person, phone, and mail and fax by way of an office), gives no single mailing address and gives each of its 15 offices its own address and fax number. None of the 15 offices is stored: choosing one would be inferring where a person lives. The record points at the office list instead. A second fetch service matched the browser read for the page and the office list.
- Shown on the card, counts of verified county values over the 58 counties (the research's counts): `phone` 58, `mail` 50, `fax` 57, `inPerson` 57, `proofReturn` 29, page 58. Online is covered for all 58 by the statewide record.
- The 11 cautions, word for word, each on the field named:

| County | Field | Caution |
|---|---|---|
| Amador | mail | The county page gives two ZIP codes for this address, 95685 and 95665. Confirm with the county. |
| Butte | mail | The county's own pages disagree: one lists these street addresses, others list P.O. Box 1649, Oroville, CA 95965. Ask the county before you mail. |
| Butte | fax | Other county pages list different fax numbers. Call the county before you fax. |
| Imperial | inPerson | The two El Centro street numbers are as the county prints them. Confirm before you go. |
| Sacramento | fax | The county's two pages list different fax numbers. (916) 854-9225 is on both. |
| San Benito | fax | The county's pages disagree: 831-636-9754 and (831) 637-9754. Call before you fax. |
| Santa Barbara | inPerson | The county lists two Santa Maria addresses. Confirm before you go. |
| Santa Clara | inPerson | One county page gives the Gilroy office as 1879 Tomkins Ct. Confirm before you go. |
| Sonoma | fax | The county's contact block lists a different fax, (707) 565-2929. Call to confirm. |
| Tuolumne | phone | The county's pages list more than one number. Confirm before you call. |
| Ventura | mail | Confirm the full address with the county. |

### Values pinned in the tests

The test writes these as literals. Each is the research value, with the source link it names.

| Record | Field | Lines | Links | Source address | Caution |
|---|---|---|---|---|---|
| `ca-san-mateo` | phone | `1-800-223-8383, to apply by phone or request a paper application; Monday - Friday 8:00 am - 5:00 pm` | none | `https://www.smcgov.org/hsa/apply-mail-phone-or-fax` | null |
| `ca-san-mateo` | mail | `County of San Mateo Human Services Agency, PO BOX 25030, San Mateo, CA 94402` | none | `https://www.smcgov.org/hsa/apply-mail-phone-or-fax` | null |
| `ca-san-mateo` | fax | `(650) 654-8885` | none | `https://www.smcgov.org/hsa/apply-mail-phone-or-fax` | null |
| `ca-san-mateo` | inPerson | `Daly City 271 92nd St; East Palo Alto 2415 University Avenue, 3rd Floor; Redwood City 2500 Middlefield Rd; San Mateo 1500 Fashion Island Blvd` | one, labelled `San Mateo County: office list`, `https://www.smcgov.org/hsa/office-locations` | `https://www.smcgov.org/hsa/office-locations` | null |
| `ca-alameda` | phone | `(510) 272-3663, to apply by phone or request a mail-in application` | none | `https://socialservices.alamedacountyca.gov/our-services/Health-and-Food/CalFresh/tabs/CalFresh-HowToApply` | null |
| `ca-alameda` | mail | `P.O. Box 12941, Oakland, CA 94604` | none | the same address | null |
| `ca-alameda` | fax | `(510) 670-5095` | none | the same address | null |
| `ca-sacramento` | fax | `(916) 876-8454 or e-fax (916) 854-9225 (CalFresh page). The Application Center page instead lists (916) 854-9225 or (916) 854-9307` | none | `https://ha.saccounty.gov/us/en/benefits/CalFresh.html` | `The county's two pages list different fax numbers. (916) 854-9225 is on both.` |
| `ca-san-benito` | fax | `831-636-9754 (CalFresh page). The hours-locations page lists the Public Assistance fax as (831) 637-9754` | none | `https://hhsa.sanbenitocountyca.gov/public-assistance-2/calfresh-2/` | `The county's pages disagree: 831-636-9754 and (831) 637-9754. Call before you fax.` |
| `ca-napa` | phone | `707-253-4511, to ask for an application by mail or to apply over the phone` | none | `https://www.napacounty.gov/382/Food-Assistance` | null |
| `ca-tuolumne` | phone | `209-533-5711, to request an application packet by mail (county office phone)` | none | `https://www.tuolumnecounty.ca.gov/608/How-to-Apply-for-Public-Assistance` | the Tuolumne line above |
| `ca-ventura` | mail | `County of Ventura Human Services Agency L#5290, 855 Partridge Dr., Ventura, CA 93003-9565` | none | `https://venturacounty.gov/human-services-agency/how-to-apply-for-calfresh` | `Confirm the full address with the county.` |
| `ca-san-mateo` | proofReturn | `Online through BenefitsCal or Covered California; by mail in the return envelope provided; upload to the county dropbox; drop off at a Regional Office; fax (650) 654-8885` | none | `https://www.smcgov.org/hsa/submit-verifications` | null |
| `ca-alameda` | proofReturn | `Submit verifications through a BenefitsCal.com account` | none | `https://socialservices.alamedacountyca.gov/contact-us/online-self-services-virtual-kiosk` | null |
| `ca-napa` | proofReturn | `Upload documents on BenefitsCal; the forms page says forms can be submitted in person, by mail, fax, or online` | one, `upload`, labelled `Napa County: upload documents on BenefitsCal`, `https://benefitscal.com/ApplyForBenefits/ABADU` | `https://www.napacounty.gov/428/Self-Sufficiency-Forms-and-Publications` | null |
| `ca-butte` | fax | `Chico office 530-879-3483; Oroville office 530-538-6918` | none | `https://www.buttecounty.net/396/CalFresh-Food-Stamps` | `Other county pages list different fax numbers. Call the county before you fax.` |
| `ca-santa-barbara` | phone | `1 (844) 289-4682, the Benefit Service Center (call center), for ongoing CalFresh and Medi-Cal cases; the county lists it "By telephone only. No applications; ongoing CalFresh & Medi-Cal cases only."` | none | `https://www.countyofsb.org/dss-directory-social-services` | null |
| `ca-santa-barbara` | fax | `(805) 287-3892` | none | `https://www.countyofsb.org/dss-directory-social-services` | null |
| `ca-riverside` | phone | `1-877-410-8827, to apply by phone` | none | `https://rivcodpss.org/calfresh-food-assistance` | null |
| `ca-riverside` | mail | `Applications can be mailed to your DPSS office location (the page gives no single mailing address).` | one, `offices`, labelled `Riverside County: office list`, `https://rivcodpss.org/dpss-office-locations-calworks-calfresh-child-care-general-assistance-medi-cal-welfare-work` | `https://rivcodpss.org/calfresh-food-assistance` | null |
| `ca-riverside` | fax | `Each DPSS office has its own fax number.` | the same one link | `https://rivcodpss.org/calfresh-food-assistance` | null |
| `ca-riverside` | inPerson | `DPSS offices, Monday through Friday from 8 a.m. to 5 p.m., closed on holidays.` | the same one link | `https://rivcodpss.org/dpss-office-locations-calworks-calfresh-child-care-general-assistance-medi-cal-welfare-work` | null |
| `ca-amador` | mail | `Department of Social Services, 10877 Conductor Blvd. Ste 200, Sutter Creek, CA 95685` | none | `https://www.amadorcounty.gov/services/social-services/` | `The county page gives two ZIP codes for this address, 95685 and 95665. Confirm with the county.` |
| `ca-amador` | inPerson | `Social Services office, 10877 Conductor Blvd. Ste 200, Sutter Creek, CA (Monday-Friday 8 a.m.-5 p.m.); drop box outside the Social Services main doors` | none | `https://www.amadorcounty.gov/services/social-services/` | null |
| `ca-shasta` | inPerson | `Regional offices (Anderson, Burney, Enterprise (Churn Creek), South Redding (Breslauer Way), Redding (Park Marina Drive)); open 8 a.m. to 4:30 p.m.` | one, `offices`, labelled `Shasta County: office list`, `https://www.shastacounty.gov/health-human-services/page/contacts-and-locations` | `https://www.shastacounty.gov/health-human-services/page/contacts-and-locations` | null |
| `ca-ventura` | proofReturn | `BenefitsCal.com (upload documents, except General Relief); the county client portal at HSA.VenturaCounty.gov/submit; fax to 805-658-4530; or drop off at any Community Service Center` | none | `https://venturacounty.gov/human-services-agency/hsa-contact-us/` | null |
| `ca-sierra` | phone | `530-993-6720, main office; the county's CalFresh poster says CalFresh applications cannot be completed over the phone` | none | `https://www.sierracounty.ca.gov/306/Public-Assistance` | null |
| `ca-del-norte` | mail | `Department of Health and Human Services, 880 Northcrest Drive, Crescent City, CA (ZIP 95531 appears elsewhere on the page)` | none | `https://www.co.del-norte.ca.us/DHHS-PA-CalFresh-1` | null |
| `ca-kern` | proofReturn | `Drop boxes near the front entrance of Department offices may be used to leave documents (the page does not say these are verification documents)` | none | `https://www.kcdhs.org/about-dhs/about-us/office-hours-and-locations` | null |

The test also pins, for each of these records, `checked` `2026-12-03`, `version` 1 and the agency: `ca-san-mateo` `County of San Mateo Human Services Agency`, `ca-alameda` `Alameda County Social Services Agency`, `ca-sacramento` `Department of Human Assistance`, `ca-riverside` `Department of Public Social Services`. It pins the whole link set of `ca-riverside` as two links in this order: `page` `Riverside County: CalFresh page` `https://rivcodpss.org/calfresh-food-assistance`; `offices` `Riverside County: office list` `https://rivcodpss.org/dpss-office-locations-calworks-calfresh-child-care-general-assistance-medi-cal-welfare-work`. Its primary source is `page`.

It pins the whole link set of `ca-alameda`, as four links in this order: `page` `Alameda County: CalFresh page` `https://socialservices.alamedacountyca.gov/our-services/Health-and-Food/CalFresh/index`; `source-a` `Alameda County: page for phone, mail, fax and in person` `https://socialservices.alamedacountyca.gov/our-services/Health-and-Food/CalFresh/tabs/CalFresh-HowToApply`; `source-b` `Alameda County: page for proof` `https://socialservices.alamedacountyca.gov/contact-us/online-self-services-virtual-kiosk`; `offices` `Alameda County: office list` `https://socialservices.alamedacountyca.gov/contact-us/Our-Offices`. Its primary source is `page`.

Absent on purpose, each pinned (rows CA14 and CA15):

- `mail` is `null` for Alpine, El Dorado, Kings, Mendocino, San Bernardino, San Joaquin, Santa Barbara and Tulare. `fax` is `null` for San Bernardino. `inPerson` is `null` for Tulare. `proofReturn` is `null` for the 29 counties the research could not verify, pinned by count.
- Napa's phone does not hold `800-464-4514` or `800-464-4214` (the page gives two different toll-free numbers). Sonoma's record holds no `getcalfresh`. Imperial's record holds no `mybenefitscalwin`. Mendocino's inPerson holds neither `Ukiah Career Point` nor `Willits`. Ventura's inPerson holds no `Ste. 100`. Madera's inPerson holds no `facilities`. Butte's fax holds no `530-879-3614`, and neither does its caution. Riverside's mail, fax and in-person lines hold none of `Hobsonway`, `Banning`, `(951)` and `(760)`: no office address and no office fax number is stored.

## The ZIP table

`src/packages/content/california-zips.ts`. Source: `ca-zip-county.json`, built from the US Census Bureau 2020 ZCTA to County Relationship File for California. A ZCTA approximates a ZIP code. ZIP codes that are only post office boxes are not in it. The research file holds 1,808 ZIP areas, 169 of them in more than one county. The table keeps 1,802, 165 of them in more than one, because of the two cuts below.

```ts
export const californiaZipTable: {
  id: 'california-zip-table'
  version: 1
  owner: 'project owner'
  /** 'US Census Bureau, 2020 ZCTA to County Relationship File (tab20_zcta520_county20_natl.txt), filtered to California (state FIPS 06). ZCTAs approximate USPS ZIP codes; PO-box-only ZIPs are absent. Areas with codes outside 90001 to 96162 and county entries with a land share of 0.0 are left out.' */
  source: string
  /** The address of that file on the Census Bureau's site. */
  link: OfficialLink
  checked: ContentDate   // '2026-12-03'
  /** Five digits to the county record ids, largest land share first. */
  zips: Readonly<Record<string, readonly string[]>>
}
```

- The shares are not stored. The order is the share order, and a tie is broken by county name. The research file has no tie.
- Two cuts, both from the research file and neither from outside it. (1) Six ZIP areas have a code outside California's range of 90001 to 96162: 89010 (Mono County), 89019 (San Bernardino and Inyo), 89060 and 89061 (Inyo), 89439 (Sierra) and 97635 (Modoc). Their codes belong to Nevada and Oregon, so a person there who types one would be shown a California county for a place outside California. They are left out, and such a ZIP gets the unknown notice and the county list. (2) Three ZIP areas list a second county with a land share of 0.0, which rounds a sliver to nothing: 92320 (Riverside, and San Bernardino at 0.0), 95304 (San Joaquin, and Stanislaus at 0.0) and 95678 (Placer, and Sacramento at 0.0). The 0.0 entry is left out, so a person there is not asked to choose between a county and a sliver. A person who lives in the sliver can choose a county from the list. After the cuts: 1,802 ZIP areas, 58 counties, 165 ZIP areas in more than one county, 1 to 4 counties for each; the smallest key is `90001` and the largest `96161`. Spec owner question 13 asks the owner to confirm both cuts.
- The table is reference data with its own source line. It is not a route, template or card example, so the 30 day rule does not apply to it. It is read again when the Census Bureau publishes a new relationship file. Owner question 2 in the spec entry asks whether the owner agrees.
- The link's address is the file's address on the Census Bureau's site. The agent opens that address and confirms the file name before writing it. If it cannot be confirmed, the `link` is the Bureau's relationship-files page and the Done note says so.
- A ZIP area that straddles a state line with a code inside California's range appears with only its California counties. The About text says a ZIP can cross a county line, and that a ZIP that is missing or looks wrong is met by the county list (ticket 40).

## Functions

```ts
export type ZipLookup =
  | { kind: 'incomplete' }                                      // not exactly five digits
  | { kind: 'unknown'; zip: string }                            // five digits, not in the table
  | { kind: 'one'; zip: string; county: string }                // one county record id
  | { kind: 'several'; zip: string; counties: string[] }        // two to four ids, largest land share first
export function lookupZip(text: string): ZipLookup
export function countyChoices(from?: Register): { id: string; name: string }[]
export function countyView(id: string, today: ContentDate, from?: Register): CountyView | null
/** The ZIP table's source line, its link, version and checked date, for the source index and the address checks of tickets 29, 31 and 40. */
export const zipTableSource: { id: 'california-zip-table'; version: 1; source: string; link: OfficialLink; checked: ContentDate }
```

- `lookupZip` reads exactly five ASCII digits. It trims nothing and strips nothing: the screen sends only digits. Anything else is `incomplete`. It reads the table and nothing else.
- `countyChoices` lists every county record of the register, withdrawn or not, in name order, ignoring the word County for the order. A withdrawn county shows its notice when chosen.
- `countyView` is null for an id that is not a county record. Otherwise the view is picked in this order, as `route` picks: withdrawn first; then, for a maintained county more than 30 days past its checked date (`isStale(record.checked, today)` from `./dates.ts`), `staleFallback`; then `county`.
- `isStale` does not exist in `dates.ts` yet: `routes.ts` holds a private copy. This ticket builds `isStale` in `dates.ts` exactly as ticket 17 writes it (`!(daysFrom(checked, today) < 31)`), exports it through `index.ts`, and moves `routes.ts` onto it, deleting `routes.ts`'s private `STALE_AFTER_DAYS` and `isStale`. It also builds `links.ts` with `linkOf` and `sourceIndexOf` as ticket 17 writes them, and moves `routes.ts` onto them. These are the same changes ticket 17 lists. Ticket 17 finds them done and only checks them, and its rows C10 to C12 are written here as rows CV13 and CV14. No behaviour of `route` changes, and ticket 29's row S3 keeps its one place for the number 31.
- `zipTableSource` is built from `californiaZipTable`: `link` is its `link`, and the other fields are copied. `index.ts` exports it so that ticket 40's source index, ticket 29's `registerAddresses()` and ticket 31's address audit can read the Census address without importing the table.

```ts
export type WayRow = {
  id: 'phone' | 'mail' | 'fax' | 'in-person'
  label: string            // 'Phone', 'Mail', 'Fax', 'In person'
  lines: string[]
  links: OfficialLink[]
  caution: string | null
}
export type CountyView =
  | {
      view: 'county'
      head: RouteHead                // place `<name>, California`, program `CalFresh`, tier, status, checked, checkedLine
      agency: string
      rows: WayRow[]                 // in the order phone, mail, fax, in-person; only the ways the record holds
      noDetailsLine: string | null   // S14 when `rows` is empty
      more: { text: string; link: OfficialLink }   // S12 with the county page, or S13 with the state's county list
      proof: { kind: 'options'; lines: string[]; links: OfficialLink[]; caution: string | null } | { kind: 'none'; line: string }
      readNote: string | null
      warning: string | null         // the stale entry-only warning, for an entry-only county only (none ships; the fixture proves it)
      sourceIndex: OfficialLink[]
    }
  | { view: 'staleFallback'; head: RouteHead; warning: string; sourceIndex: OfficialLink[] }
  | { view: 'withdrawn'; head: RouteHead; notice: string; sourceIndex: OfficialLink[] }
```

- Row labels and the words in `proof` and `more` are the strings below. `sourceIndex` is the record's links with the primary source first, as `route` builds it.
- The stale warning for a maintained county is `staleMaintainedWarning` and for an entry-only county `staleEntryWarning`, both ticket 07's, with `{date}` replaced as `route` does. No new warning string is added.
- A county view holds no statewide row. The Online row, the paper form, the state line and the food finder come from `route('california', today)`, and the screen joins them (ticket 40). When the statewide record is stale or withdrawn the screen shows that view's warning or notice for those parts.
- `head.checkedLine` is ticket 07's `Official sources checked {date}.`

## Strings

Written once, in `strings.ts` or in the records, as the Words section of `DESIGN.md` allows. The owner reads each at Gate 3. A straight apostrophe is used throughout, as the app's other strings use.

| Id | Where | Text |
|---|---|---|
| S1 | `california` `chooserLines` | Enter your ZIP code or choose your county. You see the ways to apply that the county's own page states. |
| S2 | `california` `intro` | Enter your ZIP code to see the official ways to apply. |
| S3 | `california` channel `online` lines | The state says BenefitsCal is available in all 58 California counties. |
| S4 | `california` channel `online` action | Open BenefitsCal |
| S5 | `california` channel `phone` first line | 1-877-847-3663 |
| S6 | `california` channel `phone` second line | The state lists this line under How to Apply, By Phone. The state lists help in English, Spanish, Cantonese, Vietnamese, Korean and Russian. For speech or hearing assistance, dial 711. |
| S7 | `california` channel `mail` lines | Your county's page gives the mailing address. The state gives none that covers every county. |
| S8 | `california` channel `fax` lines | Your county's page gives the fax number. The state gives none that covers every county. |
| S9 | `california` channel `in-person` lines | Your county's page says where to go. |
| S10 | `california` channel `paper-form` lines | CF 285, Application for CalFresh Benefits, from the state: |
| S11 | `california` `foodNow.lines` | The California Association of Food Banks lists food banks to reach out to. It is a nonprofit, not a state agency. Food, a visit or acceptance is not promised. |
| S12 | `county` view `more.text` when the county has a page | For other ways, check the county's CalFresh page: |
| S13 | `county` view `more.text` when it has none (an entry-only county; none ships) | For other ways, find your county's office on the state's county list: |
| S14 | `noDetailsLine`, when `rows` is empty (an entry-only county; none ships) | This county's own phone, mail, fax and office details are not in our checked list. |
| S15 | `proof.kind` `none` | This county's page does not say how to send proof. Ask the county how it takes proof. |
| S16 | `readNote`, on `ca-lassen` only | Our check of this county used a copy of its page, not the live page. Confirm before you travel or send papers. |
| S17 | Row labels | `Phone`, `Mail`, `Fax`, `In person` |
| S18 | `county-view` lines used by the screen and the card | `Online`, `Paper form`, `California CalFresh line` |
| S19 | `countyDecidesLine` | The county decides eligibility and timing. |
| S20 | `openingNotApplyingLine` | Opening a link is not applying. |
| S21 | `proofHeading`, `proofSummary` | If the county asks for proof; Show the options |

The state line is the number in S5 with the note in S6 beneath it. S7 to S9 name no address or number. They are channel records so that an action record can name how a person did it (ticket 22), not facts about any county. S19 and S20 are shown on the county card and on its printed card. They are the owner-approved wording of the mockup, in place of ticket 07's three hand-off lines on the California screen. The three hand-off lines of ticket 07 stay on the Somewhere else screen.

Every string passes the banned-phrase test (`banned-phrases.test.ts` gains the new strings). None promises help, makes an eligibility claim or states a timing. For Gate 3: S1 is new text the mockup did not show, and S6 changes one sentence of the mockup's state line note so that it says who lists the languages (the first draft stated them in the site's own voice). The owner is told both.

## Target files

| File | Change |
|---|---|
| `src/packages/content/types.ts` | `CountyWay`, `CountyRecord`, `WayRow`, `CountyView`, `ZipLookup`; `ContentRecord` becomes `RouteRecord | CountyRecord` (ticket 17 later makes it `RouteRecord | CountyRecord | TimingTemplateRecord`) |
| `src/packages/content/dates.ts`, `links.ts`, `routes.ts` | `isStale` in `dates.ts`; `linkOf` and `sourceIndexOf` in `links.ts`; `routes.ts` calls them and deletes its private copies. Rows CV13, CV14 |
| `src/packages/content/records/california.ts` | New. The statewide record |
| `src/packages/content/records/counties/*.ts` | New. 58 files and `index.ts` |
| `src/packages/content/california-zips.ts` | New. The ZIP table |
| `src/packages/content/california.ts` | New. `californiaRecords`, `californiaIds`, `lookupZip`, `countyChoices`, `countyView`, `zipTableSource` |
| `src/packages/content/strings.ts` | New strings S12 to S15 and S17 to S21 (S17 is the four row labels, S18 the three lines the screen and the card use), and S16, which `ca-lassen` imports |
| `src/packages/content/validate-register.ts` | Handles `CountyRecord` in a `switch (record.kind)` with the cases `route` (today's code, moved) and `county`; ticket 17 adds its own case. A route record is validated as before. The rule that a record's `page` is one of its `links` is part of the `county` case |
| `src/packages/content/index.ts` | Exports `california.ts` (with `zipTableSource`), `isStale` and the new types. Not the research, and not `california-zips.ts` directly |
| `src/packages/content/banned-phrases.test.ts` | Scans the new strings |
| `src/packages/content/california-content.test.ts` | New. Rows CA1 to CA19 |
| `src/packages/content/california-zips.test.ts` | New. Rows ZP1 to ZP12 |
| `src/packages/content/county-view.test.ts` | New. Rows CV1 to CV12 |
| `src/packages/content/links.test.ts` | New. Rows CV13, CV14 |

No file under `src/ui/`, `src/packages/sheets/`, `e2e/` or `scripts/` changes. `register.ts` does not change.

## I/O and edge cases

| Row | Input or state | Expected outcome |
|---|---|---|
| CA1 | `validateRegister(californiaRecords)`; `californiaIds` | `[]`. 59 records, ids unique, each matching `/^[a-z0-9]+(-[a-z0-9]+)*$/`. `californiaIds` has 59 entries, equal to the ids of `californiaRecords` in order, the first `california` and the last `ca-yuba`. `californiaRecord` is `californiaRecords[0]` |
| CA2 | `validateRegister` on a copy of `ca-alameda` with one fault planted at a time: a `source` that names no link; a `links` entry of a `CountyWay` that names no link; a `page` that names no link; a `primarySource` that names no link; an address starting `http://`; an empty `agency`; status `currentGuidance` on the entry-only fixture; `readNote` an empty string | One problem each, of the kinds `linkMissing`, `linkMissing`, `linkMissing`, `primarySourceMissing`, `badUrl`, `emptyText`, `tierStatusMismatch`, `emptyText`. A `page` of null is not a fault for the entry-only fixture with its status `directoryEntry`; `validateRegister([entryOnlyFixture])` gives `[]` |
| CA3 | The `california` record | Equals the table under The statewide record, field for field, with the strings S1 to S11. Version 1, checked `2026-12-03`, tier `maintainedGuide`, status `currentGuidance` |
| CA4 | The first channel of `california`; the channel ids | `online`; `['online', 'phone', 'mail', 'fax', 'in-person', 'paper-form']`. `validateRegister` raises no `firstChannelNotOnline` |
| CA5 | Every address in `california.links` | Each starts `https://`, has no query or fragment, and the eight ids and addresses are those in the table (seven if the stop under One address the research stored with a query applied) |
| CA6 | Every name, line, caution and label of every record, and every address | None of the names, lines, cautions or labels holds `getcalfresh` in any letter case, `mybenefitscalwin`, `Second Harvest`, `shfb`, `smcgov` outside `ca-san-mateo` and its source addresses, or `Indiana`. No address holds `getcalfresh` except `https://cdss.ca.gov/inforesources/cdss-programs/calfresh-outreach/getcalfresh-transition`, the address of `california`'s link `food-source` (label `California Department of Social Services: CalFresh outreach page`), written out in the row. That address appears in `california` only |
| CA7 | `californiaCounties` | 58 records in county name order. Each `kind` `county`, `parent` `california`, `program` `CalFresh`, `place` `<name>, California`, owner `project owner`, version 1, checked `2026-12-03`, `withdrawn` false. `fips` values are, in this order, `06001`, `06003`, `06005` and so on by two to `06115`: the 58 odd codes from `06001` to `06115`, one for each county in name order (the Census assigns them alphabetically). They are the 58 keys of `counties` in `ca-zip-county.json` |
| CA8 | `ca-riverside` | Tier `maintainedGuide`, status `currentGuidance`, `page` the link `page` with address `https://rivcodpss.org/calfresh-food-assistance`, primary source `page`, `phone`, `mail`, `fax` and `inPerson` held and equal to the four Riverside rows of the pinned table (with the link set of two), `proofReturn` null, `readNote` null, `links` of length 2 |
| CA9 | The other 57 counties | Tier `maintainedGuide`, status `currentGuidance`, a `page` that names a link, and the primary source equals the page |
| CA10 | `readNote` over the 58 | Exactly one id, `ca-lassen`, equal to S16. Null for the other 57, including the 13 counties the owner's browser read loaded live (`ca-amador`, `ca-butte`, `ca-fresno`, `ca-humboldt`, `ca-madera`, `ca-marin`, `ca-mendocino`, `ca-merced`, `ca-santa-barbara`, `ca-santa-clara`, `ca-shasta`, `ca-tuolumne`, `ca-ventura`), `ca-riverside`, and `ca-el-dorado`, `ca-glenn`, `ca-kern`, `ca-kings`, `ca-sutter`, `ca-tehama`, `ca-tulare` and `ca-imperial`, whose ways were read live |
| CA11 | Every `CountyWay` of every county | `source` is a link id of its own record. Each id in `links` is a link id of its own record. No `lines` entry contains `://`. A way with empty `lines` has at least one link. Every county's `links` holds each address once, and no address that no value, source or page names |
| CA12 | The pinned values table, and the link set of `ca-alameda` | Each record's field equals its literal lines, links, source address and caution, including the proof rows, the Butte fax row and the four rows that carry the verifier's words. The link set of `ca-alameda` is the four links of the table, in order, with the primary source `page`. Versions, checked dates and agencies equal the literals |
| CA13 | The number of records holding each way | `phone` 58, `mail` 50, `fax` 57, `inPerson` 57, `proofReturn` 29, `page` 58 |
| CA14 | The fields the research could not find | `null`, for the records and fields listed under Absent on purpose |
| CA15 | The values the verifier removed | Absent, for the eight strings listed under Absent on purpose (in six sentences) |
| CA16 | `caution` over every way of every county | Exactly the 11 of the table, each on its field, each word for word. Every other way has `caution` null. The fax value of `ca-sacramento` holds both `(916) 854-9225` and `(916) 854-9307`; that of `ca-san-benito` holds both `831-636-9754` and `(831) 637-9754`; that of `ca-sonoma` holds `(707) 565-5252` and no other number, and its caution holds `(707) 565-2929`; that of `ca-butte` holds `530-879-3483` and `530-538-6918` and no other number (not `530-879-3614`), and its caution is the Butte caution |
| CA17 | The text of every county record (`name`, `agency`, every `lines`, every caution, every link label) and of `california` | `findBannedPhrases` finds nothing in any of it. If a research value trips a pattern, the ticket stops and asks the owner: the value is not edited to pass. A county's text holds no other county's id |
| CA18 | `ca-mariposa`, `ca-napa`, and the text and addresses of all 59 records | `ca-mariposa` is a maintained record whose `page` address is `https://www.mariposacounty.gov/338/CalFresh-Food-Stamps` and whose `offices` address is `https://www.mariposacounty.gov/2597/Locations-and-Services` (or, if the stop under Two addresses the check cannot take applied, an entry-only record shaped like the entry-only fixture, and the Done note says so). `ca-napa`'s `inPerson` has `links` `[]` and the one line of row 7 of the address table. No address of any record starts `http://`, holds `?` or holds `#`. No text of any record holds `did=` |
| CA19 | The 26 values of the address table | Each is written in the test as a literal: the final `lines`, the moved link ids and addresses, and the source link. The count of `CountyWay` values whose research text holds `://` is 26. No `lines` entry of any record holds `://` (CA11) |
| ZP1 | `Object.keys(californiaZipTable.zips).length` | 1802 |
| ZP2 | The number of counties of each ZIP | Each is 1 to 4. Exactly 1637 ZIPs have one county, 148 have two, 16 have three and 1 has four (`93252`), so exactly 165 have more than one |
| ZP3 | The set of county ids over all ZIPs | The 58 ids of `californiaCounties`, and no other |
| ZP4 | Every key | Exactly five ASCII digits. The smallest is `90001` and the largest `96161`. No key is below `90001` or above `96162` |
| ZP5 | `californiaZipTable.source`, `link`, `version`, `owner`, `checked` | The source line as written above, a link with an `https://` address, 1, `project owner`, `2026-12-03` |
| ZP6 | `lookupZip('94401')`, `lookupZip('94010')` | `{ kind: 'one', zip, county: 'ca-san-mateo' }` each |
| ZP7 | `lookupZip('96161')`; `lookupZip('93252')` | `several`, counties `['ca-nevada', 'ca-placer']`, the larger share first; `several`, counties `['ca-ventura', 'ca-kern', 'ca-santa-barbara', 'ca-san-luis-obispo']` |
| ZP8 | `lookupZip('93210')`; `lookupZip('90265')` | `several` with `['ca-fresno', 'ca-monterey', 'ca-san-benito']`; `['ca-los-angeles', 'ca-ventura']` |
| ZP9 | `lookupZip('90000')`, `lookupZip('10001')`, `lookupZip('00000')`, `lookupZip('94101')`, `lookupZip('94119')`, and the six ZIP areas the table leaves out: `'89010'`, `'89019'`, `'89060'`, `'89061'`, `'89439'`, `'97635'` | `{ kind: 'unknown', zip }` each. The build agent confirms by reading the table that `94101` and `94119` are absent, and the Done note says they are San Francisco ZIP codes that the table does not hold. It does not say they are post office box ZIPs unless a source says so |
| ZP10 | `lookupZip('')`, `'9440'`, `'944011'`, `'abcde'`, `' 94401'`, `'94401 '`, `'9440a'`, `'９４４０１'` | `{ kind: 'incomplete' }` each. The lookup trims nothing and never throws |
| ZP11 | `zipTableSource` | `id` `california-zip-table`, `version` 1, `checked` `2026-12-03`, a `source` equal to `californiaZipTable.source`, and a `link` equal to `californiaZipTable.link`, whose address starts `https://` and holds no query |
| ZP12 | `lookupZip('92320')`, `lookupZip('95304')`, `lookupZip('95678')`; and every ZIP of the table | `{ kind: 'one', zip, county: 'ca-riverside' }`, `'ca-san-joaquin'`, `'ca-placer'`. No ZIP lists a county twice, and no ZIP lists a county whose land share was 0.0 in the research |
| CV1 | `countyView('ca-alameda', '2026-12-03')` | `view` `county`; `head.place` `Alameda County, California`; `head.program` `CalFresh`; `head.tier` `maintainedGuide`; `head.checkedLine` `Official sources checked December 3 2026.`; `agency` `Alameda County Social Services Agency`; `rows` ids in the order `phone`, `mail`, `fax`, `in-person`; `more.text` S12 with the county page link; `readNote` null; `warning` null |
| CV2 | `countyView('ca-alpine', '2026-12-03')` | No `mail` row. `proof` is `{ kind: 'none', line: S15 }` |
| CV3 | `countyView('ca-san-mateo', '2026-12-03')`, `'ca-alameda'`, `'ca-napa'` | San Mateo: `rows[3].links` holds the office-list link `San Mateo County: office list`, and `rows[3].lines` is the one line of the pinned table. `proof.kind` is `options`, `proof.lines` is the one line `Online through BenefitsCal or Covered California; by mail in the return envelope provided; upload to the county dropbox; drop off at a Regional Office; fax (650) 654-8885`, `proof.links` is empty and `proof.caution` null. Alameda: `proof.lines` is `['Submit verifications through a BenefitsCal.com account']`. Napa: `proof.lines` is the Napa line of row 8 of the address table, and `proof.links` holds the one `upload` link |
| CV4 | `countyView('ca-sacramento', '2026-12-03')` | The `fax` row holds both numbers' text and its caution is the Sacramento caution |
| CV5 | `countyView('ca-riverside', '2026-12-03')` | `view` `county`; `head.place` `Riverside County, California`; `head.tier` `maintainedGuide`; `agency` `Department of Public Social Services`; `rows` ids `phone`, `mail`, `fax`, `in-person`, with the pinned lines of ticket 39's Riverside rows; the `mail`, `fax` and `in-person` rows each hold one link, `Riverside County: office list`; `noDetailsLine` null; `more.text` S12 with the county page link; `proof` is `{ kind: 'none', line: S15 }`; `readNote` null; `warning` null |
| CV6 | `countyView('ca-lassen', '2026-12-03')`, `'ca-ventura'`, `'ca-madera'`, `'ca-riverside'`, `'ca-alameda'` | `readNote` is S16 for `ca-lassen` and null for the other four. The Ventura `mail` row's caution is `Confirm the full address with the county.` The Amador `mail` row's caution is `The county page gives two ZIP codes for this address, 95685 and 95665. Confirm with the county.` |
| CV7 | `countyView('ca-alameda', '2027-01-02')` and `'2027-01-03'` | Day 30: `county`. Day 31: `staleFallback`, `warning` is `staleMaintainedWarning` with `December 3 2026`, a `sourceIndex` holding the county's addresses with the page first, and none of `rows`, `proof`, `more`, `agency`, `readNote` |
| CV8 | `countyView('ca-fixture-entry-only', '2026-12-03', [entryOnlyFixture])` and the same at `'2027-01-03'` | At `2026-12-03`: `view` `county`, `rows` empty, `noDetailsLine` S14, `more.text` S13 with the link `state-county-list`, `head.tier` `entryOnly`, `warning` null, `proof` `none`. At `2027-01-03`: `county` with `rows` empty and `warning` `staleEntryWarning` with `December 3 2026`. An entry-only record keeps its text and adds the warning. No shipped county is entry-only, so the fixture is the only input |
| CV9 | `countyView('ca-alameda', '2026-12-03', [{ ...record, withdrawn: true }])` at `2026-12-03`, `2027-01-02` and `2027-01-03` | Always `withdrawn` with `withdrawnNotice` and the `sourceIndex`, never the stale warning |
| CV10 | `countyView('somewhere-else', '2026-12-03')` and `countyView('nope', '2026-12-03')` | `null` each |
| CV11 | `checkContent('2026-12-03', californiaRecords)`; the same at `'2027-01-02'`; the same at `'2027-01-03'`; the same at `'2027-01-03'` with every record `withdrawn`; and at `'2026-12-02'` | `[]`; `[]`; 59 `stale` problems, each `daysOld` 31; `[]`; 59 `checkedAfterToday` problems |
| CV12 | `countyChoices()` | 58 entries `{ id, name }` in name order, first `ca-alameda` `Alameda County`, last `ca-yuba` `Yuba County`, and `ca-san-diego` before `ca-san-francisco`. With one county withdrawn, still 58 |
| CV13 | `isStale('2026-11-25', '2026-12-25')`, `('2026-11-25', '2026-12-26')`, `('2026-02-30', '2026-12-02')`, `('2026-11-25', '2026-11-20')`; and `route('somewhere-else', '2026-12-25')`, `'2026-12-26'` | `false`, `true`, `true`, `false`; an `entryOnly` view with `warning` null, then with the stale warning. `routes.ts` holds no private `isStale` and no `STALE_AFTER_DAYS` |
| CV14 | `linkOf(californiaRecord, 'state-calfresh')` and `linkOf(californiaRecord, 'nope')`; `sourceIndexOf` for `california` and `ca-alameda` | The link with that id; the second throws `california: link nope is not in the record`. The list holds every link once, the link whose id is `primarySource` first and the rest in written order |

## Readings

| Point | Reading used here |
|---|---|
| Whose confirmation the checked date stands for | `2026-12-03` is the day the research read each page. Spec content register says the owner confirms each record and stamps the date. The records start with the research's date, and the owner's own read is ticket 41's first cycle and, before launch, the hand read of Lassen. The owner's browser read of 2026-12-03 counts as the hand read for the 14 counties it loaded live (Riverside and 13 more), which keep that date. A record read from a copy says so on its card (S16), which is Lassen's alone, so the date does not stand for a live read there. Owner questions 3 and 15 in the spec entry ask whether that is enough for rule 1 |
| Values the research wrote as notes | Some values read as the verifier's wording, for example San Benito's phone `... (the county lists Public Assistance as covering CalFresh); the page does not say a phone application is accepted`. Thirteen values carry such words. Six phone values say the page does not say a phone application is taken (Del Norte, Fresno, Glenn, Lassen, Merced and San Benito). Two phone values say outright that the number takes no applications (Santa Barbara: the county's directory lists the Benefit Service Center "By telephone only. No applications; ongoing CalFresh & Medi-Cal cases only.", which the value now quotes; Sierra: "CalFresh applications cannot be completed over the phone"). The browser read of 2026-12-03 also found whether each county's page says a phone application is taken. It does for Riverside, Amador, Butte, Humboldt, Madera, Marin, Santa Clara, Shasta and Ventura. It does not say so for Fresno, Mendocino, Merced and Tuolumne, nor in Lassen's old copy. Santa Barbara's line takes no applications. Those facts are for the owner's answer to spec owner question 17, which stays open. Three mail values are not one mailing address (Del Norte: "ZIP 95531 appears elsewhere on the page"; Humboldt; Los Angeles). One fax value is an e-fax address, not a number (Solano). One proof value says the page does not say the drop boxes take verification documents (Kern). They are stored as written, because rule 2 allows nothing the page does not state and the verifier's words say what the page does not. A number under a row labelled `Phone`, in the group `Paper and other ways to apply`, sits close to rule 2's ban on an inferred channel for the eight phone values, and for Santa Barbara and Sierra it reads against its own text. Spec owner question 17 asks whether those eight rows get the neutral label `County office phone`, or are left out, and the owner may choose differently for the two that say the number takes no applications. Until the owner answers, the build stores them as written under `Phone`. The owner reads every county's card at Gate 3 and may ask for a value to be shortened or dropped |
| Phone, address and hours are now written | Ticket 08 and the spec said the site would not copy a phone number, address or hour. That held when content was drafted from the PRD alone. A county's own page states them and the research checked them, which authored-content rule 2 allows. The Somewhere else record is unchanged |
| County online text | Not stored. Three counties wrote it with a different address or a third-party site (Imperial, San Benito and Yuba). The statewide BenefitsCal link is shown for all 58 |
| Which counties carry the read note | Lassen alone. Before the browser read, 14 counties had a way read from a copy: Madera, Mendocino, Lassen, Marin and Merced from web-fetch copies acquired between 2025-12-09 and 2026-12-02, Fresno's and Humboldt's proof values from cached copies, and the rest from extracts. The owner's browser read of 2026-12-03 loaded the live page of 13 of them, and the owner accepted it as the hand read, so those 13 carry no note. Lassen's page did not load. Imperial was fetched live on 2026-12-03, so it has no note, and its caution stands. The seven counties whose page address alone was read from a copy carry no note, because the card shows no value read from it |
| The ZIP table's two cuts | Six areas outside California's code range and three entries with a land share of 0.0 are left out. Both follow from the Census file itself. A ZIP that was shown a California county before the cut is now met by the unknown notice and the county list. Spec owner question 13 |
| Butte's other fax number | The browser read found `530-879-3614` in the department-wide contact block of `https://www.buttecounty.net/359/Employment-Social-Services`, a general page, not on the CalFresh page. The owner decided on 2026-12-03 that it stays off the card. The card shows the Chico and Oroville numbers and the caution. Spec owner question 16 is answered |
| Two addresses | Mariposa's `http://` addresses are stored as `https://` after the build agent reads the `https` pages. Napa's office-list address is left out. Spec owner question 14 |
| Riverside's office list | The page names no mailing address and gives each of 15 offices its own address and fax number. The record stores none of them and points at the office list link, as the table of 26 values in this ticket says. A person finds the fax of the nearest office on that page. The page's list is numbered oddly (two items numbered 4); nothing numbered is copied |
| The entry-only capability | No shipped county is entry-only. The kind, its checks, the strings S13 and S14 and the stale entry warning stay, so a county can fall back to it. Rows that need one use `entryOnlyFixture`. The on-screen entry-only card is not driven in a browser, because the shipped register has no such county (ticket 40 says so) |
| Withdrawn counties in the list | `countyChoices` keeps a withdrawn county so that a person who chooses it reads the notice and the sources. A ZIP that maps to it does the same |
| The ZIP table's freshness | It is reference data with its own source line and no 30 day rule. A `checkContent` problem for it cannot arise |

## Questions for the owner

This ticket is built on the defaults in it. The owner's answers are asked in the spec entry of 2026-12-03, as questions 2, 3, 5, 13, 14, 15, 16 and 17:

1. Is the ZIP table's date a reason for a yearly read, or only a new Census file? (2)
2. Is the research's read enough for the first showing, with the owner's browser read of 14 counties on 2026-12-03 and Lassen's hand read before launch? (3, 15)
3. Do the verifier's own words in a value stay as written, and do the eight phone rows get a neutral label or are they left out? (5, 17)
4. Are the two ZIP cuts right? (13)
5. Are the two address defaults right: Mariposa on `https`, Napa without its office-list link? (14)
6. Should Butte's other fax number be stored? Answered 2026-12-03: no. The number is the department-wide fax on a general page, and it stays off the card. (16) (16)

## Comments

- Done 2026-12-03: `vp run check` exit 0 on the working tree over cabad65 (882 unit tests in 47 files; export checks pass, first load 111,096 B gzip; Chromium 238 passed; WebKit 237 passed, 1 skipped; stamp check passed); matrix: CA1-CA19, ZP1-ZP12, CV1-CV14 all tested and passing, with four planted faults caught (tests were written after the generated data, not before); review: independent tier-2 review (reviewer agent, Opus 5.5), pass with fixes; both fixes applied: the validator now rejects a maintained county with no page, an entry-only county with no state-county-list link, and an empty way; open-and-confirm: Mariposa's https pages answer with the stored values; the stripped cdss-letter address returns the CDSS letter of May 14 2024; the Census file address loads; unverified: CV13's part about routes.ts holding no private isStale or STALE_AFTER_DAYS. They are absent by grep, but no test can read source text under the source-bans rules. An invalid route `checked` date now reads stale, not current, as ticket 17's isStale requires (no shipped record has one).
