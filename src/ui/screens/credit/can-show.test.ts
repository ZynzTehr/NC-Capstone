// src/ui/screens/credit/can-show.test.ts
// Rows RS13 and ST6 of ticket 57: when the two credit screens can show, and where the shell falls back.
import { describe, expect, test } from 'vite-plus/test'
import { register, type Register } from '../../../packages/content/index'
import { emptySession } from '../../../packages/domain'
import { emptySubject, type Memory } from '../../shell/memory'
import { resolveEntry } from '../../shell/resolve-entry'
import { screens } from '../../shell/screens'
import { creditCanShow, creditRouteCanShow } from './can-show'

const memoryFor = (route: string | null, step = 1): Memory => ({
  subject: { ...emptySubject, credit: route === null ? null : { route, step } },
  session: emptySession,
})
const withdrawnAll: Register = register.map((record) =>
  record.kind === 'creditRoute' ? { ...record, withdrawn: true } : record,
)
const liveAll: Register = register.map((record) =>
  record.kind === 'creditRoute' ? { ...record, withdrawn: false } : record,
)

describe('the question screen', () => {
  test('ST6 it can show while any route is live, and not when every route is withdrawn', () => {
    expect(creditCanShow(memoryFor(null), liveAll)).toBe(true)
    expect(creditCanShow(memoryFor(null), withdrawnAll)).toBe(false)
    expect(creditCanShow(memoryFor(null), register)).toBe(true)
  })
})

describe('the route screen, row RS13', () => {
  test('RS13 it cannot show with no route, an unknown id, the reader or a food id', () => {
    expect(creditRouteCanShow(memoryFor(null))).toBe(false)
    expect(creditRouteCanShow(memoryFor('credit-nowhere'))).toBe(false)
    expect(creditRouteCanShow(memoryFor('credit-reader'))).toBe(false)
    expect(creditRouteCanShow(memoryFor('california'))).toBe(false)
  })
  test('RS13 it can show for any of the five routes, withdrawn or not, so the withdrawn notice can be drawn', () => {
    for (const id of ['credit-report', 'credit-debt', 'credit-support', 'credit-identity', 'credit-protect']) {
      expect(creditRouteCanShow(memoryFor(id)), id).toBe(true)
      expect(creditRouteCanShow(memoryFor(id), withdrawnAll), id).toBe(true)
    }
  })
  test('RS13 the registry holds both screens, wide, drawing their own line over the heading', () => {
    expect(screens.credit).toMatchObject({ id: 'credit', title: 'Credit and identity', wide: true, eyebrow: true })
    expect(screens['credit-route']).toMatchObject({
      id: 'credit-route',
      title: 'Credit and identity route',
      wide: true,
      eyebrow: true,
    })
  })
  test('RS13 a Back or Forward step to the route screen with no route in memory shows Start, not the question', () => {
    const entry = { app: true, screen: 'credit-route', load: 'abc' }
    expect(resolveEntry(entry, 'abc', memoryFor(null), screens)).toEqual({ screen: 'start', replace: true })
    expect(resolveEntry(entry, 'abc', memoryFor('credit-reader'), screens)).toEqual({ screen: 'start', replace: true })
    expect(resolveEntry(entry, 'abc', memoryFor('credit-identity'), screens)).toEqual({
      screen: 'credit-route',
      replace: false,
    })
    expect(resolveEntry({ ...entry, screen: 'credit' }, 'abc', memoryFor(null), screens)).toEqual({
      screen: 'credit',
      replace: false,
    })
  })
})
