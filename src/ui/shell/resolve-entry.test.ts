// src/ui/shell/resolve-entry.test.ts
// Unit suite shell-history: rows H1 to H10, and the closed list of screens.
import { describe, expect, test } from 'vite-plus/test'
import { danaAsked37Session, danaExampleSession, emptySession, reneeExampleSession } from '../../packages/domain'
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
      'request',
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
      'guided',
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
  test('this build registers start, enter, guided, routes, food, sheet, copy, examples, picture, request, card-bill, card-guide, bank, record, clear, continue, update, week-sheet, credit and credit-route', () => {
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
      'guided',
      'picture',
      'record',
      'request',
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
})

const show = (session: typeof emptySession) => screens.guided?.canShow({ subject: emptySubject, session })

describe('the guided start, rows GL3 to GL5 of ticket 43', () => {
  const state = { app: true, screen: 'guided', load: 'L1' }
  const held = {
    subject: emptySubject,
    session: { ...emptySession, plan: { start: '2026-12-01', lengthDays: 14 } as const },
  }
  test('GL3 a guided entry with an empty session is shown, and with work in the session opens Start', () => {
    expect(resolveEntry(state, 'L1', memory, screens)).toEqual({ screen: 'guided', replace: false })
    expect(resolveEntry(state, 'L1', held, screens)).toEqual({ screen: 'start', replace: true })
  })
  test('GL4 canShow is true for the empty session and false for a plan, an example and a cost', () => {
    expect(show(emptySession)).toBe(true)
    expect(show(held.session)).toBe(false)
    expect(show(danaExampleSession)).toBe(false)
    expect(show(reneeExampleSession)).toBe(false)
    expect(show({ ...emptySession, costs: danaExampleSession.costs.slice(0, 1) })).toBe(false)
    expect(screens.guided?.title).toBe('A few questions first')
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

const withCost = (costId: string): Memory => ({
  subject: { ...emptySubject, costId },
  session: {
    ...danaAsked37Session,
    costs: [
      ...danaAsked37Session.costs,
      { ...(danaAsked37Session.costs[3] ?? danaAsked37Session.costs[0]!), id: 'c5', label: 'Help' },
    ],
  },
})

describe('the request screen, row N3 of ticket 17', () => {
  const state = { app: true, screen: 'request', load: 'L1' }
  test('N3 the cost held now decides, and the entry names no cost', () => {
    expect(resolveEntry(state, 'L1', withCost('c5'), screens)).toEqual({ screen: 'request', replace: false })
    expect(resolveEntry(state, 'L1', withCost('c3'), screens)).toEqual({ screen: 'start', replace: true })
    expect(resolveEntry(state, 'L1', withCost('c99'), screens)).toEqual({ screen: 'start', replace: true })
  })
})
