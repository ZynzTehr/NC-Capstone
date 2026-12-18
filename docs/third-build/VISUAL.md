# Art direction and interaction contract

The guide should feel like opening a pocket, laying the actual objects on a table and doing one useful thing with each. Start with the person’s question. Every object teaches a fact, indicates a state or helps someone act. Keep decorative layers out of the accessibility tree. All information and actions are real text and controls.

[Cover](plates/1280x720/01-cover.png) · [Money picture](plates/1280x720/08-payday.png) · [Fees](plates/375x812/05-fees.png) · [Food](plates/375x812/21-food.png) · [Call](plates/375x812/24-call.png) · [Credit](plates/375x812/26-report.png)

![Desktop money picture with $75 on hand, today’s amount, the red clip and the next payment](plates/1280x720/08-payday.png)

## Rebuild from the originals

Use [book.css](reference/source/book.css.txt) for measured composition, [book.js](reference/source/book.js.txt) for scene and transition order, [wren.js](reference/source/wren.js.txt) for the original inline bird, [fonts.css](reference/media/fonts.css) for font mapping and [the asset manifest](reference/manifest.json) for exact bytes. Recreate presentation in the existing CSS modules and React components. Keep the money, content, motion and safety logic from the app. Do not import the archived runtime, link a screenshot as a screen, iframe the guide, trace the logo into a new design or replace the scenes with stock photos.

| Element | Target |
| --- | --- |
| Ink and paper | Navy #102a45, paper #fffaf0, indigo #154494, muted #415266, warning #ae351e, accent #ffb224. Darken busy photos behind white copy. Keep numbers and labels legible with images off. |
| Type | Anton 400 for the compressed chapter heading. Newsreader roman and italic for paper headings, numbers and the cover accent. DM Sans for body and controls. Body starts at 17px / 1.47. Match weights, tracking and wrap, including italic sizing. Handwriting is optional decoration only. |
| Scale | Desktop hero `clamp(50px,min(5.6vw,10vh),104px)` at 1.03, tracking −.026em. Cover uses its own 47–110px range at 1.12. Newsreader subheads start at 32px / 1.06. Use the original small-screen overrides and verify zoom. |
| Mark | Use [pocketstead.svg](reference/pocketstead.svg) for the stitched pocket mark and [Pocketstead-logo.svg](reference/Pocketstead-logo.svg) as the lockup reference. Use live name text from `app.config.ts`. One accessible name. |
| Material | Layer `pocket.webp` over `twill.webp`. Preserve the opening and clipped contents. Paper, green, yellow, red and grain textures keep a common light source. Use the paper margin and shadow to separate layers. Keep the ledger rings clear of text. |
| Objects | Original chip, patch, phone, food, pencil, coin, key, sprout and clip retain their alpha and proportions. The red clip straddles the **top edge** of the shortfall slip, top −24px, right 14px, width 48px, 2° turn and contact shadow. On small screens use top −18px and width 36px. Keep the loop above the paper, clamp on the face and the back behind. Do not crop it. |
| Lighting | `ride.webp` for release card and fees, `table.webp` for money, bank and paper, `market.webp` for food, `call.webp` for asking, `night.webp` after the call and `lamp.webp` for the report. Match the photographed scene, focal point, ink contrast and overlays at each size. No state postcard motif. |

## Layout and film continuity

- The existing opening and Skip remain. The cover is the first reference frame **after** the film. Return Home without replaying it. Use the familiar mark, About, clear, example disclosure, motion choices and Ask Wren where available. Never let a floating action obscure a number, field or keyboard.
- Over 900px, preserve the 53/47 cover and approximately 54/46 work composition. Credit and help use the portrait scene and adjacent reading surface. At 1280×720 the money picture begins around x=65 and the slip around x=730. The ledger enters below the answer. Keep original proportions and hierarchy when copy changes.
- At 900px and below, place the scene above the working surface. Keep the question, today’s amount and next action early. At 790px and below, default to the day list, with a clearly labeled Calendar switch. Do not hide the other forecast. Preserve the selected date when resizing. Test 320px, portrait and landscape tablet, short landscape phone, 200% text and a visible software keyboard.
- Respect [the accessibility fixture](../../e2e/accessibility-fixture.ts). Keep narrow layouts in normal flow. On wide screens use only the existing permitted, marked, non-covering side column when it fits at 64em or wider. Keep content readable at 901–1023px without fixed chrome. Use decorative scene layers behind content without creating a second scroll trap. Keep money visible or a short jump away. Document these layout deltas.
- On a slow connection or image error, render the same headings, task order, money and controls immediately against solid surfaces. No blank film, skeleton dependency or delayed input.

## Motion has a job

Use [the existing motion levels](../../src/design/primitives/motion/motion-level.ts). The archived timings are references. All transitions are interruptible. A rapid Back, confirmation, resize, losing focus or changing motion level must leave the correct final screen with no duplicate focusable tree.

