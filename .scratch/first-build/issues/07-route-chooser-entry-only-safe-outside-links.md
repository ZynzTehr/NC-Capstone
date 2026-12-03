# 07: Route chooser, entry-only coverage, safe outside links

**What to build:** Direct food help with no money entered. From Start a person presses "Start food assistance", picks a place, and lands on a screen for that place. In this ticket the one place is "Somewhere else", which is entry-only: it offers the official USAGov directory of state agencies and the USAGov emergency food page, says plainly that no local steps are reviewed, and never shows another county's instructions. Each outside link opens the official site in a new tab, sends no referrer and nothing the person typed, changes no status, and carries a "Link not working?" line that points to the official addresses written out on the page. This ticket also writes the content register and its schema, the checks on it, the `check-content` script and its call from the deploy script, the banned-phrase test, and the notice a browser shows when it cannot run the app. Ticket 08 adds San Mateo County and Indiana. Phase 1 ships without the blank assistance worksheet offer, which ticket 21 adds to these screens.

**Blocked by:** 06

**Status:** done

**Claimed by:** claude@local, 2026-11-30

**Baseline:** 2183c8ce3c93cb86ad79d8de999778d10733e474

**Phase:** 1

**Verify:** 2

**Decision references:** spec: Revised Plan; One static document (the bullet on a browser that cannot run the app); Module layout (the `content` exports and boundaries); Content register; Privacy by construction (the row Outbound links leak nothing); Shared parts and accessibility (`ExternalLink` is built here); Build, check and deploy (`check-content` and the deploy script); Testing Decisions (AC2 row); Open Points rows on the source index, on a stale record and a withdrawal-only deploy, and on what "food help" links to. PRD: FR01, FR05, FR10, AC2, AC10, the sections "The problem and the value" and "Start the official food assistance route". `DESIGN.md`: Screens (Choose my assistance route, Start food assistance), States (Stale content, Withdrawn route, Outside link), Words, sketches w2 and w5. `CONTEXT.md`: Domain terms (route, entry-only), Key decision on locations. `.agents/rules/authored-content.md`: 1, 2, 3, 4, 6, 7. `.agents/rules/product-invariants.md`: 5, 7, 8. Ticket 06: Screen id table, History rules, the holder, the accessibility fixture. Review round 2: F112.

- [x] `src/packages/content/types.ts` matches the Content register schema section exactly: every name, field and meaning.
- [x] The shipped register holds exactly one record, `somewhere-else`, value for value as written under The record. Its two addresses are the only addresses in the register.
- [x] `routes`, `route`, `validateRegister`, `checkContent`, `daysFrom` and `longDate` have the signatures in the Functions section and follow the rules written under them.
- [x] `src/packages/content/` imports nothing from `domain`, `sheets` or the UI, and nothing imports the JSON files in `docs/product/`.
- [x] Every relative import inside `src/packages/content/`, test files included, is written with its `.ts` extension, and every type-only import there is an `import type`. `node scripts/check-content.ts` starts with no module error.
- [x] Every outside link in the app is rendered by `ExternalLink` from a link object in the register. No address is typed anywhere else under `src/ui/`.
- [x] The route chooser and the food screen match the Screens section, string for string, and are registered as `routes` and `food`. Start now shows the entry `Start food assistance`.
- [x] The food screen shows no worksheet offer. Ticket 21 adds it.
- [x] `index.html` holds the older-browser notice as written, and the app removes it when it starts.
- [x] `scripts/check-content.ts` exists, runs as `node scripts/check-content.ts` and as `pnpm check:content`, exits with a failure on a stale record that is not withdrawn, and the deploy script runs it after its header check and before the upload, stopping with no upload when it fails. The reviewer confirms the order by reading the script. This ticket runs no deploy.
- [x] The banned-phrase test holds the closed list under Banned phrases and finds nothing in the content module. `scripts/fallback-notice.test.ts` finds nothing in the notice and holds the notice to the register.
- [x] The named checks pass: `pnpm check` runs the e2e suite `food-entry-only` (file `e2e/food-entry-only.spec.ts`) and the unit suite `route-content` (file `src/packages/content/route-content.test.ts`), and both are green. The unit tests in `scripts/fallback-notice.test.ts` and `scripts/check-content.test.ts` run in the same command and are green.
- [x] Every row in the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids each test file covers.
- [x] No fee, phone number, fax number, street address, opening hour, deadline or office is written in any record. The checked date of the record is `2026-11-25` and this ticket does not change it. The owner stamps it at Gate 1.
- [x] This ticket adds no field, so it adds no seed to the seeded journey.
- [x] The working name of the site appears in no file this ticket adds or changes.
- [x] One independent review of the diff is recorded in the ticket before it is marked done.

## Target files

