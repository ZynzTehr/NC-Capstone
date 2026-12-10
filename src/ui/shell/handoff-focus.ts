// src/ui/shell/handoff-focus.ts
// Where focus goes when the opening page hands over to the app (ticket 59 follow-up). Focus always moves to the app's heading, for
// screen readers and for the keyboard. The ring round it shows only when the keyboard made the handoff: a person who scrolled or
// clicked through the page did not ask for it, and the blue box was noise. Nothing here touches any other focus style.

/** What the person last used before the page ended. */
export type Input = 'keyboard' | 'pointer'

type Focusable = { focus(options?: FocusOptions): void }
export type Quietable = Focusable & {
  setAttribute(name: string, value: string): void
  removeAttribute(name: string): void
  addEventListener(type: 'blur', listener: () => void, options: { once: boolean }): void
}

/** The mark that quiets the ring of one element, for a browser that has no `focusVisible` option. It is put on for one handoff and
 *  taken off when that element loses focus (the rule is in landing-gate.module.css). */
export const QUIET_ATTRIBUTE = 'data-quiet-focus'

/** True when `focus()` reads a `focusVisible` option. The probe is given an element that is not on the page, so nothing takes focus. */
export function focusVisibleSupported(probe: Focusable): boolean {
  let read = false
  const options = {
    get focusVisible(): boolean {
      read = true
      return false
    },
  }
  probe.focus(options)
  return read
}

/** Moves focus to `heading`. By the keyboard it is a plain `focus()`, which the browser draws a ring for. Otherwise the ring is
 *  asked not to show: by the `focusVisible` option where it exists, and by a mark on this one element where it does not. */
export function focusAfterHandoff(heading: Quietable, input: Input, supported: boolean): void {
  if (input === 'keyboard') {
    heading.focus()
    return
  }
  if (supported) {
    heading.focus({ focusVisible: false })
    return
  }
  heading.setAttribute(QUIET_ATTRIBUTE, '')
  heading.addEventListener('blur', () => heading.removeAttribute(QUIET_ATTRIBUTE), { once: true })
  heading.focus()
}
