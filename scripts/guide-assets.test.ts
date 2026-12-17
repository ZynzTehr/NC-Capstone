// scripts/guide-assets.test.ts
// Pins public/guide/ to GUIDE_FILES, KNOWN_GUIDE_FILE_NAMES, allowed extensions, and export size limits.
import { readdirSync, statSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'
import { GUIDE_FILES, KNOWN_GUIDE_FILE_NAMES } from '../src/design/layout/guide-assets.ts'
import { fileProblems } from './export-checks.ts'

const FOLDER = 'public/guide'
const inFolder = readdirSync(FOLDER).filter((name) => !name.startsWith('.'))
const entries = Object.values(GUIDE_FILES).filter((value): value is string => value !== undefined)

describe('public/guide/ closed manifest and size limits', () => {
  test('every manifest entry exists in public/guide/ and vice versa', () => {
    expect(inFolder.toSorted()).toEqual([...KNOWN_GUIDE_FILE_NAMES].toSorted())
    const named = new Set(entries.map((entry) => entry.replace('/guide/', '')))
    for (const name of inFolder) {
      expect(named.has(name), `${name} is missing from GUIDE_FILES`).toBe(true)
    }
    for (const entry of entries) {
      expect(entry).toMatch(/^\/guide\/[a-z0-9-]+\.(webp|woff2|ttf)$/)
      expect(entry).not.toMatch(/[?#]|\.\.|:\/\//)
    }
  })

  test('every file in public/guide/ satisfies extension and export size limits', () => {
    const files = inFolder.map((name) => ({ path: `out/guide/${name}`, bytes: statSync(`${FOLDER}/${name}`).size }))
    expect(fileProblems(files)).toEqual([])
  })
})