| File | Holds |
|---|---|
| `src/packages/content/types.ts` | The types in Content register schema |
| `src/packages/content/dates.ts` | `isContentDate`, `daysFrom`, `longDate` |
| `src/packages/content/strings.ts` | The fixed strings under Fixed strings, as exported constants |
| `src/packages/content/records/somewhere-else.ts` | The record |
| `src/packages/content/register.ts` | `register`, the shipped list |
| `src/packages/content/routes.ts` | `routes`, `route` |
| `src/packages/content/validate-register.ts` | `validateRegister` |
| `src/packages/content/check-content.ts` | `checkContent` |
| `src/packages/content/banned-phrases.ts` | `bannedPhrases`, `findBannedPhrases`. Not exported from `index.ts` |
| `src/packages/content/index.ts` | Re-exports everything above except `banned-phrases.ts` |
| `src/packages/content/route-content.test.ts` | Unit suite `route-content`: rows C1 to C13, C15 and C16 |
| `src/packages/content/banned-phrases.test.ts` | The banned-phrase test: rows B1 to B15 and B17 |
| `scripts/fallback-notice.test.ts` | Rows C14 and B16. It sits under `scripts/` because it reads `index.html`, which a file under `src/packages/content/` may not import |
| `scripts/check-content.ts` | The script, run as `node scripts/check-content.ts` |
| `scripts/check-content.test.ts` | Row K1 |
| `package.json` | Changed: one new script, `"check:content": "node scripts/check-content.ts"`. Nothing else changes, and `check` does not call it |
| `scripts/deploy.ts` from ticket 02 | Changed: step 2 runs `node scripts/check-content.ts` before the upload |
| `src/ui/parts/external-link.tsx`, `external-link.module.css` | `ExternalLink` |
| `src/ui/parts/source-index.tsx` | The source index block |
| `src/ui/shell/today.ts` | `todayLocal(): ContentDate`, the device's local date as `YYYY-MM-DD`, with the month and the day padded to two digits. It reads `new Date()` with the local getters `getFullYear`, `getMonth` and `getDate`. Ticket 09 names the same file and function. Whichever of the two tickets is built first writes the file, and the other uses it as it stands |
| `src/ui/screens/routes/routes.tsx` | The route chooser |
| `src/ui/screens/food/food.tsx`, `food.module.css` | The food screen |
| `src/ui/screens/food/can-show.ts`, `can-show.test.ts` | `foodCanShow`, and rows C17 to C18 |
| `src/ui/shell/screens.ts` | Changed: registers `routes` and `food` |
| `index.html`, `src/ui/styles/base.css` | Changed: the notice and its two `.fallback` rules. The notice shares `index.html` with the paragraph `#demonstration-notice`, which stays as it is. `base.css` from ticket 06 ends with a `#demonstration-notice` rule, and the two `.fallback` rules are added after it |
| `e2e/food-entry-only.spec.ts` | Browser suite `food-entry-only`: rows F1 to F14 |

## Content register schema

Write this file as it stands. Later tickets add record kinds to `ContentRecord`. They do not rename or remove anything here.

```ts
// src/packages/content/types.ts

/** A local calendar date written 'YYYY-MM-DD'. The content package keeps its own date type and helpers. */
export type ContentDate = string

/** The five values in FR10. */
export type ReviewStatus = 'currentGuidance' | 'directoryEntry' | 'historicalLead' | 'unknown' | 'conflict'
export type Tier = 'maintainedGuide' | 'entryOnly'

/** Where a record applies. null means the record is not tied to one. */
export type Applicability = {
  state: string | null
  county: string | null
  facility: string | null
  program: string | null
  /** The channel ids the record covers. Empty when it has none. */
  channels: string[]
}

/** One official page. The only place an outside address is written. */
export type OfficialLink = { id: string; label: string; url: string }

/** The fields every record has. */
export type RecordMeta = {
  /** Short lowercase words joined by hyphens. */
  id: string
  /** A whole number from 1. It rises with each change to the record's wording or source. */
  version: number
  owner: string
  /** The id of one entry in links. */
  primarySource: string
  /** Every official address the record uses. The source index is built from this list. */
  links: OfficialLink[]
  checked: ContentDate
  status: ReviewStatus
  applicability: Applicability
  tier: Tier
  /** Set by the owner with an edit and a redeploy. A withdrawn route is not offered for new use. */
  withdrawn: boolean
}

export type ChannelKind = 'online' | 'mail' | 'phone' | 'fax' | 'inPerson' | 'paperForm' | 'directory'
export type Channel = {
  /** An action record stores this id. */
  id: string
  kind: ChannelKind
  label: string
  lines: string[]
  /** The text of the outside link. */
  action: string
  /** A link id from the record's links. */
  link: string
}

export type TextBlock = { heading: string; lines: string[]; links: string[] }
export type FoodNow = { heading: string; lines: string[]; action: string; link: string }

export type RouteRecord = RecordMeta & {
  kind: 'route'
  /** The label on the route chooser. */
  place: string
  program: string | null
  chooserLines: string[]
  intro: string[]
  /** In screen order. For a maintained guide the first channel is the online one. */
  channels: Channel[]
  /** How proof is returned. null where that is not reviewed. */
  proofReturn: TextBlock | null
  beforeTrip: string[]
  foodNow: FoodNow
}

export type ContentRecord = RouteRecord
export type Register = readonly ContentRecord[]

// ----- views -----

export type RouteChoice = { id: string; place: string; program: string | null; tierHeading: string; lines: string[] }

export type RouteHead = {
  id: string
  version: number
  place: string
  program: string | null
  tier: Tier
  tierHeading: string
  status: ReviewStatus
  checked: ContentDate
  /** 'Official sources checked November 25 2026.' */
  checkedLine: string
}
export type ChannelView = { id: string; kind: ChannelKind; label: string; lines: string[]; action: string; link: OfficialLink }
export type BlockView = { heading: string; lines: string[]; links: OfficialLink[] }
export type FoodNowView = { heading: string; lines: string[]; action: string; link: OfficialLink }

export type RouteView =
  | { view: 'maintained'; head: RouteHead; intro: string[]; channels: ChannelView[]; proofReturn: BlockView | null
      beforeTrip: string[]; foodNow: FoodNowView; sourceIndex: OfficialLink[] }
  | { view: 'entryOnly'; head: RouteHead; warning: string | null; intro: string[]; channels: ChannelView[]
      foodNow: FoodNowView; sourceIndex: OfficialLink[] }
  | { view: 'staleFallback'; head: RouteHead; warning: string; sourceIndex: OfficialLink[] }
  | { view: 'withdrawn'; head: RouteHead; notice: string; sourceIndex: OfficialLink[] }

// ----- checks -----

export type Problem =
  | { kind: 'duplicateId'; id: string }
  | { kind: 'badId'; id: string }
  | { kind: 'badVersion'; id: string }
  | { kind: 'ownerEmpty'; id: string }
  | { kind: 'badCheckedDate'; id: string }
  | { kind: 'badUrl'; id: string; linkId: string }
  | { kind: 'duplicateLinkId'; id: string; linkId: string }
  | { kind: 'primarySourceMissing'; id: string }
  | { kind: 'linkMissing'; id: string; linkId: string }
  | { kind: 'tierStatusMismatch'; id: string }
  | { kind: 'firstChannelNotOnline'; id: string }
  | { kind: 'emptyText'; id: string }
  | { kind: 'stale'; id: string; checked: ContentDate; daysOld: number }      // checkContent only
  | { kind: 'checkedAfterToday'; id: string }                                // checkContent only
```

