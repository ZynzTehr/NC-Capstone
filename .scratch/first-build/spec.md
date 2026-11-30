# First build

This is the plan of record for the first build of the site, working name Paper Trail. It was written on 2026-11-30 from PRD Draft 7 and the decisions recorded since.

The requirements (FR01 to FR10), the 12 acceptance checks (AC1 to AC12) and the two calculation fixtures are in `docs/product/PRD.md`. This spec cites those ids instead of restating them. Decisions and domain terms are in `CONTEXT.md`. The experience brief is `DESIGN.md`. The stack facts are in `docs/stack.md`, and the one decision record is `docs/adr/0001-one-static-document-on-the-pages-router.md`. Two rule files apply to every change: `.agents/rules/product-invariants.md` and `.agents/rules/authored-content.md`. If this spec and the PRD disagree, stop and ask the owner.

## Problem Statement

A person in their first week home after release has money problems that will not wait. Some of their money may sit on a release card when the bus or a household payment needs cash. Expected pay may have no confirmed amount or usable date. Food may be needed while an application is pending, and a bill may be due that they cannot afford. Family support cannot be assumed.

Useful tools and official services exist. The work between them is done by hand: the same facts are entered again, nothing shows what is still unresolved, and an answer from one place is not carried to the next. Many people in this position work on a library computer with a time limit, or on a phone with little data, and some have no phone of their own. They cannot be asked to create an account, and they have reasons to mistrust unfamiliar money services. What they can keep is paper.

Nothing is built yet. The build window is three weeks and ends on 2026-12-16.

## Solution

A free website that works on a narrow phone and on a library computer, with no account, no stored data and no AI. The person picks the task they came for. They can:

- enter cash and card money as separate pockets and see the usable total, the first short day and the gap across a fixed 14 or 21 day plan window, with anything unknown named instead of guessed;
- prepare a voluntary timing request for a household payment, or a hardship request to a credit card's original issuer, print it, and record the answer;
- start an official food assistance route for San Mateo County or Indiana, or reach the official national starting points from anywhere else, without entering any money;
- read and print one guide to getting a release card balance back and to comparing bank accounts;
- note what happened after an outside action, with no note ever changing a balance;
- print a week sheet, filled or blank, that carries the numbered values needed to continue later;
- come back with that paper, re-enter the values in a fresh browser, enter today's balances and see what remains.

The site never moves money, files an application, negotiates with anyone or decides eligibility. Getting an answer stays outside its control.

The build delivers the PRD's 12 acceptance checks with evidence, one deployed demonstration address and a README.

## User Stories

1. As a person newly home, I want to pick the one task I came for on the start screen, so that I am not made to sign up or answer questions about my history first. (FR01)
2. As Dana, I want cash and card money kept as separate pockets, so that I do not assume every dollar can pay every cost. (FR02, FR03)
3. As Dana, I want to see the first short day and the gap through a fixed plan end date, so that I can act before money runs short. (FR03)
4. As a person who does not know an amount, a date or whether my card works, I want to say so, so that the picture names what it leaves out instead of showing a wrong number. (FR02, FR03)
5. As Dana, I want a cost that neither pocket can pay listed as unresolved and still counted in the gap, so that a positive total does not hide it. (FR03, AC5)
6. As Dana, I want a cash withdrawal from my card shown as a transfer with its fee, so that only the fee counts as money lost. (FR03, AC3)
7. As a person expecting pay, I want it recorded but not counted, so that the plan rests only on money I have received. (FR03)
8. As Dana, I want to prepare a request to split or move a voluntary household payment, print it and record the answer, so that the plan changes only when someone has agreed. (FR04a, AC4)
9. As a person whose request was refused or never answered, I want my work kept and food help offered, so that a refusal is not a dead end. (FR04a, AC4)
10. As a person with a court-ordered or uncertain payment, I want the site to leave its date and amount alone, so that I am not led to change something I may not change. (FR04a)
11. As Renee, I want to prepare a hardship request to my card's original issuer, so that I can ask for a temporary lower minimum myself. (FR04b)
12. As Renee, I want the forecast to change only when I report that the issuer confirmed the payment and its dates, so that an offer is not mistaken for relief. (FR04b, AC5)
13. As a person with an old, collector or court-related debt, I want official help links with no instruction to acknowledge or pay it, so that I do not harm my position. (FR04b)
14. As Tony, I want food help directly, with no money entry and no family request, so that I can act on food today. (FR01, FR05, AC2)
15. As Renee, I want the online and paper options for my place, each from a checked official source, so that I can avoid a trip I do not need. (FR05, FR10)
16. As a person somewhere else, I want the official national directory and the emergency food starting point, clearly labelled entry-only, so that I am not given another county's instructions. (FR05)
17. As a person with a pending application, I want a blank assistance worksheet I can print and fill in by hand without typing anything, so that I can track what my notice asks for. (FR01, FR05, AC12)
18. As a person who took an outside action, I want to note what was started, what I reported as submitted, what evidence I hold and what came back as separate facts, so that opening a website is never recorded as filing. (FR05, AC6)
19. As Dana, I want card-return and bank account questions in one printable guide, so that I can choose a route before spending or travelling. (FR01, FR10, AC11)
20. As a person without a phone, I want a week sheet, filled or blank, with only the sections I choose, so that I can keep working away from the website. (FR06, AC8)
21. As a returning person, I want to re-enter the numbered values from my sheet in a fresh browser and get the same remaining forecast, so that nothing has to be stored for me. (FR06, FR07, AC8)
22. As a returning person, I want to enter today's balances, mark what is paid and see only what remains, with the plan end date kept unless I extend it, so that past spending is not subtracted twice. (FR06, AC7)
23. As a person on a shared computer, I want nothing I type to be stored or sent, and a way to clear my work that says what it cannot reach, so that the next person sees nothing of mine. (FR07, FR08, AC9)
24. As a person whose print was cancelled or failed, I want my work kept and a copy-by-hand view, so that I still leave with my numbers. (FR08, AC10)
25. As a person reading guidance that is more than 30 days past its check, I want a warning and the official source in place of old steps, so that I do not act on stale instructions. (FR10, AC10)
26. As a person using a keyboard, a screen reader, enlarged text or a narrow phone, I want every task to work, so that the site does not shut me out. (FR09, AC10)
27. As a trusted helper, I want to read only the sheet the person chose to share, so that I see nothing they did not select. (FR06)
28. As the owner, I want every acceptance check either evidenced or listed as unverified on a public demonstration address, so that the demonstration claims only what was checked. (AC1 to AC12)

## Experience Acceptance

The brief is `DESIGN.md`. It is the source for anything a person sees or prints, and UI tickets link to it.

- Audience and core task: a person in their first week home, on a library computer or a limited-data phone, who needs to see usable money, find the first short day, take one next step and leave with paper.
- Direction: restrained. The organizing idea is that the screen is the sheet. Every screen is one section of the week sheet being filled in, and the print preview shows exactly what the printer produces.
- Real content: authored official routes with their sources and checked dates, and the two fixtures, Dana and Renee, marked FICTIONAL on screen and on every printed page. There are no images and no downloaded fonts.
- Prototype status: none was built. The six sketches in `docs/product/wireframes/` are the approved structure, confirmed on 2026-11-29. Visual balance is unproven until the rendered review at Gate 1. The brief's two hypotheses about trust and unknowns are untested with intended users.
- Composition: one column up to 36rem on every screen size. A wide screen gets margins, not a second column.
- Input: touch and keyboard. Amount fields open a decimal keypad on phones. Days inside the plan are chosen from a list.
- Motion: nothing moves, so there is no reduced-motion variant to build.
- Distinguishing interaction: none is invented. The identity is that the preview and the paper cannot disagree.

Acceptance is the table at the end of `DESIGN.md`. Its checks and where their evidence is recorded:

