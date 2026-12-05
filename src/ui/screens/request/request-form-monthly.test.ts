// Row MT3 of ticket 45: the line for a monthly cost, and the request screen offering such a cost no request.
import { describe, expect, test } from 'vite-plus/test'
import { timingRejectionWords } from '../../../packages/content/index'
import { findBannedPhrases } from '../../../packages/content/banned-phrases'
import { rentInput, sessionOf } from '../../../packages/domain/monthly-test-support'
import { rejectionMessage, requestState } from './request-form'

const M14 = 'This cost repeats every month, so it cannot be moved or split here. Its dates and amount stay as they are.'

describe('a monthly cost and the request screen', () => {
  test('MT3 rejectionMessage of timingCostMonthly is M14, and the words have the key', () => {
    expect(rejectionMessage({ kind: 'timingCostMonthly' })).toBe(M14)
    expect(timingRejectionWords.timingCostMonthly).toBe(M14)
    expect(findBannedPhrases(M14)).toEqual([])
  })

  test('a monthly household payment is refused with the line, so the screen offers no request', () => {
    const session = sessionOf(100000, [rentInput({ kind: 'voluntaryHousehold' })])
    const state = requestState(session, 'c1')
    expect(state?.kind).toBe('refused')
    expect(state?.kind === 'refused' && state.rejection).toEqual({ kind: 'timingCostMonthly' })
  })
})
