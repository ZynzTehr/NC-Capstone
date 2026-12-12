// src/ui/landing/landing-scrollbar.test.ts
// Unit suite landing-scrollbar: pure geometry for the top-of-viewport themed scrollbar.
import { describe, expect, test } from 'vite-plus/test'
import { progressFromPointer, thumbOffset, thumbWidth } from './landing-scrollbar'

describe('top-of-viewport scrollbar geometry', () => {
  test('thumbWidth scales with viewport share, respects the minimum grab floor and never exceeds the track', () => {
    // Stacked ~300vh page: thumb takes ~1/3 of a 1200px track.
    expect(thumbWidth(1200, 800, 2400)).toBeCloseTo(400, 6)
    // Long 1200vh film track on a 1200px desktop: 1/12 = 100px (above the 96px 8% floor).
    expect(thumbWidth(1200, 800, 9600)).toBeCloseTo(100, 6)
    // Narrow 390px phone on a long track: clamped up to the 48px minimum grab width.
    expect(thumbWidth(384, 844, 10128)).toBe(48)
    // Non-scrollable page: thumb fills the track.
    expect(thumbWidth(800, 800, 800)).toBe(800)
    expect(thumbWidth(0, 800, 2400)).toBe(0)
  })

  test('thumbOffset maps progress 0..1 across usable travel and clamps out-of-range values', () => {
    expect(thumbOffset(0, 1000, 100)).toBe(0)
    expect(thumbOffset(0.5, 1000, 100)).toBe(450)
    expect(thumbOffset(1, 1000, 100)).toBe(900)
    expect(thumbOffset(-0.2, 1000, 100)).toBe(0)
    expect(thumbOffset(1.4, 1000, 100)).toBe(900)
  })

  test('progressFromPointer preserves thumb grab offset and maps track clicks cleanly', () => {
    // Track [10, 1010] (width 1000), thumb 100, travel 900.
    // Dragging with grabOffset=30: pointer at 10+30 => 0, at 10+450+30 => 0.5, at 10+900+30 => 1.
    expect(progressFromPointer(40, 10, 1000, 100, 30)).toBe(0)
    expect(progressFromPointer(490, 10, 1000, 100, 30)).toBeCloseTo(0.5, 10)
    expect(progressFromPointer(940, 10, 1000, 100, 30)).toBe(1)
    // Out-of-bounds drags clamp to 0 and 1.
    expect(progressFromPointer(-50, 10, 1000, 100, 50)).toBe(0)
    expect(progressFromPointer(2000, 10, 1000, 100, 50)).toBe(1)
    // Zero travel returns 0 without NaN.
    expect(progressFromPointer(100, 0, 500, 500, 50)).toBe(0)
  })
})
