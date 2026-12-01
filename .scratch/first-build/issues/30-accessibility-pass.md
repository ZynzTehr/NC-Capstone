# 30: Accessibility pass

**What to build:** A person using a keyboard, a screen reader, enlarged text or a narrow phone can finish every task on the site. This ticket adds an automated keyboard-only journey of the three core paths and a table of screens by states that proves each screen was checked in each state that can occur on it. It fixes what those checks find.

**Blocked by:** 27, 28, 29

**Status:** needs-info

**Phase:** 3

**Verify:** 2

**Decision references:** spec Experience Acceptance (the three core paths and the list of states), Shared parts and accessibility. `DESIGN.md` Interaction and accessibility, States, Colour, and the Acceptance rows on phone, zoom, keyboard, contrast and black-and-white paper. PRD FR09, AC10.

- [ ] The browser suite `accessibility` under `e2e/` passes inside `pnpm check` with axe reporting zero violations on every screen and state it visits.
- [ ] The suite walks the three core paths by keyboard alone: Start to food help; Start through money entry, a request and its answer to a printed week sheet; and paper back through Continue my work and Update from today.
- [ ] On every step of that journey the focused control has a visible focus ring, and a screen change moves focus to the new heading and sets the page title.
- [ ] The suite holds a table of screens by states: empty, filled, partial, unresolved, error, fictional, stale content, withdrawn route, after print and outside link. Each cell is a visited case or is marked as cannot occur, with the reason.
- [ ] The shared accessibility fixture from ticket 06 still runs in every other browser suite and is not weakened.
- [ ] Results and error summaries are announced through a polite live region, and each error sits beside its field in words.
- [ ] Every text pair is 4.5 to 1 or better and every control edge is 3 to 1 or better, by the automated scan and the token table in `DESIGN.md`.
- [ ] Under print media no meaning is carried by colour.
- [ ] Missing browser evidence is never recorded as a pass. VoiceOver in Safari, a real phone and other screen readers are left to the owner's hand passes and are recorded as such.
- [ ] A fix changes shared parts or screen styles only. It adds no dependency, no animation and no new screen.

## I/O and edge cases

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | Each visited screen at 320px wide | No sideways scroll |
| E2 | Each visited screen with the root text size doubled, 200 percent | The layout reflows with no sideways scroll and no clipped text |
| E3 | Every control on each visited screen | At least 44 by 44 CSS pixels |
| E4 | The three core paths with no pointer | Each path finishes by keyboard alone, with a visible focus ring at every step |
| E5 | Each visited screen and state under axe | Zero violations, with a label on every control |
| E6 | A sheet preview under print media | Black on white, with status in words and bracketed tags and nothing that depends on colour |

## To fill in at Gate 2

- The table of screens by states, with screen ids from ticket 06's table and the screens that exist after tickets 16 to 29.
- The exact key sequence of each core path, once the Gate 2 screens are fixed.
- Whether the Dec 7 shrink applies: blockers on the three core paths only, with the rest listed as limits.
- The list of states that cannot be reached in a browser, such as the withdrawn route after ticket 29.
