# 06: Shell, design primitives, start screen

**What to build:** The frame every later screen sits in. A person opens the site and sees the start screen: the question "What do you need today?", a line saying no account, phone or AI is needed, a line saying a reload loses work, and one button for each task that works in the current build. They can open About and limits, read what the site does not do, and come back with the browser's Back button with no reload. The address never changes. When a screen changes, focus moves to the new heading and the page title changes. If a screen breaks, they see an error screen that keeps their work, with a way back to Start and a reload button that asks first. This ticket writes the closed screen list, the history rules, the in-memory holder for a screen's subject, the base styles from the tokens in `DESIGN.md`, the native control styles, and the shared accessibility fixture that every later browser suite runs. At the end of this ticket Start shows no task button yet, because no task screen is built. Ticket 07 turns on the first one.

**Blocked by:** 01, 02

**Status:** done

**Claimed by:** claude@local, 2026-11-30

**Baseline:** da6b575cc40487bd345adc0b9d55623e6c45c5c2

**Phase:** 1

**Verify:** 2

**Decision references:** spec: Revised Plan; One static document; Module layout (the frozen contracts, ticket 06: the screen list); Shared parts and accessibility; Privacy by construction (the rows Nothing in URLs and No persistence); Name and configuration; Build, check and deploy (the paragraph on where the cross-cutting pieces are built); Experience Acceptance; Open Points rows on the colour values and on screen ids. `DESIGN.md`: Visual system (Colour, Type, Layout), Words, Screens, States, Interaction and accessibility, and the Acceptance rows for a narrow phone, 200 percent text, keyboard and contrast. PRD: FR01, FR07, FR08, FR09, AC9, AC10. `docs/stack.md`: the Navigation, Styling and Browser tests rows. `docs/adr/0002-plain-react-on-vite-plus.md`. `CONTEXT.md`: Key decisions on one static document and on the working name. `.agents/rules/product-invariants.md`: 5, 8. Review round 2: F105, F111, F116, F117.

- [x] The files under Target files exist. `history` and `location` are read and written only in `src/ui/shell/history.ts`.
- [x] `src/ui/shell/screens.ts` holds the closed screen list from the Screen id table, id for id, and registers exactly two screens: `start` and `about`.
- [x] The shell follows every rule under History rules. The address is the origin alone after every step, and `history.state` holds only the three keys.
- [x] The holder matches The in-memory holder section. No module-level variable holds a subject.
- [x] `tokens.css` and `base.css` match the Base styles section, value for value. No file this ticket adds contains `transition`, `animation`, `@keyframes` or `scroll-behavior`.
- [x] The start screen shows the fixed strings from The start screen section and only the entries whose screen is registered. In this ticket that is none.
- [x] About and limits shows the fixed strings from the About and limits section, in order.
- [x] The error boundary sits inside the holder's provider. The error screen matches The error screen section.
- [x] `e2e/accessibility-fixture.ts` matches The shared accessibility fixture section. Every browser test that exists after this ticket, the ones from tickets 01 and 02 included, imports `test` and `expect` from it and calls `a11y.check` or `a11y.notApplicable`. Rule T1 in `scripts/source-bans.test.ts` reads as that section restates it.
- [x] The named check passes: `pnpm check` runs the e2e suite `start` (file `e2e/start.spec.ts`) at a viewport of 360 by 740, using the keyboard only, and it is green under the privacy guard.
- [x] `pnpm check` also runs the unit suites `shell-history`, `design-tokens` and `start-entries`, and the first-load size assertion still passes.
- [x] Every row in the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids each test file covers.
- [x] The contrast rows T1 to T7 pass with the values in `DESIGN.md`. If one fails, the ticket stops and asks the owner. It does not change a colour.
- [x] The demonstration line and the no-index tag from ticket 02 are still present on every screen, with their wording unchanged.
- [x] The name of the site is read from `app.config.ts`. The working name appears in no file this ticket adds or changes.
- [x] No dependency is added.
- [x] One independent review of the diff is recorded in the ticket before it is marked done.

## Target files

File names are lowercase with hyphens. Unit tests sit beside the code. Stylesheets sit in `src/ui/styles/`. Browser tests end in `.spec.ts`.

