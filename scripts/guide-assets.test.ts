// scripts/guide-assets.test.ts
// Pins public/guide/ to GUIDE_FILES, KNOWN_GUIDE_FILE_NAMES, reference SHA-256 checksums, and export limits.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'
import { GUIDE_FILES, KNOWN_GUIDE_FILE_NAMES } from '../src/ui/guide/guide-assets.ts'
import { fileProblems } from './export-checks.ts'

const FOLDER = 'public/guide'
const inFolder = readdirSync(FOLDER).filter((name) => !name.startsWith('.'))
const entries = Object.values(GUIDE_FILES).filter((value): value is string => value !== undefined)

function manifestHashes(): Map<string, string> {
  const parsed: unknown = JSON.parse(readFileSync('docs/third-build/reference/manifest.json', 'utf8'))
  const map = new Map<string, string>()
  if (typeof parsed !== 'object' || parsed === null || !('files' in parsed)) return map
  const files: unknown = Reflect.get(parsed, 'files')
  if (typeof files !== 'object' || files === null) return map
  for (const [key, value] of Object.entries(files)) {
    if (typeof value === 'object' && value !== null && 'sha256' in value) {
      const sha: unknown = Reflect.get(value, 'sha256')
      if (typeof sha === 'string') map.set(key, sha)
    }
  }
  return map
}

const hashes = manifestHashes()

describe('public/guide/ closed manifest and integrity', () => {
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

  test('every file in public/guide/ matches its verified reference SHA-256 and export limits', () => {
    for (const name of inFolder) {
      const expected = hashes.get(`media/${name}`)
      expect(expected, `media/${name} not in reference manifest`).toBeDefined()
      const bytes = readFileSync(`${FOLDER}/${name}`)
      const actual = createHash('sha256').update(bytes).digest('hex')
      expect(actual, name).toBe(expected)
    }
    const files = inFolder.map((name) => ({ path: `out/guide/${name}`, bytes: statSync(`${FOLDER}/${name}`).size }))
    expect(fileProblems(files)).toEqual([])
  })
})
