// src/design/primitives/name-repeats.ts
import { distinctNames } from './distinct-names'

/** Buttons that repeat on one screen and sit in different components (the foot's Clear my work and the one a blocked
 *  screen offers, or the print-first button before each outside link) cannot be numbered by a parent. After a commit,
 *  every button whose text is `text` is read from the page and takes its position, or loses it when it is alone. */
export function nameRepeats(text: string): void {
  const buttons = [...document.querySelectorAll('button')].filter(
    (button) => (button.textContent ?? '').trim() === text && button.closest('dialog:not([open])') === null,
  )
  const names = distinctNames(buttons.map(() => text))
  buttons.forEach((button, index) => {
    const name = names[index] ?? text
    if (name === text) button.removeAttribute('aria-label')
    else button.setAttribute('aria-label', name)
  })
}
