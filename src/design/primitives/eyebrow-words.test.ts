// src/design/primitives/eyebrow-words.test.ts
// Unit suite eyebrow-words: rows EY1 to EY3. The tag over a fictional example's screen reads FICTIONAL, a colon and the
// example's own name in capitals, and the two step lines are the mockup's.
import { describe, expect, test } from 'vite-plus/test'
import { ENTER_STEP, PICTURE_STEP, fictionalTagText } from './eyebrow-words'

describe('eyebrow words', () => {
  test("EY1 the tag carries the example's own name", () => {
    expect(fictionalTagText('dana')).toBe('FICTIONAL: DANA')
    expect(fictionalTagText('renee')).toBe('FICTIONAL: RENEE')
    for (const name of ['alma', 'tomas', 'wendell', 'noor', 'lena', 'gus'] as const)
      expect(fictionalTagText(name)).toBe(`FICTIONAL: ${name.toUpperCase()}`)
  })
  test('EY2 the step lines of Enter and of the money picture', () => {
    expect(ENTER_STEP).toBe('Step 1 of 2')
    expect(PICTURE_STEP).toBe('Step 2 of 2')
  })
  test('EY3 the tag never reads as a real person or as a warning', () => {
    for (const example of ['dana', 'renee', 'alma', 'tomas', 'wendell', 'noor', 'lena', 'gus'] as const) {
      expect(fictionalTagText(example)).toMatch(/^FICTIONAL: [A-Z]+$/)
    }
  })
})