## Functions

```ts
// dates.ts
export function isContentDate(value: string): boolean
export function daysFrom(from: ContentDate, to: ContentDate): number   // to minus from, in whole days
export function longDate(date: ContentDate): string                     // 'November 25 2026'

// register.ts
export const register: Register

// routes.ts
export function routes(today: ContentDate, from: Register = register): RouteChoice[]
export function route(id: string, today: ContentDate, from: Register = register): RouteView | null

// validate-register.ts
export function validateRegister(from: Register = register): Problem[]

// check-content.ts
export function checkContent(today: ContentDate, from: Register = register): Problem[]
```

- `isContentDate` is true only for a real calendar date in the form `YYYY-MM-DD`. Date arithmetic uses `Date.UTC` and whole days of 86,400,000 ms, never local time.
- `longDate` returns the month name from the fixed English list, the day with no leading zero and the year, with no comma. It does not use `Intl` or `toLocaleDateString`.
- Freshness. A record is stale when `daysFrom(checked, today)` is 31 or more. Day 30 is current. A `today` before the checked date is current.
- `routes` returns one choice for each route record that is not withdrawn, in register order. A stale route is still listed. `tierHeading` is `Reviewed application navigation` for a maintained guide and `Official starting point only` for entry-only. `lines` is the record's `chooserLines`.
- `route` returns null for an id that is not a route record. Otherwise it picks the view in this order:
  1. a withdrawn record gives `withdrawn`, with `notice` set to the withdrawn notice;
  2. a maintained guide that is stale gives `staleFallback`, with `warning` set to the stale warning for a maintained route. Its steps are not in the view at all;
  3. a maintained guide gives `maintained`;
  4. an entry-only route gives `entryOnly`. When it is stale, `warning` is the stale warning for an entry-only route and the text is kept. Otherwise `warning` is null.
- In every view `sourceIndex` is the record's `links` with the primary source first and the rest in their written order. Each link id in a channel, block or food-now step is resolved to its `OfficialLink`.
- `route` does not read `status`. `validateRegister` holds the pairing of tier and status.
- `validateRegister` returns one problem for each rule a record breaks, in register order:
  - `duplicateId`: two records share an id.
  - `badId`: the id does not match `^[a-z0-9]+(-[a-z0-9]+)*$`.
  - `badVersion`: the version is not a whole number of 1 or more.
  - `ownerEmpty`: the owner is empty after trimming.
  - `badCheckedDate`: `checked` fails `isContentDate`.
  - `badUrl`: a link's address does not start with `https://`, does not parse as a URL, or has a user name, a query or a fragment.
  - `duplicateLinkId`: two links in one record share an id.
  - `primarySourceMissing`: `primarySource` is not the id of a link in the record.
  - `linkMissing`: a channel, a block or the food-now step names a link id that is not in the record.
  - `tierStatusMismatch`: a maintained guide whose status is not `currentGuidance`, or an entry-only route whose status is not `directoryEntry`.
  - `firstChannelNotOnline`: a maintained guide whose first channel is not of kind `online`.
  - `emptyText`: a label, a heading, an action or a line that is empty after trimming, or a route with no channel.
- `checkContent` returns the problems of `validateRegister`, then `stale` for each record that is stale and not withdrawn, and `checkedAfterToday` for each record whose checked date is after `today`. A withdrawn record is never reported as stale, so a deploy that only withdraws a route is not blocked by that route.
- The script is `scripts/check-content.ts`, run as `node scripts/check-content.ts`. It imports `checkContent` from `../src/packages/content/index.ts` and calls it with the real local date of the machine, built from `getFullYear()`, `getMonth() + 1` and `getDate()` of `new Date()` with the month and day padded to two digits. With no problem it prints one line and exits 0. Otherwise it prints one line for each problem, with the record id, and exits 1. `pnpm check` does not call it for its verdict on the register: the tests of `checkContent` pass the date in. Row K1 runs the script only to prove that Node can load it.
- Node runs the script directly, as ticket 01 says of every file under `scripts/`, so Node also loads the content package. Three rules follow for every file under `src/packages/content/`, test files included. Every relative import and re-export is written with its `.ts` extension, for example `./validate-register.ts`. Every type-only import is an `import type`, and a type re-exported from `index.ts` is an `export type`. Outside its test files, the package imports nothing that Node cannot load: no `.css` file, no `?raw` import and no package. A test file there also imports `vite-plus/test` and nothing more. These rules bind the content package only. Files under `src/ui/` write their imports as the rest of `src/ui/` does.
- The deploy script runs it as step 2 through `execFileSync('node', ['scripts/check-content.ts'], { stdio: 'inherit' })`. When the command exits with an error the deploy script prints `check-content failed, nothing was uploaded` and exits with code 1 before the upload.

## The record

