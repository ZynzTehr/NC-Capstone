// scripts/cell-height-css.test.ts
// Unit suite cell-height-css: decision 3 of ticket 63. The stylesheet has one class for each step of cell-height.ts, each
// half a rem above the base card, and none beyond the last. It lives in scripts/ because a test under src/ may not import
// node:fs.
import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'
import { MAX_STEPS } from '../src/ui/screens/money/cell-height.ts'

const css = readFileSync('src/ui/screens/money/calendar.module.css', 'utf8')

describe('the grown day heights', () => {
  test('CH8 .grow1 to the last step are each half a rem taller than the one before, over 6.125rem', () => {
    for (let step = 1; step <= MAX_STEPS; step += 1) {
      const rule = new RegExp(String.raw`\.grow${step} \{\s*height: calc\(6\.125rem \+ ${step / 2}rem\);\s*\}`)
      expect(css, `.grow${step}`).toMatch(rule)
    }
    expect(css).not.toContain(`.grow${MAX_STEPS + 1} {`)
  })
})
