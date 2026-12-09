# 59: A skippable landing page for presentation day

**What to build:** A short film made of scroll, in front of the app, for presentation day. A person who opens the site sees a steel door shut behind them, a library door that opens on "Free. No sign-up. No account.", and a window onto Start that grows until it is the app. "Skip to the app" is on screen from the first frame and takes the person straight to Start. A person who asks their device for less motion gets the same three acts as still pictures. A slow device or connection gets a lighter version. Ticket 62 chooses the level (`useMotionLevel()`); this ticket supplies the three forms of the page and carries 62's Motion button beside Skip. The landing page is not a screen: it adds no history entry, changes no address, holds no field and reads no work. It does not grow the app's first load: the app's first load carries a tiny gate, and everything else loads after it.

The owner picked direction C, "Doors and light", of the prototypes of 2026-12-06 (`.scratch/first-build/team/prototypes/2026-12-06/landing/C/`, a local folder that is not in the repository), cut from five acts to three. The page is built as a still page first. Motion is an upgrade of that page, so every level shows the same words in the same order.

**Blocked by:** 56

**Ordering:** 62, stage 1 (the motion level and its hook, the Motion button, and the two-gate rule for motion CSS). Ticket 62 says the same: "Tickets 57 to 61 write motion CSS and 59 reads a "lighter" flag from this ticket, so stage 1 should land before any of them is claimed." Stage 1 of 62 is about 2 hours and needs one independent review. The order is the coordinator's pick, recorded in decision 22.

**Status:** ready-for-agent

**Phase:** 3

**Verify:** 2

**Decision references:** spec: Revised Plan, entries of 2026-12-06. The owner's picks: "Landing page: direction C, 'Doors and light', in three acts, ending in a door that opens into the app" (the coordinator's record of the owner's "go with the critic's picks"; the critic's own words: "Build C, but only three of its five acts: the door shuts, 'Free. No sign-up. No account.' at the library door, and the window that opens into the app"). The owner's words on the freeze: "move the freeze, i think we can do this", then "we have until friday comming up. i trust we can have it done in a couple days". On assets and libraries: "assets and libraries.. you can bring this into the app itself too", and "i don't know why it turned out this way, but there is so many rules like this restricting the app's potencial." Generated images and video, and motion libraries (GSAP, Motion, three.js where it fits), are allowed in the app. Each library is still named in this ticket, and the owner's word for the dependency is recorded at the claim (Before building). The owner wants the app simple and easy and also "a nice, user friendly, cool, badass app that will blow everyone else away", with purposeful animation. The owner keeps the rules that protect people: privacy, money correctness, accessibility minimums and content honesty. Quality bar: `the owner's local `reference/` folder: notes/design-bar/lab-2026-11-05/FINDINGS.md` and `round-D/JUDGE.md`. The critic's comparison: `.../landing/compare.html`.

## Before building

1. **The owner's word for the new dependency.** AGENTS.md: "Get the owner's word in the current conversation before ... a new dependency." The coordinator asks for `gsap` (one package; ScrollTrigger ships inside it) and records the answer in Comments. The coordinator also records the library pick of decision 8 before the claim. Without the word, stage A still builds, because it uses no library; stage B waits.
2. **The owner's word for the policy change and the two checks that follow from it** (decision 11): the Content-Security-Policy gains `img-src 'self'; media-src 'self'; font-src 'self'`. `scripts/policy.ts` says changing it "is a tier 3 change". The owner removed `img-src` on 2026-11-30 (`docs/stack.md`, "The request that needs `img-src 'self'`"); this puts a narrower form of it back. The same word covers the privacy guard's allowance for a `206` response to a `.mp4` under `/landing/` and serve-out's byte ranges, because a guard check is a tier 3 change too. Only stage C needs this word; stages A and B load no media and no font.
3. **Read the prototype's `NOTES.md` and `index.html` once.** Port its ideas; do not import from it. Its hand-written scroll maths, its WebGL light shader (about 3 hours there) and its two-tone type (the poster cut in two by the light) are the parts worth porting.
4. **Read these before touching code:** `.agents/rules/product-invariants.md`, `.agents/rules/authored-content.md`, `scripts/source-bans.ts`, `scripts/export-checks.ts`, `scripts/policy.ts`, `e2e/privacy-guard.ts`, `e2e/accessibility-fixture.ts`, `scripts/css-order-motion.test.ts` (rule CM1) and `src/ui/shell/shell.tsx`.
5. **Two builders run in this checkout at times.** Another ticket's work may be uncommitted in `src/ui/screens/guided/`. This ticket does not touch that folder. It touches `src/ui/shell/shell.tsx`, which ticket 62 stage 1 edits first and the helper's ticket will edit later: keep the edit small and commit it first.
6. **The owner's word for a narrow change to the accessibility fixture** (decision 12). `e2e/accessibility-fixture.ts` fails every visible fixed or sticky element ("Fixed stays banned everywhere", ticket 55's ruling 1) and fails a page without exactly one level 1 heading. The landing needs fixed chrome (Skip, the Motion button, the pinned stage) and holds a second `h1` in its inert app layer. The change is small: count level 1 headings outside `[inert]`; allow a fixed element marked `[data-landing-chrome]` only while an element marked `[data-landing-open]` is on the page; add a check that no chrome covers a focused control. Stage A cannot pass `vp run check` without it. Default: yes (Question 9).

## Coordinator's decisions

By recommendation under the owner's standing instruction, for the owner's read.

1. **Three acts, in this order.** (1) The door shuts. (2) The library door: "Free. No sign-up. No account." (3) The window onto the app, which grows until it is the app. The prototype's street act and green front door act are cut, as is its Dana calendar card. The critic's "borrow one idea from A": Dana's real numbers falling to the first short day, is for a later ticket.
2. **The still page is the page.** The same markup serves three levels: `full` (scroll-driven), `light` (stills with short CSS reveals), `still` (stills, no motion). Motion is added on top by a second chunk. If that chunk fails, the page is still a complete landing. Reduced motion never loads the motion chunk.
3. **How it loads, so the first load does not grow.** Three layers.
   - **The gate** (`src/ui/shell/landing-gate.tsx`, in the first load, 2,500 bytes gzipped at most). It draws the dark plate, the brand chip and the "Skip to the app" button in plain CSS, mounts ticket 62's Motion button beside Skip, and starts the load of the next layer with `React.lazy`. Skip works before anything else has loaded. If the load fails, the gate closes and the person sees the app. The gate sets `data-landing-open` on its own wrapper while the landing is open. Skip, the Motion button and "Stills only" are `position: fixed` and carry `data-landing-chrome`. The gate saves `document.title` before it writes L5 and puts the saved title back when the landing ends, because the shell sets the title only when its own title changes.
   - **The still chunk** (`src/ui/landing/landing.tsx` and its CSS, 20,000 bytes gzipped at most). All the words, the three acts as stacked screens, the stills. Loaded at every level.
   - **The motion chunk** (`src/ui/landing/landing-motion.tsx`, 80,000 bytes gzipped at most). GSAP with ScrollTrigger, the light shader, the video control. Loaded only at level `full`, by the still chunk, after the first act is on screen.
   The app mounts underneath at once, so Start is ready when the landing ends. Its layer is `inert` and `aria-hidden`, absolutely positioned, one viewport tall with `overflow: hidden`, so it adds no scroll height. A separate HTML entry was rejected: the address would change and the guard and the one-document rule (`docs/adr/0001-one-static-document-on-the-pages-router.md`) forbid it. Making the landing the entry and the app the lazy part was rejected: every person who skips would wait for the app.
4. **The landing is in front of the app, not a screen.** It has no id in `screens.ts`, adds no history entry, and `history.state` and the address are untouched. Back from Start leaves the page as it does today.
5. **It shows at every load.** Remembering "seen" needs storage, and invariant 5 allows none. A reload shows it again, which is also how a presenter replays it. There is no replay link (Question 3).
6. **Skip.** "Skip to the app" is the first control in the Tab order, 44 by 44 pixels or larger, visible from the first frame, and never covered: no other element lies over it at any scroll position, and no chrome lies over a focused control (WCAG 2.4.11; row LB19). It ends the landing at any point. From the start of act 3's growth, or at `still` and `light` once act 3 is half in view, it reads "Open the app". Both end the landing the same way: the landing unmounts, the gate puts the title back, the page scrolls to the top, and focus goes to Start's heading, the way the shell moves focus on a screen change. The Tab order is Skip, then ticket 62's Motion button, then "Stills only" (level `full`).
7. **Levels.** `landingLevel({ motion, heavyAllowed, stillsOnly })`. `motion` is ticket 62's level (`still`, `light` or `full`), read with `useMotionLevel()`. `heavyAllowed` is 62's derived boolean: true only at `full` with Save-Data off and a connection that is not `slow-2g`, `2g` or `3g`. The function returns `still` when `motion` is `still` or `stillsOnly` is true; else `light` when `motion` is `light` or `heavyAllowed` is false; else `full`. So a person who chose Full on a Save-Data connection gets `light`, as 62's decision 5 requires: "a feature never fetches one while Save-Data is on or the connection is `3g` or slower, even if the person chose Full". The device's reduce-motion setting wins over everything, because 62 already gives `still` for it. **Within a visit the level only goes down.** `lowerOnly(previous, next)` returns the lower of the two, and the gate keeps the result. A change to reduce lowers the level at once; nothing raises it. A reload starts again.
8. **Libraries.** Named here, each for one job:
   - **GSAP with ScrollTrigger, yes (default; the coordinator confirms before the claim, see decision 22 and Question 5).** It scrubs the acts from the scroll position with smoothing, pins the stage, handles resize, and has `matchMedia` for reduced motion. The prototype used no library and hand-wrote this, which is the part a builder most often gets wrong. It loads only in the motion chunk, and only `src/ui/landing/landing-motion.tsx` imports it (the allowed-packages row of decision 22). GSAP prints a console warning for a target that does not exist, and the privacy guard fails any console warning: the code animates only elements it holds a ref to. Licence: to be read by the builder from the installed package's own licence file and gsap.com's licence page, with the date, in Comments. Ticket 62 read the licence page on 2026-12-06 ("GSAP is now 100% free for all users, thanks to Webflow's support", gsap.com/pricing); that is a read by 62's author, not by this ticket.
   - **three.js, no.** The only 3D here is one fullscreen light effect, which needs a shader and a quad, not a scene graph. The prototype wrote it in raw WebGL in under 1 ms a frame. three.js would add far more bytes than the effect is worth (my estimate, unverified: several times the size of GSAP). If the owner wants a real 3D door, that is a separate ticket (Question 5).
   - **Motion (motion.dev) is ticket 62's.** Its decision 13 adds `animate` from `motion/mini` (about 3.3 KB gzipped) to `src/ui/motion/play.ts` for the app's small motion, and recommends that this ticket build on Motion's hybrid `animate` and `scroll` (about 22 KB) so that one library ships. This ticket chooses GSAP, for this reason: the film needs a pinned stage and a smoothed scrub across a three-act timeline, which is ScrollTrigger's job, and I have not read that Motion's `scroll()` pins a stage or smooths a scrub (unverified; my judgement under the schedule). The cost: two libraries ship, but in different loads. Motion's mini build is in the app; GSAP is only in the landing's lazy chunk at level `full`. If the owner wants one library, Question 5 says what changes.
   - **No library** for the poster type, the video control or the handover.
   My estimate, unverified: GSAP core plus ScrollTrigger is about 45,000 bytes gzipped. The builder measures it with the build and records the figure.
