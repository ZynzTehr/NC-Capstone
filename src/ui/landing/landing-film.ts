// src/ui/landing/landing-film.ts
// The scroll film of the opening page as numbers (ticket 59, stage B). Pure: progress `p` from 0 to 1 over the track in, the
// strength of every layer out. The motion chunk reads one scrubbed `p` from GSAP's ScrollTrigger and writes what this file
// says, so everything that decides how the film looks, and that two lines of words never show together, is testable here.
//
// A handover between two acts has three parts, in this order: the words of the act that is leaving fade out; the plate and
// the picture of the next act come in over it; the words of the next act fade in. The two sets of words never overlap, and the
// gap between them is short, so the stage is never empty and no line of one act lies over a line of the other.
//
// The sequence (the rework of 2026-12-08, ticket 59): act 1 is a door that opens, and the way out of it is a walk into the light,
// a zoom through the open doorway done here as a scale. Act 2 is a suburban library with its doors shut, and the way out of it is
// a move toward those doors (a scale and a shift of the same still), then the doors themselves in daylight, then a flood of warm
// light and the reading room behind it. Everything after the room, to the app, is as it was.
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
/** The walk into the light: the open door of act 1 grows toward the viewer from the first number to the second, and the warm
 *  light grows with it until it fills the screen. The suburb comes in through the light as the zoom ends. */
export const DOOR_ZOOM: readonly [number, number] = [0.17, 0.315]
/** How large the open door grows, as a multiple of its size at rest. At this size the doorway, which is the light, is the screen. */
export const DOOR_SCALE = 5
/** Act 2's words stay whole until here, and go as the walk to the library doors begins. */
export const WORDS_HOLD_TO = 0.5
/** The move toward the closed doors: the suburb still grows about the doors, which come to the middle of the screen. */
export const WALK: readonly [number, number] = [0.42, 0.555]
/** How large the suburb grows, so that its doors are as large as the doors of the next still, which is straight on to them. */
export const WALK_SCALE = 3.2
/** The library's doors in the suburban still, and in the still of its doors straight on, as shares of each picture's width and
 *  height (the centre of the arch and the leaves together). The move toward the doors carries the first onto the second. */
export const DOORS_IN_SUBURB = { u: 0.704, v: 0.617 } as const
export const DOORS_STRAIGHT_ON = { u: 0.499, v: 0.526 } as const
/** The doorway of the open door in act 1's last still, where the light is and the zoom goes. */
export const DOORWAY = { u: 0.5, v: 0.47 } as const
/** The two stills' own aspect, 2048 by 1144. */
export const STILL_ASPECT = 2048 / 1144
/** How far the open door of act 1 is held in by the scroll before the walk into the light begins: the film of the door opening runs
 *  on time, and a person who scrolls before it has ended would otherwise zoom into a leaf that is still half shut. */
export const DOOR_OPEN_BY = DOOR_ZOOM[0]
const DOOR_OPEN_FROM = DOOR_OPEN_BY - 0.04
/** The still of the doors in daylight comes in over the suburb, which has nearly arrived at them; the reading room then comes in
 *  over the doors through the warm flood. A film of the doors opening, when there is one, plays between the two. */
export const DOORS_IN: readonly [number, number] = [0.535, 0.565]
export const ROOM_IN: readonly [number, number] = [0.565, 0.6]
/** The doors push in a little as they open, and the room settles after them. */
export const OPEN_PUSH = 0.12
const ROOM_PUSH = 0.08
/** The film of act 2 (the library doors opening; it has no file yet) starts when the daylight doors are whole, and goes back to its
 *  poster, those doors, when the person scrolls up to before they come in. */
export const ACT_TWO_CLIP_AT = DOORS_IN[1]

/** What act 2's film is told at progress `p`: play from the start of its window, go back to the poster above the doors' arrival, and
 *  otherwise be left as it is (so scrolling a little back and forth while the doors come in neither restarts nor stops it). */
export function actTwoClipAt(p: number): 'play' | 'reset' | 'hold' {
  if (p >= ACT_TWO_CLIP_AT) return 'play'
  return p < DOORS_IN[0] ? 'reset' : 'hold'
}

/** The horizontal cut of a picture, from 0 to 1, read from a computed `object-position` or the number the stylesheet gives it ("78% 50%",
 *  "78%", "left center"). The stylesheet decides the cut for each window, and the film places the walk by what the stylesheet says, so
 *  the two cannot disagree. A value it cannot read (a length, or nothing) is the middle, the default. */
