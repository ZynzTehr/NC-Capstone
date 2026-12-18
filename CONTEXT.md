# NC-Capstone (working name: Pocketstead)

## What this is

A free, phone-friendly static website for people in their first week home after release. It shows what money a person can actually use, finds the first dated gap before their next income, helps them prepare a credit card hardship request or start an official food-assistance route, and prints a sheet they can continue from on paper. It works without an account, a personal phone, AI, or a participating organization. The original requirements are in `docs/product/PRD.md` (Draft 7), and the post-Demo-Day architectural consolidation is in `docs/adr/0005-post-capstone-consolidation.md`.

## Stack

- Client and rendering: React 19 and TypeScript built by Vite+ (`vp`) into static files (`out/`). The app is one HTML document with route-level `React.lazy` code splitting and in-memory screen switching, so the address never changes and no user data leaves the page.
- Backend and language/runtime: none. No server code, API route, or server action.
- Storage: memory-only by default (reload loses state). On a personal device only, an explicit opt-in AES-GCM passphrase-encrypted save (`src/features/private-save/`) may store one encrypted payload under a single audited `localStorage` key.
- Styling and assets: plain CSS with CSS Modules, native `@font-face` (`font-display: fallback`) in `src/design/styles/fonts.css`, native CSS surfaces in `src/design/styles/surfaces.css`, and custom properties in `src/design/styles/tokens.css`. Tailwind CSS, GSAP, custom Vite byte-patching plugins, and the landing film were retired in ADR 0005. Runtime dependencies are `react`, `react-dom`, `qrcode`, and `jsqr`.
- Deployment: Vercel, auto-deployed on pushes to `main` through root `vercel.json` (`scripts/vercel-build.ts` verifies a clean tree, runs content freshness and export checks, and removes `out/vercel.json`). Pushes to other branches do not deploy. Manual CLI upload via `vp run deploy:site` remains available. Response headers live in `public/vercel.json` and root `vercel.json`. GitHub Actions runs lint, unit tests, export checks, fast PR smoke tests (`@fast`), full sharded Chromium on `ubuntu-latest`, merged accessibility coverage, and WebKit on `macos-latest` (`ci.yml`), plus weekly 90-day freshness and link-health checks (`content-check.yml`) and manual live-site privacy audits (`live-audit.yml`).
- Toolchain: Vite+ (`vp`) for build, Vitest, Oxlint, and Oxfmt, with a committed lockfile, and Playwright with axe against the built static export (`out/`). Fast local gate: `vp run check:fast`. Full release gate: `vp run check`.

The facts behind earlier choices are in `docs/stack.md`; the post-Demo-Day architecture is recorded in `docs/adr/0005-post-capstone-consolidation.md`.

## Experience

- Audience and core task: someone newly home, often on a library computer or a limited-data phone, who needs to see usable money, find the first gap, take one next step and leave with paper.
- Direction: restrained. Clear money labels, generous controls, early paper output, no signup interruption.
- Brief and acceptance: `DESIGN.md`, written in the planning session from the sketches in `docs/product/wireframes/`.

## Domain terms