| Outcome | Check | Evidence recorded |
| --- | --- | --- |
| Start to a dated first gap and a printable sheet with no account | Browser journey on the exported site at 360px and desktop width | Gate 2 |
| Food help is two actions from Start with no money entered | Browser journey | Gate 1 |
| Screen and paper agree | Sheet tests on both fixtures, a PDF of each sheet, one hand print | Each gate. The hand print depends on a printer |
| A partial figure is never shown as complete | Unit tests per unknown, and a browser check for the "does not include" line | Gate 1 |
| Usable on a narrow phone | No sideways scroll at 320px, every control at least 44 by 44 CSS pixels | Each gate |
| Usable at 200 percent text size | Reflow check with the root size doubled | Each gate |
| Usable by keyboard | Keyboard-only run of the three core paths with a visible focus ring | Each gate, automated and by hand |
| Usable with a screen reader | VoiceOver in Safari through the three core paths | Each gate, by hand. Other screen readers are not tested |
| Contrast holds | Text pairs at 4.5 to 1 or better, control edges at 3 to 1 or better | Automated scan and the token table in the brief |
| Black-and-white paper is complete | Print emulation shows no meaning carried by colour | Each gate, plus the hand print |
| Budgets are met | Lab run on a throttled mid-range phone profile on slow 4G: first load at most 200 KB compressed with no font or image requests, largest contentful paint under 2.5 seconds, interaction to next paint under 200 milliseconds, layout shift under 0.1 | Gate 1 and Gate 3 |

The three core paths are: Start to food help; Start through money entry, a request and its answer to a printed week sheet; and paper back through Continue my work and Update from today. The brief uses the phrase without listing them, and the owner confirmed this list on 2026-11-30. At Gate 1 the keyboard and VoiceOver runs cover the first path, at Gate 2 the first two, and at Gate 3 all three. Each gate ticket records the rows of this table that fall at its gate, beside its phase Exit.

Every screen in the brief is built in each state that can occur on it: empty, filled, partial, unresolved, error, fictional, stale content, withdrawn route, after print and outside link. Missing browser evidence is never recorded as a pass. At Gate 3 the running build is also scored on the six-criterion design rubric named in the brief, with typographic voice and motion held lower on purpose.

## Implementation Decisions

### Stack

| Layer | Decision |
| --- | --- |
| Framework | Next.js 16.4.6 on the Pages Router, React 19.3, TypeScript 5.x at 5.8 or later. Never TypeScript 7 |
| Rendering | Static export with `output: 'export'`, built with `next build --webpack`, one HTML document |
| Styling | Plain CSS with CSS Modules and custom properties, the system font stack, no images |
| Unit tests | The Node test runner on TypeScript files in the logic packages, run with an explicit glob |
| Browser tests | Playwright 1.65 with `@axe-core/playwright`. Chromium is required and WebKit is best-effort |
| Package manager | pnpm 12 pinned to an exact version, lockfile committed, frozen installs, each dependency build script reviewed and allowed by name |
| Lint and format | The ESLint 9 command line with a flat config, `eslint-config-next`, extra `jsx-a11y` rules, the privacy bans, and Prettier |
| Runtime | Node 26 on the development machine |
| Hosting | Vercel, by uploading the tested `out/` folder from the command line to one fixed production address |

The reasons, sources, scaffold rules and six experiments are in `docs/stack.md`. Experiments 3 and 4 run in ticket 01, and experiments 1, 2, 5 and 6 run in ticket 02. Each has a named fallback there. No stack fact has been confirmed by running a build yet.

The runtime dependencies are exactly `next`, `react` and `react-dom`. A test fails the check when that list changes. Any new dependency needs the owner's word.

In the logic packages the TypeScript rules from `docs/stack.md` apply: no enums, namespaces or constructor parameter properties, relative imports written with the `.ts` extension, `import type` for types and no path aliases. Only UI code is `.tsx`.

### One static document

The whole app is one HTML document, as the decision record sets out. Screens switch in memory and the URL fragment names the current screen, so nothing is requested after the first load.

- The screen list is closed. The address is always the origin plus an optional `#<screen id>`, and no entered value ever appears in it.
- Only the shell writes history. It uses `history.pushState` with a state object the app owns, and at startup it replaces the first entry's state the same way with the start screen's fragment. Plain `#anchor` links are not used.
- The app does not use `next/link`, `next/router`, `next/image`, `next/script`, `next/font` or styled-jsx, and keeps `style` props out of markup rendered at build time.
- The app supplies its own `404` and `_error` pages, styled from CSS files. An error screen offers a plain button, because the policy blocks a form-based reload.
- Back and Forward move through app-written entries, the first one included, with no reload and no request.
- A screen change moves focus to the new heading and sets the page title.
- A reload shows the start screen with nothing kept. The browser's leave-page prompt is set while work is in memory.
- Supported browsers are Chrome, Edge and Firefox 111 or later and Safari 16.4 or later. An older browser shows the prerendered start screen and a static notice with the official links.
- The site is English only.

### Module layout

Business logic has no React or Next.js import.

```text
app.config.ts          name, siteUrl
src/pages/             Next entry only: the document, the app wrapper, the index page, 404 and _error
src/ui/shell/          session provider, screen list, fragment sync, focus and title, error boundary
src/ui/screens/<id>/   one folder per screen
src/ui/parts/          MoneyField, DayPicker, StatusChoice, ExternalLink, ProjectedAmount, SheetView
src/packages/domain/   engine and types; imports nothing
src/packages/content/  authored register; may import domain date types
src/packages/sheets/   print view-models; may import both
e2e/                   browser tests
scripts/               seal-export, check-content, serve-out
```

- `domain` exports `parseMoney`, `formatMoney`, `planWindow`, `apply(session, command)`, `forecast(input)`, `toReturnValues`, `fromReturnValues` and the two fixtures. `apply` returns the new session, or a typed rejection with the session untouched. `forecast` reads no clock and does no I/O. The return-values type is fixed with the other domain types in phase 1. Ticket 23 implements `toReturnValues` and `fromReturnValues` and owns the `return-values` suite.
- `content` exports `routes(today)`, `route(id, today)`, `cardGuide(today)`, the request templates, the assistance worksheet and the register. `route` returns a maintained, entry-only, stale-fallback or withdrawn view.
- `sheets` functions each return a plain `SheetModel` that the preview and the paper both render, plus `toPlainText` for the copy-by-hand view.
- `domain` may not import `content`. `content` cannot see session types.
- Frozen at the end of phase 1: the domain types, the return-values type among them, the command union, `SheetModel`, the screen list and `app.config.ts`. Later tickets build on them. A later ticket that finds it has to change one stops and asks the owner. Each gate's drift report compares the code with this spec.
- File naming and the place of the global and print stylesheets are set by the scaffold in ticket 01.

### Domain model

The sketch fixes the states and their names. It is not final code and did not come from a prototype. Ticket 03 writes the real types.

```ts
type Amount = { kind: 'known'; cents: Cents } | { kind: 'unknown' } | { kind: 'notEntered' } | { kind: 'notApplicable' }
type PlanWindow = { start: LocalDate; lengthDays: 14 | 21 }
type CardFunds = { kind: 'none' } | { kind: 'card'; amount: Amount; access: 'available' | 'unavailable' | 'unknown' }
type DatedCost = { id; label; amount: Amount; schedule: Once | Daily
  permitted: 'cash' | 'card' | 'either' | 'otherOrBank' | 'unknown'; assigned: 'cash' | 'card' | 'unassigned'
  kind: 'everyday' | 'voluntaryHousehold' | 'currentCardMinimum' | 'otherBill' | 'oldDormant' | 'collector' | 'courtOrdered' | 'uncertain'
  issuer: 'original' | 'other' | 'unknown' | 'notApplicable'; paid: LocalDate[] }
type Installment = { on: LocalDate; cents: Cents }
type TimingRequest = { costId; original: Installment; proposed: Installment[]
  status: drafted | asked | refused | noAnswer | agreedInFull | agreedInPart(effective: Installment[]) }
type HardshipRequest = { costId; proposed: Amount; unknownTerms: string[]; reportedExtras: { amount: Amount; on: DateValue }[]
  status: drafted | asked | pending | offered | accepted | refused | noAnswer
        | confirmedEffective(confirmedOn, from, through, payment) }
type Projected = { kind: 'complete'; cents } | { kind: 'partial'; cents; missing } | { kind: 'unavailable'; missing }
```