| File | Holds |
|---|---|
| `src/ui/styles/tokens.css` | The custom properties in Base styles |
| `src/ui/styles/base.css` | The element rules in Base styles |
| `src/ui/styles/global.css` | Deleted. Its one rule, the font stack, is now in `base.css` |
| `src/ui/styles/print.css` | Not changed. It stays as ticket 01 wrote it until ticket 09 |
| `src/ui/styles/tokens.test.ts` | Unit suite `design-tokens`: rows T1 to T8 |
| `src/ui/parts/controls.module.css` | The classes `primary`, `choice` and `plain` |
| `src/ui/shell/screens.ts` | `SCREEN_IDS`, `ScreenId`, `isScreenId`, `ScreenDef`, `Registry`, and the registry `screens` |
| `src/ui/shell/memory.tsx` | The holder: types, `MemoryProvider`, `useMemory` |
| `src/ui/shell/history.ts` | The only code that touches `history` and `location` |
| `src/ui/shell/resolve-entry.ts` | `resolveEntry`, a pure function |
| `src/ui/shell/resolve-entry.test.ts` | Unit suite `shell-history`: rows H1 to H10 |
| `src/ui/shell/shell.tsx` | The component tree, the current screen, `useNavigate`, `useScreen` |
| `src/ui/shell/frame.tsx`, `frame.module.css` | The strip, the main region and the foot |
| `src/ui/shell/screen-heading.tsx` | The `h1` that takes focus |
| `src/ui/shell/error-boundary.tsx`, `error-screen.tsx` | The boundary and its screen |
| `src/ui/screens/start/start.tsx`, `start.module.css` | The start screen |
| `src/ui/screens/start/start-entries.ts` | The entry list and `visibleEntries` |
| `src/ui/screens/start/start-entries.test.ts` | Unit suite `start-entries`: rows N1 to N3 |
| `src/ui/screens/about/about.tsx` | About and limits |
| `src/main.tsx` | Changed: the stylesheet imports, the root option and the shell. See The entry script |
| `src/ui/shell/app.tsx` | Deleted. `Shell` takes the place of ticket 01's `App` |
| `e2e/accessibility-fixture.ts` | The shared accessibility fixture |
| `e2e/start.spec.ts` | Browser suite `start`: rows S1 to S18 |
| `e2e/smoke.spec.ts` | Changed: import `test` and `expect` from the accessibility fixture. Two assertions change: the page title equals `Start - <name>`, and the one level 1 heading has the text `What do you need today?`. Each test that opens `/` calls `a11y.check('start/empty')`. The 404 test calls `a11y.notApplicable('static 404 document')` |
| `e2e/privacy-guard.spec.ts` | Changed: import `test` and `expect` from the accessibility fixture. The seeded journey and the reload check call `a11y.check('start/empty')`. Each self-test calls `a11y.notApplicable('guard self-test')`. One assertion changes: in ticket 02's row G1, `history.state` is no longer `null`. It is `{ app: true, screen: 'start', load }` with a load id of 16 hex characters. No check in the guard changes |
| `scripts/source-bans.test.ts` | Changed: the case for rule T1, as The shared accessibility fixture section restates it. Row R1 |

## The entry script

`src/main.tsx` imports, in this order, `./ui/styles/tokens.css`, `./ui/styles/base.css` and `./ui/styles/print.css`. `src/ui/styles/global.css` is deleted and its import removed. No stylesheet uses `@import`, which ticket 02's row B32 bans.

```tsx
// src/main.tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './ui/styles/tokens.css'
import './ui/styles/base.css'
import './ui/styles/print.css'
import { Shell } from './ui/shell/shell'

const root = document.getElementById('root')
if (root === null) throw new Error('root element missing')
createRoot(root, { onCaughtError: () => {} }).render(
  <StrictMode>
    <Shell />
  </StrictMode>,
)
```

An error caught by the boundary is never written to the console, because an error message can carry what a person typed (invariant 5). `onCaughtError` is a handler that does nothing, so React's default, which writes a caught error with `console.error`, does not run. Uncaught errors keep React's default.

## Screen id table

This is the closed screen list, frozen at the end of phase 1. Adding a screen is an addition and needs no stop. A rename, a removal or a change of meaning stops the ticket, which asks the owner. Ids are private: they appear in `history.state` and nowhere a person can see.

"Needs from memory" is the screen's `canShow` rule. A screen whose rule fails is never shown: the shell opens Start in its place. The ticket in the last column writes the screen and its `canShow`, following this table. Rules that mention the session apply from ticket 10, which puts the session in the holder.

