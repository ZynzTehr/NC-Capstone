// scripts/landing-words-pin.test.ts
// Unit suite landing-words-pin: rows LS2 and LS6 (ticket 59). LS2: the landing's files do not type the working name, which
// comes from `name` in app.config.ts (invariant 8). LS6: the two lines of Start's own that the window's drawing repeats are
// the words of the Start screen's source. It lives in scripts/ because a test under src/ may not import node:fs.
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'
import { name } from '../app.config.ts'

const FOLDER = 'src/ui/landing'
const files = (): string[] =>
  [...readdirSync(FOLDER).map((entry) => `${FOLDER}/${entry}`), 'src/ui/shell/landing-gate.tsx'].toSorted()

describe('the words of the opening page, read from its files', () => {
  test('LS2 no file of the landing nor the gate types the working name', () => {
    for (const path of files()) expect(readFileSync(path, 'utf8'), path).not.toContain(name)
  })
  test('LS6 the cover screen holds the third-build headline and guide introduction', () => {
    const start = readFileSync('src/ui/screens/start/start.tsx', 'utf8')
    expect(start).toContain('What do you')
    expect(start).toContain('A money guide for life after release.')
  })
})
