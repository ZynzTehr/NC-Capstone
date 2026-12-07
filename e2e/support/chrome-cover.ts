// e2e/support/chrome-cover.ts
// The opening page's covering check (WCAG 2.4.11), run in the browser through `page.evaluate`, so it has to be one function with
// no outside names. It lists the controls whose centre has a piece of the page's chrome in front of them.
//
// It looks at what is drawn in front, not at where a click would land. A hit test skips every element that has
// `pointer-events: none`, and most of the opening page's chrome has it (the brand row, the buttons' row, the light and the app
// layer), so for the length of the check the chrome is given pointer events through a constructed style sheet (which a strict
// style policy allows), the stack at the point is read from front to back, and the sheet is taken away again. Chrome that lies
// behind the control, such as the film's stage and the app layer behind the buttons, is not in front of it and is not covering it.

/** `everyButton` checks every button of the opening page's own row of buttons; otherwise the control that has focus. Returns the names of the
 *  covered controls. */
export function coveringChrome(everyButton: boolean): string[] {
  const sheet = new CSSStyleSheet()
  sheet.replaceSync('[data-landing-chrome], [data-landing-chrome] * { pointer-events: auto !important; }')
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
  const found: string[] = []
  try {
    const controls: HTMLElement[] = []
    if (everyButton) {
      for (const button of document.querySelectorAll<HTMLElement>(
        '[data-landing-open] > [data-landing-chrome] button',
      )) {
        if (button.getClientRects().length > 0) controls.push(button)
      }
    } else if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
      controls.push(document.activeElement)
    }
    for (const control of controls) {
      // The part of the control that is in the window, because a control taller than the window has its centre off screen.
      const box = control.getBoundingClientRect()
      const x = (Math.max(box.left, 0) + Math.min(box.right, innerWidth)) / 2
      const y = (Math.max(box.top, 0) + Math.min(box.bottom, innerHeight)) / 2
      const stack = document.elementsFromPoint(x, y)
      // The stack is in front-to-back order. What is before the control, or before anything inside it, is in front of it.
      const own = stack.findIndex((element) => element === control || control.contains(element))
      const name = `${control.tagName.toLowerCase()} '${(control.textContent ?? '').trim().slice(0, 30)}'`
      if (own === -1) {
        // The control is not drawn at that point at all (hidden or clipped away), so there is nothing to compare.
        if (everyButton) found.push(`${name} (not at its own centre)`)
        continue
      }
      for (const element of stack.slice(0, own)) {
        const chrome = element.closest('[data-landing-chrome]')
        if (
          chrome !== null &&
          chrome.getClientRects().length > 0 &&
          getComputedStyle(chrome).visibility !== 'hidden' &&
          !chrome.contains(control)
        ) {
          found.push(name)
          break
        }
      }
    }
  } finally {
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((item) => item !== sheet)
  }
  return found
}
