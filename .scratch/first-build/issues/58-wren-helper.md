# 58: Wren, the helper in the corner

**What to build:** A small helper named Wren, a drawn wren, sits in the bottom corner of every screen of the site. A tap opens a panel. The person picks a question or types their own, and Wren answers in a few written lines. When the thing asked about is on the screen, a "Show me" button dims the rest of the page for a few seconds and rings that thing (the spotlight). Beside the hardest words (Day 1, plan end, card access, can be paid by, short, usable, not an all-clear) a small "?" opens Wren on that word. Wren can explain a word, point to a thing on this screen, or take the person to another screen and point there.

Wren is scripted, not AI ("Scripted now, AI later"). It matches what a person types or picks against answers that are written ahead of time and live in the code. It runs only in the browser. Nothing typed leaves the page, enters the address, the history state or storage, and a reload clears it. A question about money owed, fines, court, eligibility, approval or fraud gets a plain "I do not have a written answer" and where to look, never a guess. Wren is not on the printed paper, is not drawn while the landing page is open, and its avatar is an original SVG drawing with six poses, with no image file.

**Built in seven stages (A1, A2, B, C, D, E, F). A1, A2 and B are the commitment for the freeze; C to F are optional and can be held.** See Size and schedule risk. The optional AI mode is a separate later ticket and is not in this one.

**Blocked by:** 56

**Status:** ready-for-agent

**Phase:** 3

**Verify:** 2

**Decision references:** The owner's words of 2026-12-06 in the spec's Revised Plan: "go with the critic's picks", which picked "**Helper: direction A, Wren, a companion in the corner**, on every screen of the app (not on the printed paper, and not over the landing page's acts), with direction C's small "?" beside the hardest words opening Wren on that word. Each screen gets its own written answers and spotlight targets." And, asked as a new feature: "a helper with a custom avatar that answers questions about the app and points to things, highlighting them on the page and dimming the rest ("Scripted now, AI later": scripted and in the browser first; an optional AI mode is a later ticket that needs its own decision under product invariant 6)". On libraries: "assets and libraries.. you can bring this into the app itself too." On schedule: "move the freeze, i think we can do this", the freeze at the end of Wed Dec 9 and the project's end on Fri Dec 11. The prototypes and the critic's ranking: `.scratch/first-build/team/prototypes/2026-12-06/helper/compare.html`, `A/NOTES.md`, `A/index.html`, `C/NOTES.md`. Product invariants 1, 5, 6, 7 and 8; authored-content rules 2, 6 and 7. `CONTEXT.md` (Stack: no backend, no storage, no AI). Tickets 55 and 56 (the look is the mockup's; `DESIGN.md` no longer governs). Ticket 57 (the credit section, written, not built) supplies the credit words and the two credit screens for stage F, and ticket 59 (the landing page, written, not built) supplies `useLandingOpen()`.

## What the coordinator's readers found

- **The shell has one place for a corner control.** `src/ui/shell/frame.tsx` renders the top bar, `main`, the foot and the About dialog for every screen and for the error screen. There is no floating control today. `data-` attributes exist only as markers for tests and fitting (`data-fit`, `data-cell-date`, `data-desk`, `data-sheet-strip`), and there is no inline style prop in `src`.
- **About is the browser's own modal dialog** (`src/ui/screens/about/about.tsx`, `showModal()`). A modal dialog makes everything outside it inert. A Wren that sits outside the dialog cannot be pressed while About is open, so Wren must be drawn inside the dialog while it is open.
- **The security policy forbids inline style in the built HTML.** `public/vercel.json` sets `style-src 'self'`, and `scripts/export-checks.ts` fails the build on a `<style>` element, a `style` attribute or a stylesheet `url(`. A style set through the element's style object is not an inline style attribute, and the built site already does it: `calendar.tsx` sets `--i` with `element.style.setProperty` (ticket 55). So the pattern passes the policy in the browsers the specs run, but the spotlight's use of it is new. Stage B proves it (row SP15).
- **First load is counted in gzip bytes and the limit is 230,000** (`scripts/export-checks.ts`). A built `out/` folder in the checkout, dated 2026-12-06 21:17 and possibly stale, gzips to 17,874 bytes of CSS, 209,159 of script and 677 of HTML, 227,710 in all. That leaves about 2,300 bytes, so Wren cannot fit without a raise (decision 20). Ticket 57 raises the limit to 250,000 in its own stage 1, and tickets 59 and 60 (two libraries) draw on the same room. Ticket 54's stage 2 note records 224,770 of 225,000, so the number moves with every ticket.
- **"Nothing is requested after the first load"** is a stated property of the build (`docs/stack.md`, Navigation). The privacy guard aborts every request to another origin and watches the address, history state, storage, title, `window.name` and the page's text for the seeds (`e2e/privacy-guard.ts`).
- **The memory holds typed work in "holders".** `src/ui/shell/memory.tsx` says a ticket that adds a holder adds one member to `WorkHolders` and one line to `dropWork`. `useLeaveRules` arms the browser's leave prompt from the session alone, so a holder does not arm it.
- **Screens.** The registry in `src/ui/shell/screens.ts` holds 15 screens: `start`, `enter`, `guided`, `routes`, `food`, `week-sheet`, `sheet` (preview), `copy`, `examples`, `picture`, `update`, `record`, `request`, `continue`, `clear`. `card-bill`, `card-guide` and `bank` are in `SCREEN_IDS` but not registered, and their Start doors are not shown. Every screen draws its h1 through `ScreenHeading`. `screens[id].title` is each screen's name. `canShow(memory)` says whether a screen can open now (the picture, the week sheet and Update need a session that forecasts).
- **Motion is already gated.** Every animation in `src/ui` sits inside `@media (prefers-reduced-motion: no-preference)` (`flash.module.css`, `calendar.module.css`, `tray.module.css`, `start.module.css`, `routes.module.css`). Tokens are in `src/ui/styles/tokens.css` (`--paper`, `--card`, `--ink`, `--pencil`, `--primary`, `--focus`, `--backdrop`, `--control: 2.75rem`).
- **Many specs walk Tab to the end of a screen** (`enter-mockup`, `guided-layout`, `guided-start`, `money-calendar`, `paper-return`, `record-what-happened`, `timing-journey`, `start`, `week-sheet`, `update-from-today`, `food-california`, `food-entry-only`, `monthly-bills`, and `e2e/support/keyboard.ts`). A new last tab stop changes any pinned stop list.
- **The prototypes put the person's own numbers in the answers** ("Fri Dec 11, Day 11, $7 short"). Those were Dana's, written by hand. The real app must not do that (decision 7).
- **The banned-phrase guard** is `findBannedPhrases` in `src/packages/content/banned-phrases.ts` (B01 to B13). Each screen's words file has a test that runs it over every string (`guided-form.test.ts` QW2 is the pattern). B10 bans "all-clear", "safe" and "covered" unless a negation stands ahead of them in the sentence.
- **Today's screens say what each answer below may name.** The answers restate lines these screens already show (`guided-words.ts`, `words.ts` `planEndWords`, `update-words.ts`, `record-words.ts`, `continue-words.ts`, `timing-request.ts`, `strings.ts` `chooserIntro`, `handoffLines` and `agencyLine`, `about.tsx`, `clear.tsx`, `copy.tsx`, `preview.tsx`). Where an answer adds anything, it is marked.

## Coordinator's decisions

Each is the coordinator's, by recommendation, for the owner's read at Gate 3. The owner's words above decide the direction (A, plus C's "?"); everything below is how.

1. **Wren is one component set in one new folder, `src/ui/wren/`.** It is mounted once by `Frame`, so no screen has to mount it. The folder is new because the helper spans every screen and owns its own words, matcher, targets and styles. The matcher, the answers, the target list and the holder are plain TypeScript with no React and no CSS import (as `tabs.ts` is), so a unit test can reach them. Rejected: a helper in each screen's folder, which scatters one feature across 15.
2. **Scripted, with no model and no network.** `answerFor(text, screen)` returns an entry id or "none". Nothing else decides what Wren says. A later AI mode would only have to choose an entry id or return "none", which is why the data is a list of entries. The code adds no dependency, no model SDK and no AI client (invariant 6). The word "AI" appears in the code only in the strings W-U3, W01 and W-U20 that say Wren is not one, and in W01's keywords.
3. **An answer is a record: `{ id, screens, chip, answer[], callout?, target?, term?, keywords[], names[] }`.** `screens` is a list of screen ids or "any". `chip` is the question a person can tap. `answer` is one to three short lines. `callout` is the one line shown beside the ring. `target` is a target id, or a map from screen id to target id when the thing has a different place on each screen. `term` is set on the entries a "?" and the "Words on this screen" chips open. `keywords` are the phrases matched. `names` lists the labels the answer mentions, so a test can check each is on the screen. Ids are closed: a test fails when an entry names a target or a screen that is not in the closed lists.
4. **Matching is the prototype's rules, kept small.** Lower-case the text, drop an apostrophe, split on anything that is not a letter or digit, and stem a word of five or more letters by dropping `ing`, `ed`, `es` or `s`. **Phrase matching runs on the full stemmed tokens, stop words included**, as the prototype does (`A/index.html`, lines 599 to 611), so a phrase made of stop words ("who are you", "what is this", "am i fine", "what do i do", "are you ai") matches whole. A keyword phrase with no tokens is skipped and scores 0, so an empty phrase can never match every text. **Only the word bag and the chip words drop the stop words** (the prototype's list). An entry's score is 3 plus the phrase's length in words for each keyword phrase found whole in the text, plus 1 for each distinct significant word the text shares with the entry's keywords, plus 0.5 for each significant word of the chip question the text holds. An entry on the current screen gets +1.5 and an "any" entry +0.5, but only when the score is already above 0. The best entry answers when its score is at least 3. A second entry within 70 percent of the best and at least 3 is offered once as "Did you mean: …". A tie goes to the current screen, then "any", then the lower id. No library. About 40 lines.
5. **The guard comes first and is not a score, and an exact site label is mapped before it.** If the whole text, normalised as in decision 4, equals a label the site itself shows, the mapped entry answers and the guard does not run. The map is closed and per screen (`SITE_LABELS` in `match.ts`): `payments i owe` on `guided` gives W15; `costs i still owe`, `costs my sheet says are still owed` and `still owed day` on `continue` give W50; `fraud alert` on `credit` and `credit-route` gives W66 (stage F). The builder greps `src/ui` for any other label that holds a guard word and adds it, or records in Comments why not (`Owed later`, a heading on the money picture, has no entry and is left to the guard). A label inside a longer sentence is not mapped, so `payments i owe now` reaches the guard. Otherwise, before matching, the text is read for out-of-scope words. A hit returns the matching refusal (OO1 to OO4) and nothing else: no entry, no button, no spotlight. The words are, as whole words or word starts, any case: `owe`, `owed`, `owes`, `owing`, `debt…`, `court…`, `lawyer…`, `attorney…`, `restitution`, `parole`, `probation`, `approv…`, `eligib…`, `qualif…`, `scam…`, `fraud…`, `sue`, `sued`, `suing`, `judgment`, `garnish…`, `identity theft`, `fines`, and `fine` only after "the", "my", "a", "any", "pay" or "paying". "Am I fine" is not a hit, so it reaches the not-an-all-clear answer. The guard does not run on a chip or a "?", which are fixed entries. The refusal never repeats the person's words. This is the critic's guard in the prototype, widened to the six topics the owner named.
6. **Answers never carry the person's numbers, and callouts are fixed lines.** An answer says what a thing is and where it is, never the date, amount or count the person's own page shows. The ring and the page show the value. This keeps every figure from one source and keeps Wren from stating money (invariant 1) or a date (invariant 9) it did not compute. A test rejects `$` and every digit except "Day 1", "180" and "14", which are plan rules the screens already state.
7. **Wren states no fee, deadline, channel, office, phone number or agency's rule.** It restates lines the screens already show, in plainer order, and points. The one place it names who decides is OO2 and W56, which both carry `agencyLine` word for word ("The agency decides eligibility and timing. This site does not."). Credit definitions are read from ticket 57's reader view, and only when that view is `ready` (decision 21). Authored-content rule 2 holds.
8. **State is one holder in memory, and typed text lives only there.** `WorkHolders` gains `wren` and `dropWork` empties it, so Clear my work, a leave and a restored page drop it. The holder keeps: whether the panel is open, the log (the person's typed or tapped questions and Wren's answers as entry ids), and one pending hop. The log holds at most 12 turns. **The log is emptied on every screen change**, except that one "Take me to X and show me" carries its single answer across. This keeps what a person typed to the screen they typed it on, and keeps the panel from growing over a visit. Rejected: one log for the whole visit, which keeps typed text longer than it is useful. The holder does not arm the browser's leave prompt (only the session does).
9. **The panel is a non-modal dialog.** It opens from the dock with focus on its heading ("Wren", `tabindex="-1"`), so a screen reader hears the panel before any button and a phone keyboard does not open. It never opens by itself. Escape, or the close button, closes it and returns focus to the dock, or to the "?" that opened it. It does not trap focus, because the person may want the page behind it. Its log is `role="log"` with `aria-live="polite"`. Its box is "Ask Wren a question about this screen".
10. **The spotlight is a veil, a ring and a card, for six seconds.** The veil is a full-viewport layer that takes the click. The ring is a box of the target's size plus 8 pixels with a 4 pixel pencil-red outline and a large soft shadow that dims the rest. The card holds the avatar pointing, the callout line, "Got it", "Keep it lit", and the line "The dimming ends in a few seconds. Esc ends it." Focus moves to "Got it", which is described by the callout. **The timer pauses while the pointer is over the card, and on a focus the person moves: the first focus, which the code puts on "Got it", does not pause it, and a later focus change inside the card (a Tab to "Keep it lit") does.** A card left alone ends by itself after six seconds (row SP3). "Keep it lit" stops the timer. Escape, "Got it", a click on the veil, a change of screen or the target leaving the page ends it, and then the panel reopens with focus on the button pressed. **A click on the veil ends the spotlight and does nothing else**, so the dim can never press a button underneath it. The ring and the card follow the target (the target's box is read each animation frame while the spotlight runs, and the frame loop stops with it). **The target is scrolled into view with a fixed 16 pixel margin from the window's edge.** The shell has no sticky or fixed bar to allow for; the only sticky rule is the side column of `parts/side-grid.module.css`, and a target in it is followed by the frame loop like any other. The scroll is smooth only when motion is allowed. The card sits below the ring, else above it, else at the bottom of the screen.
11. **Positions are set through the element's style object, never an attribute.** `style.setProperty('--wren-x', …)` on the ring, and the same for its size and the card's place, with the rules in the stylesheet. No `setAttribute('style')`, no `cssText`, no React `style` prop that writes an attribute. Row SP15 loads the built page under the policy and fails on any security-policy violation.
12. **Targets are marked with `data-help="<id>"`.** The id list is closed (`targets.ts`, the Target ids table). A target counts only when its element is in the page, has a size above zero and is not hidden. An answer whose target is absent has no "Show me", and its text still answers. Some targets exist only in some states (the ring's what-if, the Update screen's extend choice); the list marks each as `always` or `when …` so the browser sweep knows. **Where a thing repeats or is drawn twice, one element carries the id** (the placement rules after the Target ids table).
13. **Another screen is a hop, and only when that screen can open.** The matcher scores entries of every screen, and an entry from another screen answers when it wins. Its button reads "Take me to {screen title} and show me" and is offered only when `screens[to].canShow(memory)` holds. The screens have different gates: the picture, the week sheet and Update need a session that forecasts; the sheet preview and Copy by hand need a sheet subject; Food needs a place; Request needs a household payment's cost; the guided start opens only while the session is empty. Pressing the button uses the shell's own `navigate`, so history, focus and leave rules behave as for any move, then the spotlight runs on the new screen once the target is there. Wren sets no subject, so it never hops to a screen that needs one it cannot set (the credit route, decision 21). If the screen cannot open, the answer shows W-U15, a line that names no reason, because the gates differ, and no button. If the screen opens and the target is absent, Wren opens its panel on the new screen with the answer and no button.
14. **The "?" is a small button beside a hard word, from direction C.** It is a real `<button>` with a drawn disc and a 44 by 44 pixel hit area. It sits beside the label, legend or heading, never inside a `<label>` or a `<legend>`, so the name of the field or group is unchanged and a click on the label still focuses the field. Its name is the question ("What does Day 1 mean?"). Pressing it opens Wren with that term's answer at the top of the log, marked "Word", and focus on the panel heading. Closing returns focus to the "?". **Where a word repeats, only the first in document order has a mark**: several costs can be open at once on Enter, so "Can be paid by" has one mark, beside the first open cost, and the later open costs have none. The marks, at most six on a screen: Enter has four (Day 1, plan end, card access, can be paid by), the money picture has three (short, usable, not an all-clear), the guided start has one (Day 1). The credit section's words are placed in stage F.
15. **Where Wren is not.** Not on paper: every Wren element has the `screen-only` class, and the stylesheet hides it in print. Not on the error screen (`Frame` gets `error`): a fault must not carry a helper that may be what faulted, and Wren sits inside its own error boundary that draws nothing, so a Wren fault never replaces a screen. **Not while the landing page is open.** The shell's landing gate (ticket 59, `src/ui/shell/landing-gate.tsx`) exports `useLandingOpen()`, true until the landing ends. `Frame` reads it and the mount takes `wrenShown(screen, landingOpen, error)`, false while `landingOpen` is true, so the dock is not drawn at all while the gate scales the already-mounted app layer by `transform` (59, decision 18): a fixed dock inside a transformed layer would move with it, and a dock portaled to `body` would sit over the acts. Until ticket 59 has landed `Frame` passes `false`; whichever of 58 and 59 lands second wires the hook (stage F lists it). There is no `'landing'` screen id and no `landingEnded` flag. Inside the About dialog Wren is drawn inside the dialog, as the dialog's own control, with its own panel and spotlight in the dialog's top layer (decision 16).
16. **Wren in the About dialog.** While the dialog is open the dock, panel, veil, ring and card are drawn inside the `<dialog>`, not in the page behind it. The first Escape with Wren's panel open closes the panel and not the dialog (the dialog's `cancel` event is stopped while Wren's panel or spotlight is open); a second Escape closes About. If WebKit cannot hold the dialog open on the first Escape, the builder records it and the row accepts Escape closing both, with focus back on the control that opened About (row AB4).
17. **The dock.** A pill at the bottom right: the avatar and two lines, "Ask Wren" and "Stuck on this screen?". **Changed 2026-12-08 on the owner's word (ticket 61, stage 3a, D3):** at 640 pixels and narrower (`max-width: 40em`) the floating dock is not drawn; Ask Wren is a button in the top bar, after the screen tabs, with the visible words "Ask Wren" and the name "Ask Wren, stuck on this screen?"; it opens the same panel and takes focus back when the panel closes. Inside the About dialog the avatar-alone round dock stays, because the bar is inert there. Above 640 the pill is as it was. It keeps 16 pixels from the edges and the phone's safe area. It is the last tab stop in the document, after the foot, so each screen's own tab order is unchanged and a walk to the end gains one stop. `Frame` adds bottom space equal to the dock so the dock never covers the foot's links or a screen's last control. It is hidden while the panel is open (the panel takes its place) and while the spotlight runs.
18. **The avatar is original SVG, six poses, no image file.** A small round wren: tawny body, cream belly, a tail cocked up, one wing drawn as a folded sheet with a pencil-red fold line, and a dotted pencil-red thread off the tail that echoes the logo's paper trail. It is not a person, not a robot, and has no large eyes. The poses are `rest`, `listening`, `thinking`, `pointing`, `glad` and `unsure`, drawn by one function from a pose name, as the prototype does (`A/index.html`, `wren()`). Colours come from four new tokens in `tokens.css` (`--wren-body`, `--wren-belly`, `--wren-wing`, `--wren-beak`) and the existing `--ink` and `--pencil`, set by class, so the drawing carries no `style` attribute. It is decorative beside text (`aria-hidden`). The pose follows what Wren is doing: `rest` in the dock, `listening` with the panel open, `thinking` for 550 ms while it "looks" (0 ms when motion is reduced), `pointing` with a "Show me" answer and in the card, `glad` for about 2.5 seconds after a spotlight ends or after an answer with no target, `unsure` for "I do not have a written answer" and the refusals, then back to `listening`.
19. **Purposeful motion, from CSS and the Web Animations API, no library.** On first load of the page the dock hops in once (a short rise and settle). The eye blinks three times and stops (an animation that repeats forever would not stop for a reader). The head tilts when the panel opens and the wing extends when pointing. The ring grows from the target's centre in about 200 ms and pulses twice. Every motion is inside `@media (prefers-reduced-motion: no-preference)` and uses `transform` and `opacity` only. With reduced motion the dim, the ring and the card appear as stills, the scroll jumps, the thinking pause is 0, and nothing animates. The only frame loop runs while a spotlight runs. **No library is added.** GSAP and Motion were allowed by the owner, each to be named when added; neither is needed, and neither is added. Rejected: Motion for the spotlight, which costs bytes (decision 20) for what a transform and a class do.
20. **The first-load limit is the owner's, and it is never lowered.** Wren does not edit `FIRST_LOAD_LIMIT_BYTES` on its own. The spec's 2026-12-06 entry says the first-load budget "is revisited with" the libraries, and every earlier raise was "on the owner's word". **Before stage A2 starts, the coordinator has the owner's answer to Question 1** (how many bytes Wren may add). Stage A1 adds no bytes, because nothing imports it yet. The builder measures the size at the start of A2 and after each stage. **A raise only goes up:** if the measure is over the limit in force, the builder stops and records it, and with the owner's word the limit becomes the measure plus 1,500 bytes; if the measure is under the limit in force (ticket 57 sets 250,000 in its stage 1), nothing is edited. Each measure and each raise goes in the comments. The coordinator's estimate for all of Wren (code, the drawing, about 60 entries, the styles) is 18,000 to 24,000 bytes gzipped, unverified. Rejected: loading the answers in a second file on first use, which would put a request after the first load, would break the stated property that nothing is requested then, and would fail in the very moment a person with a weak connection first asks. The size is the owner's question 1.
21. **Credit and the landing gate are read, not guessed.** Both tickets are written and not built. Stage F adds Wren to ticket 57's two screens, `credit` (the question) and `credit-route`. **This ticket's stage F, not 57's builder, places the credit `data-help` ids and the six "?" marks** in 57's `credit.tsx`, `credit-route.tsx` and `glossary.tsx`; 57's own "Not in this ticket" gives them to the helper. The words are 57's glossary (G1 to G12): Credit bureau, Collection, Inquiry, Dispute, Freeze, Fraud alert. **A definition is shown only when `creditReader(today)` is `ready`** (authored-content rule 4: more than 30 days past its checked date the screen shows its warning in place of the details, and Wren must not state what the screen withholds). The definition is the record's own `meaning`, so the two cannot differ. When the reader is stale or withdrawn the answer is W-U21 and there is no mark and no target. The six word targets exist only on step 4 of the report route, when the reader is `ready`. Wren sets no subject, so it hops to `credit` only (for W67 and OO3), never to `credit-route`. Ticket 59's `useLandingOpen()` is read by `Frame` (decision 15). This ticket writes the chips (W61 to W67), the pointers, W-U21 and the after-stage-F text of OO1 and OO3; it writes no credit fact.
22. **Words.** Wren speaks in the first person ("I"), plainly, in short sentences. It says "this site", as the About text does, never "the app". It makes no claim to understand ("I know this site, and only this site"). It never says a person qualifies, is approved, is safe, or owes. It never tells anyone to acknowledge or pay a debt, and never tells anyone to follow the instructions of a sender or a collector. It says "I do not have a written answer" when it has none, and it points to where to look. The prototype's draft words were rewritten for these rules, and the strings below are the final words.

