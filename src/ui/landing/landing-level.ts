// src/ui/landing/landing-level.ts
// The opening page's level (ticket 59, decision 7): `still`, `light` or `full`. Pure: it reads no browser global. The motion
// level and `heavyAllowed` come from ticket 62's hook, and "Stills only" is the page's own switch for this visit.
import type { MotionLevel } from '../motion/motion-level'

export type LandingLevel = MotionLevel

const RANK: Record<LandingLevel, number> = { still: 0, light: 1, full: 2 }

/** `still` when the motion level is Still or "Stills only" was pressed; else `light` when the motion level is Light or a
 *  moving picture is not allowed (Save-Data or a slow connection, even when Full was chosen); else `full`. */
export function landingLevel(input: { motion: MotionLevel; heavyAllowed: boolean; stillsOnly: boolean }): LandingLevel {
  if (input.motion === 'still' || input.stillsOnly) return 'still'
  if (input.motion === 'light' || !input.heavyAllowed) return 'light'
  return 'full'
}

/** Within a visit the level only goes down: the lower of the one kept and the new one. With none kept, the new one. */
export function lowerOnly(previous: LandingLevel | null, next: LandingLevel): LandingLevel {
  if (previous === null) return next
  return RANK[next] < RANK[previous] ? next : previous
}
