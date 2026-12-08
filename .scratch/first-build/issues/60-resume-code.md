# 60: The resume code

**What to build:** A person can leave and come back without an account, using a code that holds the numbers they entered. The code is shown as plain words from one fixed list of 1,024 words, four to a line, and the last word of each line checks that line, so a typo is pointed at its line. The words are on the money picture and on the printed week sheet. "Continue my work" gets a "Use my code" part: the person types or pastes the words. In the last stage the same code is also drawn as a square (a QR code) on the money picture and on the printed sheet, and "Continue my work" can read the square with the device's camera inside the page ("Scan a code": computer to phone, paper to phone). A phone-only person selects and copies the words, or writes them down, and pastes or types them back later. The code never goes into a web address, storage or a log, and the camera keeps no frame.

What the code carries is exactly what the paper's return values carry: the code is made from `toReturnValues(session, chosen)`, the same call the sheet's return block uses, and reading a code gives back that same `ReturnValues`. A two-bit mark in the code's header says whether the numbers are a fictional example's; it is not part of `ReturnValues`. A code from another format version is refused with a message that says so.

**Built in five stages, each of which ships, and it can stop after stage A, B, C or D.** Words first, then the square and the camera together, so no screen promises a feature that is not there. See Size and schedule risk.

**Blocked by:** 54, 56

**Ordering:** 54 (stage 2 is done and is all this needs: the incomes of `ReturnValues`), 56 (done: the screens it adds to). Two owner answers gate stages: Question 1 before stage B starts, Question 2 before stage D starts (see Questions for the owner).

**Status:** ready-for-agent

**Phase:** 3

**Verify:** 2

**Verify note:** stages A to C are tier 2. Stage D edits the privacy lint rules, the source scan and the allowlist test, which the spec makes tier 3, so stage D is handed over as its own tier 3 review with the owner's sign-off. See Question 11.

**Decision references:** the owner's picks of 2026-12-06, from the resume code prototypes (`team/prototypes/2026-12-06/resume/`, direction A "Text and QR" and direction B "Words"): "go with the critic's picks", with the changes recorded in the spec's Revised Plan: the code is "plain words from a fixed list (direction B's idea), checked line by line so a typo is pointed at its line; the same code as a QR on screen and on the printed sheet; and a 'Scan a code' choice in 'Continue my work' that reads the QR with the device's camera inside the page, so a person can move from a computer to their phone, or from paper to a phone. A phone-only person copies the words or writes them down, and pastes or types them back. The code never goes into a web address. A short code backed by a server belongs with accounts, later." The owner's word on the libraries: "yes, add qrcode and jsQR" (2026-12-06). The owner's word on the schedule: "move the freeze, i think we can do this" (feature freeze the end of Wed Dec 9, project end Fri Dec 11). The owner's wish for the app: simple and easy, and also a nice, user friendly, cool app; look and motion are means the owner can trade, privacy, money correctness, accessibility minimums and honest wording are kept. `docs/product/PRD.md`: FR03, acceptance check 8 ("A fresh browser reproduces the remaining forecast from printed dates, balances, unpaid occurrences, assignments and family/hardship effective terms"; "No file or stored record is required") and both fixture tables. Product invariants 1, 2, 4, 5, 6, 7, 8; authored-content rules 5, 6, 7. The spec's "Privacy by construction" table (clipboard, storage and downloads are banned; "A change to the allowlist test, the privacy lint rules, the privacy guard's checks or the policy is always a tier 3 ticket"). Tickets 17 (the return block), 27 (Continue my work), 54 (incomes on paper) and 56 (the mockup).

## What the coordinator's readers found

- `toReturnValues(session, chosen)` (`return-values.ts`) is the one place the paper's values are made: plan start and length, the counted day, cash, card and its access, withdrawals, the incomes (`income` and `moreIncome`), one `ReturnCost` for each line from line 9 (label, amount, schedule, how it can be paid, who pays, kind, issuer, and still-owed days), the timing requests, the bank accounts, and the chosen action summaries. `replayReturnValues(values)` sends them back through `apply` and gives the session. Paper has no "not entered": `onPaper` turns it into unknown. `countedTime` is printed and never read back. Paid marks, notes, ids, the "I'm not sure" plan, the hardship request and the fictional mark are not on paper. `Session.fictional` (`'dana'`, `'renee'` or null) is set only by the `loadExample` command.
- Continue's screen is a form of numbered boxes. `rebuild(draft)` checks the boxes, makes `ReturnValues` with `returnValuesOf`, calls `replayReturnValues`, asks `updateQuestions` for the past costs, and the screen then shows `ResultView` and the "Show my money picture" button. `continue.tsx` shows the result only when `shown !== null && plan !== null`, and `plan` comes from the boxes (`planOf(draft)`), which a code leaves empty. `press()` also sends `commandsFor(...)` through `dispatch` and writes `holder.write({ draft, stored })`, and `canContinue` blocks Continue while work is in memory unless `slot.stored === session`. The request notes (`questionsWithoutRequest`) read the boxes' cost rows. A code therefore needs its own small path into the same result part: decision 2.
- The week sheet is a list of sections picked by tick boxes (`section-options.ts`). Its model (`packages/sheets/types.ts`) is "frozen: later tickets may add a kind, never rename or remove one". The return block is a boxed section whose lines also print in the plain-text "Copy by hand" view.
- **The first-load limit has about 2.3 KB left.** `FIRST_LOAD_LIMIT_BYTES` is 230,000 (`scripts/export-checks.ts`). The built `out/` on 2026-12-06 is `index-p_ZftUIF.js` 209,159 bytes gzip, `index-D3QOQtGd.css` 17,874 and `index.html` 677, which is 227,710 (measured with default gzip; the check uses level 9 and may read a little lower). The word list and the codec (stage B) will not fit under it, and `qrcode` (stage D) adds more. `jsQR` is far larger and stays out of the first load. The landing page and the helper tickets spend the same budget.
- **The security rules stop several things the prototypes did, and the ticket plans for each.**
  1. The policy (`public/vercel.json`) has `default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'` and no `img-src`, and `check-export` rejects the text `data:` in the document, so a QR cannot be an `<img>` or a data address: it has to be drawn as SVG elements.
  2. `navigator` is banned in every file under `src/` (`BANNED_GLOBALS` in `vite.config.ts`; row B17 of `scripts/source-bans.ts`), and the camera is `navigator.mediaDevices.getUserMedia`.
  3. The spec bans the clipboard ("Storage APIs, cookies, service workers, clipboard and downloads are banned"), so the prototypes' "Copy the words" button cannot exist as drawn.
  4. `Worker` and `Image` are banned too, so the scanner runs on the page's thread and nothing builds an image object.
  5. **The source scan (`scripts/source-bans.ts`) stops the libraries and the camera markup as well.** `importProblems` lets files under `src/ui/` import only `react`, `react/jsx-runtime`, `react-dom` and `react-dom/client` (row I4), and any other package is row I5, so `import { create } from 'qrcode'` fails `vp run check`. Row B27 bans `import(` in all of `src/`, which the lazy load of `jsqr` needs. Row B31 bans a `<video>` tag, which the camera view needs. Row B44 allows `window` only for `print()`, and lint bans `globalThis` and `self`, so the page cannot look for the browser's own reader through them: the reader is found with `typeof BarcodeDetector !== 'undefined'`. TypeScript's DOM library has no `BarcodeDetector`, so a small declaration is needed. Each of these needs one named, narrow exception in stage D, with planted violations that prove the ban holds in every other file (decision 10).
- **The prototypes carry far less than the paper does.** Direction B's "16 words for Dana" packs cash, card, plan dates and four costs by category. Direction A's 14 groups do the same. Neither carries the cost's name, the incomes (kind, how often, usable day, how paid, confirmed), withdrawals, the bank pockets, still-owed days, requests or action summaries, which the paper carries. This ticket's code carries all of them, so it is longer: see Dana's length below.
- The ticket 54 text records the build at the end of its stage 2 at 224,770 of 225,000 bytes; the limit has since been raised to 230,000.

### Dana's real length

Estimated by hand from the bit counts of a throwaway script (not shipped) that applied the layout in decision 4 to the values of `danaExampleSession` and the other sessions named, then corrected for the header (word 1 and the two-bit fictional mark, 12 bits) and for lines that always hold four words (decision 3). The real codec is measured at stage A:

| Code | Data bits (after the header) | Lines | Words in all |
|---|---|---|---|
| Dana, as the example loads (cash $140, card $38 available, four costs, one unknown expected pay) | about 253 | 9 | 36 |
| Dana and a request to move the family payment | about 360 | 13 | 52 |
| Dana and a checking and a savings balance | about 285 | 10 | 40 |
| Renee (cash $150, no card, two costs) | about 144 | 6 | 24 |
| A heavy plan: eight costs, one with a typed name, two incomes, both bank accounts, one request | about 746 | 26 | 104 |

Lines needed = the data bits plus 12, divided by 30, rounded up. That is about 2 times direction B's 16 words for the same person, because the paper carries more. Words average about 6.4 letters, so Dana's code is about 230 characters to type. Typing it is the slow way. The paste, and in stage D the square and the scan, are the quick ways, and the page says so. If the owner finds this too long to type, the levers are in Questions 6 and 7.

## Coordinator's decisions

Each is the coordinator's, by recommendation, for the owner's read at Gate 3.

1. **The code is made from `ReturnValues` and is read into `ReturnValues`, so it equals the paper by construction.** `encodeResume(values, fictional)` takes what `toReturnValues(session, chosen)` returns and the session's `fictional` mark (`ExampleId | null`), and `decodeResume(words)` returns `{ ok: true, values, fictional }` with the same `ReturnValues` type. The sheet's code and its return block are built from one call, with the same `chosen` parts. The card on the money picture uses `toReturnValues(session)`, so it carries no action summaries. Left out, as on paper: `countedTime`, the paid marks, the notes, record ids, "I'm not sure" and the hardship request. **The fictional mark is carried, in the header and outside `ReturnValues`, so paper equality still holds.** Rule 5 says "Fictional people stay labelled Fictional on screen and on paper", and a presentation will most likely scan or paste Dana's code. The mark is read back and Continue's result says so (R61). A session rebuilt by `replayReturnValues` has `fictional` null, because only `loadExample` sets it, so the money picture after Continue does not show Fictional for a rebuilt Dana, exactly as it does not for a rebuilt Dana paper today. Closing that gap needs a change in `apply.ts` or `types.ts`, which this ticket does not edit: Question 12. Rejected: a second, smaller set of fields for the code. It would let the code and the paper disagree, which acceptance check 8 forbids.
2. **A code is read through the rebuild that exists, with its own short path into the same result part.** Decoded values go to `replayReturnValues`, then `updateQuestions` (a `rebuildFromCode(values)` in the new `code-form.ts`; `continue-form.ts` is not edited). Then the code path in `continue.tsx`:
   - takes the plan from `values.planStart` and `values.planLength`, not from the boxes. `Shown` gains `plan: PlanWindow` and `fromCode: boolean`, and the result part reads `shown.plan`;
   - sends the commands through the same `send(commandsFor(replay.commands, questions, new Map()))`, so the session is rebuilt the way the boxes rebuild it, and a failed send clears and says `saveFailed`;
   - writes the slot as `holder.write({ draft, stored: last })` with the boxes' draft untouched, so `canContinue` still finds `slot.stored === session`;
   - passes an empty map of request notes, because the notes read the boxes' cost rows. This is a known small loss, recorded in Not in this ticket;
   - shows R61 above the result when the code's mark says fictional, R63 as the result heading, R48 as the prompt and R47 as the status, and in place of "Change my values" a button R62 that closes the result and puts focus in the words box, the words still there.
   A code gives the figures of the day it was made, as a sheet does; to put in today's balances the person uses Update from today afterwards. "Change them first" (fill Continue's boxes from the code so a value can be edited before the rebuild) needs the inverse of `returnValuesOf`, which does not exist; it is stage E, and the first thing cut.
