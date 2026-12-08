# 61: The UI audit after the 1-to-1 pass

**What to build:** An audit of the whole interface, run once the app matches the mockup, to find what to improve or simplify so a person in their first week home has an easier time, and where purposeful motion and flash can be added without costing that ease. Nothing is built from the audit until the owner has seen options. The ticket plans four things: what is audited (every screen and state, phone and desktop, keyboard and screen reader, Chromium and WebKit); how (a multi-agent sweep through six lenses: ease of use, simplification, purposeful motion, consistency, accessibility, performance, with a skeptic and a rules check); what it produces (a ranked list of changes, each with a "before" and two or more "after" prototypes for the owner to choose from); and how the owner's picks become build stages. The audit and its prototypes live in the git-ignored team folder. Ticket 62 builds the motion levels and the baseline motion; this ticket builds only the motion the owner picks beyond it (decision 8). Only stage 3 changes tracked files.

**Blocked by:** 54, 56

**Ordering:** 54 (stage 3), 56. Stage 3c (picked motion) is also blocked by 62 stage 1 (the motion levels, the two gates, the duration tokens and `pinMotion`): if it has not landed when 3c would start, 3c is held. Stages 1, 2, 3a and 3b are not blocked by 62. Tickets 57 to 60, the new features, are not blockers: the sweep starts without them and a second pass adds each one when it lands (stage 2b).

**Status:** ready-for-agent

**Phase:** 3

**Verify:** 2

**Decision references:** the owner's words of 2026-12-06: "after we're done with the 1 to 1 comparison with the mock up, i want to audit the UI and see what we can improve or simplify for a better/easier experience, remember simplicity and ease of use is what we're aiming for, but not sacrifice cool, flashy features in the process ... we can animate everything that could posibly be animated(while remaining purposefull of course)". On prototypes: "when you device a plan, create a few prototypes. of what the app would look like so that i can sift through and see which one i like best, or if theres some changes i would like to make". On libraries and assets: "assets and libraries.. you can bring this into the app itself too." On schedule: "move the freeze, i think we can do this". The owner's standing wish, as the coordinator records it, is an app that is simple and easy and also "a nice, user friendly, cool, badass app that will blow everyone else away". Spec, Revised Plan, 2026-12-06, both entries. Ticket 56's stage notes list the differences already recorded for the owner's read; they are inputs here, not new finds. Ticket 62 (motion that adapts) is built in the same days and owns the level system; decision 8 draws the line between the two tickets.

## Source of truth

- The built app at the end of ticket 54 stage 3 and ticket 56 (all four stages). The audit reads the app, the code and the captures. It does not read the mockup again: the 1-to-1 question is closed, and a change that departs from the mockup is tagged so the owner sees it (decision 13).
- Ticket 56's "Comments" (stage notes A to D) and its section 10 ("Where the mockup is inconsistent with itself"). The carry-in list is in decision 12.
- Ticket 62, `.scratch/first-build/issues/62-motion-that-adapts.md` (read 2026-12-06): its decisions 9 to 15, its screen table, its rows MX1, MX2 and MB10. They decide how motion is gated, which motion is baseline, where the library lives and what may load after the first screen. This ticket follows them.
- The rules that cannot be traded (owner, 2026-12-06): privacy, money correctness, the accessibility minimums and content honesty. Look, motion, asset and size rules can be traded, one at a time, with the owner's word.

## Coordinator's decisions

By recommendation, for the owner's read. The owner's picks (Questions 1 to 10) override any of them.