- `Cents` is an integer. Dollars exist only in the formatter. Zero is a known amount.
- On an amount field, blank means not entered, "I don't know" means unknown and "No card" means not applicable. None of the three has a number.
- A money snapshot holds the as-of date, an optional time, the cash amount and the card funds with their access. The time is printed and never used in arithmetic. Arithmetic uses the date and the paid marks for that day, which are recorded on each cost.
- A withdrawal holds its date, the cash received, the fee as an `Amount` and whether a snapshot already reflects it.
- An income expectation holds an amount, expected and usable dates, a method and whether it is confirmed. Any of them may be unknown. It is recorded and shown as not counted.
- An action record holds the route and channel, the date started, the reported submission or request date or unknown, whether evidence is held, whether a verification request was reported and its date or unknown, the response and its date, and issued, usable and access status.
- `everyday` is the cost kind for food, transport and contact. It enters neither request template.
- The later installment of a timing request is the deferred amount and its date.
- The original minimum of a hardship request is the cost's own amount.
- Dates are local calendar dates with no time zone. `DateValue` is a date or unknown.

### Forecast rules

- The session stores facts, and `forecast` derives every occurrence and balance from them. Nothing is applied by mutating a schedule, so the order of events cannot apply a change twice or lose the original.
- Money enters only through a snapshot. No command adds income. Income expectations and action records are not part of the forecast's input type, so expected pay and pending or approved aid cannot reach a balance.
- `forecast` takes a snapshot, the plan window, the costs, the withdrawals, the effective installments and the confirmed hardship terms as plain data. Tickets 16, 18 and 26 own the rules that produce the last two and the return snapshot.
- Day 1 is the first snapshot's as-of date, and that date is the plan start. At first entry it is one field, not two, and the person can correct it until they first use a print action. The plan window is 14 days, or a fixed 21 days for delayed pay. Its start and end dates are stored and printed. A later snapshot has its own as-of date and never moves them.
- A 14 day plan is extended to 21 only when the person confirms it, after the added days are shown. A daily cost entered "through plan end" follows the extension. A daily cost with a fixed last day does not. Dana's food and bus costs are entered through plan end, so the PRD's 21 day row includes $70 of Day 15 to 21 essentials.
- There are three ledgers: cash, card and combined. Each day's balance in each ledger is a `Projected`.
- The usable total is cash plus card funds whose access is available.
- A cost is assigned to one pocket as a whole. To pay part from each pocket the person enters two costs, or two date ranges for a daily cost. The engine never splits or allocates.
- The money picture leads with the combined gap and first short day. Directly beneath it sits the earliest single-pocket shortfall, when a pocket runs short. When a cost is unresolved, a line reading "payment method unresolved" names it there too.
- A negative balance means unmet need. It is shown with a minus sign and the word "short", never as permission to overdraft.
- A withdrawal takes the cash received plus the fee from the card and adds the cash received to cash. Only the fee is lost. A withdrawal dated before the snapshot's as-of date is marked as already reflected and is not applied again. For one on the same day the person is asked.
- A cost dated after the plan end is listed as owed later and stays out of the end balance. A cost with no date is listed as unscheduled.
- Issued-benefit status is recorded on an action record and never offsets a food cost. The person may change the remaining food costs themselves, and that change moves the projection once.
- `formatMoney` takes a `Projected`, never a bare number, and one component prints it. A partial figure cannot appear without its "does not include" line.

How an unknown reaches a result:

| Condition | What the forecast shows |
| --- | --- |
| Cash unknown or not entered | Cash and combined unavailable, with no figure |
| Card access unknown | Card outside the confirmed total. Combined from cash only, partial |
| Card unavailable | Card excluded and the total complete. Costs assigned to card become unresolved |
| Card amount unknown or not entered, with access available | Card and combined unavailable, with no figure. The cash ledger is unaffected |
| Cost amount unknown or not entered | Left out of sums. Balances from its date on are partial |
| Cost date unknown | Listed as unscheduled. Every balance partial |
| Cost permits either pocket and is unassigned | Combined subtracts it and stays complete. Both pocket ledgers partial. The cost is listed as unresolved until it is assigned |
| Cost needs a bank or its route is unknown | Never taken from a pocket. Listed as unresolved, counted in the combined gap, result partial |

### Requests

Timing request, the voluntary template (FR04a):

- `apply` accepts it only for a `voluntaryHousehold` cost with a known amount and date. A court-ordered or uncertain cost is rejected and keeps its date and amount.
- There is one request per cost, in two installments: the original date and one later date the person enters. The installments total the original amount. The template changes timing, never the amount owed. The request can also move the whole payment, so that nothing stays on the original date and the full amount moves to the later one. `timing-request` has a row for a full move and a row for a split.
- Original, proposed and effective installments are separate. While a request is drafted or asked, the original terms stay in effect. A timing request has no separate pending status: pending means `asked`, with no answer recorded yet. Agreement in full makes the proposed installments effective. For agreement in part the person enters the agreed installments, which must also total the original.
- Refusal and no answer keep the original terms and all work, and offer food help.
- Effective installments replace the linked occurrence once. A later installment after the plan end is listed as owed later.
- The person chooses a recipient role, the amounts and the wording. No name or contact detail is asked for.

Hardship request, the card template (FR04b):

- `apply` accepts it only for a `currentCardMinimum` cost whose issuer is the original issuer. Old, dormant, collector, court-related or uncertain debts are rejected, keep their reported facts, and get official help links with no instruction to acknowledge or pay.
- There is one hardship request per session. It is reachable from Start with no other route completed, and the minimum is entered there.
- The typed answers are the proposed payment, the status, the confirmed payment with its from and through dates, any reported fee or catch-up amount, and the confirmation date. The call or message wording is editable, and the person may add an optional generic reason, so no personal history is typed. Everything else is printed questions.
- The eight statuses stay distinguishable: drafted, asked, pending, offered, accepted, confirmed-effective, refused and no answer. Only confirmed-effective changes the forecast, and only for matching occurrences inside its dates. A change that starts on Day 15 leaves a Day 9 occurrence unchanged.
- A later minimum inside the plan whose amount is unknown, and a fee whose amount is unknown, keep the affected results partial. A reported fee or catch-up amount is added once to its occurrence. The original charge is never applied in addition to the confirmed one.
- Nothing is inferred from the difference between two minimums: no interest, payoff, forgiveness or catch-up.
- The debt-owed note is fixed wording on screen and paper.
- Refused and no answer keep the original minimum and all work, and offer food help.
- A cost of kind `otherBill` opens neither template. It gets general questions and official starting links. A card minimum whose issuer is not the original issuer, or is unknown, does not open the hardship template either. It keeps its facts and gets the same official help links as a rejected debt. Ticket 19 owns both cases, with a `card-bill-journey` case for each.

### Session and updates

- All state lives in one in-memory session changed only through `apply`. A rejected command or an input error leaves every other part of the work as it was.
- Loading a fictional example sets the session and marks it FICTIONAL. Examples are plain loadable fixtures with no guided tour.
- Clear my work asks first and says what clearing cannot reach: printed copies, pages waiting in a printer queue, downloads and browser history. It clears only this app's session.
- Update from today takes a new snapshot that replaces the starting point. Each new snapshot asks for card access again, so an earlier answer is not carried forward after a freeze, closure or return request. The person marks which of today's costs are paid. Only unpaid occurrences from that day forward are applied. Paid occurrences drop, deferred obligations stay, and the plan end date holds.
- At an update, a past one-time cost that is not marked paid is asked about: paid, still owed or drop. Left unanswered it stays listed and the result is partial.
- Continue my work is the same form as first entry, in the order of the sheet's return block, and rebuilds the session through `fromReturnValues`.
- Update from today offers checking the employer's pay method and usable date as a next action before expected pay.

### Action records

- The facts are independent: started, reported submitted, evidence held, verification requested, response, issued and usable. Changing one never changes another, and none changes a balance. A later verification request does not undo a reported submission.
- Opening an outside link creates no record and changes no status. A submission or hand-in can be reported with no receipt and with an unknown date.
- An action record also holds a card balance-return request or check, and asks the person to confirm card access again. A pending request, transfer or check that cannot be used adds no cash. Newly usable money enters only through a new snapshot.
- Detailed proof and interview notes stay on the paper worksheet. There is no per-document tracker.

### Content register

