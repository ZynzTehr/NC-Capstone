// src/ui/landing/landing-film.ts
// The scroll film of the opening page as numbers (ticket 59, stage B). Pure: progress `p` from 0 to 1 over the track in, the
// strength of every layer out. The motion chunk reads one scrubbed `p` from GSAP's ScrollTrigger and writes what this file
// says, so everything that decides how the film looks, and that two lines of words never show together, is testable here.
//
// A handover between two acts has three parts, in this order: the words of the act that is leaving fade out; the plate and
// the picture of the next act come in over it; the words of the next act fade in. The two sets of words never overlap, and the
// gap between them is short, so the stage is never empty and no line of one act lies over a line of the other.
import { windowFraction } from './landing-acts'

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value))

/** A smooth step from 0 at `from` to 1 at `to`. */
export function smooth(from: number, to: number, x: number): number {
  const t = clamp((x - from) / (to - from), 0, 1)
  return t * t * (3 - 2 * t)
}

/** Where act 2 and act 3 begin on the track. */
export const SECOND_ACT_AT = 1 / 3
export const THIRD_ACT_AT = 2 / 3
/** The film of act 2 starts when the act has gone by 35 percent (ticket 59, the three acts), and goes back to its poster when the
 *  person scrolls up to before the act. */
export const ACT_TWO_CLIP_AT = SECOND_ACT_AT + 0.35 / 3
/** Act 3's window starts to grow when act 3 is this far in (60 percent), and the button then reads "Open the app". */
export const GROWTH_AT = (2 + 0.6) / 3

/** Each handover happens in the stretch of the track before the act's own start: the old words go out first, then the new plate
 *  and picture come in, then the new words. All three are finished by the start of the act, so the act's first stop shows it whole. */
const WORDS_OUT: readonly [number, number] = [-0.095, -0.05]
const PLATE_IN: readonly [number, number] = [-0.075, -0.01]
const WORDS_IN: readonly [number, number] = [-0.045, -0.005]
/** The old picture and the new one cross while no words are on screen, so the stage is never empty between two acts: the old
 *  one has gone as the new one arrives. The window comes in only once the library has gone (it starts where ART_OUT ends), so
 *  its text is never over the room. */
const ART_OUT: readonly [number, number] = [-0.085, -0.02]
const ART_IN: readonly [number, number] = [-0.07, -0.015]
const WINDOW_IN: readonly [number, number] = [-0.05, -0.01]
/** Act 3's own line goes just as the window begins to grow, and the same line, pinned over the window with a plate of its own,
 *  takes its place in the same stretch, so one demonstration line is on screen at every frame: the window is cream and the line
 *  is pale, the window's lower edge reaches the line within a few frames of growing, and the app's own foot lies below the
 *  100vh app layer, so it does not show until the landing has ended. */
const FOOT_OUT: readonly [number, number] = [GROWTH_AT - 0.012, GROWTH_AT + 0.004]

const at = (start: number, [from, to]: readonly [number, number], p: number): number =>
  smooth(start + from, start + to, p)

export type Triple = [number, number, number]

export type Film = {
  /** The strength of each act's words, 0 to 1. At most one is above zero at any moment. */
  words: Triple
  /** How far each act's plate has come in over the one below it. The first is always whole. */
  plate: Triple
  /** The strength of each act's picture. The third act's picture is the window, which has its own numbers. */
  art: Triple
  /** The strength of the demonstration line of each act, so the line never doubles. Act 3's goes as its window starts to grow. */
  foot: Triple
  /** The strength of the pinned demonstration line, which stands over the growing window until the film ends. It takes over from
   *  act 3's own line, so the two together are always whole. */
  pinned: number
  /** The oak leaves of act 2: 0 closed, 1 open on the reading room. */
  leaves: number
  /** The light: strength from 0 to 1, and its warmth from 0 (cold) to 1 (warm). */
  light: number
  warmth: number
  /** The camera's push-in on the pictures, 0 to 1 over the film. */
  push: number
  /** The window onto the app: its share of the viewport's width, how far it has grown (0 at rest, 1 when it is the app), and
   *  how much of it shows. */
  window: { fraction: number; grow: number; shown: number }
  /** The brand chip's strength: whole until the window grows, gone before the app's own name comes into view. */
  brand: number
  /** True once the window has begun to grow: the button reads "Open the app". */
  late: boolean
  /** The act (0, 1 or 2) that is more than half in, for the place that "Stills only" keeps. */
  act: 0 | 1 | 2
}

/** Everything the film shows at progress `p`. `narrow` is the phone composition. */
export function filmAt(p: number, narrow: boolean): Film {
  const x = clamp(p, 0, 1)
  const plate2 = at(SECOND_ACT_AT, PLATE_IN, x)
  const plate3 = at(THIRD_ACT_AT, PLATE_IN, x)
  const words: Triple = [
    1 - at(SECOND_ACT_AT, WORDS_OUT, x),
    at(SECOND_ACT_AT, WORDS_IN, x) * (1 - at(THIRD_ACT_AT, WORDS_OUT, x)),
    // The third act's words give way to the window as it grows, and are gone before it covers them.
    at(THIRD_ACT_AT, WORDS_IN, x) * (1 - smooth(GROWTH_AT - 0.03, GROWTH_AT - 0.005, x)),
  ]
  const fraction = windowFraction(x, narrow)
  const rest = windowFraction(0, narrow)
  const grow = rest >= 1 ? 1 : clamp((fraction - rest) / (1 - rest), 0, 1)
  return {
    words,
    plate: [1, plate2, plate3],
    art: [1 - at(SECOND_ACT_AT, ART_OUT, x), at(SECOND_ACT_AT, ART_IN, x) * (1 - at(THIRD_ACT_AT, ART_OUT, x)), 0],
    foot: [1, plate2, plate3 * (1 - smooth(FOOT_OUT[0], FOOT_OUT[1], x))],
    pinned: plate3 * smooth(FOOT_OUT[0], FOOT_OUT[1], x),
    leaves: smooth(SECOND_ACT_AT, SECOND_ACT_AT + 0.14, x),
    // Cold at the door, warm in the library, a warm flood behind the window. Never a full white: the strongest value is 0.85.
    light: 0.3 + 0.35 * plate2 + 0.2 * plate3,
    warmth: 0.7 * plate2 + 0.3 * plate3,
    push: x,
    window: { fraction, grow, shown: at(THIRD_ACT_AT, WINDOW_IN, x) },
    // The brand chip of the page gives way before the app's own name arrives under it.
    brand: 1 - smooth(GROWTH_AT - 0.01, GROWTH_AT + 0.05, x),
    late: x >= GROWTH_AT,
    act: plate3 >= 0.5 ? 2 : plate2 >= 0.5 ? 1 : 0,
  }
}