| Id | Screen in `DESIGN.md` | Title | Needs from memory to be shown | Built in |
|---|---|---|---|---|
| `start` | Start | Start | Nothing | 06 |
| `enter` | Enter money and costs | Enter money and costs | Nothing | 14, 15 |
| `picture` | Will my money last? | Will my money last? | A session with a plan and a snapshot, so that `toForecastInput(session)` is not null | 10 |
| `request` | Prepare my request | Prepare my request | `subject.costId` names a cost in the session | 17 |
| `card-bill` | Ask about my card bill | Ask about my card bill | Nothing | 19 |
| `routes` | Choose my assistance route | Choose my assistance route | Nothing | 07 |
| `food` | Start food assistance | Start food assistance | `subject.place` is the id of a route record in the register | 07, 08 |
| `record` | Record what happened | Record what happened | Nothing | 22 |
| `week-sheet` | My week sheet, the screen where the parts to print are chosen | My week sheet | `toReturnValues(session)` is not null | 23 |
| `sheet` | My week sheet, its preview. It is the one preview screen for every sheet | Sheet preview | `subject.sheet` is set to a sheet that can be built from memory | 09 |
| `copy` | None. It is the copy-by-hand view that the Print section of `DESIGN.md` names | Copy by hand | `subject.sheet` is set to a sheet that can be built from memory | 09 |
| `update` | Update from today | Update from today | A session with a plan and a snapshot | 28 |
| `continue` | Continue my work | Continue my work | Nothing | 27 |
| `card-guide` | Get my remaining balance | Get my remaining balance | Nothing | 20 |
| `bank` | Do I want a bank account? | Do I want a bank account? | Nothing | 20 |
| `clear` | Clear my work | Clear my work | Work in memory, meaning `isEmptySession(session)` is false | 10 |
| `about` | About and limits | About and limits | Nothing | 06 |

The error screen is not in the list. The boundary renders it, and no history entry names it. My week sheet in `DESIGN.md` is two screens here: `week`, where a person chooses the parts to print, and `sheet`, the preview that every sheet shares. The copy-by-hand view is not a row in the `DESIGN.md` screen table, and it has the id `copy`. Where ticket 09 writes `preview`, the id is `sheet`. Where ticket 23 writes `<week>`, the id is `week`.

```ts
// src/ui/shell/screens.ts
import type { ComponentType } from 'react'
import type { Memory } from './memory'

export const SCREEN_IDS = [
  'start', 'enter', 'picture', 'request', 'card-bill', 'routes', 'food', 'record',
  'week-sheet', 'sheet', 'copy', 'update', 'continue', 'card-guide', 'bank', 'clear', 'about',
] as const
export type ScreenId = (typeof SCREEN_IDS)[number]
export function isScreenId(value: unknown): value is ScreenId

export type ScreenDef = {
  id: ScreenId
  /** The page title, from the Title column. */
  title: string
  canShow: (memory: Memory) => boolean
  Component: ComponentType
}
/** Only built screens are in the registry. An id with no entry cannot be shown. */
export type Registry = Partial<Record<ScreenId, ScreenDef>>
export const screens: Registry
```

In this ticket `screens` has `start` and `about`, each with `canShow: () => true`.

## History rules

`src/ui/shell/history.ts` exports these and nothing else touches `history` or `location`:

```ts
export type EntryState = { app: true; screen: ScreenId; load: string }
export function makeLoadId(): string
export function writeFirstEntry(loadId: string): void          // history.replaceState(state, '')
export function pushEntry(screen: ScreenId, loadId: string): void   // history.pushState(state, '')
export function replaceWithStart(loadId: string): void         // history.replaceState(state, '')
export function onEntry(listener: (state: unknown) => void): () => void   // popstate, returns the remover
export function reloadPage(): void                             // location.reload()
```

```ts
// src/ui/shell/resolve-entry.ts
export type Resolution = { screen: ScreenId; replace: boolean }
export function resolveEntry(state: unknown, loadId: string, memory: Memory, registry: Registry): Resolution
```

1. The state object has exactly three keys: `app`, always `true`; `screen`, an id from the closed list; and `load`, the page-load id. It never holds a value a person entered, a place, a cost, a sheet or any other subject. This is the shape ticket 02's privacy guard allows under its `history-state` check, and every screen id and load id this ticket writes matches the guard's two patterns.
2. The page-load id is made once at startup by `makeLoadId`: eight random bytes from `crypto.getRandomValues`, written as 16 lowercase hex characters.
3. `pushState` and `replaceState` are always called with two arguments, the state and an empty string. Each call sits on one line with the state as one plain expression, as ticket 02's row B36 requires. No address is ever passed, so the address stays the origin with no path, query or fragment. There is no `#anchor` link and no router library.
4. Startup: make the load id, call `writeFirstEntry`, and show Start. Every page load opens Start, whatever state the current entry held before.
5. `navigate(to, subject?)` is the one way a screen changes the screen. It first merges `subject` into the holder. If `to` is not in the registry, or its `canShow` is false for the merged memory, the target is `start`. If the target is the current screen, no entry is written and the screen is shown again with the new subject. Otherwise the shell calls `pushEntry` and shows the target.
6. On `popstate` the shell calls `resolveEntry`. The entry is shown as it is only when its state is a plain object with exactly the three keys, `app` is `true`, `load` equals the current load id, `screen` is in the closed list and in the registry, and that screen's `canShow` is true for the current memory. The result is then `{ screen, replace: false }`. In every other case the result is `{ screen: 'start', replace: true }`: the shell calls `replaceWithStart` and shows Start. This covers an entry written by an earlier page load, an unknown screen id, a screen that is not built, and a screen that cannot be shown with the current memory.
7. Back and Forward cause no reload and no request.
8. An entry carries no subject. A screen reached by Back or Forward shows the subject the holder has now. The shell keeps no subject per entry.
9. After every screen change, Back and Forward included, the shell sets `document.title` to `<title> - <name>`, where `<title>` is the screen's Title and `<name>` is `name` from `app.config.ts`. It then moves focus to the screen's `h1` and scrolls the window to the top. On the first render of a page load the title is set and focus is not moved.
10. Every screen renders its `h1` through `ScreenHeading`, which sets `tabindex="-1"` so that script can focus it. A screen has one `h1`.
11. The component that sets the title and moves focus sits inside the error boundary.
12. The leave rules, the leave-page prompt, `pagehide` and the back/forward cache are ticket 10's. This ticket adds none of them.

