// scripts/landing-assets.test.ts
// Rows LM5 and LM6 of ticket 59 (stage C). They read public/landing/, so they live in scripts/: a test under src/ui/ may not read
// files (rule I5).
import { readdirSync, statSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'
import { fileProblems } from './export-checks.ts'
import { KNOWN_FILE_NAMES, LANDING_FILES } from '../src/ui/landing/landing-assets.ts'

const FOLDER = 'public/landing'
const inFolder = readdirSync(FOLDER).filter((name) => !name.startsWith('.'))
const entries = Object.values(LANDING_FILES).filter((value): value is string => value !== undefined)

describe('LM5 the manifest and the folder are the same set', () => {
  test('every entry is a file in public/landing/', () => {
    for (const entry of entries) expect(inFolder, entry).toContain(entry.replace('/landing/', ''))
  })
  test('every file in public/landing/ is an entry, so a file the page does not know fails here', () => {
    const named = new Set(entries.map((entry) => entry.replace('/landing/', '')))
    for (const name of inFolder) {
      expect(KNOWN_FILE_NAMES, `${name} is not a name the page knows`).toContain(name)
      expect(named.has(name), `${name} is in the folder and not in the manifest`).toBe(true)
    }
  })
  test('no entry is outside the folder and no path has a query, a fragment, a dot segment or an origin', () => {
    for (const entry of entries) {
      expect(entry).toMatch(/^\/landing\/[a-z0-9-]+\.(webp|mp4|woff2)$/)
      expect(entry).not.toMatch(/[?#]|\.\.|:\/\//)
    }
  })
})

describe('LM9 the rework of 2026-12-08 left no file of the closed door behind', () => {
  // The film of the library doors opening (library-open-1080.mp4 and -540.mp4) has not been made. The film that was made for the
  // old doors, at dusk, is not used and is not in the folder; a film for the daylight doors goes in under the same names, and
  // the manifest takes it with no change to the code.
  test('no door-shut or door-ajar file is in the folder, and the door opening is there as a film at both sizes', () => {
    expect(inFolder.filter((name) => /^(door-shut|door-ajar)/.test(name))).toEqual([])
    expect(inFolder).toContain('door-open-1080.mp4')
    expect(inFolder).toContain('door-open-540.mp4')
  })
})

describe('LM6 each file is within the limit of its kind', () => {
  test('the export check reads no problem in the folder as it is', () => {
    const files = inFolder.map((name) => ({ path: `out/landing/${name}`, bytes: statSync(`${FOLDER}/${name}`).size }))
    expect(fileProblems(files)).toEqual([])
  })
  test('the stills the owner made are encoded as the ticket says: 2048 and 1024 wide, one still each', () => {
    for (const stem of ['door-open-first', 'door-open-last', 'suburb-library', 'library-doors', 'library-room']) {
      expect(inFolder, stem).toContain(`${stem}-2048.webp`)
      expect(inFolder, stem).toContain(`${stem}-1024.webp`)
    }
  })
})
