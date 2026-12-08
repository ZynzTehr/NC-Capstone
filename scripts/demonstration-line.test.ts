// scripts/demonstration-line.test.ts
// Unit suite demonstration-line: row LS3 (ticket 59). The demonstration notice has one set of words: the shared module the
// foot and the opening page read, the policy file's line, and the plain page in index.html for a browser with no scripts.
// It lives in scripts/ because a test under src/ may not import from scripts/ or node:fs.
import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'
import { DEMONSTRATION_LINE } from '../src/ui/shell/demonstration-line.ts'
import { DEMONSTRATION_LINE as POLICY_LINE } from './policy.ts'

describe('the demonstration line', () => {
  test('LS3 the shared module equals the policy file and the text of index.html', () => {
    expect(DEMONSTRATION_LINE).toBe(POLICY_LINE)
    expect(readFileSync('index.html', 'utf8')).toContain(`<p>${DEMONSTRATION_LINE}</p>`)
  })
  test('LS3b the foot and the opening page read the shared module and keep no copy of the words', () => {
    for (const path of ['src/ui/shell/frame.tsx', 'src/ui/landing/landing.tsx']) {
      const text = readFileSync(path, 'utf8')
      expect(text, path).toContain('demonstration-line')
      expect(text, path).not.toContain('Demonstration build')
    }
  })
})