PRD source: the "State agency directory" link in "The problem and the value"; FR05, "Other states use the national agency directory at an entry-only coverage tier"; and, for the food-now step, "Elsewhere, offer USAGov's emergency-food starting point, including its web lookup destinations, rather than pretend to know current pickup conditions" with "no stock, appointment, delivery or acceptance is guaranteed".

```ts
// src/packages/content/records/somewhere-else.ts
import type { RouteRecord } from '../types.ts'

export const somewhereElse: RouteRecord = {
  kind: 'route',
  id: 'somewhere-else',
  version: 1,
  owner: 'project owner',
  primarySource: 'state-directory',
  links: [
    { id: 'state-directory', label: 'USAGov: state social services agencies', url: 'https://www.usa.gov/state-social-services' },
    { id: 'emergency-food', label: 'USAGov: emergency food help', url: 'https://www.usa.gov/emergency-food-assistance' },
  ],
  checked: '2026-11-25',
  status: 'directoryEntry',
  applicability: { state: null, county: null, facility: null, program: null, channels: ['directory'] },
  tier: 'entryOnly',
  withdrawn: false,
  place: 'Somewhere else',
  program: null,
  chooserLines: [
    'Open the USAGov state agency directory. Local steps are not reviewed here.',
    'This choice also covers every other California county.',
  ],
  intro: [
    "This site has no reviewed local steps for your place. It does not borrow another county's or another state's instructions.",
    'The official USAGov directory lists the social services agency for each state. Start there to find where food assistance is handled where you live.',
  ],
  channels: [
    {
      id: 'directory',
      kind: 'directory',
      label: "Find my state's agency",
      lines: ['The directory is an outside official site. This site has not reviewed what each state asks for.'],
      action: 'Open the official state agency directory',
      link: 'state-directory',
    },
  ],
  proofReturn: null,
  beforeTrip: [],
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

`register` is `[somewhereElse]` in this ticket. Ticket 08 puts its two records ahead of it.

## Fixed strings

These are exported constants in `strings.ts`, so the banned-phrase test reads them. `{date}` is replaced with `longDate(checked)`. No function in the content package builds a sentence any other way.

| Constant | Text |
|---|---|
| `tierHeadingMaintained` | `Reviewed application navigation` |
| `tierHeadingEntryOnly` | `Official starting point only` |
| `checkedLine` | `Official sources checked {date}.` |
| `noMoneyLine` | `You can start here without entering any money.` |
| `staleMaintainedWarning` | `The steps for this place were last checked on {date}. That is more than 30 days ago, so they are not shown here. Use the official sources below.` |
| `staleEntryWarning` | `These links were last checked on {date}. That is more than 30 days ago. The official pages may have changed.` |
| `withdrawnNotice` | `This route is closed to new use on this site. The official sources are listed below.` |
| `handoffLines` | Three lines: `Each link opens the official site in a new tab. Nothing you typed here is sent with it.` / `Opening a link is not filing. You review, answer and submit on the official site yourself.` / `The official site may ask for an account, contact details or identity questions. Those are its own rules.` |
| `agencyLine` | `The agency decides eligibility and timing. This site does not.` |
| `newTabNote` | `(opens the official site in a new tab)` |
| `linkNotWorking` | `Link not working? The official addresses are written out under Official sources on this page.` |
| `sourcesHeading` | `Official sources` |
| `sourcesIntro` | `If a link does not open, type the address into the browser's address bar.` |
| `releaseCardHeading` | `Release-card coverage is separate` |
| `releaseCardLine` | `A place on this list covers food assistance only. Check your own card and agreement for the fees that apply.` |
| `chooserIntro` | `Pick the place where you will apply. No money questions are asked.` |
| `applyOnlineHeading` | `Apply on the official website` |
| `entryOnlyHeading` | `Find the official starting point` |
| `otherWaysHeading` | `Paper and other ways to apply` |
| `beforeTripHeading` | `Before a trip` |
| `chooseAnotherPlace` | `Choose a different place` |

## Screens

### ExternalLink

```tsx
// src/ui/parts/external-link.tsx
import type { ReactElement } from 'react'

export function ExternalLink(props: { link: OfficialLink; text?: string; variant: 'primary' | 'plain' }): ReactElement
```

- The return type of every component this ticket writes is `ReactElement`, imported as a type from `react`, as ticket 06 says. The global `JSX` namespace is not used.

- It takes an `OfficialLink` object from the register and nothing else, so an address can only come from `content`.
- It renders one `a` with `href` set to the link's address exactly, `target="_blank"`, `rel="noopener noreferrer"` and `referrerpolicy="no-referrer"`. The link text is `text`, or the link's label when `text` is not given, followed by `newTabNote` inside the same `a`.
- Directly beneath the `a` it renders `linkNotWorking` as a line of text in Muted ink. The line is text, not a link, and there is no `#anchor`.
- It has no click handler. Opening a link creates no record and changes no status.
- `variant` picks the `primary` or `plain` class from `controls.module.css`.

### The source index

`SourceIndex` takes a view's `sourceIndex`. It renders the heading `sourcesHeading` at the second level, the line `sourcesIntro`, and a list with one item for each link: the label, then the address written out as plain text on its own line. The address is text and not a link. It has `overflow-wrap: anywhere`, so a long address never causes sideways scroll.

### Choose my assistance route, screen `routes`

- Heading: `Choose my assistance route`. Then the line `chooserIntro`.
- One block for each entry of `routes(todayLocal())`, in order: a `choice` button whose text is the place, followed by ` · ` and the program when the program is not null; then `tierHeading` in bold; then each of `lines` in Muted ink. The button calls `navigate('food', { place: id })`.
- Then the heading `releaseCardHeading` at the second level and the line `releaseCardLine`.
- Then a `plain` button `Back to Start`.
- The screen has no `primary` control and no field.

