# 08: San Mateo and Indiana cards

**What to build:** The two maintained food assistance routes. A person who picks San Mateo County sees the ways the county lists to apply for CalFresh: online, by mail, by phone, by fax and in person, each with a link to the county's own page, then how to send proof the county asks for, what to check before a trip, and where to look for food today. A person who picks Indiana sees the official SNAP page for the Benefits Portal and local DFR offices, and the official forms index for the printable application. Indiana carries no detail about returning proof, and neither it nor "Somewhere else" shows anything of San Mateo's. The site writes no phone number, address, hour, fee or deadline: it names the channel and links to the official page that lists it. From each of the three places the person can print a route card and a short food checklist, in ticket 09's print layout. Phase 1 ships without the blank assistance worksheet offer, which ticket 21 adds.

**Blocked by:** 07, 09

**Status:** done

**Claimed by:** claude@local, 2026-11-30

**Baseline:** c21dc67199715be06ecb75b55902dd5b806a8d32

**Phase:** 1

**Verify:** 2

**Decision references:** spec: Content register; Sheets and print (the list of sheets, the footer, the print rules); Module layout (`sheets` may import `content`); Privacy by construction (the row Outbound links leak nothing); Testing Decisions (the AC2 and AC12 rows); Open Points row on what "food help" links to; Scope control (the Dec 1 row for ticket 08). PRD: FR01, FR05, FR10, AC2, AC12 (the last sentence), the section "Start the official food assistance route". `DESIGN.md`: Screens (Choose my assistance route, Start food assistance), States (Stale content, Outside link, After print), Print, sketches w2 and w5. `CONTEXT.md`: Key decision on locations. `.agents/rules/authored-content.md`: 1, 2, 3, 4, 6, 7. `.agents/rules/product-invariants.md`: 5, 7. Ticket 07: Content register schema, Functions, Fixed strings, Screens. Ticket 09: `SheetModel`, `SheetView`, the print layout and the sheet kinds. Review round 2: F112.

- [x] The shipped register holds three route records in this order: `san-mateo`, `indiana`, `somewhere-else`. The two new records match The records section, value for value.
- [x] Every address in the register is one of the eight under The official addresses. No other address is written anywhere.
- [x] No record holds a phone number, a fax number, a street address, an opening hour, a fee or a deadline. No text string in a route record holds a digit.
- [x] Indiana's `proofReturn` is null, and no Indiana string holds a proof-return detail. The named `route-content` row for the Indiana rule, R6, passes.
- [x] No string or address in the `indiana` or `somewhere-else` record names San Mateo, CalFresh, BenefitsCal or Second Harvest.
- [x] Every relative import in the files this ticket adds or changes under `src/packages/content/` carries its `.ts` extension, and every type-only import there is an `import type`, as ticket 07 requires. `node scripts/check-content.ts` starts with no module error.
- [x] No type, field or name from ticket 07 is renamed, removed or given a new meaning. The food screen from ticket 07 renders the maintained view with no new block. This ticket adds two print buttons to it.
- [x] `routeCardSheet` and `foodChecklistSheet` return a `SheetModel` from ticket 09 and follow The sheets section. They use only the block kinds ticket 09 wrote, and no sheet kind or block kind is added. The preview and the paper render the same model.
- [x] The named check passes: `pnpm check` runs the e2e suite `food-maintained` (file `e2e/food-maintained.spec.ts`), and it is green under the privacy guard and the accessibility fixture.
- [x] `route-content`, `food-entry-only`, the banned-phrase test and `blank-print` still pass. The only changes to their expected values are these: ticket 07's C2, C3 and C4, as rows R1 to R3 say; C13's second case, which becomes the three `stale` problems of row R10; C13's fourth case, which becomes the three `checkedAfterToday` problems of row R10; and F2 in `food-entry-only`, which now expects three place buttons with `Somewhere else` last.
- [x] No file under `src/` outside `src/packages/content/` holds a written address. `src/packages/sheets/route-card.test.ts` takes every address from the register, so ticket 02's ban B38 finds nothing.
- [x] Every row in the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids each test file covers.
- [x] The checked date of both records is `2026-11-25` and this ticket does not change it. The owner confirms each record against its source and stamps the date at Gate 1.
- [x] The food screen shows no worksheet offer. Ticket 21 adds it.
- [x] This ticket adds no field, so it adds no seed to the seeded journey.
- [x] The working name of the site appears in no file this ticket adds or changes.
- [x] One independent review of the diff is recorded in the ticket before it is marked done.

## Target files