## The in-memory holder

```ts
// src/ui/shell/memory.tsx
import type { ReactElement, ReactNode } from 'react'

/** Which sheet the preview screen shows. Ticket 09 replaces `kind: string` with its closed list of
 *  sheet kinds. That narrowing is expected and is not a change. `ref` is a route record id for a
 *  route sheet and null for a week sheet. Ticket 23 adds an optional `options` field, which is an
 *  addition. The value is always this object and never a bare kind. */
export type SheetSubject = { kind: string; ref: string | null }

/** What a screen is about. Held in memory only, never in history and never in the address. */
export type Subject = {
  place: string | null        // a route record id, for `food`
  costId: string | null       // a cost id, for `request`
  sheet: SheetSubject | null  // for `sheet`
}
export const emptySubject: Subject = { place: null, costId: null, sheet: null }

/** Ticket 10 adds `session` here. */
export type Memory = { subject: Subject }

export function MemoryProvider(props: { children: ReactNode }): ReactElement
export function useMemory(): Memory
```

```ts
// src/ui/shell/shell.tsx
import type { ReactElement } from 'react'

export function Shell(): ReactElement
export function useNavigate(): (to: ScreenId, subject?: Partial<Subject>) => void
export function useScreen(): ScreenId
```

- A component's return type is written `ReactElement`, imported as a type from `react`. The global `JSX` namespace does not exist with the React 19 types that ticket 01 installs.
- The memory is React state inside `MemoryProvider`. No module-level variable holds it.
- The subject changes only through `navigate`. A later ticket that needs another subject field adds it, which is an addition.
- The tree is `MemoryProvider`, then the error boundary, then the frame, then the current screen. The provider is outside the boundary, so a thrown screen does not lose the memory.
- A reload starts with `emptySubject`.

## Base styles

`tokens.css`, written as it stands. The eight colours are the values in `DESIGN.md`.

```css
:root {
  --paper: #F3F5F1;
  --field: #FFFFFF;
  --ink: #19241F;
  --muted-ink: #53635A;
  --action: #315E48;
  --on-action: #FFFFFF;
  --rule: #CBD3CC;
  --field-border: #6F7B73;

  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-5: 1.5rem;
  --space-6: 2rem;
  --space-7: 3rem;

  --font: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --text-body: 1.125rem;
  --line-body: 1.6;
  --text-figure: 1.5rem;
  --text-label: 1rem;
  --text-h1: 1.75rem;
  --text-h2: 1.25rem;

  --measure: 36rem;
  --control: 2.75rem;
  --edge: 0.0625rem;
  --radius: 0.375rem;
  --focus-inner: 0.125rem;
  --focus-outer: 0.1875rem;
}
```

`base.css` holds these rules and no others in this ticket. Ticket 07 adds two `.fallback` rules after them, for the older-browser notice, and changes none of these:

```css
*, *::before, *::after { box-sizing: border-box; }
html { font-family: var(--font); font-size: 100%; -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
body { margin: 0; background: var(--paper); color: var(--ink); font-size: var(--text-body); line-height: var(--line-body); }
h1 { margin: 0 0 var(--space-4); font-size: var(--text-h1); line-height: 1.25; font-weight: 700; }
h2 { margin: var(--space-6) 0 var(--space-3); font-size: var(--text-h2); line-height: 1.3; font-weight: 700; }
p, ul, ol { margin: 0 0 var(--space-4); max-width: 65ch; }
ul, ol { padding-left: var(--space-5); }
a { color: var(--ink); text-decoration: underline; }
a, button { display: inline-flex; align-items: center; min-height: var(--control); min-width: var(--control); }
button { font: inherit; color: inherit; cursor: pointer; }
:focus-visible { outline: var(--focus-outer) solid var(--ink); outline-offset: var(--focus-inner); box-shadow: 0 0 0 var(--focus-inner) var(--field); }
dialog { max-width: min(var(--measure), calc(100vw - 2rem)); padding: var(--space-5); border: var(--edge) solid var(--ink); border-radius: var(--radius); background: var(--field); color: var(--ink); }
dialog::backdrop { background: rgb(25 36 31 / 0.6); }
#demonstration-notice { max-width: var(--measure); margin: 0 auto; padding: 0 var(--space-4) var(--space-4); color: var(--muted-ink); font-size: var(--text-label); }
```