- Every route, request template and card example is a record with an id, version, owner, primary source, checked date, review status, applicability and tier, as `.agents/rules/authored-content.md` requires. The register is the list of all of them. The owner of every record in this build is the project owner.
- The content is two maintained assistance routes (San Mateo County and Indiana), one entry-only national route, a food-now step, two request templates, one blank assistance worksheet and one card-return and banking guide with two program examples, JPY8 and Release Pay. The food-now step is Second Harvest's locator for San Mateo County and the USAGov emergency food starting point everywhere else. The official sources are the links in the PRD. The card guide's question for unknown terms has editable wording.
- The location choices are San Mateo County, Indiana and Somewhere else. Somewhere else is entry-only and includes every other California county. No county inherits San Mateo's instructions, and Indiana carries no proof-return detail. Each of the three, Somewhere else included, offers the blank assistance worksheet before any field.
- Official URLs are created only in `content`. Card examples have no cents fields, so no fee from content can reach a calculation. A fee enters the forecast only as a typed withdrawal fee or a reported extra.
- Review status takes the five values in FR10: current guidance, directory entry, historical lead, unknown and conflict. A record that is a historical lead, unknown or in conflict shows its questions and its official source and no rate. No place or brand input selects a card example.
- The three JSON files in `docs/product/` are research ledgers. They are never imported and never shipped.
- Freshness uses the device date at view time. More than 30 days past its checked date, a route or example shows the warning and the official source in place of detailed steps or rates. Day 30 is current and day 31 is stale. The same rule fails `check-content`, a script that reads the real date and runs before each deploy. It is separate from `pnpm check`, whose tests inject the date. A withdrawn route is closed to new use and keeps existing notes and dated paper.
- A broken link cannot be detected without a request, so every outside link carries a permanent "Link not working?" line that points to the source index.
- A banned-phrase test over the content module backs the wording rules: submitted is not accepted, opening a link is not filing, a deferral is not savings, a zero buffer is not safe, and a lower minimum is not forgiveness. The test also fails on an eligibility, approval or fee-waiver claim and on any instruction to acknowledge or pay a disputed debt.
- No field asks for a name, birth date, address, SSN, card number, case number, credential or upload. Every field has autocomplete and spellcheck turned off.

### Sheets and print

- A sheet is ordinary DOM on a preview screen, and the preview is what prints: letter paper, black on white, status in words and bracketed tags, no QR code and no PDF library.
- The sheets are the week sheet, filled or blank, the blank assistance worksheet, each route card, the food-now checklist, each request, and the card guide. All use one print layout.
- The person selects which sections of the week sheet print. The card guide's balance-return questions and its banking questions are two of those sections. Notes stay out unless selected.
- The filled week sheet shows balances, needs, the first gap, payment restrictions, original, proposed and effective terms, the hardship request's confirmed payment and dates with its unknown terms and the debt-owed note, request and action status, the next official step, route scope and versions, and space for handwriting.
- Worked branches on paper are a day-by-day table with a blank "actual" column, plus the original and proposed end figures for each request that has no answer yet.
- An optional section holds selected facts for an official application, labelled "money on hand, not income". Cutting it needs the owner's approval, because it is not on the PRD's cut list.
- The return block is one boxed, numbered list titled "To continue on the website", in the order of the Continue my work form, with a blank column for new values. A daily cost is one range line. It carries the balances and card access, the as-of point, the plan dates, unpaid occurrences and their assignments, effective installments or hardship occurrence changes, request and action statuses, and source versions.
- `toReturnValues` and `fromReturnValues` round-trip: the forecast rebuilt from printed values equals the forecast that was printed, for both fixtures.
- Gate 2 records the number of numbered lines in the return block of Dana's agreed $37 sheet as the ceiling. Ticket 27's `paper-return` test counts the field entries for Dana's Day 7 return and fails above it.
- Each page footer carries the site address, the sheet date, any content versions and the line "Self-prepared and user-reported".
- After `window.print()` the app shows one neutral line and never claims that printing happened. A cancelled or failed print keeps the session. Every sheet has a copy-by-hand view built from its `toPlainText`. On the week sheet that view is the return block as large plain text.

### Shared parts and accessibility

- The shared parts are the only way to render a control: `MoneyField`, `DayPicker`, `StatusChoice`, `ExternalLink`, `ProjectedAmount`, `SheetView`, and native buttons, links and dialogs. They exist before any screen is built.
- The base CSS is one column, fluid down to 320px, with a 2.75rem minimum control height, one focus outline and no animation.
- Automated checks: `jsx-a11y` lint, axe with zero violations on every screen and state at 320px and at desktop width, a keyboard-only journey, and reflow at 200 percent.
- By hand at each gate: VoiceOver in Safari, a real phone and 200 percent zoom. Other screen readers are recorded as unverified.
- The start screen shows only entries that work in the current build, so a phase never ships a dead button.

### Privacy by construction

Three independent layers hold the privacy requirement: the structure of the app, a policy the browser enforces, and tests on the built files.

| Guarantee | Structure | Lint or build | Test |
| --- | --- | --- | --- |
| Nothing in URLs | One document. The only URL writer accepts a screen id from a closed list | History and location writes are banned outside the shell. Imports of `next/link` and `next/router` are banned everywhere | After every step the URL is the origin plus an optional `#id` |
| No persistence | One reducer and no storage code | Storage APIs, cookies, service workers, clipboard and downloads are banned | Zero storage writes. A reload shows the start screen |
| No request carries data | No server code. The policy sets `default-src 'none'`, `connect-src 'none'` and `form-action 'none'` | Static export. `fetch`, XHR, WebSocket, beacons and server actions are banned in source | Every request is a same-origin static GET, with no policy violation |
| No analytics, error reporting or AI | Nothing installed | The dependency allowlist test | The journey passes with every other host aborted |
| Outbound links leak nothing | Official URLs come only from `content`, which cannot see session types | One link component sets no-referrer and no-opener. `window.open` is banned | An intercepted handoff has no Referer and the exact register URL, and no action record is created |

- The policy is a response header from the host: `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'`. It needs no per-build hashes, because the webpack export carries no inline executable script.
- A guard test in the check command scans the source for storage APIs, network calls, AI package names, raw external anchors and the working name. A planted violation fails lint.
- The privacy test seeds values no page would contain, such as the amounts 731.19 and 268.43 and the label `SEED-LABEL-KQ7`. Every amount and every free-text value the journey types is a seed, and a ticket that adds a field adds a seed for it. The test walks the whole journey and asserts that no request, URL, storage write or console line carries a seed in any encoding.
- External links open a new tab with no referrer, no opener and no user data in the address, and opening one changes no status.
- There is no analytics of any kind, no error reporting and no model SDK, AI client or AI credential.
- A change to the allowlist test, the privacy lint rules or the policy is always a tier 3 ticket.

### Name and configuration

- `app.config.ts` holds `name` and `siteUrl`. Titles, headers, sheet headers and authored text read them.
- A check fails if the name string appears in any tracked file other than `app.config.ts`, files under `docs/` and `.scratch/`, and root Markdown files. The package name is `nc-capstone`.
- The export carries its build commit, so a person or a command can tell which commit an address serves.
- The neutral deploy project name is picked in ticket 02. Printed sheets carry the site address, and paper outlives a rename.

### Build, check and deploy

- Ticket 01 writes the scaffold by hand, because the folder is not empty and a generator may refuse it or write its own instruction files. Tool configs exclude `.agents/`, `MyNewAgent/` and `.scratch/`.
- `pnpm check` is the single check command: lint, types, unit tests, the export, and the browser suites run against the export. It never touches the network.
- `next build` deletes `out/` first, so `seal-export` writes `vercel.json` with the policy header into `out/` after every build. `serve-out` serves `out/` as static files with the same headers for the browser tests. The policy is never tested against `next dev`.
- `pnpm check:deployed` reads the live site. It checks that the production address returns the policy on the document and on assets, sets no cookie and serves the expected build commit.
- Deploying is `vercel deploy ./out --prod --project <name>`, run only on the owner's word. Nothing deploys on push. Only the production address is public.
- Ticket 02 turns the Vercel toolbar off for the project. Web Analytics and Speed Insights stay off. The account's data preference about AI training on deployed content is the owner's setting.
- The public demonstration carries a visible line, "demonstration build, fictional examples, not yet reviewed for public use", and a no-index tag. Both are on the page that ticket 02 deploys, so the address is never public without them.
- Tickets are built one at a time in one checkout on `integrate/first-build`, with no worktrees and no ticket branches. Push, merge to `main`, deploy, a new dependency, any third-party runtime origin, removing a worktree or branch, and sending repository text to another vendor's command line need the owner's word in the current conversation.
- A build that an agent runs may stop once with an upgrade reminder. The agent reports it and does not upgrade.

