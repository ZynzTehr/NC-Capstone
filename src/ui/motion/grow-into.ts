// src/ui/motion/grow-into.ts
// A door or a card grows into the window (ticket 62, stage 3; the owner's word of 2026-12-08). On Start, "Work on my money" and "Check
// my credit and identity"; on the food chooser, the California CalFresh and Somewhere else cards. At Full a flat copy of the surface
// grows from its own box to the whole window (transform only, 340 ms, ease-out) and then fades away as the new screen's content
// fades in. The screen changes at once, under it: nothing waits on the growth to navigate, focus goes to the new screen's heading as
// it always did, and the browser's Back is as it was. The surface is an overlay outside the app, hidden from assistive technology, and
// it takes the presses of the window while it runs, so a second press does not reach the new screen. At Light there is no growth (the
// new screen fades in for 120 ms) and at Still nothing moves.
import styles from './grow-into.module.css'
import { easing, levelNow, play, token } from './play'

/** The surface's colour: the lead door is navy, every other door and card is a card. */
export type Tone = 'primary' | 'card'

const FADE_MS = 160
/** The surface starts to fade when the growth is most of the way (motion.css holds the new screen's content back a little longer,
 *  by `data-grow`, so it fades in as the surface fades out). */
const FADE_AT = 0.6
/** The new screen's content waits this share of the growth before it fades in (the same number as the delay in motion.css). */
const SCREEN_AT = 0.7

/** Who put the mark on the root last. A mark that is taken off later is taken off only by the growth that put it there. */
let marked = 0

/** The end of the growth that is running now, or null. Each growth has its own, so a late timer of an earlier one cannot end this one. */
let current: (() => void) | null = null
/** How long the surface takes presses, so a double press on a door does not press the screen under it. */
const PRESS_GUARD_MS = 250

/** True while a door is growing. A press that comes in this time does not navigate again. */
export function growing(): boolean {
  return current !== null
}

/** Grows `door` into the window. Call it in the press handler, before the screen changes, so the door's box is read while it is
 *  still on the page. Does nothing at Light and Still, and while another growth runs. */
export function growInto(door: HTMLElement, tone: Tone): void {
  if (current !== null || levelNow() !== 'full') return
  const from = door.getBoundingClientRect()
  const width = document.documentElement.clientWidth
  const height = document.documentElement.clientHeight
  if (from.width <= 0 || from.height <= 0 || width <= 0 || height <= 0) return
  const into = token('--motion-into', 340)
  const surface = document.createElement('div')
  surface.className = `${styles['surface']} ${styles[tone]}`
  surface.setAttribute('aria-hidden', 'true')
  // A press on the surface is taken and goes no further: it does not move focus off the new screen's heading.
  surface.addEventListener('mousedown', (event) => event.preventDefault())
  document.body.append(surface)
  // It takes presses only for a double press's time: after that a press goes through to the new screen, so a quick, meant press on
  // it is never lost while the surface fades.
  const through = setTimeout(() => surface.classList.add(styles['through'] ?? ''), PRESS_GUARD_MS)
  const root = document.documentElement
  const began = performance.now()
  const mine = ++marked
  root.dataset['grow'] = ''
  let over = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const clearMark = (): void => {
    if (marked === mine) delete root.dataset['grow']
  }
  const finish = (): void => {
    if (over) return
    over = true
    clearTimeout(timer)
    clearTimeout(through)
    surface.remove()
    if (current === finish) current = null
    // The mark delays the new screen's arrival (motion.css). Taking it off while that arrival runs would change the delay of a
    // running animation, and the screen would jump to its end: it stays until the arrival is over.
    const arrival = into * SCREEN_AT + token('--motion-screen', 220)
    setTimeout(clearMark, Math.max(0, arrival - (performance.now() - began)) + 50)
  }
  current = finish
  const start = `translate(${from.left}px, ${from.top}px) scale(${from.width / width}, ${from.height / height})`
  void Promise.all([
    play(surface, [{ transform: start }, { transform: 'none' }], { id: 'door-grow', duration: into, easing: easing() }),
    play(surface, [{ opacity: 1 }, { opacity: 0 }], {
      id: 'door-fade',
      duration: FADE_MS,
      delay: into * FADE_AT,
      easing: 'ease-in',
      fill: 'both',
    }),
  ]).then(finish)
  // A tab that is hidden may hold an animation back: the surface goes in any case.
  timer = setTimeout(finish, into + FADE_MS + 1000)
}
