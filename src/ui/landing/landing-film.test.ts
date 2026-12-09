// Unit suite landing-film: the film's numbers (ticket 59, stage B, rows LF1 to LF14, with LA6 to LA8 in landing-acts.test.ts).
// They are the test of "no two lines overlap halfway through a handover" and "no empty viewport between acts".
import { describe, expect, test } from 'vite-plus/test'
import { windowFraction } from './landing-acts'
import {
  actTwoClipAt,
  ACT_TWO_CLIP_AT,
  coverPoint,
  DOOR_SCALE,
  DOOR_ZOOM,
  DOORS_IN,
  filmAt,
  GROWTH_AT,
  objectPositionX,
  OPEN_PUSH,
  ROOM_IN,
  SECOND_ACT_AT,
  smooth,
  THIRD_ACT_AT,
  WALK,
  WALK_SCALE,
  WORDS_HOLD_TO,
} from './landing-film'

const STEPS = 2000
const grid = Array.from({ length: STEPS + 1 }, (_, index) => index / STEPS)

const longestQuiet = (from: number, to: number): number => {
  let run = 0
  let longest = 0
  for (const p of grid) {
    const quiet = p >= from && p < to && Math.max(...filmAt(p, false).words) <= 0.05
    run = quiet ? run + 1 : 0
    longest = Math.max(longest, run)
  }
  return longest / STEPS
}