| Term | Meaning |
| --- | --- |
| Money snapshot | The cash, card and bank funds a person has right now, with the date they were counted |
| Pocket | Cash, card or bank. Each is its own balance and none can pay for another's costs |
| Bank pocket | The sum of the checking and savings balances the person chose to count. It is entered by hand, never linked, and is reduced only by costs set to Bank only |
| Bank only | A way to pay a cost that draws on the bank pocket. "Needs a bank or another way" is still unresolved |
| Usable total | Money that can be spent today: cash, plus card funds whose access is confirmed, plus bank money the person chose to count |
| Plan window | The fixed number of days a forecast covers, from 1 to 180, with a printed start and end date |
| Dated cost | A necessary cost with an amount, a date or daily range, and the payment methods it accepts |
| Everyday cost | Food, transport or contact. It is never part of a request |
| Occurrence | One day's instance of a cost |
| Unresolved | A cost whose payment method is not settled, so no pocket can be said to cover it |
| Gap | How far listed costs exceed received money by the end of the plan window |
| First short day | The first day a balance falls below zero |
| How long my money lasts | The last day the costs I entered are covered and the first short day after it, worked out by carrying daily costs past the plan end for up to 180 days from Day 1. It is a result shown with the plan, not a third plan length |
| Partial result | A figure that leaves something out because an amount, date or payment route is unknown |
| Timing request | A voluntary request to split or move a household payment. It changes timing, not the amount owed |
| Hardship request | A request to a credit card's original issuer for a temporary lower minimum |
| Original, proposed, effective | What was owed, what was asked for, and what the person reports as confirmed |
| Action record | Brief, independent facts about an outside action: started, reported submitted, evidence held, verification requested, response, issued, usable |
| Route | An authored path to official assistance for one place: statewide California CalFresh (BenefitsCal, CDSS phone line, CF 285, state office finder and county list, GetCalFresh guidance/chat, CA Association of Food Banks) or Somewhere else (entry-only national directory). Per-county records and the local ZIP table were retired under ADR 0005 |
| Entry-only | A place where the site offers the official starting link and nothing local |
| Private local save | Opt-in AES-GCM passphrase-encrypted local save on a personal device under one audited `localStorage` key (`src/features/private-save/`). Default and shared sessions stay strictly memory-only |
| Calendar | The month grid of money left at the end of each day on the money picture, for All money only, with the first short day marked and a list form for screen readers |
| Assets | The cash and card counted on the first day, with the day they were counted. It is a self-count, and the agency decides what it needs |
| Week sheet | The printable summary of balances, needs, requests and next steps |
| Return values | The printed inputs, and the resume code made from the same values, that a person re-enters to rebuild the forecast in a fresh browser |
| Resume code | The person's return values as words from one fixed list of 1,024, six to a line (the last line can be shorter), the last word of each line checking it, with a mark for a fictional example. It is packed, not secret, and is never in an address, storage or a log |
| Credit route | An authored path of 3 or 4 official steps for one credit or identity worry, from one question's choices. It asks for nothing and stores nothing. A route whose sources the owner has not read ships withdrawn |
| Sample report | The fictional credit report for Dana, in five parts, used to teach how to read one. It is never the person's |
| Motion level | One of Full, Light or Still, on the page's root element as `data-motion`. The device's reduce-motion setting always wins and gives Still; otherwise the person's choice in the foot's Motion setting. Held in memory only; never sent |

## Key decisions