## Alternatives Considered

| Decision | Chosen | Rejected, and why |
| --- | --- | --- |
| Framework | React, TypeScript and Next.js | Fixed by the PRD. No other framework was evaluated |
| Router and bundler | Pages Router export built with webpack | App Router in one document: every exported page carries inline executable scripts, so the policy would need a hash per script per build, and its router reloads on a history entry it does not own. Pages Router with the default bundler: since 16.4 it inlines an executable bootstrap script |
| Screens | One document, screens switched in memory | Several static routes joined by links: moving between routes uses `fetch`, which the policy blocks, and a failed fetch falls back to a full page load that would wipe the person's work |
| Navigation | App-owned history entries and a fragment | `next/link` and `next/router`, for the reasons above. Plain `#anchor` links, which write history entries without the app's state object |
| Policy delivery | A response header with `script-src 'self'` | A `<meta>` policy cannot carry `frame-ancestors`. Per-build script hashes are not needed on this router and would add a build step that can drift |
| Hosting | Vercel, by uploading `out/` to one production address | Deploy on push: a preview address changes on every deploy and sits behind a login, which breaks the header check and the address printed on paper. GitHub Pages: no response headers, and its path ties the address to the repository name. Cloudflare Pages with a `_headers` file is the named fallback |
| Styling | Plain CSS Modules | Inline styles and CSS-in-JS are ruled out by `style-src 'self'`. Print needs hand-written `@media print` |
| Unit runner | The Node test runner | Vitest adds a dependency the pure TypeScript packages do not need. The owner approved it in advance as the fallback if the import experiment fails |
| Package manager | pnpm | npm, the named fallback, does not fail an install on a dependency build script that nobody has reviewed |
| Component tests | None. Browser tests on the export | A jsdom seam cannot show the policy, storage, print or real requests, and would be a third seam and another dependency |
| Persistence | Memory only, with paper as the return path | Browser storage, file export and import, and saved accounts are after-capstone conveniences in the PRD and would break FR07. State in the URL or a QR code would put entered data in an address, and FR09 forbids requiring a QR code |
| Money type | Integer cents with explicit unknown, not entered and not applicable | A float or a nullable number lets unknown be read as zero |
| Applying changes | Store facts and derive occurrences | Mutating a stored schedule when an answer arrives makes the result depend on event order and can apply a change twice |
| Paying a cost | One pocket per cost, set by the person | Automatic allocation across pockets would hide an unresolved payment method |
| Headline figure | Combined first, earliest pocket shortfall beneath | Pocket-first hides the whole need. Combined alone hides the earlier pocket problem |
| Request scope | One timing request per cost in two installments, one hardship request per session | More installments or requests cover no further fixture or status and would not fit the build window |
| Locations | San Mateo County, Indiana and Somewhere else | A state and county picker implies coverage the content does not have, and a California choice would lend San Mateo's instructions to other counties |
| Content source | Authored records in the content package | Importing the research ledgers in `docs/product/`, which hold historical leads and conflicts that were never reviewed for use |
| Broken links | A permanent "Link not working?" line | Checking a link needs a request, which the policy forbids |
| Freshness clock | The device date at view time | A build date would freeze the 30 day rule at the last deploy |
| Printing | The DOM preview and the browser's print | A PDF library adds a dependency and a second rendering of the same facts |
| Plan shape | One plan of record, three gated phases, tickets in order | Working straight from the PRD's weeks with ad hoc tasks drops the tickets, tiers and gates that make agent work checkable. Parallel workers in separate worktrees are ruled out because the agent toolkit is local and a worktree would not contain it |

## Risks and Limits

| Risk or limit | Mitigation, or accepted with reason |
| --- | --- |
| A reload or closed tab loses all work | Accepted: it is the privacy design. The start screen warns before entry, the leave-page prompt is set, paper is offered early, and the return block rebuilds the forecast |
| Wrong arithmetic would mislead someone who is short of money | The Dana and Renee tables and AC3, AC5, AC7 and AC11 are test oracles that are never edited to fit the code. Engine tickets get an independent review. A partial figure cannot print without its label |
| A partial figure read as complete | `formatMoney` takes only a `Projected`, and one component prints it with its "does not include" line |
| Entered data leaving the page | Three layers: no storage or network code, the response-header policy, and the privacy test on the built files with seeded values |
| Script injection through typed text | Typed text is rendered only as text through the framework's escaping, and the policy allows scripts from the site's own origin only, with no inline script |
| Framing and link abuse | `frame-ancestors 'none'`, and one link component that sets no-opener and no-referrer |
| A shared computer or printer exposes work | Accepted. Memory is not a vault. Clear my work says what it cannot reach, fields set autocomplete and spellcheck off, and nothing is stored. Browser session restore on a shared machine cannot be verified |
| Free text can receive identifying details | Accepted, as the PRD notes. Nothing typed is stored or sent, and notes print only when selected |
| The build depends on `next build --webpack` | Revisit at Next.js 17, as the decision record says. The fallbacks are per-file script hashes or the App Router with hashes |
| The six stack experiments are unproven | Tickets 01 and 02 run them on the first build day. Each has a named fallback in `docs/stack.md` |
| The host does not serve the headers | Experiment 5 reads them back. The fallback is Cloudflare Pages with a `_headers` file |
| Host logs record each request's path, query string, user agent and IP address | Accepted as ordinary hosting data. The app is one document and a fragment is never sent, so logs show `/` and asset paths only |
| The free plan's terms allow deployed content to be used for AI model training unless the account opts out | The setting is the owner's. The deployed content is public static text with fictional examples only |
| Content checked on 2026-11-25 is current through 2026-12-25 and stale from 2026-12-26 | Ticket 32 re-reads every source on Dec 13. Tests inject the date, so the stale path is shown and the demonstration stays current. After that the 30 day rule replaces steps with a warning. There is no live monitoring |
| An official link breaks after release | It cannot be detected without a request. Every link carries the "Link not working?" line and the source index |
| The device date is wrong | Accepted. There is no network clock by design, so freshness can be misjudged on that device |
| A browser older than the supported list cannot run the app | Accepted. It shows the prerendered start screen and a static notice with the official links |
| Agents cannot evidence real printing, and a layout may fail on real paper | Print-media assertions with a stubbed print call, a PDF artifact, the copy-by-hand view, and one real print dialog pass by the owner at each gate. Physical paper is recorded as unverified if no printer is available |
| Re-entry from paper takes too many fields | One input model end to end, ticket 23's round-trip test, and the field-count ceiling recorded at Gate 2 |
| Entry, requests, sheet and re-entry drift apart | The contracts are frozen at the end of phase 1, ticket 03 proves the Day 7 and Day 9 return figures, and each gate's drift report compares spec, tickets and code |
| A contract frozen before its screens exist proves wrong | The ticket that finds it stops and asks the owner before changing it. Ticket 23's round-trip test exercises the contract before any re-entry screen is built |
| The first load grows past its budget | No library beyond the three runtime dependencies, no images and no fonts. Measured at Gate 1 and Gate 3. Lazy loading is not available, because nothing may be requested after the first load |
| Accessibility is checked with one screen reader | VoiceOver in Safari by hand at each gate. Other screen readers are recorded as unverified. WebKit automation is best-effort, so Safari relies on the hand pass |
| The three-week window | The dated checkpoints shrink named tickets before they are claimed, and a never-cut list protects privacy, the figures, direct help, paper return and the gates. See Further Notes |
| Supply chain | Three runtime dependencies behind an allowlist test, a frozen lockfile, and installs that fail on an unreviewed build script |
| Something private reaches the public repository | Ignore rules, a `git ls-files` check before any push, and no force-add of an ignored path |
| Wording and sources are not reviewed for public use | The demonstration notice and no-index tag. The PRD requires that review before real use |
| Usefulness with intended users is untested | Accepted for this build. The PRD proposes a trial after it |

