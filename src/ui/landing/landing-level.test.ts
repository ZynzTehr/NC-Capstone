// src/ui/landing/landing-level.test.ts
// Unit suite landing-level: rows LV1 to LV8 (ticket 59). The order of levels is still, light, full.
import { describe, expect, test } from 'vite-plus/test'
import { landingLevel, lowerOnly } from './landing-level'

describe('landingLevel', () => {
  test('LV1 Still gives still', () => {
    expect(landingLevel({ motion: 'still', heavyAllowed: true, stillsOnly: false })).toBe('still')
  })
  test('LV2 Still with "Stills only" gives still', () => {
    expect(landingLevel({ motion: 'still', heavyAllowed: false, stillsOnly: true })).toBe('still')
  })
  test('LV3 "Stills only" wins over Full', () => {
    expect(landingLevel({ motion: 'full', heavyAllowed: true, stillsOnly: true })).toBe('still')
  })
  test('LV4 Light gives light', () => {
    expect(landingLevel({ motion: 'light', heavyAllowed: true, stillsOnly: false })).toBe('light')
  })
  test('LV5 Full with Save-Data or a slow connection gives light', () => {
    expect(landingLevel({ motion: 'full', heavyAllowed: false, stillsOnly: false })).toBe('light')
  })
  test('LV6 Full with a moving picture allowed gives full', () => {
    expect(landingLevel({ motion: 'full', heavyAllowed: true, stillsOnly: false })).toBe('full')
  })
  test('LV7 Light with no moving picture allowed gives light', () => {
    expect(landingLevel({ motion: 'light', heavyAllowed: false, stillsOnly: false })).toBe('light')
  })
})

describe('lowerOnly', () => {
  test('LV8 the level only goes down within a visit', () => {
    expect(lowerOnly(null, 'full')).toBe('full')
    expect(lowerOnly('full', 'still')).toBe('still')
    expect(lowerOnly('still', 'full')).toBe('still')
    expect(lowerOnly('light', 'full')).toBe('light')
    expect(lowerOnly('full', 'light')).toBe('light')
  })
})