`controls.module.css` holds three classes, used on native `button` and `a` elements:

| Class | Declarations |
|---|---|
| `primary` | `display: flex; width: 100%; min-height: var(--control); margin-top: var(--space-3); padding: var(--space-3) var(--space-4); border: var(--edge) solid var(--action); border-radius: var(--radius); background: var(--action); color: var(--on-action); font-weight: 700; text-align: left; text-decoration: none` |
| `choice` | The same as `primary`, with `border-color: var(--field-border); background: var(--field); color: var(--ink)` |
| `plain` | `min-height: var(--control); min-width: var(--control); margin-top: var(--space-3); padding: var(--space-2) 0; border: 0; background: none; color: var(--ink); font-weight: 700; text-align: left; text-decoration: underline` |

Rules that go with the styles:

- One column. The frame's column is `max-width: var(--measure)`, centred with `margin: 0 auto`, with `padding: var(--space-4)`. Text is left-aligned. A wide screen gets margins and never a second column.
- A link or a button is never placed inside a sentence. Each is a control on its own line, so it can be 44 by 44 CSS pixels.
- A screen has at most one `primary` control. Other actions use `plain`. A list of choices uses `choice`.
- Links are Ink and underlined. The Action colour is used only as the fill of a `primary` control.
- Helper text uses `color: var(--muted-ink)`. No text is smaller than 1rem.
- The label register is `font-size: var(--text-label); font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted-ink)`.
- There is no shadow other than the focus ring's inner line, no image, no icon, no transition and no animation.
- The print stylesheet is ticket 09's. This ticket adds no `@media print` rule.

The frame, on every screen:

- A `header` strip in the label register that shows `name` from `app.config.ts`. Ticket 10 adds the word FICTIONAL to it.
- A `main` region that holds the screen.
- A `footer` that holds the foot actions. A foot action is `{ label, to, subject? }` and is shown only when `to` is in the registry and its `canShow` is true for the current memory. This ticket adds one: `About and limits`, which opens `about`. Ticket 10 adds `Clear my work`, which opens `clear`. No ticket adds a print action to the foot.
- The demonstration line and the no-index tag are ticket 02's, and their wording does not change. The demonstration line is the paragraph ticket 02 wrote in `index.html` straight after the root element, with the id `demonstration-notice`. It stays there, so it shows before the app starts and on the error screen. The foot does not render it again. The last rule in `base.css` lines it up with the frame's column, beneath the foot actions. This ticket does not change `index.html`.

## The start screen

Title `Start`. Heading: `What do you need today?`

Two lines beneath the heading, in Muted ink:

1. `No account, personal phone or AI needed.`
2. `Nothing you type is saved. Closing or reloading this page loses your work, so print or copy what you need before you leave.`

Then the entries. Each entry is one `choice` button with the label, and one line of description beneath it in Muted ink, tied to the button with `aria-describedby`. Start is a chooser, so no entry uses `primary`. This follows the one-primary-button rule in `DESIGN.md` over sketch w1, which draws four filled buttons.

```ts
// src/ui/screens/start/start-entries.ts
export type StartEntry = { id: string; label: string; description: string; to: ScreenId; subject?: Partial<Subject> }
export const startEntries: StartEntry[]
export function visibleEntries(entries: StartEntry[], registry: Registry): StartEntry[]
```

`visibleEntries` returns, in list order, the entries whose `to` is in the registry. When it returns none, the list is left out and nothing takes its place. A phase never ships a dead button.

| Order | Id | Label | Description | Opens | In the code from |
|---|---|---|---|---|---|
| 1 | `money` | `Work on my money` | `See what can be used and what needs to last.` | `enter` | 06 |
| 2 | `food` | `Start food assistance` | `Choose an official online or paper route. Money questions are optional.` | `routes` | 06 |
| 3 | `card-bill` | `Ask about a card bill` | `Prepare a hardship request. No account link needed.` | `card-bill` | 06 |
| 4 | `continue` | `Continue my work` | `Re-enter the return values from my paper sheet. No stored session is needed.` | `continue` | 06 |
| 5 | `card-terms` | `Check release-card terms` | `Balance-return options and bank-account questions.` | `card-guide` | 06 |
| 6 | `example` | `Try a fictional example` | `Dana and Renee are made up. Their numbers show how the site works.` | Set by ticket 10 | 10 |
| 7 | `blank-sheet` | `Print a blank week sheet` | `Fill it in by hand. Nothing is typed.` | `sheet`, with the subject `{ sheet: { kind: 'blankWeekSheet', ref: null } }` | 09 |

