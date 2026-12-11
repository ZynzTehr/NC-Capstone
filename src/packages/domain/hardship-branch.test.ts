// src/packages/domain/hardship-branch.test.ts
// Unit rows V1 to V6 of ticket 19. (Rows V7 to V9 test hardshipBranchRows in src/packages/sheets/hardship-request.test.ts.)
import { describe, expect, test } from 'vite-plus/test'
import { apply } from './apply'
import {
  reneeConfirmed15,
  reneeConfirmedSession,
  reneeDraftedSession,
  reneeExampleSession,
  reneeOriginal,
} from './fixtures'
import { forecast } from './forecast'
import { endsAtZero, hardshipInputs, hasWorkedBranch } from './hardship-branch'
import { emptySession } from './session'
import type { ForecastResult, HardshipStatus, Projected, Session } from './types'
import { hardshipStatusOrder } from './words'

const withEnd = (endBalance: Projected): ForecastResult => {
  const base = forecast(reneeOriginal)
  return { ...base, endBalance }
}

describe('hardship-branch (V1 to V6)', () => {
  test('V1 hardshipInputs of reneeDraftedSession gives original for now/original and reneeConfirmed15 for proposed', () => {
    const before = structuredClone(reneeDraftedSession)
    const inputs = hardshipInputs(reneeDraftedSession)
    expect(inputs).not.toBeNull()
    expect(inputs?.now).toEqual(reneeOriginal)
    expect(inputs?.original).toEqual(reneeOriginal)
    expect(inputs?.proposed).toEqual(reneeConfirmed15)
    expect(reneeDraftedSession).toEqual(before)
  })

  test('V2 hardshipInputs of reneeConfirmedSession gives reneeConfirmed15 for now and reneeOriginal for original', () => {
    const inputs = hardshipInputs(reneeConfirmedSession)
    expect(inputs).not.toBeNull()
    expect(inputs?.now).toEqual(reneeConfirmed15)
    expect(inputs?.original).toEqual(reneeOriginal)
    expect(inputs?.proposed).toEqual(reneeConfirmed15)
  })

  test('V3 hardshipInputs returns null without a request, plan, snapshot or cost', () => {
    expect(hardshipInputs(reneeExampleSession)).toBeNull()
    expect(hardshipInputs({ ...reneeDraftedSession, plan: null })).toBeNull()
    expect(hardshipInputs({ ...reneeDraftedSession, snapshot: null })).toBeNull()
    expect(hardshipInputs({ ...reneeDraftedSession, costs: [] })).toBeNull()
    expect(hardshipInputs(emptySession)).toBeNull()
  })

  test('V4 proposed is null when proposed payment is unknown or cost has no date', () => {
    const unknownProposed = apply(reneeDraftedSession, {
      type: 'editHardshipRequest',
      terms: {
        proposed: { kind: 'unknown' },
        unknownTerms: [],
        reportedExtras: [],
        confirmed: null,
      },
    })
    if (!unknownProposed.ok) throw new Error('expected edit ok')
    const first = hardshipInputs(unknownProposed.session)
    expect(first).not.toBeNull()
    expect(first?.now).toEqual(reneeOriginal)
    expect(first?.original).toEqual(reneeOriginal)
    expect(first?.proposed).toBeNull()

    const noDateSession: Session = {
      ...reneeDraftedSession,
      costs: reneeDraftedSession.costs.map((cost) =>
        cost.id === 'c2' ? { ...cost, schedule: { kind: 'once', on: { kind: 'unknown' } } } : cost,
      ),
    }
    const second = hardshipInputs(noDateSession)
    expect(second).not.toBeNull()
    expect(second?.proposed).toBeNull()
  })

  test('V5 hasWorkedBranch is true for drafted..accepted and false for confirmedEffective, refused, noAnswer', () => {
    const expected: Record<HardshipStatus, boolean> = {
      drafted: true,
      asked: true,
      pending: true,
      offered: true,
      accepted: true,
      confirmedEffective: false,
      refused: false,
      noAnswer: false,
    }
    for (const status of hardshipStatusOrder) {
      expect(hasWorkedBranch(status), status).toBe(expected[status])
    }
  })

  test('V6 endsAtZero matches complete 0 and partial 0 only', () => {
    expect(endsAtZero(withEnd({ kind: 'complete', cents: 0 }))).toBe(true)
    expect(
      endsAtZero(withEnd({ kind: 'partial', cents: 0, missing: [{ reason: 'confirmedEndUnknown', costId: 'c2' }] })),
    ).toBe(true)
    expect(endsAtZero(withEnd({ kind: 'complete', cents: 100 }))).toBe(false)
    expect(endsAtZero(withEnd({ kind: 'unavailable', missing: [{ reason: 'cashAmountMissing' }] }))).toBe(false)
    expect(endsAtZero(withEnd({ kind: 'none' }))).toBe(false)
  })
})