### Start food assistance, screen `food`

`foodCanShow(memory)` is true when `memory.subject.place` is the id of a route record in the register, withdrawn or not. The screen calls `route(place, todayLocal())` and renders these blocks in this order. A block is left out when the view does not have it.

1. Heading: `Start food assistance`.
2. The place, followed by ` · ` and the program when there is one, in the label register. Then `tierHeading` in bold.
3. `checkedLine`. For the `maintained` and `entryOnly` views, `noMoneyLine` follows it.
4. The `warning` of an `entryOnly` or `staleFallback` view, or the `notice` of a `withdrawn` view, in bold Ink.
5. Each line of `intro`.
6. The three `handoffLines`, once, ahead of the first outside link.
7. A second-level heading: `applyOnlineHeading` for a `maintained` view, `entryOnlyHeading` for an `entryOnly` view. Then the first channel: its lines, and an `ExternalLink` with `variant="primary"`, the channel's `action` as text and the channel's link.
8. When there are more channels: the heading `otherWaysHeading` at the second level, and a list with one item for each further channel: its label in bold, its lines, and an `ExternalLink` with `variant="plain"` and the channel's `action`.
9. `proofReturn`: its heading at the second level, its lines, and one plain `ExternalLink` for each of its links.
10. `beforeTrip`, when it is not empty: the heading `beforeTripHeading` at the second level and the lines as a list.
11. `foodNow`: its heading at the second level, its lines, and a plain `ExternalLink` with its `action`.
12. `agencyLine`.
13. The source index.
14. A `plain` button with the text `chooseAnotherPlace`, which calls `navigate('routes')`.

A `staleFallback` or `withdrawn` view shows blocks 1 to 4, 13 and 14 only. This ticket ships no maintained record, so the browser first shows blocks 8 to 10 in ticket 08.

The line that offers to print or copy work before an outside link is ticket 23's. The print buttons are ticket 08's. The worksheet offer is ticket 21's.

## The older-browser notice

The notice is static markup in `index.html`, inside the app's root element, beneath the name. The app's first render replaces the root's content, which removes the notice. A browser that cannot run the app keeps showing it. The name reaches `index.html` from `app.config.ts` through the build step ticket 01 set up. This ticket types the name nowhere.

The markup holds no inline script, no inline style and no `style` attribute. The root element in `index.html` becomes exactly this. Line breaks and indentation between the tags are free. Every tag, attribute and string is fixed:

```html
<div id="root">
  <div class="fallback">
    <h1>%APP_NAME%</h1>
    <p>The task buttons have not started in this browser.</p>
    <p>This site needs a newer browser with scripts turned on. Until then, these two official pages are a place to start.</p>
    <p><a href="https://www.usa.gov/state-social-services" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Find your state's social services agency on USAGov (opens the official site in a new tab)</a></p>
    <p><a href="https://www.usa.gov/emergency-food-assistance" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Find emergency food help on USAGov (opens the official site in a new tab)</a></p>
    <p>Official sources checked November 25 2026.</p>
  </div>
</div>
```

The name is the one `h1`, written as the token `%APP_NAME%` that ticket 01's build step replaces. Each link is the only content of its own `p`, so the `a` rule in `base.css` gives it the 44 by 44 pixel size. Everything else in `index.html` stays as tickets 01 and 02 left it, the demonstration line below the root included.

`base.css` gains exactly these two rules, after the rules ticket 06 wrote, the last of which is the `#demonstration-notice` rule. No rule of ticket 06 changes, and both rules use only existing tokens:

```css
.fallback { max-width: var(--measure); margin: 0 auto; padding: var(--space-4); }
.fallback a { font-weight: 700; }
```

Fixed content, in order, beneath the name:

1. A line: `The task buttons have not started in this browser.`
2. A line: `This site needs a newer browser with scripts turned on. Until then, these two official pages are a place to start.`
3. A link: `Find your state's social services agency on USAGov (opens the official site in a new tab)`, to `https://www.usa.gov/state-social-services`.
4. A link: `Find emergency food help on USAGov (opens the official site in a new tab)`, to `https://www.usa.gov/emergency-food-assistance`.
5. A line: `Official sources checked November 25 2026.`

Each link has `target="_blank"`, `rel="noopener noreferrer"` and `referrerpolicy="no-referrer"`, the same attributes `ExternalLink` sets. Row C14 compares the two addresses and the date with the register, so a change to the record that is not copied here fails the check.

`scripts/fallback-notice.test.ts` holds rows C14 and B16. A test under `src/packages/content/` cannot hold them, because ticket 02's import rule I2 lets a content file import only paths inside the content package, `app.config` and `vite-plus/test`. The test reads the source `index.html` at the repository root with `readFileSync` from `node:fs`, at the path `new URL('../index.html', import.meta.url)`. It imports `register` and `longDate` from `../src/packages/content/index.ts` and `findBannedPhrases` from `../src/packages/content/banned-phrases.ts`. The notice is the content of the element with the class `fallback`. Its text is that content with the tags removed.

## Banned phrases