| Moment | Full | Light or Still |
| --- | --- | --- |
| Topic focus and entry | The matching item rises out of the pocket on pointer or keyboard focus. One tap enters directly. Retain the selected object through the scene crossfade, about 680ms, and prop movement, about 595ms. | Short opacity change in Light. Immediate final view in Still. |
| Cover return and ledger | Pocket settles in about 480ms. The bound page arrives in 450ms. Keep the answer visible through the change. | No parallax, continuous texture or delayed reading. |
| Card | Flip the same card in 680ms with 1200px perspective. Face and back expose different useful facts. | Swap faces. Keep the accessible label and focus accurate. |
| Wren | Preserve the drawn tail, wing, eye and pose. Greet once with a brief blink or wing movement around 520ms. Point only when “Show me” has a target. | A still pose with the same visible hint. Never loop for attention. |
| Select | Rotate the drawn caret through 180° in 180ms, anchored to its center. Move the menu 6px as it comes in. | Skip translation in Light. Still uses an immediate direction change. |
| Month | The week rows follow the navigation direction briefly. Announce the month once. | An immediate swap with the same focus and date rules. |

Limit any reference canvas cue to the active scene, at most 1.5 device pixel ratio and the short initial play. Stop on hidden, print, navigation and reduced motion. Keep the film’s performance and no-flash checks. Motion must never hold up a task.

## Custom controls

[Try the separate interactive study](controls/index.html). Its icons are in [controls/icons](controls/icons). Use the original 24-unit SVG paths in reviewed local UI components. Printed and high-contrast states must stay clear when decorative imagery is unavailable.

- **Select.** Replace visible native menus in day and location pickers, schedule, payment, account and other choices with one reusable select-only control. Keep a real label, validation, keyboard and assistive semantics. The drawn 20px caret sits 18px inside the right border, 16px on phones, with an extra text gap. Minimum field height 54px. Bind direction to expanded state. Distinguish highlighted and selected items with a visible check. Flip above when needed. Constrain and scroll the menu without obscuring the selected option or the software keyboard. Arrows, Home, End and typing browse. Enter or Space confirms. Escape cancels. Tab closes and moves on. No accidental choice on outside touch. See [select-only guidance](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/).
- **Calendar.** Give expected and usable dates different plain labels. Offer a readable date button, calendar glyph, plain typed fallback, named month controls and “I’m not sure yet” where valid. On open focus the selected or first relevant date. Use an accessible calendar grid with one tab stop, full day names, current and selected states, arrow keys for days and weeks, Home/End, Page Up/Down for month and Escape to close unchanged. Enter selects. Return focus to the invoking field. Distinguish unavailable, unknown and outside the plan. Explain a blocked date. The study limits dates to Dec 16–Feb 28 only for the fictional exercise. See [calendar guidance](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/).
- **Other controls.** Map `checkbox/checked`, `radio/selected`, `prev/next`, `close`, `search`, `today`, `device/shared`, `paper`, `lock`, `alert`, `swipe` and `check` to the matching actions. Style actual checkbox and radio inputs and keep their labels clickable. Preserve number entry, decimal keyboard, copyable text and forced-color support. Keep browser permission, system print, native file, keyboard and tab-close surfaces under browser control. Never simulate permission or operating-system prompts.
- **Swiping.** On phone and tablet use a one-finger horizontal swipe inside the calendar to move one month, on the card to turn it, and on bounded lesson pages or a report example to move one step. A horizontal gesture may only navigate a reversible view. Do not change money, select a date, submit, delete, switch forecast, dismiss dirty work or navigate the whole document by swipe. Buttons and keyboard remain equivalent. Show a short hint once in context.
- **Gesture details.** Require a primary touch or pen, horizontal movement ≥48 CSS px and >1.5× vertical movement. Ignore starts inside the 24px browser-edge zones, text entry, active selection or an unrelated scroll container. Cancel on a second pointer, pointer cancellation or interrupted gesture. Allow vertical scrolling and pinch zoom. Suppress the synthetic click after a swipe, including at bounds. Left advances and right goes back. Never wrap past the end. Screen-reader use cannot depend on gestures. See [single-pointer alternatives](https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html).
- **Size and focus.** Favor 44px or larger hit areas. At 320px a seven-day row needs 308px of inner width to preserve 44px targets. Adjust the calendar’s gutters before shrinking targets. Maintain visible focus and contrast for all states. Custom styling is incomplete until keyboard, touch and assistive technology checks pass.

## Paper and return

Use [sheets.js](reference/source/sheets.js.txt) as the visual example and [the app’s sheets](../../src/sheets) as the data source. The reference composes a 178×246mm working area, roughly 15mm print margins, 10.5pt body text and a 74mm code area. Test actual Letter and A4 content boxes. Keep time, date and payment labels readable in black and white. Preserve dates and critical facts in long plans. A weekly summary plus final day can accompany detailed rows beyond 21 days.

Measure the rendered, selected contents with fonts ready. Group headings with their first rows. Break only between units. Reserve the full code, clear margin and instructions before deciding how many notes lines fit. Start near 29 CSS px per writing line. If the code needs the next page, use the remaining space on each page. Never create a page just for empty lines or shrink a code to squeeze it in. With no code, reclaim the whole width. Test sparse and dense sheets, long labels, unknowns, return words and optional sections, printing twice, scanner readability and canceled print. No fixed promise of one page or a fixed note count.
