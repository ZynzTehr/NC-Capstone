// src/ui/motion/grow-into.test.ts
// Row G10's number (ticket 62, stage 3b): how far a copy of a door's own box is scaled, about its own centre, so that the window sits
// wholly inside its fill and its border, its rounded corners and its shadow have left the screen. The test checks the answer against
// the geometry (is every corner of the window inside the rounded padding box?) and does not repeat the function's formula.
import { describe, expect, test } from 'vite-plus/test'
import { coverScale, growScale } from './grow-into'

type Box = { left: number; top: number; width: number; height: number }
type Size = { width: number; height: number }

/** True when the point is inside a rounded rectangle given by its edges and one corner radius. */
function inside(
  x: number,
  y: number,
  edges: { left: number; top: number; right: number; bottom: number },
  radius: number,
): boolean {
  if (x < edges.left || x > edges.right || y < edges.top || y > edges.bottom) return false
  const cx = Math.min(Math.max(x, edges.left + radius), edges.right - radius)
  const cy = Math.min(Math.max(y, edges.top + radius), edges.bottom - radius)
  return Math.hypot(x - cx, y - cy) <= radius
}

/** True when the window lies wholly inside the padding box (the fill, inside the border) of the box scaled by `scale` about its centre. */
function covers(box: Box, win: Size, scale: number, border: number, radius: number): boolean {
  const cx = box.left + box.width / 2
  const cy = box.top + box.height / 2
  const edges = {
    left: cx - (box.width / 2 - border) * scale,
    right: cx + (box.width / 2 - border) * scale,
    top: cy - (box.height / 2 - border) * scale,
    bottom: cy + (box.height / 2 - border) * scale,
  }
  const inner = Math.max(0, radius - border) * scale
  return [0, win.width].every((x) => [0, win.height].every((y) => inside(x, y, edges, inner)))
}

const DESKTOP: Size = { width: 1280, height: 800 }
const PHONE: Size = { width: 390, height: 844 }

const CASES: { name: string; box: Box; win: Size }[] = [
  { name: 'the left door on a desktop', box: { left: 40, top: 360, width: 590, height: 330 }, win: DESKTOP },
  { name: 'the right door on a desktop', box: { left: 650, top: 360, width: 590, height: 330 }, win: DESKTOP },
  { name: 'a door below the first view', box: { left: 40, top: 900, width: 590, height: 330 }, win: DESKTOP },
  { name: 'a door on a phone', box: { left: 20, top: 420, width: 350, height: 300 }, win: PHONE },
  {
    name: 'a door on a phone, half above the window',
    box: { left: 20, top: -150, width: 350, height: 300 },
    win: PHONE,
  },
  { name: 'a card as wide as the window', box: { left: 0, top: 0, width: 1280, height: 200 }, win: DESKTOP },
]

describe('G10 how far a copy of a door is scaled to cover the window', () => {
  for (const one of CASES) {
    test(`${one.name}: the window is inside its fill, with the border and the corners gone`, () => {
      const scale = coverScale(one.box, one.win, 2, 18)
      expect(covers(one.box, one.win, scale, 2, 18)).toBe(true)
    })
    test(`${one.name}: a little less would not cover it (the growth is no bigger than it has to be)`, () => {
      const scale = coverScale(one.box, one.win, 2, 18)
      expect(covers(one.box, one.win, scale * 0.97, 2, 18)).toBe(false)
    })
  }

  test('a box that already covers the window is not scaled down', () => {
    expect(coverScale({ left: -50, top: -50, width: 1400, height: 1000 }, DESKTOP, 2, 18)).toBeGreaterThanOrEqual(1)
  })

  test('a bigger corner radius or a thicker border needs a bigger scale', () => {
    const box = { left: 40, top: 360, width: 590, height: 330 }
    expect(coverScale(box, DESKTOP, 2, 40)).toBeGreaterThan(coverScale(box, DESKTOP, 2, 18))
    expect(coverScale(box, DESKTOP, 12, 18)).toBeGreaterThan(coverScale(box, DESKTOP, 2, 18))
  })

  test('a box with nothing inside its border has no scale that covers the window, and gives a finite one', () => {
    const scale = coverScale({ left: 10, top: 10, width: 4, height: 4 }, DESKTOP, 2, 18)
    expect(Number.isFinite(scale)).toBe(true)
    expect(scale).toBeGreaterThan(1)
  })
})

describe('G10 how far the growth goes, so the edge has left before the fade begins', () => {
  for (const one of CASES) {
    test(`${one.name}: the growth ends past the least scale that covers, and still covers when it is 95 percent of the way to its end`, () => {
      const least = coverScale(one.box, one.win, 2, 18)
      const end = growScale(one.box, one.win, 2, 18)
      expect(end).toBeGreaterThanOrEqual(least)
      // The shared curve is about 98 percent of the way when the fade begins; 95 percent of the way still has the window inside.
      expect(covers(one.box, one.win, 1 + (end - 1) * 0.95, 2, 18)).toBe(true)
    })
  }

  test('a box that already covers the window ends at 1, as it is', () => {
    expect(growScale({ left: -50, top: -50, width: 1400, height: 1000 }, DESKTOP, 2, 18)).toBe(1)
  })
})