| File | Change |
|---|---|
| `src/packages/content/records/san-mateo.ts` | New. The San Mateo record |
| `src/packages/content/records/indiana.ts` | New. The Indiana record |
| `src/packages/content/records/food-checklist.ts` | New. The checklist strings, as exported constants |
| `src/packages/content/register.ts` | `register` becomes `[sanMateo, indiana, somewhereElse]` |
| `src/packages/content/index.ts` | Exports the checklist strings, from `./records/food-checklist.ts` |
| `src/packages/content/route-content.test.ts` | Rows R1 to R11 |
| `src/packages/sheets/route-card.ts` | New. `routeCardSheet` |
| `src/packages/sheets/food-checklist.ts` | New. `foodChecklistSheet` |
| `src/packages/sheets/index.ts` | Re-exports the two new files |
| `src/packages/sheets/route-card.test.ts` | New. Rows K1 to K7. It writes no address |
| `src/ui/screens/food/food.tsx` | Adds the two print buttons |
| The preview screen from ticket 09 | Builds the sheets of kind `routeCard` and `foodNowChecklist`. Both kinds are already in ticket 09's `SheetKind` |
| `e2e/food-maintained.spec.ts` | New. Rows M1 to M16 |

## The official addresses

These are the only addresses the PRD gives for these routes. Each is copied from the PRD as it stands.

| Link id | Address | PRD source |
|---|---|---|
| `sm-apply` | `https://www.smcgov.org/hsa/apply-calfresh` | "San Mateo application options" |
| `sm-verify` | `https://www.smcgov.org/hsa/submit-verifications` | "San Mateo verification options" |
| `sm-offices` | `https://www.smcgov.org/hsa/medi-cal-hsa-regional-offices` | "linked regional offices" |
| `second-harvest` | `https://www.shfb.org/get-food/` | "Second Harvest" |
| `in-snap` | `https://www.in.gov/fssa/dfr/snap-food-assistance/` | "Indiana SNAP" |
| `in-forms` | `https://www.in.gov/fssa/dfr/forms-documents-and-tools/forms` | "Indiana forms" |
| `emergency-food` | `https://www.usa.gov/emergency-food-assistance` | "USAGov emergency food help" |
| `state-directory` | `https://www.usa.gov/state-social-services` | "State agency directory". Already in ticket 07's record |

The PRD gives no address for BenefitsCal and none for Indiana's Benefits Portal. So the online channel of each route links to the county's or the state's own page, which the PRD says links to the portal. No portal address is written.

## The records

### San Mateo County

PRD source: "San Mateo lists online BenefitsCal, mail, phone, fax and in-person routes"; "San Mateo's verification page links online, return-envelope, fax and regional-office options. Use its linked office list"; the paragraph that begins "Before using a trip"; and "For San Mateo, link Second Harvest's public locator for groceries or prepared meals". The program name CalFresh is from the PRD's link and sketch w2.

