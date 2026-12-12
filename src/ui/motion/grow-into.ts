// src/ui/motion/grow-into.ts
// A door or a card grows into the window (ticket 62, stage 3 and 3b; the owner's word of 2026-12-08). On Start, "Work on my money" and
// "Check my credit and identity"; on the food chooser, the California CalFresh and Somewhere else cards. At Full a copy of the pressed
// box (the same size, colour, border, radius and shadow, because it carries the same classes) is put where the box is and scaled up
// about its own centre, by transform only (340 ms, ease-out), until it covers the window with its edge, its rounded corners and its
// shadow out of sight (a little past the least that does, so they are gone by the time the fade begins). It then fades away as the
// new screen's content fades in. The scale is uniform, so the corners stay round and
// the border keeps its thickness in proportion all the way. The screen changes at once, under it: nothing waits on the growth to
// navigate, focus goes to the new screen's heading as it always did, and the browser's Back is as it was. The copy is an overlay
// outside the app, hidden from assistive technology, and it takes the presses of the window while it runs, so a second press does
// not reach the new screen. At Light there is no growth (the new screen fades in for 120 ms) and at Still nothing moves.
//
// How the copy is sized without a style attribute. The policy is `style-src 'self'` (and rule B30 bans `style=`), and this folder
// writes no inline style, so the copy's width and height cannot go in a style. It is a `<canvas>` that nothing is ever drawn on: a
// box whose `width` and `height` are attributes, which the policy does not touch. They count whole pixels and not the border, so the
// box is the pressed box's own size to within half a pixel, and the first frame is scaled by the tiny remainder to make it exact. It
// loads nothing and draws nothing. The classes it carries give it everything else; `grow-into.module.css` only places it (fixed, at the
// window's corner) and turns off the transition a door's classes would add to a copy. A canvas does not match the door's own hover and
// press rules (they say `:not(canvas)`): the copy takes the shadow the pressed box shows at the moment of the press from `data-held`,
// which the same rules in the door's sheet read, so the shadow does not jump when the pointer is over the copy or a second press lands
// on it.
import styles from './grow-into.module.css'
import { easing, levelNow, play, token } from './play'

type Box = { left: number; top: number; width: number; height: number }
type Size = { width: number; height: number }

/** True when the point (x, y), measured from a rounded rectangle's centre, is inside it: half its width and height, one radius. */
function insideRounded(x: number, y: number, halfWidth: number, halfHeight: number, radius: number): boolean {
  if (x > halfWidth || y > halfHeight) return false
  const cx = Math.max(0, x - (halfWidth - radius))
  const cy = Math.max(0, y - (halfHeight - radius))
  return Math.hypot(cx, cy) <= radius
}

/** How far to scale `box`, about its own centre, so that the window lies wholly inside its fill: inside its border and inside its
 *  rounded corners, so none of the edge, the corners or the shadow is on the screen. The border does not scale away from the fill:
 *  `border` and `radius` are the box's own, in pixels. The window's farthest corner from the box's centre is the last to be covered
 *  (the shape is symmetric and convex), so that one corner is tested, with a pixel to spare. Never less than 1. */
export function coverScale(box: Box, win: Size, border: number, radius: number): number {
  const cx = box.left + box.width / 2
  const cy = box.top + box.height / 2
  const dx = Math.max(cx, win.width - cx) + 1
  const dy = Math.max(cy, win.height - cy) + 1
  const halfWidth = box.width / 2 - border
  const halfHeight = box.height / 2 - border
  const inner = Math.max(0, radius - border)
  const covers = (scale: number): boolean => insideRounded(dx, dy, halfWidth * scale, halfHeight * scale, inner * scale)
  if (halfWidth <= 0 || halfHeight <= 0) return 1000
  let high = 1
  while (!covers(high) && high < 1000) high *= 2
  let low = high / 2
  if (high === 1) return 1
  for (let step = 0; step < 24; step += 1) {
    const middle = (low + high) / 2
    if (covers(middle)) high = middle
    else low = middle
  }
  return Math.max(1, high)
}

/** How far past the least covering scale the growth goes, as a share of the growth. The shared curve is about 98 percent of the way
 *  when the fade begins, and the least covering scale puts the edge a pixel outside the window, so without this the border would
 *  still be on the screen as the fade starts (a thin rule of ink clinging to one side). At 8 percent the edge is gone by about
 *  half the growth and a person still sees the box's own edge sweep out; a bigger number would take it off the screen sooner. */
const OVERSHOOT = 1.08

