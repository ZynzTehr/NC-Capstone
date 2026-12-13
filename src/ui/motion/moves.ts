// src/ui/motion/moves.ts
// The named moves that need a script (ticket 62, stage 3): the app's arrival when the opening page ends, a guided step that
// slides in from the side the person travelled from, and the dock's one breath. Each goes through `play`, so Still makes none,
// Light keeps a short fade and Full passes it all. A mount rule in CSS cannot do these: the app is already mounted under the
// opening page, and a step is the same element before and after.
import { easing, levelNow, play, token } from './play'

const DOCK_BREATH_DELAY_MS = 1600
const DOCK_BREATH_MS = 400

/** The app arrives when the opening page ends: the top bar settles down, the screen rises and the foot fades up last. `root` is the
 *  app's own layer. The app is mounted under the opening page, so a mount rule cannot start it: the screen's own rise is the CSS rule
 *  of motion.css, which starts to match when the layer loses its mark, and the bar and the foot are played here.
 *  `seen` is true when the person is already looking at the finished app: the film's last frame is the app at the window's size, so
 *  when the film ends by scrolling there is nothing to arrive. The rise that the rule has just started is cancelled before the first
 *  paint, and the bar and the foot are not played, so the screen on view is not drawn again from nothing. */
export function arrive(root: ParentNode, seen = false): void {
  if (seen) {
    for (const element of root.querySelectorAll('main > *')) {
      for (const animation of element.getAnimations()) {
        if (animation instanceof CSSAnimation && /^(screen-in|screen-fade)$/u.test(animation.animationName))
          animation.cancel()
      }
    }
    return
  }
  if (levelNow() === 'still') return
  const rise = token('--motion-rise', 8)
  const curve = easing()
  const top = root.querySelector<HTMLElement>('[data-frame="top"], [data-guide-header]')
  const foot = root.querySelector<HTMLElement>('[data-frame="foot"]')
  if (top !== null) {
    void play(
      top,
      [
        { opacity: 0, transform: `translateY(${-rise}px)` },
        { opacity: 1, transform: 'none' },
      ],
      { id: 'frame-in', duration: token('--motion-frame', 260), easing: curve, fill: 'backwards' },
    )
  }
  if (foot !== null) {
    void play(foot, [{ opacity: 0 }, { opacity: 1 }], {
      id: 'foot-in',
      duration: token('--motion-foot', 320),
      delay: 140,
      easing: curve,
      fill: 'backwards',
    })
  }
}

/** A guided step changes: what the step shows (not the header with its bar, and not the Back and Next row) slides in from the side
 *  the person travelled from, `direction` 1 for forward and -1 for back, and fades in. Light fades it for at most 150 ms. Nothing waits on
 *  it: the step, its heading and focus are on the page already. */
export function slideStep(panel: HTMLElement, direction: 1 | -1): void {
  if (levelNow() === 'still') return
  const travel = token('--motion-travel', 16)
  for (const child of panel.children) {
    if (!(child instanceof HTMLElement) || child.hasAttribute('data-stays')) continue
    void play(
      child,
      [
        { opacity: 0, transform: `translateX(${direction * travel}px)` },
        { opacity: 1, transform: 'none' },
      ],
      {
        id: direction === 1 ? 'step-in-next' : 'step-in-back',
        duration: token('--motion-step', 240),
        easing: easing(),
        fill: 'backwards',
      },
    )
  }
}

/** Whether the dock has breathed in this visit. It lives here and not on the dock, which is drawn again when a dialog closes. */
let breathed = false

/** The dock breathes once per visit, at Full only: 1.6 s after it first shows, a 400 ms swell and back. Nothing loops. Returns the
 *  function that cancels a breath still waiting, for a dock that goes before its time. */
export function breatheOnce(dock: () => HTMLElement | null): () => void {
  if (breathed || levelNow() !== 'full') return () => undefined
  const id = setTimeout(() => {
    const element = dock()
    // The level is read again when the breath is due: a change to Light or Still in the 1.6 s wait means no breath.
    // Nor while a dialog covers the page (About, Motion): the dock is behind it, and the person is busy there.
    if (
      breathed ||
      levelNow() !== 'full' ||
      document.querySelector('dialog:modal') !== null ||
      element === null ||
      element.getClientRects().length === 0
    )
      return
    breathed = true
    void play(element, [{ transform: 'none' }, { transform: 'scale(1.045)' }, { transform: 'none' }], {
      id: 'dock-breath',
      duration: DOCK_BREATH_MS,
      easing: easing(),
    })
  }, DOCK_BREATH_DELAY_MS)
  return () => clearTimeout(id)
}
