// src/ui/screens/money/ring-watch.ts
// The pencil ring of the first short day starts drawing when its day has faded in and is on screen (ticket 61, stage 3c, the
// owner's pick U5 B), so on a phone it draws when the person scrolls to it. `watchRing` holds the ring undrawn, waits for the
// browser's own IntersectionObserver to say the cell is mostly on screen, then starts it once and lets the observer go. Where
// there is no observer nothing is held and the ring is simply there, complete. The drawing itself is CSS (`calendar.module.css`):
// the marks this sets are `data-ring-watch` (held undrawn) and `data-ring-seen` with `--ring-wait` (draw, after the wait). It
// reads and writes nothing but those marks on the cell.

/** What the observer said about the cell: whether it meets the observer's threshold and how much of it is on screen. */
export type RingReport = { intersecting: boolean; ratio: number }

/** Everything `watchRing` touches, so a test can stand in for it. */
export type RingEnv = {
  /** Watches the cell and calls back with each report; returns the function that disconnects. Null: the browser has no observer. */
  observe: ((onReport: (report: RingReport) => void) => () => void) | null
  /** Marks the cell so the style holds the ring undrawn. */
  hold: () => void
  /** Takes the mark off. */
  release: () => void
  /** Marks the cell as seen so the style draws the ring after `waitMs`. */
  start: (waitMs: number) => void
  /** How long the cell's own fade-in still has to run, in milliseconds; 0 when it is not running or cannot be read. */
  inkLeftMs: () => number
}

/** The share of the cell that must be on screen. The specification lets the first report after `observe()` say it intersects for any
 *  visible sliver, so the ratio is checked as well as the flag. */
export const SEEN_RATIO = 0.75

const nothing = (): void => undefined

/** Holds the ring and starts it once, when its cell is mostly on screen. Returns the function that stops watching: it disconnects the
 *  observer (once) and, when the ring has not started, takes the hold off. */
export function watchRing(env: RingEnv): () => void {
  if (env.observe === null) return nothing
  let started = false
  let stopped = false
  let disconnect: (() => void) | null = null
  const release = (): void => {
    if (disconnect === null) return
    disconnect()
    disconnect = null
  }
  env.hold()
  const gone = env.observe((report) => {
    if (started || stopped || !report.intersecting || report.ratio < SEEN_RATIO) return
    started = true
    env.start(env.inkLeftMs())
    release()
  })
  // A report that came before `observe` returned leaves the ring started and nothing to disconnect yet.
  disconnect = gone
  if (started) release()
  return () => {
    if (stopped) return
    stopped = true
    release()
    if (!started) env.release()
  }
}

/** The environment of one cell in a browser: the observer, the two marks and the cell's own fade-in. */
export function cellEnv(cell: HTMLElement): RingEnv {
  return {
    observe:
      typeof IntersectionObserver === 'undefined'
        ? null
        : (onReport) => {
            const observer = new IntersectionObserver(
              (entries) => {
                // Laid out for paper, the whole picture can be 'on screen': that is not the person scrolling to the day, so the
                // ring stays held for the screen (row MO7 (b)).
                if (typeof matchMedia === 'function' && matchMedia('print').matches) return
                for (const entry of entries)
                  onReport({ intersecting: entry.isIntersecting, ratio: entry.intersectionRatio })
              },
              { threshold: SEEN_RATIO },
            )
            observer.observe(cell)
            return () => observer.disconnect()
          },
    hold: () => cell.setAttribute('data-ring-watch', ''),
    release: () => cell.removeAttribute('data-ring-watch'),
    start: (waitMs) => {
      cell.style.setProperty('--ring-wait', `${waitMs}ms`)
      cell.setAttribute('data-ring-seen', '')
    },
    inkLeftMs: () => {
      // The cell's own fade-in is found by its name, so another animation on the cell is not taken for it.
      const ink = cell
        .getAnimations()
        .find((animation) => animation instanceof CSSAnimation && animation.animationName.includes('ink-in'))
      const end = ink?.effect?.getComputedTiming().endTime
      const now = ink?.currentTime
      if (typeof end !== 'number' || typeof now !== 'number') return 0
      return Math.max(0, end - now)
    },
  }
}
