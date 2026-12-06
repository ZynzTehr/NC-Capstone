---
status: accepted
---

# Tailwind for layout scaffolding, plain CSS for the look

The app adds Tailwind CSS 4.3.5 through its Vite plugin, for layout only: display, flex, grid, gap, width and spacing of boxes, and the breakpoints that change them. Colour, type, borders, focus and every other part of the look stay in `tokens.css`, `base.css` and the CSS modules. Decided by the owner on 2026-12-05, to make the app's layout easier to adapt across screen sizes. The owner approved the new dependency in the same message.

## How it is held to layout

- `src/ui/styles/layout.css` imports Tailwind's theme and utilities only. Its reset is not imported, because `base.css` is the page's reset.
- The default theme is dropped (`--*: initial`), so no colour, font, text size, shadow or radius utility exists. Only a 0.25rem spacing step and four breakpoints are defined.
- The breakpoints are in em (40, 48, 64 and 80em), so a larger text setting gives the narrower layout, as the CSS modules do. `lg` is 64em, the guided start's desktop width.
- Utilities sit in a cascade layer, so a CSS module rule wins over a utility that sets the same property.
- Only `src/` is scanned, and not its tests. Tailwind makes a utility from any scanned word that looks like one, including words in comments; such a stray utility never applies, since elements carry CSS module class names and the utilities written on purpose.
- Unit rows TW1 to TW4 (`scripts/layout.test.ts`) check these rules, and that no class name in `src/` carries a colour, a type style, a border, a shadow, or a colour or image as an arbitrary value. The colour-use rows C1 and C2 still apply to every stylesheet under `src/`, and the export checks (no `url(` in a stylesheet, the first-load limit) to the built CSS.
- A utility never reorders boxes visually: page order stays screen order and Tab order.

## Considered options

- **Plain CSS modules only, as before.** Each layout's media queries live in its own module. This works and stays in place for every existing screen.
- **Tailwind for everything.** It would replace the tokens and the colour and contrast rules that DESIGN.md and its tests depend on, days before the feature freeze.

## Consequences

- A new development dependency, `tailwindcss` and `@tailwindcss/vite`, pinned exactly and added to the allowlist in `scripts/no-model-sdk.test.ts`. Nothing is added at run time; the utilities compile into the one stylesheet.
- Source ban B32 still bans `url(`, fonts and every stylesheet `@import`, except an import of Tailwind's `theme.css` or `utilities.css` into a layer.
- The first use is the guided start's Back and Next row. Existing layouts move over only when they are next changed, or after Gate 3.
- The first load grew by about 670 bytes compressed, to 202,301 bytes against the 205,000 limit of that day.