## Where this meets the rules

| Where | What could go wrong | How this ticket handles it |
|---|---|---|
| Invariant 5: nothing typed reaches a URL, request, log, analytics, error report or storage | A question box is a text field that people will type real things into | The text lives in the holder (memory) and the log only. The box is in a form with no action, no method and no field name, `autocomplete="off"`. No `fetch`, no storage call and no history write is added. The holder is dropped by Clear my work and by a leave. The hint W-U6 says what not to type. Rows PV1 to PV8 run the privacy guard with seeds typed into Wren |
| Invariant 6: no model SDK, AI client or credential | A helper looks like a chatbot | Scripted matcher, no dependency, no key. The panel says "Written answers, not AI" (W-U3). About says so (W-U20). The AI mode is a later ticket and is listed under Not in this ticket. Row SZ2 diffs `package.json` and the lockfile |
| Invariant 1: money is an Amount, unknown is never zero | An answer could state a figure or treat a blank as zero | Answers carry no figure (decision 6; row ST2). W14 says an unknown amount is never counted as zero, which is the rule |
| Invariant 7: external links go through the one link component | A pointer could be a link | Wren adds no link. It points to things on the page and to screens by the shell's `navigate` |
| Invariant 8: the product name is one value | "Wren" or the prototypes' wording could carry the working name | No string names the product. "Wren" is the helper's own name, not the product's. Row ST4 |
| Invariants 2, 3, 4, 9 and the oracles | A helper could change a figure | Wren reads no session value and dispatches no command. It changes no figure, no date and no sheet. Dana's and Renee's sheets are unchanged (row PR1) |
| Authored-content rule 2: never infer | An answer could state a fee, deadline, office or rule not on a page | Answers restate lines the screens already show (decision 7). Row ST5 rejects `$`, a phone-shaped number, a web address and the words fee, fees and deadline. Credit answers are read from 57's reader view when it is `ready` (decision 21) |
| Authored-content rule 4: stale content shows its warning in place of its details | A credit definition could be stated by Wren while 57's screen withholds it as stale | Stage F shows a definition only when `creditReader(today)` is `ready`, and says W-U21 otherwise (rows CR1 to CR3) |
| Authored-content rule 6: wording promises nothing | "Not an all-clear", "approved", "eligible", "safe" and "owe" are close to what people ask | The guard answers those topics with a refusal (decision 5). No answer says a person qualifies or is approved. Each string runs through `findBannedPhrases` (row ST1). W30 says a day that is not short is not a promise |
| Authored-content rule 7: no field asks for a name, birth date, address, SSN, card number, case number, credential or upload | A free-text box invites them | The box does not ask for any. The hint says not to type them (W-U6). A typed number is only matched against words and is not kept after the screen changes |
| Authored-content rule 1: routes, templates and card examples are records | Answers could be mistaken for route records | They are not routes, templates or card examples. They are help words about this site's own screens, with no outside rule in them. Anything that would be an outside rule is not written (decision 7) |
| Authored-content rule 5: fictional people stay labelled | A pointer on a fictional example screen | Wren points at the screen's own tag and adds no person |
| The security policy (`style-src 'self'`, `connect-src 'none'`, no inline style in `out/`) | A spotlight needs coordinates | Style object only (decision 11), as `calendar.tsx` already does for `--i`, proved for the spotlight in the built `out/` folder served as static files (row SP15). The policy is tested only against `out/`, never the dev server (`AGENTS.md`) |
| Print | A corner control on paper | `screen-only` on every element, hidden in print, and Dana's PDF text holds no Wren text (row PR1) |
| Accessibility minimums (axe, 44 pixel targets, focus, contrast, reduced motion, 200 percent text, keyboard) | A timed dim, a floating panel and a small "?" are the usual failures | Pause on hover and focus, "Keep it lit", Escape, no focus trap, no click-through, a 44 pixel hit area on every control, forced-colors rules, bottom space so the dock covers nothing. Rows AX1 to AX10 |
| `DESIGN.md` no longer governs look (owner, 2026-12-05) | Wren has no mockup | Its look follows prototype A and the existing tokens and parts. It adds four colour tokens and no new type |
| No new dependency; the owner's word before a new dependency | A motion library | None added (decision 19) |
| Policy: any third-party runtime origin needs the owner's word | A hosted avatar or font | None. The drawing is inline SVG and the fonts are the system stacks |

## Strings

Every person-facing string this ticket adds or changes. A string not listed is unchanged. Each is checked against the authored-content rules and `findBannedPhrases`. A `/` in an answer separates its lines (separate paragraphs on screen). `{screen}` is `screens[id].title`.

### The panel, the dock and the spotlight

| Id | Where | Text |
|---|---|---|
| W-U1 | Dock, two lines; its accessible name is the two joined | `Ask Wren` and `Stuck on this screen?` ; name `Ask Wren, stuck on this screen?` |
| W-U2 | Panel heading and its subheading | `Wren` ; `Guide to: {screen}` |
| W-U3 | Panel notice, under the heading | `Written answers, not AI. What you type never leaves this page.` |
| W-U4 | Close button, accessible name (visible mark is an X) | `Close Wren` |
| W-U5 | The question box: label, placeholder, button | `Ask Wren a question about this screen` ; `Type a question` ; `Ask` |
| W-U6 | Hint under the box | `Do not type a name, birth date, address, or a card, case or Social Security number.` |
| W-U7 | Greeting, two lines, first in a new log | `Hi, I'm Wren. I know this site, and only this site.` / `Pick a question below or type your own. I can point at the thing you are looking for.` |
| W-U8 | Chip headings | `Ask about this screen` ; `Words on this screen` ; `You could also ask` ; `More questions` |
| W-U9 | Buttons inside an answer | `Show me` ; `Take me to {screen} and show me` ; `Did you mean: {chip}` |
| W-U10 | The tag above an answer opened by a word | `Word` |
| W-U11 | Screen-reader line while it looks | `Wren is looking` |
| W-U12 | No written answer (`NM1`), two lines | `I do not have a written answer for that. I am not guessing.` / `Here is what I can help with on this screen. One or two words work too.` |
| W-U13 | The spotlight card: buttons and line | `Got it` ; `Keep it lit` ; `The dimming ends in a few seconds. Esc ends it.` After "Keep it lit": `Esc ends it.` |
| W-U14 | The card's accessible group name | `Wren is pointing at something on this screen` |
| W-U15 | Under an answer whose other screen cannot open now | `That screen cannot open from here right now.` |
| W-U16 | The "?" button's accessible name, from the term | `What does {term} mean?` |
| W-U17 | The question as it appears in the log when a chip, a "?" or a "Show me" is pressed | The chip's own text, unchanged |
| W-U20 | About, one added line in "What happens to what you type" | `The helper in the corner, Wren, gives written answers. It is not AI. What you type to it stays on this page and is gone when you reload.` |
| W-U21 | A credit word whose meaning the credit section is not showing (stage F) | `I cannot show this word's meaning right now. The credit section lists official sources for it.` |

### Refusals (the guard)

Each carries no button except OO3 when the credit section is built. OO1 and OO2 name no sender and no route, and tell nobody to follow a sender's instructions. None repeats the person's words.

