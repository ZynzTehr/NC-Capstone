// src/app/resolve-entry.test.ts
// Unit suite shell-history: rows H1 to H10, and the closed list of screens.
import { describe, expect, test } from 'vite-plus/test'
import { danaExampleSession, emptySession, reneeExampleSession } from '../domain'
import { emptySubject, type Memory } from './memory'
import { resolveEntry } from './resolve-entry'
import { isScreenId, SCREEN_IDS, screens, type Registry, type ScreenDef, type ScreenId } from './screens'

const memory: Memory = { subject: emptySubject, session: emptySession }
const Nothing = () => null

function def(id: ScreenId, canShow: boolean): ScreenDef {
  return { id, title: id, canShow: () => canShow, Component: Nothing }
}

const registry: Registry = { start: def('start', true), clear: def('clear', true), food: def('food', false) }
const START = { screen: 'start', replace: true }
const clear = { app: true, screen: 'clear', load: 'L1' }

describe('H1 to H10 resolveEntry', () => {
  test('H1 a null state opens Start and replaces the entry', () => {
    expect(resolveEntry(null, 'L1', memory, registry)).toEqual(START)
  })
  test('H2 a good entry is shown as it is', () => {
    expect(resolveEntry(clear, 'L1', memory, registry)).toEqual({ screen: 'clear', replace: false })
  })
  test('H3 an entry from an earlier load opens Start', () => {
    expect(resolveEntry(clear, 'L2', memory, registry)).toEqual(START)
  })
  test('H4 an unknown screen id opens Start', () => {
    expect(resolveEntry({ ...clear, screen: 'zz-not-a-screen' }, 'L1', memory, registry)).toEqual(START)
  })
  test('H5 a screen that is not registered opens Start', () => {
    expect(resolveEntry({ ...clear, screen: 'enter' }, 'L1', memory, registry)).toEqual(START)
  })
  test('H6 a screen that cannot be shown opens Start', () => {
    expect(resolveEntry({ ...clear, screen: 'food' }, 'L1', memory, registry)).toEqual(START)
  })
  test('H7 a fourth key opens Start', () => {
    expect(resolveEntry({ ...clear, place: 'x' }, 'L1', memory, registry)).toEqual(START)
  })
  test('H8 a state that is not a plain object with a load key opens Start', () => {
    for (const state of ['clear', 7, ['app', 'clear', 'L1'], { app: true, screen: 'clear' }, undefined]) {
      expect(resolveEntry(state, 'L1', memory, registry)).toEqual(START)
    }
  })
  test('H9 an app value other than true opens Start', () => {
    expect(resolveEntry({ ...clear, app: 'yes' }, 'L1', memory, registry)).toEqual(START)
    expect(resolveEntry({ ...clear, app: false }, 'L1', memory, registry)).toEqual(START)
  })
  test('H10 the Start entry of this load is shown and not replaced', () => {
    expect(resolveEntry({ app: true, screen: 'start', load: 'L1' }, 'L1', memory, registry)).toEqual({
      screen: 'start',
      replace: false,
    })
  })
})