```ts
// src/packages/content/records/san-mateo.ts
import type { RouteRecord } from '../types.ts'

export const sanMateo: RouteRecord = {
  kind: 'route',
  id: 'san-mateo',
  version: 1,
  owner: 'project owner',
  primarySource: 'sm-apply',
  links: [
    { id: 'sm-apply', label: 'San Mateo County: ways to apply for CalFresh', url: 'https://www.smcgov.org/hsa/apply-calfresh' },
    { id: 'sm-verify', label: 'San Mateo County: ways to send verifications', url: 'https://www.smcgov.org/hsa/submit-verifications' },
    { id: 'sm-offices', label: 'San Mateo County: regional offices', url: 'https://www.smcgov.org/hsa/medi-cal-hsa-regional-offices' },
    { id: 'second-harvest', label: 'Second Harvest: get food', url: 'https://www.shfb.org/get-food/' },
  ],
  checked: '2026-11-25',
  status: 'currentGuidance',
  applicability: { state: 'California', county: 'San Mateo County', facility: null, program: 'CalFresh',
    channels: ['online', 'mail', 'phone', 'fax', 'in-person'] },
  tier: 'maintainedGuide',
  withdrawn: false,
  place: 'San Mateo County, California',
  program: 'CalFresh',
  chooserLines: ['Official online, paper and other verified channels. Eligibility and follow-up remain with the agency.'],
  intro: [
    'San Mateo County lists these ways to apply for CalFresh: online, by mail, by phone, by fax and in person.',
    "The county's page has the current details for each one. This site does not copy phone numbers, addresses or hours.",
    'These steps are for San Mateo County only. No other county uses them.',
  ],
  channels: [
    { id: 'online', kind: 'online', label: 'Online',
      lines: ["The county's page links to BenefitsCal, the official website for applying online."],
      action: 'Apply on the official website', link: 'sm-apply' },
    { id: 'mail', kind: 'mail', label: 'By mail',
      lines: ["The county's page gives the mailing details.", 'Postage may cost money.'],
      action: 'Open the county page for applying by mail', link: 'sm-apply' },
    { id: 'phone', kind: 'phone', label: 'By phone',
      lines: ["The county's page gives the phone number.", 'If you have no phone of your own, ask how the county can reach you without one.'],
      action: 'Open the county page for applying by phone', link: 'sm-apply' },
    { id: 'fax', kind: 'fax', label: 'By fax',
      lines: ["The county's page gives the fax number.", 'Fax needs a machine you can reach. Check what it costs first.'],
      action: 'Open the county page for applying by fax', link: 'sm-apply' },
    { id: 'in-person', kind: 'inPerson', label: 'In person',
      lines: ["The county's page says where to go."],
      action: 'Open the county page for applying in person', link: 'sm-apply' },
  ],
  proofReturn: {
    heading: 'If the county asks for proof',
    lines: [
      "San Mateo County's verification page links online, return-envelope, fax and regional-office options. Use the office list it links to.",
      'An upload needs a usable document file and any portal access the county requires.',
      'Fax needs a machine you can reach and a cost check.',
      'Mail needs the return envelope the county supplied, or a confirmed verification address, and postage.',
      'Another visit needs a way to travel and an open office.',
      'If you can use none of these, your access is unresolved. Ask the county what else it accepts.',
      'No answer is not a denial, a new application, a later deadline or money received.',
    ],
    links: ['sm-verify', 'sm-offices'],
  },
  beforeTrip: [
    'Check the exact service, the opening hours and holiday closures.',
    'Bring copies and keep your originals.',
    'Ask how to follow up without a phone or another trip.',
  ],
  foodNow: {
    heading: 'Food needed before benefits arrive',
    lines: [
      'Second Harvest runs a public locator for groceries or prepared meals.',
      'Check the location, hours, access and any required information before you travel.',
      'Second Harvest is a separate public service. No stock, appointment, delivery or acceptance is guaranteed.',
    ],
    action: 'Open the Second Harvest food locator',
    link: 'second-harvest',
  },
}
```

### Indiana

PRD source: "Indiana links its Benefits Portal, local DFR offices and printable SNAP application from the official forms index"; "Indiana keeps the reviewed application navigation and generic questions; detailed proof-return rules require separate verification"; and, for the food-now step, "Elsewhere, offer USAGov's emergency-food starting point". The PRD writes "DFR" and does not spell it out, so the record does not either.

```ts
// src/packages/content/records/indiana.ts
import type { RouteRecord } from '../types.ts'

export const indiana: RouteRecord = {
  kind: 'route',
  id: 'indiana',
  version: 1,
  owner: 'project owner',
  primarySource: 'in-snap',
  links: [
    { id: 'in-snap', label: 'Indiana: SNAP food assistance, official page', url: 'https://www.in.gov/fssa/dfr/snap-food-assistance/' },
    { id: 'in-forms', label: 'Indiana: official forms index', url: 'https://www.in.gov/fssa/dfr/forms-documents-and-tools/forms' },
    { id: 'emergency-food', label: 'USAGov: emergency food help', url: 'https://www.usa.gov/emergency-food-assistance' },
  ],
  checked: '2026-11-25',
  status: 'currentGuidance',
  applicability: { state: 'Indiana', county: null, facility: null, program: 'SNAP',
    channels: ['online', 'paper-form', 'in-person'] },
  tier: 'maintainedGuide',
  withdrawn: false,
  place: 'Indiana',
  program: 'SNAP',
  chooserLines: ['Official portal, printable form and local DFR office route. Check the agency for your next step.'],
  intro: [
    "Indiana's official SNAP page links to its Benefits Portal and to local DFR offices. The official forms index holds the printable SNAP application.",
    'This site has not reviewed how Indiana takes proof back. Ask the agency about that.',
  ],
  channels: [
    { id: 'online', kind: 'online', label: 'Online',
      lines: ["Indiana's SNAP page links to the Benefits Portal, the official website for applying online."],
      action: 'Apply on the official website', link: 'in-snap' },
    { id: 'paper-form', kind: 'paperForm', label: 'Printable application',
      lines: [
        'The official forms index holds the printable SNAP application.',
        "Ask a local DFR office, or check Indiana's SNAP page, for where to hand it in. This site does not repeat that.",
        'Printing may cost money.',
      ],
      action: 'Open the official forms index', link: 'in-forms' },
    { id: 'in-person', kind: 'inPerson', label: 'A local DFR office',
      lines: ["Indiana's SNAP page links to local DFR offices."],
      action: "Open Indiana's SNAP page for local offices", link: 'in-snap' },
  ],
  proofReturn: null,
  beforeTrip: [
    'Check the exact service, the opening hours and holiday closures.',
    'Bring copies and keep your originals.',
    'Ask how to follow up without a phone or another trip.',
  ],
  foodNow: {
    heading: 'Food needed before benefits arrive',
    lines: [
      "USAGov's emergency food page is an official starting point. It links to lookups for food near you.",
      'This site does not know current pickup conditions. No stock, appointment, delivery or acceptance is guaranteed.',
    ],
    action: 'Open USAGov emergency food help',
    link: 'emergency-food',
  },
}
```