| Id | Topics | Text |
|---|---|---|
| OO1 | owing, debt, fines, court, restitution, probation, parole, judgment, garnish | `I do not have a written answer about money you may owe, fines or court. This site does not rank legal obligations or interpret court orders.` After stage F, one more line: `The credit section lists official places to ask about a debt you do not know.` It has no button, and it is checked against 57's wording (route `credit-debt`). |
| OO2 | eligibility, approval, qualify | `I do not have a written answer about eligibility or approval.` / `The agency decides eligibility and timing. This site does not.` / `Food in the top bar lists official places to apply.` |
| OO3 | fraud, scam, identity theft | Before stage F: `I do not have a written answer about fraud or scams. Only the official sources can help with a case like that.` After stage F, in place of it: `I do not have a written answer about fraud or scams. The credit section lists the official places to report identity theft.` with the button `Take me to {screen} and show me`, where {screen} is `Credit and identity` and the hop goes to `credit`. The after text is checked against 57's wording |
| OO4 | lawyer, attorney, sue | `I do not have a written answer about legal questions. I am not a lawyer, and this site does not give legal advice.` |

### Answers

Each row is one entry. "Target" is the `data-help` id (a map where it differs by screen). "Spotlight line" is the fixed callout. "Asked as" are the keyword phrases, written here so a test can type them. The suggested chips of each screen are listed after the table.

**Any screen**

| Id | Chip question | Answer | Spotlight line | Target | Asked as |
|---|---|---|---|---|---|
| W01 | Who are you? | I am Wren, a small guide drawn for this site. I am not a person and I am not AI. / My answers are written ahead of time. I only know this site: what each box means and where things are. | none | none | who are you, what are you, are you a person, are you ai, are you a robot, are you human, wren |
| W02 | Is anything saved or sent? | No. What you type stays in this browser tab's memory and is gone when you reload. / There is no account. What you type to me stays on this page too. | Nothing is saved. Reloading clears it. | foot-saved | saved, sent, private, privacy, stored, who sees, tracking, reload, lose my work, account |
| W03 | Where is food help? | Food is in the top bar. It opens a list of places where you can apply. Pick yours to see the official ways to apply. / Opening a link is not applying. | Food is in the top bar. | tab-food | food, hungry, eat, groceries, snap, calfresh, food stamps, food help |
| W04 | I am stuck | That is all right. Tell me what you are trying to do, in your own words, or pick a question below. / One or two words work too. | none | none | help, stuck, lost, confused, hello, hi, what do i do, where do i start, i dont understand |
| W05 | Where do I print my sheet? | My week sheet is the paper you can print. Its tab, Week sheet, is in the top bar once you have entered your money. / Nothing is kept here, so the paper is how you come back. | Week sheet is in the top bar. | tab-week-sheet | print, paper, sheet, week sheet, take with me, come back, keep my work |

**Start** (`start`)

| Id | Chip question | Answer | Spotlight line | Target | Asked as |
|---|---|---|---|---|---|
| W06 | What does Work on my money do? | It asks a few plain questions about the money you have and the costs you list. Then it shows your days on a calendar. / You can skip the questions and type it all in yourself. | Start here to look at your money. | start-money | work on my money, money, begin, first step, usable, how much do i have, calendar |
| W07 | What does Start food assistance do? | It lists places where you can apply for food assistance. You pick yours and it shows the official ways to apply. No money questions are asked. / Opening a link is not applying. | Start here for food assistance. | start-food | start food assistance, food assistance, apply for food, food help, snap, calfresh, food stamps |
| W08 | What is Continue my work? | If you have a sheet this site printed for you, type its numbered values in here. The page then picks up where the sheet left off. / The site does not keep your work, so the sheet is how you continue. | Use this with a printed sheet. | start-continue | continue, continue my work, come back, printed sheet, pick up, resume, lost my work |
| W09 | What is the fictional example? | Try a fictional example shows eight made-up people with made-up money. You can look at every page before you type your own. / It is never about you. | See made-up people here. | start-example (on Start) | example, fictional, made up, demo, sample, practice, dana, renee, alma, tomas, wendell, noor, lena, gus |
| W10 | What is the blank week sheet? | A paper sheet with empty boxes. Print it and fill it in by hand. Nothing is typed into this site. | Print a blank sheet here. | start-blank-sheet | blank sheet, blank, print, paper, by hand, no computer |

W09 also answers on `examples`, with no target.

**Guided start** (`guided`) and **Enter** (`enter`)

| Id | Chip question | Answer | Spotlight line | Target | Asked as |
|---|---|---|---|---|---|
| W11 | Why am I asked these questions? | Your answers fill in the money page for you, so you type less. / A question you leave blank is left blank. Nothing is filled in for you. | These questions fill in the next page. | screen-heading (guided) | why questions, why ask, what for, purpose, fill in, why do you need |
| W12 | Can I skip these questions? | Yes. Skip the questions and enter my money opens the full form instead. | Press this to skip the questions. | guided-skip (guided) | skip, skip questions, full form, type it myself, too many questions, enter myself |
| W13 | What does Day 1 mean? | Day 1 is the day you count this money. The calendar starts there. / You can change it afterwards with Change my money and costs. | Day 1 is the day you count. | guided-day1 (guided), enter-day1 (enter) | day 1, day one, first day, start date, which day, counted, today |
| W14 | What if I do not know an amount? | Choose I don't know where it is offered, or leave the box blank. The page then works out what it can and says the figures leave something out. / It never counts an amount you do not know as zero. | none | none | dont know, do not know, no idea, unknown, not sure of the amount, forgot, guess, blank |
| W15 | What does listing a payment do? | Listing a payment counts it in your plan. It does not say you owe it. | Payments are listed here. | guided-owed (guided) | list a payment, payments, bills, listing, what does listing do, add payment |
| W16 | Is expected pay counted? | Yes, when it can be counted. Pay you expect counts in the day figures from the day you can use it. / It counts when its amount and day are known and it is paid in cash, or by direct deposit into a bank account you count. Other pay is listed and not counted. / The money you have now counts only what you have received. | Expected pay is written down here. | guided-income (guided), enter-pay (enter) | expected pay, pay i expect, paycheck, wages, job, income, counted, when i get paid |
| W17 | What about a bank account? | Money in a bank account is counted only if you choose to count it. | Bank money is your choice. | guided-bank (guided), enter-bank (enter) | bank, bank account, savings, checking, account, count my bank |
| W18 | When does my plan end? | The plan end is the last day the calendar covers. A plan can run up to 180 days. / Choose a later date when pay is delayed. | Choose the last day the calendar covers. | enter-plan-end (enter) | plan end, end date, plan ends, last day, 180, later date, how long plan, pay delayed |
| W19 | What does I'm not sure do? | I'm not sure sets the plan to 14 days. The picture then shows how long your money lasts. | Tick this if you are not sure. | enter-plan-unsure (enter) | not sure, unsure, dont know end, no end date, how long will my money last |
| W20 | Why are cash and card kept apart? | Cash is money in your hand. Card is money on your release card. The page keeps them apart because they are used in different ways. | Cash and card are counted in their own boxes. | enter-money (enter) | cash and card, separate, apart, difference, release card, why two boxes |
| W21 | What is card access? | Card access says whether you can use the money on the card today. / If you are not sure, choose I don't know. Card money you may not be able to use is left out of the usable total. | Choose whether the card can be used. | enter-card-access (enter) | card access, access, can the card be used, card today, available, use the card |
| W22 | What does Can be paid by mean? | Can be paid by says which money may pay this cost. The choices are Cash only, Card only, Cash or card, Bank only, Needs a bank or another way, and I don't know. / If you are not sure, choose I don't know. The cost stays unresolved and still counts. | Choose which money can pay this cost. | enter-permitted (enter) | can be paid by, paid by, pay with, which money pays, cash only, card only, bank only |
| W23 | How do I add a cost? | Add a cost opens a short form. Give it a name, an amount and when it is due. / A cost you do not list is not in any figure. | Press this to add a cost. | enter-add-cost (enter) | add a cost, add cost, new cost, another cost, bill, rent, missing cost, expense |
| W24 | What is Cash I took out of the card? | It is for cash you already took out of the card. Say whether your balances already include it, so it is not counted twice. | Add a withdrawal here. | enter-withdrawals (enter) | withdrawal, took cash out, atm, cash from the card, took out |
| W25 | What does Usable total mean? | Usable total is the money you can use today: cash, card money that is available, and bank money you chose to count. / Money you did not count, pay you expect later and checks that have not cleared are left out. | Usable total is here. | enter-assets (enter) | usable total, usable, assets so far, total, how much can i use, what is counted |

**Money picture** (`picture`)

| Id | Chip question | Answer | Spotlight line | Target | Asked as |
|---|---|---|---|---|---|
| W26 | What is the red circle? | The red circle marks the first short day. That is the first day the money you counted does not cover the costs you listed. / If there is no circle on your calendar, no day is marked short. | This is the first short day. | picture-first-short | red circle, circle, circled, ringed, first short day, why is it red, marked, pencil |
| W27 | What does short mean? | A day is short when the money you counted does not cover the costs you listed for that day. / It is not a bill. It only marks a day in your plan. | Short days are marked like this. | picture-key-short | short, shortfall, gap, striped, hatched, shaded days, negative, minus |
| W28 | How long does my money last? | The page counts the days your money covers the costs you listed, with any pay you expect that it counts, then names the first short day. | This says how long it lasts. | picture-howlong | how long, last, lasts, how many days, run out, runs out, enough |
| W29 | What does Usable total mean? | Usable total is the money you can use today: cash, card money that is available, and bank money you chose to count. / Money you did not count, pay you expect later and checks that have not cleared are left out. | Usable total is here. | picture-usable | usable total, usable, what is counted, left out, not counted, expected pay, how much can i use |
| W30 | What does Not an all-clear mean? | The figures cover only the costs you listed. A day that is not marked short is not a promise about the days after it. | This line is always here. | picture-not-all-clear | all clear, not an all clear, am i ok, am i fine, okay, promise, are my figures right |
| W31 | Can I see a list instead of a calendar? | Yes. Show as a list gives the same days one under another. | Press this to read the days as a list. | picture-list-toggle | list, as a list, table, rows, screen reader, simple view, instead of a calendar |
| W32 | What does Pay expected mean? | Pay expected marks a day when pay you listed can be used. When it is counted, the figures from that day include it. / When its amount or day is not known, or it is not paid in cash or by direct deposit into a counted bank account, it is listed and not counted. | Pay expected is marked like this. | picture-key-pay | pay expected, pay mark, paycheck, expected pay, income day |
| W33 | What is the green circle? | The green circle marks the first day the money is back at zero or above and stays there for the days drawn, with the expected pay counted. / If the pay does not come, the figures from that day are lower. | The green circle is marked like this. | picture-back-on-track | green circle, circle, back at zero, back on track, what if, if my income arrives, income arrives, ring, stop running short |
| W34 | How do I print a sheet? | Press My week sheet. You choose what goes on the paper, then print it. / Nothing is kept here, so the paper is how you come back. | Press this to make your paper sheet. | picture-sheet | print, sheet, week sheet, paper, take with me, my week sheet |
| W35 | How do I change my numbers? | Press Change my money and costs. It takes you back to Enter, with what you typed still there while this page stays open. | Press this to change a number. | picture-change | change, edit, wrong, mistake, fix, different amount, go back, correct, redo |
| W36 | How do I start food assistance? | Press Start food assistance. It lists places where you can apply and shows the official ways to apply. No money questions are asked. / Opening a link is not applying. | Press this to find food assistance. | picture-food | start food assistance, food assistance, apply for food, food help, next step |
| W37 | What is Update from today? | Update from today is for typing what you have now. It replaces your last count. The plan end date stays the same unless you extend the plan. | Press this to update your count. | picture-update | update, update from today, new count, balances changed, count again, new balances |
| W38 | What is Record what happened? | Record what happened is for writing down one outside action, such as a request you sent. / It changes no money figure and sends nothing. | Press this to write down an action. | picture-record | record what happened, record, write down, action, log, what i did |

**Update** (`update`), **Record** (`record`), **Request** (`request`)

| Id | Chip question | Answer | Spotlight line | Target | Asked as |
|---|---|---|---|---|---|
| W39 | What is this screen for? | Type what you have now. Leave a box blank, or choose I don't know, when you are not sure. / This count replaces your last one. Nothing is kept on this device. | none | none | what is this, what for, update, new balances, replace, last count |
| W40 | Can I make the plan longer? | Yes, when the day you counted is after the plan end. Extend my plan lets you choose a later end date, up to 180 days in all. | Choose a later plan end here. | update-extend (update) | extend, longer, plan longer, later end, plan end, past the end |
| W41 | What is a record? | A record writes down one outside action. Each fact is separate, so answer only what you know. / Opening a link on this site records nothing. | none | none | record, what is a record, outside action, write down, facts |
| W42 | Will a record be on my sheet? | You choose. Choose records to print on My week sheet lets you pick which records print. | Choose which records print here. | record-choose (record) | on my sheet, print records, week sheet, show on paper, choose records |
| W43 | What is this request? | Prepare my request helps you write a request to pay one household payment on a different day, or in two parts. / Nothing changes until someone agrees. | none | none | request, what is this, move a payment, pay later, two parts, different day, hardship |
| W44 | Does this site send my request? | No. This site does not send your request. Print it, and send it yourself. | Press this to print your request. | request-print (request) | send, sent, submit, does it send, email, mail, who gets this |

**Week sheet** (`week-sheet`), **sheet preview** (`sheet`), **Copy by hand** (`copy`), **Continue** (`continue`), **Clear** (`clear`)

| Id | Chip question | Answer | Spotlight line | Target | Asked as |
|---|---|---|---|---|---|
| W45 | What is on my week sheet? | My week sheet is your work on paper. It has a box of numbered values you can type back into Continue my work. / You choose what prints. | Choose what prints here. | sheet-sections (week-sheet) | what is on it, what prints, what goes on, sections, facts, choose, my sheet |
| W46 | How do I print it? | Press Print this sheet. If nothing printed, your work is still here. | Press this to print. | sheet-print (week-sheet, sheet) | print, print this sheet, printer, nothing printed, how do i print |
| W47 | How do I come back to my work? | The site keeps nothing. Bring your sheet back, open Continue my work on Start, and type the words of its code, or choose Scan a code. You can also type its numbered values. | none | none | come back, later, resume, continue, lost, save, keep, next time |
| W48 | What am I looking at? | This is what the printer gets. Press Print this sheet to print it. | Press this to print. | sheet-print (sheet) | what is this, preview, looking at, printer gets |
| W49 | What is Copy by hand? | Copy these lines onto paper if you cannot print. The rest of the sheet can be copied from its preview. | none | none | copy by hand, copy, no printer, write it, cannot print, by hand |
| W50 | How do I use my sheet here? | Type or paste the words of the code on your sheet, or choose Scan a code. You can also type the numbered values from the box "To continue on the website". Nothing is kept on this device. | none | none | use my sheet, numbered values, line, box, type my sheet, how do i continue |
| W51 | What are the New value columns? | If your balances changed, type today's day and today's balances from the New value column instead. / Do not type the time, the source versions or the Check line. | none | none | new value, new value column, balances changed, check line, time, source versions |
| W52 | What does Clear my work do? | This clears the work held on this page. It cannot be undone. / Printed copies, downloads and browser history are outside this page, and clearing does not reach them. | Press this to clear your work. | clear-button (clear) | clear, clear my work, delete, erase, start over, remove my work |

**Food** (`routes`, `food`)

| Id | Chip question | Answer | Spotlight line | Target | Asked as |
|---|---|---|---|---|---|
| W53 | How do I choose a place? | Pick the place where you will apply. No money questions are asked. | Pick the place here. | routes-places (routes) | choose a place, pick a place, which place, where do i apply, county, state |
| W54 | Does this apply for me? | No. Opening a link is not filing. You review, answer and submit on the official site yourself. | none | none | apply for me, does it apply, submit, filing, did i apply, send |
| W55 | Why does it ask for a ZIP code? | A ZIP code helps find your county. The one you type stays on this device. / A ZIP code can cross a county line. If yours is missing or looks wrong, choose your county from the list. | Type your ZIP code here. | food-zip (food) | zip, zip code, why zip, county, postal, my county |
| W56 | Who decides? | The agency decides eligibility and timing. This site does not. | none | none | who decides, agency, decide, how long, when will i hear, timing |