Rows 1 to 5 are in `startEntries` in this ticket and stay hidden until their screen is registered. Rows 6 and 7 are the fixed wording and order for tickets 10 and 09, which add them to the list, because loading an example needs the session and the sheet subject needs ticket 09's sheet kinds.

## About and limits

Title and heading: `About and limits`. Three headings at the second level, each followed by a list. The strings are fixed.

`What this site does not do`

1. `It does not move money or make payments.`
2. `It does not file, sign or submit an application for you.`
3. `It does not negotiate with anyone for you.`
4. `It does not decide whether you are eligible for anything, and it does not promise help.`
5. `It does not rank legal obligations or interpret court orders.`
6. `It uses no AI.`

`What happens to what you type`

1. `There is no account and no sign-in.`
2. `What you type stays in this browser tab's memory. It is not saved and it is not sent anywhere.`
3. `Closing or reloading this page loses your work. Paper is the way to keep it.`
4. `Official sites open in a new tab. They receive only what you type there yourself.`
5. `The company that hosts this site keeps ordinary connection records, such as the time and the internet address of your device. They contain nothing you type.`

`What to keep off this site`

1. `The site does not ask for your name, birth date, address, Social Security number, card number or case number. Do not type them into any box.`
2. `Memory is not a vault. A shared computer or a shared printer can show your work to someone else.`

One `primary` button at the end: `Back to Start`, which calls `navigate('start')`.

## The error screen

The boundary is a class component in `error-boundary.tsx`. It catches an error thrown while a screen renders or in a screen's effect. It writes nothing to the console itself. Any screen change resets it.

The error screen sets the title `Something went wrong - <name>` and moves focus to its heading. Its title write is wrapped so that a failing write cannot throw again.

- Heading: `Something went wrong on this screen`
- Line: `Your work is still in this tab.`
- `primary` button: `Go back to Start`. It resets the boundary and calls `navigate('start')`. The memory is kept and nothing reloads.
- `plain` button: `Reload the page`, with the line `Reloading clears your work.` beneath it. It opens a native `dialog` with `showModal()`.
- The dialog. Heading at the second level: `Reload and clear my work?` Line: `Reloading clears the work in this tab. It cannot reach printed copies, pages waiting in a printer queue, downloads or browser history.` Two buttons, in this order: `Keep my work`, which closes the dialog and returns focus to `Reload the page`, and `Reload and clear my work`, which calls `reloadPage()`. Escape closes the dialog and keeps the work.

Ticket 23 adds the copy-by-hand view above these controls. Ticket 10 adds the test that a thrown screen keeps the session.

How the browser test reaches the error screen: it arms a one-time throw on the next write to `document.title`, with `page.evaluate` and `Object.defineProperty`, then opens About. The title effect throws inside the boundary, by history rule 11. The export holds no test-only screen and no test-only switch. The caught error writes nothing to the console, by the root option in The entry script, so the test runs under the guard unchanged. The guard is never turned off and no check in it changes. Row S12 also asserts that no console message was logged.

## The shared accessibility fixture

```ts
// e2e/accessibility-fixture.ts
// `test` extends the guarded `test` that `./privacy-guard.ts` exports, so a suite imports one `test`
// and runs under both. `expect` is the guard's `expect`, exported again. This file does not import
// `@playwright/test`.
export const test
export { expect }
export type A11y = {
  /** label is '<screen id>/<state>', for example 'start/empty'. */
  check(label: string): Promise<void>
  notApplicable(reason: string): void
}
```

- From this ticket on, rule T1 of ticket 02 reads: `@playwright/test` is imported only by `e2e/privacy-guard.ts` and `playwright.config.ts`; `e2e/accessibility-fixture.ts` imports `test` and `expect` from `./privacy-guard.ts` and from nowhere else, and does not import `@playwright/test`; and every `e2e/*.spec.ts` imports `test` and `expect` from `./accessibility-fixture.ts` only, so a spec that imports them from `./privacy-guard.ts` is reported. Any Playwright type the fixture needs comes through the guard's exports or is inferred. Its one other import is `@axe-core/playwright`. The case in `scripts/source-bans.test.ts` is changed to hold this. Every browser test still runs under the guard, and rules T2 and T3 do not change.
- The state in a label is one of this closed list, from the States section of `DESIGN.md`: `empty`, `filled`, `partial`, `unresolved`, `error`, `fictional`, `stale`, `withdrawn`, `after-print`, `outside-link`. The screen part is a screen id, or `error-screen` for the error screen, or `fallback` for the notice ticket 07 adds. A label of any other shape fails the test.
- A suite calls `a11y.check` once for each screen and state it visits. A test that ends with no call to `check` or `notApplicable` fails.
- `check` runs the same four checks under three conditions, in this order, and then restores the viewport and the font size the test had:
  1. a viewport 320 wide and 640 high;
  2. a viewport 1280 wide and 800 high;
  3. a viewport 640 wide and 800 high with the root font size doubled, set in script as `document.documentElement.style.fontSize = '200%'` and cleared afterwards. The policy allows a style set through the element's style property. The fixture never uses `addStyleTag` and never bypasses the policy.