describe('the closed screen list', () => {
  test('lists the ids of the table that are screens, in order, then the ones this build adds', () => {
    expect([...SCREEN_IDS]).toEqual([
      'start',
      'enter',
      'picture',
      'card-bill',
      'routes',
      'food',
      'record',
      'week-sheet',
      'sheet',
      'copy',
      'update',
      'continue',
      'card-guide',
      'bank',
      'clear',
      'examples',
      'credit',
      'credit-route',
    ])
  })
  test('isScreenId accepts the ids and nothing else', () => {
    expect(isScreenId('start')).toBe(true)
    // About and limits is a dialog, not a screen: no entry names it.
    expect(isScreenId('about')).toBe(false)
    expect(isScreenId('zz-not-a-screen')).toBe(false)
    expect(isScreenId(7)).toBe(false)
  })
  test('this build registers start, enter, routes, food, sheet, copy, examples, picture, card-bill, card-guide, bank, record, clear, continue, update, week-sheet, credit and credit-route', () => {
    // About and limits is a dialog of the frame, not a screen (ticket 56, stage D), so it is not registered.
    expect(Object.keys(screens).toSorted()).toEqual([
      'bank',
      'card-bill',
      'card-guide',
      'clear',
      'continue',
      'copy',
      'credit',
      'credit-route',
      'enter',
      'examples',
      'food',
      'picture',
      'record',
      'routes',
      'sheet',
      'start',
      'update',
      'week-sheet',
    ])
    expect(screens.start?.canShow({ subject: emptySubject, session: emptySession })).toBe(true)
    expect(Object.keys(screens)).not.toContain('about')
    expect(screens.routes?.canShow({ subject: emptySubject, session: emptySession })).toBe(true)
    expect(screens.record?.canShow({ subject: emptySubject, session: emptySession })).toBe(true)
    expect(screens.food?.canShow({ subject: emptySubject, session: emptySession })).toBe(false)
    expect(screens.sheet?.canShow({ subject: emptySubject, session: emptySession })).toBe(false)
    expect(screens.copy?.canShow({ subject: emptySubject, session: emptySession })).toBe(false)
    const blank = {
      subject: { ...emptySubject, sheet: { kind: 'blankWeekSheet' as const, ref: null } },
      session: emptySession,
    }
    expect(screens.sheet?.canShow(blank)).toBe(true)
    expect(screens.copy?.canShow(blank)).toBe(true)
    // Row L6 of ticket 28.
    expect(screens.update?.canShow({ subject: emptySubject, session: emptySession })).toBe(false)
    expect(
      screens.update?.canShow({
        subject: emptySubject,
        session: { ...emptySession, plan: { start: '2026-12-01', lengthDays: 14 } },
      }),
    ).toBe(false)
    expect(screens.update?.canShow({ subject: emptySubject, session: danaExampleSession })).toBe(true)
    expect(screens.update?.canShow({ subject: emptySubject, session: reneeExampleSession })).toBe(true)
    expect(screens.update?.title).toBe('Update from today')
    expect(screens.start?.title).toBe('Start')
    expect(screens.record?.title).toBe('Record what happened')
    // Row Q10 of ticket 20, plus explicit canShow for card-bill (ticket 19).
    expect(screens['card-bill']?.canShow({ subject: emptySubject, session: emptySession })).toBe(true)
    expect(screens['card-guide']?.canShow({ subject: emptySubject, session: emptySession })).toBe(true)
    expect(screens['card-guide']?.title).toBe('Get my remaining balance')
    expect(screens.bank?.canShow({ subject: emptySubject, session: emptySession })).toBe(true)
    expect(screens.bank?.title).toBe('Do I want a bank account?')
  })

  test('MS1, C17, C18, RS13 emptySubject shape and food/credit screen guards', () => {
    expect(emptySubject).toEqual({
      place: null,
      costId: null,
      sheet: null,
      day: null,
      editCost: null,
      credit: null,
    })
    expect(screens.food?.canShow({ subject: { ...emptySubject, place: null }, session: emptySession })).toBe(false)
    expect(screens.food?.canShow({ subject: { ...emptySubject, place: 'nope' }, session: emptySession })).toBe(false)
    expect(screens.food?.canShow({ subject: { ...emptySubject, place: 'california' }, session: emptySession })).toBe(
      true,
    )
    expect(
      screens.food?.canShow({ subject: { ...emptySubject, place: 'somewhere-else' }, session: emptySession }),
    ).toBe(true)

    expect(
      screens['credit-route']?.canShow({ subject: { ...emptySubject, credit: null }, session: emptySession }),
    ).toBe(false)
    expect(
      screens['credit-route']?.canShow({
        subject: { ...emptySubject, credit: { route: 'credit-nowhere', step: 1 } },
        session: emptySession,
      }),
    ).toBe(false)
    expect(
      screens['credit-route']?.canShow({
        subject: { ...emptySubject, credit: { route: 'credit-reader', step: 1 } },
        session: emptySession,
      }),
    ).toBe(false)
    expect(
      screens['credit-route']?.canShow({
        subject: { ...emptySubject, credit: { route: 'california', step: 1 } },
        session: emptySession,
      }),
    ).toBe(false)
    for (const id of ['credit-report', 'credit-debt', 'credit-support', 'credit-identity', 'credit-protect']) {
      expect(
        screens['credit-route']?.canShow({
          subject: { ...emptySubject, credit: { route: id, step: 1 } },
          session: emptySession,
        }),
        id,
      ).toBe(true)
    }
    expect(screens.credit).toMatchObject({ id: 'credit', title: 'Credit and identity', wide: true, eyebrow: true })
    expect(screens['credit-route']).toMatchObject({
      id: 'credit-route',
      title: 'Credit and identity route',
      wide: true,
      eyebrow: true,
    })
    const entry = { app: true, screen: 'credit-route', load: 'abc' }
    expect(
      resolveEntry(entry, 'abc', { subject: { ...emptySubject, credit: null }, session: emptySession }, screens),
    ).toEqual({
      screen: 'start',
      replace: true,
    })
    expect(
      resolveEntry(
        entry,
        'abc',
        { subject: { ...emptySubject, credit: { route: 'credit-reader', step: 1 } }, session: emptySession },
        screens,
      ),
    ).toEqual({ screen: 'start', replace: true })
    expect(
      resolveEntry(
        entry,
        'abc',
        { subject: { ...emptySubject, credit: { route: 'credit-identity', step: 1 } }, session: emptySession },
        screens,
      ),
    ).toEqual({
      screen: 'credit-route',
      replace: false,
    })
    expect(
      resolveEntry(
        { ...entry, screen: 'credit' },
        'abc',
        { subject: { ...emptySubject, credit: null }, session: emptySession },
        screens,
      ),
    ).toEqual({
      screen: 'credit',
      replace: false,
    })
  })
})

describe('the subject of ticket 42', () => {
  test('emptySubject holds neither the selected day nor the cost to open', () => {
    expect(emptySubject.day).toBeNull()
    expect(emptySubject.editCost).toBeNull()
  })
  test('an entry that names a day or a cost is a fourth key, so neither field can be held in an entry state', () => {
    expect(resolveEntry({ ...clear, day: '2026-12-11' }, 'L1', memory, registry)).toEqual(START)
    expect(resolveEntry({ ...clear, editCost: 'c1' }, 'L1', memory, registry)).toEqual(START)
  })
})