### The checklist strings

PRD source: "Print a checklist for checking location, hours, access and any required information before travel" and "no stock, appointment, delivery or acceptance is guaranteed". One checklist serves all three places. It names the food link of the place it was opened from.

| Constant | Text |
|---|---|
| `foodChecklistTitle` | `Before I go for food: checklist` |
| `foodChecklistIntro` | `Check each of these before you travel. Write what you find.` |
| `foodChecklistRows` | Four rows: `The location, and how I will get there` / `The days and hours it is open, and any holiday closures` / `Who can use it, and how to get in` / `What I need to bring or show, if anything` |
| `foodChecklistLimits` | `Public food services are separate from this site. No stock, appointment, delivery or acceptance is guaranteed.` |
| `printRouteCard` | `Print this route card` |
| `printFoodChecklist` | `Print the food checklist` |
| `routeCardTitlePrefix` | `Food assistance route: ` |
| `routeCardWaysHeading` | `Ways to apply` |
| `routeCardLimits` | `This card is not an official form. Submitted does not mean accepted. The agency decides eligibility and timing.` |
| `routeCardNotesHeading` | `My notes` |
| `routeCardWriteIns` | Two write-in labels: `The way I chose:` / `What I did, and when:` |
| `foodChecklistWriteIn` | `What I found` |

## The screen

The food screen from ticket 07 already renders every block of the maintained view. This ticket changes two things.

- Two `plain` buttons are added after the agency line and before the source index, for every view, in this order: `printRouteCard`, which calls `navigate('sheet', { sheet: { kind: 'routeCard', ref: place } })`, and `printFoodChecklist`, which calls `navigate('sheet', { sheet: { kind: 'foodNowChecklist', ref: place } })`. For a `staleFallback` or `withdrawn` view only `printRouteCard` is shown, because that view has no food-now step.
- The route chooser needs no change. It now lists three places in register order: `San Mateo County, California · CalFresh`, `Indiana · SNAP`, `Somewhere else`.

On the maintained view the one primary control is the first channel's link, `Apply on the official website`.

## The sheets

```ts
// src/packages/sheets/route-card.ts
export function routeCardSheet(view: RouteView, input: { siteUrl: string; printDate: string }): SheetModel

// src/packages/sheets/food-checklist.ts
export function foodChecklistSheet(view: RouteView, input: { siteUrl: string; printDate: string }): SheetModel | null
```

- `input` has the shape ticket 09's `blankWeekSheet` takes. The `sheets` package does not import `app.config.ts`, so the screen passes `siteUrl` in.
- Both build a `SheetModel` with ticket 09's types and are rendered by ticket 09's `SheetView` on the `sheet` screen. The preview is what prints. This ticket adds no print rule of its own.
- The sheet kinds are `routeCard` and `foodNowChecklist`. Both are already in ticket 09's `SheetKind`, so this ticket adds no sheet kind. In the holder, `subject.sheet` is `{ kind, ref }` and `ref` is a route id. The `sheet` screen can show either kind when `ref` is the id of a route record in the register and the builder does not return null. The screen builds the view with `route(ref, todayLocal())`. It passes `siteUrl` from `app.config.ts` and the print date, read the way ticket 09's preview reads it for the blank sheet.
- Every model has `fictional: false` and the footer `{ siteUrl, printDate, versions: [{ id: view.head.id, version: view.head.version }] }`. Ticket 09's `SheetView` prints that one version as `san-mateo v1`.
- Every section has `boxed: false` and `copyByHand: false`. The spec keeps the copy-by-hand view for the return block, and every other sheet is copied from its preview. So `toPlainText` of either sheet is the empty string, and the preview does not show `Copy by hand instead` for these two kinds.
- `pages` is null when ticket 09 shipped its default mechanism. If ticket 09 shipped the fallback, the route card's `pages` is `[['status', 'ways'], ['proof', 'beforeTrip', 'foodNow'], ['sources', 'notes']]`, with the ids of left-out sections removed and an empty list dropped, and the checklist's is `[['place']]`. The fallback is judged as ticket 09 judges its own, from the PDFs of rows M9 to M12, and the Done note records the page count of each.
- The Print control, the line shown after printing and the stubbed print call are ticket 09's. The PDF artifacts are written to `artifacts/pdf/` with the names in rows M9 to M12.