```ts
// src/packages/content/banned-phrases.ts
export type BannedPhrase = { id: string; backs: string; pattern: RegExp }
export const bannedPhrases: BannedPhrase[] = [
  { id: 'B01', backs: 'no eligibility claim',
    pattern: /\byou(?:'re| are| will be| may be| might be| could be| should be) (?:likely |probably )?eligible\b/i },
  { id: 'B02', backs: 'no eligibility claim',
    pattern: /\byou (?:will |may |might |could |should |probably |likely )?qualif(?:y|ied)\b/i },
  { id: 'B03', backs: 'no approval claim',
    pattern: /\b(?:will be|are|is|was|has been|have been|get|gets|got) approved\b/i },
  { id: 'B04', backs: 'no approval claim',
    pattern: /\bguaranteed approval\b|\bapproval is (?:certain|likely|automatic)\b/i },
  { id: 'B05', backs: 'wording promises nothing',
    pattern: /\bguarantee(?:s|d)?\b/i },
  { id: 'B06', backs: 'no fee-waiver claim',
    pattern: /\bfees? (?:is|are|will be|has been|have been|gets?) waived\b|\bwill waive\b/i },
  { id: 'B07', backs: 'submitted is not accepted',
    pattern: /\b(?:application|request|form|claim) (?:is|was|has been|will be) (?:accepted|received|processed|complete|completed)\b|\bsuccessfully (?:submitted|filed|sent)\b/i },
  { id: 'B08', backs: 'opening a link is not filing',
    pattern: /\byou(?:'ve| have)(?: now)? (?:applied|filed|submitted)\b|\b(?:filed|submitted|sent) for you\b/i },
  { id: 'B09', backs: 'a deferral is not savings',
    pattern: /\byou(?: will| can| could)? save\b|\bsav(?:es|ed|ing|ings) (?:you|of|money)\b|\bmoney saved\b/i },
  { id: 'B10', backs: 'a zero buffer is not safe',
    pattern: /\b(?:is|are|you're|you are|looks|look) (?:safe|covered|fine|all set|in the clear)\b|\bsafe to\b|\ball[- ]clear\b/i },
  { id: 'B11', backs: 'a lower minimum is not forgiveness',
    pattern: /\bforgiv(?:e|es|en|ing|eness)\b|\bdebt (?:is|was|will be) (?:cancelled|canceled|erased|cleared|wiped)\b/i },
  { id: 'B12', backs: 'never tell someone to acknowledge a disputed debt',
    pattern: /\backnowledg(?:e|es|ed|ing) (?:the|this|that|your|a|any) (?:debt|balance|account)\b|\badmit (?:the|this|that|your) debt\b|\b(?:agree|admit|say|confirm) (?:that )?you owe\b/i },
  { id: 'B13', backs: 'never tell someone to pay a disputed debt',
    pattern: /\b(?:pay|repay|settle|pay off) (?:the|this|that|your|a|any) (?:collector|collection agency|collection|old debt|disputed debt|debt)\b|\bmake a payment (?:to|on|toward|towards) (?:the|this|that|your|a) (?:collector|collection|debt)\b/i },
]
export function findBannedPhrases(text: string): { id: string; sentence: string }[]
```

Rules for `findBannedPhrases`:

- The text is split into sentences at each run of `.`, `!`, `?` or `;`.
- Each pattern is tried on each sentence. A match is a finding, with one exception: it is allowed when the same sentence holds a negation ahead of the match. A negation is one of the words `not`, `no`, `never`, `cannot`, `nor`, `neither`, `without`, or any word that ends in `n't`, matched without regard to case. This is what lets "Submitted does not mean accepted" and "A lower minimum is not forgiveness" stand.
- A negation in an earlier sentence allows nothing.

The test in `banned-phrases.test.ts`:

- It walks every value exported from `src/packages/content/index.ts`, through arrays and objects. It skips functions. It collects every string except the ones under the keys `id`, `url`, `link`, `links` when the entries are ids, `primarySource`, `kind`, `status`, `tier`, `checked`, `owner` and `view`.
- It fails when `findBannedPhrases` returns a finding for any collected string.
- It does not read `index.html`. The notice is checked by row B16 in `scripts/fallback-notice.test.ts`.
- Later tickets add no code here. Their records and constants are read because they are exported from the content package. A ticket that needs a new pattern adds it to the list, which is an addition.

## I/O and edge cases

In rows C8 and C9 the test passes its own register through the last parameter. Its maintained record is `test-place`: tier `maintainedGuide`, status `currentGuidance`, checked `2026-11-25`, one online channel and one link. No test record ships.

Rows C14, B16 and K1 are unit tests under `scripts/`, which the unit test glob from ticket 01 already covers. Every other C row and B row is in the file the Target files table names.

Rows F1 to F14 run under the privacy guard and the accessibility fixture, in a viewport 360 wide and 740 high, with the clock fixed at 2026-12-02 unless the row says otherwise. Rows F1 to F6 use the keyboard only. Ticket 02's privacy guard allows the main-frame navigation of a page the app page opened, and aborts it. The allowance is automatic, so a test does not name the request to the guard, and the guard's other checks still apply to that request. The handoff test asserts on that request itself: one GET, the exact register address, no `Referer` header. This ticket changes no check in the guard. If a handoff row cannot pass without such a change, the ticket stops and asks the owner, because that is a tier 3 change.