3. **The format has one frozen word list, lines of exactly four words, and one version that reads.** The list is 1,024 words, 10 bits each. A line is three data words and one check word, and every line has four words. Word 1 of every code holds the version (4 bits) and the number of lines (6 bits, so at most 63 lines, 252 words, and at least 1). The data bits run on from word 1 across the data words of all the lines, and the last line is filled with zero bits to its three data words, so a code is always a whole number of lines (that is 0 to 29 padding bits, every one zero when read). The check word of line k is the sum, mod 1,024, of each of its three data words times an odd weight, plus the line's place k times an odd weight, plus, for lines 2 and on only, the number of lines n times an odd weight. The five weights are fixed at stage A and then frozen. **Why every single wrong word is caught:** a change to one data word changes the sum by an odd weight times a non-zero difference, which is never 0 mod 1,024. Word 1 is one of those data words. Its version bits and line-count bits are inside it, so line 1's check has no separate term for the number of lines: that term would add a second change from the same word, and the two could cancel. A change to a check word is a mismatch by itself. Two words changed together may slip through, and the page says only what it knows. Only version 1 is read. A version below 1 is "earlier" and above 1 is "later", and both are refused with their own message (R45, R46). The structure above, the word list and the check are frozen from the first printed sheet: a change to any of them is a new version and a new ticket, and a golden code of Dana and one of Renee are pinned as literals in the tests (decision 15). Rejected: direction A's letters and digits. The owner chose words.
4. **The layout of the data.** All numbers are bit-packed, most significant bit first, after word 1:
   - The fictional mark: 2 bits (0 none, 1 Dana, 2 Renee; 3 is not valid and reads as R44).
   - A day is 1 bit and then either 8 bits (days from the plan's first day, 0 to 255) or 13 bits (days from 2026-01-01, to 2048). The plan start is always the 13-bit form. A date outside 2026-01-01 to 2048-06-05 cannot be coded.
   - An amount is 2 bits for its kind (known, unknown, not entered, not applicable). A known amount is then 1 bit (whole dollars or cents), 5 bits for the number of bits in the value, and the value. Zero is a known amount and is not an unknown one.
   - Plan length less one (8 bits), the counted day, cash, card, card access (2 bits, only when there is a card), the bank accounts (a presence bit for checking and for savings, each with its amount and its counted bit), then the lists: withdrawals, incomes, costs, requests, action summaries. Each list starts with a count: 2 bits, and 3 means "3 or more", then 6 more bits.
   - An income is its amount, its pay day and its usable day (each a known bit and a day), how it is paid (3 bits), confirmed (2 bits), kind (3 bits: 0 is "no key", the paper's Pay from a job) and how often (3 bits: 0 is "no key", the paper's Just once). A key that is absent on paper is absent after reading, so the values are equal by `toEqual`.
   - A cost is its name, amount, schedule (2 bits for once, no date, daily or monthly, then the days; a daily line that starts on the plan's first day and runs to the plan end is 3 bits), how it can be paid (3 bits), who pays (1 bit "as the method says", else 2 bits), kind (3 bits), issuer (2 bits) and the still-owed days (a count, then two days each).
   - A name is 1 bit. 0 means one of 13 names in a table written into the codec: Food, Bus, Bus or transport, Contact, Family contribution, Essentials, Credit card minimum, Rent or housing, Phone, Child support, Collection payment, Credit card bill, Release card fee (4 bits). 1 means typed text: its length (6 bits, 0 to 60) and each character in 6 bits from `a-z`, `A-Z`, `0-9` and the space, with the 64th symbol meaning "the next 16 bits are one character". The table is a copy of the words in `guided-words.ts` and the fixtures, kept in the codec on purpose: a later change of wording on a screen must never change what an old code means. A test fails when the screens' option names and the table differ, so a changed option is noticed and chosen about.
   - A request is the cost's line (7 bits), its status (3 bits), the proposed installments and the installments in effect, each with its day, cents and paid mark. An action summary is its subject, its route (an index into the two route ids and none, copied into the codec), its channel (an index into the six channel ids and none, likewise), and its facts. A route or channel id that is not in the table cannot be coded (decision 5 names what then happens). Line numbers are not stored: they are rebuilt from `returnLineNumbers`.
   - The padding after the data is zero bits, fewer than 30, and every one of them must be zero when read. A data section that ends inside a field, or a count that promises more than the bits hold, is R44.
5. **A code that cannot be made is said so, never cut down.** `encodeResume` returns `{ ok: false, reason }` for a date out of range, a list too long to count, more than 63 lines, or an id not in a table. The card then shows R11, and the sheet leaves the code off its page and says R11 in its place. Nothing is rounded or left out to make a code fit.
6. **Stage D only: the square holds the same code in a compact spelling, never a web address.** Each word is written as two characters, its number 0 to 1,023 as two base-32 digits from `0-9A-V`, with nothing between them. Dana's code is about 72 characters, which the QR standard's alphanumeric mode holds at error correction M in a square of about 33 by 33 modules (version 4, to be measured), against about 53 by 53 if the square held the words. The heavy plan is about 208 characters (about 49 by 49) against about 90 by 90. A smaller square scans better from paper and from a screen. The cost is that a phone's own camera app shows letters and digits, not words; only Continue's scan, which reads them as the same lines with the same checks, can use it. The square never holds a web address, because a web address would put the code in a URL (invariant 5). The text read from a square is never shown, never opened and never put in an address; if it is not a code from this site, R56 is shown and nothing of it is echoed. Rejected: the words as the square's text. It makes the square about 4 times the area and the paper harder to scan.
7. **No clipboard code and no Copy button.** The spec bans the clipboard and the owner asked that a phone-only person "copies the words". The words are plain selectable text in one block (`user-select: all`), so a tap or click selects every word and the device's own copy does the rest (R5). The owner can lift the ban for a Copy button (Question 3); that is a tier 3 change and is not built here.
8. **Where it appears, by stage.**
   - The money picture (stage B): a card after the calendar and the day panel, "Keep my place" (R1 to R5, R8, R9, R11 to R13), shown only when a code can be made. Never on Start, the landing page, Enter, the guided start or Update, and never when there is no plan or no count. Stage C adds its button R10. Stage D adds the square, R6 and R7, and swaps R8 for R8d.
   - The week sheet (stage C): a new section and tick box "Code to continue later" (R14), after "Return values, to continue on the website", ticked on Start like it. It is a new block kind `code` in the sheet model (a kind is added, none renamed), drawn by `SheetView`, and printed in the plain-text "Copy by hand" view as lines of words with no square. Never on the blank week sheet. Stage D adds the printed square (R19) and swaps R14, R16 and R18 for R14d, R16d and R18d.
   - Continue (stage B): a "Use my code" part above the boxes, with the boxes below it unchanged. Stage D adds "Scan a code" and swaps R21 for R21d.
9. **What Continue says about the words.** The text is read as letters only, in order (any Unicode letter, lower-cased), so capitals, spaces, commas, dashes, line breaks and the printed line numbers do not matter (the numbers are digits and are ignored, and the word "line" straight before a number is skipped, so a paste of the plain-text view reads). The words are cut into lines of four by their order, not by the typed line breaks. T is the number of words typed. The checks run in this order, and the first that finds a problem sets the message, with the lines shown as chips (R28 to R31) underneath:
   1. An empty box (no letters): R32.
   2. A word not on the list: one word R33, several R34, with its line and place, and up to three nearest code words as buttons (R35, R36, R37; a word is "near" within two single-letter changes, swaps counted as one).
   3. T below 4, so line 1 is not whole: R41 for line 1.
   4. Line 1 does not match, so the number of lines is not known: R43. No other line is judged.
   5. The version in word 1: version 0 is R45, above 1 is R46. A version that is not 1 is refused here, before any count or line is judged, because a later version may have a different structure.
   6. The count of words against the code's number of lines N:
      - T above 4N: R42.
      - T below 4N, T not a multiple of 4, and every whole typed line matches: the last line is short, R41 for line ⌈T/4⌉ with {k} = T mod 4.
      - T below 4N otherwise: R40, with {total} = N, {have} the number of lines typed (a short last line counts) and {from} the first whole typed line that does not match, or the number of whole lines typed plus one when all of them match. A missing or doubled middle line moves every line after it, so this step comes before the line-by-line step.
   7. T equals 4N and one line does not match: R38; several: R39. The other lines are chips that match.
   8. Every line matches and the numbers cannot be read (the data is cut short, a count promises more than the bits hold, the padding is not zero, the fictional mark is 3, or N is 0): R44.
   9. Read: R47.
   A message never echoes a typed word. The error summary takes focus, as Continue's does today, and the typed words stay where they are: only the lines named need a look.
10. **The camera (stage D).** "Scan a code" asks the browser for the camera only when pressed (`facingMode: environment`, no sound). It uses the browser's `BarcodeDetector` when `typeof BarcodeDetector !== 'undefined'` and it lists `qr_code`, and otherwise `jsQR`, loaded then with a dynamic import so it is not in the first load (decision 11). Frames are drawn to one small canvas (long side at most 640 pixels), read about 8 times a second, and dropped: nothing is stored in state, nothing is turned into an image file, URL or blob, and `MediaRecorder`, `ImageCapture`, `toDataURL`, `toBlob` and `createObjectURL` appear nowhere. The camera is stopped, every track, the moment a code is read, when "Stop the camera" is pressed, when the person leaves Continue, and when the page is hidden. The camera code is one file, `camera.ts`. **This is a change to the privacy lint rules and the source scan, so stage D is tier 3 work (Question 2). The exceptions, each named and narrow, each with planted violations that prove the ban holds in every other file:**
    - `navigator.mediaDevices` and nothing else of `navigator` in `src/ui/screens/continue/camera.ts` only (the lint override in `vite.config.ts`, and row B17 of the scan, which still bans every other `navigator` use, `navigator.clipboard`, `sendBeacon` and `serviceWorker` included, in `camera.ts` too);
    - `import('jsqr')` (row B27) and the `jsqr` package (rows I4 and I5) in `camera.ts` and in `src/ui/parts/qr-square.test.ts` only;
    - the `qrcode` package (rows I4 and I5) in `src/ui/parts/qr-square.tsx` and `qr-square.test.ts` only;
    - a `<video>` tag (row B31) in `src/ui/screens/continue/scan-panel.tsx` only. The element is `muted` with inline play, so `jsx-a11y/media-has-caption`, which `vite.config.ts` sets to error, passes for it; a planted `<video>` without `muted` still fails;
    - a declaration of `BarcodeDetector` in `src/barcode-detector.d.ts`, because TypeScript's DOM library lacks it.
    Whether the built page's policy lets a `<video>` show a camera stream is read at the start of stage D on the built `out/`, on the page, not assumed: a camera stream is not fetched, so the policy should not block it. If it does, the work stops and the owner is asked, because the policy is the owner's. Also read then: that the build's second script file, requested only by the dynamic import, passes `check-export` and the policy's `script-src 'self'`.
11. **The libraries and the budget.** `qrcode` (MIT) is in the first load from stage D: only its encoder (`create`) is used, and the squares are drawn as SVG paths by the app. `jsQR` (Apache-2.0, no dependencies) is not in the first load: it is a separate file requested once, from the same origin, when "Scan a code" is pressed and the browser has no reader of its own. That is one request after the first load. CONTEXT.md says "nothing is requested after the first load"; this changes it for this one file, and the privacy checks already allow a same-origin GET with no query string (Question 4). Both are pinned to an exact version in `package.json`, the lockfile is committed, and the library names are listed to the owner here: `qrcode` 1.5.4 and `jsqr` 1.4.0 are the latest on the npm registry, read on 2026-12-06 (npm registry entries `qrcode/latest` and `jsqr/latest`: `qrcode` depends on `pngjs`, `yargs` and `dijkstrajs` and maps its browser entry to `lib/browser.js`, which does not use `pngjs` or `yargs`; `jsqr` unpacked size 279,741 bytes, no dependencies). Whether `jsqr` is still maintained, and what each adds to the built file, are to be read at the install. The two licences are listed in About (R60), after the builder reads each licence's text. The owner's allowlist test (`scripts/no-model-sdk.test.ts`; its runtime list is "exactly react, react-dom") names the allowed packages and gets `qrcode` and `jsqr` added in stage D: a tier 3 change to a test, by name, with the owner's word of 2026-12-06 as its reason. No types package is added; a three-line declaration file in the app covers `create` (Question 9).
12. **Privacy.** The code is derived from the session and lives only in render state. It is never put in `history.state`, the title, an address, a cookie, storage, a request or the console, and the privacy guard checks that on the built site, with the code's own words (and from stage D its compact text) as seeds. The text box and the camera view do not autocomplete or spellcheck. A reload clears the words from the screen, as it clears everything. The page says what a code is: anyone who sees it can read the numbers (R8, R18).
13. **Look and motion.** The card, the Continue part and the printed part follow the mockup through the shared surfaces, buttons, fields and tokens, not the prototypes' look (the owner's word of 2026-12-05: the mockup is the design source). The words sit in four columns of lines with a line number, in the serif face, on the card; in stage D the square is on a white box so it scans, in the darkest ink the tokens have. Motion is CSS only and off under `prefers-reduced-motion`: each line's words settle in one after another when the card appears or the code changes, a line's chip fills in as it matches, and the camera frame has a slow sweep while it looks. No motion library is added. Stage E and the cut list say what goes first.
14. **A fictional example's code carries a note.** On the card, R12 reads as Fictional like the picture does. On Continue, R61 shows over the result of a code whose mark says fictional. On paper the strip already says FICTIONAL.
15. **Tests pin the format, once the owner has read the word list.** Dana's code and Renee's code are written into the tests as literals, and the word list's SHA-256 is pinned (row RW4), the first time stage A passes. **These literals are provisional until the owner has read the list** (Question 7): the test file says so in a line above them. The owner reads the list, with the 14 replacements already made, by the end of Mon Dec 7. After the owner's word ("frozen" or a list of changes), the builder may re-pin the golden codes and the hash once, and records the date and reason in the Comments. **Stage C does not start before the list is frozen**, because stage C is the first stage that puts a code on paper. After that the literals are never regenerated; if they fail, the change is a defect or a new version, not an edit to the literals. If the owner has not answered by the start of stage C, the coordinator freezes the list as built and says so in the Comments. The Dana and Renee tables of the PRD stay the oracle for the figures: a code of Dana's session, read and replayed, must give the PRD's figures. If a test disagrees with a PRD figure, stop and ask the owner.

## Where this meets the rules

| Where | What could go wrong | How this ticket handles it |
|---|---|---|
| Invariant 1: money is an `Amount`; unknown is never zero | A packed amount could read back as 0 | The kind is its own 2 bits and only "known" has a number. Rows RC4, RC5 |
| Invariant 2: expected pay never in a total | A code could carry or restore income as money | It carries the same `IncomeExpectation` lines the paper does and nothing is added to any figure. Row RN9 runs a code with six incomes and checks the figures against the same session without a code |
| Invariant 4: Dana and Renee are oracles | The code could change what a session means | Rows RC2, RC3 and RN1 read the PRD's literal figures through a code. No expected value is edited |
| Invariant 5: nothing a person enters reaches a URL, request, log or storage | The code is the person's numbers in another shape; a QR scanner reads a camera | The code is never in an address, state, title, storage, request or console; the square is never a web address; the scanned text is never opened; the camera keeps no frame. Rows RB1 to RB5, RM4, RM6 |
| Invariant 6: no model SDK | Two new packages (stage D) | The allowlist test names them and still bans every model package. Row RM10 |
| Invariant 7: external links | None added | No link is added. The square is not a link |
| Invariant 8: the name | The printed how-to could name the site | R16 and R16d say "the website address at the foot of this page", so the name is not written |
| Rule 5: Fictional labelled | A Dana code on screen or paper, or rebuilt from a code | R12 on the card; the sheet's strip; the mark in the code and R61 on Continue's result. The money picture after a rebuild is the open gap of Question 12. Rows RS7, RZ6, RN15 |
| Rule 6: wording promises nothing | "Safe", "saved", "private" on a code | Every string is in the table and is run through `findBannedPhrases` (row RW5). "Nothing is saved" is not claimed of the clipboard or a camera app; R8 says what a code is. No string promises a feature that is not shipped in the same stage: each stage uses its own wording (the table's Stage column) |
| Rule 7: no field asks for a name, ID or upload | A camera reads a paper | The camera reads only a square of this site, and a scanned text that is not one is dropped without being shown. No photo is taken, uploaded or kept |
| The spec's clipboard ban | A Copy button | None is built. Selection is the browser's own act |
| The policy (`default-src 'none'`, no `img-src`, no `connect-src`) | A square as an image, a worker, a blob | SVG elements only; no `Worker`, `Image` or blob; the policy file is not edited. Row RQ3 |
| The spec: "A change to the allowlist test, the privacy lint rules, the privacy guard's checks or the policy is always a tier 3 ticket" | Stages that edit them are reviewed as tier 2 | Only stage D edits them, and stage D is tier 3 with the owner's sign-off. Stages A to C touch none of them (adding a seed is not such a change). Row RM10 |
| First-load limit | New code | Decision 11 and Question 1: the owner answers before stage B starts |
| No official route, fee, deadline, office or phone number is named or implied by any string | | There is nothing to source. The only outside facts are the two libraries and the browser features, in decision 11 and the Comments, each marked "to be read" where it is not yet read |

## Strings

Every person-facing string this ticket adds or changes, word for word, with the stage that ships it. A string not listed is unchanged. `{n}`, `{m}`, `{k}`, `{line}`, `{place}`, `{word}`, `{total}`, `{have}`, `{from}` and `{list}` are filled in by the app and hold numbers or code words only, never a word the person typed. A row whose id ends in `d` replaces the row of the same number from stage D on, so no screen speaks of a square or a camera before it exists. Each string is written to rule 6 and checked against `findBannedPhrases` (row RW5). "My" and "I" are the screens' own voice (as in "Show my money picture").

**Reused unchanged:** `Continue my work` (heading), the intro lines for typing the values (`intro1` to `intro3`), `Rebuild my figures`, `Show my money picture`, `Clear my work`, `Back to start`, every error of the boxes, and the questions about costs from before the counted day. `To continue on the website` (the return block's heading), `Return values, to continue on the website` (the tick box) and the return block's lines are unchanged. `What my sheet rebuilds to` stays for the boxes; a code uses R63.

| Id | Stage | Where | Text |
|---|---|---|---|
| R1 | B | The card's heading, on the money picture | `Keep my place` |
| R2 | B | Under R1 | `These words hold the numbers I entered, so I can continue on another day. This site keeps nothing.` |
| R3 | B | The card and the printed part: the count | `{n} words in {m} lines` |
| R4 | B | The number beside each line of words | `Line {n}` |
| R5 | B | Under the words | `To copy the words, tap or click them to select them all, then use copy on my device. Or write them down.` |
| R6 | D | Under the square | `The same code as a square. Continue my work can read it with a camera.` |
| R7 | D | The square's name and title (read by a screen reader) | `A square code that holds the same numbers as the words` |
| R8 | B | The warning on the card | `Anyone who sees these words can read the numbers in them. They are not a password.` |
| R8d | D | Replaces R8 | `Anyone who sees these words or this square can read the numbers in them. They are not a password.` |
| R9 | B | The change note on the card | `If I change a number, the words change too. I copy or print them again.` |
| R10 | C | The card's button, which opens My week sheet | `Put them on my week sheet` |
| R11 | B | In place of the words, on the card and on the sheet, when no code can be made | `These numbers do not fit in a code. My week sheet still prints them.` |
| R12 | B | On the card when the session is a fictional example | `Fictional example: these words hold an example's numbers.` |
| R13 | B | The words' block, its accessible name | `My words` |
| R14 | C | The week sheet's tick box, with its line under it | `Code to continue later`. Line: `My words, made from the same values as the return values. Leave them off a sheet meant for a helper.` |
| R14d | D | Replaces R14's line | `My words and a square, made from the same values as the return values. Leave them off a sheet meant for a helper.` |
| R15 | C | The printed part's heading | `My code to continue later` |
| R16 | C | The printed how-to | `To continue, go to the website address at the foot of this page, choose Continue my work, and type these words. Capital letters, spaces and the line numbers do not matter.` |
| R16d | D | Replaces R16 | `To continue, go to the website address at the foot of this page, choose Continue my work, and type these words, or choose Scan a code and hold this square to the camera. Capital letters, spaces and the line numbers do not matter.` |
| R17 | C | Printed, the check note | `The last word of each line checks that line. If the site points to a line, read that line again on this paper.` |
| R18 | C | Printed, the privacy note | `Keep this sheet private. Anyone who sees these words can read the numbers in them.` |
| R18d | D | Replaces R18 | `Keep this sheet private. Anyone who sees these words or this square can read the numbers in them.` |
| R19 | D | Printed, under the square | `The same code as a square` |
| R20 | B | Continue: the new part's heading | `Use my code` |
| R21 | B | Continue: under R20 | `Type or paste the words from my sheet. Capital letters, spaces and line numbers do not matter. Nothing is saved on this computer.` |
| R21d | D | Replaces R21 | `Type or paste the words from my sheet, or choose Scan a code to read the square. Capital letters, spaces and line numbers do not matter. Nothing is saved on this computer.` |
| R22 | B | The text box's label | `My words` |
| R23 | B | The text box's hint | `Six words to a line, and the last line can be shorter. Paste them all at once, or type them.` |
| R24 | B | Button | `Read my code` |
| R25 | D | Button | `Scan a code` |
| R26 | B | Button | `Clear the words` |
| R27 | B | The live count under the box | `{n} words so far`, and `1 word so far` |
| R28 | B | A chip: the line matches | `Line {n} matches` |
| R29 | B | A chip: the line does not match | `Line {n}: check it` |
| R30 | B | A chip: the line is short | `Line {n}: {k} of {m} words` (m is that line's length: 6, or the last line's) |
| R31 | B | A chip: a word is not a code word, beside the word | `not a code word` |
| R32 | B | Nothing typed | `Type or paste my words first. They are on my week sheet, in lines of six.` |
| R33 | B | One word not on the list | `Line {line}, word {place} is not one of the code words. Check that word on my sheet.` |
| R34 | B | Several words not on the list | `{n} words are not code words. Each is marked in the list below, with its line and place.` |
| R35 | B | The legend of the suggestions | `Did you mean` |
| R36 | B | A suggestion button's accessible name; its visible text is the code word | `Use {word} for line {line}, word {place}` |
| R37 | B | When no code word is close | `No code word is close to it.` |
| R38 | B | One line does not match | `Line {n} does not match. Read line {n} again, one word at a time. The other lines match.` |
| R39 | B | Several lines do not match | `Lines {list} do not match. Read each of those lines again, one word at a time. The other lines match.` |
| R40 | B | Fewer lines than the code has | `My code has {total} lines and I have {have}. Check my sheet from line {from} on: a line may be missing there.` |
| R41 | B | The last typed line is short | `Line {n} is not finished. It has {k} of {m} words. Add the rest from my sheet.` |
| R42 | B | More words than the code has | `That is more words than this code has. This code has {total} lines. Check that I did not type a line twice.` |
| R43 | B | Line 1 does not match | `Line 1 does not match, so the number of lines is not known yet. Read line 1 again.` |
| R44 | B | Every line matches and the numbers cannot be read | `Every line matches, but the numbers inside cannot be read. The code may be damaged. My printed sheet still has my numbers: I can type its values instead.` |
| R45 | B | A code from an earlier version | `This code was made by an earlier version of this site and cannot be read here. My printed sheet still has my numbers: I can type its values instead.` |
| R46 | B | A code from a later or unknown version | `This code was made by a different version of this site and cannot be read here. My printed sheet still has my numbers: I can type its values instead.` |
| R47 | B | The status when the code is read | `My code was read.` |
| R48 | B | The prompt under the result, for a code, in place of the typed-values prompt | `Compare these figures with the Check line on my sheet. If they differ, this code may be from a different day than my sheet.` |
| R49 | B | Continue's blocked line, now for paper and a code | `Continuing from paper or a code replaces the work on this page. Clear my work first.` (changes `blocked`) |
| R50 | D | Before the camera: what it does | `The camera is only used to read the square. This page does not record or send what it sees. My browser will ask me first.` |
| R51 | D | While the camera looks | `Point the camera at the square on my sheet or screen. Hold it still.` |
| R52 | D | Button | `Stop the camera` |
| R53 | D | Status while it looks | `Looking for a code.` |
| R54 | D | Status when a code is read by the camera | `Code read. The camera is off.` |
| R55 | D | The camera view's accessible name | `Camera view for reading a code` |
| R56 | D | A square that is not a code of this site | `That square is not a code from this site. Point the camera at the square on my sheet.` |
| R57 | D | The camera did not open | `The camera did not open. It may be blocked for this site, or this device may have none. I can type my words instead.` |
| R58 | D | The browser cannot scan here | `This browser cannot scan here. I can type my words instead.` |
| R59 | D | A status when the camera is stopped by the person | `The camera is off.` |
| R60 | D | About: a line after the licences' read | `Squares are drawn with qrcode (MIT licence) and read with jsQR (Apache 2.0 licence).` The licence names are to be checked against each package's licence text at the install |
| R61 | B | Over the result of a code whose mark says fictional | `Fictional example: these figures come from an example's code.` |
| R62 | B | Continue, after a code is read, in place of "Change my values" | `Use a different code` |
| R63 | B | Continue, the result's heading for a code | `What my code rebuilds to` |

Ticket text, not shown to a person: the printed word list is lower case; the square's text is capitals and digits.

## Target files

| File | Stage | Change |
|---|---|---|
| `src/packages/domain/resume-words.ts`, `resume-words.test.ts` (new) | A | The 1,024 words as one frozen array, its SHA-256 pinned once read (computed in the test with the global `crypto.subtle`, since a domain test may import nothing outside the domain). Rows RW1 to RW4 |
| `src/packages/domain/resume-code.ts`, `resume-code.test.ts` (new) | A | `encodeResume(values, fictional)`, `decodeResume(words)`, the line check, the version rule, the frozen tables of names, route ids and channel ids, `compactOf` and `wordsOfCompact` (the last two used from stage D). No React, no browser global. Rows RC1 to RC18, RK1 to RK8, RV1 to RV5 |
| `src/packages/domain/resume-text.ts`, `resume-text.test.ts` (new) | A | `readTyped(text)` (letters only, in order), `analyse(text)` (the chips and the first message, in decision 9's order), nearest code words. Rows RP1 to RP13 |
| `src/packages/domain/index.ts` | A | Exports the above |
| `src/ui/screens/continue/code-form.ts`, `code-form.test.ts` (new) | B | The pure state of the "Use my code" part: the text, `analyse`, the chips and the one message, `rebuildFromCode(values)` (`replayReturnValues` then `updateQuestions`), the result of reading. No React import |
| `src/ui/screens/continue/code-panel.tsx`, `continue.tsx`, `continue-words.ts`, `continue.module.css` | B | The part (R20 to R49, R61 to R63), the code path of decision 2 (`Shown.plan`, `Shown.fromCode`, the same `send`, the slot write, no request notes), and R49 in place of `blocked` |
| `src/ui/screens/continue/code-words.ts` (new) | B | The strings R20 to R59, R61 to R63 as constants, so the word-check test can reach them without React |
| `src/ui/screens/money/code-card.tsx`, `code-card.module.css`, `code-card-words.ts`, `money.tsx` | B | The card (R1 to R5, R8, R9, R11 to R13) after the calendar and the day panel; the settle-in motion. Stage C adds the button R10; stage D adds the square, R6 and R7 and swaps R8 for R8d. R3 and R11 are imported from the sheets package so the card and the sheet say them once |
| `src/ui/screens/continue/code-words.test.ts` (new) | B | Row RW5: every string of the table, from all the files that hold them (`code-words.ts`, `code-card-words.ts`, the sheets package's resume section), through `findBannedPhrases`. Placed in the UI because a domain test may not import `packages/content` |
| `src/packages/sheets/types.ts`, `week-sheet.ts`, `to-plain-text.ts`, `index.ts`, `resume-section.ts` (new) and their tests | C | The block kind `code` (`lines: string[][]`, and from stage D `square: string`), the section `resumeCode`, its lines in the plain text. `resume-section.ts` holds the printed strings R3, R11, R15 to R19 and builds the section. `blank-week-sheet.ts` is not edited. Rows RZ1 to RZ8. Existing rows unedited |
| `src/ui/screens/week-sheet/section-options.ts`, `section-options.test.ts`, `week-sheet.tsx` | C | The tick box R14, in `START_SECTIONS`. Existing rows edited only where they list the options |
| `src/ui/parts/sheet-view.tsx`, `sheet-view.module.css` | C | Draws the `code` block: numbered lines of words. Stage D adds the square, printed at least 40 mm across |
| `package.json`, `pnpm-lock.yaml` | D | `qrcode` and `jsqr`, each pinned to an exact version |
| `src/ui/parts/qr-square.tsx`, `qr-square.module.css`, `qr-square.test.ts` (new) | D | `qr-square.tsx` is the one place `qrcode` is imported. It draws SVG paths with a four-module quiet zone, in black ink on white. Never an `<img>` and never a data address. The test holds rows RQ2 and RQ4 and is the one test file that imports `qrcode` and `jsqr` |
| `src/qrcode.d.ts`, `src/barcode-detector.d.ts` (new) | D | A declaration of `create` for `qrcode` (no types package), and of `BarcodeDetector` |
| `src/ui/screens/continue/camera.ts`, `camera.test.ts`, `scan-panel.tsx` (new) | D | The camera. `camera.ts` is the only file with `navigator.mediaDevices` and the only one with `import('jsqr')`. `scan-panel.tsx` is the only file with `<video>`, and has R25, R50 to R59 |
| `src/ui/screens/about/about.tsx` | D | R60 |
| `vite.config.ts` | D | The lint override that lets `src/ui/screens/continue/camera.ts` use `navigator.mediaDevices` and nothing else. Every other file keeps the ban. Tier 3 |
| `scripts/source-bans.ts`, `scripts/source-bans.test.ts`, `scripts/planted-violations.test.ts` | D | The five exceptions of decision 10 (rows B17, B27, B31, I4, I5), and planted violations that prove each ban holds in every other file. Tier 3 |
| `scripts/no-model-sdk.test.ts` | D | `qrcode` and `jsqr` named as allowed. Tier 3 |
| `scripts/export-checks.ts`, `scripts/export-checks.test.ts` | B, D | `FIRST_LOAD_LIMIT_BYTES` raised by the owner's word (Question 1), at the end of stage B and again at the end of stage D. Nothing else |
| `e2e/resume-code.spec.ts` (new) | B to D | Rows RS, RN, RZ, RB and RM browser rows, Chromium, with WebKit best-effort (the spec says a WebKit-only failure is reported and does not fail the check), under the privacy guard |
| `e2e/support/a11y-states.ts`, `a11y-table.ts`, `e2e/seeds.ts`, `e2e/week-sheet.spec.ts` | B to D | The new states and seeds; Dana's page count. See Tests whose pinned wording or path changes |
| `public/vercel.json`, `scripts/policy.ts`, `src/packages/domain/return-values.ts`, `apply.ts`, `types.ts`, `continue-form.ts`, `.agents/`, `docs/product/PRD.md` | | Not edited |

## I/O and edge cases

Day 1 is Tue Dec 1, 2026 in every row. "Dana" is `danaExampleSession`, "Renee" is `reneeExampleSession`. "Values" is `toReturnValues(session)` and "equal" is `toEqual` with `countedTime` null on both sides. A row marked (cut) is dropped first when time runs out. The stage in a row's heading is the first stage that must pass it; it keeps passing in later stages.

### The word list (stage A, `resume-words.test.ts`; RW5 in stage B, `code-words.test.ts`)

| Row | Input | Expected |
|---|---|---|
| RW1 | The list | 1,024 entries, each unique, each 4 to 8 letters of `a-z` only, in alphabetical order |
| RW2 | The first four letters of each word | All 1,024 are different |
| RW3 | Every pair of words | None is one single-letter change, insertion, deletion or swap away from another |
| RW4 | The pinned hash | The SHA-256 of the words joined by one space equals the literal in the test, set once the owner has read the list (decision 15: provisional first, one re-pin allowed) |
| RW5 | Every string in the table above, filled with sample numbers and code words | `findBannedPhrases` finds nothing in any of them, and no string contains "eligible", "qualif", "approved", "guarantee", "safe", "covered" or "all set". The test lists the strings from the ticket by id, and a string whose id ends in `d` is checked as well as the one it replaces |

### The codec (stage A, `resume-code.test.ts`)

| Row | Input | Expected |
|---|---|---|
| RC1 | Dana's values, encoded, then decoded | Equal to the values. Encoding twice gives the same words. The decoded `fictional` is `'dana'` |
| RC2 | Renee's values (no card: card is not applicable, card access null) | Equal. The card is "not applicable", never zero and never unknown. `fictional` is `'renee'` |
| RC3 | Dana in each of the six request statuses (drafted, asked, refused, no answer, agreed in full, agreed in part), from the fixtures' request sessions; each code decoded and replayed with `replayReturnValues` | Decoded values equal the originals. The replayed forecast gives the PRD's Dana rows: original, refusal or no answer: Day 7 end $33, Day 14 end −$37, first unmet need Day 11 at −$7; agreed $20: Day 7 $53, Day 14 −$17, Day 13 at −$7; agreed $37: Day 7 $70, Day 14 $0 |
| RC4 | Amounts: known $0, known 1 cent, known 99,999,999 cents, unknown, not entered on the session (paper prints unknown), not applicable (card only) | Each reads back as its own kind; known $0 never reads as unknown; 1 cent reads back as 1 cent; 14,001 cents (not whole dollars) reads back exactly |
| RC5 | Cash $140.00 against $140.01 | The first takes the whole-dollar form and the second the cents form; both equal |
| RC6 | Incomes: none; one Pay from a job paid once (the keys `source` and `repeats` absent); one of each kind and each how often; six incomes | Equal, with absent keys still absent. The sixth is last. A pay day unknown and a usable day unknown read back as unknown |
| RC7 | A monthly cost on the 31st whose line starts on Feb 28 (clamped, with `dayOfMonth` 31), one with a last day, one open-ended; a daily cost with a last day; a daily cost to the plan end; a cost with no date | Equal. `dayOfMonth` is present only where the paper has it |
| RC8 | A cost with two still-owed days; withdrawals (3) with a fee unknown | Equal |
| RC9 | Bank: checking only; savings only; both; one counted and one not | Equal; an absent account stays absent |
| RC10 | Costs named `Food`, `Credit card minimum`, `Release card fee`; a typed name `Rides to work`; a 60-character name; the name `Café — rent #2` with an accent, a dash and a hash; an empty name | Each reads back letter for letter. A preset costs fewer bits than the same name typed |
| RC11 | Chosen action summaries: one assistance record with route `california` and channel `online`; one card-balance return with no route; the six channels; a record with no response kind and one with each | Equal. The line numbers equal `returnLineNumbers(values).next` and on |
| RC12 | An action summary whose route id is not in the table | `encodeResume` returns `{ ok: false, reason: 'unknownId' }` |
| RC13 | A plan starting 2025-12-31, and one starting 2048-06-06 | `{ ok: false, reason: 'dateOutOfRange' }`. A plan starting 2026-01-01 and one on 2048-06-05 are coded and equal |
| RC14 | A day 0, 255 and 256 days from the plan's first day, and one before it | 255 uses the short form, 256 and the earlier day use the long form; all equal |
| RC15 | Values that need more than 63 lines | `{ ok: false, reason: 'tooBig' }` |
| RC16 | Length: Dana, Renee, the heavy plan of the table above | Every code is a whole number of lines of four words. Dana at most 40 words and 10 lines; Renee at most 28; the heavy plan at most 116. The test prints the measured words, and the builder writes them into the Comments |
| RC17 | 2,000 generated values (seeded: every amount kind, 0 to 12 costs, 0 to 6 incomes, bank, withdrawals, requests; each with `fictional` null, `'dana'` and `'renee'`) | Every one decodes equal to itself |
| RC18 | Dana's golden code and Renee's golden code, written as literal words in the test | Each decodes to the values of the fixture. Provisional until the owner's word on the list (decision 15); never regenerated after |
| RC19 | The padding: Dana's code with one padding bit set to 1 (a word of the last line changed so only a padding bit differs, with its check recomputed); a code with a fictional mark of 3 | R44 for both, and no values |
| RC20 | The fictional mark: Dana's values with `fictional` null, and the same values with `'dana'` | Both decode equal in `values`; the marks read back as given; the two codes differ |

### The check, the lines and the version (stage A, `resume-code.test.ts` and `resume-text.test.ts`)

| Row | Input | Expected |
|---|---|---|
| RK1 | Dana's code, Renee's and the heavy plan's: every position set to every one of the other 1,023 words, one at a time | Every one of them is caught. A change in line 1 gives R43 and no other line is judged; a change in line k from 2 on gives R38 for line k and no other line. This covers every change of word 1, so every change of the version and of the number of lines |
| RK2 | Dana's code with each two neighbouring words in a line swapped (where the words differ) | At least 99 percent are caught, and the test prints the number missed |
| RK3 | Two whole lines swapped (not line 1) | Every swap is caught and names both lines (R39) |
| RK4 | A middle line left out | R40, with {from} the first line that does not match, which is the line where the gap is. {have} is the number of lines present. R38 and R39 are not shown |
| RK5 | A line typed twice | R42 |
| RK6 | The last line left out; the last line cut to one word; the last line cut to three words | R40 with {from} the number of lines present plus one; R41 with {k} 1; R41 with {k} 3 |
| RK7 | Line 1 changed | R43. No other line is called wrong because of it |
| RK8 | A code of version 2 whose line 1 matches under the version 1 rule but whose number of words does not fit its word 1; and a code of version 1 with only three words typed | R46, never R40, R42 or R38; R41 for line 1 |
| RV1 | A code whose word 1 says version 0, with every check right | R45. Nothing else is said |
| RV2 | A code with version 2, and one with version 15, with every check right | R46 |
| RV3 | A code with version 1 | Read |
| RV4 | A code whose lines all match but whose data is cut short (a count says 3 costs and there are bits for 2) | R44, and no values |
| RV5 | A code whose word 1 says 0 lines, with its line 1 check right | R44, and no values |

### Typing and pasting (stage A, `resume-text.test.ts`)

| Row | Input | Expected |
|---|---|---|
| RP1 | Dana's words in capitals, with two spaces between, a comma after each, and a line break after every fourth | Read as Dana's code |
| RP2 | The words pasted from the card with their line numbers (`1 frame millpond …`) and from the sheet's plain-text view (`Line 1: frame …`) | Read. The digits and the word `Line` are not counted as words |
| RP3 | Words joined by dashes, tabs or an em dash; a trailing full stop | Read |
| RP4 | A word with a typo (`baana`) | R33 with the line and place; the word is marked R31; the suggestions are the nearest code words, at most three, nearest first (for `baana`: `banana` first) |
| RP5 | A word with no close code word (`zzzzzz`) | R37 and no buttons |
| RP6 | Two words not on the list | R34, each marked |
| RP7 | A word with an accent that is not on the list (`café`) | R33 |
| RP8 | The words typed on one line, and typed five to a line | Cut into lines of four by order and read the same |
| RP9 | Nothing typed, and only spaces, digits and commas | R32 |
| RP10 | A suggestion button pressed | The word replaces the typed one, `analyse` runs again, and focus goes to the box |
| RP11 | Messages | None of R32 to R46 contains a typed word. Each contains only numbers and code words |
| RP12 | A text of 5,000 letters | `analyse` returns in under 50 ms and shows R42 or R33, never throws |
| RP13 | The order of decision 9: a text with an unlisted word and a wrong line; a text with a wrong line 1 and a missing middle line; a text with a version-0 code and a missing line | R33; R43; R45. Each message is the first that decision 9 names |

### The money picture's card (stage B, `e2e/resume-code.spec.ts`, and `code-card` unit rows)

| Row | Input | Expected |
|---|---|---|
| RS1 | Dana's example on the money picture | Stage B: the card shows R1, R2, R3 with Dana's counts, each line numbered (R4) with its four words, R5, R8, R9, R12. Stage C adds R10. Stage D adds the square with R6 after the words and R7 as its name, and R8d replaces R8 |
| RS2 | The words on the card | Equal to `encodeResume(toReturnValues(session), session.fictional)`, line for line |
| RS3 | A cost is edited on Enter and the picture is shown again | The card's words are the new code, and differ from the first |
| RS4 | No plan or no count | There is no card, and no heading R1 |
| RS5 | The card is not on Start, Enter, the guided start, Update, About or the sheet preview | Row-checked on each |
| RS6 | A session that cannot be coded | R11 in place of the words (and, in stage D, the square); no error is thrown; the rest of the picture is unchanged |
| RS7 | The example is Dana | R12 shows. With a person's own numbers, it does not |
| RS8 | A click or tap on the words | The whole block is selected (`getSelection().toString()` is every word); nothing is written to the clipboard (`navigator.clipboard` is never called, checked with a spy through the test's own page script) |
| RS9 | Stage C: R10 pressed | My week sheet opens. The box R14 is ticked, as on Start, unless it was unticked earlier in the visit, and the preview shows the section |
| RS10 | Motion: reduced motion on | The words and chips appear with no animation (computed `animation-name` is `none`); off, the lines settle one after another (cut) |
| RS11 | Accessibility: axe on the card at 320 by 640, 1280 by 800, and 640 by 800 at 200 percent text (Chromium; WebKit best-effort) | No violation; no control under 44 by 44; the words block has the name R13; no sideways scroll. Stage D: the square has a name (R7) |

### The square (stage D, `qr-square.test.ts`, `resume-code.test.ts`)

| Row | Input | Expected |
|---|---|---|
| RQ1 | Dana's square text | Two characters for each word from `0-9A-V`, 80 characters or fewer, no separator |
| RQ2 | Dana, Renee and the heavy plan through `qrcode`'s `create` at error correction M (in `qr-square.test.ts`) | Alphanumeric mode is chosen, and the version is at most 5, 4 and 9. The test prints the version. If a version is larger, the Comments say by how much |
| RQ3 | The built `out/` | The square is `<svg>` with `role="img"` and a `<title>` of R7; the export holds no `<image>`, no `data:` text, no `<img>` for it; the policy file is unchanged and the export check passes |
| RQ4 | The matrix of Dana's square drawn into pixels at four pixels a module with the quiet zone, read by jsQR in `qr-square.test.ts` | The text read equals the square's text. The same for the heavy plan |
| RQ5 | The printed square | At least 40 mm across in the print stylesheet (read from the computed print size), on white, in the darkest token ink |
| RQ6 | The square's colours | Black or the darkest token on white; the contrast check of `colour-use.test.ts` still passes |

### The week sheet (stage C, `week-sheet.test.ts`, `e2e/resume-code.spec.ts`)

| Row | Input | Expected |
|---|---|---|
| RZ1 | My week sheet's tick list for a session with a count | The box R14 is listed after "Return values, to continue on the website", with its line, ticked on Start. The blank week sheet has none |
| RZ2 | Dana's sheet with the box ticked | A boxed section with R15, R3, the numbered lines of words, R16, R17, R18, in this order. Stage D: the square with R19 follows the words, and R16d and R18d replace R16 and R18 |
| RZ3 | The words of the section | Equal to the card's words for the same session. With an action summary chosen, the section's code decodes to the same values as the return block's lines, `actionSummaries` included |
| RZ4 | The box unticked | No section |
| RZ5 | The plain-text "Copy by hand" view | R15, the lines as `Line {n}: {words}`, and R16 to R18 (the stage's wording); no square and no square text |
| RZ6 | A fictional example's sheet | The FICTIONAL strip is on every page that carries the section |
| RZ7 | Dana's sheet with the box ticked, in print | Still 4 pages, no line split across a page (`week-sheet.spec.ts`). Checked again after stage D adds the square. If it is 5, the builder says so and the owner decides (Question 8) |
| RZ8 | A session that cannot be coded and the box ticked | R11 in the section's place |

### Continue (stage B, `code-form.test.ts`, `e2e/resume-code.spec.ts`)

| Row | Input | Expected |
|---|---|---|
| RN1 | A fresh Continue; Dana's words pasted; "Read my code" | R47, then R61 and R63 and the result: Usable total $178, Money left at the end of Day 14 −$37, first short day Day 11 (the PRD's Original row), each equal to the Check line of Dana's sheet. The prompt is R48. Then "Show my money picture" |
| RN2 | Renee's words | The PRD's Renee original row: Day 9 end $20, Day 13 end −$20, Day 14 end −$30, first unmet need Day 12 at −$10 |
| RN3 | A word with a typo | The error summary has focus, says R33, the word is marked, the suggestions are buttons; the other words stay in the box; nothing is rebuilt |
| RN4 | A real wrong word in line 3 | R38 for line 3; the chips for the other lines say R28 |
| RN5 | The last line left off | R40 |
| RN6 | A code from the earlier version | R45; the typed-values form below it is unchanged |
| RN7 | Work already in memory | R49, no "Use my code" part and no boxes, as today |
| RN8 | A code made on Day 7 of Dana's plan after two costs were marked paid (the Day 7 return fixture) | The past-cost questions are the ones the same values give from the boxes; the figures equal the Dana Day 7 rows. No request notes show for a code, and a test records that |
| RN9 | A code of six incomes, and the same session with none | The usable total, the end figure and the first short day are equal in both |
| RN10 | After the rebuild, "Clear my work" | The words are gone from the box and the page |
| RN11 | The text box | `autocomplete="off"`, `autocapitalize="off"`, `autocorrect="off"`, `spellcheck="false"` |
| RN12 | Accessibility: axe on Continue with the part, with an error and with the result, at the three sizes (Chromium; WebKit best-effort) | No violation; each chip has its text as well as its colour; focus after "Read my code" is on the error summary or the result heading |
| RN13 | "Change them first" (stage E) | The boxes below are filled from the code and the person edits them before "Rebuild my figures". The boxes' own checks and `returnValuesOf` give the code's values back unedited |
| RN14 | After a code is read, "Show my money picture", then Continue again | Continue is not blocked (the slot's `stored` is the session), the "Use my code" part has an empty box and the boxes are as they were; the money picture shows the rebuilt figures |
| RN15 | Dana's code (mark `'dana'`) and a person's own code (mark null) | R61 shows for Dana's and not for the other. The rebuilt session's `fictional` is null (the gap of Question 12), and a test records that |
| RN16 | After a code is read, R62 pressed | The result closes, focus is in the words box, the words are still there, and the work in memory is the rebuilt session |

### Privacy and the budget (stage B, `e2e/resume-code.spec.ts`, the privacy guard)

| Row | Input | Expected |
|---|---|---|
| RB1 | Make the code, (from stage C) open the sheet, go to Continue, paste, rebuild, leave | After every step the address is the origin alone, `history.state` holds only the marker, the screen and the load id, the title is unchanged, and storage, cookies and the console are empty |
| RB2 | The code's own words (and from stage D its compact text) as seeds | None is in a request, an address, the state, the title, storage, a cookie or a console line |
| RB3 | Requests | Every request is a same-origin GET with no query string; nothing is requested for the codec or the list after the first load; from stage D nothing is requested for `qrcode` either |
| RB4 | A reload | The words (and the square) are gone; Start shows |
| RB5 | The card's source | No `fetch`, `localStorage`, clipboard call, `Worker`, `Image` or `createObjectURL` (the existing scan, unedited in stages B and C) |
| RB6 | The first load | `scripts/check-export.ts` passes at the limit the owner sets. From stage D, `jsqr` is not in `firstLoadAssets` |

### The camera (stage D, `camera.test.ts`, `e2e/resume-code.spec.ts`)

The browser rows run under a stream the test supplies: an init script replaces `navigator.mediaDevices.getUserMedia` with a canvas capture of the square, and counts every track's `stop()`. This tests the page's own code, not the real device. A real phone read by the owner is the hand check.

| Row | Input | Expected |
|---|---|---|
| RM1 | "Scan a code" with a stream that shows Dana's square | R50 is on screen before the browser is asked; then R51, R53; the code is read within 5 seconds; R54; the camera tracks are all stopped; the result is the one RN1 gives |
| RM2 | The browser refuses the camera (a `NotAllowedError`), has none (`NotFoundError`), or is busy (`NotReadableError`) | R57 for all three; the words box keeps its text and stays usable; nothing is thrown |
| RM3 | No `mediaDevices` (an insecure page) | R58 on pressing the button; no error |
| RM4 | A stream that shows a square of a web address, and one that shows no square | R56 for the first, scanning goes on; its text is nowhere on the page or in the console. The second keeps R53 |
| RM5 | "Stop the camera", leaving Continue, and the tab being hidden | Every track is stopped each time; the video element's stream is cleared; R59 for the first |
| RM6 | The camera file | Holds none of `MediaRecorder`, `ImageCapture`, `toDataURL`, `toBlob`, `createObjectURL`, `FileReader`, `Worker`, `fetch`, `localStorage`; draws to one canvas and clears it, and sets its size to 0, when it stops. A source-scan unit test lists these names |
| RM7 | `BarcodeDetector` present with `qr_code` listed; present without it; absent (found with `typeof BarcodeDetector !== 'undefined'`, no `window`) | The first never requests the jsQR file; the others request it once, on the press, as a same-origin GET with no query string |
| RM8 | Two presses of "Scan a code" in a row | One camera, one read loop; the second press does nothing until the first stops |
| RM9 | A frame the reader cannot parse | The loop goes on; no message |
| RM10 | `scripts/source-bans.test.ts`, `planted-violations.test.ts`, `no-model-sdk.test.ts` | `navigator.mediaDevices` in `camera.ts` passes; the same line in any other file fails (B17 and the lint rule); `navigator.clipboard`, `navigator.sendBeacon` and `navigator.serviceWorker` fail in `camera.ts` too; `import('jsqr')` passes in `camera.ts` and fails (B27, I4, I5) anywhere else; `import qrcode` passes in `qr-square.tsx` and `qr-square.test.ts` and fails anywhere else; `<video muted ...>` passes in `scan-panel.tsx` (B31, `media-has-caption`) and fails in any other file, and a `<video>` without `muted` fails there too; `qrcode` and `jsqr` pass the allowlist and `openai` still fails it |
| RM11 | Accessibility: axe on Continue while the camera looks, at the three sizes (Chromium; WebKit best-effort) | No violation; the video has the name R55 and is muted with inline play; "Stop the camera" and the words box are reachable by keyboard; R53 and R54 are in a polite live region |
| RM12 | `vp run check` with `src/barcode-detector.d.ts` | Type check and lint pass: `BarcodeDetector` is declared, and no file uses `window`, `globalThis` or `self` to reach it |

### Edge cases the rows rest on

- A code is the person's numbers as of the moment it was made. The card regenerates from the session on every render, so it is never stale on screen. A printed or copied code is stale when a number changes. R9 says so. Nothing in the app can know that a paper is old.
- A person with a code and a sheet from different days sees the figures differ from the sheet's Check line. R48 says why.
- Dates are local calendar dates and are stored as day numbers, so no time or zone enters the code.
- The same session always gives the same words (RC1), so a code printed and a code shown a minute later agree.
- A word list that someone edits changes every code. RW4 and RC18 fail on any edit, and after the freeze that is the point.
- A code of a cost name the person typed with letters outside the 62 plus the space costs 22 bits for each such letter. This is rare and is accepted.
- The camera and the square need a secure page (https or `localhost`). The live site is https and `serve-out` is `127.0.0.1`.
- A phone's own camera app (stage D) that reads the square shows letters and digits. It may offer a web search for them. The square holds no address and a code is not words a search engine would be sent unless the person chooses it. The page cannot control a camera app (Comments).
- Not coded, as on paper: "I'm not sure", the time counted, the hardship request.

## Tests whose pinned wording or path changes

- `src/ui/screens/continue/continue-form.test.ts` and `continue.tsx` tests that read `blocked`: R49 replaces it (stage B).
- `section-options.test.ts` and `week-sheet.spec.ts`: the list of options and Dana's 4-page count (stage C, again in D).
- `e2e/support/a11y-states.ts`, `a11y-table.ts` and `scripts/a11y-coverage.ts`: states for the card, the card that cannot be made, Continue with the part, with an error and with a result (stage B); the sheet section (C); the card and sheet with the square, and Continue while the camera looks (D).
- `e2e/seeds.ts` and `e2e/privacy-audit.spec.ts`: the code's words (B) and compact text (D) join the seeds the guard looks for in writes. Adding a seed is not a tier 3 change.
- `scripts/export-checks.test.ts`: the limit's literal (B, D).
- `scripts/source-bans.test.ts`, `planted-violations.test.ts`, `no-model-sdk.test.ts`: stage D only, tier 3, as the rows above say.
- `docs/stack.md` and `CONTEXT.md` (the coordinator edits): the proposed changes below.

## Size and schedule risk

Size, my estimate and unverified: about 17 to 21 hours of an agent's time across five stages, against a few hours of wall-clock for a ticket, so this ticket is handed over in stages, one or two at a time, not in one session. Today is Sun Dec 6. **The feature freeze is the end of Wed Dec 9.** Other tickets (57, 58, 59, 61, 62) build in the same three days in the same checkout, one at a time, and the owner's reads (Questions 1, 2 and 7) and the tier 3 review of stage D come out of the same days. A stage that does not pass `vp run check` and its review by the end of Wed Dec 9 is held until after Gate 3, and is then not part of Friday's presentation. The order is chosen so each stage leaves an app that ships and no stage puts a dead button or a promise on a screen or on paper: words first, because a person can use them with nothing else; the square and the camera together in one stage, because a square nobody can scan in the page is a dead promise, and the printed sheet outlives the build.

A suggested calendar, for the coordinator to move: Mon Dec 7, stage A then stage B (after Question 1 is answered and the owner has read the word list); Tue Dec 8, stage C (after the list is frozen) and the first two commits of stage D (after Question 2 is answered); Wed Dec 9, the last commit of stage D, the tier 3 review of D, and stage E only if time is left. Tier 2 review of stages A to C once, after stage C.

**Stage A: the code, with no screen (about 3 to 4 hours). Tier 2.**
- Files: `resume-words.ts`, `resume-code.ts`, `resume-text.ts`, their tests, `index.ts`. Start with the word list: make the 14 replacements of Question 7 first, so the owner reads the list as it will be.
- Rows that must pass: RW1 to RW4, RC1 to RC20, RK1 to RK8, RV1 to RV5, RP1 to RP13. The builder writes provisional golden codes of Dana and Renee into the tests (decision 15), the measured lengths into the Comments, and the path of the word list for the owner's read.
- If the work stops here: nothing a person sees has changed. The codec is built, tested, and not imported by any screen, so it is not in the built file.

**Stage B: the card and Continue by words (about 4 to 5 hours). Tier 2. Starts when Question 1 is answered.** Built in this order and shipped together, because a code a person cannot read back is a dead promise. No `package.json` change, no policy, scan or allowlist edit.
- Files: `code-card.tsx`, `code-card-words.ts`, `money.tsx`, `code-form.ts`, `code-panel.tsx`, `code-words.ts`, `code-words.test.ts`, `continue.tsx`, `continue-words.ts`, the limit (Question 1), the a11y and privacy support files.
- Rows that must pass: RW5, RS1 to RS8, RS10, RS11, RN1 to RN12, RN14 to RN16, RB1 to RB6, the stage A rows again, and every Dana and Renee row, unedited. Accessibility at the three sizes runs in Chromium; WebKit is best-effort, as the spec says.
- If the work stops here: a person sees their code as words on the money picture, writes them down or selects and copies them, and later types or pastes them in "Continue my work" and gets their figures back, with a typo pointed at its line. There is no printed code, no square and no camera, and no string says otherwise.

**Stage C: the week sheet (about 2 to 3 hours). Tier 2. Starts when the owner has frozen the word list.**
- Files: the sheet types, `week-sheet.ts`, `to-plain-text.ts`, `resume-section.ts`, `section-options.ts`, `week-sheet.tsx`, `sheet-view.tsx`, the card's button R10.
- Rows that must pass: RS9, RZ1 to RZ8, and stage B's.
- If the work stops here: a printed sheet carries the words, and the person types the words from paper. R16 says to type them, and nothing on paper mentions a square or a camera.

**Stage D: the square and "Scan a code" (about 6 to 7 hours). Tier 3 inside the ticket. Starts when Question 2 is answered.** It ships whole or not at all: until its last commit nothing in it is mounted, so a stage D that stops early leaves the app as after stage C. Three commits, each passing `vp run check`:
1. D1, the rules and the square, unmounted: the exceptions of decision 10 for `qrcode` (and `jsqr` in `qr-square.test.ts`), the allowlist, `package.json` and the lockfile, `qr-square.tsx`, `qrcode.d.ts`, `compactOf`, and rows RQ1, RQ2, RQ4, RQ6 and RM10 for the exceptions that exist. First check on the built `out/` that the policy lets a camera stream play (decision 10).
2. D2, the camera, unmounted: `camera.ts`, `barcode-detector.d.ts`, `scan-panel.tsx`, the remaining exceptions, rows RM1 to RM9 and RM12 against a component test, and RM6.
3. D3, mounting: the square on the card and the sheet (RQ3, RQ5, RZ7 again), "Scan a code" in Continue, the swap of R8, R14, R16, R18 and R21 for their `d` rows, R60 in About, the limit raised for this stage, RS11 and RN12 again, RM11, RB2 and RB6 again.
- If the work stops here: the owner's whole request is met.

**Stage E: "Change them first" and polish (about 2 hours). Tier 2.** RN13 and the motion rows.
- If the work stops here: stage D stands.

**Cut, if time runs out partway.** A cut is the coordinator's call. In this order:
1. Stage E, and RN13.
2. The settle-in and the chip motion (RS10's second half), leaving reduced-motion behaviour for every state.
3. The suggestion buttons (R35 to R37, RP4's buttons): the message and the marked word stay.
4. Stage D, the square and the camera. The words and typing stand; paper to phone then means typing the words.
5. Stage C, the week sheet. The words stay on the money picture only; this is the last cut because the owner asked for a code on paper.

Never cut: the contract test RC1 to RC3 and RC18, the check rows RK1 and RK7, the privacy rows RB1 and RB2, the Dana and Renee rows, the version refusal RV1 and RV2, and the rule that a code that cannot be made is said so (RS6, RZ8).

Risks. The first-load limit: the word list and codec are about 8 to 10 KB gzip and `qrcode`'s encoder with the square about 12 to 16 KB (my estimates, unverified), against a limit with about 2.3 KB left, and the other new features spend the same budget. A third thing that is not mine, `money.tsx` and `week-sheet.tsx` may be in flux with other tickets; the builder reads the merged files first. `jsQR`'s age: if it is unmaintained, a reader of last resort is acceptable because only the fallback uses it. A real phone camera read is a hand check the owner does; the automated camera rows test the page's own code with a stream the test supplies.

## Acceptance

A box is ticked only with a test that ran and passed. The builder starts a row by seeing it fail. A box that belongs to stage D is ticked only if stage D ships.

- [ ] The code equals the paper: Dana's, Renee's and the other sessions' values encode and decode to equal values, and the sheet's code and its return block come from one `toReturnValues` call. Rows RC1 to RC20, RZ3.
- [ ] A code read and replayed gives the PRD's Dana and Renee figures. Rows RC3, RN1, RN2, RN8.
- [ ] Every single wrong word is caught and pointed at its line; the typo, missing line, extra line and version messages are the ones in the table, in decision 9's order. Rows RK1 to RK8, RV1 to RV5, RP1 to RP13, RN3 to RN6.
- [ ] The words are shown four to a line on the money picture, and a code that cannot be made is said so. Rows RS1 to RS8, RS10, RS11.
- [ ] The week sheet carries the same code, in print and in the plain-text view, and Dana's sheet keeps its page count or the owner says. Rows RS9, RZ1 to RZ8.
- [ ] (Stage D) The square holds the same code, is never an image file or an address, and reads back through `jsQR`. Rows RQ1 to RQ6.
- [ ] (Stage D) "Scan a code" reads a square on the page's own code with a stream the test supplies; the camera stops on read, on Stop, on leaving and on hiding; no frame is kept; a refusal leaves typing usable. Rows RM1 to RM9, RM11, RM12.
- [ ] The code is in no address, state, title, storage, cookie, request or console, and the square is never an address. Rows RB1 to RB5, RM4, RM6.
- [ ] (Stage D) The security rules hold: `navigator.mediaDevices` is allowed in one file only, `jsqr`, `import(`, `qrcode` and `<video>` each in their named files only, the clipboard and every other `navigator` use stay banned, the policy file is unchanged, the allowlist names the two packages and still bans model packages. Rows RM10, RQ3.
- [ ] Stages A to C change none of the privacy lint rules, the source scan, the allowlist test or the policy.
- [ ] Wording promises nothing, every string is in the table, and no stage speaks of a feature that is not in it. Row RW5.
- [ ] A fictional example's code is marked as one in the code and on Continue's result. Rows RC20, RN15.
- [ ] Accessibility: axe on every new state at 320 by 640, 1280 by 800 and 640 by 800 at 200 percent text; no control under 44 by 44; keyboard only; reduced motion respected. Rows RS10, RS11, RN12, RM11.
- [ ] Dana's and Renee's figures and the existing sheets are unchanged.
- [ ] `vp run check` exits 0 on the final tree of each stage, and the first load stays within the limit the owner sets.

## Not in this ticket

- A short code backed by a server. It belongs with accounts, later: the code would be a key to a stored record, which needs a backend, storage and a decision under invariant 5. This ticket's code carries the numbers themselves and needs none.
- A lock with the person's own word (direction C), or any encryption. The code is packed, not secret, and says so (R8).
- A Copy button that writes to the clipboard, a download of the code, a saved image of the square, a share button, or a photo or file upload to read a square from. Each is banned by the spec or rule 7 unless the owner lifts it.
- A square that holds a web address, or any link.
- A code on the blank week sheet, on Start, on the landing page or in Update.
- Carrying the time counted, "I'm not sure", the paid marks, the notes or the hardship request, which the paper does not carry either.
- Putting a rebuilt Dana or Renee session's fictional mark back on the session (a change to `apply.ts` or `types.ts`): Question 12.
- The note on a cost that could carry a request, which the boxes' rebuild shows (`questionsWithoutRequest` reads the boxes). A code shows none. A later ticket can build the note from the values.
- Putting the code's values straight into Enter's boxes (Enter keeps its own changes), or opening Update from today from a code.
- Reading more than one version. Only version 1 reads; an earlier code is refused.
- Voice reading of the words, spelling with a phone's speech, and a words list in another language.
- A motion library, a generated image or a video for this feature.
- Any change to the policy file, the Dana and Renee fixtures, the PRD or `return-values.ts`.

## Questions for the owner

Two answers gate stages. The rest have defaults, and none blocks stage A.

**Gates**

1. **The first-load limit. Gates stage B: needed before it starts (Mon Dec 7).** It is 230,000 bytes and the build is about 227,700. The word list and codec (about 8 to 10 KB gzip by my estimate) do not fit, and the square in stage D adds about 12 to 16 KB more. **Default: the limit becomes the measured size plus 2,000 bytes at the end of stage B and again at the end of stage D, up to 245,000 after stage B and 265,000 after stage D; over that the builder stops and asks.** The landing page and the helper will ask for room too, so one new limit for all three tickets may be simpler. **If there is no answer, stage B is not started: only stage A ships, and nothing a person sees changes.**
2. **The camera needs narrow exceptions to the privacy lint rules and the source scan. Gates stage D: needed before it starts (by the end of Mon Dec 7, so Tue Dec 8 can begin it).** The exceptions are in decision 10: `navigator.mediaDevices`, `import('jsqr')`, the two packages and `<video>`, each in named files only, with planted violations everywhere else. The spec makes this a tier 3 change. **Default: yes, as in decision 10.** **If there is no answer, stage D is not built: stages A to C ship, with words on the card and the sheet and typing only. The first edits of D are the exceptions themselves, so no part of D starts before the answer.**

**Questions with defaults**

3. **A Copy button.** The spec bans the clipboard. **Default: none.** A tap selects all the words and the device's own copy does the rest. If you want a button, say so: it is a tier 3 change to a rule you set.
4. **`jsQR` as one request after the first load**, so the first load does not carry about 45 KB (my estimate). It changes CONTEXT's "nothing is requested after the first load" for one file, and a scan on a poor connection needs that file. **Default: lazy.** The other way is to put it in the first load and raise the limit by that much.
5. **The square holds the code as letters and digits, not as words.** A phone's camera app shows letters and digits. **Default: letters and digits**, for a square about a quarter of the area, which scans better from paper.
6. **The check word costs a quarter of the code.** Each line is three data words and one check. **Default: keep it** so every single wrong word is caught and pointed at its line. A lighter check (a shorter check for each line) would cut Dana from about 36 words to about 32 and let a wrong real word through about 1 time in 128.
7. **The word list, and your read of it.** It is direction B's list of 1,024, filtered and checked for spelling. Words that read as alcohol, money or confinement are in it: `brewery`, `tavern`, `tankard`, `flagon`, `cellar`, `citadel`, `turret`, `hostel`, `ledger`, `wallet`, `nickel`, `pocket`, `throne`, `trophy`. **Default: the builder replaces those 14 with plain words that keep the list's rules (RW1 to RW3) as the first step of stage A, and you read the whole list by the end of Mon Dec 7 and say "frozen" or name changes.** This is one more owner task in the three days. The golden codes and the hash are provisional until your word, and the builder may re-pin them once after it. Stage C (the first thing on paper) does not start before the list is frozen; if you have not answered by then, the coordinator freezes the list as built. After it is frozen, any change is a new version.
8. **The code is ticked on the week sheet by default**, with a note to leave it off a sheet handed to a helper. Dana's sheet may go from 4 pages to 5. **Default: ticked, and if it takes a fifth page, the builder says so and you decide whether it stays ticked.**
9. **Types for `qrcode`.** The types package `@types/qrcode` is a third new dependency. **Default: none**; a small declaration file in the app covers the one function.
10. **Licence lines in About (R60).** Both libraries' licences ask that their notice travel with the software. **Default: yes**, after the builder reads each licence's text.
11. **Verify.** This ticket's header says Verify 2. Stage D edits the privacy lint rules, the source scan and the allowlist test, which the spec makes tier 3. **Default: tier 2 for stages A to C (one review after stage C) and tier 3 for stage D, handed over as its own review with your sign-off.** The coordinator may instead split stage D into its own ticket, which keeps A to C from waiting on the tier 3 review.
12. **Rule 5 after a rebuild.** A rebuilt session has no fictional mark, because only `loadExample` sets it, so a Dana code scanned or pasted in front of an audience shows Dana's figures on the money picture with no Fictional label (Continue's result does say so, R61). Closing the gap means a change in `apply.ts` or `types.ts` (for example, `replayReturnValues` taking the mark), which are frozen contracts and not this ticket's to edit. **Default: leave the gap, with R61 on Continue's result, and a rebuilt Dana from paper is unlabelled today as well. My recommendation is a small follow-up ticket before Friday.** Say if you want it.

## Proposed changes to DESIGN.md and CONTEXT.md

Proposed, not made. The coordinator edits them.

- `CONTEXT.md`, Domain terms: add "Resume code | The person's return values as words from one fixed list of 1,024, four to a line, the last word of each line checking it, with a mark for a fictional example and, in the last stage, the same code as a square. It is packed, not secret, and is never in an address, storage or a log" and change "Return values" to "The printed inputs, and the resume code made from the same values, that a person re-enters to rebuild the forecast in a fresh browser".
- `CONTEXT.md`, Key decisions: "The resume code is the paper's return values in words and a square, read by typing, pasting or the device's camera; the camera's code is the one file allowed to use `navigator.mediaDevices`, `jsQR` is the one file requested after the first load, and there is no Copy button | The owner picked direction A with direction B's words; the spec bans the clipboard; the policy has no image source | 2026-12-06".
- `CONTEXT.md`, Stack: "no image files" stands (the square is SVG); first-load limit as raised.
- `docs/adr/0004-the-resume-code.md`: the format, why the word list is frozen and why one version reads.
- `.agents/rules/product-invariants.md`: no change.

## For the tickets after this one

- Ticket 34's walk gains a journey: make a code on a computer, scan it on a phone; print the sheet, continue from it by typing and by scanning.
- Ticket 31's audit covers the card, Continue with the part, and the camera view.
- The accounts ticket (later) can put "keep these for me" on the same card; the words stay as the fallback.
- The landing page and the helper should not name the code's format; this ticket's wording is the only wording of it.

## Comments

- Drafted 2026-12-06 for the coordinator, while another ticket was being built in this checkout, so no command was run in the repository and `src/` was read only. Read in full: the spec's Revised Plan of 2026-12-06 and its privacy and build sections, both rule files, `CONTEXT.md`, `AGENTS.md`, tickets 54 and 56, `return-values.ts`, `continue-form.ts`, `continue.tsx` (its rebuild and result parts), `result.tsx`, `continue-words.ts`, `continue-slot.ts`, `section-options.ts`, `packages/sheets/types.ts`, parts of `week-sheet.ts` and `week-sheet.tsx`, `export-checks.ts`, `check-export.ts`, `vite.config.ts` (the lint bans), `scripts/source-bans.ts`, `scripts/no-model-sdk.test.ts`, `public/vercel.json`, `banned-phrases.ts`, `fixtures.ts`, and both prototypes' notes and their compare page. The prototypes' codecs were not run; their notes' figures are quoted from the notes.
- Reviewed 2026-12-06 by a zero-context spec reviewer, who read the ticket, both rule files, the spec's two Revised Plan entries and the code named in the findings. Changes made for each finding:
  1. **Source scan blocks the libraries and the camera markup.** Added to what the readers found (item 5) and to decision 10: named, narrow exceptions in stage D for `navigator.mediaDevices` (`camera.ts`), `import('jsqr')` and `jsqr` (`camera.ts`, `qr-square.test.ts`), `qrcode` (`qr-square.tsx`, `qr-square.test.ts`) and `<video>` (`scan-panel.tsx`), each with planted violations elsewhere; the reader is found with `typeof BarcodeDetector !== 'undefined'`, with a declaration file; `media-has-caption` passes for the `muted` video. `source-bans.ts` and its tests are in the target files and rows RM10 and RM12.
  2. **Tier contradicted the spec.** Stage B no longer edits the allowlist test or the scan. `qrcode`, the square and every tier 3 edit moved to stage D, so stages A to C are tier 2 and stage D is tier 3 with the owner's sign-off (header, Question 11, the rules table, an acceptance box).
  3. **Stage B rows needed later things.** R10 and RS9 moved to stage C; RQ rows and `jsqr` moved to stage D (RQ4 runs in `qr-square.test.ts` in D). Each row's stage is now stated.
  4. **Wording promised a feature that did not exist.** The square moved to stage D with the camera, so R6, R7, R19 and the camera strings are stage D. Stages B and C use camera-free wording (R8, R14, R16, R18, R21) and stage D swaps in R8d, R14d, R16d, R18d, R21d. The stage C stop note no longer mentions a phone camera app. Stage D ships whole or not at all, mounting in its last commit.
  5. **Decision 9 used other numbers than the table.** Renumbered to the table, with the empty box first.
  6. **The check order made RK4 and RK5 impossible.** New order in decision 9: empty box, unlisted word, short line 1, line 1, version, line count, per-line, data, read. RK4 to RK6 now give R40, R42 and R40 or R41, and RK8 and RP13 test the order.
  7. **The last line's length was not in the format.** Every line now has four words; the last is zero-padded to three data words (0 to 29 padding bits, all zero when read), so R30 and R41 say "of 4 words", and lengths in Dana's table were recomputed (Dana 36 words in 9 lines).
  8. **The proof was false for word 1.** Decision 3 now says line 1's check has no separate line-count term, so a change to word 1 shifts the check by an odd weight times a non-zero difference; RK1 covers every change of word 1, so every change of version and line count.
  9. **Golden codes before the list is final.** Decision 15 and Question 7: the 14 replacements are the first step of stage A, the literals are provisional until the owner's word, one re-pin is allowed, and stage C does not start before the list is frozen. The owner's read is named as one more task, by the end of Mon Dec 7.
  10. **Questions 1 and 2 were defaulted but only the owner can answer them.** They are now blocking gates with a deadline, and each says what ships with no answer (only stage A; stages A to C).
  11. **The result part did not fit the code.** Decision 2 and the target files now name the code path: plan from `values.planStart` and `values.planLength`, the same `send` and `commandsFor`, the slot write with the boxes' draft untouched, no request notes, and R61 to R63 for the heading, button and fictional note. Rows RN14 to RN16 test it. `continue-form.ts` stays unedited.
  12. **Tests sat where the import rules forbid them.** RW4 hashes with the global `crypto.subtle`; RW5 is in `src/ui/screens/continue/code-words.test.ts`; RQ2 and RQ4 are in `src/ui/parts/qr-square.test.ts`; the files that hold each string are named in the target files.
  13. **Rule 5.** The header carries a 2-bit fictional mark outside `ReturnValues`; Continue's result says it (R61). The money picture after a rebuild still shows no mark, because only `loadExample` sets it and `apply.ts` is not this ticket's to edit: Question 12 puts it to the owner.
  14. **The schedule was too tight (the review's last finding, which was cut off in the text I was given at "the allowlist").** The estimate is restated honestly at 17 to 21 hours in five stages, handed over in stages with a suggested calendar, Chromium for the three-size accessibility runs and WebKit best-effort (the spec allows it), and a longer cut list that ends with the sheet. The tier 3 review and the owner's reads are named as sharing the same days. If the reviewer's text said more, the coordinator should send it.
- **Not changed, and why.** "Nothing is saved on this computer" (R21) and "This site keeps nothing" (R2) stay: they describe the site and are true by construction, and the review did not object. The 13-name table in the codec stays a copy of the screens' words on purpose (decision 4).
- Measured by reading, not by a build: the built `out/` file sizes (gzip default level) and `out/index.html`. Counted by a throwaway script in the session's scratchpad (not the repository): the bit counts of the table, using decision 4's layout with first-day flags, 2-bit list counts and a 1-bit "as the method says" for who pays; the line counts and words were recomputed by hand for the new header and four-word lines. They are estimates of the real codec, to be replaced by stage A's measured numbers. The word list's properties (1,024 words, unique, 4 to 8 letters, sorted, no shared first four letters, no pair one edit apart) were checked on direction B's list with a script, and the 14 words of Question 7 were found in it by search.
- Facts about the outside, with their source and date: the npm registry's `qrcode/latest` and `jsqr/latest` entries read on 2026-12-06 (versions, licences, dependencies and sizes in decision 11). To be read at the install: that package's licence texts, `jsqr`'s release history and whether it is maintained, and the built size each adds. To be read for the owner's source read: that `getUserMedia` needs a secure context, which browsers list `BarcodeDetector` with `qr_code`, and whether iOS Safari plays a muted inline camera stream on a page with this policy. The owner reads none of this on an agency's page, because no agency, form, fee or deadline is named in this ticket.
- QR capacities and versions in decision 6 and row RQ2 are from my memory of the standard's tables for alphanumeric mode at level M, not from a read of ISO/IEC 18004, and are to be replaced by `create`'s own reported version in the test.
- Could not determine: whether the built page's policy allows a camera stream in a `<video>` (decision 10 says to test it first, at the start of stage D); whether the build's lazy `jsqr` file passes `check-export` (read at the same time); whether WebKit's canvas capture works for the test's stream (row RM1 would then run in Chromium only, and say so); the exact first-load cost of the word list, the codec and `qrcode`'s `create` after tree shaking (stages B and D measure it); whether `qrcode`'s browser entry builds under this lint and type setup without a declaration beyond `create`; whether Dana's sheet stays at 4 pages (row RZ7 records it); the real counts of words (RC16 prints them); and whether `money.tsx` and `week-sheet.tsx` are in flux with other tickets.
- A phone's own camera app, reading the square (stage D), may offer a web search for the letters and digits. The page cannot control that. The square holds no address, which removes the main way the code could reach a server, and R6 says only Continue reads it. The owner may want a sentence on the printed part about it; none is written, because a claim about other apps' behaviour is not one the site can keep.
- A direction B idea not taken: nearest-word buttons are taken, the "second check word" is not (the line checks cover it).
- Questions the coordinator may want to put to the owner first: 1 (the limit), 2 (the camera exception), 7 (the word list) and 12 (rule 5 after a rebuild).
- Answers, 2026-12-06. The owner's word, 2026-12-06, on leaving: "go with your suggested answers, if there is something that i didn't like or needs to change we'll discuss it then. just carry on." Questions 1 and 3 to 12 take their defaults (1 the limit becomes the measured size plus 2,000 bytes, on the owner's standing word; 3 no Copy button; 4 `jsQR` loaded lazily; 5 letters and digits in the square; 6 keep the check word; 7 the list as filtered, for the owner's read; 8 ticked on the sheet, and the builder reports a fifth page; 9 no types package; 10 licence lines in About; 11 tier 2 for stages A to C, tier 3 for stage D; 12 as the ticket's default). **Question 2 is held for the owner**: it loosens the privacy lint rules and the source scan for the camera, and the coordinator told the owner that no privacy rule changes without them. Stage D (the camera) waits for their answer; stages A to C (the words, the square, Continue taking the words) go ahead.
- Stages A to C built 2026-12-07 from 6bcf0f7, in one workflow: a build, three review lenses (behaviour, rules, look), skeptics on each finding, two fix rounds and a recheck, then the coordinator's own full check. Stage D (the square, `qrcode`, `jsQR`, the camera) and stage E are not built; nothing on screen or paper mentions a square, a QR code or a camera.
  - **Check, coordinator's run:** `vp run check` exit 0. Lint 514 files clean; unit 149 files, 2,643 passed, 5 todo; first load 259,144 bytes gzip against 260,000; Chromium 937 passed, 2 skipped; a11y coverage complete; WebKit 923 passed, 16 skipped. No Dana or Renee expected value was edited. No change to `package.json`, the lockfile, the policy, the source scan, the lint rules, the allowlist or the privacy guard.
  - **Word list, frozen as built (Question 7's default), for the owner's read:** `src/packages/domain/resume-words.ts`, 1,024 words. RW4 pins the SHA-256 of the words joined by one space: `81187ccb150a3ef1072dcb8b281a9a78c798530606883d2831797382b9c9eb42`. That is the list's hash; the file's own hash changes with any comment and is not it. The 14 replacements: `brewery tavern tankard flagon cellar citadel turret hostel ledger wallet nickel pocket throne trophy` became `cinnamon thyme nutshell sailboat daylight parlor gateway gift kernel plow slope tent tray vase`. The golden codes in RC18 stay provisional until the owner's read; one re-pin is allowed.
  - **Measured lengths:** Dana 36 words in 9 lines, Renee 20 in 5, a heavy plan (8 costs, 2 incomes, both bank accounts, 1 request) 88 in 22. RK2 missed 0 of 106 neighbouring swaps; RK1 caught every other word at every position of the three codes.
  - **Pages (Question 8):** Dana's plain week sheet prints 5 pages with the code ticked and 4 without; only "Notes by hand" moves to page 5. Kept ticked, as the default says.
  - **Departure, the coordinator's call: the code starts unticked on longer sheets.** With the code ticked, the sheets of a session with a request or a record went past the owner's caps: a reprint with a request 8 pages against 6, a record sheet 7 against 5, an update with a request 8 against 6, a request sheet 7 against 5. `startSectionsFor` now leaves the code unticked when the session holds a request or a record; the box is still offered and can be ticked, and the return values on those sheets carry the same work. P1 (E1, E2), Y2, P2 and V19 assert the cap on the sheet as it starts and that the box starts unticked; P1 and Y2 still note the pages with it ticked by hand. Unit rows SO3 and SO3b. This departs from RZ1's "ticked on Start" for those sessions only; the owner may choose new caps instead.
  - **First-load limit:** raised from 250,000 to 255,000 and then 260,000 in two 5,000 steps on the owner's standing word, recorded in `scripts/export-checks.ts` and DESIGN.md's budget line together. Measured 259,144, so 856 bytes are left; stage D's `qrcode` will need another raise.
  - **Other departures, recorded:** (1) the codec's channel table has 7 entries, not decision 4's six, because the `somewhere-else` route's channel `directory` would otherwise make its Record entry uncodable; route ids are 2, as written. (2) Decision 9: a code that says 0 lines and whose line 1 checks gives R44 before the word-count step, so RV5's R44 is reached. (3) Suggestions (decision 9 step 2) are given only when 8 or fewer words are unlisted (`SUGGEST_FOR` in `resume-text.ts`); a pasted page of other text gets marks and no buttons, in one pass under 50 ms. (4) Decision 15's guard seeds: Dana's words cannot be seeds without loosening `scripts/seed-hygiene.test.ts` S1 (every seed starts `SEED-`), which is held; RB1 to RB4 instead scan the address, history state, title, storage, cookies, `window.name`, request URLs and bodies and the console for every code word of 5 or more letters. (5) When no code can be made, the card shows only R1, R11 and R10, and the sheet drops the section when the return block is unticked too (RZ8). (6) Copy by hand prints the code's lines when the box is ticked.
  - **Not built:** stage D (`compactOf`, `wordsOfCompact`, rows RQ and RM, R6, R7, R19, R25, R50 to R60) and stage E (RN13). Question 12's gap stands: a rebuilt Dana has no fictional mark on the money picture (RN15 records it); Continue's result says R61.
  - **Noticed, not this ticket's:** WebKit's MB20 in `e2e/motion.spec.ts` (About and Motion close at once) failed once in the builder's first full run and 1 of 5 when repeated alone; it passed in every later full run. In Chromium a second `page.pdf()` on one page once lost the `Versions:` footer text in Y2; the measures are ordered so the checked one runs first.
  - `CONTEXT.md`: the "Resume code" term, the "Return values" change and a key decision row, worded for what is built (no square yet).
- **The owner's choice, 2026-12-07: a shorter code, option C.** Asked "does it have to be so many words", then "how can we shorten it, its too many words right now". Shown a compare page (`.scratch/first-build/team/prototypes/2026-12-07/resume-shorter/index.html`, git-ignored) with Dana's card four ways: A as built (36 words, 9 lines), B the data packed tighter with 4-word lines (20 words, 5 lines), C packed tighter with lines of five data words and one check word and a short last line (18 words, 3 lines), D as C but dropping action records (18 words, lost data). The coordinator recommended B for the freeze; **the owner picked C.** C is lossless: the working codec and its tests are in the session scratchpad (`shorter-code/v2-pack-long/`), checked by a second reviewer (`shorter-code/refute-v2/`): round trips of Dana, Renee, the heavy plan, 6,000 random sessions a geometry and 44,998 cross-product cases; all 951,390 single-word substitutions caught with the right line named. Measured: Dana 18 words in 3 lines, Renee 11 in 2, the heavy plan 58 in 10 (from 36, 20, 88). The packing: a 1-bit whole-dollar amount form with a 4-bit width and the top bit implied; days inside the plan in 4 bits; a plan of 14 days and a count on the plan's first day in 1 bit each; preset names in 4 bits; paid-by as a prefix code; one "standard" flag per cost for the name's usual kind, issuer, who pays and nothing still owed, from a frozen table. To carry into the build: (1) the format was never deployed, so it replaces version 1 and no reader of the 36-word form is kept, and the golden codes are re-pinned once; (2) the usual issuer of "Credit card minimum" follows what Enter stores (the reviewer found Enter stores `unknown` unless `original` is picked); (3) a swap of a line's last data word with its check word is missed about 1 in 256 (1 in 128 today), outside the single-word guarantee, and the page says only what it knows; (4) on a phone the six-word line keeps today's two-words-across rule (3 rows a line), because Georgia's widest word does not fit three across at 390 px; (5) strings that say four words to a line change to six, listed in the Strings table before the build; (6) a few unusual sessions come out 1 to 4 words longer than today; about 4 in 60,000 very large plans become too big for a code and show R11.
- **Option C built 2026-12-07 from 5590fbb** (one workflow: build, three review lenses, skeptics, two fix rounds, recheck; then the coordinator's change and full check). This entry supersedes the four-word wording in the header, decisions 3, 4 and 9, rows RC16 and RP, and the measured lengths and page counts above; the Strings rows R23, R30, R32, R38 and R41 are updated in the table.
  - **Format:** lines of five data words and one check word, the last line shorter; the tighter packing of the option C entry. `RESUME_VERSION` stays 1 because the 36-word form was never deployed; an old 36-word code now gives R43 (line 1 does not match), which is moot. The word list and its RW4 hash are unchanged. Golden codes re-pinned once (RC18): Dana `basalt dogwood journal amber hallway bassoon croquet shiny lion tonic dustpan fern fancy lagoon foyer tabby bunting wetland`; Renee `banyan lounge journal artist sardine marmot pennant beaver sieve donkey forest`.
  - **Lengths:** Dana 18 words in 3 lines, Renee 11 in 2, the heavy plan 58 in 10 (RC16). On 80,000 generated sessions, 46,357 fit both formats: 9 came out longer (at most 2 words), the mean fell from 113.8 to 100.8 words, and none became too big (the new format fits 16,354 the old could not). The earlier estimate of about 4 in 60,000 too big did not reproduce.
  - **Issuer (point 2):** "Credit card minimum" writes its issuer in a short prefix code (unknown 1 bit, original or other 2 bits) instead of assuming one, so nothing is lost and Renee stays at 11 words; "Credit card bill" from the guided start stays standard with the issuer `unknown` implied.
  - **Checks:** RK1 and RK10 catch every single wrong word and name its line over Dana, Renee, the heavy plan and seven big plans (over 900,000 substitutions). RK12 records that a swap of a line's last data word with its check word is missed under 2% of the time. The reviewer's adversarial cases are in as RC21 to RC26 and RK11.
  - **R38 changed by the coordinator:** "One word in line {n} is different from my sheet" claimed more than the check knows (two changed words in a line also fail it). It now reads "Line {n} does not match. Read line {n} again, one word at a time. The other lines match." The other string changes are the owner-approved R23, R30, R32 and R41. CONTEXT.md's "Resume code" row now says six to a line.
  - **Layout (point 4, an accepted departure):** paper and a words block at least 44rem wide show one row of six; between the card's 40em switch and about 1,148 px wide (tablets, small laptops) each line shows as two rows of three; on a phone, three rows of two with the line label once. At 1280 the six-across fits with no spare width, so RL3 fails if a border or gutter grows. RL1 to RL5 prove no word splits at 320, 390, 900 and 1280 in Iowan, Palatino, Georgia, Times and generic serif, and on paper.
  - **Pages:** Dana's plain week sheet with the code ticked is 4 pages again (a print-only tightening of the code section, class `codeSection`). With the code ticked the capped sheets still exceed their caps (P1 E1 and E2 7 against 6, Y2 6 against 5, P2 6 against 5, V19 with a request 7 against 6), so they keep starting with the code unticked.
  - **First load:** 278,072 bytes against 280,000; no raise.
- **Question 2 answered, 2026-12-08.** The owner, in the conversation: yes, build stage D (the square and the camera), with the two packages (`qrcode` in the first load, `jsQR` loaded only when scanning) and the narrow exceptions of decision 10 in named files only. Stage D is tier 3: built on `second-build`, reviewed by several reviewers, and merged to `main` only after the owner signs off.