Scale limits: one person, one browser tab, one plan window of at most 21 days. There is one hardship request per session and one timing request per cost. Maintained content covers two places and two card programs, and adding a place means new sourced content, not new code. Each cost adds a line to the return block, so a long cost list means long re-entry. The demonstration runs on a free hosting plan.

## Testing Decisions

A good test here checks behaviour a person or a caller can observe, at one of two seams. It does not reach into implementation details, and its expected values are literals copied from the PRD's tables. An expected value is never edited to match the code: a failing expectation is a defect or a question for the owner.

- Seam A is the package entry points under the Node test runner: `forecast`, `apply`, `parseMoney`, `formatMoney`, the return-values pair, the content functions and the sheet functions.
- Seam B is the sealed export, meaning `out/` after the build with its header file, served as static files and driven in a real browser by role and label.
- There is no jsdom seam and there are no component tests.
- Nothing is built yet, so there is no prior art. Tickets 01 to 03 set the pattern for both seams.

Unit suites at seam A: `forecast-fixtures`, `payment-methods`, `card-access`, `route-content`, `amount-input`, `timing-request`, `hardship`, `card-evidence`, `action-record`, `return-values`, `return-update` and `content-status`, plus the guard tests for the dependency allowlist, the source scan, the name check, the banned phrases and `no-model-sdk`.

Browser suites at seam B: `privacy-guard`, `start`, `food-entry-only`, `food-maintained`, `blank-print`, `fictional-example`, `guest-paths`, `enter-balances`, `enter-costs`, `timing-journey`, `card-bill-journey`, `card-guide`, `assistance-worksheet`, `record-what-happened`, `week-sheet`, `money-journey`, `paper-return`, `update-from-today`, `stale-and-withdrawn`, `accessibility` and `privacy-audit`.

- The privacy guard from ticket 02 applies to every later browser test: other hosts are aborted, and requests, the URL, storage and the console are checked.
- Print is tested under print media with a stubbed print call, and each sheet is also written to a PDF artifact.
- Evidence files such as PDFs, screenshots and reports are written to `artifacts/`, which git ignores.
- Dates are injected. Content functions take `today`, and browser tests fix the clock.
- The main Dana table starts from the post-withdrawal snapshot, $140 cash and $38 card. The withdrawal itself and the Day 5 cash shortfall are tested separately from the pre-withdrawal snapshot, $40 cash and $140 card.
- Paper return is tested in a new browser context from the printed return values alone.
- Each ticket at tier 2 or above carries a table of inputs and expected outcomes, and every row has a test that ran and passed before the ticket is done.
- Verification tiers: tier 1 means the ticket's named check passes. Tier 2 adds one independent review of the diff. Tier 3 adds an adversarial review by several reviewers and the owner's sign-off.
- Only a person can do these: put sheets through a real print dialog, cancel once, and re-enter from that paper in a fresh browser; the VoiceOver, real phone and zoom passes; and confirming each official source.

Acceptance evidence, by check:

| AC | Evidence | Owning tickets and gate | Cannot be verified in this build |
| --- | --- | --- | --- |
| 1 | Browser journey with every other host aborted, and the dependency allowlist test | 02, 31; Gate 3 | Browser extensions |
| 2 | Browser tests of routes and handoff, including that a link opened from loaded work leaves the session intact; the register test; the owner's source confirmation | 07, 08, 12 at Gate 1; sources re-checked by 32 at Gate 3 | Whether official services work without a phone or account |
| 3 | Unit tests on both fixtures and the withdrawal; a loaded example on screen | 03, 04, 05, 10 at Gate 1; Dana rebuilt from typed input by 15 at Gate 2 | None |
| 4 | Unit tests of the four outcomes and the guard rejections; a wording test; a journey reaching food and hardship help with no family step | 16, 17, 19; Gate 2 | Reader comprehension |
| 5 | Unit tests of Renee, the eight statuses, a Day 15 start leaving Day 9 unchanged, a reported fee added once, an unknown fee and an unknown later minimum staying partial, and the hardship guard rejections; the `payment-methods` test of a bank-required or unknown route staying unresolved with positive totals; the Renee journey | 18, 19, 04; Gate 2 | Real issuer terms |
| 6 | A unit test proving action records are not forecast input; `action-record` unit tests that each fact set alone leaves the others unchanged, that a submission is reported with no receipt and an unknown date, and that a verification request does not undo a reported submission; a changed future food cost moves the projection once; an opened portal marks nothing submitted | 15, 22; Gate 2 | None |
| 7 | Unit tests of the Day 7 return and the mid-day case | 26, 28; Gate 3 | None |
| 8 | The round-trip unit test; sheet tests; fresh-context re-entry for confirmed and pending cases; the hand print check | 09, 23, 27; Gate 3 | Printing on library equipment |
| 9 | The seeded-value privacy test; reload and clear checks | 02, 31; Gate 3 | Host logs beyond a manual look; browser session restore on shared machines |
| 10 | The freshness unit test with an injected date; `card-evidence` and `content-status` unit tests that a conflict or historical record shows no rate and that no place or brand input selects an example; recovery and accessibility browser tests; the VoiceOver and paper pass | 09, 20, 29, 30; Gate 3 | Link rot after release; other screen readers |
| 11 | The card-access unit test; the $0 and $50 sequence in the browser; the card guide sheet test; the source-check log | 05, 20, 22 at Gate 2; the access flag on re-entry by 27 at Gate 3 | Whether a person's card matches |
| 12 | Start to worksheet with zero typing, from the entry-only route as well; the worksheet sheet test; the Indiana rule in the register test; a paper walkthrough of the missing-proof, no-phone case | 08, 21, 22; Gate 2 | Agency acceptance; a real phone-free process |

A gate ticket holds the part-rows this table places at its gate as well as the checks its Exit names. Ticket 25 also records AC3 from typed input and the Gate 2 part of AC11.

Anything left unverified at Gate 3 is repeated in the README's limits.

## Phases

1. Guest paths and money engine. Freeze the plan-inputs and return-values contract, prove every fixture figure in tests, and put the start screen, direct food-assistance routes, the national entry link, a loadable fictional example and the blank printout on the deployed static site with the privacy guard on. Exit: `pnpm check` passes on `integrate/first-build`, including unit suites `forecast-fixtures`, `payment-methods` and `card-access` and e2e suites `guest-paths` and `privacy-guard` run against the exported site; the demo URL serves that commit; ticket 13 holds an evidence row for the engine figures of acceptance check 3 and the routes and handoff of acceptance check 2; and the owner has put the blank week sheet through a real print dialog from the demo URL and confirmed the San Mateo and Indiana channels against their official sources.
2. Requests, guide and filled paper. Add money and cost entry, the voluntary timing request with its outcomes, the bounded card hardship record, the card-return and banking guide, the static assistance worksheet, brief action records and the filled week sheet. Exit: `pnpm check` passes, including unit suites `timing-request`, `hardship` and `return-values` and e2e suite `money-journey`, which rebuilds Dana from typed input, takes her through pending, full, partial, refused and no-answer outcomes with refusal and no answer leading to the food route, takes Renee from pending to confirmed-effective, and ends on a filled week sheet preview; e2e suite `assistance-worksheet` opens the blank worksheet with nothing entered; ticket 25 holds an evidence row for acceptance checks 4, 5, 6 and 12; and the owner has printed one filled week sheet and the card guide and read both card examples against their sources.
3. Paper return, verification and freeze. Add paper re-entry, updates from today and content status handling by the feature freeze, then verify accessibility, privacy, no-AI operation, links, print recovery and both fixtures and fix defects only. Exit: e2e suite `paper-return` rebuilds, in a new browser context and from printed return values alone, Dana's Day 7 return ($0 at Day 14, end date still Day 14), Renee's Day 9 return (−$5 at Day 14, status still shown as confirmed) and a Renee sheet printed while pending (−$30 at Day 14, status still pending); suites `stale-and-withdrawn`, `accessibility` and `privacy-audit` pass against the demo build; ticket 35 holds an evidence row for each of the 12 acceptance checks, with anything unverified repeated in the README limits; and the owner has completed a keyboard-only and screen-reader pass of the three core paths and signed off.