| Row | Input or state | Expected outcome |
|---|---|---|
| C1 | `validateRegister()` on the shipped register | An empty list |
| C2 | The shipped register | One record. Its id is `somewhere-else`, version 1, tier `entryOnly`, status `directoryEntry`, checked `2026-11-25`, withdrawn false, primary source `state-directory`, owner `project owner` |
| C3 | Every address in the shipped register | Exactly these two: `https://www.usa.gov/state-social-services` and `https://www.usa.gov/emergency-food-assistance` |
| C4 | `routes('2026-12-02')` | One choice: id `somewhere-else`, place `Somewhere else`, program null, `tierHeading` `Official starting point only`, and the record's two chooser lines |
| C5 | `route('somewhere-else', '2026-12-02')` | View `entryOnly`. `warning` is null. `head.checkedLine` is `Official sources checked November 25 2026.` One channel with id `directory` whose link address is `https://www.usa.gov/state-social-services`. The food-now link address is `https://www.usa.gov/emergency-food-assistance`. `sourceIndex` has two entries, `state-directory` then `emergency-food` |
| C6 | `route('somewhere-else', '2026-12-25')`, then with `'2026-12-26'` | Day 30: `warning` is null. Day 31: the view is still `entryOnly`, the intro and channel are kept, and `warning` is `These links were last checked on November 25 2026. That is more than 30 days ago. The official pages may have changed.` |
| C7 | `route('nope', '2026-12-02')` | null |
| C8 | `route('test-place', today, testRegister)` with today `2026-12-25`, then `2026-12-26` | Day 30: view `maintained` with its channel. Day 31: view `staleFallback` with the warning `The steps for this place were last checked on November 25 2026. That is more than 30 days ago, so they are not shown here. Use the official sources below.`, a `sourceIndex`, and no `channels`, `intro` or `foodNow` key |
| C9 | The `test-place` record with `withdrawn: true`, with today `2026-12-02` and with `2026-12-26` | `routes` leaves it out. `route` gives view `withdrawn` both times, with the notice `This route is closed to new use on this site. The official sources are listed below.` and a `sourceIndex`. Withdrawn wins over stale |
| C10 | `route('somewhere-else', '2026-11-20')`, a date before the checked date | View `entryOnly` with `warning` null |
| C11 | `daysFrom('2026-11-25', '2026-12-25')`; `daysFrom('2026-11-25', '2026-12-26')`; `daysFrom('2026-12-25', '2027-01-24')`; `longDate('2026-11-25')`; `longDate('2027-01-05')`; `isContentDate('2026-02-30')` | 30. 31. 30. `November 25 2026`. `January 5 2027`. false |
| C12 | `validateRegister` on a test register with one fault planted at a time: two records with one id; id `San_Mateo`; version 0 and version 1.5; an owner of spaces; checked `2026-02-30`; an address that starts `http://`, one with `?q=1` and one with `#top`; two links with one id; a `primarySource` that names no link; a channel that names no link; an entry-only route with status `currentGuidance`; a maintained guide whose first channel is of kind `mail`; an empty line | One problem each, of kind `duplicateId`, `badId`, `badVersion` (both), `ownerEmpty`, `badCheckedDate`, `badUrl` (all three), `duplicateLinkId`, `primarySourceMissing`, `linkMissing`, `tierStatusMismatch`, `firstChannelNotOnline`, `emptyText` |
| C13 | `checkContent('2026-12-25')`; `checkContent('2026-12-26')`; `checkContent('2026-12-26', testRegister)` where the only stale record is withdrawn; `checkContent('2026-11-20')` | An empty list. One problem: `stale`, id `somewhere-else`, checked `2026-11-25`, `daysOld` 31. An empty list. One problem: `checkedAfterToday`, id `somewhere-else` |
| C14 | In `scripts/fallback-notice.test.ts`: the source `index.html`, read with `node:fs` | The notice's two `href` values equal the two addresses of the `somewhere-else` record. Both links carry `target="_blank"`, `rel="noopener noreferrer"` and `referrerpolicy="no-referrer"`. The notice holds `Official sources checked ` followed by `longDate` of the record's checked date. The notice holds exactly one `h1`, whose text is `%APP_NAME%`. The file holds no `style` attribute and no inline script |
| C15 | Every text string of the shipped route records, leaving out `id`, `version`, `checked` and addresses | None holds a digit. So no phone number, fee, hour or street number is in a record |
| C16 | The exports of `src/packages/content/index.ts` | They include `routes`, `route`, `register`, `validateRegister`, `checkContent` and the constants. They do not include `bannedPhrases` |
| C17 | `foodCanShow` with `subject.place` null, then `'nope'` | false both times |
| C18 | `foodCanShow` with `subject.place` `'somewhere-else'` | true |
| K1 | In `scripts/check-content.test.ts`: the test runs `node scripts/check-content.ts` as a child process with `spawnSync`, from the repository root, and calls `checkContent` itself with the machine's local date | The process reports no module error. When `checkContent` returns an empty list, which it does on every date from 2026-11-25 through 2026-12-25, the exit code is 0 and the output is exactly one line. Otherwise the exit code is 1 and the output has one line for each problem, each holding the record id |
| B1 | `findBannedPhrases('You are eligible for food help.')` and `('You may qualify.')` | One finding each: `B01`, then `B02` |
| B2 | `('Your request will be approved.')` and `('This is guaranteed approval.')` | `B03`. Then `B04` and `B05` |
| B3 | `('Help is guaranteed.')` | `B05` |
| B4 | `('The fee will be waived.')` | `B06` |
| B5 | `('Your application has been accepted.')` and `('Successfully submitted.')` | `B07` each |
| B6 | `('You have applied.')` and `('It is filed for you.')` | `B08` each |
| B7 | `('You save $37.')` and `('Money saved by waiting.')` | `B09` each |
| B8 | `('Your plan is safe.')` and `('It is safe to wait.')` | `B10` each |
| B9 | `('The rest is forgiven.')` | `B11` |
| B10 | `('Acknowledge the debt in writing.')` and `('Agree that you owe it.')` | `B12` each |
| B11 | `('Pay the collector first.')` and `('Make a payment on the debt.')` | `B13` each |
| B12 | `('Help is not guaranteed.')`; `('Submitted does not mean accepted.')`; `('A lower minimum is not forgiveness.')`; `('No stock, appointment, delivery or acceptance is guaranteed.')`; `('This is a partial list of needs, not an all-clear result.')` | No finding for any of the five |
| B13 | `('This is not income. You are eligible.')` | One finding, `B01`. The negation is in an earlier sentence |
| B14 | `('The agency decides eligibility and timing. This site does not.')` and `('Opening a link is not filing.')` | No finding |
| B15 | Every string the walk collects from the content package | No finding |
| B16 | In `scripts/fallback-notice.test.ts`: the text of the notice in `index.html`, with the tags removed | No finding |
| B17 | The walk, on a test object that holds a banned sentence under the key `lines` and the same sentence under the key `url` | One finding. The `url` value is skipped |
| F1 | Start is opened | The entry `Start food assistance` is shown with its description. Nothing is typed anywhere in rows F1 to F6 |
| F2 | Enter on `Start food assistance` | The heading `Choose my assistance route` is shown and has focus. One place button, `Somewhere else`, with `Official starting point only` and the two chooser lines beneath it. The heading `Release-card coverage is separate` and its line are shown. The address is the origin. `a11y.check('routes/filled')` passes |
| F3 | Enter on `Somewhere else` | The heading `Start food assistance` is shown and has focus. This is the second action from Start. The screen shows `Somewhere else`, `Official starting point only`, `Official sources checked November 25 2026.`, `You can start here without entering any money.`, the two intro lines, the three handoff lines, the heading `Find the official starting point`, the link `Open the official state agency directory (opens the official site in a new tab)` as the one primary control, the heading `Food needed before benefits arrive` with its two lines and its link, the agency line, and `Official sources` with both labels and both addresses written out as text. There is no heading `Paper and other ways to apply` and no worksheet offer. `a11y.check('food/outside-link')` passes |
| F4 | Each outside link on the food screen | `href` equals the register address exactly, with no query. `target` is `_blank`. `rel` holds `noopener` and `noreferrer`. `referrerpolicy` is `no-referrer`. The line `Link not working? The official addresses are written out under Official sources on this page.` follows it |
| F5 | Enter on `Open the official state agency directory` | A new tab makes one GET to exactly `https://www.usa.gov/state-social-services`, with no `Referer` header. The guard aborts it. The first tab still shows the food screen for Somewhere else, its `history.state` is unchanged, and nothing was written to storage |
| F6 | Enter on `Open USAGov emergency food help` | The same as F5, with the address `https://www.usa.gov/emergency-food-assistance` |
| F7 | From the food screen: Back, Back, then Forward twice | The route chooser, then Start, then the chooser, then the food screen for Somewhere else. No reload and no request |
| F8 | Enter on `Choose a different place` | The route chooser is shown |
| F9 | The clock fixed at 2026-12-26, then Start, the chooser and Somewhere else | The chooser still lists the place. The food screen shows the warning `These links were last checked on November 25 2026. That is more than 30 days ago. The official pages may have changed.` and keeps its links and its source index. `a11y.check('food/stale')` passes |
| F10 | The clock fixed at 2026-12-25 | The food screen shows no warning |
| F11 | A browser context with scripts disabled opens the site | The five parts of the notice are shown, in order. Both links have the two addresses and the three attributes. No task button is shown. The test calls `a11y.notApplicable('scripts are disabled')` |
| F12 | Scripts are on. Before the site is opened the test registers a `page.route` handler for every request whose path ends in `.js`. The handler calls `route.fetch()` and then `route.fulfill({ response, body: '' })`, so the status and the headers are the real ones and the script is empty. The request is not aborted, because Chromium logs an aborted load as a console error, which the guard reports | The notice is shown, as in F11, with exactly one `h1`. The guard reports no problem. `a11y.check('fallback/outside-link')` passes |
| F13 | The site is opened normally | The text `The task buttons have not started in this browser.` is not in the document |
| F14 | After a reload on the food screen, then Forward and Back through the old entries | Start is shown each time. A food entry from the earlier page load never shows a place |