describe('the film', () => {
  test('LF1 smooth steps from 0 to 1 and holds either side', () => {
    expect(smooth(0.2, 0.4, 0.1)).toBe(0)
    expect(smooth(0.2, 0.4, 0.3)).toBeCloseTo(0.5, 10)
    expect(smooth(0.2, 0.4, 0.9)).toBe(1)
  })

  test('LF2 the words of two acts are never on screen together, at either width, at any progress', () => {
    for (const narrow of [false, true]) {
      for (const p of grid) {
        const strong = filmAt(p, narrow).words.filter((value) => value > 0.02)
        expect(strong.length, `p ${p}`).toBeLessThanOrEqual(1)
      }
    }
  })

  test('LF3 the stage is never empty: no stretch without words is longer than 3 percent of the track, except the walk to the library doors, which has no words and is all picture and at most a tenth of the track', () => {
    // Before the walk begins (act 2's words go at WORDS_HOLD_TO) the words are always there but for the short joins.
    expect(longestQuiet(0, WORDS_HOLD_TO)).toBeLessThanOrEqual(0.03)
    // The walk (the move toward the doors, the doors opening on the room) is the one stretch the words give way for, and it ends
    // before the window grows.
    expect(longestQuiet(WORDS_HOLD_TO, GROWTH_AT)).toBeLessThanOrEqual(0.1)
    // A stretch without words always has a picture: the old one is going or the new one is coming, and the join is short.
    for (const p of grid) {
      const film = filmAt(p, false)
      if (p >= GROWTH_AT || Math.max(...film.words) > 0.05) continue
      expect(film.art[0] + film.art[1] + film.window.shown, `p ${p}`).toBeGreaterThan(0.3)
    }
  })

  test('LF4 each act is whole at its own stop: the first third, the middle, and just before the window grows', () => {
    for (const narrow of [false, true]) {
      expect(filmAt(0, narrow).words).toEqual([1, 0, 0])
      expect(filmAt(0.17, narrow).words).toEqual([1, 0, 0])
      expect(filmAt(SECOND_ACT_AT, narrow).words).toEqual([0, 1, 0])
      expect(filmAt(0.5, narrow).words).toEqual([0, 1, 0])
      expect(filmAt(THIRD_ACT_AT, narrow).words).toEqual([0, 0, 1])
      expect(filmAt(0.83, narrow).words).toEqual([0, 0, 1])
    }
  })

  test('LF5 the plates only come in, and the first one is always whole', () => {
    let last: number[] = [1, 0, 0]
    for (const p of grid) {
      const { plate } = filmAt(p, false)
      expect(plate[0]).toBe(1)
      expect(plate[1]).toBeGreaterThanOrEqual((last[1] ?? 0) - 1e-12)
      expect(plate[2]).toBeGreaterThanOrEqual((last[2] ?? 0) - 1e-12)
      last = plate
    }
  })

  test('LF6 the window is the film’s own windowFraction, grows from 0 to 1 and ends as the whole app', () => {
    for (const narrow of [false, true]) {
      expect(filmAt(0, narrow).window.grow).toBe(0)
      expect(filmAt(GROWTH_AT, narrow).window.grow).toBe(0)
      expect(filmAt(1, narrow).window.grow).toBe(1)
      expect(filmAt(1, narrow).window.fraction).toBe(1)
      let last = 0
      for (const p of grid) {
        const film = filmAt(p, narrow)
        expect(film.window.fraction).toBe(windowFraction(p, narrow))
        expect(film.window.grow).toBeGreaterThanOrEqual(last)
        last = film.window.grow
      }
    }
  })

  test('LF7 the window is in view before it grows and the button reads "Open the app" from the start of the growth', () => {
    expect(filmAt(GROWTH_AT - 0.001, false).late).toBe(false)
    expect(filmAt(GROWTH_AT, false).late).toBe(true)
    expect(filmAt(1, true).late).toBe(true)
    expect(filmAt(THIRD_ACT_AT, false).window.shown).toBe(1)
    expect(filmAt(0.5, false).window.shown).toBe(0)
  })

  test('LF8 the light never reaches full strength, so no frame is pure white, and every number stays between 0 and 1', () => {
    for (const p of grid) {
      const film = filmAt(p, false)
      expect(film.light).toBeLessThanOrEqual(0.85 + 1e-9)
      for (const value of [film.light, film.warmth, film.push, film.leaves, ...film.words, ...film.art, ...film.foot]) {
        expect(value).toBeGreaterThanOrEqual(0)
        expect(value).toBeLessThanOrEqual(1)
      }
    }
  })

  test('LF9 the reading room comes in over the daylight doors only after the doors are whole, and stays to the end of act 2', () => {
    expect(filmAt(0.2, false).leaves).toBe(0)
    expect(filmAt(SECOND_ACT_AT, false).leaves).toBe(0)
    expect(filmAt(0.5, false).leaves).toBe(0)
    expect(filmAt(ROOM_IN[1], false).leaves).toBe(1)
    expect(filmAt(0.9, false).leaves).toBe(1)
    for (const p of grid) {
      const film = filmAt(p, false)
      if (film.leaves > 0) expect(film.doors, `p ${p}`).toBe(1)
    }
  })

  test('LF11 the brand chip stays whole until the window grows and is gone before the app’s own name shows', () => {
    expect(filmAt(0, false).brand).toBe(1)
    expect(filmAt(0.8, false).brand).toBe(1)
    expect(filmAt(GROWTH_AT + 0.05, false).brand).toBe(0)
    expect(filmAt(1, true).brand).toBe(0)
    let last = 1
    for (const p of grid) {
      const { brand } = filmAt(p, false)
      expect(brand).toBeLessThanOrEqual(last + 1e-12)
      last = brand
    }
  })

  test('LF12 the window comes in after the library has mostly gone, so its text is not over the room', () => {
    for (let step = 0; step <= 200; step += 1) {
      const p = THIRD_ACT_AT - 0.1 + (step / 200) * 0.1
      const film = filmAt(p, false)
      expect(Math.min(film.art[1], film.window.shown), `p ${p}`).toBeLessThan(0.3)
    }
  })

  test('LF13 the demonstration line of act 3 is whole until the window grows and gone before the growing window reaches it', () => {
    expect(filmAt(THIRD_ACT_AT, false).foot[2]).toBe(1)
    expect(filmAt(GROWTH_AT - 0.013, false).foot[2]).toBe(1)
    for (const narrow of [false, true]) {
      for (const p of grid) {
        const film = filmAt(p, narrow)
        // No pale line is left on screen once the window has moved by a hair, because the window is cream and the line is pale.
        if (film.window.grow > 0.005) expect(film.foot[2], `p ${p}`).toBeLessThan(0.02)
      }
    }
  })

  test('LF14 one demonstration line is whole at every frame: act 3 hands its line to the pinned one, which stays to the end', () => {
    for (const narrow of [false, true]) {
      for (const p of grid) {
        const film = filmAt(p, narrow)
        // The two copies never double and never leave a gap: together they are exactly act 3's plate.
        expect(film.foot[2] + film.pinned, `p ${p}`).toBeCloseTo(film.plate[2], 10)
        // From the start of act 3 to the end of the film the pair is whole; before it act 1's and act 2's lines are.
        if (p >= THIRD_ACT_AT) expect(film.foot[2] + film.pinned, `p ${p}`).toBeCloseTo(1, 10)
        if (p < THIRD_ACT_AT - 0.01) expect(film.pinned, `p ${p}`).toBe(0)
        // The pinned line is whole once the window has begun to grow, and stays whole to the last frame.
        if (film.window.grow > 0.005) expect(film.pinned, `p ${p}`).toBeGreaterThan(0.98)
      }
    }
    expect(filmAt(1, false).pinned).toBe(1)
    expect(filmAt(GROWTH_AT - 0.013, false).pinned).toBe(0)
  })

  test('LF15 act 1 is the walk into the light: the open door grows toward the viewer, never shrinks, and is gone as it ends', () => {
    expect(filmAt(0, false).scale.door).toBe(1)
    expect(filmAt(DOOR_ZOOM[0], false).scale.door).toBe(1)
    expect(filmAt(DOOR_ZOOM[1], false).scale.door).toBeCloseTo(DOOR_SCALE, 10)
    expect(filmAt(0.9, false).scale.door).toBeCloseTo(DOOR_SCALE, 10)
    let last = 1
    for (const p of grid) {
      const { door } = filmAt(p, false).scale
      expect(door, `p ${p}`).toBeGreaterThanOrEqual(last - 1e-12)
      last = door
    }
    // It speeds up (a step toward the light, then faster): the second half of the zoom covers more than the first.
    const middle = filmAt((DOOR_ZOOM[0] + DOOR_ZOOM[1]) / 2, false).scale.door
    expect(middle - 1).toBeLessThan((DOOR_SCALE - 1) / 2)
    // The door's picture has gone before the zoom ends, and the suburb is whole after it: the two cross inside the zoom.
    expect(filmAt(DOOR_ZOOM[1], false).art[0]).toBe(0)
    expect(filmAt(DOOR_ZOOM[1] + 0.01, false).art[1]).toBe(1)
    expect(filmAt(DOOR_ZOOM[0], false).art[0]).toBe(1)
  })

  test('LF16 the warm light grows to fill the screen as the door is crossed, without ever being pure white, and settles on the suburb', () => {
    const start = filmAt(0, false)
    const peak = filmAt(DOOR_ZOOM[1] - 0.015, false)
    expect(peak.light).toBeGreaterThanOrEqual(0.8)
    expect(peak.light).toBeLessThanOrEqual(0.85 + 1e-9)
    expect(peak.warmth).toBeGreaterThanOrEqual(0.95)
    expect(start.light).toBeLessThan(0.2)
    // Once the suburb is whole the light is a little sun, not a flood.
    expect(filmAt(SECOND_ACT_AT + 0.03, false).light).toBeLessThanOrEqual(0.2)
    // Up to the crossing the light only grows.
    let last = 0
    for (const p of grid) {
      if (p > DOOR_ZOOM[1] - 0.015) break
      const { light } = filmAt(p, false)
      expect(light, `p ${p}`).toBeGreaterThanOrEqual(last - 1e-12)
      last = light
    }
  })

  test('LF17 act 2 shows the suburban library, then its doors, then the reading room, in that order and one after the other', () => {
    // The suburb alone while its words are up.
    for (const p of [SECOND_ACT_AT + 0.02, 0.4, 0.45, WORDS_HOLD_TO]) {
      const film = filmAt(p, false)
      expect(film.doors, `p ${p}`).toBe(0)
      expect(film.leaves, `p ${p}`).toBe(0)
      expect(film.art[1], `p ${p}`).toBe(1)
    }
    // The words stay whole until the walk begins.
    expect(filmAt(WORDS_HOLD_TO, false).words).toEqual([0, 1, 0])
    // The doors come in only once the move toward them has nearly arrived.
    for (const p of grid) {
      const film = filmAt(p, false)
      if (film.doors > 0) expect(film.scale.base, `p ${p}`).toBeGreaterThanOrEqual(0.9 * WALK_SCALE)
    }
    expect(filmAt(DOORS_IN[0], false).doors).toBe(0)
    expect(filmAt(DOORS_IN[1], false).doors).toBe(1)
    expect(filmAt(ROOM_IN[0], false).leaves).toBe(0)
    expect(ROOM_IN[0]).toBeGreaterThanOrEqual(DOORS_IN[1])
  })

  test('LF18 the move toward the closed doors grows, brings the doors to the middle, and never goes back', () => {
    for (const narrow of [false, true]) {
      expect(filmAt(WALK[0], narrow).scale.base).toBe(1)
      expect(filmAt(WALK[0], narrow).centre).toBe(0)
      expect(filmAt(WALK[1], narrow).scale.base).toBeCloseTo(WALK_SCALE, 10)
      expect(filmAt(WALK[1], narrow).centre).toBe(1)
      let scale = 1
      let centre = 0
      for (const p of grid) {
        const film = filmAt(p, narrow)
        expect(film.scale.base, `p ${p}`).toBeGreaterThanOrEqual(scale - 1e-12)
        expect(film.centre, `p ${p}`).toBeGreaterThanOrEqual(centre - 1e-12)
        scale = film.scale.base
        centre = film.centre
      }
    }
    // The doors push in slowly as they open, and the room settles after them: both only grow, from 1.
    expect(filmAt(DOORS_IN[0], false).scale.doors).toBe(1)
    expect(filmAt(ROOM_IN[1], false).scale.doors).toBeCloseTo(1 + OPEN_PUSH, 10)
    expect(filmAt(ROOM_IN[0], false).scale.room).toBe(1)
  })

  test('LF19 the light of the doors opening is a warm flood that peaks between the doors and the room, and hands over to act 3', () => {
    const peak = filmAt((DOORS_IN[1] + ROOM_IN[1]) / 2, false)
    expect(peak.light).toBeGreaterThanOrEqual(0.75)
    expect(peak.warmth).toBeGreaterThanOrEqual(0.95)
    // The flood is over before the window comes in, so act 3's own light takes over from a settled room.
    expect(filmAt(ROOM_IN[1] + 0.03, false).light).toBeLessThan(peak.light)
  })

  test('LF20 coverPoint is where a point of a picture lies once it fills a box as `object-fit: cover` draws it', () => {
    // A box of the picture's own shape: the point is the same share of the box.
    expect(coverPoint({ width: 1600, height: 900 }, 16 / 9, { x: 0.5, y: 0.5 }, { u: 0.25, v: 0.5 })).toEqual({
      x: 400,
      y: 450,
    })
    // A taller box crops the sides, from the middle: the middle stays the middle.
    const tall = coverPoint({ width: 390, height: 844 }, 16 / 9, { x: 0.5, y: 0.5 }, { u: 0.5, v: 0.5 })
    expect(tall.x).toBeCloseTo(195, 6)
    expect(tall.y).toBeCloseTo(422, 6)
    // An object position of 80 percent shows more of the right: a point on the right lies nearer the middle than at 50 percent.
    const centred = coverPoint({ width: 390, height: 523 }, 2048 / 1144, { x: 0.5, y: 0.5 }, { u: 0.7, v: 0.6 })
    const right = coverPoint({ width: 390, height: 523 }, 2048 / 1144, { x: 0.8, y: 0.5 }, { u: 0.7, v: 0.6 })
    expect(right.x).toBeLessThan(centred.x)
  })

  test('LF21 the light is at the doorway through the walk into it, then at the library doors, then at the window, and its shares make 1', () => {
    expect(filmAt(0, false).spot).toEqual([1, 0, 0])
    expect(filmAt(DOOR_ZOOM[1] - 0.015, false).spot).toEqual([1, 0, 0])
    const doors = filmAt(DOORS_IN[1], false).spot
    expect(doors[1]).toBe(1)
    expect(filmAt(THIRD_ACT_AT + 0.02, false).spot).toEqual([0, 0, 1])
    for (const p of grid) {
      const [a, b, c] = filmAt(p, false).spot
      expect(a + b + c, `p ${p}`).toBeCloseTo(1, 10)
      expect(Math.min(a, b, c), `p ${p}`).toBeGreaterThanOrEqual(0)
    }
  })

  test('LF22 the light spreads to fill the screen at the end of the walk into it and again at the doors opening, and is a point at rest', () => {
    expect(filmAt(0, false).bloom).toBe(0)
    expect(filmAt(DOOR_ZOOM[1] - 0.015, false).bloom).toBe(1)
    expect(filmAt(0.45, false).bloom).toBe(0)
    expect(filmAt((DOORS_IN[1] + ROOM_IN[1]) / 2, false).bloom).toBeGreaterThanOrEqual(0.9)
    expect(filmAt(THIRD_ACT_AT + 0.05, false).bloom).toBe(0)
    for (const p of grid) {
      const { bloom } = filmAt(p, false)
      expect(bloom).toBeGreaterThanOrEqual(0)
      expect(bloom).toBeLessThanOrEqual(1)
    }
  })

  test('LF23 the tint over the open door lets go as the light grows, but never all the way, so no frame is pure white', () => {
    expect(filmAt(0, false).tint).toBe(1)
    expect(filmAt(DOOR_ZOOM[1], false).tint).toBeCloseTo(0.3, 10)
    for (const p of grid) {
      const { tint } = filmAt(p, false)
      expect(tint).toBeGreaterThanOrEqual(0.3 - 1e-12)
      expect(tint).toBeLessThanOrEqual(1)
    }
  })

  test('LF10 the act that is more than half in is the one the "Stills only" press keeps in view', () => {
    expect(filmAt(0, false).act).toBe(0)
    expect(filmAt(0.5, false).act).toBe(1)
    expect(filmAt(0.8, false).act).toBe(2)
  })

  test('LF10b the act "Stills only" keeps is the act whose words are showing, at every progress and both widths', () => {
    for (const narrow of [false, true]) {
      for (const p of grid) {
        const film = filmAt(p, narrow)
        const showing = film.words.flatMap((value, index) => (value > 0.02 ? [index] : []))
        if (showing.length === 1) expect(film.act, `p ${p}`).toBe(showing[0])
      }
    }
  })
  test('LF24 the open door is held in by the scroll before the walk into the light begins, so a person who scrolls early never zooms into a leaf that is still opening', () => {
    expect(filmAt(0, false).opened).toBe(0)
    expect(filmAt(DOOR_ZOOM[0] - 0.05, false).opened).toBe(0)
    expect(filmAt(DOOR_ZOOM[0], false).opened).toBe(1)
    let last = 0
    for (const p of grid) {
      const { opened } = filmAt(p, false)
      if (p <= DOOR_ZOOM[0]) expect(opened).toBeGreaterThanOrEqual(last)
      if (p >= DOOR_ZOOM[0]) expect(opened).toBe(1)
      last = opened
    }
  })

  test('LF25 the cut of a picture is read from the object position the stylesheet gives it, so the film and the stylesheet cannot part', () => {
    expect(objectPositionX('78% 50%')).toBe(0.78)
    expect(objectPositionX(' 78%')).toBe(0.78)
    expect(objectPositionX('50% 50%')).toBe(0.5)
    expect(objectPositionX('0% 100%')).toBe(0)
    expect(objectPositionX('left center')).toBe(0)
    expect(objectPositionX('right top')).toBe(1)
    expect(objectPositionX('center')).toBe(0.5)
    // A value the film cannot read (a length, or nothing) is the middle, which is the default cut.
    expect(objectPositionX('12px 3px')).toBe(0.5)
    expect(objectPositionX('')).toBe(0.5)
  })

  test('LF26 the film of act 2 starts when the daylight doors are whole, is left alone while they come in, and goes back to its poster above them', () => {
    expect(actTwoClipAt(ACT_TWO_CLIP_AT)).toBe('play')
    expect(actTwoClipAt(0.9)).toBe('play')
    expect(actTwoClipAt(DOORS_IN[0] - 0.001)).toBe('reset')
    expect(actTwoClipAt(0)).toBe('reset')
    for (const p of [DOORS_IN[0], (DOORS_IN[0] + ACT_TWO_CLIP_AT) / 2, ACT_TWO_CLIP_AT - 0.001])
      expect(actTwoClipAt(p), `p ${p}`).toBe('hold')
  })
})
