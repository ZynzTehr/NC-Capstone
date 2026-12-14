// src/ui/parts/top-scrollbar.test.ts
// Unit suite top-scrollbar: pure geometry, overflow threshold, and stylesheet token contracts for TopScrollbar.
import { describe, expect, test } from 'vite-plus/test'
import {
  fillScale,
  isScrollable,
  MIN_THUMB_PX,
  progressFromPointer,
  SCROLL_THRESHOLD_PX,
  thumbOffset,
  thumbWidth,
} from './top-scrollbar'
import cssText from './top-scrollbar.module.css?raw'

describe('TopScrollbar geometry', () => {
  test('isScrollable hides bars within the sub-pixel overflow threshold and shows them past it', () => {
    expect(isScrollable(800, 800)).toBe(false)
    expect(isScrollable(800, 800 + SCROLL_THRESHOLD_PX)).toBe(false)
    expect(isScrollable(800, 800 + SCROLL_THRESHOLD_PX + 1)).toBe(true)
    expect(isScrollable(500, 420)).toBe(false)
    expect(isScrollable(0, 1200)).toBe(false)
    expect(isScrollable(-10, 1200)).toBe(false)
  })

  test('thumbWidth scales proportionally, respects the 48px and 8% grab floors, and never exceeds the track', () => {
    // 3x taller page on 1200px track => 1/3 track width.
    expect(thumbWidth(1200, 800, 2400)).toBeCloseTo(400, 6)
    // Very long page on 1200px desktop => 8% share floor (96px > 48px).
    expect(thumbWidth(1200, 800, 40_000)).toBeCloseTo(96, 6)
    // Narrow 360px modal on a long body => clamped up to MIN_THUMB_PX (48px).
    expect(thumbWidth(360, 400, 10_000)).toBe(MIN_THUMB_PX)
    // Ultra-narrow track smaller than MIN_THUMB_PX => never exceeds track width.
    expect(thumbWidth(32, 400, 10_000)).toBe(32)
    // Non-scrollable target => thumb fills the track.
    expect(thumbWidth(800, 800, 800)).toBe(800)
    // Zero or negative track width => 0 without NaN.
    expect(thumbWidth(0, 800, 2400)).toBe(0)
    expect(thumbWidth(-50, 800, 2400)).toBe(0)
    // Zero scrollHeight => fills track safely without division by zero.
    expect(thumbWidth(500, 800, 0)).toBe(500)
  })

  test('thumbOffset maps progress 0..1 across usable travel and clamps out-of-range inputs', () => {
    expect(thumbOffset(0, 1000, 120)).toBe(0)
    expect(thumbOffset(0.5, 1000, 120)).toBe(440)
    expect(thumbOffset(1, 1000, 120)).toBe(880)
    expect(thumbOffset(-0.3, 1000, 120)).toBe(0)
    expect(thumbOffset(1.5, 1000, 120)).toBe(880)
    // Oversized thumb produces 0 offset, never negative.
    expect(thumbOffset(0.5, 100, 150)).toBe(0)
  })

  test('progressFromPointer preserves thumb grab offset and maps click-to-jump cleanly', () => {
    // Track [20, 1020] (width 1000), thumb 100, travel 900.
    // Dragging with grabOffset=25: pointer at 45 => 0, at 495 => 0.5, at 945 => 1.
    expect(progressFromPointer(45, 20, 1000, 100, 25)).toBe(0)
    expect(progressFromPointer(495, 20, 1000, 100, 25)).toBeCloseTo(0.5, 10)
    expect(progressFromPointer(945, 20, 1000, 100, 25)).toBe(1)
    // Clicking halfway along the rail with centered grabOffset (thumb / 2 = 50).
    expect(progressFromPointer(520, 20, 1000, 100, 50)).toBeCloseTo(0.5, 10)
    // Out-of-bounds drags clamp to 0 and 1.
    expect(progressFromPointer(-100, 20, 1000, 100, 50)).toBe(0)
    expect(progressFromPointer(2500, 20, 1000, 100, 50)).toBe(1)
    // Zero travel returns 0 without NaN.
    expect(progressFromPointer(100, 0, 400, 400, 50)).toBe(0)
  })

  test('fillScale reaches the midpoint of the thumb along the track and clamps to 0..1', () => {
    expect(fillScale(1000, 0, 100)).toBeCloseTo(0.05, 6)
    expect(fillScale(1000, 450, 100)).toBeCloseTo(0.5, 6)
    expect(fillScale(1000, 900, 100)).toBeCloseTo(0.95, 6)
    expect(fillScale(0, 0, 0)).toBe(0)
    expect(fillScale(100, 120, 40)).toBe(1)
  })
})

describe('TopScrollbar stylesheet invariants', () => {
  test('uses complementary guide tokens, hides native scrollbars only under data-guide-scroll, and suppresses print', () => {
    expect(cssText).toContain(':root[data-guide-scroll]')
    expect(cssText).toContain('var(--g-paper-field)')
    expect(cssText).toContain('var(--g-forest-bg)')
    expect(cssText).toContain('var(--g-forest-deep)')
    expect(cssText).toContain('var(--g-forest)')
    expect(cssText).toContain('var(--g-gold-edge)')
    expect(cssText).toContain('var(--g-red-selected)')
    expect(cssText).toContain('var(--g-navy)')
    expect(cssText).toContain('var(--g-paper-pure)')
    expect(cssText).toContain('@media print')
  })
})