W56 repeats `agencyLine` word for word, and its asked-as phrases avoid the guard's words on purpose; a person who types "eligible" gets OO2.

**About** (`about`, the dialog)

| Id | Chip question | Answer | Spotlight line | Target | Asked as |
|---|---|---|---|---|---|
| W57 | What is this page? | About and limits says what this site does not do, what happens to what you type, and what to keep off this site. | none | none | about, limits, what is this page, what does this site do |
| W58 | What should I not type? | Do not type your name, birth date, address, Social Security number, card number or case number into any box. | Keep these off this site. | about-keep-off (about) | what not to type, name, birth date, address, social security, case number, keep off |

**Credit (stage F, after ticket 57).** The screens are `credit` and `credit-route`. A definition is 57's `meaning` of the word (its glossary G1 to G12), read from `creditReader(today)` only when its view is `ready`; otherwise the answer is W-U21 (decision 21). The pointer entry's words are marked "confirm against 57".

| Id | Chip question | Answer | Target |
|---|---|---|---|
| W61 | What is a credit bureau? | 57's `meaning` of "Credit bureau" (G2), or W-U21 | credit-word-bureau (credit-route) |
| W62 | What is a collection? | 57's `meaning` of "Collection" (G4), or W-U21 | credit-word-collection (credit-route) |
| W63 | What is an inquiry? | 57's `meaning` of "Inquiry" (G6), or W-U21 | credit-word-inquiry (credit-route) |
| W64 | What is a dispute? | 57's `meaning` of "Dispute" (G8), or W-U21 | credit-word-dispute (credit-route) |
| W65 | What is a freeze? | 57's `meaning` of "Freeze" (G10), or W-U21 | credit-word-freeze (credit-route) |
| W66 | What is a fraud alert? | 57's `meaning` of "Fraud alert" (G12), or W-U21 | credit-word-fraud-alert (credit-route) |
| W67 | Where do I start? | The credit section opens with one plain question, "What brings you here?". Pick the one closest to now and you will see only the steps for it. (confirm against 57: K3 and K4) | credit-questions (credit) |

### Suggested chips (the four under "Ask about this screen", in order)

When a screen has fewer than four of its own, the "any" entries fill in the order W02, W03, W05, W01.

| Screen | Chips |
|---|---|
| start | W06, W07, W08, W02 |
| guided | W11, W12, W14, W15 |
| enter | W18, W14, W23, W22 |
| picture | W26, W28, W30, W34 |
| update | W39, W40, W14, W02 |
| record | W41, W42, W02, W03 |
| request | W43, W44, W02, W05 |
| week-sheet | W45, W46, W47, W02 |
| sheet | W48, W46, W47, W02 |
| copy | W49, W47, W02, W05 |
| continue | W73, W74, W50, W02 |
| clear | W52, W02, W47, W05 |
| examples | W09, W02, W06, W05 |
| routes | W53, W54, W56, W02 |
| food | W55, W54, W56, W02 |
| about | W57, W58, W02, W01 |
| credit, credit-route (stage F) | W67, W61, W65, W66 |

"Words on this screen" are the entries with a `term`: guided W13; enter W13, W18, W21, W22; picture W27, W29, W30; credit-route W61 to W66. After an answer the suggestions become the first three suggested chips not yet in the log, plus "More questions", which shows every chip of the screen.

### Target ids (closed list)

`always` means the element is on the screen whenever the screen shows. A `when` is the state that puts it there.

