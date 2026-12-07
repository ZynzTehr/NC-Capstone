// Unit suite wren-shown: row SC4 of ticket 58.
import { describe, expect, test } from 'vite-plus/test'
import { SCREEN_IDS } from '../shell/screen-ids'
import { wrenShown } from './wren-shown'

describe('wrenShown', () => {
  test('SC4 it is false while the landing page is open, and true on every screen once it ends', () => {
    expect(wrenShown('start', true, false)).toBe(false)
    expect(wrenShown('start', false, false)).toBe(true)
    for (const id of SCREEN_IDS) expect(wrenShown(id, false, false), id).toBe(true)
  })
  test('SC4 any screen with the error screen up is false', () => {
    for (const id of SCREEN_IDS) {
      expect(wrenShown(id, false, true), id).toBe(false)
      expect(wrenShown(id, true, true), id).toBe(false)
    }
  })
})
