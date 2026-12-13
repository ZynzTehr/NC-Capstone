// src/ui/guide/guide-assets.test.ts
import { describe, expect, test } from 'vite-plus/test'
import { GUIDE_FILES, GUIDE_IMAGE_KEYS, KNOWN_GUIDE_FILE_NAMES } from './guide-assets'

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

  test('the deterministic preload list holds every image once and zero font files', () => {
    expect(new Set(GUIDE_IMAGE_KEYS).size).toBe(GUIDE_IMAGE_KEYS.length)
    expect(GUIDE_IMAGE_KEYS.length).toBe(21)
    for (const key of GUIDE_IMAGE_KEYS) {
      const value = GUIDE_FILES[key]
      if (value !== undefined) expect(value).toMatch(/\.webp$/)
    }
  })
})
