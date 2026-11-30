# Design brief

This brief sets the direction for the first build. The requirements are in `docs/product/PRD.md` and the screen sketches are in `docs/product/wireframes/`. Implementation tickets link here for anything a person will see or print.

## Who this is for and what they do

A person in their first week home after release. They may be on a library computer with a time limit, or on a phone with little data, and they may have no phone of their own. Money is short, and unfamiliar money services have given them reasons for distrust. A helper may read a sheet the person chooses to share.

The core task is to see what money can be used, find the first day it runs short, take one next step, and leave with paper. A second visit usually starts from that paper, so the first thing a returning person needs is a place to re-enter its numbered values.

The site never asks who the person is. It has no signup, no history questions and no eligibility screening.

## Direction

The direction is restrained. This is a working tool used under stress, so its identity is plain speech, visible unknowns and paper that matches the screen. The PRD names decoration as the first thing to cut.

The organizing idea is that the screen is the sheet. Every screen is one section of the week sheet being filled in, and the print preview shows exactly what the printer will produce. Screen and paper share one visual language: ruled rows, boxed fields, day-numbered lines, a column of figures on the right, and status written as a word in brackets. A person who has used the paper can read the screen, and the reverse.

The six sketches are the approved structure, confirmed on 2026-11-29, so no competing concepts were drawn. Visual balance is still unproven until the first rendered review at Gate 1.

Two hypotheses, not yet tested with intended users: seeing the same layout on screen and paper makes the paper feel trustworthy, and showing unknowns as words makes a partial picture easier to act on than a single number would.

## Visual system

### Colour

The values were sampled from the sketches. Ticket 06 confirms each pair with a contrast check before use.

| Role | Value | Used for | Contrast |
| --- | --- | --- | --- |
| Paper | `#F3F5F1` | Page background | Base |
| Field | `#FFFFFF` | Inputs and boxed rows | Base |
| Ink | `#19241F` | Text and figures | 14.5 to 1 on Paper |
| Muted ink | `#53635A` | Helper text and labels | 5.8 to 1 on Paper |
| Action | `#315E48` | The one primary button on a screen | White text at 7.4 to 1 |
| Rule | `#CBD3CC` | Dividers between rows only | Decorative |
| Field border | `#6F7B73` | The edge of every input and choice | 4.0 to 1 on Paper |

The sketches draw input edges in the light Rule colour, which is 1.4 to 1 against Paper and too faint to mark a control. Inputs use Field border in its place.

Deep green is the only accent. It reads as money without borrowing a bank's blue, and it prints as dark grey. There is no red: a shortfall is shown with a minus sign, bold ink and the word "short". There is no dark theme in this build, and print is always black on white.

### Type

One system font stack, so nothing is downloaded and the page renders at once on a slow connection and a locked-down computer. Three registers do the work.

- Instruction text is the body face at 1.125rem with a 1.6 line height, in lines of about 65 characters.
- Figures are money and day numbers in bold tabular numerals at 1.5rem, right-aligned in a column the way a ledger sets them.
- Labels are 1rem bold capitals with slight letter spacing, in Muted ink. They name the sheet section, mark a fictional example and carry status tags.

Headings are 1.75rem and 1.25rem bold. No text on screen is smaller than 1rem, and no printed text is smaller than 12 point.

### Layout

One column up to 36rem wide, left-aligned, on every screen size. A wide screen gets margins, not a second column. Spacing follows one scale of 0.25, 0.5, 0.75, 1, 1.5, 2 and 3rem.

Each screen has one primary button, full width and at least 2.75rem tall. Other actions are plain text buttons beneath it. Rows are separated by rules and space. There are no shadows, cards, icons that carry meaning alone, images or animation.

A strip at the top of every screen carries the app name from the config value and, when it applies, the word FICTIONAL. A line at the foot of every screen offers printing and clearing, and carries the demonstration notice.

## Words

