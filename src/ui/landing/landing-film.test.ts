// Unit suite landing-film: the film's numbers (ticket 59, stage B, rows LF1 to LF14, with LA6 to LA8 in landing-acts.test.ts).
// They are the test of "no two lines overlap halfway through a handover" and "no empty viewport between acts".
import { describe, expect, test } from 'vite-plus/test'
import { windowFraction } from './landing-acts'
import { filmAt, GROWTH_AT, SECOND_ACT_AT, smooth, THIRD_ACT_AT } from './landing-film'

const STEPS = 2000
const grid = Array.from({ length: STEPS + 1 }, (_, index) => index / STEPS)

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

  test('LF3 the stage is never empty: before the window grows, no stretch without words is longer than 3 percent of the track', () => {
    let run = 0
    let longest = 0
    for (const p of grid) {
      const quiet = p < GROWTH_AT && Math.max(...filmAt(p, false).words) <= 0.05
      run = quiet ? run + 1 : 0
      longest = Math.max(longest, run)
    }
    expect(longest / STEPS).toBeLessThanOrEqual(0.03)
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

  test('LF9 the leaves of the library doors open between the start of act 2 and 14 percent past it', () => {
    expect(filmAt(0.2, false).leaves).toBe(0)
    expect(filmAt(SECOND_ACT_AT, false).leaves).toBe(0)
    expect(filmAt(SECOND_ACT_AT + 0.14, false).leaves).toBe(1)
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

  test('LF10 the act that is more than half in is the one the "Stills only" press keeps in view', () => {
    expect(filmAt(0, false).act).toBe(0)
    expect(filmAt(0.5, false).act).toBe(1)
    expect(filmAt(0.8, false).act).toBe(2)
  })
})
