// src/ui/landing/landing-film.ts
// The scroll film of the opening page as numbers (ticket 59, stage B). Pure: progress `p` from 0 to 1 over the track in, the
// strength of every layer out. The motion chunk reads one scrubbed `p` from GSAP's ScrollTrigger and writes what this file
// says, so everything that decides how the film looks, and that two lines of words never show together, is testable here.
//
// A handover between two acts has three parts, in this order: the words of the act that is leaving fade out; the plate and
// the picture of the next act come in over it; the words of the next act fade in. The two sets of words never overlap, and the
// gap between them is short, so the stage is never empty and no line of one act lies over a line of the other.
//
// The sequence (the rework of 2026-12-09, ticket 59): act 1 is a door that opens, and the way out of it is a walk into the light,
// a zoom through the open doorway done here as a scale. The light settles into the first frame of one film: act 2 is a walk along a
// sidewalk to a library with its doors shut, the doors opening, and the reading room, all one take (`library-walk`). The film does
// all the camera work, so nothing here moves its picture. It plays on time, as the door film does, and what the page shows
// while it plays follows the film's clock (`shownProgress`), so the words, the light and the window never run ahead of it.
// Everything after the room, to the app, is as it was.
import { windowFraction } from './landing-acts'
import type { ClipState } from './landing-clip'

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
 *  light grows with it until it fills the screen. The sidewalk comes in through the light as the zoom ends. */
export const DOOR_ZOOM: readonly [number, number] = [0.17, 0.315]
/** How large the open door grows, as a multiple of its size at rest. At this size the doorway, which is the light, is the screen. */
export const DOOR_SCALE = 8
/** Half the width of the lit doorway of the open door, as a share of the still's width (the doorway is 0.15 wide in the last still).
 *  Its two edges are the pale bands that showed over the sidewalk when the sidewalk came in too soon, so the sidewalk comes in only
 *  once the zoom has pushed both edges off the screen (see `ART_TWO_IN`). */
export const DOORWAY_HALF_WIDTH = 0.075
/** The doorway of the open door in act 1's last still, where the light is and the zoom goes. */
export const DOORWAY = { u: 0.5, v: 0.47 } as const
/** The still's own aspect, 2048 by 1144. */
export const STILL_ASPECT = 2048 / 1144
/** How far the open door of act 1 is held in by the scroll before the walk into the light begins: the film of the door opening runs
 *  on time, and a person who scrolls before it has ended would otherwise zoom into a leaf that is still half shut. */
export const DOOR_OPEN_BY = DOOR_ZOOM[0]
const DOOR_OPEN_FROM = DOOR_OPEN_BY - 0.04

/** The walk film (sidewalk, path, doors opening, reading room) starts when the light has gone off its first frame, and the track
 *  carries it from here to the room's end. Its length in seconds is the film's own; this is the number the page uses until the
 *  file has said (its metadata). */
export const WALK_AT = 0.36
export const WALK_END = 0.575
export const WALK_SECONDS = 13.67
/** The film goes back to its poster when the scroll is above this, a little before it starts, so a hair of scroll back and forth
 *  neither restarts it nor leaves it playing. */
export const WALK_RESET_BELOW = WALK_AT - 0.02
/** Act 2's words stay whole while the sky is open at the top left (the first 4.2 seconds of the film, then the facade fills the
 *  top), and go as the camera comes up to the doors. */
export const WORDS_HOLD_TO = WALK_AT + ((WALK_END - WALK_AT) * 4.2) / WALK_SECONDS
/** With no film (its file not made, or refused, or stalled) the room comes in over the first frame by the scroll alone, here. */
export const ROOM_IN: readonly [number, number] = [WALK_END - 0.04, WALK_END]
/** After the film has ended, the picture catches up with a scroll that is ahead of it at this many tracks a second, so a person who
 *  scrolled on while it played is carried on to act 3 and not thrown there. */
export const RELEASE_PER_SECOND = 0.2
/** Before the film starts, a scroll that runs ahead of the door is followed forward at this many tracks a second, so a jump from
 *  the top to the bottom still shows the door open, the walk into the light and the cross to the sidewalk: 0 to WALK_AT takes 1.75
 *  seconds. Going back is not limited. */
export const APPROACH_SECONDS = 1.75
export const APPROACH_PER_SECOND = WALK_AT / APPROACH_SECONDS

/** What act 2's film is told at progress `p`: play from the start of its window, go back to the poster above it, and otherwise be
 *  left as it is. */
export function actTwoClipAt(p: number): 'play' | 'reset' | 'hold' {
  if (p >= WALK_AT) return 'play'
  return p < WALK_RESET_BELOW ? 'reset' : 'hold'
}

/** The walk film as the page knows it: its state (null when act 2 has no film), how far through it is (0 to 1) and how many seconds
 *  ago it ended. */
