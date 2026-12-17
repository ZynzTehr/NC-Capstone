// src/design/layout/guide-assets.test.ts
import { describe, expect, test } from 'vite-plus/test'
import { GUIDE_FILES, KNOWN_GUIDE_FILE_NAMES } from './guide-assets'

describe('guide-assets manifest', () => {
  test('every known file is listed once and matches the manifest keys', () => {
    expect(new Set(KNOWN_GUIDE_FILE_NAMES).size).toBe(KNOWN_GUIDE_FILE_NAMES.length)
    expect(KNOWN_GUIDE_FILE_NAMES.length).toBe(Object.keys(GUIDE_FILES).length)
    for (const value of Object.values(GUIDE_FILES)) {
      if (value !== undefined) {
        expect(value).toMatch(/^\/guide\/[a-z0-9-]+\.(webp|woff2|ttf)$/)
        expect(KNOWN_GUIDE_FILE_NAMES).toContain(value.replace('/guide/', ''))
      }
    }
  })
})