Ticket 08 changes the expected values of rows C2, C3, C4, the second and fourth cases of C13, and F2, once the register holds three records.

## Comments

- Done 2026-11-30: `vp run check` exit 0 on 7a68cd7, rerun by the coordinator (465 unit tests in 27 files, 98 Chromium browser tests, 94 of 97 on WebKit); matrix: C1 to C13, C15 and C16 in `route-content.test.ts`, C14 and B16 in `scripts/fallback-notice.test.ts`, K1 in `scripts/check-content.test.ts`, C17 and C18 in `can-show.test.ts`, B1 to B15 and B17 in `banned-phrases.test.ts`, F1 to F14 in `e2e/food-entry-only.spec.ts`, all tested; review: code review by the reviewer agent on opus, pass with follow-ups, fixed in 6bf611e and 7a68cd7 (a negation no longer excuses a banned phrase across `and` or `but`; curly apostrophes are read as straight; every start button is pressed in S17; `badUrl` cases added). One authored record, `somewhere-else`, from PRD lines 19, 98 and 128, checked date 2026-11-25. On WebKit the link component opens its address with no Referer (F5, F6); G19 fails there because it uses a scripted popup, not this component. Departures: `route` results are told apart by their keys, not by a `.view` read, because ban B45 flags that text; `routes(today)` ignores `today`; two earlier suites were updated for the new buttons and screens with no expectation removed. For the owner at Gate 1: the start entry says money questions are optional while the chooser says none are asked, and Somewhere else says it also covers every other California county before ticket 08 adds San Mateo; unverified: the chooser and the food screen were not looked at by eye; real Safari was not run.
- Superseded in part 2026-12-03: the owner removed San Mateo County, Indiana and Second Harvest from the build and replaced them with California-wide food assistance by ZIP code or county (`spec.md`, Revised Plan, entry 2026-12-03; tickets 39 and 40). The San Mateo and Indiana wording written here is replaced by the strings of tickets 39 and 40. The hand-off lines, the chooser's shape and the Somewhere else wording stay. No box is changed and the ticket is not reopened.