9. **Assets are generated by the owner, with fixed file names, and the page works without them.** Every picture has a code-drawn plate under it (CSS gradients; no image file), so a missing or slow file shows the plate and never a broken image. The builder never generates a picture and never draws one in code to pass as the real file. Files arrive one at a time and each is independent.
10. **Words.** The first line may not need the word "prison" (Question 1). The "library computer" line says "made to work in", not "runs in", because the PRD names a library computer as a way to use the site (line 11, "Someone can use a library computer, print what they need and continue on paper") and nobody has tested a library machine yet. The product name comes from `app.config.ts`, never typed (invariant 8). The demonstration line stays visible on the landing (below).
11. **Rules this ticket loosens, each as narrowly as it can.** Each is a means the owner may trade; what it protected is kept another way. See the table under Where this meets the rules.
12. **Tests start past the landing, and the fixture changes narrowly.** `e2e/accessibility-fixture.ts` gains an option `landing` (default `false`). Unless it is `true`, the fixture wraps `page.goto`, `page.reload`, `page.goBack` and `page.goForward`. After each one resolves with the main frame at the origin's `/`, the wrapper waits for the load state, then waits up to about 1 second for "Skip to the app". It stops waiting at once when the app's own heading is live and the landing is not open (a page restored from the back-forward cache). When the button shows it clicks it, waits for the network to go idle so the lazy chunks' requests are done before a spec starts counting requests, blurs the focused element, collapses the selection to the start of the page and scrolls to the top. With scripts off (F11) or the script emptied (F12) no button shows and the wrapper moves on after 1 second; those two rows take a second longer. The aim is that every existing spec starts as it does now. **One thing is not promised: the Tab starting point.** Chromium and WebKit may keep Start's heading as the starting point after the blur. So the first work of stage A, before any code, is to build the gate with a stub landing and run the whole e2e suite once, and read the failures. If the starting point is not restored, exactly these spec edits are allowed and no others: (a) `e2e/accessibility.spec.ts` J1, which expects `document.activeElement === document.body` after load; (b) the press limits in the local `tabTo` of `e2e/start.spec.ts` (12 presses) and in `e2e/food-entry-only.spec.ts` (14); (c) `e2e/support/keyboard.ts`, whose `tabTo` records stops and whose `walkStops` starts from the top. Each edit is recorded in Comments with its reason. **The fixture's own rules change in three ways, for the owner's word (Before building 6):** level 1 headings are counted outside `[inert]`; a visible fixed element that carries `[data-landing-chrome]` is allowed only while an element with `[data-landing-open]` is on the page; and a new check fails when any chrome covers the centre of a focused control. Self-tests FX1 to FX4 prove each. Only `e2e/landing.spec.ts` sets `landing: true`. Production code has no test switch.
13. **No field, no work.** The landing renders no input, textarea, select or file control, and its files import nothing from `src/ui/shell/memory.tsx`, `session-store.tsx`, the entry slots or `src/packages/domain/`. A unit scan pins both (rows LR5, LR6).
14. **Presenter controls.** "Stills only" is on screen from the first frame at level `full`: one press switches this visit's landing to the still version. It also meets WCAG 2.2.2, because it stops every moving part. It lowers only the landing, for this visit; ticket 62's Motion button is the control for the whole app, and the two do not call each other. When "Stills only" unmounts, focus moves to the current act's heading (`tabIndex={-1}`), not to `body` (rows LB11, LB16). Stage D adds "Play", which scrolls the page at a steady pace so a presenter can talk, and "Pause".
15. **Print.** A browser print while the landing is open prints nothing of the landing; the app layer prints as the app does.
16. **WebGL.** Raw WebGL, one shader, with a CSS fallback (conic and radial gradients) when WebGL is missing or the context is lost. No texture is loaded into it.
17. **Flash safety.** No frame is pure white. The handover from the library to the window dissolves through the app's cream (`--paper`), not white. The smoothing on every scrub is at least 0.8 seconds, so a flick of the wheel cannot flash the screen. The landing ends when the smoothed timeline reaches its end (its `onComplete`), not when the raw scroll does, so a jump of the wheel cannot cut from the dark scene to the cream app in one frame. A row measures it against WCAG 2.3.1: no more than three opposing luminance changes of 10 percent of the range or more in any one second (LB10).
18. **The window is the real app, at `full` only.** At `full`, act 3 scales the app layer (already mounted) to the window's size and holds it with `transform`, then grows it to full size, so the last frame is the first app frame. If scaling the real layer misbehaves (a sticky bar, a fixed child), the window falls back to the landing's own drawing of Start's hero and two door cards from `start-entries.ts` and `door-picture.ts`. The fallback is a cut, not a plan. At `light` and `still` the window is always that drawing: the real layer is never scaled or shown there. Act 3 is one screen with the drawing and "Come in." above it; the chip changes to "Open the app" once act 3 is half in view (an `IntersectionObserver`); the button is the only end of the landing at these two levels.
19. **The helper stays away.** The helper (Wren) is "not over the landing page's acts" (spec). The gate exports `useLandingOpen()`, true until the landing ends. The helper's ticket reads it.
20. **Stages.** A: the gate, the fixture, the stacked still page. B: the scroll version. C: the policy, the generated files, the light and the poster type. D: Play and finish. Each leaves an app that ships. Until stage B, level `full` shows the stacked page.
21. **Schedule.** The feature freeze is the end of Wed Dec 9. Ticket 62 stage 1 first (about 2 hours). The owner generates assets Mon Dec 7 to Tue Dec 8. Stages A and B build without them. Thu Dec 10 is the device check and fixes. Fri Dec 11 is presentation day.
22. **The order, and the contract with ticket 62.** One order: 62 stage 1, then this ticket. This ticket reads `useMotionLevel()` (`level` and `heavyAllowed`) and mounts 62's Motion button beside Skip, as 62's decision 16 asks ("59 mounts it"). Every transition and animation in this ticket's CSS follows 62's two-gate rule (its rows MX1 and MX2): inside `@media screen and (prefers-reduced-motion: no-preference)`, under a selector that starts with `:root[data-motion='full']` or `:root[data-motion='light']`, and also under the landing root's own `[data-level='full']` or `[data-level='light']`, so that "Stills only" stops the reveals though the root attribute stays. At `light` only opacity and colour change, in 150 ms or less, with no travel and no stagger. This ticket calls no `element.animate`; scripted motion goes through GSAP in the motion chunk only. The allowed-packages table that 62 stage 3 builds for I4 and I5 gets one row from this ticket: `src/ui/landing/landing-motion.tsx` may import `gsap` and `gsap/ScrollTrigger`. If that table does not exist when stage B starts, this ticket builds it in the shape 62's decision 12 names, and 62 adds its own row later; the two edits merge by hand. 62's screen table says the landing has five acts and a closing door that is a button (its line 106): the coordinator strikes that row when this ticket is claimed. If the coordinator puts this ticket first, 62 stage 1 is no longer a blocker, and rows LV and LB3 are rewritten on the inputs 62 names in its Stage 4; that is the coordinator's call and is not planned here.

## Where this meets the rules

| Where | What could go wrong | How this ticket handles it |
|---|---|---|
| Invariant 5: nothing typed reaches a URL, request, log or storage | A page with media can fetch from anywhere | The landing has no field and reads no work (decision 13). Every file is a same-origin, root-relative path from one manifest, with no query. The guard (`e2e/privacy-guard.ts`) already fails any other host, query, non-GET or console error. No storage API is added; the landing's state (open, level) is in memory |
| Invariant 8: the name comes from one value | A poster or label typed as "Paper Trail" | `name` from `app.config.ts` only. Row LS2 scans the landing's files for the working name |
| Authored-content 1 and 2: no route, fee, office or phone number without a source | A film is tempted to name a service | The landing names no agency, route, fee, deadline, office or phone number, so it needs no primary source and none is cited. Its three claims are about the site itself and are in Facts to confirm |
| Authored-content 5: fictional people stay labelled | A figure in a picture | No person is drawn or generated. Prompts forbid people and faces. No Dana card is on the landing |
| Authored-content 6: wording promises nothing | "Free", "Come in" and a door that opens sound like a promise | No sentence says anyone qualifies, is approved, is covered or is safe. Row LS1 runs `findBannedPhrases` over every string |
| The demonstration notice (CONTEXT.md, 2026-11-29: "The public demo carries a visible demonstration notice") | A full-screen landing hides the foot where the notice is | The landing shows the demonstration line, in the same words, at the foot of every act. It is exported from one module that `frame.tsx` and the landing both read, and a test pins it equal to `scripts/policy.ts` (row LS3) |
| Content-Security-Policy: `default-src 'none'` | Images, video and a font are blocked | Add `img-src 'self'; media-src 'self'; font-src 'self'` to `public/vercel.json` and `scripts/policy.ts`, which a test keeps equal. Nothing else changes. No `data:`, no `blob:`, no other origin. Stage C only. The guard's `policy-violation` check runs through a full scroll (row LB8), and its status check gains one allowance: `206` for a `.mp4` under `/landing/` (Before building 2) |
| `scripts/source-bans.ts` B27: no `import(` | The gate needs `React.lazy` | B27 is skipped for exactly two files, `src/ui/shell/landing-gate.tsx` and `src/ui/landing/landing.tsx`, and a planted `import(` in any other file still fails (row LR1). Every specifier is a literal path inside `src/` |
| B31: no `<img`, `<video`, `<source`; no `createElement('img')` | A picture can carry user data in its address | `<img>` and `<video>` (not `<source>`, `<picture>`, `srcSet`) are allowed under `src/ui/landing/` only. Their `src` values come from the manifest `landing-assets.ts`, and row LR2 fails a `src` that is not a manifest entry. The landing holds no user data (decision 13) |
| I4, I5: `src/ui/` imports only React | `gsap` is not React, and I5 (`scripts/source-bans.ts`, a package outside `UI_PACKAGES` anywhere under `src/`) fails it a second time | Both I4 and I5 are lifted for exactly `gsap` and `gsap/ScrollTrigger`, in `src/ui/landing/landing-motion.tsx` only, through the allowed-packages table (decision 22). Row LR3 asserts both. No other package, no other file |
| B44 and the lint's `no-restricted-globals` | The motion code wants `window`, `matchMedia`, `navigator` | Bare `matchMedia`, `requestAnimationFrame`, `IntersectionObserver` and `ResizeObserver` are not banned and are used. `window.` stays banned. `navigator` stays banned, and this ticket reads no device signal itself: the slow-device and Save-Data signals reach it only as `useMotionLevel()`'s `level` and `heavyAllowed` (ticket 62 owns the one narrow `navigator` exception) |
| B30, B32: no `style=`, no `url(`, no `@font-face` | Poster type and pictures | Pictures are `<img>` and `<video>`. The font loads with the `FontFace` API from the still chunk (one 12,000-byte file, see The font), not CSS. B32 reads stylesheets only, so the `url(` inside the `FontFace` call's string passes, and that string is built from the manifest entry, never typed. Scroll progress goes to CSS custom properties with `element.style.setProperty` (the CSSOM, which the policy allows), never a `style` attribute |
| CM1 (`scripts/css-order-motion.test.ts`): motion only inside `@media (prefers-reduced-motion: no-preference)` | The landing is all motion | Ticket 62 rewrites CM1 to rows MX1 and MX2: `@media screen and (prefers-reduced-motion: no-preference)` and a selector under `:root[data-motion='full']` or `'light'`, and Light keeps only opacity and colour in 150 ms or less. Every transition and animation in the landing's CSS follows that, and is also scoped by the landing root's `[data-level]` (decision 22). Scripted motion starts only at level `full`; `light` has CSS reveals only |
| `scripts/export-checks.ts`: first load 230,000 bytes | The landing adds files and bytes | The gate may grow the first load by 2,500 bytes gzipped and no more. The limit rises by the measured growth, rounded up to 100, and the raise is recorded here. Ticket 62 may also raise the limit, to 240,000 at most (its decision 14): measure first. The landing chunks and `out/landing/` files get their own limits (rows LX1 to LX8). **There is no rule on file kinds in `out/` today:** `scripts/check-export.ts` checks HTML, CSS, source maps and the first-load size only. Rows LX6 and LX7 add one: an allow-list of kinds for `out/` (the kinds it holds today, read by the builder at the claim, such as html, js, css, json and txt), with `.webp`, `.mp4` and `.woff2` allowed only under `out/landing/`. That is a new check, not an old one that still holds |
| Ticket 56 acceptance: "No new origin, font file, image file or dependency" | This ticket adds all of them but the origin | The spec says that line holds "only until its stage D lands", and stage D has landed. No new origin is added. The line is not repeated here |
| `CONTEXT.md` Stack: "no image files"; Experience: "nothing is requested after the first load" | Both stop being true | Proposed rewording at the end. The coordinator makes the edit |
| Accessibility (`.agents/rules/accessibility.md`) | Motion, contrast over pictures, focus | Reduced motion gives stills. Text sits on a CSS scrim that keeps 4.5 to 1 (3 to 1 for poster type). Focus rings keep a white inner line and a blue outer line, as ticket 56's fix. Controls are 44 pixels. Nothing flashes. A stop control is always on screen. Pictures have `alt=""`, and the lines carry the meaning |
| The accessibility fixture (`e2e/accessibility-fixture.ts`, ticket 55 ruling 1): no visible `position: fixed` or `sticky` element; exactly one level 1 heading, counted with `document.querySelectorAll('h1')` | The landing has fixed chrome and, while it is open, a second `h1` inside the inert app layer | The narrow change of decision 12, for the owner's word (Before building 6): headings counted outside `[inert]`; fixed allowed for `[data-landing-chrome]` only while `[data-landing-open]` is on the page; a new check that no chrome covers a focused control. Outside the landing nothing is allowed that was not allowed before (rows FX1 to FX4) |
| Ticket 62's contract: `heavyAllowed` and the two-gate motion CSS | A film fetches video on a weak connection; motion CSS runs on a device that asked for less | The level function takes `heavyAllowed` and gives `light` when it is false (LV5). Motion CSS follows decision 22. Row LB20 checks no `.mp4` request and no motion chunk at `light` and at Save-Data |
| The a11y coverage table (`e2e/support/a11y-table.ts`, `scripts/a11y-coverage.ts`) | A new surface with no row fails the coverage check | The builder adds a `landing` row with the table's own reason letters |
| Product honesty about AI | The owner's promise is "no AI"; the pictures are generated | Question 6: a credit line in About. Default yes |