## Out of Scope

- Accounts, sign-in, saved work, file export or import, and anything stored on a device or a server.
- Any AI or model call, and any analytics, error reporting or session replay.
- Expected-income scenarios, food-benefit calculations and automatic food offsets.
- Bank linking, a bank ledger, a return-transfer engine, account opening, card closure and payments.
- Full hardship flows for utilities, mortgages, auto loans and student loans. Other bills get general questions and official starting links only.
- APR, payoff, forgiveness and catch-up calculations.
- Eligibility decisions, a deadline calculator, automatic status changes, a per-document tracker, a proof-entry form, uploads and OCR.
- Filing, signing or submitting anything on a person's behalf, and autofill of official sites.
- A national database of fees, eligibility rules or bank accounts, and maintained guides beyond San Mateo County and Indiana.
- Participating organizations, referrals and a staff view.
- Live monitoring of sources and instant remote withdrawal of a route.
- Languages other than English, a dark theme, animation, a guided tour and decoration beyond the shared parts.
- Offline use of the website. Printed sheets work away from it.
- A participant trial inside the build window, and testing with screen readers other than VoiceOver.

## Further Notes

### Schedule and gates

The clock started on 2026-11-25 and ends on 2026-12-16. Tickets are numbered 01 to 35 and live in `.scratch/first-build/issues/`. The gate tickets are 13, 25 and 35.

| Date | Stage | Tickets, in order | Gate |
| --- | --- | --- | --- |
| Mon Nov 30 | Plan | This spec, its review, the tickets | Plan gate |
| Tue Dec 1 | Phase 1 | 01, 02 | Demonstration address live |
| Wed Dec 2 | Phase 1 | 03, 04 | |
| Thu Dec 3 | Phase 1 | 06, 07, 05 | |
| Fri Dec 4 | Phase 1 | 09, 10, 08 | |
| Sat Dec 5 | Phase 1 | 12, then 13; phase 2 tickets completed | Gate 1 |
| Sun Dec 6 | Phase 2 | 11, 14, 16 | |
| Mon Dec 7 | Phase 2 | 15, 18 | |
| Tue Dec 8 | Phase 2 | 17, 19, 22 | |
| Wed Dec 9 | Phase 2 | 20, 21, 23 | |
| Thu Dec 10 | Phase 2 | 24, then 25; phase 3 tickets completed | Gate 2 |
| Fri Dec 11 | Phase 3 | 26, 27, 29 | |
| Sat Dec 12 | Phase 3 | 28, 30 | Feature freeze, 6 pm |
| Sun Dec 13 | Verify | 31, 32, 33 | |
| Mon Dec 14 | Verify | Defect fixes, 34, then 35 | Gate 3 |
| Tue Dec 15 | Freeze | Merge to `main`, the tag and the final redeploy on the owner's word; smoke run on the demonstration address | Demo freeze, noon |
| Wed Dec 16 | Float | Nothing planned | Clock ends |

A gate runs in this order: the project checks and a code review on the integration branch; the tier 3 review and any fixes; a deploy of the resulting commit to the demonstration address, which the owner authorizes; the owner's walk through the built flow and the print check from that address; the owner's sign-off; a drift report; then the merge to `main` and the push on the owner's word.

At Gate 3 the merge to `main` and the push wait for Dec 15, when the owner also tags the merged commit and authorizes the final redeploy. The owner names the tag.

After the feature freeze only tickets 30 to 35 and fixes for a failing acceptance check land: no new screen, field, content entry or dependency.

The feature freeze and the clock end never move. Gate 1 or Gate 2 may slip one day. Gate 3 may slip to Dec 15, with the demo freeze on Dec 16 at noon. A second lost day is paid from the checkpoints below on the day it is lost.

### Planned tickets

Phase 1 tickets are written in full. Ticket 11 and tickets 14 to 35 start as `needs-info` outlines that already carry the input and outcome rows the PRD fixes, and are completed in place at the gate before their phase. An outline cannot be claimed before then, whatever its After column says. Tickets only the owner can do are 11, 32 and the three gates. They are marked `ready-for-human` when made ready, so an unattended run never claims them. Once the ticket files exist they are the authority, not this table. A ticket's number and tier do not change without the owner's word.

| # | Title | After | Tier | Named check |
| --- | --- | --- | --- | --- |
| 01 | Static shell and check command | None | 1 | `pnpm check`: lint, types, unit tests, the export and a smoke test on the export |
| 02 | Privacy guard and first deployment | 01 | 3 | e2e `privacy-guard`, applied to every later browser test; a planted violation fails lint; `pnpm check:deployed` reads the headers back |
| 03 | Money model and forecast core | 01 | 2 | unit `forecast-fixtures` |
| 04 | Unknowns, payment methods, assignments | 03 | 2 | unit `payment-methods` (−$40 cash on Day 5 with $95 on card) |
| 05 | Card access, withdrawals, snapshots | 04 | 2 | unit `card-access` |
| 06 | Shell, design primitives, start screen | 01 | 2 | e2e `start` at 360px, keyboard only |
| 07 | Route chooser, entry-only coverage, safe outside links | 06 | 2 | e2e `food-entry-only`; unit `route-content` |
| 08 | San Mateo and Indiana cards | 07 | 2 | e2e `food-maintained`; a `route-content` row for the Indiana rule |
| 09 | Print layout, blank week sheet, copy-by-hand view | 06 | 2 | e2e `blank-print` under print media with a stubbed print call, plus a PDF artifact |
| 10 | Session store, fictional examples, read-only money picture | 04, 06, 09 | 2 | e2e `fictional-example` |
| 12 | Assembled guest paths review | 07 to 10 | 2 | e2e `guest-paths`; an experience review against `DESIGN.md` |
| 13 | Phase 1 review | 01 to 10, 12 | 3 | The phase 1 Exit evidence rows |
| 11 | Verification skill | 10 | 1 | The skill's own proof run |
| 14 | Enter balances, card access, plan dates | 05, 10 | 2 | unit `amount-input`; e2e `enter-balances` |
| 15 | Enter costs with dates, methods, kinds | 14 | 2 | e2e `enter-costs` reproduces Dana from typed input |
| 16 | Timing-request rules | 03 | 2 | unit `timing-request` |
| 17 | Prepare, print and answer a voluntary request | 15, 16 | 2 | e2e `timing-journey` (the $20 and $37 rows) |
| 18 | Hardship rules | 03 | 2 | unit `hardship` (a Day 15 start leaves Day 9) |
| 19 | Ask about my card bill | 15, 18 | 2 | e2e `card-bill-journey` (both Renee rows) |
| 20 | Release-card and banking guide | 07, 09 | 2 | e2e `card-guide`; unit `card-evidence` |
| 21 | Static assistance worksheet in the print layout | 08, 09 | 2 | e2e `assistance-worksheet` |
| 22 | Record what happened | 08, 10 | 2 | unit `action-record`; e2e `record-what-happened` ($0 usable with $50 unavailable and a pending check; a new snapshot counts $50 once) |
| 23 | Filled week sheet with return values | 15, 17, 19, 20, 22 | 2 | unit `return-values` round trip for both fixtures; e2e `week-sheet` |
| 24 | Assembled money-to-paper review | 17 to 23 | 2 | e2e `money-journey` |
| 25 | Phase 2 review | 11, 14 to 24 | 3 | The phase 2 Exit evidence rows |
| 26 | Return and update rules | 03 | 2 | unit `return-update` |
| 27 | Continue my work from paper | 23, 26 | 2 | e2e `paper-return` in a new browser context |
| 28 | Update from today | 15, 26 | 2 | e2e `update-from-today` ($70 to $0; $74 less $4) |
| 29 | Content status and recovery | 08, 20 | 2 | unit `content-status` with an injected date; e2e `stale-and-withdrawn` |
| 30 | Accessibility pass | 27, 28, 29 | 2 | e2e `accessibility` with axe |
| 31 | Privacy and no-AI audit on the deployed build | 27, 28 | 3 | e2e `privacy-audit`; source scan `no-model-sdk`; a security audit against the product invariants |
| 32 | Source re-check and link check | 29 | 1 | Every official link opens, and no checked date is before Dec 13 |
| 33 | README and demo record | 27, 28 | 1 | The README's commands run as written |
| 34 | Acceptance walk | 30 to 33 | 2 | An `acceptance` table with one row per check |
| 35 | Phase 3 review | 26 to 34 | 3 | The phase 3 Exit evidence rows |