/** The scale the growth ends at: past the least that covers the window, so the edge has left before the fade begins. */
export function growScale(box: Box, win: Size, border: number, radius: number): number {
  return 1 + (coverScale(box, win, border, radius) - 1) * OVERSHOOT
}

/** The states of a door's shadow that its sheet gives a copy by `data-held`: at rest, under the pointer, held down. */
const HELD = [null, 'hover', 'active'] as const

/** The first length of a computed `box-shadow` (its x offset), or 0. */
function shadowOffset(shadow: string): number {
  return parseFloat(/(-?\d*\.?\d+)px/.exec(shadow)?.[1] ?? '0')
}

/** Gives the copy the shadow its door has now. A door under the pointer lifts and one that is held down presses in, and the browser has
 *  let its `:active` go by the time the click comes, so the state is read from what the door shows: the copy (in the page, so its
 *  styles are computed) is tried at each state, and the one whose shadow is nearest the door's is kept. A door in the middle of its
 *  own transition is matched to the nearer state. The copy has no transition, so each is read at once. */
function takeShadow(door: HTMLElement, surface: HTMLElement): void {
  const want = shadowOffset(getComputedStyle(door).boxShadow)
  let best = Number.POSITIVE_INFINITY
  let chosen: (typeof HELD)[number] = null
  for (const state of HELD) {
    if (state === null) delete surface.dataset['held']
    else surface.dataset['held'] = state
    const off = Math.abs(shadowOffset(getComputedStyle(surface).boxShadow) - want)
    if (off < best) {
      best = off
      chosen = state
    }
  }
  if (chosen === null) delete surface.dataset['held']
  else surface.dataset['held'] = chosen
}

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

/** Grows a copy of `door`'s own box into the window. Call it in the press handler, before the screen changes, so the box is read while
 *  it is still on the page. Does nothing at Light and Still, and while another growth runs. */
export function growInto(door: HTMLElement): void {
  if (current !== null || levelNow() !== 'full') return
  const from = door.getBoundingClientRect()
  const width = document.documentElement.clientWidth
  const height = document.documentElement.clientHeight
  if (from.width <= 0 || from.height <= 0 || width <= 0 || height <= 0) return
  const look = getComputedStyle(door)
  const border = parseFloat(look.borderTopWidth) || 0
  const radius = parseFloat(look.borderTopLeftRadius) || 0
  // The canvas's attributes are the box without its border, in whole pixels: its own box is that and the border again.
  const own = { width: Math.round(from.width - 2 * border), height: Math.round(from.height - 2 * border) }
  if (own.width <= 0 || own.height <= 0) return
  const box = { left: from.left, top: from.top, width: own.width + 2 * border, height: own.height + 2 * border }
  const far = growScale(box, { width, height }, border, radius)
  const into = token('--motion-into', 340)
  // The copy: the pressed box's own classes (its colour, border, radius and shadow, in every width of window), and a size that is
  // the box's own. The attributes are the only way in: no style is written.
  const surface = document.createElement('canvas')
  surface.setAttribute('class', `${door.getAttribute('class') ?? ''} ${styles['copy'] ?? ''}`.trim())
  surface.setAttribute('width', String(own.width))
  surface.setAttribute('height', String(own.height))
  surface.setAttribute('aria-hidden', 'true')
  // A press on the surface is taken and goes no further: it does not move focus off the new screen's heading.
  surface.addEventListener('mousedown', (event) => event.preventDefault())
  document.body.append(surface)
  takeShadow(door, surface)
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
    // running animation, and the screen would jump to its end: wait for any running screen-in animation to settle (capped by a timer).
    const arrival = into * SCREEN_AT + token('--motion-screen', 220)
    const wait = Math.max(0, arrival - (performance.now() - began)) + 50
    const arrivals = [...document.querySelectorAll('main > *')]
      .flatMap((element) => element.getAnimations())
      .filter((animation) => animation instanceof CSSAnimation && /screen-in/u.test(animation.animationName))
    if (arrivals.length > 0) {
      const cap = setTimeout(clearMark, wait + 1000)
      void Promise.allSettled(arrivals.map((animation) => animation.finished)).then(() => {
        clearTimeout(cap)
        clearMark()
      })
    } else {
      setTimeout(clearMark, wait)
    }
  }
  current = finish
  const place = `translate(${from.left}px, ${from.top}px)`
  void Promise.all([
    play(
      surface,
      [
        { transform: `${place} scale(${from.width / box.width}, ${from.height / box.height})` },
        { transform: `${place} scale(${far})` },
      ],
      {
        id: 'door-grow',
        duration: into,
        easing: easing(),
        fill: 'both',
      },
    ),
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
