// src/ui/screens/preview/build-sheet.test.ts
// Rows for sheetCanShow and copyCanShow, and row EU16 of ticket 38 for wayBack.
import { afterEach, describe, expect, test, vi } from 'vite-plus/test'
import { findBannedPhrases } from '../../../packages/content/banned-phrases'
import { danaExampleSession, emptySession } from '../../../packages/domain'
import { emptySubject, type Memory, type SheetSubject } from '../../shell/memory'
import { copyCanShow, sheetCanShow, wayBack } from './build-sheet'

const memoryFor = (sheet: SheetSubject | null): Memory => ({
  subject: { ...emptySubject, sheet },
  session: emptySession,
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('sheetCanShow', () => {
  test('a null subject, an unknown ref and a null ref are false', () => {
    expect(sheetCanShow(memoryFor(null))).toBe(false)
    expect(sheetCanShow(memoryFor({ kind: 'routeCard', ref: 'nope' }))).toBe(false)
    expect(sheetCanShow(memoryFor({ kind: 'routeCard', ref: null }))).toBe(false)
  })
  test('the blank sheet and a current route sheet are true', () => {
    vi.setSystemTime(new Date('2026-12-02T12:00:00'))
    expect(sheetCanShow(memoryFor({ kind: 'blankWeekSheet', ref: null }))).toBe(true)
    expect(sheetCanShow(memoryFor({ kind: 'routeCard', ref: 'san-mateo' }))).toBe(true)
    expect(sheetCanShow(memoryFor({ kind: 'foodNowChecklist', ref: 'somewhere-else' }))).toBe(true)
  })
  test('a stale checklist subject is false and a stale route card is true', () => {
    vi.setSystemTime(new Date('2026-12-26T12:00:00'))
    expect(sheetCanShow(memoryFor({ kind: 'foodNowChecklist', ref: 'san-mateo' }))).toBe(false)
    expect(sheetCanShow(memoryFor({ kind: 'routeCard', ref: 'san-mateo' }))).toBe(true)
  })
  test('a builder that throws is true, so the error boundary handles it', () => {
    vi.spyOn(Date.prototype, 'getFullYear').mockImplementation(() => {
      throw new Error('planted by test')
    })
    expect(sheetCanShow(memoryFor({ kind: 'routeCard', ref: 'san-mateo' }))).toBe(true)
  })
})

describe('copyCanShow', () => {
  test('is true only for a sheet with a copy-by-hand section', () => {
    vi.setSystemTime(new Date('2026-12-02T12:00:00'))
    expect(copyCanShow(memoryFor({ kind: 'blankWeekSheet', ref: null }))).toBe(true)
    expect(copyCanShow(memoryFor({ kind: 'routeCard', ref: 'san-mateo' }))).toBe(false)
    expect(copyCanShow(memoryFor({ kind: 'foodNowChecklist', ref: 'san-mateo' }))).toBe(false)
    expect(copyCanShow(memoryFor(null))).toBe(false)
  })
})

describe('a filled week sheet subject', () => {
  const options = { sections: ['returnBlock' as const], applicationFacts: [] }
  const filled = (session = danaExampleSession, held: SheetSubject['options'] | null = options): Memory => ({
    subject: {
      ...emptySubject,
      sheet: { kind: 'weekSheet', ref: null, ...(held === null ? {} : { options: held }) },
    },
    session,
  })
  test('shows for a session with return values and its options, and for nothing else', () => {
    expect(sheetCanShow(filled())).toBe(true)
    expect(copyCanShow(filled())).toBe(true)
    expect(sheetCanShow(filled(emptySession))).toBe(false)
    expect(copyCanShow(filled(emptySession))).toBe(false)
    expect(sheetCanShow(filled(danaExampleSession, null))).toBe(false)
    expect(copyCanShow(filled(danaExampleSession, null))).toBe(false)
  })
})

describe('wayBack', () => {
  const options = { sections: ['returnBlock' as const], applicationFacts: [] }
  const FOOD = { label: 'Back to food assistance', to: 'food', subject: { place: 'san-mateo' } }

  test('EU16 a week sheet leads to its choices and a route sheet to its own place', () => {
    expect(wayBack({ kind: 'weekSheet', ref: null, options })).toEqual({
      label: 'Change what prints',
      to: 'week-sheet',
      subject: {},
    })
    expect(wayBack({ kind: 'routeCard', ref: 'san-mateo' })).toEqual(FOOD)
    expect(wayBack({ kind: 'foodNowChecklist', ref: 'san-mateo' })).toEqual(FOOD)
  })

  test('EU16 no sheet, a route sheet with no place and the blank week sheet have no way back', () => {
    expect(wayBack(null)).toBeNull()
    expect(wayBack({ kind: 'routeCard', ref: null })).toBeNull()
    expect(wayBack({ kind: 'foodNowChecklist', ref: null })).toBeNull()
    expect(wayBack({ kind: 'blankWeekSheet', ref: null })).toBeNull()
  })

  test('EU16 a kind the preview cannot build yet has no way back', () => {
    for (const kind of ['assistanceWorksheet', 'timingRequest', 'hardshipRequest', 'cardGuide'] as const) {
      expect(wayBack({ kind, ref: null })).toBeNull()
      expect(wayBack({ kind, ref: 'san-mateo' })).toBeNull()
    }
  })

  test('EU16 neither label holds a banned phrase', () => {
    const labels = [
      wayBack({ kind: 'weekSheet', ref: null, options }),
      wayBack({ kind: 'routeCard', ref: 'san-mateo' }),
    ].map((back) => back?.label)
    expect(labels).toEqual(['Change what prints', 'Back to food assistance'])
    for (const label of labels) expect(findBannedPhrases(label ?? '')).toEqual([])
  })
})