A sheet is made only of the pieces below. Each one is a type ticket 09 already wrote, so no block kind is added.

| Piece | Ticket 09 type |
|---|---|
| The title | `SheetModel.title` |
| A heading | `SheetSection.heading`. Each headed part of a sheet is one section |
| A channel's label, inside the ways section | A `fields` block with the label as its `heading` and no rows. `SheetView` draws it as a third-level heading |
| A line of text | A `paragraph` block |
| A box to tick | A `checklist` block. Each item is drawn with one empty box |
| A label with a write-in line | A `writeIn` block |
| An official page's label with its address written out | A `source` block, with `label` and `url` taken from the `OfficialLink` |

The title of `routeCardSheet` is `routeCardTitlePrefix`, then the place, then ` · ` and the program when there is one. Its sections, in order:

| Section id | Heading | Blocks, in order | Left out when |
|---|---|---|---|
| `status` | The view's `tierHeading` | A paragraph with `checkedLine`. Then a paragraph with the warning of a `staleFallback` view, the notice of a `withdrawn` view, or the warning of an `entryOnly` view when it is not null. Then one paragraph for each intro line, for a `maintained` or `entryOnly` view | Never |
| `ways` | `routeCardWaysHeading` | For each channel, in order: a `fields` block with the channel's label as its heading and no rows, one paragraph for each of its lines, and a `source` block for its link | The view is `staleFallback` or `withdrawn` |
| `proof` | The heading of `proofReturn` | One paragraph for each of its lines, then one `source` block for each of its links | The view is not `maintained`, or `proofReturn` is null |
| `beforeTrip` | `beforeTripHeading` from ticket 07, `Before a trip` | One paragraph for each line | The view is not `maintained`, or `beforeTrip` is empty |
| `foodNow` | The food-now heading | One paragraph for each of its lines, then a `source` block for its link | The view is `staleFallback` or `withdrawn` |
| `sources` | `sourcesHeading` from ticket 07, `Official sources` | One `source` block for each entry of `sourceIndex`, in order | Never |
| `notes` | `routeCardNotesHeading` | A `writeIn` block with the first label of `routeCardWriteIns` and 1 line. A `writeIn` block with the second label and 2 lines. A paragraph with `routeCardLimits` | Never |

`foodChecklistSheet` returns null for a `staleFallback` or `withdrawn` view. Otherwise its title is `foodChecklistTitle` and it has one section:

| Section id | Heading | Blocks, in order |
|---|---|---|
| `place` | The view's place | A `source` block for the food-now link. A paragraph with `foodChecklistIntro`. One `checklist` block whose items are the four `foodChecklistRows`. A `writeIn` block with the label `foodChecklistWriteIn` and 4 lines. A paragraph with `foodChecklistLimits` |

## If the Dec 1 shrink is applied

The spec lets the owner shrink this ticket before it is claimed: Indiana becomes verified portal and printable-form links labelled entry-only. The ticket is built in full unless the owner has said so in the ticket. If the owner has, the Indiana record changes in these ways and no other: `tier` is `entryOnly`, `status` is `directoryEntry`, the channel `in-person` is removed, `applicability.channels` is `['online', 'paper-form']`, `beforeTrip` is empty, and `chooserLines` is `['Official portal and printable form links. Local steps are not reviewed here.']`. Rows R3, R5, R6, M1, M5 and K3 are then checked against that shape: Indiana's `tierHeading` is `Official starting point only`, its view is `entryOnly` with `warning` null, and its screen heading is `Find the official starting point`. The view has the channels `online` and `paper-form` and no `proofReturn` or `beforeTrip` key, so the screen and the card show no `A local DFR office` and no `Before a trip`. Indiana's `sourceIndex` keeps its three entries. The owner approves the changed expectations.

## I/O and edge cases

