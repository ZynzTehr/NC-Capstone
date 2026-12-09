// src/packages/content/timing-request.test.ts
// Unit suite timing-request (content): rows C4 and C8 of ticket 17.
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from './banned-phrases.ts'
import {
  authoredCheckedLine,
  staleTimingWarning,
  timingRejectionWords,
  timingRequestWords,
  withdrawnTimingNotice,
} from './index.ts'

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

  // Review-24 F4 and F6, the owner's answer of 2026-12-08 ("i agree with you"). Each row pins one string as a literal.
  test('RW1 the printed request closes by pointing at the website and the person choosing the answer', () => {
    expect(timingRequestWords.sheetClosing).toBe(
      'Nothing changes until someone agrees. When they answer, open this request on the website and choose their answer.',
    )
  })

  test('RW2 the answer that is not the one asked for says something different, on the screen and on paper', () => {
    expect(timingRequestWords.sheetAnswers).toEqual([
      'They agreed to what I asked',
      'They agreed to something different',
      'They said no',
      'No answer yet',
    ])
  })

  test('RW3 the hint under the answers', () => {
    expect(timingRequestWords.answerHint).toBe(
      'Until they answer, your plan keeps the original terms. An agreed change still leaves the money owed.',
    )
  })

  test('RW4 no new string is banned, and none says part of it or pending', () => {
    const strings = [timingRequestWords.sheetClosing, timingRequestWords.answerHint, ...timingRequestWords.sheetAnswers]
    for (const text of strings) {
      expect(findBannedPhrases(text), text).toEqual([])
      expect(text, text).not.toMatch(/\bpart of it\b|\bpending\b|\bAGREED IN PART\b/i)
    }
  })
})