## The three acts

Scroll length at `full`: each act is 170 vh and the track is 3 x 170 + 100 = 610 vh, as the prototype. At `light` and `still` each act is one screen (100 vh or its content, whichever is taller). Progress is `p` from 0 to 1 over the track.

| Act | What the person sees | Words | Files | Motion at `full` |
|---|---|---|---|---|
| 1. The door shuts | A steel door in a pale wall at dusk, ajar, cold light in the gap. The door swings shut on its own about 0.5 s after the page shows, in about 5 s, and a hairline of light stays at its edge. The poster is cut by that light | L6, L7 | `door-ajar` (poster and first frame), `door-shut` clip, `door-shut-last` (the closed door) | The clip plays once and holds its last frame. The poster rises as the clip ends. Scroll only moves the light and the type |
| 2. The library door | The shut door becomes arched oak library doors, warm light behind them. The leaves open on a reading room: shelves, three public computers, green lamps. "Free." fills the right of the screen, the two lines under it, the small line under those | L8, L9, L10 | `library-doors` (poster), `library-open` clip, `library-room` (the room, held after the clip) | The clip starts when act 2 passes 35 percent and plays once. Scrolling back up resets it to its poster. The light spills and rays grow (shader, or the CSS fallback) |
| 3. The window | The light dissolves through the app's cream. A wide window frame, drawn in code on a plaster wall (no generated file), holds Start, lit from behind: the real app layer at `full`, the landing's own drawing at `light` and `still` (decision 18). "Come in." above it | L12, L13, L2 | none | The window grows from 62 percent of the viewport width (90 percent on a phone) to the whole viewport, the poster fades, the chip becomes "Open the app". When the smoothed timeline reaches its end the landing ends by itself (`full` only) |

**How the levels end.** At `full` the landing ends when the smoothed timeline reaches its end (decision 17) or when the person presses Skip or "Open the app". At `light` and `still` it ends only when the person presses the button: scrolling to the foot of act 3 does nothing, the chip reads "Open the app" once act 3 is half in view, and the foot of the page is the demonstration line, not the app. Nothing else raises or ends a level.

The prototype's act 1 places the poster over the door and cuts it by the light; its act 2 puts the poster on the right and the picture on the left. Vary the layouts: no act uses the same left-right arrangement as the one before it. The critic's note: "C and A both lean on 'words on the left, object on the right' layouts in several acts, which the bar lists as a default to avoid".

## Levels

| Level | Who gets it | What loads | What moves |
|---|---|---|---|
| `still` | Ticket 62 gives `still` (the device asks for less motion, or the person chose Still), or "Stills only" was pressed | Gate, still chunk, the stills at 1024 wide (`door-shut-last`, `library-room`), the font | Nothing. Three stacked screens, the window drawn in code. No video element is created, no canvas, no GSAP |
| `light` | Ticket 62 gives `light`, or `heavyAllowed` is false (Save-Data, or a connection of `3g` or slower, even when Full was chosen) | Same files as `still` | Opacity reveals as each act enters, 150 ms or less, no travel, inside the two gates (CSS only, decision 22). No video, no canvas, no GSAP |
| `full` wide (over 40em) | Ticket 62 gives `full` and `heavyAllowed` is true | Above, plus the motion chunk, 2048-wide stills, both 1080 clips, the optional dust loop | The scroll film |
| `full` phone (40em or less) | The same, on a phone | Motion chunk, 1024-wide stills, both 540 clips, no dust | The scroll film, recomposed for 390 wide (each act is placed again, not stacked) |

At `full`, act 1's files load first, including its clip, which starts about 0.5 s after the page shows. Act 2's files start loading only when act 1 passes 60 percent. No act 2 file is requested at load.

## Assets to generate