Phase 1 is tickets 01 to 10, 12 and 13. Phase 2 is 11 and 14 to 25. Phase 3 is 26 to 35.

Ticket 01 builds the exported page and the check command. Ticket 02 doubles as the spike for the shell: one document with two screens, app-written history and fragment sync, the app's own 404 and error pages, and the headers read back. Ticket 06 builds the shell proper on that spike, with focus and title handling, the shared parts and the start screen. Ticket 10 adds the session store.

Ticket 11 writes the project's verification skill at `.agents/skills/verify-app/`. It records how an agent launches the sealed export, drives it and saves evidence to the ignored `artifacts/` folder. The owner starts it.

The critical path is 01, 03, 04, 10, 12, 13, 14, 15, 17 and 19, 23, 24, 25, 26, 27, 30, 34, 35. The steps from 13 to 14 and from 25 to 26 are the gates, not After edges. The path is the single input model end to end: the contract in 03, the entry form in 14 and 15, the return block in 23 and re-entry in 27. First entry and re-entry share one form, and 23 carries the round-trip test before any re-entry screen exists.

### Scope control

Built in from the start, as the PRD's first cuts: no decoration beyond the shared parts, and fictional examples are plain loadable fixtures.

A cut only saves time before its ticket is claimed, so each is decided at the end of a named day.

| End of | If not done | Shrink before claiming |
| --- | --- | --- |
| Wed Dec 2 | 03, 04 | 08: Indiana becomes verified portal and printable-form links labelled entry-only. 10: load Dana only |
| Fri Dec 4 | 09, 10 | Fold 12 into 13: the gate drives the assembled flow itself |
| Mon Dec 7 | 15 | 20: keep the generic guide, and the two program examples become static authored blocks. 22: one compact form. 19: eight statuses, one wording |
| Wed Dec 9 | 23 | Fold 24 into 25. 29: its rules and one visible state each |
| Fri Dec 11 | 27 | Merge 27 and 28 into one screen, as sketch w3 shows. The 14 to 21 extension becomes one confirm step that still shows the added days. 30: blockers on the three core paths, the rest listed as limits |
| Sun Dec 13 | 31 to 33 | 33: run steps, checks, address, limits. Anything unevidenced is written as unverified in 35 and the README |

Never cut: 02 and 31 (privacy), 03 to 05 (the figures), 07 (entry-only coverage for every other place, which the PRD calls expansion access, and direct help), 09 and 21 (the blank sheet and worksheet), the generic part of 20, the eight statuses in 18 and 19, 23 and 27 (paper return), 26 and 28 (balance updates), 34, and the gates.

One deliberate difference from the PRD's cut list: it names program examples among the first cuts, but AC11 reads the JPY8 and Release Pay examples. They are kept, in full or as the static blocks of the Dec 7 shrink, and dropped only if their sources cannot be re-read on Dec 13, with that clause recorded as unmet.

### Open points

These are not settled by the PRD, `CONTEXT.md` or `DESIGN.md`. Each has the reading this spec uses and the place it is settled, and a ticket uses the reading unless the owner has said otherwise. They are listed in the order they come due. None blocks ticket 01.

Three points were settled when the owner approved this spec on 2026-11-30, and the text above already states them. The three core paths are the ones listed under Experience Acceptance. A ticket that finds it has to change a contract frozen at the end of phase 1 stops and asks the owner. A verification request is a seventh independent fact of an action record, as AC6 lists it, although FR05 and the PRD's record table name six.

| Point | Reading used here | Settled by |
| --- | --- | --- |
| Dana's main fixture does not say which pocket pays for food and contact | They permit either pocket and are left unassigned, so the combined figures in the PRD table are complete and the pocket ledgers are partial. Neither pocket runs short, and the example shows "payment method unresolved" for food and contact beneath the Day 11 headline. The pre-withdrawal test assigns them to card, as AC3 states. Assigned whole to cash, cash would run short on Day 7 at −$5. Assigned whole to card, the card would run short on Day 4 at −$1 | The owner, when the rows for tickets 03, 04 and 10 are written |
| The recorded decision puts the earliest pocket shortfall "or" the unresolved line beneath the headline | Each shows when it applies, and both show when both apply, so an unresolved cost never hides an earlier pocket shortfall | The owner, when the rows for tickets 04 and 10 are written |
| Two unknowns the table under Forecast rules does not list | A cost assigned to card while card access is unknown or unavailable is listed as unresolved, counted in the combined gap, and makes the result partial. A withdrawal whose fee is unknown leaves the fee out of sums, and card and combined are partial from the withdrawal date. The table's row for an unknown card amount applies the rule already recorded for an unknown starting balance | The owner, when the rows for tickets 04 and 05 are written |
| How "No card" is stored | As the no-card state of card funds, shown as not applicable, with no number | Ticket 03 |
| Which ticket builds About and limits | The screen, with the privacy statement, is built with the shell in ticket 06. The demonstration notice and the no-index tag do not wait for it: ticket 02 puts both on the page it deploys | The ticket breakdown |
| When `check-content` runs and which ticket creates it | Before each deploy, with the real date, outside `pnpm check`. It is created with the register in ticket 07 | The ticket breakdown |
| The deploy project name and the production address | A neutral name that does not use the working name | The owner, in ticket 02 |
| Whether the header file also sets `Referrer-Policy: no-referrer` | Recommended, as a second guard behind the link component | Ticket 02, with its tier 3 review |
| The colour values in `DESIGN.md` are sampled from the sketches | Each pair is confirmed with a contrast check before use | Ticket 06 |
| Screen ids, and whether every sheet shares one preview screen | Short lowercase ids, one per screen in `DESIGN.md`, with one preview screen that takes the sheet to show | Tickets 06 and 09, frozen at Gate 1 |
| What the "source index" is | A list, shown with each route and guide, of its official starting pages with their addresses written out | Ticket 07 |
| What "food help" links to, and where the food-now step sits | "Food help" and "the food route" both mean the Choose my assistance route screen. The food-now step is a block on each Start food assistance screen, with its printable checklist | Tickets 07 and 08 |
| The tool for the performance lab run | Chosen at Gate 1 from what the browser tooling already installed can do. A new dependency needs the owner's word | Gate 1 |
| A day outside the plan cannot be picked from a list of plan days, but these can fall there: a later installment, expected pay, the hardship from and through dates, an action record's dates and a withdrawal before the first snapshot | The day list for those fields continues before Day 1 and past the plan end, with each day's calendar date shown. "Date not known" stays a choice where the field allows unknown. None is typed | Gate 1, when tickets 14, 17, 19 and 22 are completed |
| `DESIGN.md` gives bracket words for five statuses | A timing request that is asked and has no answer yet prints `[PENDING]`. A status with no word in the brief prints its own name in capitals, such as `[DRAFTED]`, `[ASKED]` and `[ACCEPTED]` | Gate 1, when tickets 17 and 19 are completed |
| Which requests get worked branches on paper | Every request with no answer yet, a drafted one included | Gate 1, when ticket 23 is completed |
| Which official starting links other bills get | The PRD names none for them, so none is inferred. Until the owner names a source, other bills show the general questions only | The owner, at Gate 1, when ticket 19 is completed |
| A past one-time cost marked "still owed" at an update has no stated day | It counts on the day of the new snapshot unless the person gives it another day | Gate 2, when ticket 26 is completed |
| Whether "drop" is offered for a past deferred installment | It is not. A deferred installment can only be marked paid or still owed, because deferred money remains owed. This narrows the recorded decision on past one-time costs | The owner, at Gate 2, when ticket 26 is completed |
| The re-entry field-count ceiling | Counted from the return block of Dana's agreed $37 sheet | Gate 2 |
| What "the demo build" means in the phase 3 Exit, and where `privacy-audit` runs | The sealed export of the commit the demonstration address serves. Whether `privacy-audit` also runs against the live address is not settled | Gate 2, when ticket 31 is completed |
