// src/packages/content/hardship-content.test.ts
// Unit rows M1 to M14 of ticket 19. Imports inside src/packages/content/ only, with .ts extensions.
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from './banned-phrases.ts'
import * as content from './index.ts'
import {
  checkContent,
  debtOwedNote,
  hardshipTemplate,
  hardshipWordingMaxLength,
  hardshipWordingMaxLines,
  notReliefHeading,
  notReliefLines,
  register,
  staleHardshipWarning,
  unknownTermsLine,
  validateRegister,
  withdrawnHardshipNotice,
  zeroBufferLine,
} from './index.ts'
import type { HardshipRecord, Register } from './index.ts'

const CFPB_PAYMENT_DIFFICULTY =
  'https://www.consumerfinance.gov/ask-cfpb/what-should-i-do-if-i-cant-pay-my-credit-card-bills-en-1697/'
const CFPB_DEBT_COLLECTION = 'https://www.consumerfinance.gov/consumer-tools/debt-collection/'

const QUESTION_IDS = [
  'dates',
  'requiredPayments',
  'interest',
  'fees',
  'restrictions',
  'creditReporting',
  'catchUp',
  'confirmation',
] as const

const REASON_IDS = ['incomeLower', 'incomeNotStarted', 'unexpectedCost'] as const

const recordOf = (): HardshipRecord => {
  const found = register.find((entry): entry is HardshipRecord => entry.kind === 'hardshipTemplate')
  if (found === undefined) throw new Error('hardship-request record missing')
  return found
}

const SKIP_KEYS = [
  'id',
  'version',
  'checked',
  'url',
  'link',
  'links',
  'cardLink',
  'helpLinks',
  'primarySource',
  'owner',
  'kind',
  'status',
  'tier',
]

function recordTexts(value: unknown, key = ''): string[] {
  if (SKIP_KEYS.includes(key) && !Array.isArray(value) && typeof value !== 'object') return []
  if (typeof value === 'string') return SKIP_KEYS.includes(key) ? [] : [value]
  if (Array.isArray(value)) {
    if ((key === 'helpLinks' || key === 'channels') && value.every((item) => typeof item === 'string')) return []
    return value.flatMap((item) => recordTexts(item, key))
  }
  if (typeof value === 'object' && value !== null) {
    return Object.entries(value).flatMap(([childKey, child]) => recordTexts(child, childKey))
  }
  return []
}

