// Unit suite landing-film: the film's numbers (ticket 59, stage B, rows LF1 to LF14, with LA6 to LA8 in landing-acts.test.ts).
// They are the test of "no two lines overlap halfway through a handover" and "no empty viewport between acts".
import { describe, expect, test } from 'vite-plus/test'
import { windowFraction } from './landing-acts'
import {
  actTwoClipAt,
  coverPoint,
  APPROACH_PER_SECOND,
  DOOR_SCALE,
  DOOR_ZOOM,
  DOORWAY_HALF_WIDTH,
  STILL_ASPECT,
  afterFilm,
  filmAt,
  GROWTH_AT,
  RELEASE_PER_SECOND,
  ROOM_IN,
  SECOND_ACT_AT,
  shownProgress,
  smooth,
  THIRD_ACT_AT,
  WALK_AT,
  WALK_END,
  WALK_RESET_BELOW,
  WALK_SECONDS,
  WORDS_HOLD_TO,
  type Walk,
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

  test('LF3 the stage is never empty: no stretch without words is longer than 3 percent of the track, except the film’s last stretch to the room, which has no words and is all picture and at most a fifth of the track', () => {
    // Before the walk begins (act 2's words go at WORDS_HOLD_TO) the words are always there but for the short joins.
    expect(longestQuiet(0, WORDS_HOLD_TO)).toBeLessThanOrEqual(0.03)
    // The camera's last stretch (up to the doors, the doors opening on the room, 9.5 of the film's 13.67 seconds) is the one stretch
    // the words give way for, and it ends before the window grows. The film fills it, one take.
    expect(longestQuiet(WORDS_HOLD_TO, GROWTH_AT)).toBeLessThanOrEqual(0.2)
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
      expect(filmAt(WORDS_HOLD_TO, narrow).words).toEqual([0, 1, 0])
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
    expect(filmAt(WALK_END, false).window.shown).toBe(0)
  })

  test('LF8 the light never reaches full strength, so no frame is pure white, and every number stays between 0 and 1', () => {
    for (const p of grid) {
      const film = filmAt(p, false)
      expect(film.light).toBeLessThanOrEqual(0.85 + 1e-9)
      for (const value of [
        film.light,
        film.warmth,
        film.push,
        film.leaves,
        film.bloom,
        ...film.words,
        ...film.art,
        ...film.foot,
      ]) {
        expect(value).toBeGreaterThanOrEqual(0)
        expect(value).toBeLessThanOrEqual(1)
      }
    }
  })

  test('LF9 with no film the room comes in over the sidewalk by the scroll alone, and is whole by the film’s end and stays to the end of act 2', () => {
    expect(filmAt(0.2, false).leaves).toBe(0)
    expect(filmAt(SECOND_ACT_AT, false).leaves).toBe(0)
    expect(filmAt(WALK_AT, false).leaves).toBe(0)
    expect(filmAt(ROOM_IN[1], false).leaves).toBe(1)
    expect(ROOM_IN[1]).toBe(WALK_END)
    expect(filmAt(0.9, false).leaves).toBe(1)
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
    // The sidewalk is whole under the light before the door's picture goes, and both are done by the start of act 2.
    expect(filmAt(SECOND_ACT_AT - 0.006, false).art[1]).toBe(1)
    expect(filmAt(SECOND_ACT_AT, false).art[0]).toBe(0)
    expect(filmAt(DOOR_ZOOM[0], false).art[0]).toBe(1)
  })

  test('LF16 the warm light grows to fill the screen as the door is crossed, without ever being pure white, and settles on the sidewalk', () => {
    const start = filmAt(0, false)
    const peak = filmAt(DOOR_ZOOM[1] - 0.015, false)
    expect(peak.light).toBeGreaterThanOrEqual(0.8)
    expect(peak.light).toBeLessThanOrEqual(0.85 + 1e-9)
    expect(peak.warmth).toBeGreaterThanOrEqual(0.95)
    expect(start.light).toBeLessThan(0.2)
    // Once the sidewalk is whole the light is a little sun, not a flood.
    expect(filmAt(WALK_AT, false).light).toBeLessThanOrEqual(0.2)
    // Up to the crossing the light only grows.
    let last = 0
    for (const p of grid) {
      if (p > DOOR_ZOOM[1] - 0.015) break
      const { light } = filmAt(p, false)
      expect(light, `p ${p}`).toBeGreaterThanOrEqual(last - 1e-12)
      last = light
    }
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

  test('LF21 the light is at the doorway through the walk into it and at the window once act 3 comes in, and its shares make 1', () => {
    expect(filmAt(0, false).spot).toEqual([1, 0])
    expect(filmAt(WALK_END, false).spot).toEqual([1, 0])
    expect(filmAt(THIRD_ACT_AT + 0.02, false).spot).toEqual([0, 1])
    for (const p of grid) {
      const [a, b] = filmAt(p, false).spot
      expect(a + b, `p ${p}`).toBeCloseTo(1, 10)
      expect(Math.min(a, b), `p ${p}`).toBeGreaterThanOrEqual(0)
    }
  })

  test('LF22 the light spreads to fill the screen at the end of the walk into it, and is a point at rest', () => {
    expect(filmAt(0, false).bloom).toBe(0)
    expect(filmAt(DOOR_ZOOM[1] - 0.015, false).bloom).toBe(1)
    expect(filmAt(WALK_AT, false).bloom).toBe(0)
    expect(filmAt(THIRD_ACT_AT + 0.05, false).bloom).toBe(0)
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
    expect(filmAt(WALK_AT + 0.05, false).act).toBe(1)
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

  test('LF25 the walk film is told to play from its start, to go back to its poster above it, and is left alone in the hair between', () => {
    expect(actTwoClipAt(WALK_AT)).toBe('play')
    expect(actTwoClipAt(0.9)).toBe('play')
    expect(actTwoClipAt(WALK_RESET_BELOW - 0.001)).toBe('reset')
    expect(actTwoClipAt(0)).toBe('reset')
    for (const p of [WALK_RESET_BELOW, (WALK_RESET_BELOW + WALK_AT) / 2, WALK_AT - 0.001])
      expect(actTwoClipAt(p), `p ${p}`).toBe('hold')
  })
})

// The rework of 2026-12-09: act 2 is one film, a walk along the sidewalk to the library, the doors opening and the reading room.
// These are the rows of its order, its joins and its words.
const walk = (state: Walk['state'], fraction = 0, since = 0): Walk => ({ state, fraction, since })
const firstWhole = (index: number): number => grid.find((p) => (filmAt(p, false).words[index] ?? 0) > 0.99) ?? 2
const wordsAt = (seconds: number): number =>
  filmAt(shownProgress(1, walk('playing', seconds / WALK_SECONDS)), false).words[1] ?? 0

describe('the walk film', () => {
  test('LW1 the acts and the walk lie in order: the door, the light, the sidewalk, the film, the room, the window', () => {
    const order = [
      0,
      DOOR_ZOOM[0],
      DOOR_ZOOM[1],
      SECOND_ACT_AT,
      WALK_AT,
      WORDS_HOLD_TO,
      WALK_END,
      THIRD_ACT_AT,
      GROWTH_AT,
      1,
    ]
    expect(order).toEqual(order.toSorted((a, b) => a - b))
    // Which act is in view follows that order, and the film lies wholly inside act 2.
    const seen: number[] = []
    for (const p of grid) {
      const index = filmAt(p, false).act
      if (seen.at(-1) !== index) seen.push(index)
    }
    expect(seen).toEqual([0, 1, 2])
    expect(filmAt(WALK_AT, false).act).toBe(1)
    expect(filmAt(WALK_END, false).act).toBe(1)
    // The words in order: act 1, act 2, act 3, each coming in after the one before has gone.
    expect(firstWhole(0)).toBeLessThan(firstWhole(1))
    expect(firstWhole(1)).toBeLessThan(firstWhole(2))
  })

  test('LW2 no frame between the light and the sidewalk shows neither: a picture is whole at every progress, and the light then fades off the first frame', () => {
    for (const narrow of [false, true]) {
      for (const p of grid) {
        if (p < DOOR_ZOOM[0] || p > WALK_AT) continue
        const film = filmAt(p, narrow)
        // The sidewalk is whole before the open door goes, so at no progress is the stage between two half pictures.
        expect(film.art[0] === 1 || film.art[1] === 1, `p ${p}: art ${film.art[0]} ${film.art[1]}`).toBe(true)
      }
    }
    // The light only falls from the end of the zoom to the film's first frame, and is a faint glow when the film starts.
    let last = 1
    for (const p of grid) {
      if (p < DOOR_ZOOM[1] - 0.015 || p > WALK_AT) continue
      const { light } = filmAt(p, false)
      expect(light, `p ${p}`).toBeLessThanOrEqual(last + 1e-12)
      last = light
    }
    expect(filmAt(WALK_AT, false).light).toBeLessThanOrEqual(0.15)
    // The sidewalk is whole, with the light at half strength or more, so the light fades off a picture that is already there.
    const half = grid.find((p) => p >= DOOR_ZOOM[1] - 0.015 && filmAt(p, false).light < 0.5) ?? 2
    expect(filmAt(half, false).art[1]).toBe(1)
  })

  test('LW3 the film’s first frame is what the page shows when it starts: the scroll alone says up to WALK_AT, and the film waits there', () => {
    expect(shownProgress(0.2, walk('idle'))).toBe(0.2)
    expect(shownProgress(WALK_AT, walk('idle'))).toBe(WALK_AT)
    expect(shownProgress(0.9, walk('idle'))).toBe(WALK_AT)
    expect(shownProgress(WALK_AT, walk('playing', 0))).toBe(WALK_AT)
  })

  test('LW4 while the film plays the page follows its clock, whatever the scroll does, and never runs ahead of it', () => {
    let last = 0
    for (let step = 0; step <= 100; step += 1) {
      const fraction = step / 100
      const shown = shownProgress(1, walk('playing', fraction))
      expect(shown).toBe(shownProgress(WALK_AT, walk('playing', fraction)))
      expect(shown).toBeGreaterThanOrEqual(last)
      expect(shown).toBeLessThanOrEqual(WALK_END)
      last = shown
    }
    expect(shownProgress(0.5, walk('playing', 1))).toBeCloseTo(WALK_END, 12)
    expect(WALK_SECONDS).toBeGreaterThan(13)
  })

  test('LW5 the film’s last frame meets the come-in picture: when it ends the page shows the room whole, and with no film the scroll reaches the same room', () => {
    const ended = filmAt(shownProgress(WALK_AT, walk('ended', 1, 0)), false)
    expect(ended.art[1]).toBe(1)
    expect(ended.leaves).toBe(1)
    expect(ended.words).toEqual([0, 0, 0])
    expect(ended.window.shown).toBe(0)
    expect(filmAt(WALK_END, false).leaves).toBe(1)
    // The room is whole at the film's end and the window is not yet there: the room is on screen alone, then the window comes.
    expect(filmAt(WALK_END, false).art[1]).toBe(1)
  })

  test('LW6 after the film the picture catches up with a scroll that ran ahead, never faster than the release, never backwards, and stops at the scroll', () => {
    expect(shownProgress(0.3, walk('ended', 1, 5))).toBe(WALK_END)
    expect(shownProgress(WALK_END, walk('ended', 1, 0))).toBe(WALK_END)
    expect(shownProgress(0.9, walk('ended', 1, 0))).toBe(WALK_END)
    expect(shownProgress(0.9, walk('ended', 1, 1))).toBeCloseTo(WALK_END + RELEASE_PER_SECOND, 12)
    expect(shownProgress(0.6, walk('ended', 1, 100))).toBe(0.6)
    let last = 0
    for (let tenth = 0; tenth <= 100; tenth += 1) {
      const shown = shownProgress(1, walk('ended', 1, tenth / 10))
      expect(shown).toBeGreaterThanOrEqual(last)
      if (tenth > 0) expect(shown - last).toBeLessThanOrEqual(RELEASE_PER_SECOND / 10 + 1e-12)
      last = shown
    }
    expect(last).toBe(1)
  })

  test('LW7 with no film, or a film that failed, the scroll alone says', () => {
    for (const state of [null, 'failed'] as const) {
      for (const p of [0, 0.2, 0.5, 0.9, 1]) expect(shownProgress(p, walk(state, 0.5, 3))).toBe(p)
    }
  })

  test('LW8 the words are whole while the sky is open at the top left, and gone before the facade fills the top', () => {
    for (const seconds of [0, 1, 2, 3, 4]) expect(wordsAt(seconds), `${seconds} s`).toBe(1)
    expect(wordsAt(7)).toBe(0)
    expect(wordsAt(13.67)).toBe(0)
    // And never any other act's words over the film.
    for (let step = 0; step <= 100; step += 1) {
      const film = filmAt(shownProgress(1, walk('playing', step / 100)), false)
      expect(film.words[0]).toBe(0)
      expect(film.words[2]).toBe(0)
    }
  })

  test('LW9 nothing but the film moves act 2’s picture: the sidewalk and the room are whole and unscaled from the light to the window', () => {
    for (const p of grid) {
      if (p < SECOND_ACT_AT || p > THIRD_ACT_AT - 0.1) continue
      const film = filmAt(p, false)
      expect(film.art[1], `p ${p}`).toBe(1)
      expect(Object.keys(film.scale)).toEqual(['door'])
    }
  })
})

const edgeShare = (width: number, height: number, narrow: boolean): { at: number; share: number } => {
  const at = grid.find((p) => filmAt(p, narrow).art[1] > 1e-3) ?? 2
  const cover = coverPoint({ width, height }, STILL_ASPECT, { x: 0.5, y: 0.5 }, { u: 1, v: 0.5 }).x
  const scale = filmAt(at, narrow).scale.door
  return { at, share: (DOORWAY_HALF_WIDTH * cover * scale) / (width / 2) }
}

describe('the rework of 2026-12-09, second pass (ticket 59 follow-up)', () => {
  // The first p at which the sidewalk shows at all, and how far the doorway's two edges then lie from the screen's middle, as a
  // share of half the screen's width. 1 or more means both edges are off the screen.
  test('LW10 no edge of the door shows over the sidewalk: when the sidewalk first shows, both edges of the doorway are off the screen, wide and narrow', () => {
    for (const [width, height, narrow] of [
      [1280, 800, false],
      [1598, 928, false],
      [1920, 1080, false],
      [390, 844, true],
    ] as const) {
      const { at, share } = edgeShare(width, height, narrow)
      expect(share, `${width}x${height} from p ${at}`).toBeGreaterThanOrEqual(1)
    }
  })

  test('LW11 the crossing keeps its rules: the sidewalk is whole before the door goes, the door is gone and the light only falls after, all by the start of act 2 or the film', () => {
    for (const narrow of [false, true]) {
      expect(filmAt(SECOND_ACT_AT, narrow).art).toEqual([0, 1, 0])
      expect(filmAt(SECOND_ACT_AT, narrow).words[1]).toBe(1)
      for (const p of grid) {
        const film = filmAt(p, narrow)
        if (p >= DOOR_ZOOM[0] && p <= WALK_AT) expect(film.art[0] === 1 || film.art[1] === 1, `p ${p}`).toBe(true)
        if (p <= WALK_AT && film.art[1] > 0.001 && film.art[1] < 1)
          expect(film.light, `p ${p}`).toBeGreaterThanOrEqual(0.5)
      }
    }
  })

  test('LW12 act 2’s words fade out in about one second of the film, not two', () => {
    let first = -1
    let last = -1
    for (let step = 0; step <= 1367; step += 1) {
      const seconds = step / 100
      const w = wordsAt(seconds)
      if (w < 1 && first < 0) first = seconds
      if (w <= 0 && last < 0 && first >= 0) last = seconds
    }
    expect(last - first).toBeGreaterThan(0.8)
    expect(last - first).toBeLessThan(1.2)
  })

  test('LW13 a slow reader loses no scroll to a frozen room: after the film the rest of the scroll is carried over the room’s end to the track’s end', () => {
    // The film ended while the person was at 0.40: the very next scroll moves the picture, and the track's end is still the end.
    expect(afterFilm(0.4, 0.4)).toBe(WALK_END)
    expect(afterFilm(0.2, 0.4)).toBe(WALK_END)
    expect(afterFilm(0.5, 0.4)).toBeGreaterThan(WALK_END + 0.05)
    expect(afterFilm(1, 0.4)).toBe(1)
    let last = 0
    for (let step = 0; step <= 100; step += 1) {
      const shown = afterFilm(0.4 + (0.6 * step) / 100, 0.4)
      expect(shown, `step ${step}`).toBeGreaterThanOrEqual(last)
      last = shown
    }
    // Every 1 percent of scroll after the film moves the room on, so the dead stretch is gone: a 5 percent scroll is a visible move.
    expect(afterFilm(0.45, 0.4) - WALK_END).toBeGreaterThan(0.03)
    // And through shownProgress, with the release cap still on.
    expect(shownProgress(0.5, walk('ended', 1, 100))).toBe(WALK_END)
    expect(shownProgress(0.5, { ...walk('ended', 1, 100), endedAt: 0.4 })).toBeCloseTo(afterFilm(0.5, 0.4), 12)
    expect(shownProgress(1, { ...walk('ended', 1, 0.5), endedAt: 0.4 })).toBeCloseTo(
      WALK_END + 0.5 * RELEASE_PER_SECOND,
      12,
    )
  })

  test('LW14 a scroll that was already at the room’s end or past it when the film ended behaves as before, and the place it ended at is optional', () => {
    for (const endedAt of [undefined, WALK_END, 0.7, 1]) {
      expect(afterFilm(0.3, endedAt)).toBe(WALK_END)
      expect(afterFilm(0.6, endedAt)).toBe(0.6)
      expect(afterFilm(0.9, endedAt)).toBe(0.9)
    }
    expect(afterFilm(WALK_END, 0.4)).toBeGreaterThanOrEqual(WALK_END)
  })

  test('LW15 a jump forward from the top shows the door, the light and the cross: 0 to the film’s start takes 1.5 to 2 seconds, never faster', () => {
    const idle = walk('idle')
    let shown = 0
    let t = 0
    let reachedAt = -1
    const frame = 1 / 60
    while (t < 5) {
      const next = shownProgress(1, idle, { shown, seconds: frame })
      expect(next - shown, `t ${t}`).toBeLessThanOrEqual(APPROACH_PER_SECOND * frame + 1e-12)
      shown = next
      t += frame
      if (reachedAt < 0 && shown >= WALK_AT) reachedAt = t
    }
    expect(reachedAt).toBeGreaterThanOrEqual(1.5)
    expect(reachedAt).toBeLessThanOrEqual(2)
    expect(shown).toBe(WALK_AT)
    // The door's zoom, the light and the sidewalk each get frames on the way.
    const frames = new Set<number>()
    shown = 0
    for (let step = 0; step < 200; step += 1) {
      shown = shownProgress(1, idle, { shown, seconds: frame })
      frames.add(Math.round(shown * 100))
    }
    for (const mark of [10, 20, 30, 33]) expect(frames.has(mark), `${mark} percent`).toBe(true)
  })

  test('LW16 going back before the film is not limited, a slow scroll is not slowed, and without an earlier frame the scroll alone says', () => {
    expect(shownProgress(0.1, walk('idle'), { shown: 0.3, seconds: 0.016 })).toBe(0.1)
    expect(shownProgress(0, walk('idle'), { shown: WALK_AT, seconds: 0.016 })).toBe(0)
    // A scroll of 0.05 a second is below the limit and is followed exactly.
    expect(shownProgress(0.101, walk('idle'), { shown: 0.1, seconds: 0.02 })).toBe(0.101)
    expect(shownProgress(0.9, walk('idle'))).toBe(WALK_AT)
    // No limit once the film has begun or the page is past its start.
    expect(shownProgress(1, walk('ended', 1, 100), { shown: 0.5, seconds: 0.016 })).toBe(1)
    expect(shownProgress(0.5, walk('playing', 0.5), { shown: 0.1, seconds: 0.016 })).toBeCloseTo(
      WALK_AT + 0.5 * (WALK_END - WALK_AT),
      12,
    )
    // With no film the limit still keeps a jump from cutting to the sidewalk.
    expect(shownProgress(0.3, walk(null), { shown: 0, seconds: 0.016 })).toBeLessThan(0.01)
  })
})