| Decision | Why | Date |
| --- | --- | --- |
| Static site with no backend, accounts, AI or storage | Nothing a person enters may leave the page or persist, and every supported job must work without AI | 2026-11-25 |
| React and TypeScript on Vite+, in place of the PRD's Next.js | The design used almost none of the framework and spent two tickets proving it harmless. See `docs/adr/0002-plain-react-on-vite-plus.md` | 2026-11-30 |
| Money is integer cents with explicit unknown, not entered and not applicable states | Unknown must never be read as zero | 2026-11-25 |
| The working name lives in one config value | There is no final name yet, so a rename has to be one edit | 2026-11-29 |
| A card marked not available leaves the usable total complete; its note goes on the card's own line only | The PRD excludes unavailable card money from the usable total, and only unknown access makes a result partial. The owner chose this over a note on the total | 2026-12-04 |
| The day panel shows Money available, Debits and Money leftover, and the itemized debits add up to Debits | The owner asked for the three lines; the engine reports each day's flows so the list and the total cannot disagree | 2026-12-04 |
| A chosen plan draws only its own days; "I'm not sure" draws to the first short day, or 180 days when never short, with every day numbered and no plan end. Under "I'm not sure", the money picture's lead, plan line, headline pay note and pockets also follow the 180-day look-ahead instead of Day 14 (no Day 14 end figure or pocket balances) | The owner found a plan end shown for a plan they did not choose, and days drawn past a plan they did. "Not sure" lives on the session in memory, never on paper | 2026-12-04 |
| The money picture opens on How long it lasts, not on a day | The owner asked for How long it lasts in the panel until a day is chosen, with a muted line asking the person to choose a day | 2026-12-04 |
| When the days span several months, months after the first show as summaries unless money runs short in them | The owner asked for a shorter calendar; a month with a short day always shows every day | 2026-12-04 |
| Under "I'm not sure" the calendar also reaches seven days past the pay day of an expected income, so the "Pay expected" mark always shows; a month that holds the pay day or the back-on-track day is a grid; income by direct deposit counts, and can draw the ring, when a bank account is counted. The pay day is the later of the known expected and usable days | The owner's own test showed no pay mark when pay came after the first short day, and direct deposit predated bank accounts (ticket 53) | 2026-12-05 |
| "Work on my money" opens a guided start of six optional steps that builds the session through Enter's own commands and opens the money picture; Enter stays for changes | The owner asked for an interview that takes load off the person and jumps to the calendar | 2026-12-04 |
| Expected pay counts in the day figures from the day it can be used, when its amount and day are known and it is paid in cash or by direct deposit into a counted bank account; a green bar marks every day that counts it, and the green circle marks the day it brings the money back to $0 or above. The usable total stays money received; other pay is listed and not counted, and says why; a pay marked unconfirmed still counts and shows its answer | The owner: a green-circle day should not show a negative figure, and people can come back and change it if the pay never came. It replaces the 2026-12-04 rule that expected income is never counted (and PRD FR03 for day figures); the owner chose the green bar, cash and deposit only, and counting unconfirmed pay (ticket 64) | 2026-12-07 |
| A bank balance counts toward the plan only when the person chooses it, and a cost can be set to Bank only | The owner asked for it, in place of the PRD's FR03 sentence on bank-balance engines; it adds a typed starting balance and no linking | 2026-12-04 |
| A plan can end on any date from Day 1 to Day 180, and Update from today can extend it to any later date up to Day 180 | The owner asked for a calendar to choose an end date, in place of 14 or 21 days | 2026-12-04 |
| Tailwind CSS 4 is used for layout scaffolding only; the look stays in tokens and CSS modules | The owner asked for it to ease layout across screen sizes; its theme is dropped so it carries no colour or type (record 0003) | 2026-12-05 |
| The money picture compares the person's own numbers with the official CalFresh limits for one person and points to food banks on a short day; it never says the person qualifies | The owner asked for it; content rule 6 was narrowed to allow a sourced comparison | 2026-12-05 |
| The app is rebuilt to the redesign mockup of 2026-12-02 (cream page, navy, serif headings, cards, a top bar, two columns, a red ring on the first short day), and `DESIGN.md` no longer governs look, layout or motion | The owner found the built app in its first look after approving screens in the mockup's look, and chose the full mockup; the rules, privacy and the accessibility checks still hold (ticket 55) | 2026-12-05 |
| The money picture now leads with the first short day's date as its poster, then the day and its figure, then the end of the plan, as the mockup does. This replaces the lead order of 2026-11-29 and the visible title kept on 2026-12-02: the heading "Will my money last?" stays as the screen's level 1 heading and is not drawn. Every figure and every fact of the old lead stays on the screen | The owner asked for the app to match the redesign mockup one to one: "i want this app to be a 1 to 1 comparison with styles and the things the mock up had(steps, calendar, etc.)" (ticket 56) | 2026-12-06 |
| The site opens on a skippable landing page of three acts, shown at every load, with a still version for reduced motion and a lighter one for slow devices. It uses `gsap` and generated pictures and films. The security policy gains `img-src`, `media-src` and `font-src` set to `'self'` | The owner approved generated pictures and films, the libraries, the change to the policy and the files going into the public repository, after reading Google's terms for the generated media (ticket 59, ADR 0004) | 2026-12-07 |
| One plan of record with three gated build phases: a first showing on Dec 2, an MVP on Dec 4 and the deadline on Dec 11 | The owner's dates | 2026-11-30 |
| Tickets are built one at a time in one checkout | The agent toolkit is installed locally and is not part of this repository | 2026-11-29 |
| Research notes stay untracked until reviewed | They hold links to individuals' public posts and dated claims about named companies | 2026-11-29 |
| The money picture leads with the combined figure, and the earliest single-pocket shortfall sits directly beneath it | It matches the sketches and the fixture tables without hiding the earlier problem | 2026-11-29 |
| A cost with a bank-only or unknown payment route counts in the combined gap, never in a pocket, and makes the result partial. Amended 2026-12-04: a cost set to Bank only is paid from a counted bank pocket | The gap has to show the whole need even though neither pocket can pay it | 2026-11-29 |
| One timing request per voluntary household cost, in two installments; one hardship request per session | Covers both fixtures and all eight statuses inside the build window | 2026-11-29 |
| Day 1 is the first snapshot's date. Time of day never changes arithmetic. A daily cost entered through plan end follows a 14 to 21 day extension | Follows the PRD's wording and reproduces its 21-day fixture row | 2026-11-29 |
| A cost that accepts cash or card is assigned to one pocket as a whole; the app never splits it | An automatic split would hide an unresolved payment method | 2026-11-29 |
| Blank means not entered, "I don't know" means unknown, "No card" means not applicable; a partial figure always says what it leaves out | Unknown has to stay visible | 2026-11-29 |
| At an update, a past one-time cost not marked paid is asked about: paid, still owed or drop | A return from paper must not silently drop an obligation | 2026-11-29 |
| Locations are San Mateo County, Indiana and Somewhere else, which is entry-only and includes other California counties | No county inherits San Mateo's instructions. Superseded on 2026-12-03 by the next two rows | 2026-11-29 |
| Locations are California, by ZIP code or county, and Somewhere else, which is entry-only and covers every other state. California is one statewide record and one record for each of its 58 counties, each re-checked by hand every 30 days. San Mateo County, Indiana and Second Harvest are removed | The owner asked for the state as a whole, with the ways to apply shown so that no one is failed, and with the information verified. No county inherits another county's instructions, and a way the county's page does not state is not shown | 2026-12-03 |
| A browser read by the owner counts as the owner's hand read for the counties it loaded. On 2026-12-03 the owner read 15 county pages in their own browser: 14 loaded and count, and Lassen's did not, so it is the one county still owed a hand read before launch | The owner accepted the read as the hand read, so only Lassen's card keeps the note that its page was read from a copy. See `.scratch/first-build/spec.md`, Revised Plan, entry "2026-12-03: Browser read of 15 counties" | 2026-12-03 |
| A ZIP code may be typed on the California page. It is looked up in the page, kept in the screen's memory only, and never stored, sent, printed or logged | A ZIP is a delivery area, not an address. The county list works without it. Product invariant 5 holds | 2026-12-03 |
| The money picture shows a month calendar, Sunday first, in place of the day-by-day list, with "Assets", "Debits" and one purpose line per section. Every figure is unchanged. The lead keeps its order and the title stays "Will my money last?" | The owner reviewed the mockup of 2026-12-02 and answered "all of ticket 42", "Sunday" and "accept the defaults". See ticket 42 | 2026-12-03 |
| The public demo carries a visible demonstration notice and a no-index tag | Wording and sources are not yet reviewed for public use | 2026-11-29 |
| English only, no analytics, and the browser's leave-page prompt when work is in memory | The PRD's privacy section; a reload loses work | 2026-11-29 |
| One static document, with history entries that carry a state object and no address | No inline script, Back cannot cause a reload, and the address never changes. Replaces the Pages Router decision of 2026-11-29 | 2026-11-30 |
| Hosting on Vercel by uploading the tested `out/` folder | Deploying stays an explicit act and nothing is added to production pages | 2026-11-29 |
| Vercel Git auto-deploy on `main` with GitHub Actions CI | Pushing to `main` deploys through root `vercel.json` and `scripts/vercel-build.ts`, pushes to other branches do not deploy, `vp run deploy:site` remains the manual path, and GitHub Actions runs sharded CI (lint, unit tests, export checks, Chromium and WebKit E2E, merged a11y coverage) on push and PR plus weekly content freshness and manual live privacy audits | 2026-12-12 |
| A credit and identity section: one question, official routes of 3 or 4 steps, a fictional sample report that teaches the parts of a report, and a list of words. No field, no stored answer, and an unfamiliar line is a question, never fraud. The old-debt and child support routes ship withdrawn until the owner reads their sources. Food stays a tab and becomes a quiet entry on Start | The owner picked direction B with A's sample report, and asked that the wording be read against primary sources before it ships (ticket 57) | 2026-12-06 |
| The resume code is the paper's return values in words, shown on the money picture and printed on the week sheet, and read back by typing or pasting on Continue my work. There is no Copy button. A sheet with a request or a record starts with the code unticked, to keep its page cap. The square and the camera wait for the owner's word on the privacy rules | The owner picked direction A with direction B's words; the spec bans the clipboard (ticket 60) | 2026-12-07 |
| Motion has three levels and the person can set it. The reduce-motion setting always wins and is read live; the setting is in memory and a reload resets it; no money figure counts, rolls or slides between values, and a changed value only flashes its opacity; no dialog animates out | The owner asked to animate everything that has a purpose, and to reduce motion for weak devices and connections. Stage 1 reads the device's setting and the person's choice (ticket 62) | 2026-12-06 |
| Post-Demo-Day architectural consolidation (ADR 0005): retired landing film, Tailwind, GSAP, custom Vite byte-hack plugins, and 58-county ZIP lookup; adopted native CSS `@font-face`/surfaces, `PaperPage` + `AppChrome`, route-level lazy loading, `src/{domain,content,sheets,design,app,features}` layout with feature isolation, 11 consolidated E2E suites + `check:fast`, statewide California Option A CalFresh + 90-day freshness + weekly `content-check.yml`, and opt-in AES-GCM local save on personal devices | Cuts maintenance and build complexity, keeps first load under 110 KB gzip, eliminates 58-county manual monthly upkeep, and unifies layout/tests/CI while preserving all privacy and financial invariants | 2026-12-17 |

## Conventions

- File naming: lowercase with hyphens; unit tests beside the code as `*.test.ts`; browser tests in `e2e/` as 11 topic-grouped `*.spec.ts` suites.
- Folder structure: planning documents in `docs/product/`; archived first-build plan in `.scratch/first-build/`; ADRs in `docs/adr/`; application code in `src/{domain,content,sheets,design,app,features}/`.
- Testing: expected values for the Dana and Renee fixtures are copied as literals from the PRD tables and are never edited to match the code.