Labels are written in the person's own voice, as in the sketches: "Work on my money", "Will my money last?", "What answer did I receive?". A button says what it does. "Print my request" is right; "Submit" is not.

- Use the short word: gap, short, owed later, paid, unknown.
- Say what is not known. "Pay expected Day 15. Amount and usable date not confirmed."
- Promise nothing. The banned phrases and their reasons are in `.agents/rules/authored-content.md`.
- A day is always written with its number and its date: "Day 5, Sat Dec 5".
- A status is a word in brackets and is the same on screen and paper: `[PENDING]`, `[OFFERED]`, `[CONFIRMED]`, `[REFUSED]`, `[NO ANSWER]`.

## Screens

| Screen | What the person does | It must show | Sketch |
| --- | --- | --- | --- |
| Start | Chooses a task | Six entries, that no account or phone is needed, that a reload loses work, and a blank sheet offer | w1 |
| Enter money and costs | Types cash, card, card access, costs and how each can be paid | The as-of date, a withdrawal as a transfer with its fee, and "unknown" as a choice on every amount | w4 |
| Will my money last? | Reads the picture | The combined gap and first short day, the earliest single-pocket shortfall directly beneath, what the figure does not include, and expected pay as not counted | w1 |
| Prepare my request | Proposes a later date or a split | Original and proposed terms, editable wording, print, and the answer received | w2 |
| Ask about my card bill | Prepares a hardship request | That an offer is not effective relief, the eight statuses, confirmed terms, and that the debt is still owed | w5 |
| Choose my assistance route | Picks a place | San Mateo County, Indiana, Somewhere else, and that release-card coverage is separate | w5 |
| Start food assistance | Opens an official route | Apply on the official website, paper and other ways, the blank worksheet, the date the sources were checked | w2 |
| Record what happened | Notes one outside action | Independent facts, with unknown date and no receipt allowed | w4 |
| My week sheet | Previews and prints | Selected sections, return values in form order, and a blank handwriting sheet | w3 |
| Update from today | Re-enters balances and marks costs paid | Which of today's costs are paid, and the plan end date unchanged | w3 |
| Continue my work | Re-enters the numbered values from paper | The entry form in the sheet's order, with the counted-on day as its own field and short sections for request answers and action summaries | w1 |
| Get my remaining balance | Reads the card guide | Questions to ask, the two program examples with their sources, and that a pending check is not usable cash | w6 |
| Do I want a bank account? | Reads comparison questions | That an account is optional and separate from this site | w6 |
| Clear my work | Confirms clearing | What clearing cannot reach: printed copies, pages waiting in a printer queue, downloads, browser history | None |
| About and limits | Reads what the site does not do | No filing, no negotiating, no eligibility decisions, and the privacy statement | None |

## States

Every screen is designed in each state that can occur on it.

- Empty. Nothing entered yet. Show what to type first and offer the blank sheet.
- Filled. Figures appear in the right-hand column.
- Partial. An amount, date or payment method is unknown. The figure keeps a line that names what is missing: "does not include" for an amount, a date or card money left out of the sum, and "payment method unresolved" for a cost that is counted but that no pocket can be shown to pay. A starting balance that is unknown produces no figure.
- Unresolved. A cost no pocket can be shown to cover. It is listed under its own heading and counted in the combined gap.
- Error. The message sits beside the field in words, and nothing else on the screen is cleared.
- Fictional. The strip reads FICTIONAL on screen and on every printed page.
- Stale content. More than 30 days since the source was checked. Detailed steps are replaced by the warning and the official source.
- Withdrawn route. Closed to new use, with the official source index.
- After print. One neutral line: "If nothing printed, copy the boxed lines by hand. Your work is still here."
- Outside link. Each one says it opens the official site in a new tab, and carries a "Link not working?" line that points to the source index.

## Print

Print is a first-class surface. A sheet is built from the same data as its preview, so the two cannot disagree.

