// Unit suite wren-shown: row SC4 of ticket 58.
import { describe, expect, test } from 'vite-plus/test'
import { SCREEN_IDS } from '../../app/screen-ids'
import { wrenShown } from './wren-shown'

describe('wrenShown', () => {
  test('SC4 it is true on every registered screen when there is no error', () => {
    for (const id of SCREEN_IDS) expect(wrenShown(id, false), id).toBe(true)
  })
  test('SC4 any screen with the error screen up is false', () => {
    for (const id of SCREEN_IDS) {
      expect(wrenShown(id, true), id).toBe(false)
    }
  })
})
