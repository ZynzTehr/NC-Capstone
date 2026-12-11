# 21: Static assistance worksheet in the print layout

**What to build:** The blank assistance worksheet. A person opens it from the route chooser or from either of the two places, California (with or without a county chosen) and Somewhere else, before any field and with nothing typed, then prints it or copies it by hand and keeps working on paper. It is authored content in ticket 09's print layout: one record in the register, one sheet built from it, one preview. It adds no screen of fields, no proof form and no tracker. The worksheet is the same page whichever place it was opened from, because nothing about a place goes into it. This ticket also adds the worksheet offer to the screens that tickets 07 and 08 built, which shipped without it.

**Blocked by:** 08, 09, 17, 19, 20, 40

**Status:** done

**Phase:** 3

**Verify:** 2

**Claimed by:** claude@local, 2026-12-10

**Baseline:** 642e77698db06a660e38e20321f48a430c324619

**Decision references:** spec: Content register (the record fields, the freshness rule for a worksheet, the fixed-strings paragraph that names the worksheet's rows, the location choices), Sheets and print (one print layout, the footer, copy from the preview), Module layout (`content` exports the assistance worksheet, `sheets` returns a `SheetModel`), Action records (detailed proof and interview notes stay on paper), Testing Decisions (the AC12 row, the browser suite `assistance-worksheet`). PRD: FR01, FR05, AC12, the section "Start the official food assistance route" (every paragraph from "Paper users get official blank-form links" to "Food needed before benefits arrive"), the section "The week sheet and paper path" (the sentence on the assistance worksheet). `DESIGN.md`: Screens (Start food assistance, sketch w2, whose order puts the blank worksheet after the paper and other ways), Print, States (Stale content, After print). `.agents/rules/authored-content.md`: 1, 2, 4, 6, 7. `.agents/rules/product-invariants.md`: 5, 7. Ticket 07: the register schema, `route`, the fixed strings, `foodCanShow`. Ticket 08: the three route records, the print buttons, the food screen. Ticket 09: `SheetModel`, `SheetView`, the preview screen. Ticket 17: the `ContentRecord` union, the `switch` in `validateRegister`, `isStale` in `dates.ts`, `linkOf` and `sourceIndexOf` in `links.ts`. Tickets 17, 19 and 20: the records already in the register and the lists in `route-content.test.ts` that this ticket extends. Review finding F112.

**Changed 2026-12-03:** The owner took San Mateo County, Indiana and Second Harvest out of the build and replaced them with California-wide food assistance by ZIP code or county. The decision, the table that says how older wording is read, and the new tickets 39, 40 and 41 are in `spec.md`, Revised Plan, entry 2026-12-03. Read it first. Where this note and a row below disagree, this note wins, and a row is read through that table. A row that cannot be read that way stops the ticket, which asks the owner. This ticket changes as follows.

- The ticket waits for 40 as well, because the offer is placed on the California screen that ticket builds.
- On the California screen the offer sits directly after the result region (the county card, or the notice, or nothing) and before `Food needed before benefits arrive`. It shows with no ZIP and no county chosen, and needs no typing. Where this ticket says the offer sits directly after `Paper and other ways to apply`, that holds for the Somewhere else screen, whose order ticket 07 keeps.
- Clocks: the worksheet's own record is checked `2026-11-25`, so it is stale from `2026-12-26`. A stale California screen needs the clock `2027-01-03`, so row A12 uses that date and the worksheet's line reads `November 25 2026` as before.
- The rows that list the register's ids, the chooser's buttons, the screens the offer is checked on (A3, A10, A12) and the build-sheet inputs (S1) are rewritten in place above.
- Ticket 40 deletes `e2e/food-maintained.spec.ts` and replaces its rows with rows K1 to K41 of `e2e/food-california.spec.ts`. A row below that names `food-maintained.spec.ts` M1, M2, M5, M7, M13 or M15 is read as the row of `food-california` that lists the same thing: M1 is K1 (the chooser's buttons), M2 and M5 are the headings and buttons of the card in K3 and of the empty screen in K2, M7 is the button list of K3, and M13 is the stale screen of K18. This ticket edits those lists in `food-california`. A row with no matching K row is added to the K row of the same state, and the Done note says so.

- [x] The register holds one more kind of record: `ContentRecord` gains the member `WorksheetRecord`. The shipped register appends `assistance-worksheet` as its last record, so it holds 66, in this order: `california`, the 58 California counties, `somewhere-else`, `timing-request`, `hardship-request`, `card-guide`, `jpy8`, `release-pay`, `assistance-worksheet`. The new record matches The record section, value for value. It has id, version, owner, primary source, checked date, review status, applicability and tier.
- [x] No existing type, field, name or string of tickets 03, 07, 08 or 09 is renamed, removed or given a new meaning. The additions are in Target files.
- [x] `assistanceWorksheet(today, from)` and `assistanceWorksheetSheet(view, input)` have the signatures and follow the rules under Functions and The sheet.
- [x] The route chooser, the California screen (with or without a county chosen) and the Somewhere else screen offer the worksheet as The offer says, with nothing typed first. A stale or withdrawn route's food screen offers it too.
- [x] The preview of the worksheet opens with no amount, date, account or typing. It is built from no place: the model built after opening it from a county card, from the California screen with no county chosen, from Somewhere else and from the chooser is the same model, value for value.
- [x] The sheet has the sections, rows, columns and questions of The record, string for string. Each of the facts have, handed in, help needed, receipt held and agency accepted is its own column. The interview has three separate boxes. The notice's proof due date and the chosen check date are two separate rows, in two separate sections, each labelled as a different thing.
- [x] The sheet says it is optional and is not an official form, substitute proof, an eligibility decision or a confirmed appointment. Nowhere does it write submitted as accepted, and the banned-phrase test finds nothing in the record or the new strings.
- [x] The sheet holds no San Mateo, California or Indiana instruction, no address except the one USAGov directory address, and no digit in the record's text or in the offer's strings.
- [x] Write-in lines and blank boxes are at least 8mm high, rows and sections do not split across pages, and the footer carries the site address, the print date, `Versions: assistance-worksheet v1` and `Self-prepared and user-reported`.
- [x] The worksheet prints on 4 pages or fewer on Letter in Chromium. Row A6 asserts `expect(pages).toBeLessThanOrEqual(4)` and records the count as the annotation `pdf-pages`.
- [x] A worksheet whose checked date is more than 30 days old keeps all its text and shows the stale warning as the first block of the first section. A withdrawn worksheet is not offered anywhere and cannot be opened. The shipped register has no withdrawn record, so this is proved at unit level by row W7 and by reading the one line in `build`. The Done note says the withdrawn worksheet was not run in a browser.
- [x] Every existing assertion that this ticket makes untrue is changed as Changed tests lists, and no other expected value changes.
- [x] The named check passes: `vp run check` runs the unit files `src/packages/content/worksheet-content.test.ts`, `src/packages/sheets/assistance-worksheet.test.ts` and `src/ui/screens/preview/build-sheet.test.ts` (rows S1 to S3 added) and the browser suite `assistance-worksheet` (file `e2e/assistance-worksheet.spec.ts`), green under the privacy guard and the accessibility fixture, from Start to the worksheet with zero typing, from the entry-only route as well, with the sheet test under print media and the PDF `artifacts/assistance-worksheet/assistance-worksheet.pdf`.
- [x] Every row of the I/O and edge cases table has a test that ran and passed. Expected values are the literals the table gives, none is computed by the code under test, and none is edited to make a test pass.
- [x] Nothing in `src/packages/sheets/` imports React, a browser API, a clock, `app.config.ts` or anything under `src/ui/`. Nothing in `src/packages/content/` imports anything outside it.
- [x] This ticket adds no typed field, so it adds no seed to the seeded journey in `e2e/privacy-guard.spec.ts`.
- [x] The working name of the site appears in no file this ticket adds or changes.
- [x] One independent review of the diff is recorded in the ticket before it is marked done. The Done note lists the row ids each test file covers and the PDF page count.

## Target files

| File | Change |
|---|---|
| `src/packages/content/types.ts` | Adds `WorksheetPart`, `WorksheetSection`, `WorksheetRecord`, `WorksheetHead`, `WorksheetView`. `ContentRecord` gains `| WorksheetRecord` |
| `src/packages/content/records/assistance-worksheet.ts` | New. `assistanceWorksheetRecord` |
| `src/packages/content/register.ts` | Imports `assistanceWorksheetRecord` from `./records/assistance-worksheet.ts` and appends it as the last entry of the list |
| `src/packages/content/strings.ts` | Adds `staleWorksheetWarning`, `worksheetOfferHeading`, `worksheetOfferLine`, `printWorksheet` |
| `src/packages/content/routes.ts` | Adds `assistanceWorksheet`. It calls `isStale` from `dates.ts` and `sourceIndexOf` from `links.ts`, both ticket 17's |
| `src/packages/content/validate-register.ts` | Adds `case 'worksheet'` to the `switch` that ticket 17 created, and the private `hasEmptyWorksheetText` |
| `src/packages/content/index.ts` | No change needed beyond the existing `export *` lines. The new `records/assistance-worksheet.ts` is not re-exported: the register reaches it |
| `src/packages/sheets/assistance-worksheet.ts` | New. `assistanceWorksheetSheet` |
| `src/packages/sheets/index.ts` | Adds the line `export { assistanceWorksheetSheet } from './assistance-worksheet'` after the `routeCardSheet` line |
| `src/ui/parts/worksheet-offer.tsx` | New. `WorksheetOffer`. No new CSS file: it uses `controls.plain` from `src/ui/parts/controls.module.css` |
| `src/ui/screens/routes/routes.tsx` | Renders `WorksheetOffer` |
| `src/ui/screens/food/food.tsx` | Renders `WorksheetOffer` |
| `src/ui/screens/preview/build-sheet.ts` | Builds the kind `assistanceWorksheet` |
| `src/ui/screens/preview/build-sheet.test.ts` | Existing file. Rows S1 to S3 are added. No existing assertion changes |
| `src/ui/screens/preview/preview.tsx` | One screen-only line for this kind |
| `src/packages/content/worksheet-content.test.ts` | New. Rows W1 to W13. Content test files import `vite-plus/test` and paths inside the package only, with `.ts` extensions |
| `src/packages/sheets/assistance-worksheet.test.ts` | New. Rows H1 to H8. Sheet test files import `vite-plus/test`, `../content/index` and files inside `src/packages/sheets/` with no extension, as `route-card.test.ts` does |
| `src/packages/content/route-content.test.ts`, `e2e/food-maintained.spec.ts`, `e2e/food-entry-only.spec.ts` | Changed assertions, listed under Changed tests |
| `e2e/assistance-worksheet.spec.ts` | New. Rows A1 to A14. It imports `name` and `siteUrl` from `../app.config.ts` where it needs them and holds the working name as a literal nowhere |

No change to `memory.tsx`, `screens.ts`, `screen-ids.ts`, `types.ts` of `sheets` or `domain`: `SheetKind` already holds `assistanceWorksheet`, and the sheet is shown by the existing `sheet` screen. No new screen id.

## Types

Add to `src/packages/content/types.ts`. Existing lines stay as they are, except the `ContentRecord` line, which gains `| WorksheetRecord` and ends as the union line below. Place the new record types after the last record type already in the file, and the `WorksheetHead` and `WorksheetView` types after the last view type already in the file.

```ts
/** One authored part of the worksheet. A sheet block is made from it, one for one. A null table cell is a box to write in. */
export type WorksheetPart =
  | { kind: 'paragraph'; text: string }
  | { kind: 'rows'; rows: { label: string; hint: string | null }[] }
  | { kind: 'table'; caption: string; columns: string[]; rows: (string | null)[][] }
  | { kind: 'writeIn'; label: string; lines: number }
  | { kind: 'checklist'; items: string[] }
export type WorksheetSection = { id: string; heading: string; parts: WorksheetPart[] }

export type WorksheetRecord = RecordMeta & {
  kind: 'worksheet'
  title: string
  sections: WorksheetSection[]
}

export type ContentRecord =
  | RouteRecord
  | TimingTemplateRecord
  | HardshipRecord
  | CardGuideRecord
  | CardExampleRecord
  | WorksheetRecord

export type WorksheetHead = { id: string; version: number; title: string; checked: ContentDate; checkedLine: string }
export type WorksheetView = {
  head: WorksheetHead
  /** null when current. The stale warning when 31 or more days have passed. The text is kept either way. */
  warning: string | null
  sections: WorksheetSection[]
  /** The record's links, primary source first. */
  sourceIndex: OfficialLink[]
}
```

## Functions

```ts
// src/packages/content/routes.ts
export function assistanceWorksheet(today: ContentDate, from: Register = register): WorksheetView | null

// src/packages/sheets/assistance-worksheet.ts
export function assistanceWorksheetSheet(view: WorksheetView, input: { siteUrl: string; printDate: string }): SheetModel
```

`assistanceWorksheet`:

- It finds the first record of `from` with `kind` `worksheet` and id `assistance-worksheet`, narrowing the type with a type guard on `kind`. It returns null when there is none, or when it is withdrawn. It never returns a route record.
- Otherwise `head` is `{ id, version, title, checked, checkedLine }`, where `checkedLine` is the ticket 07 string `checkedLine` with `{date}` replaced by `longDate(checked)`. `sections` is the record's `sections` as they are. `sourceIndex` is `sourceIndexOf(record)` from `links.ts` (ticket 17): the primary source first, the rest in written order.
- `warning` is `staleWorksheetWarning` with `{date}` replaced by `longDate(checked)` when `isStale(record.checked, today)` (ticket 17's function in `dates.ts`), and null otherwise. Day 30 is current and day 31 is stale. A `today` before `checked` is current. This file holds no copy of the number 31.
- It takes `today` and the register and reads no clock.

`validateRegister`: ticket 17 wrote its structure, the shared checks and then a `switch (record.kind)`. This ticket adds `case 'worksheet'`. The case pushes, in this order, `tierStatusMismatch` by the shared rule and one `emptyText` when `hasEmptyWorksheetText` is true. A worksheet has no `linkMissing` and no `firstChannelNotOnline` check. `emptyText` is reported when the record has no section, or when its title, a link label, a section heading, a paragraph, a row label, a row hint that is not null, a table caption, a column, a table cell that is not null, a write-in label or a checklist item is empty after trimming. `checkContent` needs no change: it already reports `stale` and `checkedAfterToday` for any record.

`assistanceWorksheetSheet` builds one `SheetModel` and uses only block kinds that ticket 09 wrote:

- `kind` is `assistanceWorksheet`. `title` is `view.head.title`. `fictional` is false. `pages` is null.
- `footer` is `{ siteUrl: input.siteUrl, printDate: input.printDate, versions: [{ id: view.head.id, version: view.head.version }] }`. Ticket 09's `SheetView` prints it as `Versions: assistance-worksheet v1`.
- Every record section becomes one `SheetSection` with the same `id` and `heading`, `boxed` false and `copyByHand` false. Its blocks are its parts in order, each made like this: a `paragraph` part is a `paragraph` block; a `rows` part is one `fields` block with `heading` null and one row for each entry, with that label, that hint and the cell `{ kind: 'blank' }`; a `table` part is one `table` block with the same caption and columns, where each row has one cell for each entry, `{ kind: 'text', text }` for a string and `{ kind: 'blank' }` for null; a `writeIn` part is a `writeIn` block; a `checklist` part is a `checklist` block.
- When `view.warning` is not null, one `paragraph` block with the warning is put first in the blocks of the first section of the model. That is the first record section, or `sources` when the record has no section, a record that `validateRegister` reports and that never ships.
- One last section follows, id `sources`, heading `sourcesHeading` from ticket 07 (`Official sources`), `boxed` false and `copyByHand` false. Its blocks are a `paragraph` with `view.head.checkedLine`, then one `source` block for each entry of `view.sourceIndex`, with that entry's label and address.
- The file imports `sourcesHeading` and the types `WorksheetPart` and `WorksheetView` from `'../content/index'`, and `Block`, `Cell`, `SheetModel` and `SheetSection` from `'./types'`, with no file extension. It imports nothing from React, the browser, a clock, `app.config.ts` or `src/ui/`. The part-to-block step is a `switch` on the part's `kind` with one case for each of the five kinds, so a sixth kind is a compile error. `toPlainText` of the sheet is the empty string, because no section is `copyByHand`. Like the route cards, the worksheet is copied by hand from its preview.

Sheet identity:

| Sheet kind | Built by | `fictional` | Sections `copyByHand` | `Copy by hand instead` offered | Locks Day 1 on print |
|---|---|---|---|---|---|
| `assistanceWorksheet` | 21 | false | none | no | no |

The strip does not read FICTIONAL on this sheet even when an example is loaded, because it holds no session data.

## Fixed strings

Add to `strings.ts`, as exported constants. `{date}` is replaced as ticket 07 says.

| Constant | Text |
|---|---|
| `staleWorksheetWarning` | `This worksheet was last checked on {date}. That is more than 30 days ago. Check the official sources below for anything that has changed.` |
| `worksheetOfferHeading` | `A worksheet to keep by hand` |
| `worksheetOfferLine` | `Keep track of what a notice asks for, the help you ask for and when to check again. It is blank, optional and not an official form. Nothing is typed.` |
| `printWorksheet` | `Print the blank assistance worksheet` |

## The record

PRD source: every sentence of the paragraphs that begin "Paper users get official blank-form links", "The worksheet has space for", "Ready-made questions ask" and "Before using a trip", and the first part of FR05. The record carries no place name, so it is the same page for every place. The only address is the USAGov directory the national route already uses. The wording is drafted from the PRD and from nothing else. No fee, deadline, office, phone, channel or form name is written, and no string holds a digit.

```ts
// src/packages/content/records/assistance-worksheet.ts
import type { WorksheetRecord } from '../types.ts'

/** `count` rows of `cells` empty boxes. */
const boxes = (cells: number, count: number): null[][] =>
  Array.from({ length: count }, () => Array.from({ length: cells }, () => null))

export const assistanceWorksheetRecord: WorksheetRecord = {
  kind: 'worksheet',
  id: 'assistance-worksheet',
  version: 1,
  owner: 'project owner',
  primarySource: 'state-directory',
  links: [
    { id: 'state-directory', label: 'USAGov: state social services agencies', url: 'https://www.usa.gov/state-social-services' },
  ],
  checked: '2026-11-25',
  status: 'directoryEntry',
  applicability: { state: null, county: null, facility: null, program: null, channels: [] },
  tier: 'entryOnly',
  withdrawn: false,
  title: 'Blank assistance worksheet',
  sections: [
    {
      id: 'about',
      heading: 'About this worksheet',
      parts: [
        {
          kind: 'paragraph',
          text: 'Use this sheet to keep track of a food assistance application by hand. It is optional. It is not an official form, substitute proof, an eligibility decision or a confirmed appointment.',
        },
        {
          kind: 'paragraph',
          text: 'Submitted does not mean accepted. The agency decides eligibility and timing. This sheet asks for no name, case number or other identifying details. Add one by hand only if the agency needs it.',
        },
      ],
    },
    {
      id: 'dates',
      heading: 'Dates from my notice',
      parts: [
        { kind: 'paragraph', text: 'Copy these from the notice. Write not known for a date you do not have.' },
        {
          kind: 'rows',
          rows: [
            { label: 'Date I report that I filed', hint: 'As I report it' },
            { label: 'Date on the notice', hint: null },
            { label: 'Proof due date on the notice', hint: "Copied from the notice. This is the agency's date" },
          ],
        },
      ],
    },
    {
      id: 'items',
      heading: 'Items my notice asks for',
      parts: [
        {
          kind: 'paragraph',
          text: 'In each box write yes, no or not known. Each column is its own fact. Handed in is not accepted, and a request for help is not proof.',
        },
        {
          kind: 'table',
          caption: 'Requested items',
          columns: ['Item', 'Have it', 'Handed in', 'Need help', 'Receipt held', 'Agency accepted'],
          rows: boxes(6, 6),
        },
      ],
    },
    {
      id: 'unknowns',
      heading: 'Dates and receipts I do not have',
      parts: [
        {
          kind: 'paragraph',
          text: 'An unknown date, a missing receipt or no paystub does not stop you from writing down what you did. With no job or no wages, no paystub exists. Ask which evidence applies.',
        },
        { kind: 'writeIn', label: 'Dates I do not know, and receipts or items I do not have', lines: 3 },
      ],
    },
    {
      id: 'help',
      heading: 'Asking for help',
      parts: [
        { kind: 'paragraph', text: 'A request for help getting proof is a request. It is not proof.' },
        { kind: 'writeIn', label: 'What I asked for help with, who I asked, and when', lines: 3 },
        { kind: 'writeIn', label: 'The answer I received, and its date', lines: 3 },
      ],
    },
    {
      id: 'interview',
      heading: 'Interview',
      parts: [
        { kind: 'paragraph', text: 'Tick what you have been told. It is not a confirmed appointment.' },
        { kind: 'checklist', items: ['Interview not arranged', 'Interview requested', 'Interview scheduled'] },
        { kind: 'writeIn', label: 'What I was told about the interview, and who told me', lines: 1 },
      ],
    },
    {
      id: 'questions',
      heading: 'Questions to ask the agency',
      parts: [
        { kind: 'paragraph', text: 'Tick each question when you have asked it. Write the answer below.' },
        {
          kind: 'checklist',
          items: [
            'What other proof do you accept if I cannot get an item on my notice?',
            'How can I get help getting that proof?',
            'If I have no job or no wages, so there is no paystub, which evidence applies to me?',
            'Was my application screened for expedited handling? What was decided?',
            'How can I arrange an interview if I do not have a phone of my own?',
            'How can I receive notices if I do not have a phone of my own?',
          ],
        },
        { kind: 'writeIn', label: 'What I was told', lines: 3 },
      ],
    },
    {
      id: 'trip',
      heading: 'Before a trip',
      parts: [
        {
          kind: 'checklist',
          items: [
            'The exact service I need',
            'The opening hours',
            'Any holiday closures',
            'Copies to bring. I keep my originals',
            'How to follow up without a phone or another trip',
          ],
        },
        { kind: 'writeIn', label: 'What I found', lines: 1 },
      ],
    },
    {
      id: 'ways',
      heading: 'Ways to send proof or follow up',
      parts: [
        {
          kind: 'paragraph',
          text: 'This sheet does not say which of these your agency takes. Ask the agency. Write yes, no or not known in each box.',
        },
        {
          kind: 'table',
          caption: 'What each way needs',
          columns: ['Way', 'What it needs', 'I can use it'],
          rows: [
            ['Upload', 'A usable document file, and any portal access the agency requires', null],
            ['Fax', 'A fax machine I can reach, and a check of what it costs', null],
            ['Mail', 'The return envelope the agency supplied, or a confirmed verification address, and postage', null],
            ['Another visit', 'A way to travel, and an open service', null],
          ],
        },
      ],
    },
    {
      id: 'unresolved',
      heading: 'If I cannot use any of these',
      parts: [
        { kind: 'checklist', items: ['Access unresolved: I cannot use any of these ways yet'] },
        { kind: 'writeIn', label: 'What stands in the way', lines: 1 },
        {
          kind: 'paragraph',
          text: 'No answer is not a denial, a new application, a deadline extension or money received. Marking access unresolved does not promise a response or change your application or your money.',
        },
      ],
    },
    {
      id: 'check',
      heading: 'My next check',
      parts: [
        {
          kind: 'paragraph',
          text: 'The date below is a date I choose to look again. It is not an agency deadline and it is not the proof due date on the notice.',
        },
        { kind: 'rows', rows: [{ label: 'Date I chose to check again', hint: 'My own date' }] },
      ],
    },
  ],
}
```

How the worksheet reads on paper, in section order: About this worksheet; Dates from my notice; Items my notice asks for; Dates and receipts I do not have; Asking for help; Interview; Questions to ask the agency; Before a trip; Ways to send proof or follow up; If I cannot use any of these; My next check; Official sources.

Points the wording holds, so a reviewer can check them without reading every line:

- The reported filing date, the notice date and the proof due date are three rows of one block. The proof due date is labelled as the agency's date. The chosen check date is a different row, in the section `check`, labelled as the person's own date, and the paragraph above it says it is not an agency deadline and not the proof due date.
- The item table has separate columns for have, handed in, help needed, receipt held and agency accepted. The paragraph above it says each column is its own fact and that handed in is not accepted and a request for help is not proof. The boxes take yes, no or not known, so an unknown never has to be guessed.
- The interview has three separate boxes: not arranged, requested, scheduled. The paragraph says it is not a confirmed appointment.
- The six questions are the PRD's: what other proof the agency accepts, how to get help getting it, which evidence applies when no paystub exists, whether expedited screening occurred, and how to arrange an interview and how to receive notices without a personal phone. The follow-up question is the last trip check.
- The trip checks are the PRD's: the exact service, opening hours and holiday closures, copies to bring with originals kept, and how to follow up without a phone or another trip.
- The table of ways states what each way needs, as the PRD does, and says the sheet does not say which the agency takes. It claims nothing for any agency, so it holds no proof-return detail for any place.
- The section `unresolved` is the place to mark access unresolved. Its last paragraph says that no answer is not a denial, a new application, a deadline extension or money received, and that marking access unresolved promises no response and changes nothing.
- No row asks for a name, case number or any identifying detail, and the first section says so.

## The offer

One new part, `src/ui/parts/worksheet-offer.tsx`:

```tsx
// src/ui/parts/worksheet-offer.tsx
import type { ReactElement } from 'react'
import {
  assistanceWorksheet,
  printWorksheet,
  worksheetOfferHeading,
  worksheetOfferLine,
} from '../../packages/content/index'
import { useNavigate } from '../shell/shell'
import { todayLocal } from '../shell/today'
import controls from './controls.module.css'

export function WorksheetOffer(): ReactElement | null {
  const navigate = useNavigate()
  if (assistanceWorksheet(todayLocal()) === null) return null
  return (
    <section>
      <h2>{worksheetOfferHeading}</h2>
      <p>{worksheetOfferLine}</p>
      <button
        type="button"
        className={controls.plain}
        onClick={() => navigate('sheet', { sheet: { kind: 'assistanceWorksheet', ref: null } })}
      >
        {printWorksheet}
      </button>
    </section>
  )
}
```

- It returns null only when `assistanceWorksheet(todayLocal())` is null, that is, when the worksheet is withdrawn or missing. A stale worksheet is still offered.
- It renders no link, no field and no `ExternalLink`, so it has no print-or-copy line before it, and it adds no tab stop other than its one button.
- The button ignores the place: it sends `ref: null` from the chooser and from every place screen alike.

Where it sits:

- Route chooser (`routes.tsx`): `<WorksheetOffer />` after the `choices.map(...)` block and before `<h2>{releaseCardHeading}</h2>`.
- Food screen (`food.tsx`), for a `maintained` or `entryOnly` view: `<WorksheetOffer />` inside the `Steps` function, directly after the `others.length > 0` section (`Paper and other ways to apply`), or directly after the first-channel section when `others` is empty, and before the proof section, the `Before a trip` section and the food-now section, whichever of them the view has. This follows the order in `DESIGN.md`: apply online, paper and other ways, the blank worksheet.
- Food screen, for a `staleFallback` or `withdrawn` view: in the `Food` function, directly after the line `{result !== null && 'channels' in result ? <Steps result={result} /> : null}`, the line `{result !== null && !('channels' in result) ? <WorksheetOffer /> : null}`, so it follows the warning or notice and comes before the print buttons. A stale or withdrawn route still offers the worksheet, because the worksheet holds nothing local.
- No worksheet entry is added to the start screen or to the foot of the screens.

The screen `sheet` shows it as ticket 09's preview does, with ticket 09's Print control and neutral line, and with these changes to `preview.tsx` only: for a sheet whose `kind` is `assistanceWorksheet`, one more screen-only paragraph follows the line that tells what the printer gets. In `preview.tsx` a constant `COPY_BY_HAND_LINE = 'If you cannot print it, copy it by hand from this screen.'` is rendered as `{sheet.kind === 'assistanceWorksheet' ? <p>{COPY_BY_HAND_LINE}</p> : null}` directly after the `<p>` that holds `This is what the printer gets.` The preview has no `Copy by hand instead` button for this kind, because no section is `copyByHand`. After a print call the neutral line is ticket 09's `If nothing printed, your work is still here.`, which `preview.tsx` already picks for a sheet with no boxed section. The rule that decides whether a print fixes Day 1 is the `filled` value that tickets 17 and 19 left in `preview.tsx`: true for a week sheet or for a sheet with a section `changes` or `branches`. The worksheet has neither, so printing it, from the button or from the browser's menu, sends no command and sets no lock. This ticket does not change `filled`.

`build-sheet.ts`: in `build`, directly after the `blankWeekSheet` line and before the `weekSheet` branch, `if (subject.kind === 'assistanceWorksheet') { const view = assistanceWorksheet(input.printDate); return view === null ? null : assistanceWorksheetSheet(view, input) }`, with `assistanceWorksheet` added to the import from the content index and `assistanceWorksheetSheet` to the import from the sheets index. It ignores `subject.ref`, so the copy flag does not matter either, and `copyCanShow` is false for this kind because no section is `copyByHand`. `sheetCanShow` is therefore false when the worksheet is withdrawn, and the shell opens Start, as it does for a route that went stale. The `sheet` screen shows what `subject.sheet` holds at that moment: after Back and Forward it shows the sheet most recently asked for, and the worksheet is not remembered apart from it.

## Changed tests

These are the only existing assertions that change, and each changes because the register and the screens now hold the worksheet. The `route-content.test.ts` rows are written for the register after tickets 17, 19 and 20. No expected value from the PRD tables is touched.

| Where | Change |
|---|---|
| `route-content.test.ts` RG1 (extended) | The ids list gains `'assistance-worksheet'` as its last entry, so it is `[...californiaIds, 'somewhere-else', 'timing-request', 'hardship-request', 'card-guide', 'jpy8', 'release-pay', 'assistance-worksheet']`, 66 ids. In the loop, `tier` is `entryOnly` and `status` is `directoryEntry` for `assistance-worksheet`, as for the entry-only records already listed. The list of primary sources gains `state-directory` as its last entry |
| `route-content.test.ts` RG9 (extended) | The list of addresses RG9 reads gains one more `ADDRESS_DIRECTORY`. The list then has 10 entries and `new Set(addresses).size` is 9. The count is worked from the register: the records that are not `california` and not a county hold `ADDRESS_FOOD` and `ADDRESS_DIRECTORY` (2 entries, 2 distinct); ticket 19's record adds 2 new addresses (4 entries, 4 distinct); ticket 20's three records add 5 new (9 entries, 9 distinct); the worksheet adds one entry that repeats `ADDRESS_DIRECTORY` (10 entries, 9 distinct). Ticket 17's record holds no outside link and adds none. The addresses of `california` and the counties are read by ticket 39's rows, not here |
| `route-content.test.ts` RG11 (extended) | `ids` gains `'assistance-worksheet'` as its 66th entry. `checkContent('2026-12-26')` returns seven `stale` problems in register order (`somewhere-else`, `timing-request`, `hardship-request`, `card-guide`, `jpy8`, `release-pay`, `assistance-worksheet`), the last with `daysOld` 31; the 59 California records are 23 days old and are not stale. `checkContent('2026-11-20')` returns 66 `checkedAfterToday` problems. `checkContent('2026-12-25')` is still empty. The planted withdrawn route line is unchanged |
| `food-maintained.spec.ts` M15 | Removed and replaced by rows A3 and A12 below, because it says no food screen offers a worksheet |
| `food-maintained.spec.ts` M1 | `main button` reads `[SM_PLACE, IN_PLACE, 'Somewhere else', 'Print the blank assistance worksheet', 'Back to start']` |
| `food-maintained.spec.ts` M2 | The `main.locator('h2')` list is `Apply on the official website`, `Paper and other ways to apply`, `A worksheet to keep by hand`, `If the county asks for proof`, `Before a trip`, `Food needed before benefits arrive`, `Official sources`. The `main.locator('button')` list is `Print the blank assistance worksheet`, `Print this route card`, `Print the food checklist`, `Choose a different place` |
| `food-maintained.spec.ts` M5 | The `main.locator('h2')` list is `Apply on the official website`, `Paper and other ways to apply`, `A worksheet to keep by hand`, `Before a trip`, `Food needed before benefits arrive`, `Official sources` |
| `food-maintained.spec.ts` M7 | The `main.locator('button')` list is `Print the blank assistance worksheet`, `Print this route card`, `Print the food checklist`, `Choose a different place` |
| `food-maintained.spec.ts` M13 | The `main.locator('h2')` list is `A worksheet to keep by hand`, `Official sources`. The stale screen's other expectations, including that it has no link and no checklist button, stand |
| `food-entry-only.spec.ts` F2 | `main button` reads `['California · CalFresh', 'Somewhere else', 'Print the blank assistance worksheet', 'Back to start']` |
| `food-entry-only.spec.ts` F3 | The `main.locator('h2')` list is `Find the official starting point`, `A worksheet to keep by hand`, `Food needed before benefits arrive`, `Official sources`. The line that expects no text matching `/worksheet/i` is removed. The screen's other expectations stand |

Rows that stay true and are not edited: `route-content.test.ts` RG2 (`routes('2026-12-03')` still lists two choices, because the worksheet is not a route), RG5, RG6 and RG7 (and RG10, which skips the worksheet's non-text keys as W5 does); `banned-phrases.test.ts` B15, which now also walks the worksheet record and the four new strings; `route-card.test.ts` and `scripts/fallback-notice.test.ts`, which read only `links` and `checked`, fields both record kinds hold.

## I/O and edge cases

Unit rows W1 to W13, H1 to H8 and S1 to S3 call the package with `today` `2026-12-02` unless a row says otherwise. Rows S1 to S3 set the device date with `vi.setSystemTime(new Date('2026-12-02T12:00:00'))`, as the existing rows of `build-sheet.test.ts` do. Sheet rows pass `input` `{ siteUrl: 'site.invalid', printDate: '2026-12-02' }`, written with no scheme because ticket 02's ban B38 forbids a written `https:` address under `src/` outside `src/packages/content/`. Rows A1 to A14 run on the sealed export, under the privacy guard and the accessibility fixture, at 360 by 740 with the clock fixed at 2026-12-02 (`page.clock.setFixedTime(new Date('2026-12-02T12:00:00'))`) and `window.print` stubbed to count its calls, unless the row says otherwise. The spec carries its own `stubPrint`, `pressTab` (`Alt+Tab` in WebKit, `Tab` elsewhere) and `tabTo` (up to 60 presses), written as in `e2e/food-maintained.spec.ts`. "Tab stops of `main`" means: with a heading focused, press Tab until focus leaves `main`, and write down for each stop the `aria-label` of the focused element when it has one, otherwise its trimmed text. Rows A1 to A3, A12 and A13 use the keyboard only. Rows A1, A3 and A12 call `a11y.check` with the labels they name. Every other row calls `a11y.notApplicable` with a reason that names a row that checks the same screen. No row holds a money figure: the worksheet shows none, so row H8 asserts that no cell or line matches `/\$\d/`.

Planted records in rows W7 to W9 are copies of `assistanceWorksheetRecord` with one field changed, passed as the register argument.

| Row | Input or state | Expected outcome |
|---|---|---|
| W1 | `assistanceWorksheet('2026-12-02')` | Not null. `head` is `{ id: 'assistance-worksheet', version: 1, title: 'Blank assistance worksheet', checked: '2026-11-25', checkedLine: 'Official sources checked November 25 2026.' }`. `warning` is null. The section ids are the eleven `about`, `dates`, `items`, `unknowns`, `help`, `interview`, `questions`, `trip`, `ways`, `unresolved`, `check`, in that order. `sourceIndex` is the one link `state-directory` with address `https://www.usa.gov/state-social-services` |
| W2 | `assistanceWorksheet('2026-12-25')`, then `'2026-12-26'` | Day 30: `warning` null. Day 31: `warning` is `This worksheet was last checked on November 25 2026. That is more than 30 days ago. Check the official sources below for anything that has changed.` and `sections` is deeply equal to the day 30 sections, so no text is lost |
| W3 | `assistanceWorksheet('2026-11-20')` | `warning` null, because a date before the checked date is current |
| W4 | The shipped register | `validateRegister()` is empty. `register.map(id)` is `[...californiaIds, 'somewhere-else', 'timing-request', 'hardship-request', 'card-guide', 'jpy8', 'release-pay', 'assistance-worksheet']`. The worksheet record has version 1, owner `project owner`, checked `2026-11-25`, status `directoryEntry`, tier `entryOnly`, withdrawn false and primary source `state-directory` |
| W5 | Every string of the worksheet record, found by a small walk in the test file that skips the keys `id`, `url`, `kind`, `checked`, `owner`, `primarySource`, `status` and `tier` | None holds a digit. None holds, without regard to case, `San Mateo`, `smcgov`, `CalFresh`, `BenefitsCal`, `Second Harvest`, `shfb`, `California`, `Indiana`, `in.gov`, `DFR`, `Benefits Portal`, `eligible` or `approved`. The only address in the record is the one in W1 |
| W6 | The strings W5 collects, the four new constants of W13 and the preview line `If you cannot print it, copy it by hand from this screen.` | `findBannedPhrases` from `./banned-phrases.ts` returns an empty list for each. The line `Submitted does not mean accepted.` is allowed by the negation rule, and no string writes submitted as accepted |
| W7 | A planted record with a withdrawn mark | `assistanceWorksheet('2026-12-02', [planted])` is null. A register with no worksheet record gives null too |
| W8 | A planted record with a section whose paragraph is `   `, then one with `sections: []`, then one with a table cell that is a blank string, then one with a checklist item `''` | Each gives exactly one `emptyText` problem for `assistance-worksheet` |
| W9 | A planted record with `tier: 'maintainedGuide'` and the status `directoryEntry`, then one with `primarySource: 'nope'`, then one with a link address `http://x.example` | `tierStatusMismatch`, `primarySourceMissing` and `badUrl`, one each. A planted worksheet with `tier: 'maintainedGuide'` and status `currentGuidance` gives no problem, and no `firstChannelNotOnline` |
| W10 | `routes('2026-12-03')` and `route('assistance-worksheet', '2026-12-03')` | Two choices, `california` and `somewhere-else`, none for the worksheet. `route` is null for the worksheet id |
| W11 | The shipped register's version of the table in section `items` | The caption is `Requested items`. The columns are `Item`, `Have it`, `Handed in`, `Need help`, `Receipt held`, `Agency accepted`. There are 6 rows of 6 cells, all null |
| W12 | The shipped register's questions | The checklist in section `questions` has exactly the six questions of The record, in that order. The checklist in section `interview` has `Interview not arranged`, `Interview requested`, `Interview scheduled` |
| W13 | The exports of `src/packages/content/index.ts` | The names `assistanceWorksheet`, `staleWorksheetWarning`, `worksheetOfferHeading`, `worksheetOfferLine` and `printWorksheet` are exported, and `assistanceWorksheetRecord` is not. `worksheetOfferHeading` is `A worksheet to keep by hand`, `worksheetOfferLine` is `Keep track of what a notice asks for, the help you ask for and when to check again. It is blank, optional and not an official form. Nothing is typed.` and `printWorksheet` is `Print the blank assistance worksheet` |
| H1 | `assistanceWorksheetSheet(assistanceWorksheet('2026-12-02'), input)` | `kind` `assistanceWorksheet`, `title` `Blank assistance worksheet`, `fictional` false, `pages` null. The footer is `{ siteUrl: 'site.invalid', printDate: '2026-12-02', versions: [{ id: 'assistance-worksheet', version: 1 }] }`. The twelve section ids in order are the eleven of W1 and then `sources`. Every section has `boxed` false and `copyByHand` false |
| H2 | The `dates` section | One `paragraph` and one `fields` block with a null heading and three rows, labelled `Date I report that I filed` (hint `As I report it`), `Date on the notice` (hint null) and `Proof due date on the notice` (hint `Copied from the notice. This is the agency's date`). Every cell is `{ kind: 'blank' }` |
| H3 | The `items` section | One paragraph and one `table` block, caption `Requested items`, six columns as in W11, six rows of six `{ kind: 'blank' }` cells. The `ways` section's table has the caption `What each way needs`, the columns `Way`, `What it needs`, `I can use it`, and four rows: `Upload`, `Fax`, `Mail` and `Another visit`, each with a text second cell and a blank third cell |
| H4 | The `interview`, `questions`, `trip` and `unresolved` sections | Each checklist block holds the items of The record. The write-in line counts are: `unknowns` 3, `help` 3 and 3, `interview` 1, `questions` 3, `trip` 1, `unresolved` 1. The `help` section's write-in labels are `What I asked for help with, who I asked, and when` and `The answer I received, and its date` |
| H5 | The `check` section | Its `fields` block has one row, `Date I chose to check again` with the hint `My own date`. The paragraph above it holds `not an agency deadline` and `not the proof due date on the notice`. No other section holds the label `Date I chose to check again`, and only the `dates` section holds `Proof due date on the notice` as a row label |
| H6 | The `sources` section | A paragraph `Official sources checked November 25 2026.` then one `source` block with the label `USAGov: state social services agencies` and the address `https://www.usa.gov/state-social-services` taken from the register, not written in the test |
| H7 | A view with a warning, from `assistanceWorksheet('2026-12-26')` | The first block of the first section is a paragraph holding the stale warning. Every other block is equal to the current model's. The model has no other difference |
| H8 | The model of H1 and `toPlainText` | `toPlainText(sheet)` is the empty string. No string in the model matches `/\$\d/`. No string in the model holds a digit, except the footer's `printDate` and the first paragraph of the `sources` section (`Official sources checked November 25 2026.`). The only `source` block is the one of H6, so the model holds no other address |
| S1 | In `build-sheet.test.ts`, `buildSheet({ kind: 'assistanceWorksheet', ref }, emptySession)` for `ref` null, `'ca-san-mateo'`, `'california'` and `'somewhere-else'` | Each returns a model whose `kind` is `assistanceWorksheet`. The four models are deeply equal, so the worksheet is built from no place. The call with `copy` true gives the same model |
| S2 | `sheetCanShow` and `copyCanShow` for `{ kind: 'assistanceWorksheet', ref: null }`, with the date `2026-12-02` and then `2026-12-26` | `sheetCanShow` is true on both dates, because a stale worksheet is still shown. `copyCanShow` is false on both, because no section is copied by hand |
| S3 | `buildSheet` with the date `2026-12-26` for the worksheet subject | The first block of the first section is a paragraph that holds `This worksheet was last checked on November 25 2026.`. The blocks after it are the blocks of the first section of S1's model, in order. Every other section equals the section of S1's model with the same id. The footer's `printDate` is `2026-12-26` and the rest of the footer equals S1's |
| A1 | Keyboard only. Start, Tab to `Start food assistance` and Enter, Tab to `Somewhere else` and Enter, Tab to `Print the blank assistance worksheet` and Enter | Three Enter presses open the preview. The `enter` screen is never shown and nothing is typed. The level 1 heading `Blank assistance worksheet` has focus and the page title is `Sheet preview - ${name}`. `page.url()` is `http://127.0.0.1:4173/`. `history.state` equals `{ app: true, screen: 'sheet', load: expect.stringMatching(/^[0-9a-f]{16}$/) }`. `localStorage.length + sessionStorage.length + document.cookie.length` is 0. `main` holds no `input`, `select` or `textarea`. `a11y.check('sheet/empty')` passes |
| A2 | Keyboard only. Start, Tab to `Start food assistance` and Enter, then on the chooser Tab to `Print the blank assistance worksheet` and Enter. The sheet's text is read. Then `page.goBack()`, Tab to `Somewhere else` and Enter, Tab to `Print the blank assistance worksheet` and Enter, and the sheet's text is read again | The first preview opens before any place is chosen, with focus on the heading `Blank assistance worksheet`. The sheet's text read the second time (the sheet is the element that holds `[data-sheet-strip]`, as `sheetOf` in `food-maintained.spec.ts`) is equal to the first, character for character |
| A3 | Keyboard only. The chooser, then the California screen with nothing chosen, the California screen with `San Mateo County` chosen in `Choose my county instead`, and the Somewhere else screen, each reached from the chooser, with `Choose a different place` to return | Each of the four screens shows the second-level heading `A worksheet to keep by hand`, the line `Keep track of what a notice asks for, the help you ask for and when to check again. It is blank, optional and not an official form. Nothing is typed.` and the button `Print the blank assistance worksheet`. None has an `input`, `select` or `textarea` inside the worksheet offer. The two California screens also hold the ZIP box and the county list, which the offer does not need. The order of the headings on each food screen is the list under Changed tests (M2, M5, F3). Tab stops of `main`, the heading being focused: the chooser `California · CalFresh`, `Somewhere else`, `Print the blank assistance worksheet`, `Back to start`; the Somewhere else screen `Open the official state agency directory (opens the official site in a new tab)`, `Print the blank assistance worksheet`, `Open USAGov emergency food help (opens the official site in a new tab)`, `Print this route card`, `Print the food checklist`, `Choose a different place`. `a11y.check('routes/filled')` passes on the chooser and `a11y.check('food/filled')` on the California screen with `San Mateo County` chosen |
| A4 | The preview of A1 at 360px | The `[data-sheet-section] > h2` texts are, in order, `About this worksheet`, `Dates from my notice`, `Items my notice asks for`, `Dates and receipts I do not have`, `Asking for help`, `Interview`, `Questions to ask the agency`, `Before a trip`, `Ways to send proof or follow up`, `If I cannot use any of these`, `My next check` and `Official sources`. The table `Requested items` has the six column headers of W11 and 6 body rows. The table `What each way needs` has 4 body rows whose first cells are `Upload`, `Fax`, `Mail` and `Another visit`. The sentences `It is optional.` and `It is not an official form, substitute proof, an eligibility decision or a confirmed appointment.` are on the sheet. The screen has the line `If you cannot print it, copy it by hand from this screen.` and no `Copy by hand instead` button. The sheet's text holds none of `San Mateo`, `CalFresh`, `California`, `Indiana`, `DFR`, `BenefitsCal` or `Second Harvest` |
| A5 | The preview of A1 under print media (`page.emulateMedia({ media: 'print' })`) | `[data-sheet-strip]` has the text `${name} · Blank assistance worksheet` and no `FICTIONAL`. `[data-sheet-footer]` holds `siteUrl` from `app.config.ts`, `Print date: 2026-12-02`, `Versions: assistance-worksheet v1` and `Self-prepared and user-reported`. Every `[data-sheet-section]` and every `[data-sheet-row]` has the computed `break-inside` value `avoid`. There are 44 elements `[data-sheet-blank]` (3 in the dates, 36 in the items table, 4 in the ways table, 1 in the check section) and 15 elements `div[data-sheet-row]:empty` (the write-in lines: 3, 3, 3, 1, 3, 1 and 1), and each is at least 30px high, which is 8mm. The sheet's elements are all `rgb(0, 0, 0)` and the backgrounds are transparent or white. The sheet holds no `a`, `img`, `svg` or `canvas` element, and no own text under 16px |
| A6 | The preview of A1 in Chromium, `page.pdf({ format: 'Letter', preferCSSPageSize: true })`. Skipped in WebKit with `test.skip(browserName !== 'chromium', 'page.pdf is Chromium only')` | The file `artifacts/assistance-worksheet/assistance-worksheet.pdf` is written (the folder is created with `mkdirSync(..., { recursive: true })`) and is not empty. The page count, read as `pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length`, passes `expect(pages).toBeLessThanOrEqual(4)`, and the count is pushed as the annotation `pdf-pages` |
| A7 | A missing-proof, no-phone case, filled by hand, read from the sheet | Each of the 6 item rows has 6 blank cells: one for the item and five for have it, handed in, need help, receipt held and agency accepted, each under its own column header. The interview has three separate checklist items. The `dates` section has one row for the filing date, one for the notice date and one for the proof due date. The section `My next check` is separate and holds only the check date row. The six questions are on the sheet, including `If I have no job or no wages, so there is no paystub, which evidence applies to me?`. The page has no `input`, `textarea` or `select` |
| A8 | Unknown dates, a missing receipt, no paystub | The sheet says `Copy these from the notice. Write not known for a date you do not have.` and `An unknown date, a missing receipt or no paystub does not stop you from writing down what you did.` and holds the write-in `Dates I do not know, and receipts or items I do not have`. It says `A request for help getting proof is a request. It is not proof.` No element of the sheet has the attribute `required` or `aria-required` |
| A9 | No follow-up way is usable | The section `If I cannot use any of these` holds the checklist item `Access unresolved: I cannot use any of these ways yet`, the write-in `What stands in the way` and the paragraph `No answer is not a denial, a new application, a deadline extension or money received. Marking access unresolved does not promise a response or change your application or your money.` Row W6 is the check that no string promises a reply, a deadline or money |
| A10 | The California screen with `Inyo County` chosen, then the worksheet from it | The worksheet opened from it has a sheet text equal to the text of the worksheet opened from Somewhere else. That text holds none of `Inyo`, `CalFresh`, `BenefitsCal` or `cafoodbanks`, and the only address it holds is `https://www.usa.gov/state-social-services`. The `ways` section says `This sheet does not say which of these your agency takes. Ask the agency. Write yes, no or not known in each box.` |
| A11 | Print cancelled and no lock, run twice, once with the counting stub and once with `stubPrint(page, true)`, which throws. In each run: load Dana's example (`Try a fictional example`, `Load Dana's example`), `Back to start`, `Start food assistance`, `Somewhere else`, `Print the blank assistance worksheet`, `Print this sheet`, then `window.dispatchEvent(new Event('beforeprint'))`, then `Back to start` and `Work on my money` | The stub was called once, and a `beforeprint` event does not call it. The status line reads `If nothing printed, your work is still here.` The preview is still on screen with the whole sheet, the sheet's strip does not hold `FICTIONAL`, and no level 1 heading says `something went wrong`. No text matches `/printed successfully|has been printed|was printed/i`. On the entry screen the field `Day 1: the day I counted this money` is shown and the text `These dates are fixed because a sheet was printed with them.` is not, so no lock was set |
| A12 | The clock fixed at 2027-01-03 (`new Date('2027-01-03T12:00:00')`). Keyboard only: the worksheet from Somewhere else, then the stale California screen with `San Mateo County` chosen | The first block under the sheet heading `About this worksheet` is the paragraph `This worksheet was last checked on November 25 2026. That is more than 30 days ago. Check the official sources below for anything that has changed.` Every other block of the sheet is as in A4. `a11y.check('sheet/stale')` passes. On the stale California screen the worksheet offer is shown after the stale warnings, and ticket 40's row K18 gives the rest of the screen, and `a11y.check('food/stale')` passes |
| A13 | Keyboard only, at 360px. The preview opened as in A1, the heading focused | Tab stops of `main`: `Print this sheet`, `Back to start`, `Requested items`, `What each way needs`, then focus leaves `main`. The last two are the labelled, scrollable table regions. `document.documentElement.scrollWidth` is not larger than `document.documentElement.clientWidth`, so the page has no sideways scroll. Enter on `Back to start` shows Start with its heading focused |
| A14 | Back, Forward and a reload. The preview opened as in A1 with `window.mark` set to `still here`, and a listener on `request` | `page.goBack()` shows the Somewhere else food screen with the level 1 heading `Start food assistance` focused. `page.goForward()` shows the preview with the heading `Blank assistance worksheet` focused, `window.mark` still `still here` and no request recorded. `page.reload()` shows Start. A forward step after the reload shows Start, as in ticket 09's P11. `localStorage.length + sessionStorage.length + document.cookie.length` is 0 |

The privacy guard, which wraps every browser row, fails a row that makes a request other than a same-origin static GET, so no row repeats that check. The withdrawn worksheet needs a register that a build does not ship, so no browser row covers it. Unit row W7 proves that `assistanceWorksheet` returns null for it. The rule in `build` that returns null for a null view, and so makes `sheetCanShow` false, is one line and is read in the review. Ticket 29's suite `stale-and-withdrawn` proves the withdrawn worksheet in a browser, on its second export, which withdraws `assistance-worksheet`. The Done note of this ticket records that none was run here.

## The paper walkthrough for the owner (acceptance check 12)

The owner does this on a printed copy, once, at Gate 3, and ticket 34 records the result. It uses a made-up case: a person who applied, has a notice asking for a paystub and a photo identification copy, has no job and no wages, and has no phone of their own.

1. Open the worksheet from Start through Start food assistance, from each of the two places, California (once with no county chosen and once with a county chosen) and Somewhere else, without typing anything. Print it.
2. Fill in the dates: make up a filing date, write `not known` for the notice date, and copy a made-up proof due date.
3. On the item rows write the paystub as: have it no, handed in no, need help yes, receipt held no, agency accepted not known. Write the identification copy as: have it yes, handed in yes, need help no, receipt held yes, agency accepted not known.
4. Tick the question about which evidence applies when no paystub exists, and the two phone questions. Write a made-up answer.
5. Tick `Interview requested`. Then tick another box and see that the three interview boxes can be told apart.
6. In the table of ways write `no` for upload, fax and mail and `not known` for another visit, tick `Access unresolved`, and write what stands in the way.
7. Write a next check date of your own choice and see that it sits apart from the proof due date.

Record: whether every fact had its own box, whether any line was too small to write on, whether any wording read as a promise or as a claim that the agency accepted anything, whether the sheet printed on 4 pages or fewer with nothing split, and how long it took. Any wording the owner wants changed is changed in the record and the version rises to 2.

## Readings

| Reading | Default taken |
|---|---|
| Blocked by | `08, 09, 17, 19, 20`. 08 and 09 are the route records, print layout and preview this ticket builds on. 17 wrote the pieces this ticket calls or extends: the `ContentRecord` union, the `switch` in `validateRegister`, `isStale` in `dates.ts` and `sourceIndexOf` in `links.ts`. 19 and 20 append records to the register, so the lists, counts and address totals of `route-content.test.ts` rows R1, R2, R10 and C13 are written for the register after them |
| Register counts after this ticket | 66 records, and for the records that are neither `california` nor a county, 10 address entries on 9 distinct addresses. Ticket 17's record holds no outside link, ticket 19's holds two, ticket 20's three hold five, and the worksheet repeats the state directory address. The implementer re-counts from the register and writes the Done note if the count differs |
| The record id, kind and primary source | Id `assistance-worksheet`, kind `worksheet`. The primary source is `state-directory`, the USAGov directory the national route already uses, because the PRD gives the worksheet no source of its own and a record needs one in its links |
| Tier and status | `entryOnly` and `directoryEntry`: the worksheet offers nothing local, as the spec says of a worksheet that goes stale. The pairing check holds, and the first-channel check applies to routes only |
| The worksheet is one page for every place | It is built from no route and opened with `ref` null. This is how the sheet carries no San Mateo, California or Indiana text |
| The offer is also on the route chooser | Yes, because the PRD says every route offers it and a person may want it before choosing a place. The `DESIGN.md` order puts it after the paper and other ways on a place screen |
| A stale or withdrawn route's food screen still offers the worksheet | Yes, after the warning or notice. The worksheet depends on no route |
| A withdrawn worksheet | Not offered and cannot be opened. A stale one is opened and carries the warning |
| The stale warning wording | A new string, `staleWorksheetWarning`, because the entry-only warning speaks of links only |
| Copy by hand | From the preview, as for a route card, with one screen-only line saying so. No section is `copyByHand` and the worksheet adds nothing to the copy screen |
| What "no place-specific proof-return detail" means for a worksheet that lists what each follow-up way needs | The needs of upload, fax, mail and another visit are the PRD's general list and are printed for every place with a line that the sheet does not say which an agency takes. No place, office, address, deadline or accepted channel is named |
| Marks in the item table | Boxes to write yes, no or not known, not tick boxes, so that unknown is a mark and every fact has its own column |
| Number of item rows | 6, so that the sheet keeps to 4 pages |
| Page cap | 4 pages on Letter in Chromium, asserted as 4 or fewer. The record of this ticket was built in a throwaway copy of the app and printed on exactly 4 pages, with almost no room left, so a longer line or one more section would give 5. If the real PDF has more than 4, cut in this order and no other, stopping at the first cut that brings it to 4: the section `check`'s paragraph to its first sentence, then the items table to 5 rows, then the write-in of `trip`. Each cut also changes the rows that count what it removed (W11, H3, H4, A4, A5, A7), and those rows are changed in the same commit. The Done note names the cuts made |
| Question wording | Drafted from the PRD's list, written in the person's voice. The question on expedited handling asks what was decided and promises nothing |
| The sheet asks for no identifying details | It says so and says to add one by hand only if the agency needs it, as the PRD says identifying details are handwritten only when needed |
| The record and the offer have no digit | The record's text and the offer's three strings hold no digit, as ticket 08 holds route text, so that no deadline or phone can enter by accident. The stale warning holds the digits `30`, as the two existing stale warnings do |
| The offer's wording | The heading `A worksheet to keep by hand`, the line and the button `Print the blank assistance worksheet` are new, written in the person's voice. The line says what the sheet is for, that it is blank, optional and not an official form, and that nothing is typed. It promises nothing |
| The offer is a button, placed inside the food screen's steps | A `plain` button that opens the preview, not a link, and not on Start or in the foot of the screens, because the PRD asks for it on every route and the `DESIGN.md` order puts it after the paper and other ways |
| The screen-only line on the preview | `If you cannot print it, copy it by hand from this screen.` is new. It sits after the line `This is what the printer gets. The sheet prints whole.` and shows for this sheet only |
| Section headings, row hints, column names and the sheet title | Drafted from the PRD's words and written in the person's voice: the title `Blank assistance worksheet`, the twelve headings, the row labels and hints, the column names `Item`, `Have it`, `Handed in`, `Need help`, `Receipt held` and `Agency accepted`, and the table of ways. The owner reads them at Gate 3 and changes them in the record, and the version then rises to 2 |
| Write-in lines and item rows | Write-in lines: 3 for dates and receipts I do not have, 3 and 3 for the help request and the answer, 1 for the interview, 3 for what I was told, 1 for the trip, 1 for what stands in the way. The first cell of an item row is a blank box for the item's name |
| The stale worksheet's warning | One paragraph put first in the first section, so it prints on the first page. The text is kept whole |
| Where the new browser rows check accessibility | The sheet uses the existing labels `sheet/empty` and `sheet/stale`, and the screens use `routes/filled`, `food/outside-link` and `food/stale`, because the fixture accepts only a screen id and a state from its closed lists |

## Comments

None yet.

- Deferred 2026-12-03: the owner cut this ticket for now to reach the Dec 10 end ("approved, the cut and record leave as unverified for now. we'll go back to it after we're done with this."). Its acceptance check reads unverified at Gate 3 until it is built.
- Done 2026-12-10: Commit `4ccded2`. Review: PASS (independent Tier 2 review `bb72a9da`, 0 blockers; tightened A11 to assert 12 `[data-sheet-section]` elements before full check). Full `vp run check` passed 9/9: lint 735 formatted / 669 files clean; unit 208 files / 3,664 passed (4 skipped, 1 todo); first-load 334,320 B gzip (limit 335,000 B, 32 export files clean, a11y coverage verified); Chromium 1,549 passed (7 skipped); WebKit 1,511 passed (45 skipped).
  - Row coverage: `src/packages/content/worksheet-content.test.ts` (W1–W13), `src/packages/sheets/assistance-worksheet.test.ts` (H1–H8), `src/ui/screens/preview/build-sheet.test.ts` (S1–S3), `e2e/assistance-worksheet.spec.ts` (A1–A14). Updated existing assertions in `route-content.test.ts` (RG1, RG9), `credit-content.test.ts` (CC1), `hardship-content.test.ts` (M13), `card-evidence.test.ts` (V4), `recheck.test.ts` (`OWNER_READ_OPEN`), `scripts/removed-places.test.ts` (`ASSERTS_ABSENCE` allowlist for absence checks), `e2e/food-entry-only.spec.ts` (F2, F3), and `e2e/food-california.spec.ts` (K1, K2, K23 tab order, K29 Somewhere else button list; K18 had no heading/button list so stayed unchanged, with A3/A12 covering the stale/offer checks replacing M15).
  - PDF page count: `artifacts/assistance-worksheet/assistance-worksheet.pdf` printed on **4 pages** (103,957 bytes, `<= 4` cap, zero cuts made).
  - Adaptations to current repo state: shipped register now holds 73 records (including `calfresh-limits` from ticket 42 and 6 credit records from ticket 57) and RG9 holds 12 non-California/non-county address entries across 11 distinct addresses; Somewhere else tab stops in A3 include `Record what happened` from ticket 25; A12 uses `firstStaleDay('california')` (`2027-01-09`) because `california` was re-checked on `2026-12-09` (worksheet warning still reads `November 25 2026`).
  - Unverified / held: withdrawn worksheet was not run in a browser here (proved at unit level in W7 and by inspection of `build-sheet.ts` and `WorksheetOffer`; browser verification on the second export lands in ticket 29); `assistance-worksheet` keeps `checked: '2026-11-25'` pending owner ticket 32 source read; owner paper walkthrough (AC12) runs at Gate 3.
