// src/packages/content/timing-request.test.ts
// Unit suite timing-request (content): rows C4 and C8 of ticket 17.
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from './banned-phrases.ts'
import { authoredCheckedLine, staleTimingWarning, timingRejectionWords, withdrawnTimingNotice } from './index.ts'

describe('the timing request strings', () => {
  test('C4 one rejection line for each of the thirteen kinds, plus unknownCost and saveFailed', () => {
    expect(Object.keys(timingRejectionWords).toSorted()).toEqual(
      [
        'timingKindNotAllowed',
        'timingCostDaily',
        'timingCostMonthly',
        'timingAmountUnknown',
        'timingAmountZero',
        'timingDateUnknown',
        'timingRequestExists',
        'unknownTimingRequest',
        'timingInstallmentShape',
        'timingLaterNotAfter',
        'timingTotalMismatch',
        'timingAgreedMissing',
        'timingRequestAgreed',
        'costHasRequest',
        'unknownCost',
        'saveFailed',
      ].toSorted(),
    )
    for (const [name, text] of Object.entries(timingRejectionWords)) {
      expect(text.trim(), name).not.toBe('')
      const digits = name === 'timingAmountZero' ? text.replace('$0', '') : text
      expect(digits, name).not.toMatch(/\d/)
    }
  })

  test('C8 the stale, withdrawn and checked strings', () => {
    for (const text of [staleTimingWarning, withdrawnTimingNotice, authoredCheckedLine]) {
      expect(findBannedPhrases(text)).toEqual([])
    }
    expect(staleTimingWarning.replace('30', '')).not.toMatch(/\d/)
    expect(withdrawnTimingNotice).not.toMatch(/\d/)
    expect(authoredCheckedLine).not.toMatch(/\d/)
  })
})