Rows M1 to M16 run under the privacy guard and the accessibility fixture, in a viewport 360 wide and 740 high, with the clock fixed at 2026-12-02 unless the row says otherwise. Rows M1 to M4 use the keyboard only. Ticket 02's privacy guard allows the main-frame navigation of a page the app page opened, and aborts it. The allowance is automatic, so a test does not name it. The handoff rows M4 and M8 assert on that request itself: one GET, the exact register address, no `Referer` header.

Rows K1 to K7 call the builders with `input`, which is `{ siteUrl: 'site.invalid', printDate }`, where `printDate` is the date the row passes to `route`. The site address is written with no scheme, because ticket 02's ban B38 forbids a written `https:` address in any file under `src/` outside `src/packages/content/`, test files included. A row reads a sheet as its `title`, then the text `toPlainText` gives for a copy of the sheet whose sections all have `copyByHand` set to true. Rows K1 to K6 also check that `toPlainText` of the sheet itself is the empty string.

In rows K1 to K6 the test takes each address from the register (`register` imported from `../content`), by link id, and never writes an address. Row R2 holds the eight addresses as literals inside the content package, where the ban allows them. K1: the `sm-apply` address. K2 and K5: all four San Mateo link addresses. K3: `in-snap` and `in-forms`. K4: `state-directory` and `emergency-food`. K6: `second-harvest`, then `emergency-food`. The addresses written in the rows below say which value each one is.