describe('hardship-request content record (M1 to M14)', () => {
  test('M1 validateRegister finds nothing on the shipped register', () => {
    expect(validateRegister()).toEqual([])
  })

  test('M2 the record hardship-request holds the expected metadata and links in order', () => {
    const record = recordOf()
    expect(record.id).toBe('hardship-request')
    expect(record.version).toBe(1)
    expect(record.checked).toBe('2026-11-25')
    expect(record.owner).toBe('project owner')
    expect(record.withdrawn).toBe(false)
    expect(record.tier).toBe('entryOnly')
    expect(record.status).toBe('directoryEntry')
    expect(record.primarySource).toBe('cfpb-payment-difficulty')
    expect(record.applicability).toEqual({
      state: null,
      county: null,
      facility: null,
      program: 'credit card hardship request',
      channels: [],
    })
    expect(record.links).toEqual([
      { id: 'cfpb-payment-difficulty', label: 'CFPB payment difficulty guidance', url: CFPB_PAYMENT_DIFFICULTY },
      { id: 'cfpb-debt-collection', label: 'CFPB debt collection help', url: CFPB_DEBT_COLLECTION },
    ])
    expect(record.cardLink).toBe('cfpb-payment-difficulty')
    expect(record.helpLinks).toEqual(['cfpb-payment-difficulty', 'cfpb-debt-collection'])
  })

  test('M3 the two CFPB addresses match the PRD literals', () => {
    const record = recordOf()
    expect(record.links.map((link) => link.url)).toEqual([
      'https://www.consumerfinance.gov/ask-cfpb/what-should-i-do-if-i-cant-pay-my-credit-card-bills-en-1697/',
      'https://www.consumerfinance.gov/consumer-tools/debt-collection/',
    ])
  })

  test('M4 hardshipTemplate returns a ready view with identical link objects, 8 questions and 3 reasons', () => {
    const record = recordOf()
    const view = hardshipTemplate('2026-12-02')
    expect(view).not.toBeNull()
    if (view === null || !('reasons' in view)) throw new Error('expected ready view')
    expect(view).toMatchObject({ view: 'ready' })
    expect(view.head).toEqual({
      id: 'hardship-request',
      version: 1,
      checked: '2026-11-25',
      checkedLine: 'Official sources checked November 25 2026.',
    })
    expect(view.warning).toBeNull()
    expect(view.cardLink).toBe(record.links[0])
    expect(view.helpLinks).toHaveLength(2)
    expect(view.helpLinks[0]).toBe(record.links[0])
    expect(view.helpLinks[1]).toBe(record.links[1])
    expect(view.sourceIndex[0]).toBe(record.links[0])
    expect(view.sourceIndex.map((link) => link.id)).toEqual(['cfpb-payment-difficulty', 'cfpb-debt-collection'])
    expect(view.questions.map((question) => question.id)).toEqual([...QUESTION_IDS])
    expect(view.reasons.map((reason) => reason.id)).toEqual([...REASON_IDS])
  })

  test('M5 day 30 is current and day 31 adds the warning while keeping all text', () => {
    const day30 = hardshipTemplate('2026-12-25')
    const day31 = hardshipTemplate('2026-12-26')
    if (day30 === null || !('reasons' in day30)) throw new Error('expected ready view on day 30')
    if (day31 === null || !('reasons' in day31)) throw new Error('expected ready view on day 31')
    expect(day30.warning).toBeNull()
    expect(day31.warning).toBe(
      'These links and questions were last checked on November 25 2026. That is more than 30 days ago. The official pages may have changed.',
    )
    expect({ ...day31, warning: null }).toEqual(day30)
  })

  test('M6 withdrawn record returns the withdrawn view and missing record returns null', () => {
    const record = recordOf()
    const withdrawn: Register = [{ ...record, withdrawn: true }]
    for (const today of ['2026-12-02', '2026-12-26']) {
      const view = hardshipTemplate(today, withdrawn)
      expect(view).not.toBeNull()
      if (view === null || !('notice' in view)) throw new Error('expected withdrawn view')
      expect(view).toMatchObject({ view: 'withdrawn' })
      expect(view.notice).toBe(withdrawnHardshipNotice)
      expect(view.sourceIndex.map((link) => link.id)).toEqual(['cfpb-payment-difficulty', 'cfpb-debt-collection'])
      expect('questions' in view).toBe(false)
    }
    expect(hardshipTemplate('2026-12-02', [])).toBeNull()
  })

  test('M7 validateRegister reports planted faults on a hardshipTemplate record', () => {
    const base = recordOf()
    const blankQuestion: HardshipRecord = {
      ...base,
      questions: base.questions.map((q, index) => (index === 0 ? { ...q, text: '   ' } : q)),
    }
    expect(validateRegister([blankQuestion])).toEqual([{ kind: 'emptyText', id: 'hardship-request' }])

    const missingLink: HardshipRecord = { ...base, helpLinks: ['cfpb-payment-difficulty', 'nope'] }
    expect(validateRegister([missingLink])).toEqual([{ kind: 'linkMissing', id: 'hardship-request', linkId: 'nope' }])

    const badUrl: HardshipRecord = {
      ...base,
      links: [{ id: 'cfpb-payment-difficulty', label: 'Bad', url: 'http://example.test/x' }, base.links[1]!],
    }
    expect(validateRegister([badUrl])).toEqual([
      { kind: 'badUrl', id: 'hardship-request', linkId: 'cfpb-payment-difficulty' },
    ])

    expect(validateRegister([base, base])).toEqual([{ kind: 'duplicateId', id: 'hardship-request' }])
  })

  test('M8 every text string of the record holds no digit', () => {
    const texts = recordTexts(recordOf())
    expect(texts.length).toBeGreaterThan(20)
    for (const text of texts) expect(text, text).not.toMatch(/\d/)
  })

  test('M9 fixed strings match the Content table and pass the banned-phrase check', () => {
    expect(notReliefHeading).toBe('An offer is not effective relief')
    expect(notReliefLines).toEqual([
      'An offer, or my agreeing to one, changes nothing in my money picture.',
      'My money picture changes only when I report that the issuer confirmed the payment and its dates.',
      'Until then, the original minimum stays in the picture.',
    ])
    expect(debtOwedNote).toBe(
      'The lower minimum changes this payment only. The remaining card debt is still owed. A lower minimum is not forgiveness. This site does not promise free relief, a credit score result, or permission to stop paying while a request is pending.',
    )
    expect(unknownTermsLine).toBe(
      'Interest, fees and credit effects are not known. Ask the issuer to confirm later payments.',
    )
    expect(zeroBufferLine).toBe(
      'Nothing is left over at the end of this plan. A cost I have not listed would leave me short.',
    )
    expect(staleHardshipWarning).toBe(
      'These links and questions were last checked on {date}. That is more than 30 days ago. The official pages may have changed.',
    )
    expect(withdrawnHardshipNotice).toBe(
      'This request wording is closed to new use on this site. The official sources are listed below.',
    )
    for (const text of [
      notReliefHeading,
      ...notReliefLines,
      debtOwedNote,
      unknownTermsLine,
      zeroBufferLine,
      staleHardshipWarning,
      withdrawnHardshipNotice,
    ]) {
      expect(findBannedPhrases(text), text).toEqual([])
    }
    expect(debtOwedNote).toContain('still owed')
    expect(debtOwedNote).toContain('not forgiveness')
    expect(debtOwedNote.replaceAll('not forgiveness', '').toLowerCase()).not.toContain('forgiv')
  })

  test('M10 every text string of the new record passes findBannedPhrases', () => {
    for (const text of recordTexts(recordOf())) {
      expect(findBannedPhrases(text), text).toEqual([])
    }
  })

  test('M11 no text of the record says to acknowledge, answer or pay a bill', () => {
    for (const text of recordTexts(recordOf())) {
      const ids = findBannedPhrases(text).map((hit) => hit.id)
      expect(ids).not.toContain('B12')
      expect(ids).not.toContain('B13')
      expect(text.toLowerCase(), text).not.toMatch(/\b(acknowledge|admit|settle|pay off)\b/)
    }
  })

  test('M12 exports of content/index.ts include the new API and exclude hardshipTemplateRecord', () => {
    const names = Object.keys(content)
    for (const wanted of [
      'hardshipTemplate',
      'debtOwedNote',
      'notReliefLines',
      'zeroBufferLine',
      'unknownTermsLine',
      'notReliefHeading',
      'staleHardshipWarning',
      'withdrawnHardshipNotice',
      'hardshipWordingMaxLength',
      'hardshipWordingMaxLines',
    ]) {
      expect(names).toContain(wanted)
    }
    expect(names).not.toContain('hardshipTemplateRecord')
    expect(hardshipWordingMaxLength).toBe(600)
    expect(hardshipWordingMaxLines).toBe(12)
  })

  test('M13 checkContent reports hardship-request stale on 2026-12-26 and checkedAfterToday on 2026-11-20', () => {
    const stale = checkContent('2026-12-26')
    expect(stale).toEqual([
      { kind: 'stale', id: 'timing-request', checked: '2026-11-25', daysOld: 31 },
      { kind: 'stale', id: 'hardship-request', checked: '2026-11-25', daysOld: 31 },
      { kind: 'stale', id: 'card-guide', checked: '2026-11-25', daysOld: 31 },
      { kind: 'stale', id: 'jpy8', checked: '2026-11-25', daysOld: 31 },
      { kind: 'stale', id: 'release-pay', checked: '2026-11-25', daysOld: 31 },
      { kind: 'stale', id: 'assistance-worksheet', checked: '2026-11-25', daysOld: 31 },
    ])
    expect(checkContent('2026-12-25').filter((problem) => problem.kind === 'stale')).toEqual([])
    const early = checkContent('2026-11-20')
    expect(early).toHaveLength(73)
    expect(early).toContainEqual({ kind: 'checkedAfterToday', id: 'hardship-request' })
  })

  test('M14 defaultWording has three lines, stays under caps and holds no identifying details', () => {
    const wording = recordOf().defaultWording
    const lines = wording.split('\n')
    expect(lines).toHaveLength(3)
    expect(wording.length).toBeLessThan(hardshipWordingMaxLength)
    expect(lines.length).toBeLessThanOrEqual(hardshipWordingMaxLines)
    expect(wording).not.toMatch(/\d/)
    expect(wording.toLowerCase()).not.toContain('http')
  })
})