export type Walk = {
  state: ClipState | null
  fraction: number
  since: number
  /** Where the scroll was when the film ended, when the page knows it. A scroll that was behind the room's end then is carried from
   *  there to the track's end over the room's end to the track's end, so every scroll after the film moves the page on. */
  endedAt?: number
}

/** What the page showed a moment ago and how many seconds ago, for the limits that depend on time. */
export type Before = { shown: number; seconds: number }

/** The progress the page shows, given the scroll's `p` and the walk film. Before the film starts the scroll alone says, up to the
 *  film's start, where it waits for the film to play. While it plays the film's clock says, whatever the scroll does, so what is
 *  on screen is one take. Once it has ended the picture goes on to the scroll, at most RELEASE_PER_SECOND at a time. With no film,
 *  or one that failed, the scroll alone says. */
export function shownProgress(p: number, walk: Walk, before?: Before): number {
  const x = clamp(p, 0, 1)
  switch (walk.state) {
    case null:
    case 'failed':
      return followForward(x, before)
    case 'idle':
      return followForward(Math.min(x, WALK_AT), before)
    case 'playing':
      return WALK_AT + clamp(walk.fraction, 0, 1) * (WALK_END - WALK_AT)
    case 'ended':
      return Math.min(afterFilm(x, walk.endedAt), WALK_END + Math.max(0, walk.since) * RELEASE_PER_SECOND)
    default:
      return x
  }
}

/** The way forward to the film's start is rate-limited: a scroll that is ahead of what was shown is followed at APPROACH_PER_SECOND.
 *  Going back, or having no earlier frame, shows the scroll as it is. Once the page is past the film's start nothing limits it. */
function followForward(target: number, before?: Before): number {
  if (before === undefined || target <= before.shown || before.shown >= WALK_AT) return target
  return Math.min(target, before.shown + Math.max(0, before.seconds) * APPROACH_PER_SECOND)
}

/** Where the picture goes once the film has ended, for a scroll `x`. A scroll that was already at the room's end or beyond when the
 *  film ended goes as it is. A scroll that was behind it (`endedAt`, the slow reader) is carried from there to the track's end over
 *  the room's end to the track's end, so the very next scroll starts to hand the room over to COME IN and none is lost on a frozen
 *  picture. Above the place where it ended, and without that place, the room holds. */