- The four checks:
  1. axe, through `@axe-core/playwright`, with the tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and `wcag22aa`, no rule turned off, and zero violations;
  2. no sideways scroll: `document.documentElement.scrollWidth` is not greater than `document.documentElement.clientWidth`;
  3. every visible control is at least 44 by 44 CSS pixels by `getBoundingClientRect()`. The controls are `a[href]`, `button`, `input`, `select`, `textarea`, `summary`, `[role="button"]` and any element with a `tabindex` other than `-1`. For a radio button or a checkbox the box measured is its `label`;
  4. the page has exactly one `h1`.
- Each call adds a test annotation of type `a11y` with the label, so ticket 30 can build its table of screens by states.
- If axe cannot run under the policy, the ticket stops and asks the owner. It does not loosen or bypass the policy.

## I/O and edge cases

Rows S1 to S18 run in a viewport 360 wide and 740 high. They use only the keyboard (Tab, Shift+Tab, Enter, Space, Escape) and the browser's Back, Forward and reload. `<name>` is `name` imported from `app.config.ts`. "The window mark survives" means a property the test set on `window` is still there, which shows that nothing reloaded.

| Row | Input or state | Expected outcome |
|---|---|---|
| H1 | `resolveEntry(null, 'L1', memory, registry)` | `{ screen: 'start', replace: true }` |
| H2 | State `{ app: true, screen: 'about', load: 'L1' }`, load id `L1`, `about` registered with `canShow` true | `{ screen: 'about', replace: false }` |
| H3 | The H2 state with load id `L2` | `{ screen: 'start', replace: true }` |
| H4 | The H2 state with `screen: 'zz-not-a-screen'` | `{ screen: 'start', replace: true }` |
| H5 | The H2 state with `screen: 'enter'` and a registry that has no `enter` | `{ screen: 'start', replace: true }` |
| H6 | The H2 state with `screen: 'food'`, registered with a `canShow` that returns false | `{ screen: 'start', replace: true }` |
| H7 | The H2 state with a fourth key, `place: 'x'` | `{ screen: 'start', replace: true }` |
| H8 | A state that is a string, a number, an array, and an object with no `load` key | `{ screen: 'start', replace: true }` each time |
| H9 | The H2 state with `app: 'yes'`, and with `app: false` | `{ screen: 'start', replace: true }` each time |
| H10 | State `{ app: true, screen: 'start', load: 'L1' }`, load id `L1` | `{ screen: 'start', replace: false }` |
| T1 | Contrast of `--ink` on `--paper`, computed in the test from the values in `tokens.css` with the WCAG formula | At least 4.5. Cut to one decimal it is 14.5 |
| T2 | `--muted-ink` on `--paper` | At least 4.5. Cut to one decimal it is 5.8 |
| T3 | `--on-action` on `--action` | At least 4.5. Cut to one decimal it is 7.4 |
| T4 | `--field-border` on `--paper` | At least 3. Cut to one decimal it is 4.0 |
| T5 | `--ink` on `--field`, and `--muted-ink` on `--field` | Both at least 4.5 |
| T6 | `--field-border` on `--field` | At least 3 |
| T7 | The eight colour tokens | Equal the eight values in the `DESIGN.md` colour table, as literals in the test |
| T8 | The text of `tokens.css` and `base.css`, read with a `?raw` import | Neither contains `transition`, `animation`, `@keyframes` or `scroll-behavior` |
| R1 | The T1 case in `scripts/source-bans.test.ts`: an `e2e/x.spec.ts` text that imports `test` from `./privacy-guard.ts`, one that imports from `@playwright/test`, and the real `e2e/` tree | The rule reports the first two. No hit on the real tree |
| N1 | `visibleEntries(startEntries, { start, about })` | An empty list |
| N2 | `visibleEntries(startEntries, registry)` with a fake `routes` added | One entry, with the label `Start food assistance` |
| N3 | `visibleEntries` with fake `card-guide`, `routes` and `enter` added | Three entries in this order: `Work on my money`, `Start food assistance`, `Check release-card terms` |
| S1 | The site is opened | The heading is `What do you need today?`. The title is `Start - <name>`. The strip shows `<name>`. Both intro lines are shown. No task entry is shown. The address is the origin with a single slash. `history.state` is exactly `{ app: true, screen: 'start', load }` with a load id of 16 lowercase hex characters. Focus is on `body`. `a11y.check('start/empty')` passes |
| S2 | Tab to `About and limits` | The button has focus with a solid outline 3px wide in `rgb(25, 36, 31)` and a box shadow in `rgb(255, 255, 255)` |
| S3 | Enter on `About and limits` | The heading `About and limits` is shown and has focus. The title is `About and limits - <name>`. The address is unchanged. `history.state.screen` is `about` and `history.length` has grown by 1. No request was made |
| S4 | On About | The three second-level headings and the 13 fixed lines are shown in order. `a11y.check('about/filled')` passes |
| S5 | Back from About | Start is shown with focus on its heading. The window mark survives. No request was made |
| S6 | Forward | About is shown with focus on its heading. The window mark survives |
| S7 | Enter on `About and limits` while About is showing | `history.length` does not change. Focus moves to the heading |
| S8 | Enter on `Back to Start` on About | Start is shown. `history.length` has grown by 1 |
| S9 | Reload while About is showing | Start is shown. `history.state.screen` is `start` and its load id differs from the one before the reload |
| S10 | Open About, go Back to the first entry, reload there, then go Forward to the About entry from the earlier load | Start is shown, not About. `history.state` is `{ app: true, screen: 'start', load }` with the current load id |
| S11 | The test pushes an entry with `screen: 'zz-not-a-screen'` and the current load id, goes Back, then Forward | Start is shown and that entry's state is replaced with the Start state |
| S12 | The one-time title throw is armed, then Enter on `About and limits` | The heading `Something went wrong on this screen` is shown and has focus. `Your work is still in this tab.` is shown. The controls are `Go back to Start` then `Reload the page`. The demonstration line is still shown. No console message of any type was logged. `a11y.check('error-screen/error')` passes |
| S13 | Enter on `Go back to Start` on the error screen | Start is shown. The window mark survives |
| S14 | The error screen again, then Enter on `Reload the page` | The dialog opens with the heading `Reload and clear my work?` and the line that names printed copies, pages waiting in a printer queue, downloads and browser history. Focus is inside the dialog. `a11y.check('error-screen/error')` passes with the dialog open |
| S15 | Enter on `Keep my work`, and in a second run Escape | The dialog closes, focus is on `Reload the page`, and the window mark survives |
| S16 | Enter on `Reload and clear my work` | The page reloads. Start is shown and the window mark is gone |
| S17 | On Start, on About and on the error screen | The demonstration line from ticket 02 is shown. Every button leads to a screen in the registry |
| S18 | On Start, the test breaks one thing at a time through script: a button's height set to 20px, the body's width set to `200vw`, and the `lang` attribute removed from the document | `a11y.check` fails each time: on the control size, on sideways scroll, and on an axe violation. This proves the fixture |