export function objectPositionX(value: string): number {
  const first = value.trim().split(/\s+/)[0] ?? ''
  if (first === 'left') return 0
  if (first === 'right') return 1
  const percent = /^(-?\d+(?:\.\d+)?)%$/.exec(first)
  return percent === null ? 0.5 : clamp(Number(percent[1]) / 100, 0, 1)
}
/** Act 3's window starts to grow when act 3 is this far in (60 percent), and the button then reads "Open the app". */
export const GROWTH_AT = (2 + 0.6) / 3

/** Each handover happens in the stretch of the track before the act's own start: the old words go out first, then the new plate
 *  and picture come in, then the new words. All three are finished by the start of the act, so the act's first stop shows it whole. */
const WORDS_OUT: readonly [number, number] = [-0.095, -0.05]
const PLATE_IN: readonly [number, number] = [-0.075, -0.01]
/** The plate of act 2 comes in only once its picture is whole, behind it: the walk into the light crosses from the zoomed door to
 *  the suburb, and a dark plate in between would dip the screen to dark. (Where a picture does not cover the screen, a phone's
 *  upper part, the plate of the act before it is what shows until then.) */
const PLATE_TWO_IN: readonly [number, number] = [-0.035, 0]
/** Act 2's words go as the walk to the doors begins. */
const WORDS_TWO_OUT: readonly [number, number] = [WORDS_HOLD_TO, WORDS_HOLD_TO + 0.035]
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
  /** How far the scroll alone holds the open door of act 1 in over the door as first seen, so the walk into the light starts on the
   *  open door whatever the film of it is doing. 0 until just before the walk, 1 from its start. */
  opened: number
  /** The still of the library doors in daylight over the suburb: 0 not there, 1 whole. */
  doors: number
  /** The reading room over the doors, through the warm flood: 0 not there, 1 whole. (The name is the old one, for the leaves that
   *  opened on it.) */
  leaves: number
  /** How large each picture is drawn, 1 at rest: act 1's open door (the walk into the light), act 2's suburb (the move toward its
   *  doors), the doors as they open, and the room as it settles. */
  scale: { door: number; base: number; doors: number; room: number }
  /** How much of the dark tint the open door keeps, 1 to 0.3: the tint lets go as the light grows, so the doorway is light and not grey. */
  tint: number
  /** How far the suburb's doors have been brought to the middle of the screen, 0 to 1. */
  centre: number
  /** The light: strength from 0 to 1, and its warmth from 0 (cold) to 1 (warm). */
  light: number
  warmth: number
  /** How far the light has spread, 0 to 1: a point of light at the doorway when it is 0, and the whole screen when it is 1, as the
   *  walk into the light and the doors opening each make it. It is the size of the light, not its strength, which `light` is. */
  bloom: number
  /** The camera's push-in on the pictures, 0 to 1 over the film. */
  push: number
  /** The window onto the app: its share of the viewport's width, how far it has grown (0 at rest, 1 when it is the app), and
   *  how much of it shows. */
  window: { fraction: number; grow: number; shown: number }
  /** Where the light is: its share at the open door, at the library's doors, and at the window. The three always make 1. The light
   *  stays at the doorway until the flood of the walk into it has gone, then is the library's doors, then the window. */
  spot: Triple
  /** The brand chip's strength: whole until the window grows, gone before the app's own name comes into view. */
  brand: number
  /** True once the window has begun to grow: the button reads "Open the app". */
  late: boolean
  /** The act (0, 1 or 2) that is more than half in, for the place that "Stills only" keeps. */
  act: 0 | 1 | 2
}

/** The place of a point of a picture once the picture fills a box as `object-fit: cover` draws it: the picture is scaled until it
 *  covers the box, and the part that is left over is cut by the object position (`x` and `y`, shares from 0 to 1, as CSS has
 *  them). `point` is the point as shares of the picture's width and height. In the box's own pixels. */
export function coverPoint(
  box: { width: number; height: number },
  aspect: number,
  position: { x: number; y: number },
  point: { u: number; v: number },
): { x: number; y: number } {
  const width = Math.max(box.width, box.height * aspect)
  const height = width / aspect
  return {
    x: (box.width - width) * position.x + point.u * width,
    y: (box.height - height) * position.y + point.v * height,
  }
}