| Row | Input or state | Expected outcome |
|---|---|---|
| R1 | `validateRegister()` on the shipped register | An empty list. The register holds three records, in the order `san-mateo`, `indiana`, `somewhere-else`. This replaces ticket 07's row C2 count |
| R2 | Every address in the shipped register | Exactly the eight in The official addresses, as literals in the test. This replaces ticket 07's row C3 |
| R3 | `routes('2026-12-02')` | Three choices in order. The first: place `San Mateo County, California`, program `CalFresh`, `tierHeading` `Reviewed application navigation`. The second: place `Indiana`, program `SNAP`, `tierHeading` `Reviewed application navigation`. The third is ticket 07's row C4 |
| R4 | `route('san-mateo', '2026-12-02')` | View `maintained`. Channel ids in order: `online`, `mail`, `phone`, `fax`, `in-person`. Every channel's link address is `https://www.smcgov.org/hsa/apply-calfresh`. `proofReturn` has the heading `If the county asks for proof`, seven lines and two links, to `https://www.smcgov.org/hsa/submit-verifications` and `https://www.smcgov.org/hsa/medi-cal-hsa-regional-offices`. `beforeTrip` has three lines. The food-now address is `https://www.shfb.org/get-food/`. `sourceIndex` has four entries with `sm-apply` first. `head.checkedLine` is `Official sources checked November 25 2026.` |
| R5 | `route('indiana', '2026-12-02')` | View `maintained`. Channel ids in order: `online`, `paper-form`, `in-person`. The addresses are `https://www.in.gov/fssa/dfr/snap-food-assistance/`, `https://www.in.gov/fssa/dfr/forms-documents-and-tools/forms` and `https://www.in.gov/fssa/dfr/snap-food-assistance/`. The food-now address is `https://www.usa.gov/emergency-food-assistance`. `sourceIndex` has three entries with `in-snap` first |
| R6 | The Indiana rule: the `indiana` record and its view | `proofReturn` is null in both. No text string in the record holds `envelope`, `fax`, `upload`, `verification address`, `postage` or `regional office`, without regard to case |
| R7 | Every string and address in the `indiana` and `somewhere-else` records | None holds `San Mateo`, `smcgov`, `CalFresh`, `BenefitsCal`, `Second Harvest` or `shfb`. No string or address in the `san-mateo` record holds `in.gov` or `Indiana` |
| R8 | Every text string of the three route records, leaving out `id`, `version`, `checked` and addresses | None holds a digit |
| R9 | `route('san-mateo', '2026-12-25')`, then with `'2026-12-26'` | Day 30: view `maintained`. Day 31: view `staleFallback` with the warning `The steps for this place were last checked on November 25 2026. That is more than 30 days ago, so they are not shown here. Use the official sources below.`, four `sourceIndex` entries, and no `channels`, `proofReturn`, `beforeTrip` or `foodNow` key |
| R10 | `checkContent('2026-12-25')`, then `checkContent('2026-12-26')`, then `checkContent('2026-11-20')` | An empty list. Then three `stale` problems, for `san-mateo`, `indiana` and `somewhere-else` in that order, each with checked `2026-11-25` and `daysOld` 31. Then three `checkedAfterToday` problems, for the same three ids in that order. This replaces the second and fourth cases of ticket 07's row C13 |
| R11 | The banned-phrase test over the content package | No finding. The lines with `guaranteed`, `is not a denial` and `does not mean accepted` are allowed by the negation rule |
| K1 | `routeCardSheet(route('san-mateo', '2026-12-02'), input)` | `kind` is `routeCard`. The section ids in order are `status`, `ways`, `proof`, `beforeTrip`, `foodNow`, `sources`, `notes`. The text holds, in this order: `Food assistance route: San Mateo County, California · CalFresh`; `Reviewed application navigation`; `Official sources checked November 25 2026.`; `Ways to apply`; the five channel labels; `If the county asks for proof`; `Before a trip`; `Food needed before benefits arrive`; `Official sources`; `My notes`; `The way I chose:`; `What I did, and when:`; and the limits line. The address `https://www.smcgov.org/hsa/apply-calfresh` is written out. `footer.versions` is `[{ id: 'san-mateo', version: 1 }]` |
| K2 | The K1 sheet | All four San Mateo addresses are written out as text |
| K3 | `routeCardSheet(route('indiana', '2026-12-02'), input)` | The section ids in order are `status`, `ways`, `beforeTrip`, `foodNow`, `sources`, `notes`. The text holds the three channel labels and both Indiana addresses. It does not hold `If the county asks for proof`, `envelope` or `fax`. `footer.versions` is `[{ id: 'indiana', version: 1 }]` |
| K4 | `routeCardSheet(route('somewhere-else', '2026-12-02'), input)` | The title is `Food assistance route: Somewhere else`. The section ids in order are `status`, `ways`, `foodNow`, `sources`, `notes`. The text holds `Official starting point only`, `Find my state's agency` and both USAGov addresses. It holds no `Before a trip` heading |
| K5 | `routeCardSheet(route('san-mateo', '2026-12-26'), input)` | The section ids in order are `status`, `sources`, `notes`. The text holds the title, the stale warning, `Official sources` and the four addresses. It does not hold `Ways to apply` or any channel label |
| K6 | `foodChecklistSheet` for `san-mateo`, then for `indiana`, on 2026-12-02 | `kind` is `foodNowChecklist` and the one section id is `place`. Both hold `Before I go for food: checklist`, the place, the intro line, the four rows in order, each after `[ ] `, then `What I found` and the limits line. The first writes out `https://www.shfb.org/get-food/`. The second writes out `https://www.usa.gov/emergency-food-assistance` and does not hold `Second Harvest` |
| K7 | `foodChecklistSheet(route('san-mateo', '2026-12-26'), input)` | null |
| M1 | Start, then Enter on `Start food assistance` | The chooser lists three place buttons in order: `San Mateo County, California · CalFresh`, `Indiana · SNAP`, `Somewhere else`. The first two show `Reviewed application navigation` and their chooser line. `a11y.check('routes/filled')` passes |
| M2 | Enter on the San Mateo button | The food screen is shown after two actions from Start, with nothing typed. It shows the place line, `Reviewed application navigation`, the checked line, `You can start here without entering any money.`, three intro lines, the three handoff lines, the heading `Apply on the official website` with the primary link `Apply on the official website (opens the official site in a new tab)`, the heading `Paper and other ways to apply` with `By mail`, `By phone`, `By fax` and `In person` in order, `If the county asks for proof` with seven lines and two links, `Before a trip` with three lines, the food-now block with the link `Open the Second Harvest food locator`, the agency line, the two print buttons, and `Official sources` with four addresses written out. `a11y.check('food/outside-link')` passes |
| M3 | Every outside link on the San Mateo screen | `href` equals its register address exactly. `target` is `_blank`, `rel` holds `noopener` and `noreferrer`, `referrerpolicy` is `no-referrer`, and the `Link not working?` line follows it |
| M4 | Enter on `Apply on the official website` for San Mateo | A new tab makes one GET to exactly `https://www.smcgov.org/hsa/apply-calfresh` with no `Referer` header. The guard aborts it. The first tab still shows the San Mateo screen, its `history.state` is unchanged, and nothing was written to storage |
| M5 | The chooser, then Indiana | The food screen shows `Indiana · SNAP`, two intro lines, the primary link `Apply on the official website` to `https://www.in.gov/fssa/dfr/snap-food-assistance/`, then `Printable application` and `A local DFR office` under `Paper and other ways to apply`, `Before a trip`, the food-now link `Open USAGov emergency food help`, and three addresses under `Official sources`. `a11y.check('food/outside-link')` passes |
| M6 | The Indiana screen | It has no heading `If the county asks for proof`. Its text holds none of `San Mateo`, `CalFresh`, `BenefitsCal`, `Second Harvest`, `envelope` or `fax` |
| M7 | The chooser, then Somewhere else | The screen is as ticket 07's row F3, with the two print buttons added. Its text holds none of `San Mateo`, `CalFresh`, `BenefitsCal` or `Second Harvest` |
| M8 | Enter on the Indiana link `Open the official forms index` | A new tab makes one GET to exactly `https://www.in.gov/fssa/dfr/forms-documents-and-tools/forms` with no `Referer` header. The first tab is unchanged |
| M9 | On San Mateo, `Print this route card` | The `sheet` screen shows the route card with the K1 text. The footer shows the site address, `Print date: 2026-12-02`, `Versions: san-mateo v1` and `Self-prepared and user-reported`. The preview shows no `Copy by hand instead` control. Under print media the same text is present. The PDF is written to `artifacts/pdf/route-card-san-mateo.pdf`. `a11y.check('sheet/filled')` passes |
| M10 | On that preview, ticket 09's Print control, with the print call stubbed | The stub is called once. The neutral line from ticket 09 is shown. Back returns to the San Mateo food screen with the same place |
| M11 | `Print this route card` on Indiana and on Somewhere else | The previews show the K3 and K4 text. The PDFs are written to `artifacts/pdf/route-card-indiana.pdf` and `artifacts/pdf/route-card-somewhere-else.pdf` |
| M12 | `Print the food checklist` on San Mateo, then on Indiana | The previews show the K6 text, each with four boxes to tick and the write-in `What I found`. The PDFs are written to `artifacts/pdf/food-checklist-san-mateo.pdf` and `artifacts/pdf/food-checklist-indiana.pdf` |
| M13 | The clock fixed at 2026-12-26, then the chooser and San Mateo | The chooser still lists San Mateo. The food screen shows the stale warning for a maintained route and `Official sources` with four addresses. It shows no channel, no proof block, no `Before a trip`, no food-now block and no `Print the food checklist` button. `Print this route card` is shown and its preview has the K5 text. `a11y.check('food/stale')` passes |
| M14 | The clock fixed at 2026-12-25, then San Mateo | The maintained screen is shown with no warning |
| M15 | Every food screen in rows M2, M5 and M7 | No control or text offers an assistance worksheet |
| M16 | From the San Mateo screen: `Choose a different place`, then Indiana, then Back twice | The chooser, then the Indiana screen, then the chooser, then the food screen. The food screen shows Indiana, the place the holder has now, as ticket 06's history rule 8 says |

