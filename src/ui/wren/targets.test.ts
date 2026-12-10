// Unit suite targets: row TG1 of ticket 58. The browser rows TG2 to TG4 are in e2e/wren.spec.ts.
import { describe, expect, test } from 'vite-plus/test'
import { SCREEN_IDS } from '../shell/screen-ids'
import { guidedTargetArrives, helpAttr, TARGET_LIST, targetOnScreen, type TargetId } from './targets'

const unsafeTarget = (value: unknown): value is TargetId => typeof value === 'string'

describe('the closed target list', () => {
  test('TG1 every id has a screen or every screen, and always or a state', () => {
    const known: readonly string[] = [...SCREEN_IDS, 'about']
    for (const spec of TARGET_LIST) {
      expect(spec.id, spec.id).toMatch(/^[a-z]+(-[a-z0-9]+)+$/)
      expect(spec.when.length, spec.id).toBeGreaterThan(0)
      if (spec.screens !== 'every') {
        expect(spec.screens.length, spec.id).toBeGreaterThan(0)
        for (const screen of spec.screens) expect(known, spec.id).toContain(screen)
      }
    }
  })
  test('TG1 ids are unique and each belongs to a screen it names', () => {
    const ids = TARGET_LIST.map((spec) => spec.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(targetOnScreen('enter-day1', 'enter')).toBe(true)
    expect(targetOnScreen('enter-day1', 'picture')).toBe(false)
    expect(targetOnScreen('foot-saved', 'picture')).toBe(true)
    expect(targetOnScreen('sheet-print', 'sheet')).toBe(true)
  })
  test('helpAttr gives the one attribute', () => {
    expect(helpAttr('start-money')).toEqual({ 'data-help': 'start-money' })
  })
  test('PS-17 guidedTargetArrives ignores Object.prototype keys', () => {
    for (const key of ['__proto__', 'constructor', 'toString']) {
      if (!unsafeTarget(key)) continue
      expect(guidedTargetArrives(key, 1)).toBe(true)
    }
  })
})
