# 62: Motion that adapts to the person's device and connection

**What to build:** Motion on every screen where it has a purpose, at one of three levels: Full, Light and Still. The level is chosen in the browser, in the page, from the person's own signals: the device's "reduce motion" setting (which always wins and gives Still), the Save-Data hint, the connection type where the browser reports it, device memory and CPU count where the browser reports them, and a short frame-rate probe. A person can override the choice with a "Motion" setting. The setting lives in memory only. Nothing read is stored or sent. Today the app has one CSS switch: motion on, or all off when the device asks for less. This ticket makes the middle level, makes the choice visible, and then adds the motion the owner asked for on the screens that lack it.

**Built in three stages, and it can stop after stage 1 or stage 2.** See Size and schedule risk.

**Blocked by:** 56

**Ordering:** 56 (done). Stage 3's guided-start motion waits for ticket 54 stage 3, which is editing `guided.tsx` and `guided.module.css` in the working tree now. Tickets 57 to 61 write motion CSS and 59 reads a "lighter" flag from this ticket, so stage 1 should land before any of them is claimed. If one of them landed first, stage 1 itself rewrites its stylesheets into the two-gate form, because row MX1 scans every stylesheet under `src/` (see "Contract with tickets 57 to 61").

**Status:** ready-for-agent

**Phase:** 3

**Verify:** 3

**Verify note:** stage 1 alone needs one independent review. Stages 2 and 3 change the privacy lint rules and the allowlist test, which the spec makes tier 3 at "A change to the allowlist test, the privacy lint rules, the privacy guard's checks or the policy is always a tier 3 ticket": several reviewers and the owner's sign-off, before the stage merges. See Size and schedule risk and Question 2.

**Decision references:** the owner's words of 2026-12-06: "we can animate everything that could posibly be animated(while remaining purposefull of course). afterall we can detect connections strengh and device with our app and reduce motion and stuff to improve performance to that all users have a good experiense". The owner's answers of 2026-12-06 in the spec's Revised Plan: "move the freeze, i think we can do this"; "assets and libraries.. you can bring this into the app itself too." (generated images and video and motion libraries are allowed in the app; each library is named to the owner when it is added; the first-load budget is revisited with them); and the entry "The freeze moves; new features after the 1-to-1 pass", which lists "motion that adapts to slow devices and connections" as its own ticket. The owner's standing instructions hold: `DESIGN.md` no longer governs look, layout or motion; the coordinator decides by recommendation and records each decision here for the Gate 3 read; the first-load limit may be raised in small steps, each raise recorded. The rule files hold: privacy, money correctness, accessibility minimums and content honesty are kept; look, motion, asset and size rules are the owner's to trade.

## What the coordinator's readers found