1. **What is audited.** Every screen in `src/ui/shell/screens.ts` that has a component, each in its main states (the matrix, decision 2). Ids in `screen-ids.ts` with no entry in `screens.ts` are listed as "not reachable" and skipped. Paper is audited too: the week sheet, the blank sheet, the route card and the food checklist in print emulation. Print stays unchanged through the freeze (ticket 56, decision 6), so a paper finding is a defect or a note for the owner, never a redesign.
2. **The matrix.** Four widths and two extra Chromium conditions. V1 is 320 by 640 (the smallest width the accessibility rows hold). V2 is 390 by 844, taken in a phone context: touch and the mobile settings on, so `(hover: hover)` is false and the hover rules in `option-row.module.css`, `costs-section.module.css`, `guided.module.css`, `start.module.css` and `routes.module.css` do not apply, as on a real phone. Chromium uses a Pixel-class descriptor and WebKit an iPhone-class descriptor from the installed Playwright's `devices`, with the viewport set to 390 by 844. V3 is 768 by 1024. V4 is 1280 by 800, a desktop context with hover. A state's recipe runs once in the desktop context, and V1, V3 and V4 come from `setViewportSize`; V2 is a second run in the phone context. The two extra conditions are the ones the accessibility fixture takes (`e2e/accessibility-fixture.ts`): V6, 200 percent text at 640 by 800 (at 320 it would be a 160 pixel layout, below the project's floor), and V5, text spacing at 360 by 740, using the fixture's own `TEXT_SPACING_CSS` copied into the capture script. V5 and V6 are taken for main-path states only (Start, guided start, Enter, the picture, the week sheet, Food). WebKit takes every state at V2 and V4. Desktop WebKit is not iOS Safari: a WebKit still shows the engine and not the phone, and Question 9 covers the real phone. Each state's clock is its recipe's own clock, recorded in the manifest (CP6). Stills use reduced motion on. A second pass with motion on records video of the motion states (CP9). States:
   - **Start:** empty; with work held; the quiet row.
   - **Guided start:** steps 1 to 6 empty; one option open; steps filled with Dana's answers; step 4 in error; step 5 with two incomes.
   - **Enter:** blank; Dana typed; the partial example typed; one cost open; errors; two incomes; bank accounts counted.
   - **Money picture:** Dana (first short day); Renee; the partial state; no short day; "I can't tell yet"; a day chosen; Back on track; the list view; a month shown as a summary; "I'm not sure" plan; the Food help block; the unresolved block.
   - **The rest:** Examples; Request (timing); Record; Update; Continue (blank, filled, result, error); Copy by hand; Clear; Week sheet (all ticked, few ticked); Sheet preview; the route chooser; Food (ZIP, county card, other places, entry-only, a stale-date state); About (the dialog); the error screen.
   - **Z0 to Z7** of `e2e/support/a11y-states.ts` are in the matrix, so the audit sees what the accessibility suite sees.
   - **Not yet built:** the new sections of tickets 57 to 60 (stage 2b). Wren, the helper, is audited as part of every screen it sits on (decision 14).
   **Two tiers.** Tier 1 is every state that a recipe in `e2e/support/` or Z0 to Z7 reaches, and any state one click or one typed field from one. Tier 2 is a state with no recipe today: the review of this ticket found none for the Food stale-date state, the Continue error, a month shown as a summary and Update. A builder writes a Tier 2 recipe only if it takes under 15 minutes. Otherwise the state is marked "not reached: no recipe" (CP13) and its screen is audited from the code only. My estimate is about 40 Tier 1 states and up to 20 Tier 2 states, 6 stills for a state and 8 for a main-path state, so about 300 stills. Unverified.
3. **The sweep reads captures and code; it builds nothing, and it never touches the live `out/`.** One capture script, written in the team folder (not in `e2e/` or `scripts/`), takes every capture from a copy. The steps, so no agent guesses: (1) copy the last built `out/` to `.scratch/first-build/team/audit-2026-12/build/out/`, `vercel.json` included, and record the git commit and the hash of its `index.html` (CP12). (2) From `audit-2026-12/build/` run `PORT=4174 node <repo>/scripts/serve-out.ts`. The server resolves `out` against the working directory, so run from `build/` it serves the copy, and run from the repo root it would serve the build agent's live `out/`. (3) Run the capture in Playwright library mode (`chromium.launch()`, `webkit.launch()`), or with a scratch `playwright.config.ts` in the audit folder that has no `webServer` and sets `baseURL` to `http://127.0.0.1:4174`. The repo's `playwright.config.ts` is never used: it starts its own server on 4173. `e2e/privacy-guard.ts` is not used either: it lists the live `out/` and defaults its origin to 4173, so every file of the copy would be flagged. The script enforces CP5 with its own `context.route`. The sweep never runs `vp`, a build, the check or the test suite, and never opens port 4173, because the build agent in this checkout owns `out/` and that port (the review-agents memory). The script may import the recipes in `e2e/support/` read-only. It edits no tracked file.
4. **Six lenses, each its own agent, each on the `reviewer` agent type** (the review-agents memory: not `Explore`, which has a 30-turn cap). A `reviewer` cannot write files, so each returns its findings as JSON in its final message and the stage's agent writes them to disk. The lenses:
   - **Ease of use for a person in their first week.** The person: newly home, often on a library computer or a limited-data phone, tired, with little time and no help. Five jobs: see the usable money; see the first short day; take one next step; print the sheet; come back later. The capture script runs each job for Dana and writes the counts to the manifest (CP14); the lens reads them and does not run a browser. The counts are screens, clicks, typed entries and Tab presses from Start (rows LN7). The lens also reads the words on each screen for the longest sentence and any word a stressed reader would trip on.
   - **Simplification.** Per screen: the one primary action; what can be removed, merged, defaulted or deferred; how many controls, fields and choices a person meets before the next step. Every simplification states its "after" count.
   - **Purposeful motion.** Inventory of today's motion with a purpose line for each (LN8). It reads ticket 62's screen table first: a motion 62 already plans is marked "ticket 62" and is not a finding. Then opportunities that 62 does not cover, under decision 8's tests. The owner's brief is wide ("animate everything that could possibly be animated"), so the lens goes through every screen asking what would orient, confirm, draw the eye or connect two states; the tests then cut what is not purposeful.
   - **Consistency.** Computed styles from the capture (CP15), tabulated by role (primary button, ghost button, link, field, error, card, heading levels, spacing steps): any role with more than one variant is a finding unless ticket 56 section 10 recorded it as the mockup's own. The new sections must match the old.
   - **Accessibility.** The tab stops and accessible names from the capture, targets under 44 by 44, heading order, live regions, focus order against page order, 200 percent text at 640 by 800 and text spacing at 360 by 740 (the fixture's conditions), 320 wide, contrast of any new pair, reduced motion. The lens reads the accessibility tree, not speech: no agent can run VoiceOver. A spoken pass is a person's, listed in Question 9.
   - **Performance.** First-load bytes against `FIRST_LOAD_LIMIT_BYTES` (230,000 gzip, `scripts/export-checks.ts`, or the limit ticket 62 has recorded); the load and long-task figures of CP10; layout shift; the cost of each motion and of any library or asset a finding needs, as an added-bytes estimate against the limit (decision 11).
5. **Evidence rule, a skeptic and a rules check.** A finding without an evidence path that exists, or without the person it hurts, is dropped. A second `reviewer` (the skeptic) reads each lens's findings and returns CONFIRMED (reproduced from a capture or the code), PLAUSIBLE (not reproducible from a capture; says what would show it) or REJECTED (with a reason). Rejected findings stay in a "dropped" section. A third pass, the rules check, reads each kept change against the nine invariants, content rules 1 to 7, the banned phrases B01 to B13 and the protected words (Strings table) and marks it "clear" or "blocked by rule: <rule>". A blocked change stays in the list and says whether its rule is one the owner may trade (look, motion, asset, size) or one that protects people. Briefs follow `.agents/LOCAL-RULES.md`: each lists this ticket, the spec, both project rule files, `.agents/rules/code-review.md`, forbids the check, the build, the tests and Playwright, forbids `MyNewAgent/`, and gives the manifest path instead of a check to run.
6. **The ranked list.** Score = value × confidence ÷ effort. Value 3 removes a stop, an error or a doubt on the main path (Start, guided start, picture, sheet, print, Food); 2 helps often; 1 is polish. Confidence is 1 for CONFIRMED and 0.5 for PLAUSIBLE. Effort S is up to 1 hour, M up to 3 hours, L more (a builder's time, my estimate, unverified). Ties: main path first, then defects, then the lower effort. Defects (a broken keyboard path, a control under 44 by 44, a failing axe rule, a figure or word that is wrong, a control covered at 320) are listed in their own section above the ranked list, held until Question 1 is answered. At most 40 ranked entries; the rest go under "not ranked".
7. **Options before anything is built.** Every change a person would see differently needs a pick, defects included until the owner answers Question 1 (default: no). The one exception is a defect with one right answer, built first and listed to the owner, and only after a yes to Question 1. Rank 1 to 5 among the changes that need a pick get prototypes (Question 2). Each gets a "before" and at least two "after" options that differ in kind, not in colour (the prototypes memory): for instance remove the field, default it, or move it later. Each states what it fixes, what it costs, what it keeps, whether it departs from the mockup, and what it needs (words, a library, an asset, a policy change). A change the owner rejects stays rejected.
8. **Purposeful motion, five tests, and the line with ticket 62.** Both tickets are built in the same days. Ticket 62 owns the level system (Full, Light, Still), the Motion setting, the two gates, the duration tokens, `play()`, the motion library and the baseline motion in its screen table. This ticket builds only a motion the owner picks from a prototype that is not in 62's table, or a change to a value in 62's table. It adds no second switch and no motion file of its own. Where a pick and 62's table disagree, the pick wins and both tickets note it. A motion is built only if it passes all five tests.
   1. **Purpose.** It does one of four jobs: orients (shows where something went or came from), confirms (shows an action worked), draws the eye (to the one thing that matters now), or connects (shows that one state became the next). If it does none, it is cut, however good it looks. The owner's flash is welcome in the moments that earn it: the first short day, Back on track, a sheet built, a door opening.
   2. **A money figure is never in motion.** No count-up, no roll, no tween between two figures. Every frame after a change shows the final figure in the document, because a frame between two amounts is a wrong amount shown as money (invariant 1). A figure may be marked by a flash, a ring or a fade of its frame.
   3. **It never gets in the way.** It does not delay an action, does not move focus, does not cover a control, and loops nowhere. Nothing moves on its own for more than 1.5 seconds, except a signature moment of up to 0.9 seconds (the ring, the first short day) that happens once.
   4. **It is cheap.** `transform`, `opacity` and a stroke offset for a drawn ring; no animation of width, height, margin, top or grid rows. A disclosure is the caret's `transform` (`.summary::after` in `src/ui/screens/money/tray.module.css`), never a height. Two lines built before this rule animate `box-shadow` on a hover: the `.door` in `start.module.css` and in `routes.module.css`. They are listed as known exceptions in the test, as CM2 lists its five, so a new one fails. The motion lens may propose changing them to `transform` only. Each motion is measured at 4 times CPU slowdown (CP10), and the figure is recorded as a measurement, not a gate (MO10).
   5. **It can be turned off.** It sits behind ticket 62's two gates: inside `@media screen and (prefers-reduced-motion: no-preference)` and under `:root[data-motion='full']` or `:root[data-motion='light']` (62's rows MX1 and MX2, which rewrite CM1). Its Light form obeys MX2: opacity and colour only, 150 ms at most, no delay. It is gone in print, and the state change it shows is also in the text or the live region, so nothing is told by motion alone. Until 62 stage 1 has landed, today's CM1 (the bare media query) applies and stage 3c does not start (decision 15).
   Existing motion gets the same tests. Calendar days ink in 14 ms apart, and the count restarts with each month's grid (`let drawn = 0` inside `grid()`, `src/ui/screens/money/calendar.tsx`). So the stagger is at most about 30 days times 14 ms plus one 150 ms animation, about 570 ms, whatever the plan length. That already passes test 3 and the 600 ms limit. The motion lens computes it per month grid (row LN8), and row MO5 keeps it as a regression row.
9. **Libraries and assets.** The owner allowed GSAP, Motion and three.js in the app (2026-12-06), and generated images and video. Each library is still named to the owner when it is added, and the owner's word is needed in the current conversation (`AGENTS.md` Policy: no earlier approval carries over). Ticket 62 owns the one library question for motion. It proposes `motion` (`animate` from `motion/mini`, about 3.3 KB gzip, its decision 13) behind its `play()` wrapper in its stage 3, with the owner's word then, and it does not choose GSAP. This ticket adds no library. A picked change that needs one uses 62's `play()` if 62 added it. A change that needs GSAP or three.js is held and named to the owner. A lens may propose a library only after saying what CSS, the Web Animations API or the View Transitions API cannot do for that case (a sequenced timeline, a spring, scroll-linked motion, 3D) and its gzip size. Prototypes use plain CSS and plain JavaScript only. No library file is downloaded or linked to prove a motion. A motion only a library can do is shown with its closest plain version and costed. `qrcode` and `jsQR` are approved for the resume code and belong to ticket 60.
10. **An image or video needs a policy change.** The response header is `default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'` (`public/vercel.json`, `scripts/policy.ts`, read 2026-12-06). With `default-src 'none'`, a picture, a video or a font file from the site's own address is blocked. An asset needs `img-src 'self'`, `media-src 'self'` or `font-src 'self'`, in `public/vercel.json`, `scripts/policy.ts` and the privacy tests, and the owner's word. The audit flags every finding that needs one and names the one directive. It adds none. Inline SVG and CSS shapes need none. Ticket 59 (the landing page) is the likely first user of a widened header; if it lands first, a picked change here reuses what it recorded. Ticket 62 (decision 5) adds a rule: only Full may fetch a moving picture, and never when Save-Data is on or the connection is `3g` or slower.
11. **The first-load limit.** `scripts/export-checks.ts` counts the scripts, stylesheets and `modulepreload` links in `index.html` (`firstLoadAssets`). The limit is 230,000 bytes (stage D of ticket 56 left 226,983). Ticket 62 may raise it to at most 240,000 on the owner's standing word to raise it in small steps, and records the new size (its decision 14). Ticket 62 also keeps everything in the first load: its row MB10 requires no request after the first load. So this ticket does not plan a lazy `import()` of a library, a picture or a video. That would need 62's MB10 changed, with the owner's word. The performance lens reports each finding's added bytes against the limit as it stands when the audit runs. A picked change that does not fit is held until the owner raises the limit by a stated amount (Question 5). Any raise is recorded here.
12. **The carry-in list from ticket 56.** These enter the audit as seeds with their recorded reason, so no lens rediscovers them as news:
    - The foot's bold "Nothing is saved." sits on a screen with the buttons "Save this record" and "Save without printing".
    - With work held, the foot's demonstration line wraps to its own row at 1280.
    - "My week sheet" stays the one primary button on the picture; the mockup fills "Start food assistance".
    - The calendar becomes a band across the gutters below about 390 pixels. A week holding a short pay day is taller than the mockup's. The pay chip reads "Pay, not counted" or "Pay" where a card is narrow.
    - A browser print of the picture prints the day cards.
    - Enter's quick chips are three (Food, Bus or transport, Phone); the mockup has five. The phone assets strip is not sticky.
    - Page tabs on the sheet (W5) were held.
    - The paper drops "Action summaries" without saying so when no record is chosen. The empty paper's words are not read by a screen reader until Print is pressed. On a phone the ZIP button and the sheet's ghost button are not full width.
    - Kept differences: the tabs stay 44 pixels tall (SH4), a tab hides when its screen cannot show (SH5), the card's "not entered" and "I don't know" states, "I don't know" already chosen on guided step 5 (G19), and the "Also note down" fold open when it holds an answer (E17).
    - Ticket 54's Gate 3 questions touch the audit: six incomes make a long Enter page on a phone (its decision 20, no collapse), and income is never counted in a figure.
13. **A change that departs from the mockup is tagged.** The owner asked for a 1-to-1 match and got it. An audit change that undoes part of it carries the tag "departs from the mockup" with the ticket 56 row it undoes, and is built only on a recorded pick (Question 6).
14. **New sections and Wren.** When a ticket from 57 to 60 lands, the capture script adds its states and the lenses run again on those states only (stage 2b). Two risks are checked by name on every screen, because the helper sits on all of them: Wren covers no control or text at V1; Wren is not on the printed paper, and not over the landing page's acts. The landing page is audited by the motion, performance and accessibility lenses only, because ease for a first-week person is not its job.
15. **The order against tickets 57 to 60 and 62 is the coordinator's call.** Recommendation: stage 3a (defects) may start after stage 1 and the owner's answer to Question 1, before the new sections land, because a defect fix is small and the new sections inherit it. Choice-based batches (3b) follow both stage 2 and the landing of 57 to 60, so a shared look is changed once on the final screens, the rule ticket 54 used. Stage 3c follows 62 stage 1. One writer per checkout (`.agents/LOCAL-RULES.md`): a stage 3 batch starts only when no other ticket is being built in this checkout, so the coordinator fits it between tickets. The capture and the sweep read a copy and never conflict with the writer.
16. **Schedule.** The feature freeze is the end of Wed Dec 9. The project ends Fri Dec 11. The same days hold ticket 54 stage 3, tickets 57 to 60 and 62, so this ticket is sized to what can fit. The coordinator's plan, for the owner to correct: stage 1 Mon Dec 7 (about 6 hours); stage 2 Mon evening to Tue Dec 8 morning, for the top 5; the owner picks Tue Dec 8; stage 2b as 57 to 60 land; stage 3a and one stage 3b batch Tue Dec 8 to Wed Dec 9; stage 3c only if 62 stage 1 is in and time is left. No batch starts after 12:00 on Wed Dec 9, because it could not pass `vp run check` and its review before the freeze. Thu Dec 10 is the owner's source reads (ticket 32), the acceptance walk (34) and fixes; Fri Dec 11 is Gate 3 (35). A batch that has not passed `vp run check` and its review by the end of Wed Dec 9 is held, not shipped. Only the owner moves the freeze.

## Where this meets the rules

| Where | What could go wrong | How this ticket handles it |
|---|---|---|
| Invariant 1: unknown is never zero; no wrong figure | A count-up or a tween shows an amount that is not the person's | Motion test 2 and row MO2: the final figure is in the document at the first frame. Count-ups are not built |
| Invariant 2: pockets and expected pay stay out of figures | A "simpler" picture merges cash and card, or counts expected pay to look friendlier | The rules check blocks any change that merges a pocket or adds income to a figure. Rows LN5, BD2 |
| Invariant 4: Dana and Renee are oracles | A simplification or a motion changes a figure | No figure changes in any batch. Their tests are not edited. Row BD2. A failing oracle is a stop and a question for the owner |
| Invariant 5: nothing typed reaches a URL, request, log or storage | The capture script or a prototype sends Dana's values somewhere, or a motion library phones home | Captures use only fictional values, from a served copy, and fail on any request off the origin (CP5). Prototypes load nothing from outside (PR3). Stage 3 keeps `e2e/privacy-guard.ts` rows green |
| Invariant 7: outside links go through the one link component | A "simpler" Food page makes a plain link | The rules check blocks it. The words "Link not working?" and "Before I open this link" are protected (PW6, PW7) |
| Invariant 8: the name lives in `app.config.ts` | A prototype or a string hard-codes the name | `.scratch/` is outside the check, but a stage 3 string never writes the name. Row BD8 |
| Authored content 5: fictional people are labelled | A prototype drops the label to look clean | Every example screen in a prototype carries "FICTIONAL: DANA" (row PR6) |
| Authored content 6: wording promises nothing | A shorter line reads as a promise ("You're covered", "You can save") | Protected words (Strings table), the banned phrases B01 to B13 run over every new string (row PR8, BD5), and the rules check |
| Authored content 2 and 4: routes, sources, dates | A simpler Food or credit page invents a step or drops the source and checked date | This ticket makes no claim about an official route. A change that touches route text keeps the record's source and checked date; a new claim is marked "to be read" for the owner's source read (ticket 32) |
| Accessibility rule: 44 pixel targets, focus visible, contrast, reduced motion | Motion or a flatter look breaks a floor | Rows MO1 to MO9, BD4, and a new contrast row for each new token in `tokens.test.ts` |
| `scripts/css-order-motion.test.ts` CM1 to CM4 (CM1 as ticket 62's rows MX1 and MX2 rewrite it) | A motion outside the two gates, or a layout uses `order` | Not edited here. New rows are appended after them. A page order change is made in the markup |
| `tokens.test.ts` T8: no `transition`, `animation`, `@keyframes` or `scroll-behavior` in `tokens.css` or `base.css` | A motion token set cannot live in `tokens.css` | Ticket 62 puts the duration tokens in `tokens.css` as `--motion-fast`, `--motion-base` and `--motion-slow`; those names hold none of T8's words, so T8 stands. This ticket adds no `motion.css`. A signature moment may add one token, `--motion-signature`, the same way. T8 is not edited without the owner's word |
| The policy header, `default-src 'none'` | An image, video or font is blocked in production and the page looks broken | Decision 10. The audit flags it and the owner decides first |
| First-load limit | A library or a picture pushes the first load over the limit | Decision 11: nothing loads after the first screen; a change that does not fit is held; any raise is recorded here |
| The owner's rule: options before anything is built | The audit quietly builds what it likes | Stages 1 and 2 change no tracked file. Stage 3 builds only a recorded pick or an unarguable defect |

## Strings

This ticket adds no string a person using the site reads. Its changes will, so the rules for them come first.

**Rules for strings the audit's changes add.**

| Id | Where | Rule |
|---|---|---|
| UA-S1 | Every string a stage 3 change adds or changes | Written word for word in the prototype's "Words" block with an id `U<n>-S<m>` (`<n>` the change, `<m>` the string), and copied into this ticket's "Strings added by stage 3" table in Comments before the batch is built. A change without its table is not built |
| UA-S2 | Every such string | Read against `.agents/rules/authored-content.md` rules 5 to 7 and run through `findBannedPhrases` (`src/packages/content/banned-phrases.ts`, B01 to B13) with zero hits. The check is a script in the scratchpad that imports the module read-only; the stage's tests already run it on the built text |
| UA-S3 | Plain words | Short sentences, no filler, the app's own word tables first. Where a change shortens a line, it keeps the meaning, not only the length |
| UA-S4 | Labels of controls | Start with a verb or name the thing; 44 pixel targets; no label that promises an outcome ("Get approved") |

**Protected words.** The audit may move, restyle or animate these lines. It may not drop, shorten or reword them without the owner's word, and the stage 3 check compares the text of each state before and after.

| Id | Text | Where it is now | Protects |
|---|---|---|---|
| PW1 | `Not an all-clear.` | `money-picture.ts` (`NOT_ALL_CLEAR`) | Content rule 6, B10 |
| PW2 | `Covers the costs you listed only.` | `money-picture.ts` (`COVERS_ONLY`) | Invariant 1, content rule 6 |
| PW3 | `Nothing is saved. Reloading clears it.` | `frame.tsx` (`SAVED_LINE`) | Invariant 5, the PRD's privacy section |
| PW4 | `Demonstration build, fictional examples, not yet reviewed for public use` | `frame.tsx`, `index.html` | The demonstration notice (CONTEXT.md, 2026-11-29) |
| PW5 | `FICTIONAL: DANA` (and the example's own name) | the shared eyebrow | Content rule 5 |
| PW6 | `Link not working?` | `food-now.tsx` and each outside link | Invariant 7 |
| PW7 | `Before I open this link: print or copy my work. This page can lose it while I am away.` | `external-link.tsx` | Invariant 7 |
| PW8 | `Opening a link is not applying.` | `strings.ts` (`openingNotApplyingLine`) | Content rule 6 |
| PW9 | `The county decides eligibility and timing.` | `strings.ts` (`countyDecidesLine`) | Content rule 6 |
| PW10 | The first short day's "short" word beside its figure | the calendar | Colour is never the only signal |

## Target files

All of stages 1 and 2 live in the git-ignored team folder, `.scratch/first-build/team/audit-2026-12/` (the "audit folder"). No tracked file changes before stage 3.

| Path | What it is |
|---|---|
| `audit-2026-12/capture.ts` | The capture script. Takes the matrix from `build/out/` on port 4174, in library mode or with a scratch config that has no `webServer`, writes `captures/`, `manifest.json`, the text dumps, the accessibility snapshots, the tab-stop lists, the axe results, the videos and the CP10 figures. May import `e2e/support/*` read-only |
| `audit-2026-12/build/out/` | The copy of the last built `out/`, `vercel.json` included. The serve command runs with this folder's parent, `build/`, as its working directory (decision 3) |
| `audit-2026-12/captures/` | PNG, JSON and WebM, named `<screen>-<state>-<width>-<browser>`. Part of the build is identified in the manifest by the commit and the hash of `index.html` (CP12) |
| `audit-2026-12/briefs/<lens>.md` | One brief for each of the six lenses, the skeptic and the rules check |
| `audit-2026-12/findings/<lens>.json`, `skeptic.json`, `rules-check.json` | What each agent returned, written by the stage's agent |
| `audit-2026-12/ranked-list.md` and `index.html` | The list, in words and as a page with thumbnails, in the manner of `team/prototypes/2026-12-06/index.html` |
| `audit-2026-12/prototypes/U<n>/{before,A,B,C}/` and `compare.html` | The prototypes. Static pages, no server, no outside address |
| `audit-2026-12/choices.md` | The owner's pick for each change, in the owner's words |
| `.scratch/first-build/issues/61-ui-audit-after-the-mockup.md` | This ticket. Comments get the stage notes, the picks, the "Strings added by stage 3" table, the "Build rows" and the motion purpose table |

Stage 3 files (likely, decided by the picks; the builder lists the real ones when it starts a batch):

| File | Change |
|---|---|
| `src/ui/styles/tokens.css`, `tokens.test.ts` | Only `--motion-signature` (up to 900 ms), if a pick needs a signature moment, and a contrast row for any new colour pair. The other duration tokens are ticket 62's. No `motion.css`. T8 is not edited |
| `src/ui/parts/*`, `src/ui/screens/*` | The picked simplifications, consistency fixes and motions. Each change's rows and files are written at its batch start |
| `scripts/css-order-motion.test.ts` | New rows appended after CM4 and 62's MX rows: MO1, MO4, MO5 (declared durations), MO6 and the `print.css` half of MO7. CM1 to CM4 and MX1, MX2 unedited |
| `e2e/support/a11y-table.ts`, `e2e/accessibility.spec.ts`, `e2e/support/a11y-states.ts` | A new state is a new cell in the table in `a11y-table.ts`, with a reason where a condition does not apply. `scripts/a11y-coverage-checks.ts` only compares against that table and is not edited. Existing rows unedited |
| `e2e/picked-motion.spec.ts` (new) | Rows MO2, MO3, MO5 (the stagger), MO7 (the browser half), MO8, MO9 in Chromium and WebKit. It imports the accessibility fixture (every spec must call `a11y.check` or `a11y.notApplicable`, `e2e/accessibility-fixture.ts`) and ticket 62's `pinMotion` from `e2e/support/motion.ts`. It is not `e2e/motion.spec.ts`, which is 62's |
| `scripts/export-checks.ts`, `public/vercel.json`, `scripts/policy.ts`, `package.json` | Only on the owner's word (decisions 9 to 11), each recorded here with the quote |
| `docs/product/PRD.md`, `.agents/`, `fixtures.ts`, the Dana and Renee tests | Not edited |

## I/O and edge cases

Every row is something a script, a test or a read of a file can check. Day 1 is Tue Dec 1, 2026.

### The capture (stage 1; checked by `capture.ts` itself and by a read of `manifest.json`)

| Row | Input | Expected |
|---|---|---|
| CP1 | `manifest.json` | One line for each capture: screen, state, width, browser, motion setting, path, build id. Every path exists and is a PNG over 0 bytes |
| CP2 | The screen list in `src/ui/shell/screens.ts` | Every screen with a component has its default state at V2 and V4 in Chromium and in WebKit. An id with no entry is listed under "not reachable" |
| CP3 | `e2e/support/a11y-states.ts` | Z0 to Z7 each appear in the manifest |
| CP4 | Each state reached, in Chromium at V2 and V4 | Next to the PNG: the text of the page, the accessibility tree (`ariaSnapshot`), and the tab stops in order with role, name and size. Other widths and WebKit: the PNG and the text of the page |
| CP5 | Every request made during a capture, counted by the script's own `context.route` | None leaves `http://127.0.0.1:4174`. The script fails on one and records the count, which is 0 |
| CP6 | The page clock | Each state's recipe clock, recorded in the manifest. The default is 2026-12-01 noon local; food states use `FOOD_DAY` (2026-12-03), and a stale-date state uses its recipe's own day (Z7 uses `firstStaleDay('timing-request')`). A state is never shown with a clock its recipe did not use |
| CP7 | Typed data | Only Dana's and Renee's fictional values from the PRD tables and the app's examples. Every state that shows an example has "FICTIONAL" in its text dump |
| CP8 | The checkout after the sweep | `git status` shows no change made by the sweep; the live `out/` is not rebuilt or touched (the copy is under `audit-2026-12/build/`); port 4173 is never opened; the server's working directory was `build/` |
| CP9 | A second pass with motion on | A WebM for each of: Start door hover; guided step change; an option opening; the picture first load (days inking in, the ring); a day chosen; the sheet building as boxes are ticked; About opening |
| CP10 | Chromium with CPU slowed 4 times and Slow 4G, on Start, the picture (Dana), guided step 1 | First contentful paint, largest contentful paint, long tasks over 50 ms (count and longest), layout shift. WebKit has no throttle, so its row says "not measured" |
| CP11 | Axe on each Chromium state at V2 and V4 | The list of violations by state, possibly empty |
| CP12 | Build identity | Each manifest line carries the git commit and the hash of the copy's `index.html`, so a finding is tied to one build |
| CP13 | A state that cannot be reached | Marked "not reached: <reason>"; no lens invents it |
| CP14 | The five jobs, for Dana, in Chromium at V4 | The script runs each job from Start with the app's real controls and writes to the manifest the screens visited, clicks, typed entries and Tab presses (the stops passed to reach each control from the top of the page, from the CP4 list). Typed entries agree with the pinned counts (29 on Enter, 34 on Continue; `entry-count`, rows E1 and C1) |
| CP15 | Each state reached, in Chromium at V4 | Next to the PNG, `styles.json`: for each `button`, `a`, `input`, `select`, `textarea`, `h1` to `h4`, `[role=alert]` and `[role=status]`, its accessible name, its (hashed) class and its computed font size, weight, colour, background, border, padding, minimum size, radius and shadow |

### The sweep (stage 1)

| Row | Input | Expected |
|---|---|---|
| LN1 | Each brief | Names the lens question, the files to read, what is forbidden (check, build, tests, Playwright, `MyNewAgent/`), the rules, and the finding schema |
| LN2 | A finding | Has: id; lenses; screen; state; width; evidence path; who it hurts, in one sentence; proposed change; kind (defect, simplify, motion, consistency, a11y, performance); value 1 to 3; effort S, M or L; main path yes or no; rules touched or "none"; departs from the mockup (yes with the ticket 56 row, or no); needs (library, asset, policy change, new strings, or none); confidence |
| LN3 | A finding with no existing evidence path, or no person it hurts | Dropped before ranking; counted in the report |
| LN4 | The skeptic's output | One verdict for each finding: CONFIRMED, PLAUSIBLE or REJECTED. None is missing. Rejected ones are in the "dropped" section with the reason |
| LN5 | The rules check's output | One line for each kept finding: "clear" or "blocked by rule: <invariant or rule>", with "owner may trade" or "protects people" |
| LN6 | Two lenses propose the same change | One finding, both lenses listed. Two lenses that propose opposite changes (a motion against a performance cost) stay as two options in one item |
| LN7 | The ease lens's job table | Read from the manifest (CP14), not run by the lens. For each of five jobs: screens, clicks, typed entries and Tab presses from Start, for Dana. Typed entries agree with the pinned counts (29 on Enter, 34 on Continue; `entry-count`, rows E1 and C1). Each simplify finding states its "after" for the job it changes |
| LN8 | The motion inventory | One row for each motion in the code (`ink-in`, `ring-draw`, `flash-odd`, `flash-even`, the door's lift and its `box-shadow` in `start.module.css` and `routes.module.css`, the caret turns in `routes.module.css` and `tray.module.css`), each with a purpose line from decision 8 test 1 or "no purpose: cut". A motion that ticket 62's screen table plans is listed as "ticket 62". The calendar's total stagger is computed per month grid for a 14-day and a 180-day plan and compared with 600 ms (expected about 570 ms or less for both) |
| LN9 | The performance lens's bytes | Read from the coordinator's saved check log (given in the brief), not from a build: the first load against 230,000, and the chunks. It names each finding's added bytes (estimate, labelled) |
| LN10 | The accessibility lens | For each state: the number of tab stops, each under 44 by 44, a name used twice with no number, a skipped heading level, a focus order that differs from page order. Wren (decision 14) is checked at V1 on every screen |
| LN11 | The consistency lens's table, built from CP15 | For each role, every variant found, with the screens it is on. A role with one variant is not a finding. A variant ticket 56 recorded (section 10, rulings 5 and 7) is marked "recorded" and raised once, for the owner's read |

### The ranked list (end of stage 1)

| Row | Input | Expected |
|---|---|---|
| RK1 | The score | value × confidence ÷ effort, with S = 1, M = 2, L = 4. Computed by a script from the findings, not by hand. Same input, same order |
| RK2 | Ties | Main path first, then defects, then lower effort |
| RK3 | Defects | In a section above the list, each with its fix and no prototype. Marked "fix without a pick" only after Question 1 is answered yes; until then each is marked "held" |
| RK4 | The list | At most 40 ranked entries; each has the fields of LN2 plus its "needs a pick" flag, and a thumbnail that exists |
| RK5 | Blocked-by-rule entries | In their own section with the rule and the owner's options |
| RK6 | The page `index.html` | Opens from a file at 390 and 1280 wide with no horizontal scroll; every link on it resolves inside the folder |

### The prototypes (stage 2)

| Row | Input | Expected |
|---|---|---|
| PR1 | The picks list | The top 5 ranked entries that need a pick (fewer if fewer exist) each have a folder `U<n>` |
| PR2 | Each folder | A `before` page and at least two options, `A` and `B`, that differ in kind. The before images are the real captures at V2 and V4 |
| PR3 | Each option page | Opens from a file, no server. No `src`, `href` (other than an anchor to another page in the folder), `@import` or `url()` that is not relative. A search for `http://` and `https://` in markup attributes and styles finds none |
| PR4 | Each motion option | A Play and a Replay button; a reduced-motion switch that stops it; a "slow device" switch that shows the lighter version of it; a WebM clip beside it |
| PR5 | Each option page | A fixed block with five lines: Fixes, Costs (bytes, labelled estimate, and the library or "none"), Keeps, Departs from the mockup (yes with the rows, or no), Needs |
| PR6 | An example screen in a prototype | Carries "FICTIONAL: DANA" or "FICTIONAL: RENEE" |
| PR7 | Every money figure in a prototype | Appears in the matching capture's text dump. Figures are copied, never typed |
| PR8 | Every new string in a prototype | Has an id `U<n>-S<m>` and zero hits from `findBannedPhrases` |
| PR9 | `choices.md` | One line for each change: A, B, C, "none", or "change:" with the owner's own words |
| PR10 | A change that needs a library, an asset or a policy change | Says so in its Needs line and in the owner's questions on the page. Nothing is added by stage 2 |

### Motion, for anything stage 3 builds (`scripts/css-order-motion.test.ts` and `e2e/picked-motion.spec.ts`)

Each row has one home. Rows MO1, MO4, MO5 (a), MO6 and MO7 (a) are unit rows in `scripts/css-order-motion.test.ts`. Rows MO2, MO3, MO5 (b), MO7 (b), MO8 and MO9 are browser rows in `e2e/picked-motion.spec.ts`, which pins Full with ticket 62's `pinMotion`. MO10 is a measurement recorded in Comments, not a test.

| Row | Input | Expected |
|---|---|---|
| MO1 | CM1 to CM4 as they stand (CM1 as 62's MX1 and MX2 rewrite it) | Unedited and passing: every motion sits inside the two gates; no reordering beyond CM2's `KNOWN_REORDERING` |
| MO2 | A change that updates a figure (a day chosen, a field edited) | `page.evaluate(() => { control.click(); return figure.textContent })` returns the final figure. React commits a discrete event before the call returns, so the read is before any animation frame. Chromium and WebKit |
| MO3 | The first frame of each motion | Every animation is paused at `currentTime = 0`; then `document.elementFromPoint` at the centre of each control under or beside the motion returns that control or a child of it. A `click({ trial: true })` is not used: it waits for the element to be stable, so it would test the end of the motion and not the first frame |
| MO4 | Every stylesheet under `src/` | No `animation-iteration-count: infinite` and no `infinite` in an `animation` shorthand |
| MO5 | Declared durations and delays | (a) Every `animation-duration`, `transition-duration` and `animation-delay` in a stylesheet is a `var(--motion-*)` or is on a short known list of today's literal values (as CM2 lists its five lines), and each token's value fits its category: `--motion-fast` and `--motion-base` up to 200 ms (feedback), `--motion-slow` up to 400 ms (a change of place), `--motion-signature` up to 900 ms. (b) At Full on a 180-day plan, for every calendar day, delay plus duration is at most 600 ms. This already holds (about 570 ms); the row keeps it from regressing |
| MO6 | Every `@keyframes` and `transition` | Animates only `transform`, `opacity` and a stroke offset, plus `box-shadow` on the two known doors in a `KNOWN_MOTION_PROPERTIES` list that can only shrink. None animates `width`, `height`, `margin`, `top` or `grid-template-rows`. A disclosure is the caret's `transform` |
| MO7 | Print | (a) `print.css` has no `transition`, `animation` or `@keyframes`. (b) With print emulated, `document.getAnimations()` is empty on the week sheet, the blank sheet, the route card and the food checklist |
| MO8 | Focus | The same keyboard action (Tab to the control, Enter; or Back) runs at Full and again under reduced motion. The role and name of `document.activeElement` agree between the two, so motion adds no focus move (guided Next and Back move focus by design, ticket 49), and the focus ring is visible at Full |
| MO9 | Reduced motion | With `prefers-reduced-motion: reduce`, `document.getAnimations()` is empty on each state that has a motion. Chromium and WebKit |
| MO10 | A measurement, not a gate | Chromium with CPU slowed 4 times: the longest long task during each motion on Start, guided step 1 and the picture is recorded in Comments. A motion that makes a task longer than 250 ms is cut or lightened on the coordinator's read. It is not in `vp run check`: a throttled threshold would flake |

### Stage 3 builds

| Row | Input | Expected |
|---|---|---|
| BD1 | Before a change is built | Its rows are written under "Build rows" in Comments, and the builder has seen them fail |
| BD2 | Every batch | The Dana and Renee figures and tests are unchanged, and the printed pages' tests pass unedited |
| BD3 | Every batch | `vp run check` exits 0, and the first load is within the limit the owner has set. Each raise is recorded |
| BD4 | Every state a change adds or changes | Axe passes, the state is a cell in `e2e/support/a11y-table.ts` (with a reason where a condition does not apply), and `node scripts/a11y-coverage.ts verify` passes |
| BD5 | Protected words | Each of PW1 to PW10 is in the text of every state it was in before the batch (before and after text dumps compared) |
| BD6 | Each change | A before and an after screenshot at 390 and 1280 wide, set beside its chosen prototype in the reviewer's brief |
| BD7 | A change tagged "departs from the mockup" | Has a recorded pick naming it. Without one it is not built |
| BD8 | A library, an asset, a policy change or a first-load raise | Has the owner's quote, dated, in Comments before it lands |
| BD9 | Each batch | An independent review by three lenses (behaviour and accessibility; likeness to the chosen prototype; money, content and privacy rules), a skeptic for each, and fixes rechecked, as ticket 56's stages did |

### Edge cases the rows rest on

- **A lens finds a recorded difference.** It is tagged with its ticket 56 row and not counted as new (decision 12).
- **Two lenses disagree.** Both stay, as options of one item (LN6). The prototype shows both.
- **A change needs CSS `order` to work.** Not allowed (CM2). The page order changes in the markup, or the change is dropped.
- **A simplification removes a protected line or merges a pocket.** Blocked by rule (LN5), listed for the owner, never built.
- **A state cannot be reached by the capture.** "Not reached" with the reason (CP13). Its screen is listed as not audited in that state.
- **WebKit cannot be throttled.** CP10 says so. WebKit is judged on stills, video and the unit rows only.
- **Tickets 57 to 60 are not done by Tue evening.** The audit closes without them. What exists then is audited. The rest is covered by ticket 34's acceptance walk and is named in the stage note.
- **The owner picks "none" or "change".** Nothing is built for "none". For "change", the builder builds the owner's words. If they go past the prototype, a short new prototype is made first when time allows, and otherwise the change is held.
- **Two chosen changes touch the same screen.** The coordinator orders them. The one built second rebases on the first.
- **A change that is not finished by the freeze.** Held; the app stays as it was. No half-built motion ships.
- **Ticket 62 lands while the audit runs.** The manifest's build id says which build a finding comes from. The motion lens re-reads 62's table, and the skeptic drops a finding that 62 has built.
- **62 stage 1 has not landed when 3c would start.** 3c is held. The picked motions stay on the list, and nothing is written under today's bare media query.
- **A picked motion needs a library, a picture or a video.** It uses 62's `play()` if 62 added it; a GSAP or three.js need is held and named to the owner; a picture or video needs the policy directive and the owner's word (decisions 9 to 11).
- **A capture shows a defect fixed since.** The finding carries its build id (CP12). The skeptic re-reads the code and drops it if fixed.

## Acceptance

A box is ticked only with a file, test or read that ran and passed. In stages 1 and 2 the evidence is the audit folder; in stage 3 it is a test.

- [ ] Stage 1: the manifest covers the matrix (CP1 to CP3, CP13 to CP15); no request left the origin and nothing tracked changed (CP5, CP8); the six lenses, the skeptic and the rules check each returned (LN1 to LN6); the ranked list is built by script (RK1 to RK6).
- [ ] Every one of today's motions has a purpose line or is marked for cutting, and the calendar's stagger is computed for 14 and 180 days (LN8).
- [ ] The ease lens's job table is recorded, with Dana's counts (LN7).
- [ ] Stage 2: the top ranked changes that need a pick each have a before and two or more different options, with the five-line block, offline, with the reduced-motion and slow-device switches and a video for each motion (PR1 to PR6, PR10). Every figure is copied, every example is labelled Fictional, and every new string has an id and no banned phrase (PR7, PR8).
- [ ] The owner's picks are in `choices.md` and in Comments (PR9).
- [ ] Stage 3: for each built change, its rows were written and failed first; its motion passes MO1 to MO9 and has its MO10 figure recorded; protected words are intact; no Dana or Renee figure and no printed page changed (BD1 to BD7).
- [ ] No library, asset, policy change or first-load raise landed without the owner's dated word (BD8).
- [ ] `vp run check` exits 0 on the final tree of each batch, and an independent review is recorded (BD3, BD9).
- [ ] The held changes and the ones the owner rejected are listed in Comments with the reason.

## Stages

Each stage leaves an app that ships. Times are a builder's wall-clock hours, my estimate, unverified.

**Stage 1: capture, sweep and ranked list (about 6 hours).**
- Order: write the capture script and the Tier 1 recipes (about 2.5 hours), run it (about 1 hour), run the six lenses in parallel (about 1 hour), the skeptics (about 45 minutes), then the rules check and the ranking (about 45 minutes). The coordinator reads the list before stage 2. If the capture runs long, cut in this order: Tier 2 states, V5 and V6, the video pass (CP9), WebKit V2.
- Rows: CP1 to CP15, LN1 to LN11, RK1 to RK6.
- If the work stops here: the app is unchanged and ships as it is. The owner has a ranked list of what to improve, with evidence, and can pick changes by reading. Defects are listed and wait for Question 1.

**Stage 2: prototypes (about 3 hours).**
- Order: for the top 5 changes that need a pick, in rank order, the before, then option A, then option B (and C where the kinds differ). Motion options are done last, because they take longest. The compare pages and the owner's index page are built as each lands, so the owner can start choosing before all 5 are done.
- Rows: PR1 to PR10.
- If the work stops here: the app is still unchanged. The owner can choose among the options that exist. What was not prototyped stays on the list.

**Stage 2b: the new sections (about 1 to 2 hours for each section that lands).**
- When a ticket from 57 to 60 lands: the capture script adds its states, the lenses run on those states only, and findings continue the numbering. The top finding for a section gets a prototype if time allows; the rest are listed.
- If the work stops here: the sections ship as their tickets built them, with their findings listed for the owner.

**Stage 3: build the picks.** Capped at 3a plus one 3b batch, and 3c only if time is left. No batch starts after 12:00 on Wed Dec 9 (decision 16). A batch starts only when the checkout has no other writer (decision 15).
- **3a: defects (about 1 to 2 hours).** Built without a pick only after a yes to Question 1. Rows BD1 to BD5. If the work stops here: every defect that was fixed is fixed and none of the rest has changed.
- **3b: picked simplifications and consistency fixes (one batch, up to 3 changes, about 3 to 4 hours).** Each is built from its recorded pick, with its strings table. If the work stops here: the picked changes built so far are in, and the app ships with them.
- **3c: picked motion (up to 3 changes), after 62 stage 1 and if time is left.** No foundation file: the gates, the duration tokens and `pinMotion` are ticket 62's. Each motion is written under 62's two gates with its Light form, and its rows MO1 to MO9 are added with it, simplest first. A motion with a library or an asset waits for the owner's word (BD8). If the work stops here: the motions built so far ship and the rest are held.

**What is cut first, in order.**
1. Stage 3c, and with it any picked motion that 62 has not made room for.
2. The prototypes for the new sections (stage 2b) become findings in the list only.
3. Prototypes ranked 5, then 4, then 3, fall back to a written description with a screenshot of the "before".
4. The lowest-ranked picked consistency fixes, then the lowest-ranked picked simplifications.
5. WebKit stills at V3 and the video of the About dialog.

**Never cut:** the capture's privacy rows (CP5, CP8), the skeptic and the rules check, defects (listed, and built on a yes), the owner's answer to Question 1 before any defect is built, the Dana and Renee rows, the protected words (BD5), and MO1, MO2, MO8 and MO9 for any motion that ships.

## Not in this ticket

- Any change before the owner has seen options, defects included until Question 1 is answered yes.
- The helper, the credit and identity section, the landing page and the resume code. They have their own tickets. This ticket audits what those tickets build.
- The motion levels, the Motion setting, the device signals, the frame probe, `play()` and the baseline motion of each screen. They are ticket 62's.
- A change to the printed pages' layout, count or return table (ticket 56, decision 6). A paper defect is listed and fixed only if it is a wrong word or figure.
- Counting income in any figure, and any change to Dana's or Renee's figures.
- A user account, a profile or any storage (later, after the capstone).
- A dark theme or a new colour scheme, unless a finding shows the current one fails a contrast row.
- Adding a library, an image, a video, a font file or a policy header. The ticket names the choices and asks (decisions 9 to 11).
- A spoken screen-reader pass and a test on real low-end phones. Both are a person's (Question 9).
- Moving the freeze.

## Questions for the owner

None blocks the sweep. Each has a default.

1. May defects with one right answer (a control under 44 by 44, a failing axe rule, a wrong word, a control covered at 320) be fixed without a prototype? **Default: no, until you answer.** Defects are listed and held, because your rule was options before anything is built, and nothing visible changes without your word. A one-word "yes" releases stage 3a, and you can name any defect to hold back.
2. How many changes get prototypes? **Default: the top 5 that need a pick,** so stage 2 fits before the Dec 9 freeze. More only if stage 2 finishes early.
3. Which libraries may a build use? **Default: none from this ticket.** Ticket 62 asks you by name for Motion (`motion/mini`) in its stage 3 and does not choose GSAP. If a pick needs GSAP or three.js, it is held and I ask you by name. The plain version is shown first, with its cost and what the library would add.
4. May the policy header widen for pictures and video (`img-src 'self'`, `media-src 'self'`)? **Default: the audit only flags it.** It touches the security policy. The landing page ticket is the likely first use.
5. The first load is limited to 230,000 bytes (ticket 62 may raise it to 240,000). **Default: keep the limit as ticket 62 leaves it, load nothing after the first screen, and hold a picked change that does not fit.** The other choices: raise the limit once, by a stated amount, for the audit's changes; or allow a lazy load of a library, picture or video, which needs ticket 62's no-request-after-the-first-load row changed.
6. A change that undoes part of the mockup you just had matched: **Default: it is tagged, shown beside the mockup's version, and built only if you pick it.**
7. Printed pages: **Default: unchanged through the freeze,** as ticket 56 ruled. A paper defect is listed and fixed only if a word or a figure is wrong.
8. Motion that adapts to slow devices and connections is ticket 62. **Default: 62 builds it; this audit measures it (CP10) and reports it, and builds nothing for it.** Each motion this ticket builds must still pass MO5 and the reduced-motion rows, and has its MO10 figure recorded.
9. Who does the spoken pass with a screen reader, and on a real phone? **Default: you or a helper, on Thu Dec 10,** with the list of states from the capture. The audit reads the accessibility tree only. Desktop WebKit stands in for iOS Safari in the captures and is not the same.
10. Does the audit include the landing page's acts and Wren? **Default: yes for motion, performance and accessibility; Wren on every screen at 320.** Ease of use is not judged on the landing page.

## Proposed changes to CONTEXT.md

Proposed, not made. The coordinator edits it, after the owner's picks.

- Key decisions: "Motion is purposeful: each one orients, confirms, draws the eye or connects two states; none moves a money figure; none loops; every one stops under reduced motion and in print. Libraries and assets need the owner's word and the policy header | The owner asked for animation everywhere it earns its place, and for an app that stays simple | 2026-12-06". The coordinator keeps the date of the owner's decision, which this ticket cannot confirm.
- Stack, "Styling and assets": replaced by the owner's picks if a library, an image or a video is added.

## Comments

- Drafted 2026-12-06 for the coordinator, from a read of: spec "Revised Plan" (both entries of 2026-12-06), `.agents/rules/product-invariants.md`, `.agents/rules/authored-content.md`, `CONTEXT.md`, `AGENTS.md`, tickets 54 and 56 (in full for 56), ticket 62 (decisions 4 to 15, the screen table, rows MX1, MX2, MB10), `.agents/LOCAL-RULES.md`, the memory notes on the owner's wishes and on review agents, and, in the code, `public/vercel.json`, `scripts/policy.ts`, `scripts/export-checks.ts` (`FIRST_LOAD_LIMIT_BYTES`, `firstLoadAssets`), `scripts/css-order-motion.test.ts`, `tokens.test.ts` (T8), `src/ui/shell/screen-ids.ts`, `calendar.module.css`, `flash.module.css`, `calendar.tsx` (the `--i` delay) and `e2e/support/a11y-states.ts`.
- Read in the code, 2026-12-06: the policy header blocks pictures, video and fonts (`default-src 'none'`); the first-load count covers `index.html`'s scripts, stylesheets and `modulepreload` links only; T8 forbids motion words in `tokens.css` and `base.css`; the app has four `@keyframes` (`ink-in`, `ring-draw`, `flash-odd`, `flash-even`) and transitions in `start.module.css`, `routes.module.css` and `tray.module.css`; the calendar sets its delay with `style.setProperty('--i', ...)`, which works under `style-src 'self'` because it does not write a `style` attribute.
- Not verified: whether `screens.ts` leaves `card-bill`, `card-guide` and `bank` without an entry (a search for them found none); the number of states and stills; the time each stage takes; the current first-load size (the last figure read is 226,983 after ticket 56 stage D; ticket 54 stage 3 may have changed it; ticket 62 may raise the limit); whether the View Transitions API is available in the WebKit the owner presents in; which Playwright device descriptors the installed version offers for V2.
- Not read: tickets 57 to 60 (they do not exist yet), `DESIGN.md` (it no longer governs), and the mockup (decision 13).
- Official routes: this ticket makes no claim about an official route, an agency or a source. Any finding that touches Food or a credit route carries the record's own source and checked date, or is marked "to be read" for the owner's source read in ticket 32.
- The owner's wording is quoted as given, with its spelling.
- Strings added by stage 3, Build rows, the motion purpose table and the owner's picks: to be added here as each stage lands.
- Reviewed 2026-12-06 by a zero-context spec reviewer. The review text that reached me ended inside finding 14, so findings 1 to 13 are fixed as written and finding 14 is fixed from its visible part; any later findings were not received and are not addressed. What changed:
  - Ticket 62 is now named in Blocked by, decisions 8, 9, 11 and 15, and the rules table. 62 owns the levels, the gates, the tokens, `play()`, the library and the baseline motion. This ticket builds only picked motion beyond 62's table, behind 62's gates, in `e2e/picked-motion.spec.ts` (not 62's `e2e/motion.spec.ts`). The `motion.css` file is gone. The lazy-load default is dropped, because 62's MB10 forbids a request after the first load. Stage 3c is held until 62 stage 1 lands.
  - Time: stage 1 re-estimated at about 6 hours (state recipes in two tiers, one run per state with `setViewportSize`, tab stops, aria and axe at V2 and V4 in Chromium only); prototypes cut to the top 5; stage 3 capped at 3a plus one 3b batch, with no batch starting after 12:00 on Wed Dec 9 and one writer per checkout.
  - MO6 now names its known exceptions (the two doors' `box-shadow`) and the one disclosure property (the tray caret's `transform`). Question 1 now defaults to no: defects are held until the owner says yes. The calendar claim is corrected: the stagger restarts per month grid and is about 570 ms, so MO5's cap is a regression row.
  - The serve steps are written out (a copy under `audit-2026-12/build/`, run from there; no repo Playwright config; no privacy guard; CP5 by the script's own route). CP6 takes each recipe's clock. 200 percent text is taken at 640 by 800 and text spacing at 360 by 740, as the fixture does. CP14 (the five jobs) and CP15 (computed styles) feed LN7 and LN11. MO2, MO3, MO5, MO8 and MO10 are rewritten so a test can check them, MO10 as a recorded measurement. Each MO row has one home. BD4 names `a11y-table.ts`. MO1 names `KNOWN_REORDERING`. V2 is a phone context (touch, no hover), and desktop WebKit is flagged as not iOS Safari.
- Answers, 2026-12-06. The owner's word, 2026-12-06, on leaving: "go with your suggested answers, if there is something that i didn't like or needs to change we'll discuss it then. just carry on." Every question takes its default (1 no fixes without a prototype; 2 the top 5; 3 no libraries from this ticket; 4 flag only; 5 keep the limit as ticket 62 leaves it; 6 tagged and shown beside the mockup; 7 print unchanged; 8 62 builds adaptive motion; 9 the owner or a helper does the spoken screen reader pass and the real phone on Thu Dec 10; 10 yes). Runs after ticket 54 stage 3; its prototypes go to the owner before anything is built.
- **Stage 1, 2026-12-07 (on 0e12122).** Stage 2b folded in: tickets 57 to 60, 63 and 64 had landed, so their sections were captured with the rest. Capture: 97 states, 699 stills from 388 runs (V1 to V4 Chromium, V2 and V4 WebKit, V5, V6, and an added V7 of 320 by 640 at 200 percent text), Z0 to Z7, every Tier 2 state, 10 clips; CP1 to CP15 pass. 1,311 requests, none off the origin; no tracked file changed; port 4173 never opened. Axe found 0 violations at V2 and V4 and no control is under 44 by 44. Six lenses, a skeptic each and the rules check returned (78 findings, 69 kept, 9 dropped, 2 blocked by rules that protect people). The ranked list is built by `rank.py`: 5 defects held for Question 1 (D1 no fictional tag on a person rebuilt from an example's code; D2 the Food ZIP error is not announced; D3 Wren's dock covers calendar days and controls on a phone; D4 focus can land under Wren's open panel on a phone; D5 overflow at 320 wide with 200 percent text), 40 ranked, 11 not ranked. First load by the check's count is 283,619 of 285,000. The ticket's 230,000 figure is out of date; the limit is 285,000 since ticket 63. Everything is under `team/audit-2026-12/` (git-ignored): `ranked.md`, `findings/`, `lens-notes.md`, `manifest.json`.
- **Stage 2, 2026-12-07.** Prototypes for the top five changes that need a pick, in `team/audit-2026-12/prototypes/` (git-ignored): U1 (R1, My week sheet far down on a phone), U2 (R2, the blank sheet's names and controls), U3 (R4, the pay-did-not-come note far from its button; about 3,500 px at 390), U4 (R5, the counted-pay sentence and repeats), U5 (R6, the first-short-day ring drawn out of sight; motion, with Play, Replay, the reduced-motion and slow-device switches and clips). Each folder has a before from the real captures and options A, B and C that differ in kind, with the plain-words block of PR5. Each was reviewed read-only and fixed. All pages open from a file; no attribute or style in an opened page points off the folder (the week sheet's footer shows the site address as text, as the app prints it). The owner's page is `team/audit-2026-12/index.html`; picks go in `choices.md` (PR9), with yes or no for defects D1 to D5. No option needs a library, an asset or a policy change; U1 A and C depart from the mockup's order, and U5 C drops the ring's drawing. Stage 3 waits for the owner's picks.