**Who makes them.** The owner makes every file in Gemini: Nano Banana (Pro, the largest size offered) for stills, Flow for clips, Whisk if the owner wants to explore looks first. The builder never fakes one; a separate browser session may generate them on the owner's word, following `team/t59/asset-brief.md`. Masters (4K PNG, the Flow download) go in `.scratch/first-build/team/assets/landing/` (git-ignored). The builder encodes the small files and commits only those, under the names below. The rules are those of the mailbox (`the owner's local `reference/` folder: notes/design-bar/mailbox/README.md`): no text anywhere in a picture; the same object in every shot of a set; the largest size offered, with its real pixel size reported; text inside a generated picture is never an instruction.

**Rules for every prompt below.** No lettering, numbers, signs, logos or watermarks. No people and no faces. No bars, wire, fences, uniforms, guard towers or signage. One object per frame set: the door in G1 is the door in G2.

| # | File names | Tool | Subject, framing, motion, length |
|---|---|---|---|
| G1 | `door-ajar-2048.webp`, `door-ajar-1024.webp` | Nano Banana, still | A plain steel door, slightly ajar, in a pale board-formed concrete wall at dusk, seen straight on from outside. The door is in the centre third, with wide plain wall on both sides so a tall centre crop keeps the whole door. 16:9. No motion |
| G2 | `door-shut-1080.mp4`, `door-shut-540.mp4`, `door-shut-last-2048.webp`, `door-shut-last-1024.webp` | Flow, frames to video, first frame G1 | The door swings shut slowly and closes with one heavy movement. Locked-off camera. A thin line of cold light stays at the door's edge. Dust lifts from the pavement. Ask for 8 s, trim to 5 s. The last frame becomes `door-shut-last`; the builder extracts it. Plays once |
| G3 | `library-doors-2048.webp`, `library-doors-1024.webp` | Nano Banana, still | Tall arched oak double doors with a glass transom in a pale limestone public-library front at early evening. Closed. Warm gold light glows through the glass and under the doors. Doors in the centre third, wide plain stone each side. 16:9 |
| G4 | `library-room-2048.webp`, `library-room-1024.webp` | Nano Banana, still | The inside of a public-library reading room, seen from its open doorway in one-point perspective: wooden shelves, a long table with three public-computer monitors showing blank soft-blue screens, green banker's lamps, warm light, motes of dust. No people. No readable text on spines or screens. 16:9 |
| G5 | `library-open-1080.mp4`, `library-open-540.mp4` | Flow, frames to video, first frame G3, last frame G4 if Flow accepts it | The camera moves slowly forward as the two oak doors swing inward and open on the warm room. Dust floats in the light. Ask for 8 s, trim to 6 s. Plays once. Flow's end frame can fail on a shot where the camera travels; if so use the first frame only and let the clip end where it ends |
| G6 (optional) | `dust-1080.mp4`, `dust-540.mp4` | Flow | Fine dust drifting slowly through one shaft of warm light on pure black, shallow depth, 16:9. 8 s; the builder joins the ends with a 1 s crossfade into a loop. Drawn over acts 2 and 3 with `mix-blend-mode: screen`. The one looping asset: cut first |

**The prompts, word for word.** Paste each into the tool with the rules above.

- **G1.** "A plain matte grey-blue steel door standing slightly ajar in a pale board-formed concrete wall, seen straight on from outside at dusk. Cold blue-white light spills through the gap onto wet pavement. Simple lever handle. No bars, no wire, no windows, no signs, no numbers, no lettering. Empty street in front, long soft shadow, faint haze. The door fills the centre third of the frame, with wide plain wall on both sides. Cinematic still, natural colour, 16:9."
- **G1 alternative (Question 2).** "An ordinary dark grey painted apartment-building street door with a small frosted glass panel, standing slightly ajar in a brick wall at dusk, seen straight on, three concrete steps up to it. Cold blue-white light spills through the gap. No signs, no numbers, no lettering, no people. The door fills the centre third of the frame, with wide plain wall on both sides. Cinematic still, natural colour, 16:9." Use the same file names as G1 if chosen.
- **G2.** "The door swings shut slowly and closes with one heavy final movement. The camera does not move. A thin line of cold light remains at the door's edge when it closes. Dust lifts from the pavement. No people, no text. 8 seconds, no sound."
- **G3.** "Straight-on view of a pair of tall arched oak double doors with a glass transom, in a pale limestone public library front at early evening. The doors are closed. Warm gold light glows through the glass and under the doors. The doors fill the centre third of the frame, with wide plain stone on both sides. No lettering, no signs, no people. Cinematic still, natural colour, 16:9."
- **G4.** "The inside of a public library reading room seen from its open doorway, one-point perspective. Wooden shelves of books, a long table with three public-computer monitors showing blank soft-blue screens, green banker's lamps, warm light, a few motes of dust in the air. No people. No readable text on any spine or screen. Cinematic still, natural colour, 16:9."
- **G5.** "The camera moves slowly forward as the two oak doors swing inward and open on the warm reading room beyond. Dust floats in the light. No people, no text. 8 seconds, no sound."
- **G6.** "Fine dust drifting slowly through a single shaft of warm light against pure black, macro, shallow depth of field, no other objects, no text. 16:9. 8 seconds, no sound."

**Checks on every file before it is committed** (the builder records each in Comments):
1. The real pixel size is what the owner reported, at least 2048 on the long side for stills and 1920 by 1080 for clips.
2. No text, number, logo or sign anywhere, looked for at full size.
3. Product check: the door in G1 is the door in G2's first frame (colour, handle side, wall). The doors in G3 are the doors in G5's first frame. A set that fails is regenerated, not patched.
4. Physical plausibility, by eye, frame by frame: the light in G1 and G2 comes from the gap and falls on the pavement on the correct side; the door stays on one hinge and ends closed; the library light comes from the room toward the viewer; the doors swing inward without passing through the frame. The lab found a fault no automatic capture caught: "the lighthouse beam turns in circles rather than sweeping across the frame ... Generated film and WebGL light must be checked for physical plausibility (beam direction, reflections, shadows)".
5. No bars, wire, uniforms or signage in G1 or G2 (Question 2 looks at the door by eye).
6. Size after encoding is inside the limits below.

**Encoding** (the builder runs these locally; `ffmpeg`, `cwebp` and `avifenc` are installed at `/opt/homebrew/bin`, my read of 2026-12-06):
- Stills: `cwebp -q 78 -resize 2048 0 master.png -o NAME-2048.webp` and `-resize 1024 0` for the second size.
- Clips: `ffmpeg -i source.mp4 -t 5 -an -vf scale=1920:-2 -c:v libx264 -crf 28 -preset slow -pix_fmt yuv420p -movflags +faststart NAME-1080.mp4`, and `scale=960:-2` with `-crf 30` for the 540 file. One format, H.264 in MP4, because the presentation computer's browser is not known and it plays everywhere.
- `door-shut-last`: `ffmpeg -sseof -0.1 -i door-shut-source.mp4 -frames:v 1 last.png`, then `cwebp`.

**Limits** (enforced by the export check, rows LX3 to LX6): a still at 2048 is 250,000 bytes at most, at 1024 90,000. A 1080 clip is 2,500,000 at most, a 540 clip 800,000. Every file under `out/landing/` is 2,500,000 at most; the folder is 10,000,000 in all. My estimate, unverified: five stills at both sizes, four clips and the font come to about 7,000,000 to 8,500,000 bytes. A phone at `full` loads about 3,000,000; a `still` or `light` page about 400,000.

**The font.** The prototype's poster type is Anton, self-hosted from `anton-latin.woff2` (12,004 bytes, latin subset), with Impact as the fallback. It is loaded with `new FontFace('Anton', 'url(/landing/anton-latin.woff2)')` in the still chunk, because the export check forbids `@font-face` and `url(` in CSS. Text shows in the fallback at once and swaps when the file arrives (no flash of invisible text). Licence: Anton is on Google Fonts under the SIL Open Font License, my recollection and not a read; the builder reads the licence text from the font's source and records its address and the date in Comments (to be read).

## Strings

Every person-facing string this ticket adds. A string not listed is unchanged. Each was read against `.agents/rules/authored-content.md` and `src/packages/content/banned-phrases.ts` (B01 to B13): none says anyone qualifies, is approved, is eligible, is covered, is safe or will save money. All are in `src/ui/landing/landing-words.ts` except the demonstration line, which keeps its existing words.

| Id | Where | Text |
|---|---|---|
| L1 | The skip button, from the first frame to the start of act 3's growth | `Skip to the app` (with an arrow drawn in CSS, hidden from assistive technology) |
| L2 | The same button from the start of act 3's growth | `Open the app` |
| L3 | The brand chip, top left | The value of `name` from `app.config.ts` (today `Paper Trail`). Not typed anywhere |
| L4 | The landing region's accessible name | `Introduction to ` followed by `name` |
| L5 | The document title while the landing is open | `Welcome - ` followed by `name` (the shell's `Title - Name` pattern). The gate saves the title before it writes this one and puts the saved title back when the landing ends; the shell does not set it again |
| L6 | Act 1, the page's level 1 heading | `The door shuts behind you.` |
| L7 | Act 1, the line under it (Question 1; default) | `Coming home starts with a sound like that.` |
| L7a | Act 1, if the owner wants the place named | `Coming home after jail or prison starts with a sound like that.` |
| L7b | Act 1, the prototype's own line | `Coming home after prison starts with a sound like that.` |
| L8 | Act 2, the level 2 heading | `Free.` |
| L9 | Act 2, the level 3 heading | `No sign-up. No account.` |
| L10 | Act 2, the small line | `Made to work in a library computer's browser. Nothing you type leaves the page.` |
| L12 | Act 3, the level 2 heading | `Come in.` |
| L13 | Act 3, the small line | `Day one is today.` |
| L14 | The stop control, level `full` only | `Stills only` (this visit's landing only; focus moves to the current act's heading when it is pressed) |
| L15 | Stage D: the play control and its accessible name | Visible `Play`, accessible name `Play the introduction`; while playing, visible `Pause`, accessible name `Pause the introduction` |
| L16 | The demonstration line at the foot of every act | `Demonstration build, fictional examples, not yet reviewed for public use` (the existing words, from one shared module) |
| L17 | About and limits: a new section (Question 6; stage C, with the first generated file) | Heading `The opening page`; line `The pictures and short films on the opening page were made with an AI tool. The site itself uses no AI.` |

Not strings: the pictures have `alt=""`; the window has no overlay button, so the chip and scrolling are the ways in; the Motion button's words are ticket 62's and are not repeated here; the prototype's "LIBRARY" lintel, the street act's and the home act's words, and the rail's "Act 1 of 5" labels are not built.

**Facts to confirm before launch.** (1) The site is free: PRD line 7, "I want to build a free, phone-friendly website". (2) It needs no sign-up or account: PRD line 11, "The basic workflow works without an account"; the Start screen says "No account, personal phone or AI needed." (3) It works in a library computer's browser: PRD line 11 names a library computer as a way to use it, and Dana's persona (PRD line 27) uses one. Nobody has run the built site on a library machine. The owner's read, or ticket 34's walk on an older locked-down machine, confirms L10; until then "made to work in" is the claim. (4) "Nothing you type leaves the page": invariant 5, About's "It is not saved and it is not sent anywhere." Official links open in a new tab and receive only what the person types there, as About says.

## Target files

| File | Change |
|---|---|
| `src/ui/shell/landing-gate.tsx` (new) | The gate (decision 3): the plate, L1 and L3 in plain CSS, 62's Motion button, `React.lazy` of `../landing/landing`, an error boundary that closes the landing on a failed load, the app layer (`inert`, `aria-hidden`, absolutely positioned, one viewport tall), `data-landing-open` and `data-landing-chrome`, `useLandingOpen()`, the focus move to Start's heading on end, and the title: it saves `document.title`, writes L5 and puts the saved title back on end. At most 2,500 bytes gzipped |
| `src/ui/shell/landing-gate.module.css` (new) | The gate's CSS. Motion only inside the no-preference query |
| `src/ui/shell/shell.tsx` | Wrap `ShellBody` in the gate. No other change (ticket 62 stage 1 has edited this file first). The shell's first-entry write, title and focus rules are untouched |
| `src/ui/shell/demonstration-line.ts` (new) | `DEMONSTRATION_LINE`, read by `frame.tsx` and the landing. `frame.tsx` imports it in place of its own constant |
| `src/ui/shell/frame.tsx` | Imports the shared line. Nothing else |
| `src/ui/landing/landing.tsx`, `landing.module.css` (new) | The still chunk: the main landmark named L4, the three acts, the stills, the font, the level (`useMotionLevel()` through `landingLevel` and `lowerOnly`), "Stills only", the stack at `still` and `light`, the window's drawing, the scrim, the plates, the chip's change to L2 |
| `src/ui/landing/landing-motion.tsx`, `landing-motion.module.css` (new) | The motion chunk: GSAP and ScrollTrigger, the pinned stage, the clip control, the window growth, the reduced-motion listener, the handover to the app |
| `src/ui/landing/light-canvas.tsx` (new) | The raw WebGL shader, the context-loss handler and the CSS fallback |
| `src/ui/landing/landing-level.ts`, `landing-acts.ts`, `landing-assets.ts`, `landing-words.ts` and their `.test.ts` (new) | The pure parts: `landingLevel` and `lowerOnly`, progress and window growth, the file manifest and what each level requests, the words. Rows LV, LA, LM, LS (LS3 is not here) |
| `scripts/demonstration-line.test.ts` (new) | Row LS3. It lives in `scripts/` because a test under `src/` may not import from `scripts/` or `node:fs` (I5). It imports `src/ui/shell/demonstration-line.ts` and `scripts/policy.ts` and reads `index.html` |
| `src/ui/landing/landing-scan.test.ts` (new) | Rows LR5 and LR6: no field element and no import from the session or the shell's work files |
| `src/ui/screens/about/about.tsx` | L17 (stage C). The section list and its tests change |
| `public/landing/*` (new) | The files of the manifest, and `anton-latin.woff2` |
| `public/vercel.json`, `scripts/policy.ts`, `scripts/header-file.test.ts` | Stage C. The policy gains `img-src 'self'; media-src 'self'; font-src 'self'`. Both files and the test that keeps them equal change together |
| `scripts/source-bans.ts`, `scripts/source-bans.test.ts`, `scripts/planted-violations.test.ts` | The narrow lifts, each in the stage that needs it: B27 for two files (stage A); I4 and I5 for `gsap` and `gsap/ScrollTrigger` in `src/ui/landing/landing-motion.tsx` only, as a row of the allowed-packages table of decision 22 (stage B); B31 for `<img>` and `<video>` under `src/ui/landing/` (stage C). Rows LR1 to LR4 |
| `scripts/export-checks.ts`, `scripts/export-checks.test.ts`, `scripts/check-export.ts` | Stage A: `FIRST_LOAD_LIMIT_BYTES` raised by the gate's measured growth, the still chunk's limit, no `gsap` text in the first load (LX1, LX2, LX8a). Stage B: the motion chunk's limit (LX8b). Stage C: the file limits and the new allow-list of file kinds for `out/` (LX3 to LX7) |
| `scripts/serve-out.ts`, `scripts/serve-out.test.ts` | Stage C: content types for `.webp`, `.mp4` and `.woff2`; byte-range answers for `.mp4` (WebKit will not play a video from a server that cannot answer a range) |
| `e2e/privacy-guard.ts` | Stage C, with the owner's word of Before building 2: one narrow allowance, a `206` response for a `.mp4` under `/landing/`. Nothing else in the guard changes. The guard already fails any console `warning` or `error`; this ticket does not loosen that |
| `e2e/accessibility-fixture.ts` | Stage A, with the owner's word of Before building 6: the `landing` option; the wrapped `goto`, `reload`, `goBack` and `goForward` (decision 12); level 1 headings counted outside `[inert]`; the `[data-landing-chrome]` allowance while `[data-landing-open]` is on the page; the check that no chrome covers a focused control. Self-tests FX1 to FX4 beside the fixture's existing self-tests (find them with `grep -rn missingCallFailures e2e`) |
| `e2e/accessibility.spec.ts` (J1), `e2e/start.spec.ts`, `e2e/food-entry-only.spec.ts`, `e2e/support/keyboard.ts` | Only if the wrapper's blur does not restore the Tab starting point, and only the edits named in decision 12, each recorded in Comments. Otherwise not edited |
| `e2e/support/a11y-table.ts` | A `landing` row |
| `e2e/landing.spec.ts` (new) | Rows LB1 to LB18 |
| `e2e/smoke.spec.ts` | One row: with `landing: true` the title is L5 |
| `package.json`, `pnpm-lock.yaml` | `gsap`, pinned to the exact version (stage B, with the owner's word) |
| `docs/stack.md` | The asset and library decisions, and the policy record: what the owner removed on 2026-11-30 is back in a narrower form |
| `docs/adr/0004-landing-page-assets-and-motion.md` (new) | One page: the policy change, the three loads, the libraries, and what the owner traded |
| `src/ui/screens/guided/**`, `src/ui/motion/**` (ticket 62's, read through its hook only), `src/packages/domain/**`, `src/packages/content/**`, `docs/product/PRD.md`, `.agents/` | Not edited |

## I/O and edge cases

Every row is a thing a test can check. Unit rows run in the Vitest suite (a node environment: they test the pure modules). Browser rows run in `e2e/landing.spec.ts` against the built `out/` served on port 4173, in Chromium and WebKit unless a row says otherwise, under the privacy guard. Sizes in rows are gzipped bytes unless they say otherwise.

### Level (`landing-level.test.ts`)

`landingLevel({ motion, heavyAllowed, stillsOnly })` and `lowerOnly(previous, next)`. The order of levels is `still` below `light` below `full`.

| Row | Input (`motion`, `heavyAllowed`, `stillsOnly`) | Expected |
|---|---|---|
| LV1 | `still`, true, false | `still` |
| LV2 | `still`, false, true | `still` |
| LV3 | `full`, true, true | `still` ("Stills only" wins over `full`) |
| LV4 | `light`, true, false | `light` |
| LV5 | `full`, false, false (Save-Data or `3g`, Full chosen) | `light` |
| LV6 | `full`, true, false | `full` |
| LV7 | `light`, false, false | `light` |
| LV8 | `lowerOnly(null, 'full')`; `lowerOnly('full', 'still')`; `lowerOnly('still', 'full')`; `lowerOnly('light', 'full')`; `lowerOnly('full', 'light')` | `full`; `still`; `still`; `light`; `light` |
### Progress and the window (`landing-acts.test.ts`)

`actProgress(scrolled, trackHeight, viewport)` is `clamp(scrolled / (trackHeight - viewport), 0, 1)`. `actAt(p)` is `{ index: min(2, floor(p * 3)), local: p * 3 - index }`, clamped to 0 and 1. `windowFraction(p, narrow)` is the window's share of the viewport width.

| Row | Input | Expected |
|---|---|---|
| LA1 | `actProgress(0, 6100, 1000)` | 0 |
| LA2 | `actProgress(2550, 6100, 1000)` | 0.5 |
| LA3 | `actProgress(9000, 6100, 1000)` | 1 (clamped) |
| LA4 | `actProgress(-40, 6100, 1000)` | 0 (a rubber-band scroll) |
| LA5 | `actAt(0)`, `actAt(0.5)`, `actAt(1)` | `{0, 0}`, `{1, 0.5}`, `{2, 1}` |
| LA6 | `windowFraction` at act 3 local 0 to 0.6, wide and narrow | 0.62 wide, 0.9 narrow (flat) |
| LA7 | `windowFraction(1, anything)` | 1 exactly, so the last frame is the app |
| LA8 | `windowFraction` over `p` from 0 to 1 in steps of 0.01 | Never decreases |

### What each level requests (`landing-assets.test.ts`)

`assetsFor(level, narrow)` returns the manifest paths the level may load. A path is root-relative, under `/landing/`, with no query.

| Row | Input | Expected |
|---|---|---|
| LM1 | `still`, wide | `door-shut-last-1024.webp`, `library-room-1024.webp`, `anton-latin.woff2`. No `.mp4` |
| LM2 | `light`, narrow or wide | The same three |
| LM3 | `full`, wide | The four 2048 stills (`door-ajar`, `door-shut-last`, `library-doors`, `library-room`), `door-shut-1080.mp4`, `library-open-1080.mp4`, `dust-1080.mp4` when its file is in the manifest, and the font |
| LM4 | `full`, narrow | The four 1024 stills, the two 540 clips, the font. No dust |
| LM5 | The manifest | Every entry is a file in `public/landing/`; every file in that folder is an entry; no entry is outside it; no path has `?`, `#`, `..` or an origin |
| LM6 | Each manifest file | Within the size limit of its kind (LX3 to LX6) |
| LM7 | `actFiles(1, level, narrow)` for act 2's clip | Empty until act 1's local progress is 0.6, then the clip path |

### Words (`landing-words.test.ts`)

| Row | Check | Expected |
|---|---|---|
| LS1 | `findBannedPhrases` over every string of L1 to L17 | No hit |
| LS2 | The landing's source files, for the text `Paper Trail` | None. The name comes from `name` |
| LS3 | `scripts/demonstration-line.test.ts`: the demonstration line | `DEMONSTRATION_LINE` from `src/ui/shell/demonstration-line.ts` equals `scripts/policy.ts`'s and the text `index.html`'s fallback block holds |
| LS4 | Each line of L6 to L13 | No more than 80 characters; no line ends in a dagger or a word the app's other tables avoid |
| LS5 | L7, L7a, L7b | Exactly one of the three is exported as the live line |

### Gate (`landing-gate.test.ts`, the pure state function)

| Row | State and event | Expected |
|---|---|---|
| LG1 | Open, `skip` | Closed |
| LG2 | Open, `finish` | Closed |
| LG3 | Open, `chunk-failed` | Closed, and no error is shown |
| LG4 | Closed, any event | Closed (a closed landing never reopens in the same load) |
| LG5 | `landing-gate.tsx` as built | At most 2,500 bytes gzipped above the first load at the claim, recorded in Comments (also LX1) |

### Rules and scans (`source-bans.test.ts`, `planted-violations.test.ts`, `landing-scan.test.ts`)

| Row | Input | Expected |
|---|---|---|
| LR1 | A planted `import('./x')` in `src/ui/screens/start/start.tsx`; the real one in `landing-gate.tsx` and `landing.tsx` | The plant fails B27; the real ones pass. A third file with `import(` fails |
| LR2 | A `<video src={userPath}>` and a literal `<img src="/other.png">` under `src/ui/landing/` | Both fail; `<img src={LANDING_FILES.doorShutLast1024}>` passes. The same `<img>` under `src/ui/screens/` fails B31 |
| LR3 | `import { gsap } from 'gsap'` and `import { ScrollTrigger } from 'gsap/ScrollTrigger'` in `src/ui/landing/landing-motion.tsx`; the same in `src/ui/landing/landing.tsx` and in `src/ui/screens/start/start.tsx`; `import x from 'gsap/Flip'` in `landing-motion.tsx`; any other package under `src/ui/landing/` | The first two pass, with neither I4 nor I5 raised. The next two fail I4 and I5. The `gsap/Flip` import and every other package fail I4 and I5 |
| LR4 | `<source>`, `<picture>`, `srcSet` and `style=` in a `.tsx` file under `src/ui/landing/`; `url(` in a `.css` file under `src/ui/landing/` | Each still fails. (The `url(` inside the `FontFace` call's string in a `.tsx` file is not CSS, and B32 does not read it.) |
| LR5 | Every file under `src/ui/landing/` | No `<input`, `<textarea`, `<select`, `contentEditable` or `type="file"` |
| LR6 | Every file under `src/ui/landing/` | No import of `memory`, `session-store`, `entry-slot`, `guided-slot`, `continue-slot`, `request-slot`, `update-slot` or `src/packages/domain` |

### Export and policy (`export-checks.test.ts`, `header-file.test.ts`)

| Row | Input | Expected |
|---|---|---|
| LX1 | The built first load | `FIRST_LOAD_LIMIT_BYTES` equals the baseline at the claim plus the gate's measured growth rounded up to 100, and the growth is at most 2,500. The raise is written in Comments |
| LX2 | The first-load files, read as text | None contains the text `gsap` or `ScrollTrigger`; `firstLoadAssets` lists no landing chunk |
| LX3 | A still at 2048 over 250,000 bytes, at 1024 over 90,000 | The check fails and names the file |
| LX4 | A 1080 clip over 2,500,000, a 540 clip over 800,000 | Fails |
| LX5 | Any file under `out/landing/` over 2,500,000, or the folder over 10,000,000 | Fails |
| LX6 | A file of a kind outside the allow-list of `out/` (the builder lists the kinds at the claim), and a `.webp`, `.mp4` or `.woff2` file under `out/landing/` | The first fails. The second passes. This rule is new in stage C (see the export row of Where this meets the rules) |
| LX7 | A `.webp`, `.mp4`, `.woff2` or any other image, video or font file anywhere in `out/` outside `out/landing/` | Fails |
| LX8a | The still chunk over 20,000 bytes (stage A) | Fails |
| LX8b | The motion chunk over 80,000 bytes (stage B) | Fails |
| LX9 | `public/vercel.json` and `scripts/policy.ts` | Carry the same policy, and it ends `...; font-src 'self'` in the order the builder fixes in `policy.ts`; neither holds `data:`, `blob:` or a host |

### Browser rows (`e2e/landing.spec.ts`, `landing: true`)

Clock fixed at `2026-12-01`. Chromium and WebKit unless a row says otherwise.

| Row | Scene | Expected |
|---|---|---|
| LB1 | Open `/`. Delay the still chunk's response by 3 s with a route that continues after the delay | "Skip to the app" is visible and focused-by-Tab first within 1 s, the plate shows, and a click ends the landing before the chunk arrives. Start's heading shows and has focus. No console error |
| LB2 | Open `/`; read the title; press Skip | While open the title is L5 (`Welcome - Paper Trail`). After Skip it is `Start - Paper Trail` (the gate put the saved title back); `history.length` is what it was before the page loaded; the address is the origin; `history.state` is the shell's own first entry; focus is on Start's heading |
| LB3 | Open `/`; press Tab once, twice, three times | The first stop is "Skip to the app"; the second is ticket 62's Motion button; at `full` (from stage B) the third is "Stills only"; then no further stop of the landing. Nothing in the app layer takes focus |
| LB4 | Reduced motion (the config's default), then a second run with 62's `pinMotion('light')`. Open `/` | The page is the still version: three acts in order, with L6 to L13 as text, no `<video>`, no `<canvas>`, no request for an `.mp4`, no request for the motion chunk. Act 3's window is the landing's drawing (the app layer has no `transform`); the chip reads L2 once act 3 is half in view; scrolling to the foot does not end the landing and pressing the chip does. At `light` the reveals use only opacity. Axe finds no violation at 320 by 640, 1280 by 800 and 640 by 800 at 200 percent text, and the fixture finds exactly one level 1 heading outside `[inert]` |
| LB5 | Motion on (`test.use({ reducedMotion: 'no-preference' })`), 1280 by 800. Scroll to `p` of 0, 0.17, 0.33, 0.5, 0.67, 0.83, then to the end and wait 1 s for the smoothing | At each stop one act's heading is whole and in view; no two act headings overlap (their boxes do not intersect); the stage is never empty (some text or the chip is in view). After the end and the wait, the landing is gone and Start is live |
| LB6 | Same, 390 by 844, at the same stops | `scrollWidth` is 390; "Skip to the app" is 44 by 44 or larger; text is whole; the window is 90 percent of the width at its start |
| LB7 | Motion on. Record requests from load to the end of a scroll | At load: the gate, the entry script and style, the still chunk, the motion chunk, `door-ajar-2048.webp`, `door-shut-1080.mp4`, `door-shut-last-2048.webp`, the font, and no file of act 2. After act 1 passes 60 percent: act 2's files. Every path is in `out/`. Chromium only for the `.mp4` requests |
| LB8 | Motion on, a full scroll top to bottom and back | The guard records no `policy-violation`, no console message of type `warning` or `error` (GSAP's own warnings count), no page error |
| LB9 | Motion on. When the landing has ended by scrolling, read Start's heading box; then reload, press Skip, read it again | The two boxes are equal to within 1 pixel, at 1280 by 800 and at 390 by 844 |
| LB10 | Motion on. Jump the scroll from the top to the end and back; capture a frame every 50 ms for 3 s | No frame is pure white. In any one second there are at most three opposing changes of mean luminance of 10 percent of the range or more (WCAG 2.3.1). The landing ends only after the smoothing has finished, so the dark scene never cuts to the cream app in a single frame |
| LB11 | Motion on. Press "Stills only" at act 2 | The level becomes `still` at once: the video elements and canvas are removed, the page shows the stills, and the scroll position is kept. The control is gone, and focus is on the current act's heading, not on `body` |
| LB12 | Motion on at `full`, then `emulateMedia({ reducedMotion: 'reduce' })` and back to `no-preference` while the page is open | At `reduce` the level is `still` at once and the motion chunk is torn down (no ScrollTrigger left); back at `no-preference` nothing is raised (the level only goes down within a visit), no reveal CSS runs (the landing root's `data-level` stays `still`), and the page keeps the stills |
| LB13 | An init script makes `getContext('webgl')` return null; in a second run (Chromium only) WebGL works and the `WEBGL_lose_context` extension fires a lost-context event mid-scroll | In both runs the light falls back to the CSS gradient, there is no console message of type `warning` or `error`, the scroll is not interrupted and the film still runs to the app. On `webglcontextlost` the code cancels its frame loop before any further GL call. If Chromium still prints its own lost-context warning, the second run is cut and the builder says so in Comments; the guard is not loosened |
| LB14 | The `.mp4` request answers 404 (the row sets `extraPaths` for that path, the guard's existing allowance for one expected 404 and its console line) in one run; `HTMLMediaElement.prototype.play` rejects with `NotAllowedError` through an init script in another | The poster stays; no uncaught error; no empty frame; no other console message |
| LB15 | `emulateMedia({ media: 'print' })` while the landing is open | The landing is not in the printed page (`display: none`); the app layer is in normal flow |
| LB16 | Keyboard only, motion on | Skip, the Motion button, "Stills only" and (stage D) "Play" are reachable and operable; Space and Page Down move the film; after "Stills only" focus is on the current act's heading; focus rings are visible on the dark and the cream acts, with a contrast of 3 to 1 or more against each |
| LB17 | Open `/`; read the accessibility tree | The main landmark is named L4; the headings in order are L6 (level 1), L8 (level 2), L9 (level 3), L12 (level 2); the app layer is `inert` and absent from the tree; every image has `alt=""`; every video is `aria-hidden` and muted with no controls |
| LB18 | Every act, at 1280 by 800 and 390 by 844, motion on and off. Sample the pixels behind each text line (`e2e/support/png-pixels.ts`) | Small text is 4.5 to 1 or more against its worst pixel; poster type is 3 to 1 or more; the demonstration line is visible in every act at 4.5 to 1 |
| LB19 | At `still`, and at `full` from stage B: Tab through every landing control with the page scrolled to each act | Every fixed element on the page carries `[data-landing-chrome]`; no chrome box covers the centre of the focused control (WCAG 2.4.11); Skip is never under another element |
| LB20 | 62's `pinMotion('light')`; and, once 62 stage 2 has landed, a Save-Data hint (`connection.saveData` true) with Full chosen | No `.mp4` request, no motion chunk request, no `<canvas>`, no GSAP; the page is the `light` form; the guard is quiet |

### The fixture (`FX1` to `FX4`, beside the fixture's existing self-tests)

| Row | Input | Expected |
|---|---|---|
| FX1 | A planted visible `position: fixed` element with no `[data-landing-chrome]` | The fixture fails it, as today |
| FX2 | A planted fixed element with `[data-landing-chrome]`, with and without a `[data-landing-open]` element on the page | Passes with it; fails without it |
| FX3 | Two `h1`, one inside `[inert]`; and two live `h1` | The first passes; the second fails with `2 level 1 headings, not 1` |
| FX4 | A planted chrome element over a focused button | Fails with the covered control named |

### Edge cases the rows rest on

- **Scripts off.** `index.html`'s fallback block shows, as today. The landing needs scripts.
- **The still chunk fails to load** (offline after the first load): the gate closes; the person sees the app; no error screen.
- **Resize or rotate** during an act: progress is recomputed from the scroll position; no stuck state; no heading cut.
- **Back.** The landing is no entry. After Skip, Back from Start leaves the page as it does today.
- **Reload.** During or after the landing, a reload shows the landing again and clears the work, as the footer already says.
- **A person with work in memory** cannot meet the landing mid-session (it shows at load only), so no leave-page prompt is needed for it.
- **200 percent text and 320 wide:** words wrap and stay whole; no horizontal scroll.
- **A very short window** (height under 500): posters scale with `min(vw, vh)`; no heading is cut.
- **The helper** reads `useLandingOpen()` and is not drawn until it is false.
- **Autoplay refused** (the browser or the setting): the poster stays; the scroll film continues without the clip.
- **A frame-rate drop** at `full`: ticket 62's probe may lower the level through the same hook. The gate keeps the lower level (`lowerOnly`) and the page changes at once: the motion chunk is torn down and the stills show. Nothing raises it again within the visit.
- **Save-Data on, or a connection of `3g` or slower, with Full chosen:** `heavyAllowed` is false, so the level is `light`: no clip, no canvas, no GSAP (LV5, LB20).
- **The wrapper's wait** (decision 12): a page with no landing (scripts off, an emptied script) adds about 1 second to its spec and no failure.

## Stages

Each stage ends with the full check passing and an independent review, and is committed on its own. The estimates are my own, unverified, for a builder working alone.

**Stage A: the gate, the fixture and the still page (about 4 hours; starts after 62 stage 1 and needs the owner's word of Before building 6).**
- First, before any code (about 20 minutes): build the gate with a stub landing, run the whole e2e suite once through the wrapped `goto`, and write the failures in Comments. Decide the spec edits of decision 12 from that run.
- Files: the gate, the shared demonstration line, `landing.tsx` with CSS plates (no media, no font file; poster type falls back to Impact), the level, acts and words modules, the B27 lift, the export limits that need no files (the first load and the still chunk), the fixture's changes (`landing`, the wrapper, headings outside `[inert]`, the chrome allowance, the covered-control check), the a11y row, `e2e/landing.spec.ts` with the rows that do not need motion. No policy change, no `serve-out` change, no guard change: stage A loads no media and no font.
- Rows: LV1 to LV8, LA (the pure parts), LS1, LS2, LS4, LS5, LS3 (in `scripts/`), LG1 to LG5, LR1, LR4 to LR6, LX1, LX2, LX8a, LB1, LB2, LB3 (Skip and the Motion button), LB4 (at `still` and `light`), LB6 (still), LB15, LB17, LB18 (still), LB19 (at `still`), LB20 (`light` only), FX1 to FX4, and every existing spec through the wrapped `goto`.
- If the work stops here: the site opens on a clean, skippable still landing of three acts drawn with CSS plates and the demonstration line, with the right words, the right focus and no media. The first load grew by no more than 2,500 bytes. Level `full` shows the same stacked page.

**Stage B: the scroll version (about 3 hours; needs the owner's word for `gsap`).**
- Files: `landing-motion.tsx`, the pinned stage, the window growth and handover, "Stills only", the reduced-motion and level listeners (the level only goes down), the light's CSS version, `package.json`, the I4 and I5 lifts.
- Rows: LA (all), LR3, LB3 (the "Stills only" stop), LB5, LB6 (motion), LB7 (without clips), LB8 to LB12, LB16, LB19 (at `full`), LX8b.
- If the work stops here: the full scroll film runs on code-drawn plates and CSS light, ends in the live app, and every other level works. This is a presentable landing.

**Stage C: the policy, the generated files, the light and the poster type (about 2 to 3 hours, starting when the owner's first files arrive and the word of Before building 2 is in; each file is independent).**
- Order of intake, biggest gain per byte first: G1, G4, G3 (stills), then G2 and G5 (clips), then the shader and the two-tone poster type, then G6.
- Files: the policy change in `public/vercel.json` and `scripts/policy.ts` and its test, `serve-out` byte ranges, the guard's `206` allowance, the B31 lift, `public/landing/*`, `landing-assets.ts`, `light-canvas.tsx`, the clip control, the font, the export limits and the allow-list of file kinds, L17, the About tests, `docs/stack.md`, ADR 0004.
- Rows: LM1 to LM7, LR2, LX3 to LX7, LX9, LB7 (with clips), LB13, LB14, LB18, the checks on every file.
- If the work stops here with some files missing: each missing file shows its plate; the page is complete.

**Stage D: finish (about 1 to 2 hours, optional).**
- Files: "Play" and "Pause" (L15), the act dots (if time), the owner's device-check notes.
- If it is not done: stage C stands.
**What is cut first, in this order:** (1) stage D, (2) the dust loop G6, (3) the poster type cut by the light (plain pale type on a scrim), (4) the WebGL light (the CSS rays stay), (5) the clips (the stills stay, with a slow CSS drift), (6) the window's live app (the landing's drawing of Start, decision 18). **Never cut:** "Skip to the app", the still version, the demonstration line, the no-field rows, the privacy guard, the flash row (LB10), the first-load rows, the contrast rows, the fixture rows (FX1 to FX4, LB19) and the Save-Data row (LB20).

## Acceptance

A box is ticked only with a test that ran and passed. The builder starts a row by seeing it fail.

- [ ] The owner's word for the fixture change (before stage A), for `gsap` (before stage B) and for the policy change with the guard's `206` allowance (before stage C) is recorded in Comments, and so is the coordinator's library pick (decision 22).
- [ ] "Skip to the app" is the first Tab stop, 44 by 44 or larger, works before any chunk has loaded, and ends the landing with focus on Start's heading and the title put back. Rows LB1, LB2, LB3, LB6, LB19.
- [ ] Reduced motion shows the three acts as stills with the same words and no video, canvas or motion chunk. Rows LB4, LB12.
- [ ] The first load grows by at most 2,500 bytes, the limit is raised by that measured growth only, and the motion library is in no first-load file. Rows LX1, LX2, LX8a, LX8b.
- [ ] The landing adds no history entry and no address, holds no field, and imports no work. Rows LB2, LR5, LR6.
- [ ] Every file is a manifest entry under `/landing/`, within its size limit, with `alt=""` or a muted, controlless, `aria-hidden` video. Rows LM5, LM6, LX3 to LX7, LB17.
- [ ] The policy gains `img-src`, `media-src` and `font-src` `'self'` and nothing else; a full scroll raises no policy violation. Rows LX9, LB8.
- [ ] The narrow lifts of B27, B31, I4 and I5 pass for the named files and fail for every other file. Rows LR1 to LR4.
- [ ] The words are those of the Strings table and pass the banned phrases. Rows LS1 to LS5.
- [ ] The demonstration line shows in every act. Rows LS3 (in `scripts/`), LB18.
- [ ] No frame is pure white and no handover exceeds three opposing luminance changes of 10 percent in a second. Row LB10.
- [ ] Text keeps its contrast over every picture; focus rings are visible on dark and cream. Rows LB16, LB18.
- [ ] Missing WebGL, a lost context, a refused video and a failed chunk each leave a working page. Rows LB1, LB13, LB14.
- [ ] The last frame of the scrolled film is the first app frame. Row LB9.
- [ ] A print during the landing prints nothing of it. Row LB15.
- [ ] Every existing spec passes through the wrapped `goto`, `reload`, `goBack` and `goForward`, in Chromium and WebKit, with no edit except those decision 12 names, each recorded in Comments. The fixture self-tests FX1 to FX4 pass.
- [ ] The level only goes down within a visit, and Save-Data or a slow connection with Full chosen gives `light`. Rows LV5, LV8, LB12, LB20.
- [ ] Motion CSS in the landing follows ticket 62's two-gate rule and the landing's `[data-level]` scope.
- [ ] Each generated file passed the checks in Assets before it was committed, and the result is in Comments.
- [ ] `vp run check` exits 0 at the end of each stage.
- [ ] The owner's device check on the presentation computer is done (Questions, 4), and its result is in Comments.

## Not in this ticket

- Counting, showing or typing any money figure on the landing, and Dana's calendar card or figures.
- The prototype's street act, green front door act, "LIBRARY" lintel and act rail with five doors.
- A replay link, a "seen" flag, a deep link that skips the landing, or any storage (invariant 5).
- Sound, voice-over or music.
- three.js, or any library besides `gsap` in `landing-motion.tsx`. Motion's mini build is ticket 62's, in `src/ui/motion/play.ts`.
- The detection of a slow device or connection, the Motion setting and the Motion button's own code (ticket 62). This ticket reads the level and mounts the button.
- The helper (Wren) on the landing: the helper's ticket reads `useLandingOpen()`.
- A real 3D door, a face, a figure or any person.
- Changing the app's screens, tokens or tab bar. The landing takes its colours from `tokens.css` where a token fits and adds dark-scene tokens, each with a contrast row, where none does.
- AI used at run time of any kind (invariant 6). The art was made with an AI tool before the build; nothing in the app calls one.
- Translating the landing: English only.

## Questions for the owner

None blocks stage A. Each has a default.

1. **May the first line say "prison"?** The prototype says "Coming home after prison starts with a sound like that." **Default: no.** The first screen is the biggest type in the product and it may be shown on a library screen with people behind the person. The default line is L7, "Coming home starts with a sound like that.", and the door and the words "behind you" already say it. Two other lines are written: L7a, "after jail or prison" (matches the README and `CONTEXT.md`, and includes people released from jail), and L7b, the prototype's. Pick one.
2. **Is a steel door the right opening picture?** The critic: "The steel door could still read as an institutional door. It has no bars, wire or colour tricks, but the owner should look at it." **Default: make G1 as the steel door (no bars, wire or signs) and make the alternative, an ordinary apartment street door, in the same sitting; choose by eye.** The build uses whichever you approve. The steel door says "release" at once; the street door cannot be misread.
3. **Show it at every load, or once?** **Default: every load.** "Once" needs a saved flag and the product stores nothing. A reload replays it, which a presenter can use. A replay link in About or the foot is possible later and would touch the foot's Tab tests.
4. **Which computer and browser will present?** **Default: assume a desktop Chrome, Edge or Safari at 1920 by 1080, with a projector.** The builder tests Chromium and WebKit. The owner opens the built landing on the presentation computer and records: the browser and version; `chrome://gpu` or the browser's own page saying whether WebGL is hardware accelerated; that the first screen shows with Skip in under 3 seconds; that the scroll is smooth through act 2's clip; that "Stills only" and Skip both work; the projector's resolution. If WebGL is software only or the scroll stutters, use "Stills only" on the day, or the owner asks for the `light` level to be the default for that machine.
5. **Libraries.** **Default: `gsap` (with ScrollTrigger) in the landing's lazy motion chunk only; Motion's mini build stays ticket 62's, in the app.** Two libraries ship, in different loads: GSAP never reaches the first load. Ticket 62 recommends one library (Motion's hybrid `animate` and `scroll`, about 22 KB). If you choose one library, stage B is written on Motion, the rows stay the same, `LR3` and the allowed-packages row name `motion` in place of `gsap`, and the builder first reads whether Motion pins a stage and smooths a scrub (not read here). No three.js (a fullscreen light needs no scene graph). Say if you want a real 3D door in three.js: it is a separate ticket and costs bytes in the lazy chunk only.
6. **A credit line in About** that says the opening page's pictures and films were made with an AI tool and the site itself uses no AI (L17). **Default: yes.** The owner's promise is "no AI"; the credit keeps the promise exact. Also: read Google's terms for use of Gemini and Flow output on your plan before the files go into a public repository (to be read; not read here).
7. **A "Play" button** so the presenter can talk while the page scrolls itself (stage D). **Default: yes, if time.** Without it the presenter scrolls or uses Space.
8. **Anton for the poster type** as a self-hosted 12,000-byte file, with Impact as the fallback. **Default: yes.** The alternative is Impact or the app's serif alone, which costs nothing and looks less like a poster.
9. **May the accessibility fixture allow the landing's fixed chrome?** The fixture bans fixed and sticky elements everywhere (ticket 55, ruling 1). **Default: yes, narrowly:** `[data-landing-chrome]` while `[data-landing-open]` is on the page, level 1 headings counted outside `[inert]`, and a new check that no chrome covers a focused control. Without it the landing cannot pass `vp run check`. The other choice is a landing with no fixed Skip button, which breaks "visible from the first frame and never covered".
10. **Does 62 stage 1 land first?** **Default: yes** (decision 22; 62 says the same). If you want the landing first, say so before the claim: 59's rows LV and LB3 are then rewritten and 62's Stage 4 adapts the landing afterwards.

## Proposed changes to CONTEXT.md and the docs

Proposed, not made. The coordinator edits them.

- `CONTEXT.md`, Stack, "Styling and assets": replace "no image files" with "pictures and short films only under `public/landing/`, same origin, listed in one manifest; one self-hosted font file for the landing; no other image, video or font file".
- `CONTEXT.md`, Stack, "Client and rendering": add "A landing page loads in front of the app from two lazy chunks after a gate of about 2,500 bytes; it is not a screen and adds no history entry. Nothing is requested after the first load except those chunks and their files."
- `CONTEXT.md`, Key decisions: "The site opens on a skippable landing page of three acts, shown at every load, with a still version for reduced motion and a lighter one for slow devices. It uses `gsap` and generated pictures and films. The policy gains `img-src`, `media-src` and `font-src` `'self'`" (the owner's words of 2026-12-06 on assets and libraries; this ticket).
- `CONTEXT.md`, Domain terms: "Landing page: the skippable introduction in front of Start. Not a screen, holds no field and reads no work."
- `docs/stack.md`: the policy record (the allowance removed on 2026-11-30 returns in a narrower form), the asset sizes and the `gsap` version and licence read.

## For the tickets after this one

- Ticket 62 (motion that adapts to slow devices and connections) supplies the level and `heavyAllowed`, and builds the Motion button this ticket mounts. It does not edit this ticket's files. It strikes its own screen-table row for five acts (decision 22).
- The helper's ticket reads `useLandingOpen()` and draws nothing while it is true.
- The resume code's ticket (`qrcode`, `jsQR`) is unrelated to this ticket and adds no landing code.
- A later ticket can borrow direction A's idea, Dana's real numbers falling to the first short day (Fri Dec 11, minus $7), as a fourth act.

## Comments

- Written 2026-12-06 by the coordinator's planning agent from the prototypes (`landing/C/NOTES.md`, `landing/compare.html`), the design-bar notes and the code as of branch `second-build` at commit `4a79466`. Read for this ticket: `spec.md` (Revised Plan, 2026-12-06), `product-invariants.md`, `authored-content.md`, `CONTEXT.md`, `AGENTS.md`, tickets 54 and 56 for format, `scripts/export-checks.ts`, `scripts/check-export.ts`, `scripts/policy.ts`, `scripts/source-bans.ts`, `scripts/serve-out.ts`, `public/vercel.json`, `vite.config.ts`, `src/ui/shell/shell.tsx`, `frame.tsx`, `src/ui/screens/start/start.tsx`, `e2e/privacy-guard.ts`, `e2e/accessibility-fixture.ts`, `e2e/support/a11y-table.ts`, `src/packages/content/banned-phrases.ts`. Nothing was built or run.
- Not captured by this planning pass, and so checked by the builder: the real size of GSAP and ScrollTrigger in this build; whether the installed `gsap` writes any `style` attribute, injects a `<style>` element or uses `eval` under the policy (row LB8 is the test; if it fails the stage stops and reports before any rule is loosened further); whether Vite's preload helper for a lazy chunk adds bytes to the entry beyond the gate's 2,500; whether oxlint's `media-has-caption` accepts a muted video; how the sticky bar and fixed children of the app behave under the window's `transform` (decision 18); WebKit's handling of `inert` on the app layer; and the first-load size on the day.
- The first-load limit stands at 230,000 bytes; ticket 56 left 226,983 after its stage D, so the gate must fit in about 3,000 bytes before any raise. Another ticket may have changed the figure by the claim: measure first.
- Facts that are my recollection, not a read, and are marked "to be read": the GSAP licence terms; Anton's licence; the sizes of GSAP and three.js; Google's terms for generated media. No primary source for an official route is cited because the landing makes no claim about one.
- Spec review, 2026-12-06 (a zero-context reviewer, then the planning agent). The review text reached the planning agent cut off in the middle of its finding 17, so findings 1 to 16 are answered in full and 17 on its first lines only; the rest of the review needs to be re-sent. What changed, by finding:
  - 1: decision 12, Before building 6, the rules table and the target files name the fixture change (headings outside `[inert]`, `[data-landing-chrome]` while `[data-landing-open]`, the covered-control check), rows FX1 to FX4, LB19 and Question 9. It is the owner's word, because it changes ticket 55's ruling.
  - 2: the "no spec edited" claim is gone. The wrapper now covers `goto`, `reload`, `goBack` and `goForward`, waits at most about 1 second, goes idle, blurs and scrolls to the top. Stage A starts with a run of the whole suite, and decision 12 lists the spec edits allowed if the Tab starting point is not restored.
  - 3: decisions 7, 8, 14 and 22 now follow ticket 62: 59 is blocked by 62 stage 1, reads `useMotionLevel()` (`level`, `heavyAllowed`), mounts the Motion button, follows the two-gate CSS rule, and gives `light` for Save-Data or `3g` (LV5, LB20). The library is a stated default (GSAP, lazy chunk only) with its cost, and Question 5 says what changes if the owner wants one library. This ticket relies on 62's own words that 59's GSAP file may be named in its allowed-packages table. The coordinator picks before the claim.
  - 4: the load statement now says no act 2 file is requested at load; act 1's clip is at load and LB7 agrees.
  - 5: L5 and the gate row say the gate saves the title and puts it back (the shell sets the title only when its own title changes); LB2 checks it.
  - 6: I5 is lifted together with I4, for `gsap` and `gsap/ScrollTrigger` in `landing-motion.tsx` only; LR3 asserts both.
  - 7: LR4 now reads `url(` in a `.css` file; the `FontFace` string is built from the manifest entry.
  - 8: the false "old rule still holds" is struck. LX6 and LX7 add a new allow-list of file kinds for `out/`; `check-export.ts` has none today.
  - 9: LS3 moved to `scripts/demonstration-line.test.ts`.
  - 10: the window overlay is dropped; the chip and scrolling are the ways in.
  - 11: "Stills only" moves focus to the current act's heading; LB11 and LB16 assert it.
  - 12: decision 7 now says the level only goes down (`lowerOnly`, LV8, LB12); the reveals are scoped by `[data-level]`.
  - 13: the landing ends when the smoothed timeline ends; LB10 measures WCAG 2.3.1 flashes instead of a 0.25 step.
  - 14: decision 18, the acts section and LB4 say how `still` and `light` end: the drawn window, the chip reads L2 once act 3 is half in view, and the button is the only end.
  - 15 and 16: stage A no longer carries the policy change, the media rows, LX3 to LX7 or LX8b; those moved to stages B and C, with serve-out ranges and the guard's `206` allowance in C. The policy question (Before building 2) now covers the guard and serve-out.
  - 17 (first lines only): LB8, LB13 and LB14 say "no console warning or error". GSAP warnings are named. LB14 uses the guard's existing `extraPaths` allowance for a 404. LB13's lost-context run is cut if Chromium prints its own warning, and the guard is not loosened.
- Stage times are my estimates, unverified. Stage A is now about 4 hours because of the fixture work and the first full-suite run.
- Answers, 2026-12-06. The owner's word, 2026-12-06, on leaving: "go with your suggested answers, if there is something that i didn't like or needs to change we'll discuss it then. just carry on." Every question takes its default (1 no "prison" on the first screen: L7; 2 the steel door and the street-door alternative, both shown to the owner; 3 every load; 4 assume desktop Chrome, Edge or Safari at 1920 by 1080, the owner records the presentation computer; 5 `gsap` with ScrollTrigger in the landing's lazy chunk only; 6 the credit line in About, yes, and the owner reads Google's terms for the generated files before they go into the public repository; 7 the Play button if time; 8 Anton self-hosted; 9 the fixture's narrow allowance; 10 ticket 62 stage 1 lands first). Generated images and video come from the owner's browser session (`team/t59/asset-brief.md`); until they exist the landing ships with light drawn in code and marked slots.
- Stage A built and checked, 2026-12-07 (the gate, the fixture and the still page: three acts drawn with CSS plates in the mood of the owner's generated stills, no media, no font file, no library). Reviewed by a workflow (three lenses, a skeptic per lens, two fix rounds): of 21 findings, 18 were confirmed and fixed (among them the focus ring's white inner line on Skip and the Motion button, a 3 to 1 edge for "Open the app", the scan of the landing's imports now reading `.ts` as well as `.tsx`, LB18 now checking every line including those below the window, a non-literal `import()` refused, and act 2's "Free." filling the right of the screen as the pick does).
  - The first run of the whole suite through the wrapped `goto`, with a stub landing: 818 passed and 2 failed. S16 (the foot's reload loads the page outside the wrapper) and S21 (after Skip, Start's heading stayed the Tab starting point in Chromium). Both were fixed in the fixture, with no spec edit, so decision 12's spec edits (a) to (c) were not needed.
  - The coordinator's rulings: (1) the landing has no Dana card, calendar or figure: the window drawing of act 3 draws Start's heading, its purpose line and its two doors only (lines 32, 71 and 417 of this ticket); do not copy the prototype's calendar card back. The drawn money door is now tall with one line in it; that is for the UI audit (ticket 61). (2) The brand chip is hidden below about 38rem, because Skip and the Motion button need the row on a phone; the name stays in the landing's accessible name (L4) and in the drawing. Both are for the owner's read.
  - The first-load limit was raised once, from 230,000 to 235,000 bytes, on the owner's standing word; the first load is 232,146 bytes, and the gate grew it by about 2,433 (within LG5's 2,500). The still chunk is 1.78 KB of script and 2.45 KB of CSS.
  - LB18 samples pixels in Chromium only: Playwright's WebKit screenshot adds an inline style that the policy refuses and the guard reports.
- The owner's word for `gsap` (Before building 1), recorded 2026-12-07. On 2026-12-06 the coordinator asked: "The landing page in the quality of rounds C and D needs generated images and video (Whisk, Flow and Nano Banana) and new libraries (GSAP, Motion, maybe three.js) ... What's allowed for the landing page?" The owner answered: "assets and libraries.. you can bring this into the app itself too." That names GSAP, so stage B adds `gsap` (one package; ScrollTrigger ships inside it) in the landing's lazy motion chunk only, with the allowlist row and the import-scan lift the ticket lists. The policy change of Before building 2 and the generated files of stage C still wait for the owner, who reads Google's terms for the files first.
- The owner's word, 2026-12-07: "go with the steel door, i approve the spending of credits with whisk and flow". Question 2 is settled on the steel door (`g1-door-ajar-steel`); the street door is not used. The clips of the asset list are being made in the owner's browser session, within 3 clips, at x1. The policy change (Before building 2) and the owner's read of Google's terms for the generated files are still to come before stage C puts any file in the repository.
- The owner's word for the policy change (Before building 2), 2026-12-07. Asked: "Shall I change the site's security policy to also allow images, video and fonts from its own address?" The owner: "yes, change the policy". Stage C may add `img-src 'self'; media-src 'self'; font-src 'self'` to the policy in `public/vercel.json` and `scripts/policy.ts`, with the guard's `206` allowance for a `.mp4` under `/landing/` and serve-out's byte ranges, as decision 11 says. Still to come: the owner's read of Google's terms for the generated files before any of them is committed to the public repository.
- The owner's word on the terms, 2026-12-07: "i read the terms, go ahead and add them". Stage C may put the generated stills and clips (from `team/t59/assets/`, after the owner has seen them) into `public/landing/` in the public repository, with the credit line L17 in About.
- Stage B, builder's record, 2026-12-07.
  - GSAP licence, read 2026-12-07 from the installed package (`gsap` 3.15.1, `package.json` licence field: "Standard 'no charge' license: https://gsap.com/standard-license"; its `README.md` repeats it) and from gsap.com's licence page. Terms as read: a worldwide, non-exclusive right to use GSAP, commercial work included; permitted use is "the implementation and/or use of GSAP Products on any website, web application, or digital interface"; ScrollTrigger is one of the GSAP products; the only prohibited uses are visual no-code animation builders that compete with Webflow's, reverse engineering to build a competing product, and removing proprietary notices. The page does not speak of bundling the files into a site's own chunk, so the bundled copy keeps GSAP's own banner comment. This is a read by the builder, not legal advice.
  - Measured size: GSAP 3.15.1 with ScrollTrigger and the film is 46,350 bytes gzipped in `landing-motion-<hash>.js` plus 877 bytes of CSS, against the 80,000 limit (LX8b). The first load is unchanged by it (232,275 bytes against 235,000; no raise).
  - The fixture's covered-control check (`e2e/accessibility-fixture.ts`, decision 12, row FX4) was first rewritten as a hit test, because the film's stage and the app layer fill the window and a box test flagged them. A hit test cannot see chrome with `pointer-events: none`, which most of the page's chrome has. It is now `e2e/support/chrome-cover.ts`: for the length of the check the chrome is given pointer events through a constructed style sheet, the stack at the control's centre is read front to back, and any chrome in front of the control fails, whatever its pointer events; chrome behind it (the stage, the layer) is not covering it. FX4b plants an element with `pointer-events: none` in front and expects the failure. LB19 uses the same function.
  - `scripts/no-model-sdk.test.ts` (tier 3) was edited so that `gsap` is not read as a model SDK; the allowed-packages row and the I4 and I5 lifts are in `scripts/source-bans.ts` for `landing-motion.tsx` only.
  - LB20 (Light) is narrowed to the Light run only until stage C; its Save-Data and slow-connection runs need the media rows.
  - The film runs only while every line of every act and its demonstration line is whole inside the window and clear of the buttons. Otherwise (a phone on its side, a short window, 200 percent text; measured with the loaded font) the stacked page stays, which grows to fit and shows every line. A window made too small mid-film hands the stacked page back at the act in view. Within a visit this does not return to the film. For the owner's read: on those windows the person sees the still page, with "Stills only" still offered.
  - LB10 (the flash row) now runs at 1024 by 600 instead of 640 by 400, because the film does not run at 640 by 400.
  - The demonstration line of act 3 fades out as the window begins to grow (before the window's edge can reach it), because the window is cream and the line is pale. The app's own foot is not the line then, because it lies below the 100vh app layer and does not show in the window, so a pale line was gone for the last 13 percent of the track (about 80vh of scrolling). Fixed in stage B, round 4: a second copy of the line (`data-part="pinned-foot"`, in `landing-motion.tsx`) stands over the app layer, fixed at the foot of the screen on a plate of its own (ink with a pale edge, so it is well over 4.5 to 1 against the cream of the app and the dark of the scenes), under the buttons and with no pointer events. `filmAt` hands over from act 3's line to the pinned one in the same stretch (`pinned` and `foot[2]` always sum to act 3's plate), and the pinned one stays whole to the end of the film. The copy is `aria-hidden`; act 3's own line is the one read aloud. Rows LF13 and LB5d.
  - LC7 is reworded: it measures the ray token alone; the glows and the screen blend over the words are for LB18 at Full.
- Stage B checked by the coordinator, 2026-12-07 (the scroll film with `gsap` 3.15.1 in the landing's lazy motion chunk only). Reviewed by a workflow: of 16 findings, 14 were confirmed and fixed (among them the fixture's covered-control check now also sees chrome with `pointer-events: none`; short windows and 200 percent text get the stacked page instead of the film; "Stills only" before the film starts, or after the chunk fails, keeps the act in view; a film that starts late runs from its own act; a late chunk no longer moves the scroll). The coordinator's two rulings: (1) the demonstration line is never cut, so a pinned copy of it (hidden from screen readers; act 3's foot is the one read) carries it over the growing window to the end of the film, rows LF14 and LB5d; (2) Vite no longer preloads a lazy chunk's script dependency, the already-loaded entry, which made WebKit warn about an unused preload about one run in three (LB5b) and the privacy guard fail on that warning; the chunks' CSS is still fetched first (`vite.config.ts`, `modulePreload.resolveDependencies`).
  - First load 232,277 of 235,000 bytes, no raise. The motion chunk is about 47.8 KB of 80,000. For the owner's read: the film has not been tried on the presentation computer's GPU or on desktop Safari hardware; short windows and 200 percent text show the stills instead; the `gsap` licence note is the builder's read of GSAP's standard no-charge licence, not legal advice; `no-model-sdk.test.ts`'s `RUNTIME` list now names `gsap`, on the owner's word recorded above.
- Stage C built and checked, 2026-12-07 (the policy, the owner's generated stills and films, the WebGL light, the poster type). Reviewed by a workflow: of 15 findings, 13 were confirmed; the code ones were fixed (among them a library film that would have cut back to the closed doors after the room had faded in, a film marked failed for the visit after an early scroll back, the stacked page no longer mounting films or a WebGL context, a hidden file in `public/` now failing the export check). The coordinator settled the rest:
  - Files in `public/landing/` (owner-approved, after the owner read Google's terms): the steel door ajar (`door-ajar`), the library doors and the reading room, each as `.webp` at 2048 and 1024; the door film trimmed from 2.0 s to 6.9 s of the master (wide open, then shut), and the library film whole, each as H.264 at 1080 and 540 with no sound and faststart; the closed door (`door-shut-last`), whose master is 1920 wide and is kept at that width under its 2048 name (not upscaled); and `anton-latin.woff2` (12,004 bytes), with its OFL 1.1 licence in `docs/licences/`, read from the Google Fonts repository on 2026-12-07. The masters stay out of the repository. All files are under their limits; the folder is about 8.0 MB of 10 MB. The street door and a third film were not used (the owner's choice and no more credits).
  - The reading room shows small unreadable sign-shaped objects and four or five monitors where the list asked for three; it is used as the owner chose, for the owner's read.
  - About's credit line L17 ("The pictures and short films on the opening page were made with an AI tool. The site itself uses no AI.") is true now that both films ship.
  - The door film starts wider open than the still under it, so it fades in over the still at Full (the film's one CSS transition, `--motion-slow`) instead of cutting.
  - `playwright.config.ts` starts Chromium with `--use-angle=metal` on macOS only: headless Chromium on its OpenGL backend prints "GPU stall due to ReadPixels" at the first WebGL canvas, and the privacy guard fails any console warning. The guard is unchanged.
  - Cut, as the ticket's order allows: the two-tone poster type (plain pale type on a scrim); stage D (Play and Pause, the act dots) is not built. The scrim behind act 1's words shows a soft top edge and just reaches the door at 1024 and 1280: for the owner's look and the UI audit.
  - `CONTEXT.md` (the stack lines, a key-decisions row and the term "Landing page") and `DESIGN.md` (the type and performance lines) now say the landing loads its pictures, films and font from the site's own address after the first load; the app itself still uses system fonts.
  - First load 232,449 of 235,000 bytes, no raise.
- **The owner, 2026-12-08: the landing is reworked after a focus test.** "the focus test it did all said the door makes them feel like they're trapped inside the prison, not released." New sequence: (1) the door OPENS instead of closing, keeping the dust on the floor (the focus test liked it), now raised as the door opens; (2) a zoom through the open door, as if walking toward the light, is the transition to the next section; (3) the next section is a calm suburban landscape with the library, its doors closed, to one side; (4) the transition is a move toward the closed library doors, as before; (5) the doors open to reveal the inside, as the current film does; everything after that, to the app's reveal, stays as it is. The owner: "if the limit for B has to go up, thats ok" (read as stage B's landing media and byte limits). New pictures and films are made by the Claude session in the Chrome extension, relayed through the terminal session nc-capstone-67 (brief sent 2026-12-08: door-open-1080/540.mp4 with first and last frames, suburb-library-2048/1024.webp, and the library doors matched to the new building); the zoom and the move are done in code. Built when the files arrive; past the Wed Dec 9 freeze on the owner's own request.
- **Media for the rework, received 2026-12-08 from the terminal session nc-capstone-67 (Flow and its image mode, in the owner's browser; log at `.scratch/first-build/team/landing-2026-12-09/LOG.md`).** The coordinator's picks, on the owner's word "go with your recommendations": the door is option B (`option-b-flow/door-open-1080/540.mp4`, first and last frames at 2048 and 1024; Veo 3.1 Lite from the closed door of the door-shut film; the door opens toward the camera, dust rises, warm light floods out; wide open by about 4.5 s), not option A (the old film reversed: its dust runs backwards and its light is cold). The suburb is `stills/suburb-library-2048/1024.webp` (a limestone library with closed oak doors on the right half, open sky top left for the words), and the doors are `stills/library-doors-2048/1024.webp` (the same building, straight on, daylight). Not made: a new library-open film (the current one is at dusk on the old doors); a fourth clip is the owner's to approve in that session. Until then the move toward the closed daylight doors crosses through warm light into the existing inside picture (`library-room`). The focus-test notes were not found; the owner is asked. Every still is AI-made, as About already says.