| Screen | Ids |
|---|---|
| every screen | `screen-heading` (always, the h1), `foot-saved` (always), `tab-food` (always), `tab-week-sheet` (when the sheet tab is shown) |
| start | `start-money`, `start-food`, `start-continue`, `start-example`, `start-blank-sheet` (always) |
| guided | `guided-skip` (always), `guided-day1` (on the step that has the plan line), `guided-owed` (on the step "Payments I owe"), `guided-income` (on the income step), `guided-bank` (on the bank step) |
| enter | `enter-day1`, `enter-plan-end`, `enter-money`, `enter-card-access`, `enter-add-cost`, `enter-pay`, `enter-bank`, `enter-withdrawals` (always); `enter-plan-unsure` (while the plan end is not locked); `enter-permitted` (the first open cost's group, when a cost is open); `enter-assets` (always; the strip on a phone) |
| picture | `picture-first-short` (when a short day exists), `picture-key-short`, `picture-key-pay`, `picture-howlong`, `picture-usable`, `picture-not-all-clear`, `picture-list-toggle`, `picture-sheet`, `picture-change`, `picture-food`, `picture-update`, `picture-record` (always); `picture-back-on-track` (when the ring is drawn) |
| update | `update-extend` (when the day counted is after the plan end) |
| record | `record-choose` (when a record is saved) |
| request | `request-print` (on the screen that has the print button) |
| week-sheet, sheet | `sheet-sections` (week-sheet), `sheet-print` (both) |
| routes, food | `routes-places` (routes), `food-zip` (food, California) |
| clear | `clear-button` (when work is held) |
| about | `about-keep-off` (when the dialog is open) |
| credit (stage F) | `credit-questions` (credit, the question's heading); `credit-word-bureau`, `credit-word-collection`, `credit-word-inquiry`, `credit-word-dispute`, `credit-word-freeze`, `credit-word-fraud-alert` (credit-route, step 4 of the report route, only when the reader is `ready`). Stage F places them |

**Placement rules.** A target that repeats or is drawn twice is marked once. Several costs can be open at once on Enter (`open` is a list in `costs-section.tsx`), so `enter-permitted` and its "?" belong to the first open cost only. A thing with two drawings (Enter's total as a side card on a wide screen and a strip on a phone; the first short day in the calendar and again in a panel; the picture's list view, which has none of the calendar's cells) carries the id on the drawing the person can see. In the list view the calendar's targets are absent and their answers have no "Show me". A "?" sits beside its label, legend or heading and never inside it, so the name of the field or group is unchanged (rows HM4 and HM7). A target inside the side column that sticks (`side-grid`) is followed by the frame loop like any other. The builder reads the DOM of each screen and picks the element for each id; row TG4 fails on a repeat.

## Target files

| File | Change |
|---|---|
| `src/ui/wren/wren-words.ts`, `wren-words.test.ts` (new) | W-U1 to W-U20, OO1 to OO4. Strings only, so a test reads them all. Rows ST1 to ST5 |
| `src/ui/wren/answers/*.ts` (new: `any.ts`, `start.ts`, `money.ts`, `paper.ts`, `help.ts`, `credit.ts` in stage F) and `answers.test.ts` | The entries of the Answers tables, typed (decision 3): W01 to W58 in stage A1, the credit entries in stage F. Rows AN1 to AN8 |
| `src/ui/wren/match.ts`, `match.test.ts` (new) | `answerFor`, the guard, `SITE_LABELS`, the stemmer. No React. Rows MT1 to MT16, OG1 to OG11 |
| `src/ui/wren/targets.ts`, `targets.test.ts` (new) | The closed target list with `always` or `when`, and `helpAttr(id)` that returns `{ 'data-help': id }`. Rows TG1 to TG4 |
| `src/ui/wren/wren-holder.ts`, `wren-holder.test.ts` (new) | The holder: open, log (12 turns), pending hop, `drop`. Rows HD1 to HD6 |
| `src/ui/wren/wren-shown.ts`, `wren-shown.test.ts` (new) | `wrenShown(screen, landingOpen, error)`. Row SC4 |
| `src/ui/wren/wren.tsx`, `wren.module.css` (new) | Draws nothing while `landingOpen`. The dock, the panel, the log, the chips, the form, the portal root (the open dialog, else `body`), the error boundary that draws nothing |
| `src/ui/wren/spotlight.tsx`, `use-spotlight.ts` (new) | The veil, the ring, the card, the timer, pause and keep, focus, Escape, the frame loop, style object positions |
| `src/ui/wren/wren-avatar.tsx` (new) | The six poses in one function, class-coloured, `aria-hidden` |
| `src/ui/wren/help-mark.tsx` (new) | The "?" button (decision 14) |
| `src/ui/styles/tokens.css` | `--wren-body`, `--wren-belly`, `--wren-wing`, `--wren-beak` |
| `src/ui/shell/frame.tsx`, `frame.module.css` | Mount `Wren` last in the document, after the foot, passing `useLandingOpen()` from ticket 59's gate (or `false` until it has landed); hidden on the error screen; bottom space for the dock; `data-help` on the foot's saved line and the two tabs |
| `src/ui/shell/memory.tsx` | `WorkHolders.wren`, `createWrenHolder`, one line in `dropWork`, `useWrenHolder` |
| `src/ui/shell/screen-heading.tsx` | `data-help="screen-heading"` |
| `src/ui/screens/about/about.tsx` | Mount Wren inside the dialog while open; stop `cancel` while Wren's panel is open; W-U20 |
| `src/ui/screens/start/start.tsx`, `enter/enter.tsx`, `enter/costs-section.tsx`, `enter/assets-so-far-card.tsx`, `enter/pay-section.tsx`, `enter/bank-section.tsx`, `money/money.tsx`, `money/calendar.tsx`, `money/tray.tsx`, `money/day-panel.tsx` | `data-help` on the targets above, and the "?" marks of decision 14 (stage D). No wording or layout changes |
| `src/ui/screens/guided/guided.tsx` | `data-help` on the guided targets. Edited after ticket 54 stage 3, which is editing the guided files now |
| `src/ui/screens/update/update.tsx`, `record/record.tsx`, `request/request.tsx`, `week-sheet/week-sheet.tsx`, `preview/preview.tsx`, `copy/copy.tsx`, `continue/continue.tsx`, `clear/clear.tsx`, `routes/routes.tsx`, `food/food.tsx`, `food/california-food.tsx`, `food/zip-form.tsx`, `examples/examples.tsx` | `data-help` on the targets above |
| `src/ui/screens/credit/credit.tsx`, `credit-route.tsx`, `glossary.tsx` (ticket 57's files, stage F only) | `data-help` on the credit targets and the six "?" marks; no wording or layout change |
| `scripts/export-checks.ts` | Not edited unless the measure is over the limit in force and the owner has said so; then `FIRST_LOAD_LIMIT_BYTES` becomes the measure plus 1,500, never lower than it was (decision 20). Each measure and each raise recorded |
| `e2e/wren.spec.ts`, `e2e/support/wren.ts` (new) | The browser rows, Chromium and WebKit, clock `2026-12-01`, under the privacy guard |
| `e2e/support/a11y-states.ts`, `a11y-table.ts`, `accessibility.spec.ts` | New states: dock, panel open, answer, spotlight, a "?" opened. The coverage check lists them |
| The specs that walk Tab to the end (see Tests whose pinned wording or path changes) | One last stop, "Ask Wren" |
| `src/ui/screens/about/*.test.ts`, `e2e/support/about-dialog.ts` users | The About text gains one line (W-U20) |
| Not edited | `app.config.ts`, `package.json`, the lockfile, `src/packages/domain/*`, `src/packages/sheets/*`, `src/packages/content/*`, `public/vercel.json`, every fixture, `docs/product/PRD.md`, `DESIGN.md`, `docs/stack.md` |

## I/O and edge cases

Day 1 is Tue Dec 1, 2026 in every browser row, with the clock fixed. Dana is the fictional session of `typed-dana.ts`. "Seeds" are the privacy guard's. The builder starts each row by seeing it fail. A row marked (unit) runs in Vitest; a row marked (browser) runs in `e2e/wren.spec.ts` in Chromium and WebKit.

### The matcher (`match.test.ts`)

| Row | Input | Expected |
|---|---|---|
| MT1 | `what is day 1` on `enter` | W13 |
| MT2 | `when does my plan end?` on `enter` | W18 |
| MT3 | `why is it circled in red` on `picture` | W26 |
| MT4 | `plan end` on `enter` | W18 |
| MT5 | `PLAN   END!!` on `enter` | W18, the same as MT4 |
| MT6 | `red circle` on `enter` | W26, answered from another screen (the hop of decision 13) |
| MT7 | `xyzzy` on any screen | none (NM1) |
| MT8 | Empty text, or only spaces or punctuation | none, and nothing is asked: the button does nothing and the log is unchanged |
| MT9 | A 300 character text | The box takes 120 characters at most; the matcher is never given more |
| MT10 | Each entry's own chip question typed on one of its screens | That entry, with a score of at least 3 |
| MT11 | Each phrase under "Asked as", typed alone on one of the entry's screens | That entry, or an entry that scores as high and sits earlier by the tie rule. No phrase finds the guard |
| MT12 | Two entries within 70 percent of each other, both at least 3 | The best answers and the other is offered once as "Did you mean" |
| MT13 | Equal scores | The current screen's entry, then an "any" entry, then the lower id |
| MT14 | `am i fine` on `picture` | W30, not a refusal |
| MT15 | `who are you` on `enter`; `what is this` on `update`; `are you ai` on any screen | W01; W39; W01. A phrase made of stop words matches whole (decision 4) |
| MT16 | A test entry whose keyword list holds an empty phrase (`''`), and the text `xyzzy` | The empty phrase scores 0 and the text gives none (NM1); no text matches an entry by its empty phrase |

### The guard (`match.test.ts`)

| Row | Input | Expected |
|---|---|---|
| OG1 | Each guard word of decision 5, alone (except bare `fine`, which is a hit only after "the", "my", "a", "any", "pay" or "paying") and in a sentence, in lower, upper and mixed case, on every screen | The matching refusal and nothing else: no entry, no button, no spotlight |
| OG2 | `do I owe this` on `guided` | OO1 |
| OG3 | `am I eligible for food` on `start` | OO2, though W07 matches "food" |
| OG4 | `I was scammed` and `identity theft` on any screen | OO3 |
| OG5 | `can I sue` and `I need a lawyer` | OO4 |
| OG6 | `pay my fine`, `the fines`, `any fine` | OO1 |
| OG7 | `fine print`, `the weather is fine` | Not a refusal: the matcher runs. `fine print` answers by its keyword `print` (W05, W10, W34 or W46, by screen); `the weather is fine` gives none (NM1) |
| OG8 | Any chip or "?" whose chip text holds a guard word | Not applicable by construction: no chip text holds one (a test reads every chip) |
| OG9 | Every refusal text | Holds none of the text typed, and carries no figure, date or link |
| OG10 | `payments i owe` and `Payments I Owe` on `guided`; `payments i owe now` on `guided`; `payments i owe` on `start` | W15 (twice); OO1; OO1. The map is exact and per screen (decision 5) |
| OG11 | `costs i still owe` and `still owed day` on `continue`; `costs i still owe` on `start`; (stage F) `fraud alert` on `credit-route` and on `start` | W50 (twice); OO1; W66; OO3 |

### The answers (`answers.test.ts`, `wren-words.test.ts`)

| Row | Check | Expected |
|---|---|---|
| AN1 | Every entry's `screens` are registry ids or "any", and every `target` is in `targets.ts` and belongs to a screen the entry lists | Pass |
| AN2 | Ids are unique and the Answers tables are matched one for one (W01 to W58 from stage A1, W61 to W67 and W-U21 from stage F) | Pass |
| AN3 | Each answer has one to three lines, each at most 200 characters; a chip at most 60; a callout at most 50 | Pass |
| AN4 | Every screen has its own entries or its suggested chips fill from "any", and each screen's chip list is as the table says | Pass |
| AN5 | Every term entry is used by a "?" or a "Words on this screen" chip, and each screen has at most six "?" marks | Pass |
| AN6 | The count of "?" marks by screen | enter 4, picture 3, guided 1 (credit in stage F) |
| AN7 | Every answer line that names a label lists it in `names`, and every listed name is in the text, except W33's `Back at $0 or above`, which ST2 keeps out of an answer for its dollar sign (ticket 64) | Pass |
| AN8 | The strings are exactly the tables' text | Pass |

### The credit words (stage F; `answers.test.ts`, browser)

| Row | Input | Expected |
|---|---|---|
| CR1 | `creditReader(today)` is `ready`; ask W61 to W66 on `credit-route` | Each answer is the record's own `meaning` of the word, word for word; each "?" opens it |
| CR2 | The reader is stale (a planted register, as 57's CV6) | W61 to W66 answer W-U21; there is no "?" mark, no target and no "Show me" |
| CR3 | The reader is withdrawn | The same as CR2 |

### Strings and content (`wren-words.test.ts`, `answers.test.ts`)

| Row | Check | Expected |
|---|---|---|
| ST1 | `findBannedPhrases` over every string, answer line, callout, chip and refusal | `[]` for each |
| ST2 | No string holds `$` or a digit other than the "1" of "Day 1", "180" and "14" | Pass |
| ST3 | (browser) For each entry, each label it names (`names`) is found on its screen as visible text, in the state that shows it: the text of a button, label, legend, heading, tab, table header, key item or any other text node, or an accessible name | Pass. A label that is not on the screen is a defect in the answer, not in the screen: the builder changes the answer, `names`, the ticket's table and AN8's list in one commit and records it in Comments |
| ST4 | The working name (`name` from `app.config.ts`) is in no Wren string | Pass |
| ST5 | No string holds `$`, a phone-shaped number, `http`, `www.`, the words `fee`, `fees` or `deadline` | Pass |
| ST6 | No string says a person qualifies, is eligible, is approved, is safe, owes, or should pay or acknowledge anything | Pass, by ST1 and these literal patterns: `qualif`, `eligib`, `approv`, `\bowe`, `must pay`, `should pay`, `acknowledge`, `\bsafe\b`. They appear only inside OO1, OO2, W15 and W56 (W15 says "does not say you owe it"; W56 and OO2 carry `agencyLine`) |
| ST7 | Wren's first line names "this site" and never "the app" | Pass |

### Targets (`targets.test.ts`, browser)

| Row | Check | Expected |
|---|---|---|
| TG1 | (unit) Every id in the list has a screen and `always` or a `when` | Pass |
| TG2 | (browser) On each registered screen, in the state that shows each `always` target, the element with that `data-help` exists, has a size above zero and is not hidden | Pass |
| TG3 | (browser) Each `when` target exists in its state (the ring's what-if with a session that has a ring, the extend choice after the plan end, and the rest) | Pass |
| TG4 | (browser) On each screen state of TG2, no two elements carry the same `data-help` id; with two or more costs open on Enter, `enter-permitted` is on one element, the first open cost's | Pass |

### The holder (`wren-holder.test.ts`)

| Row | Check | Expected |
|---|---|---|
| HD1 | A new holder | Closed, empty log, no pending hop |
| HD2 | 13 turns are added | The log holds the last 12 |
| HD3 | The screen changes | The log is empty, the panel is closed |
| HD4 | A hop is pending and the screen changes to its target screen | The log holds that one answer, and the hop is cleared |
| HD5 | `dropWork` | The holder is empty |
| HD6 | The holder is not read by `armsLeavePrompt` | An empty session with a full log arms no leave prompt |

### The dock and the panel (browser)

| Row | Input | Expected |
|---|---|---|
| DK1 | Open Start | One button named `Ask Wren, stuck on this screen?`, at the bottom right, 44 by 44 pixels or more, and the panel is closed |
| DK2 | Press it | The panel is open, its heading `Wren` has focus, the dock is hidden, the greeting is in the log, "Ask about this screen" shows W06, W07, W08, W02 |
| DK3 | Press Escape | The panel closes and focus is on the dock |
| DK4 | Press the close button | The same as DK3 |
| DK5 | Nothing pressed for 30 seconds | The panel never opens by itself |
| DK6 | Tap W06 | The log holds the question and then, after a pause, the answer. From stage B the answer has `Show me` and the pose is `pointing`; before stage B it has no button and the pose is `glad` for about 2.5 seconds, then `listening` |
| DK7 | Type `plan end` on Enter and press Ask | The log holds the typed text, then W18's answer. The box is cleared |
| DK8 | Type `xyzzy` | NM1 in two lines and the pose `unsure` |
| DK9 | Type `do i owe this` | OO1 and no button |
| DK10 | After an answer | "You could also ask" shows three chips and "More questions"; "More questions" shows every chip of the screen |
| DK11 | Change screen with the panel open | The panel closes and the log is empty on the new screen (HD3) |
| DK12 | At 320 by 640, 640 by 800 and 1280 by 800 | **Changed 2026-12-08 (ticket 61, 3a, D3):** at 640 and below there is no dock and Ask Wren is a button in the top bar (44 by 44 or more); above 640 the dock is the pill; nothing covers the foot's links or the screen's last control (AX6) |
| DK13 | The page's own tab order | Unchanged on every screen except for one more last stop, `Ask Wren, stuck on this screen?` |
| DK14 | Reload with the panel open | Wren starts closed with an empty log |

### The spotlight (browser)

| Row | Input | Expected |
|---|---|---|
| SP1 | On Enter, ask `what is day 1`, press `Show me` | The panel hides, `enter-day1` is scrolled into view, the veil, ring and card are present, the card shows "Day 1 is the day you count.", and focus is on `Got it` |
| SP2 | Press Escape | All three go, the panel reopens, and focus is on the `Show me` that was pressed |
| SP3 | After SP1, do nothing for 6 seconds (fake clock): the pointer is not over the card and focus is where the code put it, on `Got it` | The same end as SP2. The code's own first focus does not pause the timer (decision 10) |
| SP4 | Hover the card for 10 seconds, then leave | It stays while hovered and ends after the time that was left |
| SP5 | After SP1, press Tab once so focus is on `Keep it lit`, then wait 10 seconds | The spotlight stays while focus is there. Escape ends it |
| SP6 | Press `Keep it lit`, wait 60 seconds | It stays, the line reads `Esc ends it.`; Escape ends it |
| SP7 | Click on the veil, over a button | The spotlight ends and the button is not pressed: the screen and the session are unchanged |
| SP8 | Press `Got it` | Same as SP2 |
| SP9 | Reduced motion | The ring and veil appear with no animation or transition, the scroll jumps, the thinking pause is 0 |
| SP10 | Forced colors | The veil is not opaque: the target is visible, and the ring is an outline in the system highlight colour |
| SP11 | An answer whose target is not in the page | No `Show me`; the answer text is there |
| SP12 | A target that is in the page but hidden or zero-sized | No `Show me` |
| SP13 | Go Back during a spotlight | The spotlight ends, the panel is closed, no error is logged |
| SP14 | Resize the window during a spotlight | The ring stays around the target within 1 pixel, and the card stays inside the window |
| SP15 | Run SP1 on the built `out/` folder | No security-policy violation is reported, and the ring's position is set (the style object works) |
| SP16 | At 320 by 640 | The card is fully inside the window and does not cover the ring when it can sit below or above it |
| SP17 | The target is below the fold | After the scroll its top is at least 16 pixels from the top of the window and, when it is shorter than the window, its bottom is at least 16 pixels from the bottom |
| SP18 | During a spotlight | The dock is hidden, and the page behind has no `inert` or `aria-hidden` |

### Another screen (browser)

| Row | Input | Expected |
|---|---|---|
| CX1 | Dana is entered; on Enter ask `red circle` | W26 with `Take me to Will my money last? and show me` |
| CX2 | Press it | The shell moves to the picture as for any move (focus, history entry, the address unchanged), the panel closes, and `picture-first-short` is spotlighted |
| CX3 | An empty session on Start, ask `red circle` | W26's answer and W-U15 (`That screen cannot open from here right now.`), no button |
| CX4 | The picture opens but has no short day | Wren opens its panel on the picture with the answer and no button |
| CX5 | A hop and then Back | Back returns to Enter; the log is empty |
| CX6 | No place chosen, on Start, ask `zip code` | W55's answer and W-U15, no button (`food` cannot show without a place) |
| CX7 | Dana entered, on Enter, ask `skip questions` | W12's answer and W-U15, no button (`guided` opens only while the session is empty) |
| CX8 | An empty session on Enter, ask `skip questions`, press the button | W12's answer with `Take me to {title of the guided start} and show me`; pressed, the shell opens the guided start and `guided-skip` is spotlighted |

### The "?" marks (browser)

| Row | Input | Expected |
|---|---|---|
| HM1 | Enter | Four "?" buttons: Day 1, plan end, card access, can be paid by. Their names are `What does Day 1 mean?` and so on. The picture has three; the guided start has one |
| HM2 | Press the Day 1 "?" on Enter | Wren opens, the log holds `What does Day 1 mean?` and W13's answer under the tag `Word`, with `Show me`; focus is on the panel heading |
| HM3 | Close it | Focus is on that "?" |
| HM4 | Click the label "Day 1: the day I counted this money" | The field takes focus and Wren does not open |
| HM5 | Press the plan end "?" with the panel already open | A second question and answer are added; there is still one panel |
| HM6 | At 320 by 640 | No horizontal scroll, every "?" at least 44 by 44, no label's wrapping changes its text |
| HM7 | Enter with two costs open | Still four "?" buttons: one "Can be paid by" mark, beside the first open cost; `enter-permitted` is on one element; the second cost's group has neither. The groups' accessible names are unchanged |

### Privacy, print and the build (browser and unit)

| Row | Input | Expected |
|---|---|---|
| PV1 | Type each seed form into Wren's box on Enter, press Ask, open and close the panel, and (from stage B) run a spotlight | The privacy guard reports nothing: no request, no address change, no storage, no `window.name`, no title or history state with a seed |
| PV2 | After PV1, press Clear my work | Open Wren: the log is empty |
| PV3 | Reload | Wren is closed, the log is empty, and no storage holds anything |
| PV4 | Press Ask ten times | `history.length` does not change |
| PV5 | The box's form | No `action`, no `method`, no field `name`, `autocomplete="off"`, `spellcheck="false"` |
| PV6 | The static scan of `src` for storage, network and model APIs | Passes with Wren added |
| PV7 | Type `ssn 123 45 6789` | The text is shown in the person's own bubble and nowhere else, and is gone on the next screen change |
| PV8 | Wren's own error boundary | A thrown error in the panel leaves the screen in place and draws no Wren |
| PR1 | Dana's week sheet, printed to PDF, and every screen with print emulation | The PDF text holds no `Wren` and no `Ask Wren`; every Wren element computes `display: none`; Dana's sheet text is as before |
| PR2 | The class of the dock, panel, veil, ring and card | `screen-only` on each |
| SZ1 | `node scripts/check-export.ts` | Passes at the limit in force (never lowered); the size after each stage is in the comments |
| SZ2 | `package.json` and the lockfile | No change |
| SZ3 | A session that uses Wren | No request after the first load |
| SZ4 | `out/index.html` and the stylesheet | No `style` attribute, no `<style>`, no `url(`, no inline script |

### Accessibility (browser, Chromium and WebKit)

| Row | Input | Expected |
|---|---|---|
| AX1 | axe at 320 by 640, 640 by 800 at 200 percent text and 1280 by 800, on Start, Enter and the picture, in each state: rest, panel open, an answer with `Show me`, the spotlight, a "?" opened | No violation |
| AX2 | The dock, close, each chip, `Ask`, `Show me`, `Take me to …`, `Got it`, `Keep it lit` and every "?" | At least 44 by 44 pixels |
| AX3 | Keyboard only: Tab from a screen's last control | The next stop is the dock; Enter opens the panel; focus is on its heading; Tab goes close, chips, box, Ask; Escape closes it and focus is on the dock |
| AX4 | Names and roles | The dock is a button with `aria-expanded`; the panel is a `dialog` named `Wren`; the log is `role="log"` with `aria-live="polite"`; the card is a group named W-U14; `Got it` is described by the callout |
| AX5 | Screen reader order | The answer is announced when it is added; "Wren is looking" is read while thinking and is not visible |
| AX6 | Scroll each screen to its end at 320 by 640 and 200 percent | The dock covers no link or button: the element at the centre of each of the foot's controls is that control. **Changed 2026-12-08 (ticket 61, 3a, D3):** below 40em no dock is drawn, so the row holds there by there being nothing floating; the open panel's room is row D4 of ticket 61 |
| AX7 | Contrast | Every Wren text is at least 4.5 to 1 and the ring and the dock's edge are at least 3 to 1 against their ground |
| AX8 | "?" by keyboard | Enter and Space open it |
| AX9 | The panel on a 390 pixel phone | It is at most 70 percent of the window high, scrolls inside, and leaves the top 30 percent of the window uncovered |
| AX10 | Zoom to 400 percent | The panel and the card stay inside the window and every button is reachable |
| AX11 | The coverage check (`scripts/a11y-coverage.ts verify`) | Passes with the new states listed |

### The About dialog and the landing page (browser, unit)

| Row | Input | Expected |
|---|---|---|
| AB1 | Open About | A Wren dock is inside the `<dialog>` and can be pressed (the page behind is inert) |
| AB2 | Press it, ask `what should i not type`, press `Show me` | The ring is around "What to keep off this site" inside the dialog; the veil and card are above the dialog |
| AB3 | Escape with the panel open | The panel closes and About stays open |
| AB4 | Escape again | About closes and focus is on "About and limits" in the foot. If a browser closes both on the first Escape, the same end state holds and the builder records which browser |
| AB5 | Close About | Wren's dock is back in the page, and the log from the dialog is empty |
| SC1 | (browser) On each of the 15 registered screens and the dialog | The dock is there and the panel opens with the chips of the suggested-chips table |
| SC2 | (browser) The error screen | No dock |
| SC3 | (unit) Wren's error boundary | A thrown error draws nothing and the screen stays |
| SC4 | (unit) `wrenShown(screen, landingOpen, error)` | `('start', true, false)` is false; `('start', false, false)` and every registry id with `false, false` are true; any screen with `error` true is false |
| SC5 | (browser) On Start, Enter and the picture the first motion | The dock hops in once on first load and not again on a screen change |
| SC6 | (browser, stage F, after 59 has landed) While the landing page is open, then after its end | While open: no Wren element in the page and the dock is not scaled by the gate's `transform`. After the end: the dock is there, at its place, and can be pressed |

### Motion (browser)

| Row | Input | Expected |
|---|---|---|
| MO1 | Default motion | The blink animation runs three times and stops; the hop-in runs once; the ring grows and pulses twice |
| MO2 | Reduced motion | Every Wren animation has `animation-name: none` and every transition `0s`; the thinking pause is 0; the scroll is `auto` |
| MO3 | Every Wren animation | Animates `transform` or `opacity` only |
| MO4 | After a spotlight ends | No frame loop is running (no `requestAnimationFrame` is scheduled by Wren) |

### Edge cases the rows rest on

- **Two spotlights.** Pressing `Show me` while one runs ends the first and starts the second.
- **Two panels.** There is one panel; the About dialog's Wren and the page's Wren are never open together, because the page behind is inert.
- **A very long answer line** wraps inside the panel; the panel scrolls, the page does not.
- **A screen that changes under the panel** (a state change, not a navigation): the panel and its log stay; a spotlight whose target leaves ends.
- **A typed question while the spotlight runs.** The box is not reachable (the panel is hidden); Escape ends the spotlight first.
- **The same chip twice** adds a second copy to the log; the log is capped at 12 turns.
- **A screen that cannot open.** No session for the picture, the week sheet and Update; no sheet subject for the preview and Copy by hand; no place for Food; no household payment for Request; a session for the guided start. The answer shows W-U15 and no button, and never a reason Wren cannot know.
- **The guided start's steps.** A guided target exists only on its own step; on another step the answer has no button.
- **Language.** The matcher is English only; a question in another language is `none`.
- **Case and accents.** Case is ignored. An accented letter is not folded; it splits a word.
- **A paste of a long text** is cut to 120 characters by the box.
- **Back and Forward** do not touch the log except as HD3 and HD4 say.

## Tests whose pinned wording or path changes

- **The specs that walk Tab to the end of a screen** gain one last stop, `Ask Wren, stuck on this screen?`: `enter-mockup.spec.ts`, `guided-layout.spec.ts`, `guided-start.spec.ts`, `money-calendar.spec.ts`, `paper-return.spec.ts`, `record-what-happened.spec.ts`, `timing-journey.spec.ts`, `start.spec.ts`, `week-sheet.spec.ts`, `update-from-today.spec.ts`, `food-california.spec.ts`, `food-entry-only.spec.ts`, `monthly-bills.spec.ts`, and the helpers in `e2e/support/keyboard.ts`. No expected value of a figure or a screen's own order changes. The builder lists the ones that fail and edits only the end of each stop list.
- **The About tests** that pin its text gain W-U20 in "What happens to what you type" (the unit rows that read `SECTIONS`, and `e2e/support/about-dialog.ts` users).
- **A role query that matches any dialog or any button by a broad name** may match Wren's panel or dock. The About helpers use exact names and are unaffected. The builder checks `getByRole('dialog')` and `getByRole('button')` uses that are not exact.
- **The accessibility suite and its coverage check** list the new states (AX11).
- **The privacy guard's seed list** is not edited; row PV1 types the existing seeds.
- **Unedited, and a check that they are:** every Dana and Renee row, `fixtures.ts`, every domain test, every sheet test, every content record test.

## Size and schedule risk

Size, my estimate and unverified: medium to large, about 16 hours of building across seven stages, serial, with one independent review for each stage and the coordinator's `vp run check` between them. The prototype's own estimate was 27 to 36 hours, of which about 8 were owner writing and review; here the wording is already written in this ticket, so the owner's read is the Strings and the Questions below. **The feature freeze is the end of Wed Dec 9.** The checkout is shared serially with ticket 54's stage 3, 56's stage D, 57 (whose stage 2 is due Tue Dec 8), 59, 60, 61 and 62, so this ticket starts only when the coordinator gives it the checkout. **The commitment is A1, A2 and B, each passing the full check and its independent review by the end of Wed Dec 9. C, D, E and F are optional:** they start only if the checkout is free, and a stage that is not passed by the end of Wed Dec 9 is held until after Gate 3 (Thu Dec 10 for the acceptance walk, Fri Dec 11). A held stage is not marked done and is not built on; the coordinator decides whether its work waits in the checkout or is set aside by the owner's word, and no branch or worktree is made. The order is made to stop cleanly: each stage leaves a site that can ship.

**Stage A1: the engine, pure TypeScript (about 2 to 3 hours). Nothing a person can see, and no bytes in the build, because nothing imports it yet.**
- Files: `wren-words.ts`, `answers/*.ts` (all entries W01 to W58: they are words and ids and need no screen), `match.ts` with the guard and `SITE_LABELS`, `targets.ts` (the list only), `wren-holder.ts`, `wren-shown.ts`, and the unit tests.
- Rows that must pass: MT1 to MT16, OG1 to OG11 (the credit parts wait for F), AN1 to AN4, AN7, AN8 and AN2 for W01 to W58, ST1, ST2, ST4 to ST7, TG1, HD1 to HD6, SC4, and every unedited oracle row.
- If the work stops here: the data and its tests are in and nothing shows.

**Stage A2: the dock, the panel and the shell (about 3 to 4 hours). It does not start until the owner has answered Question 1 (decision 20).**
- Files: `wren-avatar.tsx` (six poses, still), `wren.tsx` and its stylesheet, `tokens.css`, `frame.tsx` (the mount, the bottom space, `wrenShown`), `memory.tsx` (the holder), the one-stop edits to the specs that walk Tab, `e2e/wren.spec.ts` and `e2e/support/wren.ts`, and the new states "dock", "panel open" and "an answer" in `a11y-states.ts` and `a11y-table.ts`.
- Rows that must pass: DK1 to DK5, DK6 (without `Show me`), DK7 to DK14, PV1 (without a spotlight), PV2 to PV8, PR1, PR2, SC1 (the 15 screens; the dialog waits for C), SC2, SC3, SZ1 to SZ4, AX1 (rest, panel open and an answer, on Start, Enter and the picture), AX2 for the dock, close, chips and `Ask`, AX3, AX4 (dock, panel and log), AX5, AX6, AX7, AX9, AX11 for those states, and every unedited oracle row. The first-load measure goes in Comments.
- If the work stops here: Wren is in the corner of every screen except inside About, and answers in writing on all of them, with the refusals. It points at nothing (no "Show me"). A person can ask and read; nothing is highlighted yet.

**Stage B: the spotlight and the hop (about 3 hours).**
- Files: `spotlight.tsx`, `use-spotlight.ts`, the `data-help` attributes on Start, Enter, the picture and the shell (the foot's saved line, the two tabs, the h1), the Target ids of those screens, the hop through `navigate`.
- Rows that must pass: SP1 to SP18, CX1 to CX6, DK6 with `Show me`, PV1 with a spotlight, TG2 to TG4 and ST3 for these screens, AX1 (the spotlight state), AX2 for `Show me`, `Take me to …`, `Got it` and `Keep it lit`, AX4 (the card), AX10, MO4, and everything of stage A2.
- If the work stops here: Wren points, on Start, Enter and the money picture, from any of them to any other that can open. The owner's request for the spotlight is met on the three screens people use most.

**Stage C: the rest of the screens and About (about 3 hours).**
- Files: `data-help` and the target ids for the guided start (after ticket 54 stage 3), Update, Record, Request, the week sheet, the preview, Copy by hand, Continue, Clear, Examples and Food; `about.tsx` (the mount inside the dialog, the Escape rule, W-U20).
- Rows that must pass: AB1 to AB5, SC1 for the dialog, CX7, CX8, TG2 to TG4 and ST3 for every screen, AX1 for the new screens and for the dialog, and everything before.
- If the work stops here: Wren is on every screen and in About, with a spotlight on each. This is the owner's "on every screen" in full.

**Stage D: the "?" marks (about 1.5 hours).**
- Files: `help-mark.tsx`, the marks on Enter (four), the picture (three) and the guided start (one), the "Words on this screen" chips.
- Rows that must pass: HM1 to HM7, AN5, AN6, AX2 and AX8 for the marks, and everything before.
- If the work stops here: the owner's direction C addition is in, on the three screens where the hard words are.

**Stage E: motion and life (about 1.5 hours).**
- Files: the hop-in, the blink, the tilt, the wing, the ring's growth and pulse, the pose changes, all in the stylesheet and `wren-avatar.tsx`.
- Rows that must pass: MO1 to MO3, SC5, SP9, SP10 again, and everything before.
- If the work stops here: Wren works as before and moves only by pose swap. Nothing is lost but the charm.

**Stage F: the credit section and the landing hook (about 1 hour, after ticket 57 and, for SC6, ticket 59).**
- Files: `answers/credit.ts`, the credit chips, the credit target ids and the six "?" marks in 57's `credit.tsx`, `credit-route.tsx` and `glossary.tsx`, W-U21, the after-stage-F lines of OO1 and OO3, `useLandingOpen()` wired in `frame.tsx` if 59 landed after A2.
- Rows that must pass: CR1 to CR3, the credit parts of OG11, AN2 for W61 to W67, AN6 for the credit marks (six), ST1 and ST3 over the credit strings, TG2 to TG4 for the credit screens, AX1 on them, SC6, and everything before.
- If the work stops here, or ticket 57 has not landed: Wren is on every other screen. The credit section, once it lands, has Wren's dock with the "any" answers and the refusals (OO3's before text), and no credit definitions.

**Cut, if time runs out partway.** A cut is the coordinator's call, in this order.
1. Stage E, except the blink and the reduced-motion rules.
2. The "?" marks beyond Day 1 on Enter and "short" on the picture.
3. The `data-help` marks and spotlight targets of Update, Record, Request and Continue (W39 to W44, W50 and W51 keep their text and lose `Show me`), which are the least asked.
4. Stage F.

Never cut: the guard (OG1 to OG9), the privacy rows (PV1 to PV8), the print rows (PR1, PR2), the keyboard and focus rows (AX3, AX4, AX6), the reduced-motion rules (SP9, MO2), the click that does nothing (SP7), the bottom space (AX6), and the error boundary (PV8, SC3).

Risks. The first-load budget: Wren's size is the biggest cost of this ticket, and ticket 57, the landing page and the resume code add more (the resume code adds two libraries). The Escape rule inside the About dialog differs between browsers (AB3, AB4). Many specs get one more last Tab stop. The guided files are being edited by ticket 54 stage 3, so stage C's guided part comes last. A target's element may move when a screen is restyled; TG2 and TG3 catch that. Matching will miss phrasings; every miss is a sentence someone writes later, and NM1 and the chips carry the load.

## Acceptance

A box is ticked only with a test that ran and passed. The builder starts a row by seeing it fail.

- [x] Wren is in the corner of every registered screen and inside the About dialog, never on the error screen, never on paper, and not drawn while the landing page is open. Rows SC1 to SC4, PR1, PR2.
- [x] A person can pick a question or type one, and Wren answers from the written entries, with the entry on this screen winning. Rows MT1 to MT14, DK6 to DK10, AN1 to AN8.
- [x] The guard answers owing, debts, fines, court, eligibility, approval and fraud with a plain refusal and where to look, with no guess and no button. Rows OG1 to OG9, DK9.
- [x] "Show me" dims the rest and rings the thing for six seconds, with Escape, "Got it", a click that does nothing else, pause on hover and on a focus the person moves, and "Keep it lit". Rows SP1 to SP18.
- [x] Wren can point to another screen that can open, and says so plainly when it cannot. Rows CX1 to CX5, W-U15.
- [x] A small "?" beside the hardest words opens Wren on that word. Rows HM1 to HM6, AN5, AN6.
- [x] Nothing typed leaves the page or enters the address, history, storage, title or `window.name`; a reload and Clear my work empty the log. Rows PV1 to PV8, HD1 to HD6.
- [x] No model, no dependency, no network after the first load, no inline style in the build. Rows SZ1 to SZ4, SP15.
- [x] Every string passes the banned-phrase guard and the content rules, carries no figure or outside rule, and each label it names is on its screen. Rows ST1 to ST7.
- [ ] Wren's avatar is an original SVG with six poses and no image file. Rows AN8, SZ4, MO3 and a unit row that reads the six poses and finds no `image`, `href` or `style`.
- [ ] Accessibility: axe in every state, 44 pixel targets, keyboard only, no focus trap, names and roles, the dock covers nothing, reduced motion and forced colors. Rows AX1 to AX11, SP9, SP10, MO1 to MO4.
- [x] Dana's and Renee's figures and sheets are unchanged. Rows PR1 and every unedited oracle row.
- [ ] `vp run check` exits 0 on the final tree of each stage, and the first load stays within the limit in force; a raise has the owner's word, only goes up and is recorded.

## Not in this ticket

- **The optional AI mode.** A separate later ticket that needs its own decision under product invariant 6. This ticket builds the seam (`answerFor` returns an id or none) and nothing more.
- A model, an AI client, a key, a hosted avatar, a hosted font, a library for motion, or any new dependency.
- Voice, sound, speech, or a video or image of Wren. A generated or hand-inked picture of Wren for About is later.
- Direction B's walk-through ("Guide me"), direction C's top-bar search and its dotted trail from the bar to the target, and the "perched" state.
- A "?" on Food, Update, Record, Request, the week sheet or Continue. Only Enter, the picture, the guided start and the credit words.
- Answers about money owed, fines, court, eligibility, approval or fraud, beyond the refusals.
- An answer that states a person's own figure, date, count or status.
- A log that survives a screen change, a reload or Clear my work, and any export of the log.
- Another language than English.
- Learning from questions, counting them, or sending a missed question anywhere. A missed question is lost with the page, by design. If the owner wants to learn what people ask, that is a separate, consented ticket.
- Motion that adapts to slow devices and connections (its own ticket). Wren's motion uses only `transform` and `opacity` and honors reduced motion, so that ticket can slow or stop it.
- The landing page, its acts and its door (ticket 59). This ticket reads its `useLandingOpen()` and draws nothing while it is true.
- The credit section's own wording and sources (ticket 57). Stage F reads its reader view and adds no credit fact.
- The resume code, its QR and its camera (its own ticket).
- A change to `DESIGN.md`, the PRD, `docs/stack.md`, any fixture, or any figure.

## Questions for the owner

None blocks building. Each has a default.

1. **How many bytes may Wren add to the first load? Needed before stage A2 starts.** The coordinator's estimate is 18,000 to 24,000 gzipped, and the room left today is about 2,300 of 230,000 (from a build that may be stale), before ticket 57's raise to 250,000 and before tickets 59 and 60. **Default: up to 24,000 bytes; the limit is raised only with the owner's word, only upward, to the measure plus 1,500, each raise recorded.** The only way to add nothing is to load the answers later, which this ticket rejects (decision 20). Stage A1 can be built while this waits.
2. **Is "Stuck on this screen?" the right word for the dock?** **Default: yes.** The owner's critic chose it. Another word is a one-line change.
3. **Should the log follow a person from screen to screen?** **Default: no.** It is emptied on each screen change, so what was typed stays with the screen it was typed on (decision 8).
4. **Is six seconds right for the dim?** **Default: six, paused by hover and by a focus the person moves, with "Keep it lit" and Escape.** A longer time is a constant.
5. **Read the four refusals (OO1 to OO4) and the "where to look" in each.** OO1 points to About's own line ("It does not rank legal obligations or interpret court orders") and, after stage F, to the credit section; OO2 names the agency's role and the Food tab; OO3 points to the credit section after stage F; OO4 says this site gives no legal advice. None names a sender or tells anyone to follow one. **Default: as written.** This is wording about debt and eligibility, so the owner's read is the check.
6. **Where does Wren come in on the landing page?** The owner said not over its acts. **Default: Wren is not drawn while ticket 59's `useLandingOpen()` is true, and appears when the landing ends and the app is shown.**
7. **Which words get a "?"?** **Default: Day 1, plan end, card access and can be paid by on Enter; short, usable and not an all-clear on the picture; Day 1 on the guided start; and the credit words in stage F.** More marks add noise to forms that are already dense.
8. **Keep the name "Wren"?** It is the critic's working name. **Default: keep.**
9. **Should Wren ever open by itself, or nudge?** **Default: never.** The dock blinks three times when the page first loads and then rests.
10. **Is the dock's place at the bottom right right for a phone**, where it can sit over the lower right of a calendar? **Default: yes, as a 56 pixel round button, with space added under every screen so it covers nothing.**

## Proposed changes to CONTEXT.md

The coordinator may adopt these when the ticket lands. Nothing is edited here.

- Terms: **Wren**, the scripted helper in the corner. It answers from written entries, points with a spotlight, and is not AI.
- Key decision: Wren is scripted and runs in the browser. Its answers carry no person's figure, no fee, deadline, office or outside rule, and its refusal for money owed, fines, court, eligibility, approval and fraud is fixed. An AI mode needs its own decision under invariant 6.

## Comments

- Drafted 2026-12-06 for the coordinator from the owner's picks and the three helper prototypes (`A/NOTES.md`, `A/index.html` read for its matcher, spotlight and avatar, `C/NOTES.md`, `compare.html`), and a read of the code of that day: `frame.tsx`, `shell.tsx`, `screens.ts`, `screen-ids.ts`, `tabs.ts`, `memory.tsx`, `leave-rules.ts`, `history.ts`, `about.tsx`, `clear.tsx`, `start-entries.ts`, `enter.tsx`, `costs-section.tsx`, `plan-end-field.tsx`, `words.ts` (`planEndWords`), the words files of the guided start, Update, Record and Continue, `timing-request.ts`, `strings.ts`, `routes.tsx`, `food.tsx`, `copy.tsx`, `preview.tsx`, `week-sheet.tsx`, `money.tsx`, `calendar-key.ts`, `money-picture.ts`, `tokens.css`, `controls.module.css`, `banned-phrases.ts`, `scripts/export-checks.ts`, `scripts/check-export.ts`, `public/vercel.json`, `e2e/privacy-guard.ts`, `e2e/support/keyboard.ts`, `e2e/support/about-dialog.ts` and `package.json`.
- Not carried from the prototypes: Dana's own figures in the answers and the callouts ("Fri Dec 11", "$7 short", "10 days"), the "gap" and "all-clear" wording that would trip B10, the claim "Opening it does not apply" in a place the Food screen does not say it (it is kept only where `handoffLines` says it), and the draft line "I know this app" (the site says "site").
- Claims read from the code and not run: that every label an answer names is on its screen today (row ST3 is the proof, and the builder fixes the answer if a label is not there); the exact behaviour of `Skip to entering my money` (it is in `guided-words.ts` as `SKIP`); that Food's California screen is the one with a ZIP box; the text of the Enter finish button, which no answer names.
- Could not determine: the first-load size today (the `out/` folder read may be stale; the number moves with each ticket); whether the spotlight's use of `element.style.setProperty` is accepted under `style-src 'self'` in WebKit (the calendar already uses it for `--i`; row SP15 proves the spotlight's, and stage B stops there if it fails, in which case the fallback is a set of classes for a few fixed ring sizes, which the builder would bring back to the coordinator first); how Chromium and WebKit treat Escape on a modal `<dialog>` with a non-modal panel inside (rows AB3 and AB4); how ticket 59's gate will sit around `Frame` (written, not built: `landing-gate.tsx` does not exist yet); the exact export names of ticket 57's reader view (written, not built); the DOM of each Enter section and each Start door for the `data-help` attributes (the builder reads them, and an element that cannot carry an attribute gets its nearest wrapper); whether any spec uses a broad `getByRole('dialog')` or `getByRole('button')` that Wren's panel or dock would match; the size of Wren's real SVG.
- The estimates of hours and bytes are the coordinator's, unverified, and the builder replaces the bytes with a measure at the start of stage A2.
- Two things the coordinator may want to soften. The click on the veil does nothing else (SP7), which protects the page but means a person cannot press the ringed thing until the dim ends; the card's "Got it" is one press away. And `Keep it lit` and the pause on hover are there because a timed dim is a known problem for some readers (WCAG 2.2.1), not because the owner asked.

- **Reviewed 2026-12-06 by a zero-context spec reviewer; the ticket was changed as follows.** (1) W-U15 was false for most hop targets: it is now the neutral `That screen cannot open from here right now.`, decision 13 lists each screen's own gate, and rows CX6 to CX8 cover Food without a place and the guided start with and without a session. (2) The spotlight timer could never run, because focus starts on `Got it`: only the pointer and a focus the person moves now pause it (decision 10, SP3, SP5). (3) OO1 and OO2 assumed a notice and a chosen route and told people to follow a sender's instructions: they now use About's own line and `agencyLine`, and decision 22 forbids the instruction. (4) The first-load limit is the owner's call, is asked as Question 1 before stage A2, and is only ever raised (decision 20, SZ1). (5) The landing contract now reads 59's `useLandingOpen()`; `wrenShown(screen, landingOpen, error)` replaces `landingEnded`, and the dock is not drawn at all while the gate scales the app layer (decision 15, SC4, SC6). (6) The credit contract now follows 57: stage F places its own credit ids and marks, uses the screens `credit` and `credit-route` and the word "Credit bureau", and shows a definition only when the reader view is `ready` (decision 21, W-U21, CR1 to CR3). (7) and (8) Stage A is split into A1 (pure TypeScript, unit rows only, no visible change) and A2 (the dock and panel); every stage's row list holds only rows its entries and states can pass; the commitment is A1, A2 and B by the end of Wed Dec 9, with C to F optional. (9) Decision 4 now matches phrases on full tokens, skips an empty phrase and drops stop words only for the word bag (MT15, MT16). (10) OG1 leaves bare `fine` out of the "alone" part and OG7 expects a non-refusal. (11) An exact site label is mapped before the guard (`payments i owe`, the Continue headings, `fraud alert`; decision 5, OG10, OG11). (12) ST6 has literal patterns and W56 on its allow-list, "must pay" is gone from W06 and W23, decision 7 names W56, and OO2 no longer assumes a chosen route. (13) Labels fixed to what the screens show: W03, W07 and W36 now use "Opening a link is not applying." (`openingNotApplyingLine`), W05 names the "Week sheet" tab, W14 uses "the figures leave something out", W22 and W27 drop "gap", and ST3 now accepts any visible text. (14) The sticky top bar does not exist: SP17 and AX9 use a 16 pixel margin and the top 30 percent of the window. (15) The review text reached the builder cut off after "Several costs can be open at"; it was read against decisions 12 and 14, Target files, TG4, HM1 and AN6 and answered with the placement rules, one mark for a repeated word, TG4 as a browser row and HM7. The rest of that finding is not known and should be re-sent if there was more. Stands unchanged: W41's "Opening a link on this site records nothing." is not on a screen and is for the owner's read in Strings; the label map's grep of `src/ui` for other guard words is left to the builder.
- Answers, 2026-12-06. The owner's word, 2026-12-06, on leaving: "go with your suggested answers, if there is something that i didn't like or needs to change we'll discuss it then. just carry on." Every question takes its default (1 up to 24,000 bytes, the limit raised as measured on the owner's standing word; 2 "Stuck on this screen?"; 3 no log across screens; 4 six seconds; 5 the four refusals as written, for the owner's read at Gate 3; 6 not drawn while the landing is open; 7 the listed words; 8 keep "Wren"; 9 never opens by itself; 10 bottom right, 56 pixels, with space under every screen). Build order: after tickets 62 stage 1, 59, 57 and 60's stages A to C.
- Stages A1, A2 and B built 2026-12-07 from 1696c27, in one workflow: a build, three review lenses (behaviour, rules, look), skeptics on each finding, two fix rounds and a recheck, then the coordinator's change and full check. Stages C, D, E and F are not built.
  - **Rows:** A1's unit rows in `src/ui/wren/*.test.ts`, `scripts/wren-words-pin.test.ts` (it reads this ticket's tables and compares every chip, answer, callout, keyword, target and Strings-table string) and `scripts/wren-avatar.test.ts`; A2's and B's in `e2e/wren.spec.ts` and `e2e/wren-landing.spec.ts`, Chromium and WebKit on the built `out/`. SP10 is skipped in WebKit (no forced-colours emulation). SC1 covers the 15 screens and `credit`: the registry now holds 17 screens, because ticket 57 added `credit` and `credit-route`. Every Dana and Renee row passes unedited; no figure, domain or sheet file changed.
  - **Strings:** W01 to W58, W-U1 to W-U16, W-U20 and OO1 to OO4 (before F) word for word; no sentence invented. Keywords added so each chip finds its own entry (MT10): W10 `blank week sheet`; W29 `total`; W34 `print a sheet`; W45 `what is on my week sheet`, `my week sheet`, `week sheet`. `SITE_LABELS` beyond the ticket's four: guided "Payments I owe" to W15; continue "Costs I still owe", "Costs my sheet says are still owed", "Still owed day", "Still owed", "Add a still owed day", "Remove this still owed day" and "Which cost line says it is still owed?" to W50; update "Still owed" to W39. Left to the guard on purpose, with no answer written: the picture's "Owed later", the cost kinds "Old or dormant debt", "Debt with a collector" and "Court-ordered payment", and the record answers "Approved, as told to me" and "Not approved, as told to me".
  - **Size (Question 1):** 259,140 bytes at 1696c27; 274,990 after A2; 276,673 after the fix rounds, so Wren adds about 17,500 of the 24,000 allowed. The limit went 260,000 to 280,000 in four 5,000 steps on the owner's standing word, as in tickets 57 and 60, recorded in `scripts/export-checks.ts` and DESIGN.md together. This departs from decision 20's "measure plus 1,500" (278,173); the coordinator kept the 5,000 steps for one rule across tickets.
  - **Departures and limits:** `MARKED_SCREENS` is Start, Enter and the picture, so an answer elsewhere has no hop button and no W-U15 until stage C (CX6 to CX8 not built). Show me does not open the shut "Also note down" fold, so `enter-pay` and `enter-withdrawals` have no Show me while it is shut (SP12). When Wren shows, `--wren-room` (4rem from 64em) keeps the sticky side column above the dock, which moved PL11, PL11b and PL11c from 700 to 764 high. The a11y fixture exempts `[data-wren]` from the fixed-position ban and its label-in-name check ignores `.,;:!?`, so the ticket's dock name holds. A keyboard focus that lands under the dock scrolls clear of it, and the Tab walks end at the dock (K1 is now 33 stops).
  - **The coordinator's change after the workflow:** the review found that W-U3 ("Written answers, not AI. What you type never leaves this page.") scrolled out of view after the first answer. When the head and the notice take no more than a third of the panel, it now stays under the head (`.noticeStays` in `wren.module.css`; the sizes are read by a ResizeObserver in `wren-panel.tsx`), and the newest question scrolls to below it. Otherwise, as at 200% text at 640 by 800 or at 400% zoom, it scrolls with the log, so the question and its first line still fit and AX10 keeps its room. A first try keyed to a 40em window height failed the 640-by-800-at-200%-text row and was replaced. New row "W-U3 stays in view" in `e2e/wren.spec.ts`.

**2026-12-07, ticket 64.** Rows W16, W28, W32 and W33 now carry ticket 64's P29 to P32 (expected pay counts in the day figures, the owner's decision of 2026-12-07). W16's last sentence is its own line. W33's keywords gain `green circle`, `circle` and `back at zero` and keep the old ones, so a person who asks about Back on track still finds it.

**2026-12-07, stage C built** (guided start, Update, Record, Request, week sheet, preview, Copy by hand, Continue, Clear, Examples, Routes, Food, and the About dialog). Not committed; stages D, E and F are not built.
- **Marks placed:** `data-help` for `guided-skip`, `guided-day1`, `guided-owed`, `guided-income`, `guided-bank`, `update-extend`, `record-choose`, `request-print`, `sheet-sections`, `sheet-print` (week sheet and preview), `routes-places`, `food-zip`, `clear-button`, `about-keep-off`. `MARKED_SCREENS` now holds the 15 screens that are not credit screens (`credit` and `credit-route` wait for stage F, and a hop to either is not offered until then), so CX6 to CX8 are built. Copy by hand, Continue and Examples have no target of their own: their Show me is W02's `foot-saved`.
- **Departures from the Target ids table (`when` text only, ids unchanged):** `guided-skip` is on step 1 and on the last step while nothing is answered, not on every step; `guided-bank` is the Bank account option of the step "What I have" (there is no bank step); `update-extend` is the "Extend my plan?" choice, shown while the plan is shorter than 180 days, not only after the plan end. `guided-owed` is the step heading, `guided-income` the step's income line, `guided-day1` the plan line.
- **Review round 1 of stage C (2026-12-07):** (a) A hop is now offered only to a screen whose target is drawn on arrival: `Facts.arrives` (reply.ts) is false for the three guided targets on a later step (`LATER_STEP_TARGETS`, targets.ts), for `clear-button` while no work is held and for `record-choose` while there is no return. W17 and W16 asked from Start on an empty session now hop to Enter money and costs (`enter-bank`, `enter-pay`) as before stage C; W15 from another screen, W52 with no work held and W42 with no return answer in words with no button (rows CX9 in reply.test.ts and CX10 to CX12 in e2e/wren-screens.spec.ts). (b) The ring of `guided-owed` no longer covers the legend under it: 0.75rem of room under the step heading (`.stepHeadingRung` in guided.module.css, step 4 only). The ring of `guided-income` still covers the lower half of the heading above and the upper half of the legend below: 0.75rem of room above and below the line took the step 5 "Add another income" page to 953 pixels at 1280 by 800, over ticket 48's `ITEM_INCOME_LIMIT` of 945 in `e2e/guided-layout.spec.ts`, so it was taken out again. For the coordinator: raise that limit by 8, or accept the overlap while the spotlight runs. (c) `sheet-sections` is now on the legend of the group, not the group, so the card can sit below a ring that fits the window.
- **Open question for the owner, for the Strings read at Gate 3 (W40):** W40 says "Yes, when the day you counted is after the plan end." The screen offers "Extend my plan?" whenever the plan is shorter than 180 days, with the day counted before the plan end too, so Show me can ring a choice the answer says is not yet open. Case 1: Dana counts on day 3 of a 14-day plan, asks W40 on Update, and Show me rings the open choice. Case 2: on a 180-day plan the screen has no such choice, there is no Show me, and the answer still says "Yes". The words are the owner's and were not changed; the coordinator decides whether W40 keeps its Show me on Update until then.
- **About:** Wren is drawn inside the `<dialog>` while it is open and the page's own Wren is not drawn then (the log empties on both changes). Inside it Wren looks for targets only in the dialog and offers no hop (W-U15 answers "from here"). W-U20 is the third line of "What happens to what you type". Escape: Chromium and WebKit both close the panel first and About on the next press (AB3, AB4 pass in both). Chromium delivers no `cancel` while the panel, itself a dialog, is open, so a keydown read in the capture phase takes that Escape while the panel is open and no spotlight runs.
- **ST3 finding, not changed:** W05 (any screen) names "My week sheet", which is a label only on the screens that print it; "Week sheet", the tab, is on every screen that shows the tab. ST3 checks W05's tab label on those screens and its paper label on the picture, as stage B did. The answer's words were not changed.
- **Size (decision 20):** 284,588 bytes gzip against 285,000 after the review rounds (stage C adds about 1,000; Wren's own total stays near 18,500 of 24,000). No raise; only 412 bytes are left, so stage D will need the next 5,000 step.
- **Dock at 390:** no new control sits under the dock at rest, except that the week sheet's tall "What prints on my sheet" group (a 690 pixel box) reaches the dock's corner at the top of the page. The spotlight hides the dock. D3 and D4 are untouched. Stage E note: the page's Wren now remounts when About closes, so its hop-in must be keyed to the page load, not to the mount (SC5).

- **Review round 2 of stage C (2026-12-07):** the guided start reopens on the step the person left, so a hop to a guided target is offered only when the resume step has it (`GUIDED_TARGET_STEP` and `guidedTargetArrives` in targets.ts; held at step 2, W17 hops to the guided start's Bank account option; held at step 3, W13 hops to Enter).
- **The coordinator's decisions after the workflow (2026-12-07):** (1) The ring of `guided-income` covers half of the "Income" heading and half of the legend under the line while the spotlight runs. Room above and below the line was tried and taken out: it put step 5's Unemployment, Every month at 811 pixels at 1280 by 800, over the window ticket 48's GL2 holds every option to. The overlap stays, for the 6 seconds of a spotlight, as a known rough edge for the owner. (2) W40 keeps its Show me on Update until the owner answers the open question above: ringing "Extend my plan?" shows a choice that is really open, and the answer's condition only understates when it is. No words changed.
- **MB20 in `e2e/motion.spec.ts` (2026-12-07):** with stage C it failed in WebKit about 1 run in 10 (1 of 20 and 4 of 40 repeats; 20 of 20 passed on 8fa2220). The two animations it found were the hover lift (`box-shadow`, `transform`) of the Start door "Check my credit and identity", under the pointer left by the Close click, not anything the closing started. The page's own Wren is drawn again when About closes, and WebKit can then start the hover before the row reads. MB20 now leaves out an animation on an element under the pointer that is outside every dialog; anything in a dialog still counts. 40 of 40 WebKit and 10 of 10 Chromium repeats passed after it.
- **Stage C check (2026-12-07):** `vp run check` exit 0 on the stage C tree over 8fa2220: 555 files lint clean, 2859 unit tests, 284,588 bytes gzip, export checks on 22 files, Chromium 1145 passed, WebKit 1129 passed, a11y coverage ok, 9 of 9 tasks. Unverified: a real phone, a spoken screen-reader pass inside About.
- **Changed 2026-12-08 by ticket 61, stage 3a (D3), on the owner's word "yes to all five defects".** Decision 17's phone dock is gone below 40em and Ask Wren is a button in the top bar after the screen tabs; decision 16's dock inside About stays. Rows DK12 and AX6 are rewritten above for the two widths. DK1, DK2, DK3, DK13 and AX3 keep their words for the control that is drawn at the width of the test (at 360 the walk's last stop is the foot's Motion button and Ask Wren is the stop after the tabs). The keep-clear logic (`wren.tsx`, `clear`) now also keeps the page's focus clear of the open panel (ticket 61, D4), and the page keeps room under its last line while the panel is open on a phone. e2e rows changed: `e2e/wren.spec.ts` DK12 and AX6, `e2e/accessibility.spec.ts` K1, K2b, `e2e/enter-layout.spec.ts` EL6, `e2e/start.spec.ts` S17 and S21, `e2e/frame-layout.spec.ts` FR3, `e2e/example-people.spec.ts` EX1.
- **Stage 3a round 1 (2026-12-08, ticket 61, D3 and D4):** closing the panel with the pointer returns focus to the control (the dock, or the top bar's Ask Wren below 40em) without scrolling the page, so the place Show me pointed at stays in view; closing with a key (Escape, or Enter on Close Wren) focuses it with scrolling, so the focus is seen. On Start from 64em the quiet row keeps 15.5 rem clear at its right, so the dock's pill never covers the end of Print a blank week sheet in the first view. Below 40em the foot's dock room and the dock's focus scroll-padding are not applied, because no dock is drawn.

- **Stage answers-2 (2026-12-08): four answers on moving work to a phone, saving a PDF, no printer and Continue's code.** The owner approved the four lines in the conversation of 2026-12-08 ("short and sweet"). They are written below as rows of the Answers table, in the same columns, and `scripts/wren-words-pin.test.ts` reads them from here with the tables above (rows `W01` to `W58` and `W70` to `W73`). The ids are `W70` to `W73` because `W59` to `W69` are kept: `W61` to `W67` are the credit entries of stage F.

| Id | Chip question | Answer | Spotlight line | Target | Asked as |
|---|---|---|---|---|---|
| W70 | How do I move my work to my phone? | On your phone, open this site and choose Continue my work, then Scan a code. Point it at the square on this screen or your sheet. | Press this to scan a code. | continue-scan (continue) | get this on my phone, to my phone, continue on my phone, move my work, transfer my work, other device, scan a code, scan the code, qr |
| W71 | How do I save it as a PDF? | Press Print this sheet, then choose Save as PDF as the printer. On a shared computer, delete the file when you are done. | Press this to print. | sheet-print (week-sheet, sheet) | pdf, a pdf, save a pdf, save as pdf, save it as a pdf, save it as a file, download |
| W72 | I don't have a printer | At a library, ask a library worker to help you print. Or use Copy by hand to write the lines down. | Press this to print. | sheet-print (week-sheet), sheet-print (sheet), request-print (request) | no printer, i have no printer, dont have a printer, library, librarian, print at the library, where can i print, where to print |
| W73 | How do I use my code? | Put one word in each box in order, six words to a line. Press Space or Enter to move to the next box, or paste your whole code into the first box. / Choose Add another line if your code has more than six words. Once the first line matches, the rest of the lines open on their own. / Capital letters do not matter, and you can choose Scan a code to read the square instead. | Type one word in each box here. | continue-code (continue) | use my code, i do with my words, word boxes, one word per box, more than six words, add another line, paste my code, word order, order matter, no spaces |
| W74 | My code won't work | The last word of each line checks that line. If a line says check it, compare its six boxes with your sheet in order from left to right. / If a word says not a code word, look for a Did you mean button below the boxes or check its spelling on your sheet. / If a line is missing, choose Add another line. You can also choose Scan a code or type the numbered values below. | Check the marked boxes here. | continue-code (continue) | trouble with my code, code wont work, code error, code problem, code word, check it, match, line match, wrong word, missing word, did you mean, spelling, typo |

  - **Screens.** W70 is for `continue` and `picture`; W71 for `week-sheet` and `sheet` (the sheet preview, which is also the blank sheet's preview); W72 for `week-sheet`, `sheet`, `copy` and `request`; W73 for `continue`.
  - **The new target `continue-scan`** (Target ids, `continue`; `when` the camera is not on): the button Scan a code, `#code-scan` in `[data-scan-panel]`. W70 points at it on Continue and from another screen takes the person there. W70 has **no target on the money picture**: the code card's square is not pressed, and no approved spotlight line fits it ("Press this to scan a code." would be false there), so the picture's answer has no Show me until the owner gives a line for the square.
  - **W50 is kept and W73 is new.** W50's line is about the box of numbered values ("To continue on the website"), which Continue still shows, so it is not replaced; W73 is the entry for the code.
  - **The chip of W73 is new words,** `How do I use my code?`, made from the words of the screen's own heading (Use my code); the owner's list gave no chip for a new entry.
  - **Not changed:** the four suggested questions of every screen (the new entries are under More questions), and the matcher.
  - **Review round 1 of stage answers-2 (2026-12-08).** W73's keywords were cut to the phrases `use my code`, `my words` and `type the words`: its bare `code`, `words` and `square`, and `my code`, took About's `what words should i not type` from W58, Find food's `what code do i need` from W55, `is my code saved` from W02 on every screen, and gave the code answer to `what is the square` and `what do these words mean`, which had no answer. W70 lost the builder's `another device` (the owner's `other device` stays). Rows PA5 in `src/ui/wren/answers-phone-pdf.test.ts` pin W58, W55 and W02 on those questions. Still open for the owner, because the keywords are the owner's list: bare `move` on W70 takes `move a cost` (Enter, from W23) and `can i move it to another day` (Request, from W43); bare `save`, `file` and `printer` put W71 or W72 ahead of W47 ("The site keeps nothing") and W46 for `will you save my answers`, `does it save a file` and `my printer is not working`; and a hop to Continue is offered for W70 while work is held, where Continue shows only "Clear my work first" (it needs an `arrives` rule for `continue-scan`, which is how Wren answers and is held).
  - **Review round 2 of stage answers-2 (2026-12-08).** W73's `my words` and `type the words` are replaced by `i do with my words` and `words from my sheet`: the bare `my words` took `are my words saved` and `is my word list saved` from W02, `do you keep my words` from W47 and `i lost my words` from W04, and `type the words` with `words` put W73 level with W58 on `what words should i not type`. W70's builder phrases `my phone` and `on my phone` are dropped (`phone` and `get this on my phone` stay): they put W70 at 10.5 to 12 over W47 on `does my phone save it` and `will my phone keep it`, and now W47 is at least the Did you mean for the second and for the first on My week sheet, the sheet preview and Continue. `facts.arrives` in `src/ui/wren/wren.tsx` has a rule for `continue-scan` (true only when Continue can take work, the same test Continue uses), so no hop to a Continue that shows only Clear my work first; this is the new target's own fact, not a change to how Wren matches. Still open for the owner, because the words are the owner's list: bare `move` (Enter's `move a cost`, the request's `can i move it to another day`, Continue's `how do i move to the next step`), bare `save`, `file` and `printer` (W71 or W72 ahead of W47 for `does it save a file`, `save my plan`, and ahead of W49 for `no printer`, W02 for `is my file saved`, W52 for `delete the file`), and `does my phone save it` on screens other than the sheet and Continue.

  - **The coordinator, after review round 2 of stage answers-2 (2026-12-08).** The keyword lists of W70 to W73 were the coordinator's, not the owner's (the owner approved the answer lines). Single words took other entries' questions (`move a cost`, `a bank transfer`, `will you save my answers`, `is my file saved`, `are the words from my sheet saved`), so each list is now phrases: W70 `get this on my phone`, `to my phone`, `continue on my phone`, `move my work`, `transfer my work`, `other device`, `scan a code`, `scan the code`, `qr`; W71 `pdf`, `a pdf`, `save a pdf`, `save as pdf`, `save it as a pdf`, `save it as a file`, `download`; W72 drops bare `printer` (a bare `printer` on the week sheet gets W46, How do I print it?); W73 `use my code`, `i do with my words` (a phrase with `type` and `words` took About's `what words should i not type`; `type the words from my sheet` on Continue is answered by W50 or W45, which also say how to type the sheet back in). Rows PA6 in `src/ui/wren/answers-phone-pdf.test.ts` (18 questions that must not reach the four, and ten that must), seen failing first. The chip `How do I use my code?` is accepted on the owner's standing word.
- **Boxes read against the Comments, 2026-12-09 (housekeeping before Gate 3).** Stages A1, A2, B and C are built and each passed the full check (the last recorded: stage C, `vp run check` exit 0 on 8fa2220, 2,859 unit tests, Chromium 1,145 and WebKit 1,129 passed); stage 3a of ticket 61 and the answers-2 stage changed the dock and four answers after that. Ticked: the guard (OG rows, non-credit), "Show me" (SP rows), hops to another screen (CX rows), privacy (PV and HD rows), no model, no dependency, no network, no inline style (SZ rows and SP15), and Dana's and Renee's figures unchanged.
  - **Still open, and the Status stays `ready-for-agent`: stages D, E and F were not built.** Stage D, the "?" marks (`help-mark.tsx`, the marks on Enter, the picture and the guided start, "Words on this screen"; rows HM1 to HM7, AN5, AN6, AX8): box 6 and a part of box 2 (AN5, AN6). Stage E, motion and life (the hop-in, blink, tilt, wing, ring growth and pose changes; rows MO1 to MO4, SC5): box 10 (the avatar's MO3 row) and box 11 (the MO1 to MO4 part). Stage F, the credit section and the landing hook (`answers/credit.ts`, entries W61 to W67, six "?" marks, `useLandingOpen()`; rows CR1 to CR3, SC6, the credit parts of OG11, ST1 and ST3 over the credit strings): box 1 (the dock is not yet on the two credit screens' answers), box 9 (the credit strings do not exist, so "every string" is not met) and the credit half of the guard. Box 13, "`vp run check` exits 0 on the final tree of each stage", stays open for D, E and F. Under the owner's lock of 2026-12-08 these stages are held until after Gate 3 ("a stage not passed by the end of Wed Dec 9 is held until after Gate 3").
  - **For the owner's read at Gate 3, from the stage Comments above:** W40 ("Yes, when the day you counted is after the plan end.") against the screen's "Extend my plan?", which is offered whenever the plan is shorter than 180 days (the coordinator kept its Show me until the owner answers); the ring of `guided-income` covers half of the heading above and the legend below while the spotlight runs (a known rough edge); W70 has no Show me on the money picture, because no approved line fits the code card's square; the keyword lists of W70 to W73 are the coordinator's, not the owner's.
- **Stages D and F built and checked, 2026-12-11 (commit `cf8d22f`, branch `second-build`).** Review: PASS (4b5fcc53). Stage E (motion and life: `MO1` to `MO3`, `SC5`) remains held per owner-approved triage (2026-12-10), so boxes 10, 11, and 13 stay open honestly and Status remains `ready-for-agent`.
  - **Built (Stage D):** `src/ui/wren/help-mark.tsx` (inline SVG `?`, 44x44 px target, `screen-only` and print `display: none !important`, outside `<label>` and `<legend>`), placed on Enter (4 marks: Day 1 `W13`, plan end `W18`, card access `W21`, can be paid by `W22` on first open cost only), Money picture (3 marks: not an all-clear `W30`, short `W27`, usable `W29`), and Guided start (1 mark: Day 1 `W13`); `"Words on this screen"` chip group in `wren-panel.tsx` using `termsOf(screen)`; `askWord`/`onWord` focus-return wiring in `wren-holder.ts` and `wren.tsx`.
  - **Built (Stage F):** `src/ui/wren/answers/credit.ts` (`W61` to `W67` reading live `creditReader(today)` meanings when ready and returning `W-U21` when stale, withdrawn, or missing); 7 credit targets (`credit-questions` on `credit.tsx`, `credit-word-*` + 6 `?` marks in valid HTML5 `<dl><div>` rows on `glossary.tsx`, hidden when not ready); `OWN.credit` and `OWN['credit-route']`; `SITE_LABELS` `'Fraud alert'` -> `W66` on credit screens only; `reply.ts` excludes `credit-route` hops (decision 21) and adds `OO3` Stage F refusal with `here`/`hop` point to `credit` (`credit-questions`); `OO1` debt-section sentence gated on `creditReadsConfirmed` (`false` while `credit-debt` is withdrawn); `'credit'` and `'credit-route'` added to `MARKED_SCREENS`, `WREN_SCREENS` (`e2e/support/a11y-table.ts`), and `e2e/wren-screens.spec.ts`.
  - **Bug fix carried from Ticket 20 review:** `arrives('clear-button')` in `src/ui/wren/wren.tsx` now checks `cardBill.holds()` and `guideQuestion.holds()` alongside the other draft holders, matching `clear.tsx` and `memory.tsx`.
  - **First-load limit:** Raised 1 step from `335,000` to `340,000` B gzip in `scripts/export-checks.ts`, `scripts/export-checks.test.ts`, and `DESIGN.md` on owner standing approval (2026-12-10); measured `337,356 B` gzip (`2,644 B` headroom).
  - **Tests & rows covered:** Unit rows in `src/ui/wren/answers.test.ts` (AN2, AN5, AN6, CR1-CR3, ST1-ST7), `wren-words.test.ts`, `match.test.ts` (OG11 credit), `reply.test.ts` (decision 21, OO3 point), `wren-holder.test.ts`, `scripts/wren-words-pin.test.ts`, `scripts/a11y-coverage-checks.test.ts`; browser rows in `e2e/wren-marks-credit.spec.ts` (HM1-HM7, AN6, AX1/AX2/AX8, PR1, Words on this screen, CR1, CR2 including stale `credit-route`, OO3 hop, OG11, card-bill `clear-button` arrival) and `e2e/wren-screens.spec.ts` (`credit`, `credit-route` SC1/TG2-TG4). Pinned Tab-walk expectations updated for the new `?` stops in `e2e/accessibility.spec.ts` (K1), `e2e/enter-balances.spec.ts` (B12), `e2e/enter-costs.spec.ts` (C11), `e2e/enter-mockup.spec.ts` (EM5), and `e2e/guided-start.spec.ts` (QB12); no Dana or Renee figure or oracle expected value changed.
  - **Check (`vp run check` exit 0, 10/10):** lint 745 formatted / 679 clean; unit 211 files / 3,700 passed (4 skipped, 1 todo); export checks passed on 32 files (337,356 B / 340,000 B gzip); Chromium 1,589 passed (7 skipped); a11y coverage ok; WebKit 1,551 passed (45 skipped).
  - **Held / unverified:** Stage E (`MO1` to `MO3`, `SC5`) remains held; `OO1` debt-section sentence remains gated off while `credit-debt` is withdrawn pending Ticket 57 owner source reads; real phone / VoiceOver pass remains with Gate 3.