export function afterFilm(x: number, endedAt?: number): number {
  const from = endedAt === undefined ? WALK_END : clamp(endedAt, 0, 1)
  if (from >= WALK_END) return Math.max(x, WALK_END)
  if (x <= from) return WALK_END
  return WALK_END + ((x - from) / (1 - from)) * (1 - WALK_END)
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

/** Act 3's window starts to grow when act 3 is this far in (60 percent), and the button then reads "Open the app". */
export const GROWTH_AT = (2 + 0.6) / 3

/** Each handover happens in the stretch of the track before the act's own start: the old words go out first, then the new plate
 *  and picture come in, then the new words. All three are finished by the start of the act, so the act's first stop shows it whole. */
const WORDS_OUT: readonly [number, number] = [-0.095, -0.05]
const PLATE_IN: readonly [number, number] = [-0.075, -0.01]
/** The plate of act 2 comes in only once its picture is whole, behind it: the walk into the light crosses from the zoomed door to
 *  the sidewalk, and a dark plate in between would dip the screen to dark. (Where a picture does not cover the screen, a phone's
 *  upper part, the plate of the act before it is what shows until then.) */
const PLATE_TWO_IN: readonly [number, number] = [-0.02, 0]
/** Act 2's words go as the camera comes up to the doors. */
const WORDS_TWO_OUT: readonly [number, number] = [
  WORDS_HOLD_TO,
  WORDS_HOLD_TO + ((WALK_END - WALK_AT) * 1) / WALK_SECONDS,
]
/** Act 2's words come in as the sidewalk does, not before it: over the open light they would have nothing to stand on. */
const WORDS_TWO_IN: readonly [number, number] = [-0.031, -0.004]
const WORDS_IN: readonly [number, number] = [-0.045, -0.005]
/** The old picture and the new one cross while no words are on screen, so the stage is never empty between two acts: the old
 *  one has gone as the new one arrives. The window comes in only once the library has gone (it starts where ART_OUT ends), so
 *  its text is never over the room. */
const ART_OUT: readonly [number, number] = [-0.085, -0.02]
/** The sidewalk comes in under the light at its brightest, and only then does the open door go: the two never cross with neither
 *  whole, and the light that hides the crossing fades after it, off the film's first frame. It starts only once the zoom has pushed
 *  both edges of the doorway off the screen, at the wide and the narrow composition (DOORWAY_HALF_WIDTH), so no edge of the door
 *  shows as a pale band over the sidewalk. Everything is whole by SECOND_ACT_AT. */
const ART_TWO_IN: readonly [number, number] = [-0.03, -0.008]
const ART_ONE_OUT: readonly [number, number] = [-0.008, 0]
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
  /** The reading room over the walk film, by the scroll alone: 0 not there, 1 whole. It is what a page with no film shows (the walk's
   *  last frame comes in over its first), and the film's own last frame is the same picture. */
  leaves: number
  /** How large act 1's open door is drawn, 1 at rest (the walk into the light). The walk film moves its own camera. */
  scale: { door: number }
  /** How much of the dark tint the open door keeps, 1 to 0.3: the tint lets go as the light grows, so the doorway is light and not grey. */
  tint: number
  /** The light: strength from 0 to 1, and its warmth from 0 (cold) to 1 (warm). */
  light: number
  warmth: number
  /** How far the light has spread, 0 to 1: a point of light at the doorway when it is 0, and the whole screen when it is 1, as the
   *  walk into the light makes it. It is the size of the light, not its strength, which `light` is. */
  bloom: number
  /** The camera's push-in on the pictures, 0 to 1 over the film. */
  push: number
  /** The window onto the app: its share of the viewport's width, how far it has grown (0 at rest, 1 when it is the app), and
   *  how much of it shows. */
  window: { fraction: number; grow: number; shown: number }
  /** Where the light is: its share at the open door and at the window. The two always make 1. The light stays at the doorway until
   *  the walk film has been going a while, and is at the window once act 3 comes in. */
  spot: [number, number]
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
  const plate2 = at(SECOND_ACT_AT, PLATE_TWO_IN, x)
  const plate3 = at(THIRD_ACT_AT, PLATE_IN, x)
  const art2 = at(SECOND_ACT_AT, ART_TWO_IN, x)
  const words: Triple = [
    1 - at(SECOND_ACT_AT, WORDS_OUT, x),
    at(SECOND_ACT_AT, WORDS_TWO_IN, x) * (1 - smooth(WORDS_TWO_OUT[0], WORDS_TWO_OUT[1], x)),
    // The third act's words give way to the window as it grows, and are gone before it covers them.
    at(THIRD_ACT_AT, WORDS_IN, x) * (1 - smooth(GROWTH_AT - 0.03, GROWTH_AT - 0.005, x)),
  ]
  const fraction = windowFraction(x, narrow)
  const rest = windowFraction(0, narrow)
  const grow = rest >= 1 ? 1 : clamp((fraction - rest) / (1 - rest), 0, 1)

  // The walk into the light: the open door grows toward the viewer, slowly and then faster, and the warm light grows with it.
  const approach = clamp((x - DOOR_ZOOM[0]) / (DOOR_ZOOM[1] - DOOR_ZOOM[0]), 0, 1)
  const door = smooth(DOOR_ZOOM[0], DOOR_ZOOM[1] - 0.015, x)
  const doorFall = smooth(0.312, 0.34, x)
  // With no film, the room comes in over the sidewalk by the scroll alone.
  const room = smooth(ROOM_IN[0], ROOM_IN[1], x)
  const shown = at(THIRD_ACT_AT, WINDOW_IN, x)
  // The light. Never a full white: the strongest value is 0.85, which is act 3's own light, as it was.
  const lightDoor = (0.12 + 0.73 * door) * (1 - 0.86 * doorFall)
  const light = Math.min(0.85, Math.max(lightDoor, 0.1 * plate2, 0.85 * plate3))
  // Cold at the steel door while it is shut, warm as it opens and ever after.
  const warm = Math.max(door * (1 - doorFall), 0.8 * plate2, plate3)
  return {
    words,
    plate: [1, plate2, plate3],
    art: [1 - at(SECOND_ACT_AT, ART_ONE_OUT, x), art2 * (1 - at(THIRD_ACT_AT, ART_OUT, x)), 0],
    foot: [1, plate2, plate3 * (1 - smooth(FOOT_OUT[0], FOOT_OUT[1], x))],
    pinned: plate3 * smooth(FOOT_OUT[0], FOOT_OUT[1], x),
    opened: smooth(DOOR_OPEN_FROM, DOOR_OPEN_BY, x),
    leaves: room,
    scale: { door: 1 + (DOOR_SCALE - 1) * approach * approach },
    tint: 1 - 0.7 * door,
    light,
    warmth: 0.3 + 0.7 * warm,
    bloom: door * (1 - doorFall),
    spot: [1 - shown, shown],
    push: x,
    window: { fraction, grow, shown },
    // The brand chip of the page gives way before the app's own name arrives under it.
    brand: 1 - smooth(GROWTH_AT - 0.01, GROWTH_AT + 0.05, x),
    late: x >= GROWTH_AT,
    // The act whose picture is more than half in, or whose words are showing. (The plate of act 2 comes in after its picture, so the
    // picture says it: the act whose words are showing is always the act that "Stills only" keeps in view.)
    act: plate3 >= 0.5 ? 2 : art2 >= 0.5 || words[1] > 0.02 ? 1 : 0,
  }
}
