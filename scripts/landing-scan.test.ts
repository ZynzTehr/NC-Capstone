// scripts/landing-scan.test.ts
// Unit suite landing-scan: rows LR5 and LR6 (ticket 59). The opening page holds no field and reads no work. It lives in
// scripts/ because a test under src/ may not import node:fs.
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'
import { importSpecifiers } from './source-bans.ts'

const FOLDER = 'src/ui/landing'
const GATE = 'src/ui/shell/landing-gate.tsx'

const files = (): string[] =>
  readdirSync(FOLDER)
    .filter((entry) => /\.(tsx?|css)$/.test(entry) && !entry.endsWith('.test.ts'))
    .map((entry) => `${FOLDER}/${entry}`)
    .toSorted()

const FIELD = /<input|<textarea|<select|contentEditable|type\s*=\s*["'{]+\s*["']?file\b/
const WORK = /memory|session-store|entry-slot|guided-slot|continue-slot|request-slot|update-slot|packages\/domain/

describe('the opening page holds no field and reads no work', () => {
  test('the files are found', () => {
    expect(files().length).toBeGreaterThan(3)
    expect(files().some((entry) => entry.endsWith('landing-words.ts'))).toBe(true)
    expect(files().some((entry) => entry.endsWith('landing.tsx'))).toBe(true)
  })
  test('LR5 no file of the page, nor the gate, has an input, a text area, a select, an editable region or a file control', () => {
    for (const path of [...files(), GATE]) expect(readFileSync(path, 'utf8'), path).not.toMatch(FIELD)
  })
  test('LR6 no file of the page, nor the gate, imports the session, the memory, a slot or the domain package', () => {
    for (const path of [...files(), GATE].filter((entry) => /\.tsx?$/.test(entry))) {
      const bad = importSpecifiers(readFileSync(path, 'utf8')).filter((specifier) => WORK.test(specifier))
      expect(bad, path).toEqual([])
    }
  })
  test('LR5b and LR6b the scans catch a planted field and a planted import', () => {
    expect('<input type="text" />').toMatch(FIELD)
    expect('<textarea />').toMatch(FIELD)
    expect('<div contentEditable />').toMatch(FIELD)
    expect(importSpecifiers("import { useMemory } from '../shell/memory'").some((s) => WORK.test(s))).toBe(true)
    expect(importSpecifiers("import { x } from '../../packages/domain'").some((s) => WORK.test(s))).toBe(true)
  })
})