/** Everything the film shows at progress `p`. `narrow` is the phone composition. */
export function filmAt(p: number, narrow: boolean): Film {
  const x = clamp(p, 0, 1)
  const plate2 = at(SECOND_ACT_AT, PLATE_TWO_IN, x)
  const plate3 = at(THIRD_ACT_AT, PLATE_IN, x)
  const art2 = at(SECOND_ACT_AT, ART_IN, x)
  const words: Triple = [
    1 - at(SECOND_ACT_AT, WORDS_OUT, x),
    at(SECOND_ACT_AT, WORDS_IN, x) * (1 - smooth(WORDS_TWO_OUT[0], WORDS_TWO_OUT[1], x)),
    // The third act's words give way to the window as it grows, and are gone before it covers them.
    at(THIRD_ACT_AT, WORDS_IN, x) * (1 - smooth(GROWTH_AT - 0.03, GROWTH_AT - 0.005, x)),
  ]
  const fraction = windowFraction(x, narrow)
  const rest = windowFraction(0, narrow)
  const grow = rest >= 1 ? 1 : clamp((fraction - rest) / (1 - rest), 0, 1)

  // The walk into the light: the open door grows toward the viewer, slowly and then faster, and the warm light grows with it.
  const approach = clamp((x - DOOR_ZOOM[0]) / (DOOR_ZOOM[1] - DOOR_ZOOM[0]), 0, 1)
  const door = smooth(DOOR_ZOOM[0], DOOR_ZOOM[1] - 0.015, x)
  const doorFall = smooth(DOOR_ZOOM[1] - 0.015, 0.345, x)
  // The move toward the library doors, and the doors and the room one after the other, through a warm flood.
  const walk = smooth(WALK[0], WALK[1], x)
  const doors = smooth(DOORS_IN[0], DOORS_IN[1], x)
  const room = smooth(ROOM_IN[0], ROOM_IN[1], x)
  const flood =
    smooth(DOORS_IN[0] + 0.01, ROOM_IN[0] + 0.01, x) * (1 - smooth(ROOM_IN[1] - 0.01, ROOM_IN[1] + 0.025, x))
  const toLibrary = smooth(DOOR_ZOOM[1] - 0.005, 0.35, x)
  const shown = at(THIRD_ACT_AT, WINDOW_IN, x)
  // The light. Never a full white: the strongest value is 0.85, which is act 3's own light, as it was.
  const lightDoor = (0.12 + 0.73 * door) * (1 - 0.86 * doorFall)
  const light = Math.min(0.85, Math.max(lightDoor, 0.1 * plate2, 0.8 * flood, 0.85 * plate3))
  // Cold at the steel door while it is shut, warm as it opens and ever after.
  const warm = Math.max(door * (1 - doorFall), 0.8 * plate2, flood, plate3)
  return {
    words,
    plate: [1, plate2, plate3],
    art: [1 - at(SECOND_ACT_AT, ART_OUT, x), art2 * (1 - at(THIRD_ACT_AT, ART_OUT, x)), 0],
    foot: [1, plate2, plate3 * (1 - smooth(FOOT_OUT[0], FOOT_OUT[1], x))],
    pinned: plate3 * smooth(FOOT_OUT[0], FOOT_OUT[1], x),
    opened: smooth(DOOR_OPEN_FROM, DOOR_OPEN_BY, x),
    doors,
    leaves: room,
    scale: {
      door: 1 + (DOOR_SCALE - 1) * approach * approach,
      base: 1 + (WALK_SCALE - 1) * walk,
      doors: 1 + OPEN_PUSH * smooth(DOORS_IN[0], ROOM_IN[1], x),
      room: 1 + ROOM_PUSH * smooth(ROOM_IN[0], THIRD_ACT_AT - 0.02, x),
    },
    tint: 1 - 0.7 * door,
    centre: smooth(WALK[0] + 0.03, WALK[1], x),
    light,
    warmth: 0.3 + 0.7 * warm,
    bloom: Math.max(door * (1 - doorFall), flood),
    spot: [1 - toLibrary, toLibrary * (1 - shown), shown],
    push: x,
    window: { fraction, grow, shown },
    // The brand chip of the page gives way before the app's own name arrives under it.
    brand: 1 - smooth(GROWTH_AT - 0.01, GROWTH_AT + 0.05, x),
    late: x >= GROWTH_AT,
    // The act whose picture is more than half in. (The plate of act 2 comes in after its picture, so the picture says it: the act
    // whose words are showing is always the act that "Stills only" keeps in view.)
    act: plate3 >= 0.5 ? 2 : art2 >= 0.5 ? 1 : 0,
  }
}