## Comments

- Done 2026-11-30: `vp run check` exit 0 on 2c53304, rerun by the coordinator; matrix: R1 to R10 in `route-content.test.ts` and R11 through B15 in `banned-phrases.test.ts`, K1 to K7 in `route-card.test.ts`, the `sheetCanShow` and `copyCanShow` cases in `build-sheet.test.ts`, M1 to M19 in `e2e/food-maintained.spec.ts`, all tested; review: code review by the reviewer agent on opus, pass with follow-ups, fixed in 2c53304 (a stale checklist opens Start, not the error screen; the copy view needs a copy-by-hand section; the after-print line no longer names boxed lines on sheets that have none; the checklist prints its checked date; foot actions no longer run together). Three records: `san-mateo`, `indiana` and `somewhere-else`, all with checked date 2026-11-25, eight addresses matching the PRD's links, no digit in any authored string, and no proof-return detail for Indiana. One authored line changed from the ticket's text because the PRD does not support it: San Mateo's `No other county uses them.` now reads `Do not use them for another county.` For the owner at Gate 1, wording that goes a little beyond the PRD and was left as written: Indiana's `where to hand it in`, San Mateo's `Ask the county what else it accepts` and `Second Harvest is a separate public service`; also the `Link not working?` line repeats under each of seven links on the San Mateo card, which makes it about seven phone screens long. PDF pages: San Mateo card 4, Indiana card 2, Somewhere else card 2, each checklist 1. Incident: a bare formatter run rewrote 42 files outside the source tree; they were restored from HEAD and the commits hold only `src/` and `e2e/` paths. unverified: the PDFs were counted, not looked at; the owner's confirmation of each source against its official page is still to come at the gate.
- Superseded in part 2026-12-03: the records `san-mateo` and `indiana`, their links and the two screens built here are replaced by the statewide record `california`, 58 county records and the California food screen (tickets 39 and 40; `spec.md`, Revised Plan, entry 2026-12-03). The stale and withdrawn views, the 30 day rule, the Somewhere else route and the food checklist stay. The route card sheet stays for Somewhere else, and a county card sheet is added by ticket 40. No box is changed and the ticket is not reopened.