## Comments

- Done 2026-11-30: `vp run check` exit 0 on b55e354, rerun by the coordinator (404 unit tests in 19 files, export checks, 71 Chromium browser tests, 68 of 71 on WebKit); matrix: H1 to H10 in `resolve-entry.test.ts`, N1 to N3 in `start-entries.test.ts`, T1 to T8 in `tokens.test.ts`, R1 in `scripts/source-bans.test.ts`, S1 to S18 and a scroll-to-top row in `e2e/start.spec.ts`, all tested; review: code review by the reviewer agent on opus, pass with follow-ups, all fixed in b55e354 (Option+Tab on WebKit so the keyboard rows run there, default and namespace imports of the guard reported, a self-test for a test that checks nothing, scan rule M1 on `useMergeSubject`, one shared `screen-ids.ts`). Contrast: ink on paper 14.57, muted ink on paper 5.80, on-action on action 7.43, field border on paper 4.02, ink on field 15.99, muted ink on field 6.36, field border on field 4.41. Departures: `src/ui/parts/reload-warning.ts` holds the reload sentence, because the shell scan flags the word history even in text (judged an honest move by the reviewer, not to be repeated for code); `test.css` added to `vite.config.ts` so raw CSS can be read in tests; hex values are lowercase after the formatter; `scripts/source-bans.ts` rule T1 tightened as R1 requires. Coordinator looked at Start at 360px and it matches the brief; unverified: About, the error screen, the focus ring and the 200 percent layout were not looked at by eye; Safari on macOS skips buttons and links on plain Tab unless a system setting is on, which belongs in the README limits.
