// src/ui/landing/landing-acts.ts
// The three acts as numbers (ticket 59). Pure: progress through the track, the act and the place inside it, and how much of
// the viewport's width the window takes. Stage A uses them for the stacked page only through their tests; the scroll
// version (stage B) drives the film with them.

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value))

/** Progress through the track, from 0 to 1. A scroll above the top (a rubber band) and one past the end are clamped. */
export function actProgress(scrolled: number, trackHeight: number, viewport: number): number {
  const length = trackHeight - viewport
  if (!(length > 0)) return 0
  return clamp(scrolled / length, 0, 1)
}

/** The act (0, 1 or 2) and the place inside it (0 to 1) at progress `p`. */
export function actAt(p: number): { index: number; local: number } {
  const whole = clamp(p, 0, 1) * 3
  const index = Math.min(2, Math.floor(whole))
  return { index, local: clamp(whole - index, 0, 1) }
}

/** The window's share of the viewport's width. It rests at 62 percent (90 percent on a phone) until act 3 is 60 percent
 *  in, then grows without ever shrinking to the whole width, so the last frame is the app. */
export function windowFraction(p: number, narrow: boolean): number {
  const rest = narrow ? 0.9 : 0.62
  const { index, local } = actAt(p)
  if (index < 2 || local <= 0.6) return rest
  const t = (local - 0.6) / 0.4
  if (t >= 1) return 1
  return rest + (1 - rest) * t * t * (3 - 2 * t)
}