- Letter paper with half-inch margins, one column, black on white, no fills, 1px rules.
- Nothing depends on colour, and there is no QR code.
- Boxes are drawn for handwriting, with write-in lines at least 8mm apart.
- Rows and sections do not split across pages.
- Each page footer carries the site address, the sheet date, any content versions, and the line "Self-prepared and user-reported".
- The return block is one boxed, numbered list titled "To continue on the website", in the order of the Continue my work form, with a blank column for new values.
- The week sheet has a day-by-day table with a blank "actual" column, so the person can keep working by hand.
- The assistance worksheet, the card guide questions and each request print in the same layout.
- A copy-by-hand view shows the return block as large plain text for anyone who cannot print.

## Interaction and accessibility

- A screen change moves focus to the new heading and updates the page title.
- Results and error summaries are announced through a polite live region.
- Every control is reachable and usable by keyboard, with a focus ring of a white inner line and an Ink outer line so it shows on every background.
- Every control is at least 44 by 44 CSS pixels with space around it.
- The layout holds at 320px wide and at 200 percent text size with no sideways scrolling.
- Amount fields have a visible label, a decimal keypad on phones, and a choice for "I don't know". The card amount also has "No card".
- Days inside the plan are chosen from a list. Only the plan start is typed as a date.
- The browser's leave-page prompt appears when work is in memory.
- Nothing moves. There are no transitions to respect or disable.

## Performance

Budgets for the exported site, measured in a lab run on a throttled mid-range phone profile on a slow 4G connection, with the device and network recorded beside the result.

- First load no larger than 200 KB compressed, with no font or image requests.
- Largest contentful paint under 2.5 seconds.
- Interaction to next paint under 200 milliseconds.
- Cumulative layout shift under 0.1.

## Acceptance

| Intended outcome | Check and conditions | Evidence or remaining gap |
| --- | --- | --- |
| A first-time visitor gets from Start to a dated first gap and a printable sheet with no account | Browser journey on the exported site at 360px and at desktop width | Recorded at Gate 2 |
| Food help is two actions from Start with no money entered | Browser journey | Recorded at Gate 1 |
| Screen and paper agree | Sheet tests on both fixtures, a PDF of each sheet, and one hand print per gate | Gate 1 has no sheet that holds fixture data, so it records the blank week sheet, and the fixture sheet tests are first recorded at Gate 2. Hand print depends on a printer being available |
| A partial figure is never shown as complete | Unit tests for each unknown, and a browser check that the "does not include" line is present | Unit tests recorded at Gate 1. The browser check is first recorded at Gate 2, when a person can enter an unknown |
| Usable on a narrow phone | No sideways scroll at 320px, every control 44 by 44 | Automated at each gate |
| Usable at 200 percent text size | Reflow check with the root size doubled | Automated at each gate |
| Usable by keyboard | Keyboard-only run of the three core paths with a visible focus ring | A hand pass at each gate on the core paths built by then. The automated journey is first recorded at Gate 3 |
| Usable with a screen reader | VoiceOver in Safari through the three core paths | By hand at each gate. Other screen readers are not tested |
| Contrast holds | Every text pair at 4.5 to 1 or better, every control edge at 3 to 1 or better | Automated scan plus the token table above |
| Black-and-white paper is complete | Print emulation shows no meaning carried by colour | Automated, plus the hand print |
| Budgets are met | The lab run described under Performance | Recorded at Gate 1 and Gate 3 |

The running build is also scored at Gate 3 on a six-criterion design rubric, and the scorecard is kept with the gate evidence. The targets are 9 or above for organizing idea, specificity, content and craft, and legibility and task. Typographic voice and motion are held lower on purpose, because this build uses system type and no movement, so the rubric's overall threshold is not claimed. Accessibility and performance are separate pass-or-fail gates.

## Open items

- The colour values are sampled from the sketches and need the contrast check in ticket 06.
- No real-device or real-printer run has happened yet.
- Reader comprehension and trust are untested with the intended users. The PRD proposes that trial for after the build.