- **Motion today is CSS only, and all of it is gated by one media query.** `prefers-reduced-motion: no-preference` wraps every `transition` and `animation` in five files: `src/ui/screens/money/calendar.module.css` (the day cards ink in over 0.15 s with 14 ms between days, `ink-in`; the ring draws over 0.4 s, `ring-draw`), `src/ui/parts/flash.module.css` (a changed value flashes from 0.4 to 1 opacity over 0.15 s), `src/ui/screens/money/tray.module.css` (the fold's caret turns), `src/ui/screens/start/start.module.css` and `src/ui/screens/routes/routes.module.css` (a door lifts 2 pixels under a hovering pointer). Nothing else on any screen moves. There is no JavaScript animation and no motion library.
- **The rule that holds it is a test.** `scripts/css-order-motion.test.ts` row CM1 fails any `transition`, `animation` or `scroll-behavior: smooth` declared outside `@media ... (prefers-reduced-motion: no-preference)`. Row CM2 forbids CSS that reorders content.
- **Playwright asks for reduced motion by default.** `playwright.config.ts` sets `reducedMotion: 'reduce'` for both projects, so every existing row reads a page where nothing moves. Three blocks opt in with `test.use({ reducedMotion: 'no-preference' })`: `e2e/enter-layout.spec.ts` (line 363), `e2e/money-layout.spec.ts` (line 447, PL6) and `e2e/start.spec.ts` (line 616, S25).
- **The privacy bans reach the signals.** `navigator` is banned in code: `vite.config.ts` lists it in `BANNED_GLOBALS`, and `scripts/source-bans.ts` rule B17 fails `navigator.x`, `navigator?.x` and `= navigator` in any file under `src/`. `window.x` other than `window.print()` is a hit of rule B44. So `navigator.connection`, `navigator.deviceMemory` and `navigator.hardwareConcurrency` cannot be read today. The bare globals `matchMedia` and `requestAnimationFrame` are not banned.
- **The security policy is `style-src 'self'` with no `'unsafe-inline'`** (`public/vercel.json`). `scripts/export-checks.ts` fails a built page with a `style` attribute or a `<style>` element. A script that sets `element.style.x = ...` or calls `element.animate(...)` is not an inline style attribute, and is not blocked. This is checked by a row, not assumed (MB10).
- **The first-load limit is `FIRST_LOAD_LIMIT_BYTES = 230_000`** in `scripts/export-checks.ts`, counted in gzip over the document, the script and the stylesheet. Ticket 56 stage D ended at 226,983 bytes, so about 3,000 bytes are left before this ticket, and tickets 54 and later may have used some. A request after the first load is also a privacy failure row (e2e/privacy-guard.ts: request-other-host, request-path). So this ticket keeps everything in the first load, and raises the limit instead of lazy-loading a chunk.
- **The foot is crowded.** Ticket 56 stage A noted that with work held, the demonstration line wraps to its own row at 1280. One more button there may add a row. See Questions, 3.
- **The About dialog is the pattern for the Motion dialog.** `src/ui/screens/about/about.tsx` is the browser's own modal `<dialog>` opened with `showModal()`, closed by Escape or Close, with focus returned by the frame (`aboutOpener`, `src/ui/shell/frame.tsx`).
- **The landing prototype (direction C, "Doors and light")** uses scroll-scrubbed acts, a WebGL shader and, in the real build, generated video plates (prototype notes: `team/prototypes/2026-12-06/landing/C/NOTES.md`). It says it was not tried on a real GPU, in Safari or Firefox, or on an old library machine. That is the case this ticket is for.

## Coordinator's decisions

Each is the coordinator's, by recommendation, for the owner's read at Gate 3.

1. **Three levels, one word each.** `full`, `light`, `still`. The level is a value of the page's root element, `data-motion="full|light|still"`, and of a React context. There is no other motion switch. All motion CSS is written under that attribute, and the reduce-motion media query stays wrapped around it (decision 9).
   - **Full:** every movement designed for the screen.
   - **Light:** short fades of opacity or colour, 150 ms or less, no travel, no stagger, no moving pictures, no video, no WebGL, no library.
   - **Still:** nothing moves. Focus rings, colour and every state change still show. This is what the app does today for a person who asked for reduced motion.
2. **The device's "reduce motion" always wins.** If `prefers-reduced-motion: reduce` matches, the level is Still, whatever the person chose and whatever the other signals say. It is read live: if it changes while the page is open, the level changes without a reload. In the dialog, Full and Light are disabled with a sentence saying why; Automatic and Still stay choosable (M8).
3. **Automatic and the person's choice.** The setting has four choices: Automatic, Full, Light, Still. Automatic is the start. A person's choice beats every signal except decision 2. The choice is a plain variable in memory: no storage API, nothing in the address, and a reload puts it back to Automatic. It is not typed work, so it is not part of the session, is not printed, and does not trigger the leave-page prompt.
4. **What Automatic reads, in this order of strength.**
   1. `prefers-reduced-motion: reduce` gives Still.
   2. Save-Data (`navigator.connection.saveData === true`) gives Light.
   3. The connection's `effectiveType` of `slow-2g`, `2g` or `3g` gives Light.
   4. `navigator.deviceMemory` of 2 or less gives Light.
   5. `navigator.hardwareConcurrency` of 2 or less gives Light only when `deviceMemory` is also reported and is 4 or less. Cores never decide alone, because Safari clamps the number and Firefox with fingerprinting protection reports 2 (see the signals table).
   6. The frame-rate probe: a median frame gap over 22 ms gives Light; over 45 ms gives Still.
   Nothing available gives Full. The static signals (1 to 5) are read before the first render, so the first screen is already at the right level. The probe can only lower the level, never raise it.
5. **Connection signals mean bytes; device signals mean frames.** A CSS fade costs no bytes, so a slow connection does not make a fade janky. A slow connection matters because Full on the landing page and later features fetches images and video. So the rule is one concept for the person (one level), and one contract for builders: **Full is the only level that may fetch a moving picture** (video, animated image, a WebGL asset), and a feature never fetches one while Save-Data is on or the connection is `3g` or slower, even if the person chose Full. The person's choice of Full raises motion, never the weight of a download on a connection that says it is slow. Ticket 59 owns the landing's own rows for this. **To make that rule buildable, the hook exposes one derived boolean, `heavyAllowed`:** true only when the level is `full`, Save-Data is not on and the connection is not `slow-2g`, `2g` or `3g`. A feature that wants to fetch a moving picture reads `heavyAllowed` and nothing else, so it never sees a raw signal. It is false for a person who chose Full on a Save-Data connection. Where the browser reports no connection (Safari, Firefox) it is true at Full: the app cannot see the connection there, and this is a limit it says plainly in Comments. Memory and cores do not enter it directly; under Automatic they can lower the level, and `heavyAllowed` needs the level `full`. Pure function `allowsHeavy(level, inputs)`, rows ML15 to ML18.
6. **The probe.** After `load` plus 400 ms, measure `requestAnimationFrame` gaps: drop the first 3, collect up to 45 gaps or 900 ms, whichever first, and take the median. Fewer than 15 usable gaps gives no result (the static level stands). If the tab is hidden at any frame, the run is discarded and retried once when it becomes visible. A second probe runs 2 s after the first only if the first median was over 22 ms; the better (lower) median counts, because page load itself drops frames. A 30 frames-a-second cap (a phone in a battery saver, a 30 Hz display) reads 33 ms and gives Light, which is the right answer. The probe animates nothing and draws nothing. It reads no other signal, and it leaves no callback running (row MF7). The thresholds are the coordinator's first guess, to be tuned on a real low-end phone before Gate 3; they are one constant each.
7. **Nothing read is stored, shown or sent.** The raw numbers (memory, cores, effective type, frame gap) stay inside `src/ui/motion/` and are never put in the page text, the title, the address, a log, an error report, a request or a storage API. What leaves the signals module is `{ level, reason }`, where `reason` is one of a fixed list of ids. The dialog says which hint applied ("because your browser is set to save data") and shows no number. This is product invariant 5.
8. **A narrow, named exception to the `navigator` ban.** Reading the three properties needs the `navigator` global. The exception is one file, `src/ui/motion/device-signals.ts`, and exactly three properties: `connection`, `deviceMemory` and `hardwareConcurrency`. It is built as a table in the ban scan (file path to the properties it may read) so the next feature that needs one (the resume code's camera reads `navigator.mediaDevices`) adds a row with the owner's word and never loosens the ban for everyone. Everything else about `navigator` stays banned in that file too, `sendBeacon` and `serviceWorker` included, with planted-violation rows. Stage 2 depends on this; stage 1 does not (Question 2). Changing B17 and the `navigator` entry in `BANNED_GLOBALS` is a change to the privacy lint rules, so stage 2 is tier 3 and waits for the owner's sign-off.
   **How the file is built, so the ban holds inside it.** Only the property forms `navigator.connection`, `navigator.deviceMemory` and `navigator.hardwareConcurrency` are written; the forms `= navigator`, a default argument `(nav = navigator)` and `navigator[...]` are never written, and B17 fails them (row MX5). So the pure functions take their source as a plain argument with no default: `readSignals(source)` and `watchSignals(source, callback)`. Two thin live wrappers are the only code that touches `navigator`: `readLive()`, which builds the source from the three properties and bare `matchMedia`, and `onSignalsChange(callback)`, which owns the listeners on `navigator.connection` (its `change` event, where it exists) and on the reduce-motion media query, and returns a function that removes both. The provider calls only `readLive()` and `onSignalsChange()`. `navigator.connection` and `navigator.deviceMemory` are missing from `lib.dom`, and lint runs `typeCheck`, so the file declares them with a local `declare global { interface Navigator { ... } }`, which needs no `as` cast of the global. The provider's wait for `load` uses `document.readyState` and a bare `addEventListener('load', ...)`, never `window.addEventListener`, which B44 fails.
9. **Two gates, not one.** Motion CSS is written as `@media screen and (prefers-reduced-motion: no-preference) { :root[data-motion='full'] .x { ... } }` (and `'light'`). So a page whose script has not run, a page the script failed on, and a device that turned on "reduce" a second ago all stay still. `scripts/css-order-motion.test.ts` row CM1 is rewritten to require both (rows MX1, MX2). Print is untouched: `print.css` is not edited and every motion rule is `screen` only.
10. **Money never moves.** No figure counts up, rolls or slides between values. A changed amount keeps today's flash (opacity only) and nothing else. At every moment, a money figure on screen is a value the app computed. Row MB11 samples a figure every 20 ms across a change.
11. **Enter animations only; nothing waits to leave.** A screen, a cost row or a paper section may animate in. Nothing is kept on screen or in the accessibility tree after it is gone, so state and focus never lag a visual. **There is no exit animation at all, dialogs included.** A dialog closes at once, by the browser's own `close()`, on Escape, on Close and at every level. A fade before `close()` would keep the dialog in the accessibility tree and delay focus returning to the foot button, and Escape's native `cancel` would have to be held back with `preventDefault`, which Chromium refuses without a recent user action. Only the open is animated.
12. **One wrapper for imperative motion.** Everything that cannot be CSS goes through `play(element, keyframes, options)` in `src/ui/motion/play.ts`. At Still it jumps to the end state and creates no animation. At Light it keeps only `opacity` and `color` keyframes and clamps the duration to 150 ms with no delay. At Full it passes everything. Its callers in this ticket are the two growths that CSS cannot do, because the end height is `auto` and has to be measured: a new cost row (`row-grow`) and a paper section (`paper-grow`). The level is honoured in exactly one place for imperative motion. **No other file imports a motion library or calls `element.animate`, except a file that a ticket names in the ban scan's allowed-packages table (one row per file: path to the packages it may import) with the owner's word for the dependency** (row MX3). This ticket adds the table and its one row, `src/ui/motion/play.ts` to `motion/mini`. Ticket 59 adds its own GSAP row the same way. The table is in `scripts/source-bans.ts`, and a bare import under `src/ui/` outside `UI_PACKAGES` and the table is still a hit of I4 and I5 (rows MX3, MX8).
13. **The library: Motion, `animate` from `motion/mini`, added in stage 3 and only with the owner's word then.** The dependency is added at the exact version `15.0.1`, not `^15.0.1`, because the allowlist test's row A5 fails any version that is not exact. Adding a runtime package is a change to `scripts/no-model-sdk.test.ts` (its `RUNTIME` list, now `react` and `react-dom`, with a comment naming this ticket and the date), which its own header makes a tier 3 change. Any other ticket that adds a runtime package edits the same list in the same way, and the two edits merge by hand. Facts, read 2026-12-06: the npm package `motion` is at 15.0.1 under the MIT licence (npm registry). Motion's own pages say `animate` "comes in two sizes, mini (3.2kb) and hybrid (22kb)" (motion.dev/docs/animate) and give "3.3kb" and "23kb" in the bundle-size guide (motion.dev/docs/react-reduce-bundle-size). Mini uses the Web Animations API only. That is the size of this ticket's whole library cost, about 3.3 KB gzipped, against a limit it must stay inside (decision 14). What it buys over the browser's own `element.animate`: spring-style easing and sequencing, which the landing and helper tickets will also want, in one place behind `play()`. Which easings and sequences mini offers is read from its docs by the builder before use. **GSAP is not chosen.** `gsap` is at 3.15.1 under a "Standard 'no charge' licence" (npm registry), and gsap.com/pricing says "GSAP is now 100% free for all users, thanks to Webflow's support" (read 2026-12-06). Its core is larger: no primary figure was found; a GreenSock staff post of 2021 says about 20 KB gzipped and a third-party table says 23.5 kB, to be measured by the builder if the owner asks for it. Its extra value is ScrollTrigger and timelines, which only the landing page would use, and shipping both libraries is the avoidable cost. **Recommendation to ticket 59:** build the landing's scroll motion on Motion's own scroll and `animate` (hybrid, about 22 KB gzipped, measured by 59) and not on GSAP, so one library ships. That is 59's decision. If no stage 3 library is added, `play()` uses `element.animate` and everything here still works (cut 1).
14. **The first-load budget.** This ticket may raise `FIRST_LOAD_LIMIT_BYTES` from 230,000 to at most 240,000, on the owner's standing word to raise it in small steps, and records the new size in Comments. Its own cost is stages 1 and 2 (a provider, a dialog, a level function, a probe, about 2 to 4 KB of CSS) plus about 3.3 KB for the library, so about 8,000 bytes at most. Later tickets (the landing, the helper, the resume code) raise it separately and record theirs.
15. **Tests that opt in to motion pin Full.** The Playwright default is reduced motion, which gives Still, so every existing row of a screen's own content is unchanged (the foot rows change: see "Tests whose pinned wording or path changes"). The three `no-preference` blocks would otherwise depend on the frame probe of a busy test machine, so each pins Full through `pinMotion(page, 'full')` in the new `e2e/support/motion.ts`, which opens the Motion dialog, chooses Full and closes it. Rows MB2 to MB5 stub the signals with `page.addInitScript`, and the same script **also stubs `requestAnimationFrame` to deliver frames 16.7 ms apart**, because the suite runs `fullyParallel` on a busy machine and a real probe there would read a median over 22 ms and turn `full` into `light`. Only MB6 uses the real probe.
16. **The setting's place is the foot, and the landing carries the same button.** A foot button `Motion: Light` (the current level) opens the dialog from every screen and the error screen. **Its place in the foot is fixed: last of the foot's links, after "Blank sheet to print" and before the demonstration line** (on the error screen, which has no blank-sheet button, after "About and limits"). That order keeps every Tab walk that stops at "About and limits" or "Blank sheet to print" unchanged, and S21's nine stops. The landing page (59) shows the same button beside "Skip to the app" so a person on a weak device can lower motion before the first act plays. The landing is not a screen of the app's frame, so 59 mounts it, and the provider therefore wraps both in `main.tsx`, not only the shell.
17. **No claim about the person's device is a promise.** The dialog says "looks slow" and "looks short of memory", never "is". It says what Automatic chose and why, and never that the page will run well. **And the dialog claims only what the build does.** Stage 1 reads the device's reduce-motion setting and nothing else, so its Automatic hint says only that (string M5a). The longer hint that names the device, the connection and the frame check is M5b, used from stage 2, worded "may" because Safari and Firefox report no connection.
18. **A change of level does not replay motion on a screen already in view.** Motion CSS sits under `:root[data-motion=...]`, so changing the attribute starts the newly matching animations on elements already on the page: Full to Light would start `grid-fade` on the calendar, and Still to Full would ink the days in again. The probe lowers the level 1 to 3 s after load, on exactly the slow devices this ticket is for, so the first screen would fade a second time. So the provider, right after it sets the attribute on any level change, calls `.finish()` on every animation that `document.getAnimations()` returns. That uses no `.animate(` (row MX3 holds), reaches CSS and Web Animations animations alike, and leaves a running animation at its end state. A screen that arrives after the change animates as its level says (rows MB7, MB19).

## Signals, by browser

Read 2026-12-06. Sources: MDN pages `Web/API/NetworkInformation` (last modified 2025-06-23), `Web/API/Navigator/deviceMemory` (last modified 2026-11-06) and `Web/CSS/@media/prefers-reduced-data`; caniuse pages `netinfo`, `mdn-api_navigator_devicememory`, `hardwareconcurrency` and `mdn-css_at-rules_media_prefers-reduced-data`; Mozilla Support, "Resist Fingerprinting" (updated 2026-09-13). None of these is an official route or agency. Rows marked "to be read" were not read and are for the builder or the owner to check on a real device.

| Signal | Chromium (Chrome and Edge on desktop, Chrome on Android, Samsung Internet) | Safari on iPhone and iPad (iOS 27.x) | Firefox (desktop, Android 161) |
|---|---|---|---|
| `prefers-reduced-motion` | Yes | Yes (the "Reduce Motion" accessibility setting) | Yes |
| `navigator.connection.saveData` | Yes. caniuse marks Chrome 61 to 161 and Edge 79 to 158 "partial", and Chrome on Android and Samsung Internet 8.2 and later as supported. It does not say which properties are partial: **to be read** in Chrome before the code relies on `saveData` and `effectiveType` | No. caniuse: not supported in any Safari or Safari on iOS version | No. caniuse: not supported in any Firefox version, desktop or Android 161 |
| `navigator.connection.effectiveType` (`slow-2g`, `2g`, `3g`, `4g`) | As above | No | No. Under Firefox's Resist Fingerprinting the connection type is reported "Unknown" (Mozilla Support), and the API is absent by default anyway |
| `navigator.deviceMemory` | Yes: Chrome 63 and later, Edge 79 and later, Chrome on Android, Samsung Internet 8.2 and later. Only on HTTPS (MDN: "available only in secure contexts"). A coarse power-of-two value, rounded and clamped by the browser | No | No |
| `navigator.hardwareConcurrency` | Yes, the real count of logical processors | Yes, but clamped. The sources disagree on the number (one says at most 2 on iOS and 8 elsewhere; caniuse's notes say 4 or 8). **Treated as unreliable** | Yes, and fixed at 2 when Resist Fingerprinting is on (Mozilla Support) |
| Frame-rate probe (`requestAnimationFrame`) | Yes | Yes. A battery-saver mode that caps frames at 30 a second is believed to show up as a 33 ms gap: **to be read** on a device | Yes. With Resist Fingerprinting on, the frame rate is locked at 60 and timers are coarsened to 16.67 ms (Mozilla Support), so the probe reads Full there |
| `prefers-reduced-data` | Not shipped (caniuse: "Disabled by default" in Chrome and Edge; MDN: "not supported by any user agent") | Not supported | Not supported |

What this gives a person:

- **Chromium:** every signal. The best case for Automatic.
- **Safari on iPhone:** only the reduce-motion setting and the frame probe. The phone most likely to be a limited-data phone gets the least information, so the probe carries it. A person on an old iPhone may see Light because the probe measured it, never because of a guess from the device's name.
- **Firefox:** the reduce-motion setting, the frame probe and a core count that cannot decide alone.
- **None available** (an old or locked-down browser): Automatic gives Full until the probe lowers it. If the probe cannot run (no `requestAnimationFrame`, the tab hidden throughout), the level stays at what the static signals gave. If `matchMedia` is missing, the app cannot tell whether the person asked for less motion, so it takes Still (accessibility first).
- **Brave and other privacy browsers** may randomize or fix the core count and memory (a secondary source says Brave randomizes the core count; not a primary read). The design already treats cores as unable to decide alone, and memory alone only gives Light.

## What each level does, screen by screen

Every row is a purpose, not a decoration. "Rise" is a 8 pixel upward move. Durations are the coordinator's first guess, set as tokens (`--motion-fast` 120 ms, `--motion-base` 180 ms, `--motion-slow` 400 ms) in `tokens.css`. Rows marked "today" already exist and move from the old media query to the new gate.

| Where | Purpose | Full | Light | Still |
|---|---|---|---|---|
| Every screen change | Shows that the screen changed | The new screen's content fades in and rises over 180 ms (`screen-in`). Focus moves at once, as it does now | Fades in over 120 ms (`screen-fade`) | Instant |
| Start: the two doors | A door is a thing you can open | Today's 2 pixel lift under a hovering pointer. The door picture's calendar inks in once, 14 ms a day (`ink-in`, reused) | No lift. The picture is still | No lift, no ink-in |
| Guided start: a step changes | Shows direction: forward or back | The step slides 12 pixels in from the direction of travel over 200 ms (`step-in-next`, `step-in-back`), the progress bar's fill eases over 200 ms, a chosen option pops over 120 ms | The step fades over 120 ms. The bar's fill changes with no ease | Instant |
| Guided start: an error | Draws the eye to the one thing to fix | The error summary fades in over 150 ms | Same | Instant |
| Enter: a cost is added | Shows where the new row is | The new row grows from nothing to its measured height and fades in over 180 ms (`row-grow`, through `play()`). Removal is instant (decision 11) | The row fades in over 120 ms | Instant |
| Enter: the assets card and its small calendar | Shows what changed | Today's value flash (opacity 0.4 to 1, 150 ms). The plan-end bar eases to its new day over 200 ms | Flash only, as today | None |
| Money picture: the lead | Reads in the order of importance | The poster date rises in over 200 ms, then each line below it follows 60 ms after the one before (`lead-in`) | The block fades in once over 150 ms | Instant |
| Money picture: the calendar (today) | Shows the days as a fill, and where it first goes short | Days ink in, 14 ms apart from Day 1, and the ring draws over 400 ms (today's `ink-in`, `ring-draw`) | The whole grid fades in once over 150 ms (`grid-fade`). The ring appears with it | Instant |
| Money picture: a day is chosen | Confirms the choice | Today's flash of the figures. The panel's content fades in over 150 ms | Flash only | None |
| Money picture: a fold or a summary month opens | Shows that something opened | Content fades in over 150 ms. The caret turns (today) | Content fades in over 120 ms | None |
| Week sheet: a box is ticked | Shows what that tick added to the paper | The new section grows into place on the paper and fades in over 200 ms (`paper-grow`, through `play()`) | Fades in over 120 ms | Instant |
| Food: a route card | Shows the order of the steps | The numbered dots draw in one after another, 80 ms apart (`dot-in`) | The card fades in once | Instant |
| Update, Record, Continue, Request, Examples, Clear, Copy, the error screen | Only the change of screen | `screen-in` only | `screen-fade` | Instant |
| About and Motion dialogs | Shows that a layer opened and closed | Open: fade and a scale from 0.98 over 150 ms (`dialog-in`), backdrop fades over 150 ms. Close: at once (decision 11) | Open: fade over 120 ms. Close: at once | Instant |
| Buttons and tabs | Feedback to the press | A pressed button sinks 1 pixel over 80 ms | Colour change only, no travel | None |
| Landing page (ticket 59) | An emotional run-up, skippable | The prototype as designed: acts scrubbed to scroll, the light shader, generated video plates, the door that opens | The same five acts as still plates (generated images, no video, no WebGL). Act changes cross-fade over 150 ms. No scroll-scrubbing | The five acts as a plain page in reading order, images still, no cross-fade. The closing door is a button |
| The helper (Wren) | Help that does not distract | The pill blinks about every 6 s. The panel rises over 180 ms. The spotlight dims over 200 ms and the ring draws over 400 ms | The panel and the spotlight fade over 120 ms. No blink. The ring appears | Instant. The countdown bar is replaced by the helper's own sentence |
| Credit and identity: the annotated sample report | Ties a note to the part it explains | The pointer to a part draws over 200 ms | The part's highlight fades over 120 ms | Instant |
| Resume code: the QR and the line checks | Shows a code is ready and each line is right | The QR fades in over 150 ms. A line's tick pops over 120 ms | Fades | Instant |
| Print | Paper | Nothing moves in print at any level (every motion rule is `screen` only) | Same | Same |

What stays out, deliberately: counting-up money figures; a loading spinner on a page that loads nothing; motion that continues while the person reads (a looping decoration); parallax; and any motion that is the only way to tell something changed (every change also shows in colour, text or position, as today).

## Where this meets the rules

| Where | What could go wrong | How this ticket handles it |
|---|---|---|
| Invariant 5: nothing a person enters reaches a URL, request, log, analytics, error report or storage | Hardware and connection hints are fingerprinting surface; a "send what was detected" line would be a leak | Read in the page and held in memory only (decisions 3, 7). Only `{ level, reason }` leaves the signals module. Rows MG6, MG7, MB9 and MB10 (the privacy guard over the whole journey, no request after the first load, no storage, address and title unchanged) |
| Invariant 5 and `source-bans.ts` B17: no `navigator` | The exception could grow; the natural default argument `read(nav = navigator)` is itself a B17 hit | One file, three properties, a table the next feature must add a row to with the owner's word (decision 8). Pure functions take their source with no default; two live wrappers name the properties. Rows MX4, MX5 and planted-violation rows |
| Spec, "Privacy by construction": a change to the allowlist test, the privacy lint rules, the guard's checks or the policy is always tier 3 | Stage 2 edits B17 and `BANNED_GLOBALS`; stage 3 edits the allowlist test (`RUNTIME`) and the import scan | Verify 3 for stages 2 and 3, the owner's sign-off before each merges (Questions 1 and 2). Stage 1 touches none of these |
| Invariant 1: unknown is never zero; money figures | A figure that counts up shows a value nobody computed | Decision 10 and row MB11 |
| Invariant 6: no model SDK or AI | Nothing here uses a model. The level is a plain function of a few signals | Row MX6 runs the existing no-model-sdk scan over the new dependency |
| Product invariant 8: the name comes from one value | The strings do not name the product | Row MW3 |
| Authored-content rule 6: wording promises nothing | "Looks slow" could read as a promise, or as a verdict on a person | Decision 17. Row MW1 runs `findBannedPhrases` over M1 to M9 |
| Authored-content rule 7: no field asks for personal data | The dialog asks nothing | Radios only |
| Accessibility minimums | A moving page; a setting hard to reach; a disabled control with no reason | The reduce-motion setting always wins and is read live. The dialog is native, keyboard reachable, with 44 by 44 targets, and the disabled choices carry a reason sentence tied by `aria-describedby`. Row MB12 (axe, 320 by 640 and 1280 by 800, each level) |
| Content security policy `style-src 'self'` | A library that writes a style attribute or a style element | Only WAAPI and CSSOM calls are used. Row MB10 listens for `securitypolicyviolation` through every animation at Full |
| First-load limit | A library and a dozen keyframes | Decision 14. Each raise recorded in Comments |
| Existing rows that read the page under reduced motion | A new animation changes a row that screenshots a mid-fade | Default Playwright is Still; nothing moves. The three opt-in blocks pin Full (decision 15) |
| Print | A motion rule leaks into print | Every motion rule is under `@media screen`; row MB13 emulates print at Full and finds no animation |
| An official route | Nothing here makes a claim about an official route, agency or fee | No source read is needed by this ticket for any route |

## Strings

Every person-facing string this ticket adds. A string not listed is unchanged. Each is checked against `.agents/rules/authored-content.md` and against the banned phrases in `src/packages/content/banned-phrases.ts` (row MW1; the coordinator ran the strings below through the patterns by hand on 2026-12-06, and again for M5a and M5b after the spec review, and none matched). The landing, helper and other features' strings belong to their own tickets.

| Id | Where | Text |
|---|---|---|
| M1 | The foot button, visible text and accessible name | `Motion: Full`, `Motion: Light` or `Motion: Still`, the level now in force |
| M2 | The dialog's heading and accessible name | `Motion` |
| M3 | The dialog's first line | `Choose how much of this site moves. This changes how a screen looks as it changes. It never changes a figure.` |
| M4 | The legend of the choices | `How much should move?` |
| M5a | The four choices in stage 1, each a label and a hint | `Automatic` with `The page chooses. It follows your device's motion setting.`; `Full` with `Every movement.`; `Light` with `Short fades only. No sliding and no moving pictures.`; `Still` with `Nothing moves.` |
| M5b | Automatic's hint from stage 2 on (replaces M5a's Automatic hint; the other three hints stay) | `The page chooses. It may check your device, your connection and how fast this page draws. It does this in this page and sends nothing.` |
| M6 | The status line (a polite live region), the first sentence | `Now using {Full, Light or Still}.` |
| M7 | The status line's reason, one of | With Automatic and no hint: `Automatic chose Full. Nothing suggested a need for less.` With Save-Data: `Automatic chose Light because your browser is set to save data.` With a slow connection: `Automatic chose Light because your connection looks slow.` With memory: `Automatic chose Light because your device looks short of memory.` With the probe at over 22 ms: `Automatic chose Light because this page drew slowly on your device.` With the probe at over 45 ms: `Automatic chose Still because this page drew very slowly on your device.` With the device's setting: `Your device asks for less motion, so everything stays still.` With a choice: `You chose {Full, Light or Still}.` |
| M8 | Under Full and Light when the device asks for less motion, tied to both by `aria-describedby` | `Full and Light are off because your device asks for less motion. That is set in your device's accessibility settings.` |
| M9 | The dialog's last line | `This choice lasts until you reload or close the page. Then it goes back to Automatic.` |
| M10 | The dialog's close button | `Close` (reused from the About dialog) |

## Target files

| File | Change |
|---|---|
| `src/ui/motion/motion-level.ts`, `motion-level.test.ts` (new) | `MotionLevel`, `MotionChoice`, `Inputs`, `Reason`; `chooseLevel(inputs)` returning `{ level, reason }`, and `allowsHeavy(level, inputs)` returning a boolean (decision 5). Pure, no DOM. Rows ML1 to ML18 |
| `src/ui/motion/frame-probe.ts`, `frame-probe.test.ts` (new) | `medianGap(timestamps)` and `runProbe` with an injected `requestAnimationFrame` and visibility source. Rows MF1 to MF8 |
| `src/ui/motion/device-signals.ts`, `device-signals.test.ts` (new, stage 2) | The only file that names `navigator` (decision 8). Pure and injected: `readSignals(source)` and `watchSignals(source, callback)`, with no default argument. Live: `readLive()` and `onSignalsChange(callback)`, the only code that touches `navigator.connection`, `navigator.deviceMemory`, `navigator.hardwareConcurrency` and bare `matchMedia`. A local `declare global` types the two properties `lib.dom` lacks. Returns raw values for `motion-level.ts` and `motion-provider.tsx` and nothing else. Rows MG1 to MG8 |
| `src/ui/motion/motion-provider.tsx` (new) | The context, the person's choice in `useState`, one subscription through `onSignalsChange` (stage 2; stage 1 subscribes to the reduce-motion query only), a visibility source for the probe, the probe's schedule with cleanup (React StrictMode runs effects twice; it waits for `load` with `document.readyState` and a bare `addEventListener`), `data-motion` on `document.documentElement` set before the first render, and `.finish()` on every `document.getAnimations()` entry after any level change (decision 18). It reads no `navigator` itself. `useMotionLevel()` returns `{ level, reason, choice, setChoice, reduceOn, heavyAllowed }` and nothing else. Mounted in `main.tsx` around the shell and the landing |
| `src/ui/motion/motion-dialog.tsx`, `motion-dialog.module.css`, `motion-words.ts`, `motion-words.test.ts` (new) | The dialog (reuse `AboutDialog`'s `showModal` and focus pattern) and M1 to M10, with M5a in stage 1 and M5b from stage 2. Rows MW1 to MW5 |
| `src/ui/motion/play.ts`, `play.test.ts` (new, stage 3) | `play(element, keyframes, options)` by decision 12, called for `row-grow` and `paper-grow`. The only file that imports `motion/mini`. Rows MP1 to MP6 |
| `src/ui/shell/frame.tsx`, `frame.module.css` | The foot button (last of the foot's links, decision 16), the dialog, the same focus-return as About |
| `src/ui/shell/shell.tsx`, `src/main.tsx` | The provider around the shell and the landing; `CurrentScreen`'s wrapper gets the screen-change class |
| `src/ui/styles/tokens.css`, `tokens.test.ts` | `--motion-fast`, `--motion-base`, `--motion-slow` and the easing, with rows that read them |
| `src/ui/screens/money/calendar.module.css`, `src/ui/parts/flash.module.css`, `src/ui/screens/money/tray.module.css`, `src/ui/screens/start/start.module.css`, `src/ui/screens/routes/routes.module.css` | Stage 1: the old media query becomes the two-gate form of decision 9, and Light gets its `*-fade` forms. Stage 3: the new rows of the screen table |
| Any other stylesheet under `src/` that already holds motion when stage 1 starts (tickets 57 to 61 if one landed first) | Stage 1: rewritten into the two-gate form so MX1 passes; the stage lists each file it changed in Comments. Their screens' Light and Still forms are stage 4 |
| `src/ui/screens/guided/guided.module.css`, `guided.tsx` (after ticket 54 stage 3), `src/ui/screens/enter/costs-section.module.css`, `enter.module.css`, `src/ui/screens/week-sheet/`, `src/ui/screens/food/california-food.module.css`, `src/ui/screens/money/money.module.css`, `src/ui/screens/about/about.module.css` | Stage 3: the new motion, CSS first |
| `scripts/css-order-motion.test.ts` | CM1 rewritten (rows MX1, MX2) |
| `scripts/source-bans.ts`, `source-bans.test.ts`, `scripts/planted-violations.test.ts`, `vite.config.ts` | Stage 2: the allowed-files table for `navigator` (decision 8), its rows MX4, MX5, and the lint override for the one file. Stage 3: the allowed-packages table (decision 12) that `importProblems` reads for I4 and I5 (so `motion/mini` passes in `src/ui/motion/play.ts` only), with rows MX3 and MX8 |
| `scripts/no-model-sdk.test.ts` | Stage 3: `RUNTIME` gains `motion` with a dated comment naming this ticket (decision 13), and the exact version `15.0.1`. A tier 3 change |
| `scripts/export-checks.ts`, `export-checks.test.ts` | The limit raised, once recorded (decision 14) |
| `package.json`, `pnpm-lock.yaml`, `docs/stack.md` | Stage 3 only: `motion` at the exact version `15.0.1`, with the owner's word, and the fact recorded in `docs/stack.md` with the date read |
| `e2e/motion.spec.ts`, `e2e/support/motion.ts` (new) | Rows MB1 to MB16; `pinMotion` |
| `e2e/enter-layout.spec.ts`, `e2e/money-layout.spec.ts` | Their `no-preference` blocks call `pinMotion(page, 'full')` first. No expected value changes |
| `e2e/start.spec.ts`, `e2e/frame-layout.spec.ts`, `e2e/accessibility.spec.ts` | S25's block pins Full. S12, S17, FR4, FR5 and K1 gain the foot button (see "Tests whose pinned wording or path changes"). The dialog's states in `e2e/support/a11y-states.ts` |
| `CONTEXT.md` | A domain term, "Motion level", and a decision row |
| `src/packages/domain/`, `src/packages/sheets/`, `src/packages/content/records/`, `src/ui/styles/print.css`, `docs/product/PRD.md`, `.agents/`, `DESIGN.md` | Not edited |

## I/O and edge cases

A row is something a test can check. Unit rows run in the node suite on pure functions with injected inputs. Browser rows run on the built `out/` folder served as static files, in Chromium and WebKit, with the clock fixed at 2026-12-01 and the privacy guard on, unless a row says otherwise.

### The level (`motion-level.test.ts`)

Inputs: `reduce` (boolean), `choice` (`auto`, `full`, `light`, `still`), `saveData` (boolean or null), `effectiveType` (string or null), `memoryGb` (number or null), `cores` (number or null), `probeMs` (median gap, number or null). Output: `{ level, reason }`.

| Row | Input | Expected |
|---|---|---|
| ML1 | `auto`, every signal null or false | `full`, reason `nothing` |
| ML2 | `reduce`, choice `full` | `still`, reason `device` (the device's setting beats a choice) |
| ML3 | `reduce`, choice `auto`, and again with choice `light` | `still` both |
| ML4 | No `reduce`, choice `still`, every other signal good | `still`, reason `choice` |
| ML5 | `light` chosen with good signals; `full` chosen with `saveData` true, `effectiveType` `2g`, memory 1 and probe 60 | `light`; `full`. A choice beats every hint but the device's setting |
| ML6 | `auto`, `saveData` true | `light`, reason `save-data` |
| ML7 | `auto`, `effectiveType` `4g`; `3g`; `2g`; `slow-2g`; `wifi`; `''`; a number | `full`; `light`; `light`; `light`; `full`; `full`; `full` (an unknown value is no signal) |
| ML8 | `auto`, `memoryGb` 8; 4; 2; 0.5; `NaN`; -1; `Infinity` | `full`; `full`; `light`; `light`; `full`; `full`; `full` (reason `memory` for the two `light`) |
| ML9 | `auto`, cores 2 and memory null; cores 2 and memory 4; cores 2 and memory 8; cores 4 and memory 4; cores 1 and memory 0.5 | `full`; `light`; `full`; `full`; `light` (cores never decide alone) |
| ML10 | `auto`, `probeMs` 16.7; 22; 22.1; 33.4; 45; 45.1; 0; -3; `NaN`; null | `full`; `full`; `light`; `light`; `light`; `still`; `full`; `full`; `full`; `full` (a non-positive or non-finite gap is no result) |
| ML11 | `auto`, `saveData` true and `probeMs` 50 | `still`, reason `probe-very-slow` (the lower level wins; the reason is the one that set it) |
| ML12 | `auto`, `saveData` true and memory 1 | `light`, reason `save-data` (a fixed order of reasons: save-data, connection, memory, probe-slow) |
| ML13 | The result holds only `level` and `reason` | `Object.keys` is exactly `['level', 'reason']`, `reason` is one of the fixed ids, and no raw number is in it |
| ML14 | Every `choice` and `reduce` combination with every signal null | `reduce` gives `still`; otherwise the choice, and `auto` gives `full` |
| ML15 | `allowsHeavy`: level `full`, every signal null; and `saveData` false with `effectiveType` `4g` | `true`; `true` |
| ML16 | `allowsHeavy`: choice `full`, `saveData` true, every other signal good (the person chose Full on a Save-Data connection) | `false`, though the level is `full` |
| ML17 | `allowsHeavy`: level `full` with `effectiveType` `4g`; `3g`; `2g`; `slow-2g`; null; `wifi` | `true`; `false`; `false`; `false`; `true`; `true` (an unknown value is no signal, as in ML7) |
| ML18 | `allowsHeavy`: level `light`; level `still`; `reduce` with choice `full` | `false`; `false`; `false` (only Full may fetch a moving picture) |

### The probe (`frame-probe.test.ts`, with a fake clock and a fake `requestAnimationFrame`)

| Row | Input | Expected |
|---|---|---|
| MF1 | 48 frames 16.7 ms apart | median 16.7 |
| MF2 | The first 3 gaps 200 ms, then 16.7 | The first 3 are dropped; median 16.7 |
| MF3 | 45 gaps of 16.7 with 4 gaps of 120 | Median 16.7 (an outlier does not count) |
| MF4 | The run ends at 900 ms with 14 usable gaps; with 15 | `null` (no result); then a median |
| MF5 | The tab is hidden at frame 10 | The run is discarded, nothing is returned; it retries once when visible; a second hide gives `null` |
| MF6 | First median 16.7; first median 40 then second 18 | One probe only, no second run; two runs, and the lower (18) counts |
| MF7 | Any run, after it ends or after the provider unmounts (StrictMode's double mount) | No `requestAnimationFrame` or timer callback is left pending, and exactly one run is live at a time |
| MF8 | A 30 frames-a-second cap | Median 33.3, which MF's output feeds to ML10 as `light` |

### Reading the device (`device-signals.test.ts`, stage 2)

An injected stand-in for `navigator` and for `matchMedia`; no real browser global is touched.

| Row | Input | Expected |
|---|---|---|
| MG1 | `connection` `{ effectiveType: '3g', saveData: true }`, `deviceMemory` 2, `hardwareConcurrency` 4 | Read as `{ effectiveType: '3g', saveData: true, memoryGb: 2, cores: 4 }` |
| MG2 | No `connection`, no `deviceMemory`, `hardwareConcurrency` 8 | The first two are `null`; cores 8 |
| MG3 | `effectiveType` is a number; `saveData` is the string `'yes'` | Both `null` |
| MG4 | A getter that throws on `connection` | `null`, no exception reaches the page |
| MG5 | `matchMedia` missing; and one that throws | `reduce` is `true` (accessibility first) |
| MG6 | A recording proxy over the stand-in, through `readSignals(source)` | Exactly `connection`, `deviceMemory` and `hardwareConcurrency` are read; no other property is touched and nothing is written |
| MG7 | The module's exports, and the provider's | No function returns the raw values to code outside `src/ui/motion/`; `useMotionLevel()` exposes exactly `level`, `reason`, `choice`, `setChoice`, `reduceOn` and `heavyAllowed`, and no raw number |
| MG8 | `watchSignals(source, callback)` with a stand-in whose `connection` and reduce-motion query can fire `change`; then the returned remover is called | A `change` on either calls the callback once; after the remover, neither calls it, and no listener is left on either |
| MG9 | The provider mounted twice under StrictMode, with a fake `onSignalsChange` that counts subscriptions | One live subscription at a time; each unmount calls its remover |

### The words (`motion-words.test.ts`)

| Row | Input | Expected |
|---|---|---|
| MW1 | `findBannedPhrases` over M1 to M9, every reason and every level | No hit |
| MW2 | Every reason id | Has exactly one sentence from M7; none names a number, a brand or a device |
| MW3 | The product name | Appears in none of M1 to M9 |
| MW4 | The reason for `device` and the choice are both true | M7's device sentence is shown, and M8 is shown |
| MW5 | Automatic's hint in stage 1; and in stage 2 | Stage 1 shows M5a's sentence exactly (`The page chooses. It follows your device's motion setting.`) and never a word about the connection or memory. From stage 2 it shows M5b's. A build that has the probe but still shows M5a, or shows M5b without the probe, fails |

### Source scans (`scripts/css-order-motion.test.ts`, `scripts/source-bans.test.ts`, `planted-violations.test.ts`)

| Row | Input | Expected |
|---|---|---|
| MX1 | Every `transition`, `animation` and `scroll-behavior: smooth` in every stylesheet under `src/` | Sits inside `@media screen and (prefers-reduced-motion: no-preference)` and under a selector that starts with `:root[data-motion='full']` or `:root[data-motion='light']`. Planted rows: motion with no media query, with the media query and no attribute, and with the attribute and no media query each fail |
| MX2 | Every rule under `[data-motion='light']`, and every `@keyframes` it names | Only `opacity` and colour properties; `transform`, `clip-path`, `stroke-dashoffset`, `width`, `height` and `grid-template-rows` fail; durations at most 150 ms; no `animation-delay`; keyframes used by Light end in `-fade` or are the flash keyframes |
| MX3 | Imports under `src/` and `.animate(` calls | Only `src/ui/motion/play.ts` imports `motion/mini` or calls `.animate(`, and only because the allowed-packages table has that row. A package named in another ticket's own table row (for example 59's GSAP file) is allowed in that file only. A planted import or `.animate(` in any other file fails |
| MX4 | `navigator` under `src/` | Only `src/ui/motion/device-signals.ts` may name it. A planted use in any other file fails B17 as today |
| MX5 | `navigator` inside `device-signals.ts` | Only `.connection`, `.deviceMemory` and `.hardwareConcurrency`. Planted `navigator.sendBeacon`, `.serviceWorker`, `.clipboard`, `.mediaDevices`, `.geolocation`, `.storage`, `navigator['x']` and `= navigator` each fail |
| MX6 | The existing `no-model-sdk` scan and the lockfile (stage 3) | `RUNTIME` lists `motion`, `package.json` pins `15.0.1` exactly, and rows A1 to A5 pass. A planted `^15.0.1`, a second added runtime package and a model package each still fail. No new origin, font or image file |
| MX7 | `scripts/export-checks.ts` over the built page | No `style` attribute, no `<style>` element, still passes; first load within the recorded limit |
| MX8 | Planted, under `src/ui/` (stage 3) | `import { animate } from 'motion/mini'` in any file but `src/ui/motion/play.ts` fails I4 and I5; `import ... from 'motion'` in `play.ts` fails; `gsap` anywhere fails unless a ticket's table row names that file; an import of `motion/mini` in `src/packages/` fails |

### The imperative wrapper (`play.test.ts`, stage 3, with a fake element that records `animate` calls)

| Row | Input | Expected |
|---|---|---|
| MP1 | Level `still`, any keyframes | Resolves at once; `animate` is not called; the element is left in its end state |
| MP2 | Level `light`, keyframes `{ opacity: [0, 1], transform: ['translateY(8px)', 'none'] }`, duration 400, delay 100 | `animate` is called with `opacity` only, duration 150, delay 0 |
| MP3 | Level `full`, the same | Passed through unchanged |
| MP4 | The level changes to `still` while an animation runs | The running animation is finished at once and its promise resolves |
| MP5 | An element removed before the animation ends | No exception; the promise resolves |
| MP6 | `play` never writes a `style` attribute or a `<style>` element | Checked by the fake and by MB10 in the browser |

### Browser rows (`e2e/motion.spec.ts`)

| Row | Journey | Expected |
|---|---|---|
| MB1 | Playwright's default (reduced motion). Start, guided start step 1, Enter, the picture with Dana, the week sheet, Food | `html[data-motion]` is `still` on each; `document.getAnimations().length` is 0 on each; the foot button reads `Motion: Still`; the dialog shows M7's device sentence and M8, Full and Light are disabled and described by M8, Automatic and Still are enabled |
| MB2 | `reducedMotion: 'no-preference'`, an init script stubbing `navigator.connection` `{ effectiveType: '4g', saveData: false }`, `deviceMemory` 8, `hardwareConcurrency` 8, and `requestAnimationFrame` to deliver 16.7 ms gaps (decision 15; the same stub is in MB3 to MB5) | `full`; the dialog says `Automatic chose Full. Nothing suggested a need for less.` |
| MB3 | The same with `saveData: true` | `light`; the dialog says M7's Save-Data sentence |
| MB4 | `effectiveType: '2g'`; and `'3g'` | `light` each, with the connection sentence |
| MB5 | `deviceMemory: 1` | `light`, with the memory sentence |
| MB6 | Chromium only: CPU throttled 6 times through the DevTools protocol, no stubs, wait 3 s | `light` or `still`, with a probe sentence. Skipped in WebKit. If this row cannot be made stable in three runs, it is dropped and MF rows stand alone (recorded in Comments) |
| MB7 | For each choice in turn, Still, Light, Full, then Automatic: on Start choose it in the dialog, close the dialog, then open the picture with Dana (the PL6 path), so the picture is a fresh screen after the choice, and read `document.getAnimations()` | `still`: 0 animations on the picture. `light`: the calendar grid has 1 animation (`grid-fade`) and no day has one; every animation's keyframes hold only opacity, every duration is at most 150 ms, and no delay. `full`: 14 `ink-in` animations on the plan days (as PL6) and the ring's `ring-draw` (the screen's `screen-in` is checked in MB15, from stage 3). Automatic returns to the signals' level and the status line says so |
| MB8 | Full chosen; then the emulated media changes to `reduce` with no reload; then back | The level becomes `still` at once, the dialog shows M8, Full and Light are disabled; when the media goes back, the person's earlier choice (Full) returns, and the live region announces the new level once |
| MB9 | Choose Light, then reload | The level is back to Automatic's. No cookie, no `localStorage`, `sessionStorage`, IndexedDB, Cache or file system entry holds anything (the privacy guard's own checks) |
| MB10 | The whole journey of MB2 with seeds typed in the guided start and Enter, at Full, under the privacy guard | No request after the first load; no seed in a request, a URL, a title, storage or history; `page.url()` unchanged; a `securitypolicyviolation` listener installed by an init script reports nothing through every animation (stage 3 includes `play()`) |
| MB11 | At Full on the picture, change a plan end date and a cost's amount while a script samples the usable total, the day's figure and the lead's poster text every 20 ms | Every sampled text equals the old value or the new one, never a third. Nothing moves in the sampled figure's box except an opacity flash |
| MB12 | Open the Motion dialog from each screen's foot at 320 by 640 and 1280 by 800, at each level, and with the device's setting on | Axe finds no violation; every control is at least 44 by 44; Tab stays inside; Escape and Close shut it at once, at every level, and focus is on the foot button on the same tick; the status line is a live region; no two controls share a name; the dialog works with the keyboard only |
| MB13 | At Full, emulate print on the picture, the sheet and the blank sheet | 0 animations; the sheet's text is as before (the existing sheet rows are unchanged) |
| MB14 | The foot at 1280 and 390 wide, with work held and on a blank page | `Motion: Still` is the last of the foot's links, before the demonstration line; it is at least 44 high; no sideways scroll at 390. At 1280 the foot's wrap is exactly what FR4 and FR5 pin after this ticket (see "Tests whose pinned wording or path changes"), and the builder records the measured boxes in Comments |
| MB15 | Full, stage 3: for each screen, `getAnimations({ subtree: true })` after the screen appears | The names, durations and delays of the screen table's Full column are present: `screen-in` 180 ms on every screen (this is where `screen-in` is first checked); `step-in-next` and `step-in-back` 200 ms on the guided start; `row-grow` 180 ms on a new cost; `lead-in`, `ink-in`, `ring-draw` on the picture; `paper-grow` 200 ms on a tick; `dot-in` 80 ms apart on a route card; `dialog-in` 150 ms. Rows for a screen the other tickets add are theirs |
| MB16 | Light: the same screens | Only `*-fade` and flash animations; every duration at most 150 ms; no delay; no `transform` keyframe. Still: none |
| MB17 | Focus and state timing at Full: go from Start to Enter, add a cost, remove it | Focus is on the heading, then on the new row's first field, then on "Add a cost" at once, never after an animation ends; the removed row is gone from the page at once |
| MB18 | A real WebKit and a real Chromium run | The same level rows MB1 to MB5 pass in both projects. MB6 is Chromium only |
| MB19 | On the picture at Full with its animations still running (read just after it appears), then choose Light in the dialog; then choose Full again; then, with `requestAnimationFrame` stubbed to 40 ms gaps (so the probe lowers the level 1 to 3 s after load), let the probe lower the level | Right after each change every animation from `document.getAnimations()` has `playState` `finished`, and none started by the change is running: the calendar is not re-faded, the days are not inked in again. A screen opened after the change animates as its level says (MB7) |
| MB20 | Open and close the About dialog and the Motion dialog at Full and at Light | `dialog-in` runs on open at Full (150 ms) and a 120 ms fade at Light; on Escape and on Close the dialog is out of the accessibility tree at once (no `dialog[open]`, no animation on it) and focus is already on the foot button |

### Edge cases the rows rest on

- The tab is hidden when the page loads: the probe waits for it to be shown (MF5). Until then the static level stands.
- The person opens the dialog while the probe is running: the status line may change once when it ends; the live region announces it once.
- The person chose Full on a device that then turns on "reduce motion": Still, live (MB8).
- Automatic lowers to Light on a probe, and the person raises it to Full: the choice stands. Nothing lowers it again until the person chooses Automatic.
- A connection that changes to `2g` mid-session in Chromium: the `change` event recomputes the level; a screen already in view is not re-animated, because every running animation is finished at once (decision 18, MB19).
- `deviceMemory` is only on HTTPS. The site is HTTPS in production, and `127.0.0.1` counts as a secure context in the test server.
- No JavaScript: the page has no `data-motion`, so every rule is off and the page is still (the no-script page already prints its own text).
- StrictMode mounts the provider twice in development: one probe, no leaked listener (MF7, MG8).
- The error screen has the foot's Motion button, like About.

## Tests whose pinned wording or path changes

The foot gains one button, `Motion: Still` in the default run (Playwright asks for reduced motion, so the level is `still`). Its place is fixed by decision 16: last of the foot's links, after "Blank sheet to print", before the demonstration line. Read from the files on 2026-12-06: the Tab walks that stop at "About and limits" (`record-what-happened.spec.ts` line 154, `enter-balances.spec.ts` line 257, `enter-costs.spec.ts` line 588), the walk that stops at "Blank sheet to print" (`paper-return.spec.ts` line 178, so its three lists near lines 935 to 962 are unchanged), the loop in `e2e/support/a11y-states.ts` line 132 and S21's nine stops all stop before the new button. `walkStops` in `e2e/support/keyboard.ts` ends at the last link or button of the foot, so every row that compares it with `domStops` stays equal by itself. Rows that pin the foot or every button exactly change as follows. The builder runs the whole e2e suite and lists in Comments any further row that pins the foot; those rows are not money or paper oracles and change the same way.

| Test | Change |
|---|---|
| `scripts/css-order-motion.test.ts` CM1 | Rewritten to MX1 and MX2. CM2 is unchanged. Ticket 61's row MO1 requires "CM1 to CM4 unedited"; that conflicts with this rewrite and is for the coordinator (see "Contract with tickets 57 to 61") |
| `e2e/start.spec.ts` S12 (line 277, the error screen's buttons) | `toHaveText(['Go back to Start', 'Reload the page', 'About and limits', 'Motion: Still'])`. The error screen has no blank-sheet button, so the new one follows About |
| `e2e/start.spec.ts` S17 (line 349, every button on Start) | The list gains `'Motion: Still'` at the end, after `'Blank sheet to print'` |
| `e2e/frame-layout.spec.ts` FR4 (with work held) | The list becomes `['Nothing is saved. Reloading clears it.', 'About and limits', 'Clear my work', 'Blank sheet to print', 'Motion: Still', DEMONSTRATION]`. The first five share one row at 1280 (`boxes.slice(0, 5)`, the middles within 1 pixel), the demonstration line stays at the right edge (right side 1208) on its own row as today, and the heights of items 2 to 5 are at least 44. The phone assertion stands |
| `e2e/frame-layout.spec.ts` FR5 (a blank page) | The list becomes `['Nothing is saved. Reloading clears it.', 'About and limits', 'Blank sheet to print', 'Motion: Still', DEMONSTRATION]`. At 1280 the first four share one row and the demonstration line's right side is 1208; it may share that row or take its own, which is what ticket 56 recorded for Clear my work and what the builder measures and records. The "one row" assertion is replaced by those two |
| `e2e/accessibility.spec.ts` K1 (line 434) | The title and the list go from 31 stops to 32: `'Motion: Still'` follows `'Blank sheet to print'` as the last stop |
| `e2e/enter-layout.spec.ts` (the "with motion" block, line 363), `e2e/money-layout.spec.ts` (PL6, line 447), `e2e/start.spec.ts` (S25, line 616) | Each calls `pinMotion(page, 'full')` after the page loads. No expected value changes |
| `e2e/money-layout.spec.ts` PL5 and `e2e/enter-layout.spec.ts` EL9 (nothing moves under reduced motion) | Unchanged; they now also prove Still |
| `scripts/source-bans.test.ts`, `scripts/planted-violations.test.ts` | The B17 rows stay; new rows MX4, MX5 (stage 2) and MX8 (stage 3) are added |
| `scripts/no-model-sdk.test.ts` | Stage 3: `RUNTIME` and a dated comment (decision 13); A1 and A5 must still fail the planted rows of MX6 |
| `tokens.test.ts` | Rows for the three motion tokens |
| Dana and Renee's rows and the printed pages (invariant 4) | Not edited, and not affected. This is the only oracle this ticket guards; the foot rows above are layout rows, not oracles |

## Size and schedule risk

Size, my estimate and unverified: medium to large, one day of an agent's time in three stages. Stage 1 gets one independent review (tier 2). Stages 2 and 3 are tier 3: several reviewers and the owner's sign-off, because stage 2 changes the privacy lint rules (B17, `BANNED_GLOBALS`) and stage 3 changes the allowlist test and the import scan (spec: "A change to the allowlist test, the privacy lint rules, the privacy guard's checks or the policy is always a tier 3 ticket"). A tier 3 stage is not merged on a default; it waits for the owner's word (Questions 1 and 2). If that word has not come by the end of Wed Dec 9, the stage is held and the app ships at the stage before it. Today is Sun Dec 6. **The feature freeze is the end of Wed Dec 9; the project ends Fri Dec 11.** A stage that has not passed the full check (`vp run check`) and its review by the end of Wed Dec 9 is held until after Gate 3. Nothing in stages 1 or 2 changes what a screen looks like at Full, so a held stage 3 costs only the new motion.

**Stage 1: the level, the setting and the new gate (about 1.5 to 2 hours).**
- Files: `motion-level`, `motion-provider`, `motion-dialog`, `motion-words`, `frame.tsx`, `frame.module.css`, `shell.tsx`, `main.tsx`, `tokens.css`, the five stylesheets of today's motion and any other stylesheet that already holds motion (rewritten to the two-gate form so MX1 passes), `css-order-motion.test.ts`, `e2e/motion.spec.ts`, `e2e/support/motion.ts`, the three opt-in specs, and the foot rows S12, S17, FR4, FR5 and K1.
- It reads only the device's reduce-motion setting and the person's choice. It needs no `navigator`, so it needs none of Question 2, and it touches no privacy rule, the allowlist test or a dependency, so it is a tier 2 stage. The provider ends each level change by finishing running animations (decision 18). Its Automatic hint is M5a.
- Rows that must pass: ML1 to ML6, ML13 to ML18, MW1 to MW5 (MW5 for M5a), MX1 to MX2, MX7, MB1, MB7 (without `screen-in`), MB8, MB9, MB12, MB13, MB14, MB19 (the first two parts), MB20, and every existing row with the foot rows changed as listed. MX3 passes with no import of any library yet.
- If the work stops here: the app looks and moves exactly as today at Full, and Light is a short fade. A person has a Motion setting in the foot; the device's setting still wins; Automatic gives Full except when the device asks for less. The owner's request for detection is not yet met.

**Stage 2: the signals and the probe (about 1.5 hours).**
- Tier 3. Files: `device-signals` (with `readLive` and `onSignalsChange`), `frame-probe`, the allowed-files table in `source-bans.ts`, the lint override in `vite.config.ts`, planted-violation rows, `export-checks.ts` if the limit needs a raise, the dialog's reason lines, and M5b in place of M5a.
- Rows that must pass: ML7 to ML12, MF1 to MF8, MG1 to MG9, MW5 (for M5b), MX4, MX5, MB2 to MB6, MB10 (without `play`), MB19 (the probe part), MB18, and everything of stage 1.
- If the work stops here: Automatic adapts to the device and the connection on every browser that reports them, and to the frame rate on all of them. The owner's request is met for the screens as they are today. No new motion has been added yet.

**Stage 3: the new motion, screen by screen, and the library (about 2 to 3 hours).**
- Tier 3 for the last step only (the library changes the allowlist test and the import scan). Built in this order, each shippable alone: the screen change (every screen); the money picture's lead and fold; the guided start's steps (after ticket 54 stage 3); the dialogs' open (a dialog never animates out); the food route's dots; then, last, a new cost row and the week sheet's paper sections with `play()` and the library (decision 13). Until the library lands, `play()` calls `element.animate` and the two growths use it; the owner's word on Question 1 only decides whether `motion/mini` replaces that call.
- Files for the last step: `play.ts`, `package.json`, `pnpm-lock.yaml`, `docs/stack.md`, `scripts/no-model-sdk.test.ts`, `scripts/source-bans.ts` and its tests.
- Rows that must pass: MP1 to MP6, MB11, MB15, MB16, MB17, MB20, MB10 with the library, MX3, MX6, MX8, and everything of stages 1 and 2.
- If the work stops here: the owner's request is met in full for the screens that exist.

**Stage 4, only if time and only for what has landed: the other features.** Ticket 59 (landing), the helper, the credit section and the resume code render the three forms of the screen table. Each of those tickets carries its own Full, Light and Still rows (see "Contract with tickets 57 to 61"). This stage is the adapter for any that landed before this ticket's stage 1: stage 1 has already put their stylesheets in the two-gate form (MX1 forces it), and stage 4 supplies 59's `lighter` and `reducedMotion` inputs and adds the Light and Still forms of the others. If none landed first, this stage does not exist.

**Cut, if time runs out partway.** A cut is the coordinator's call. In order:
1. The library and `play()`: use the browser's own `element.animate` behind the same wrapper, or drop imperative motion. Saves about 3.3 KB and the owner's dependency question.
2. The food route's dots and the Start door picture's ink-in.
3. The new cost row's growth and the week sheet's paper growth.
4. The guided start's slide (it waits for ticket 54 anyway).
5. The lead's staggered entry.

Never cut: the reduce-motion setting always winning and read live (ML2, MB8); the money rows (MB11); the privacy rows (MB9, MB10); MX4 and MX5 (the narrow `navigator` table); the Still level doing nothing at all (MB1, MB16); and the foot button reaching everyone (MB12).

Risks. The probe's thresholds are unmeasured on a real low-end phone and may need to move; each is one constant. MB6 depends on CPU throttling in Chromium and may be unstable; MF rows carry the logic if it is dropped. The foot is crowded, and the extra button may put the demonstration line on its own row on a blank page at 1280 (FR5's new rows pin what is measured; Question 3). The first-load room is about 3,000 bytes before this ticket and the limit may need the raise of decision 14 in stage 1. The tickets editing the same CSS files (ticket 54 stage 3 in the guided start's files; any of 57 to 61 that land first) need a merge on the day.

## Acceptance

A box is ticked only with a test that ran and passed. The builder starts a row by seeing it fail.

- [ ] The level is `still`, `light` or `full`, chosen by `chooseLevel` from the device's reduce-motion setting, Save-Data, the connection type, memory, cores and the frame probe, with the person's choice beating every hint and the device's setting beating the person's choice. Rows ML1 to ML14.
- [ ] `allowsHeavy` is true only at Full with Save-Data off and a connection that is not `slow-2g`, `2g` or `3g`, and the hook exposes it as the one derived boolean a feature reads before fetching a moving picture. Rows ML15 to ML18, MG7.
- [ ] The frame probe measures a median gap, drops start-up frames, handles a hidden tab, runs at most twice and leaves nothing running. Rows MF1 to MF8.
- [ ] Reading the device is held to three properties of `navigator`, in one file, by a table the ban scan enforces; the pure functions take their source with no default, and two live wrappers are the only code that touches `navigator`; the raw values never leave `src/ui/motion/`. Rows MG1 to MG9, MX4, MX5.
- [ ] All motion CSS under `src/`, in this ticket's stylesheets and in any that landed before it, is under both gates, and Light uses only short opacity and colour changes. A change of level finishes running animations at once and replays nothing on a screen in view. Rows MX1, MX2, MB7, MB16, MB19.
- [ ] Reduce-motion always wins, live, and the setting says so. Rows ML2, MB1, MB8.
- [ ] The Motion setting is reachable from every screen and the error screen, works by keyboard, passes axe, has 44 by 44 targets and returns focus. Row MB12.
- [ ] The setting lives in memory only: nothing in storage, the address, the title, a request or the printed page, and a reload puts it back to Automatic. Rows MB9, MB10, MB13.
- [ ] Every screen of the screen table has its Full, Light and Still behaviour; no money figure counts or moves; focus and state never wait for an animation; no dialog animates out. Rows MB11, MB15, MB16, MB17, MB20.
- [ ] Every new string is in the Strings table word for word and passes the banned phrases, and Automatic's hint claims only what the build reads (M5a in stage 1, M5b from stage 2). Rows MW1 to MW5.
- [ ] The library, if added, is `motion` at the exact version `15.0.1`, listed in the allowlist test's `RUNTIME`, imported only by `src/ui/motion/play.ts` through the allowed-packages table, with planted imports elsewhere failing; the first load stays within the recorded limit, and no `style` attribute or `<style>` element appears. Rows MX3, MX6, MX7, MX8, MP1 to MP6, MB10.
- [ ] No Dana or Renee figure and no printed page changes (invariant 4). The only expected values edited are the foot rows named in "Tests whose pinned wording or path changes": S12, S17, FR4, FR5 and K1.
- [ ] `CONTEXT.md` has the Motion level term and decision row.
- [ ] Stages 2 and 3 have the tier 3 review and the owner's sign-off recorded in Comments before they merge.
- [ ] `vp run check` exits 0 on the final tree of each stage, and each raise of the first-load limit is recorded in Comments.

## Not in this ticket

- The landing page's own scenes, assets and rows (ticket 59), the helper, the credit and identity section and the resume code. This ticket gives them the hook and the contract below, and adapts those that landed first.
- Generated images and video themselves.
- Saving the choice anywhere. Accounts and a stored profile are later (the spec's "after the capstone").
- A continuing watch on frame rate during use (for example the `long-animation-frame` observer, which is not in every browser), and raising the level back up when the device recovers.
- A "Reduce data" mode that changes anything but motion and moving pictures. `prefers-reduced-data` is not read, because no browser ships it.
- Motion for print, and any change to the printed sheet.
- Counting-up figures, parallax, looping decoration and sound.
- GSAP and three.js. Neither is chosen by this ticket (decision 13). Ticket 59 names GSAP in its own ticket and its own row of the allowed-packages table. three.js stays for a feature that needs it and its own ticket, with its size named then.
- Changing a Dana or Renee fixture, the PRD, or `DESIGN.md`.

## Questions for the owner

Stage 1 needs no answer. Questions 1 and 2 are tier 3 decisions: each blocks its stage until the owner signs off in the building session, because an earlier approval does not carry over. The rest have defaults.

1. **Add the Motion library in stage 3? Blocks the library step of stage 3 until you sign off.** `motion` at the exact version 15.0.1, MIT, only `animate` from `motion/mini`, about 3.3 KB gzipped, behind one wrapper. Adding it edits the allowlist test (`RUNTIME`) and the import scan, which the spec makes tier 3. **Default: yes, and ask in the session that builds stage 3.** The other choice is the browser's own `element.animate`, 0 KB, with the same wrapper, no spring easing and no change to the allowlist test. The rest of stage 3 does not wait.
2. **Allow the narrow `navigator` exception** (one file, three properties, a table for the next feature to add a row to)? **Blocks stage 2 until you sign off.** It changes the privacy lint rules (B17 and `BANNED_GLOBALS`), which the spec makes tier 3 and not a default. **Recommendation: yes.** Without it, stage 2 shrinks to the reduce-motion setting plus the frame probe, which is all Safari on iPhone gives anyway, and Chromium's Save-Data, connection and memory hints are lost. The app ships at stage 1 meanwhile.
3. **Where does the Motion setting live?** **Default: a button in the foot, `Motion: Light`, last of the foot's links, and the same button on the landing page.** On a blank page at 1280 it may put the demonstration line on its own row; FR5 pins what is measured. The other choice is a line inside "About and limits", which keeps the foot as it is but hides the setting.
4. **Should a slow connection lower plain CSS fades?** **Default: yes, one concept, as you asked** ("detect connections strengh and device ... and reduce motion"). A fade costs no bytes, so the strict reading is that only moving pictures need the connection signal (decision 5 already keeps those off). Say if you would rather a slow connection only keep video off.
5. **Should Automatic ever choose Still on its own?** **Default: yes, only when the probe's median gap is over 45 ms** (under about 22 frames a second). Otherwise Automatic's lowest level is Light and Still is only a choice or the device's setting.
6. **The probe's cut-offs (22 ms and 45 ms) and the 2-or-less memory and core rules** are my first guesses. **Default: ship them, and the owner or a helper tries the build on the weakest phone available before Gate 3**; each is one constant to move.
7. **The first-load limit up to 240,000 bytes for this ticket.** **Default: yes, on your standing word** that the limit may be raised in small steps, each recorded.
8. **Is the landing page allowed to fetch video at Full only?** **Default: yes** (decision 5): never at Light or Still, never on Save-Data or `3g` or slower, even if Full is chosen. The hook's `heavyAllowed` carries this. This sets 59's rows.
9. **Should a dialog ever animate out?** **Default: no** (decision 11). A fade before `close()` keeps the dialog in the accessibility tree and delays focus returning to the button. Say if you want it anyway; it costs a held `cancel` event and the focus rule would need a row.

## Proposed changes to CONTEXT.md

Proposed, not made. The coordinator edits them.

- Domain terms: `Motion level | One of Full, Light or Still. Chosen in the browser from the device's reduce-motion setting (which always wins), Save-Data, the connection type, memory, cores and a short frame-rate probe, or by the person. Held in memory only; never sent`.
- Key decisions: `Motion adapts in the browser and the person can set it. The reduce-motion setting always wins; Full is the only level that fetches a moving picture, and not on a slow or Save-Data connection; no money figure ever animates; the setting is in memory and a reload resets it | The owner asked to animate everything that has a purpose and to detect connection and device to reduce motion | 2026-12-06`.
- Stack: when stage 3 lands, `Motion (animate from motion/mini)` is recorded in `docs/stack.md` with the date read, and the `navigator` exception table is named under the privacy bans.

## Contract with tickets 57 to 61

Tickets 57 to 61 are written and marked ready, and some of what they say conflicts with this ticket. The coordinator reconciles them before any is claimed. Nothing below edits those tickets; this ticket records what this ticket supplies and what must change on their side. Where a ticket lands before this one, stage 1 rewrites its motion CSS (the first row).

| Ticket | What they say | What this ticket does, and what the coordinator must amend |
|---|---|---|
| 57, 58, 59, 60 (motion CSS) | 58 (`58-wren-helper.md`, "Motion is already gated" and decision 19) and 57 (decision 14) write motion "inside `@media (prefers-reduced-motion: no-preference)`"; 59 writes its CSS "inside the no-preference query" and the gate's CSS the same way | MX1 requires both gates (the media query and a `:root[data-motion=...]` selector). A stylesheet with the media query alone fails MX1 the moment stage 1 lands. If any landed first, stage 1 rewrites it. If not, the coordinator amends each ticket to write the two-gate form of decision 9 and to have its screen's Light and Still forms (the screen table's rows) |
| 59 (landing) | GSAP and ScrollTrigger in a lazy motion chunk, 80,000 bytes at most; says "Motion (motion.dev), not here" | Decision 12 and MX3 allow a library named in a ticket's own row of the allowed-packages table with the owner's word for the dependency. 59 adds its GSAP row. Decision 13's recommendation that 59 use Motion instead is not binding; GSAP stays 59's decision. 59's lazy chunk is a request after the first load, which MB10 forbids for the app's own screens; the landing's own privacy rows decide it, and the coordinator should read that decision against MB10 |
| 59 (landing) | `landingLevel({ reducedMotion, stillsOnly, lighter })`, `lighter` is `false` until this ticket; "does not edit this function"; its own "Stills only" button | **This ticket supplies the two inputs, in stage 4, and does not edit `landingLevel`:** `reducedMotion` becomes `level === 'still'` (so the device's setting, a choice of Still and a probe verdict of very slow all give the still page) and `lighter` becomes `level === 'light'`. 59 also gets `heavyAllowed` for video. The landing's "Stills only" and the Motion button of decision 16 both stay, side by side; "Stills only" is the landing's own, the Motion button is the app's. 59's rule that the level only goes down within a visit (its LB12) stays the landing's own and is stricter than this ticket's |
| 61 (UI audit) | Row MO1 requires "CM1 to CM4 unedited and passing" | This ticket rewrites CM1 into MX1 and MX2. The coordinator amends MO1 to "CM2 to CM4 unedited; MX1 and MX2 passing". 61's rows MO4, MO6, MO7 append after CM4 and are unaffected |
| 57, 58, 59, 60, 61 (every one that adds motion) | Each says it adds motion and reads or ignores the level | Each carries its own Full, Light and Still rows tested with `pinMotion`: Still shows the whole screen with no animation and nothing waits on one; Light has no moving picture and nothing past a 150 ms fade; Full may fetch a moving picture only when `heavyAllowed` is true; reduce-motion beats a choice of Full; the page works with no script. 59 must also widen the content security policy for any image or media it loads (`default-src 'none'` allows none today), which is its own policy decision |

The helper (58) is a floating panel and a spotlight; its Full, Light and Still forms are in the screen table. The credit section (57) and the resume code (60) say CSS only; their forms are in the table too.

## For the tickets after this one

- **Tickets 34 and 35 (the acceptance walk and Gate 3)** gain a short step: try the build with the Motion setting at each level on the weakest phone available, and read the dialog's reason line.
- **Ticket 31's audit** covers the dialog and the foot button.

## Comments

- Written 2026-12-06 by a delegate of the coordinator, from the owner's words of the same day, the spec's two entries of 2026-12-06, the code as it stands in the working tree (`second-build`, with ticket 54 stage 3 uncommitted in `guided-*`), and the sources named in the signals table. Stage 1 is built (see its note below); stages 2 and 3 are not.
- Not read, and listed so nobody assumes it: which of `effectiveType` and `saveData` each Chromium version provides (caniuse says "partial" without saying); the exact clamp of `hardwareConcurrency` in Safari (two sources disagree); whether a battery-saver mode on iPhone shows as 30 frames a second; Motion mini's exact easing and sequencing features; GSAP core's current size.
- Reviewed 2026-12-06 by a zero-context spec reviewer against the rule files, the spec and the code. Changed in response (the review text ended during finding 11, so findings 12 onward, if any, were not received and are not answered here; send the ticket back for a second review):
  1. Verify is now 3. Stage 1 is tier 2; stages 2 and 3 are tier 3 and wait for the owner's sign-off. Questions 1 and 2 now block their stage. A new row in "Where this meets the rules" quotes the spec line.
  2. Stage 3's target files now include `scripts/no-model-sdk.test.ts` (`RUNTIME`, a dated comment, the exact version `15.0.1` for A5) and the import scan's allowed-packages table (a bare import under `src/ui/` outside `UI_PACKAGES` is I4 and I5). Rows MX6 and MX8 plant `motion/mini` elsewhere, a `^` version and a second runtime package.
  3. The foot button's place is fixed (last of the foot's links). S12, S17, FR4, FR5 and K1 are listed with new expected values. The paper-return, record, enter-balances and enter-costs walks stop before the new button, so they are unchanged (read from the files). `smoke.spec.ts` has no foot list and is dropped. The "no expected value changes" claim now covers the Dana and Renee figures and the printed pages only. MB14 no longer accepts a wrap by default.
  4. The new "Contract with tickets 57 to 61" section records the conflicts: the two-gate CSS (stage 1 rewrites any landed stylesheet), 59's GSAP (decision 12 and MX3 now allow a library named in a ticket's own table row), 59's `lighter` and `reducedMotion` (this ticket supplies them in stage 4 and does not edit `landingLevel`), and 61's MO1 against the rewritten CM1 (the coordinator amends MO1). The ticket does not edit those tickets.
  5. The hook now exposes `heavyAllowed` (decision 5, `allowsHeavy`, rows ML15 to ML18, MG7), listed with `setChoice`.
  6. `device-signals.ts` exports pure injected functions with no default argument and two live wrappers, `readLive()` and `onSignalsChange()`. The provider calls only those, waits for `load` with `document.readyState` and a bare `addEventListener`, and a local `declare global` types the two properties `lib.dom` lacks. Row MG9 added.
  7. The init script for MB2 to MB5 also stubs `requestAnimationFrame` (decision 15). Only MB6 uses the real probe.
  8. Decision 18: the provider finishes every animation after a level change. Rows MB19 and a rewritten MB7, which reads the animations on a fresh screen after each choice.
  9. MB7's `screen-in` clause moved to MB15, which is stage 3.
  10. Stage 1's Automatic hint is M5a and claims only the device setting; M5b is from stage 2 and says "may". Row MW5 pins which one a stage shows.
  11. Decision 11 now has no exit animation, dialogs included. The screen table, the cut list and rows MB12 and MB20 follow, and `play()`'s callers are now the two measured-height growths. Question 9 records the choice.
- Not changed, and why: the first-load budget and the 240,000 limit stand as written (stage 1 and 2 add no library). The probe's constants stand as the coordinator's first guess. GSAP versus Motion for the landing stays ticket 59's decision.
- Answers, 2026-12-06. The owner's word, 2026-12-06, on leaving: "go with your suggested answers, if there is something that i didn't like or needs to change we'll discuss it then. just carry on." Questions 3 to 9 take their defaults (3 a "Motion" button last in the foot and on the landing page; 4 a slow connection lowers fades too; 5 Still only below about 22 frames a second; 6 ship the first cut-offs and try the build on the weakest phone available; 7 the limit up to 240,000 on the owner's standing word; 8 video at Full only; 9 dialogs do not animate out). **Questions 1 and 2 are held for the owner**: adding Motion edits the allowlist test and the import scan, and the `navigator` exception loosens the privacy lint rules; the coordinator told the owner that no privacy rule changes without them. Stage 1 (the motion levels from the device's reduced-motion setting and the person's choice, in memory only) goes ahead; stage 2's signals and stage 3's library step wait for their answers.
- Stage 1 built and checked, 2026-12-06 (the level, the Motion setting and the two-gate rule; no `navigator` signal, no probe and no library). Reviewed by a workflow (three lenses, a skeptic per lens, two fix rounds); the builder's own final report was lost to a server error, and the reviews ran on its tree. Of 10 findings, 9 were confirmed; the code ones were fixed (among them PL7 now pins Full, MX2 treats a Light transition with no property as "all", the disabled level labels are told apart, the status box has its gap, and the dialog's scrolling body is a tab stop as About's is), and the rest were this record.
  - Files: new `src/ui/motion/` (`motion-level.ts` and its test, `motion-provider.tsx`, `motion-dialog.tsx` and its CSS module, `motion-words.ts` and its test, `reduce-setting.ts`), `src/ui/shell/modal-dialog.ts`, `e2e/motion.spec.ts`, `e2e/support/motion.ts`; edited `src/main.tsx`, `src/ui/shell/frame.tsx`, `src/ui/styles/tokens.css` and its test, `scripts/css-order-motion.test.ts`, `vite.config.ts` (the tab-stop allow-list), `CONTEXT.md`. Stylesheets moved to the two-gate form: `flash`, `calendar`, `tray`, `start` and `routes`. Tests changed: K1, S12, S17, S25, FR4, FR5, EL10, PL6, PL7.
  - First load: 229,632 of 230,000 bytes, no raise. The next stage that adds code needs the first raise.
  - Foot boxes at 1280 (MB14, FR4, FR5): on a blank page, About, Blank sheet and Motion share one 44 pixel row (Motion ends at x 748.5) and the demonstration line takes its own row with its right side at 1208; with work held, About, Clear my work, Blank sheet and Motion share the row (Motion ends at 872.7) and the demonstration line again takes its own row.
  - MB20 is built in its closing parts only (About and Motion close at once at Full and Light); the opening fade comes with stage 3. MB12 samples Start, guided step 1, Enter, the picture and the error screen. The easing token is deferred to stage 3.
  - For the owner's read: the usable total still flashes at Full and Light, which is the motion the app had; `CONTEXT.md` already says a changed value only flashes its opacity and no money figure counts, rolls or slides.
  - Stages 2 and 3's library step wait for the owner's answers to Questions 1 and 2.
- **Questions 1 and 2 answered, 2026-12-08.** The owner, in the conversation: Question 1, the browser's own animation (`element.animate`), no Motion library, so the allowlist test and the import scan are not touched; Question 2, yes to the narrow `navigator` exception (one file, `connection`, `deviceMemory` and `hardwareConcurrency`, a table for later rows). Stage 2 is tier 3: built on `second-build`, reviewed by several reviewers, and merged to `main` only after the owner signs off.
