// Unit suite request-form: rows F1 to F26 and Q1 to Q3 of ticket 17. Expected values are literals from the ticket.
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from '../../../packages/content/banned-phrases'
import { timingRejectionWords, timingTemplate, type ReadyTimingTemplate } from '../../../packages/content/index'
import {
  apply,
  danaAgreed37Session,
  danaAsked37Session,
  danaExampleSession,
  danaMovedAllSession,
  danaPartAgreed20Session,
  emptySession,
  forecast,
  toForecastInput,
  type Command,
  type CostInput,
  type Rejection,
  type Session,
} from '../../../packages/domain'
import type { Memory } from '../../shell/memory'
import { emptySubject } from '../../shell/memory'
import type { RequestDraftSlot } from '../../shell/request-slot'
import type { MoneyDraft } from '../../parts/field-values'
import {
  draftOfSession,
  emptyTerms,
  installmentsOf,
  rejectionMessage,
  removeRequest,
  requestCanShow,
  requestErrors,
  requestRejectionError,
  requestState,
  setShape,
  startingDraft,
  submitRequest,
  termsErrors,
  termsLocked,
  wordingOf,
  type RequestDraft,
  type TermsDraft,
} from './request-form'

const ready = (today: string): ReadyTimingTemplate => {
  const view = timingTemplate(today)
  if (view === null || !('roles' in view)) throw new Error('not ready')
  return view
}
const SUGGESTED = ready('2026-12-02').wording
const typed = (text: string): MoneyDraft => ({ text, choice: 'typed' })
const original = { on: '2026-12-05', cents: 6000 }
const later12 = { kind: 'other', date: '2026-12-15' } as const
const split = (first: string, later: TermsDraft['later'] = later12): TermsDraft => ({
  shape: 'split',
  first: typed(first),
  later,
})
const H1_TEXT =
  'Hello. I am asking about the $60 I planned to pay on Sat Dec 5, 2026. Could I pay $23 on Sat Dec 5, 2026 and the remaining $37 on Tue Dec 15, 2026? The total stays the same. Thank you.'

const run = (session: Session, ...commands: Command[]): Session => {
  let current = session
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
    current = result.session
  }
  return current
}
const costInput = (over: Partial<CostInput>): CostInput => ({
  label: 'Lunch',
  amount: { kind: 'known', cents: 600 },
  schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-05' } },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'voluntaryHousehold',
  issuer: 'notApplicable',
  ...over,
})
const withCost = (over: Partial<CostInput>): Session =>
  run(danaExampleSession, { type: 'addCost', cost: costInput(over) })

const rejectionOf = (session: Session): Rejection | null => {
  const state = requestState(session, 'c5')
  return state !== null && state.kind === 'refused' ? state.rejection : null
}
const memory = (session: Session, costId: string | null): Memory => ({
  subject: { ...emptySubject, costId },
  session,
})
const laterOf = (later: TermsDraft['later']) => termsErrors(split('23', later), original, 'proposed')
const fieldOf = (rejection: Rejection, origin: 'terms' | 'agreed' | 'status') =>
  requestRejectionError(rejection, origin).field
const draftWith = (over: Partial<RequestDraft>): RequestDraft => ({
  ...draftOfSession(danaExampleSession, 'c4'),
  ...over,
})
const asked37Draft = (over: Partial<RequestDraft> = {}): RequestDraft => ({
  ...draftOfSession(danaExampleSession, 'c4'),
  role: 'family',
  terms: split('23'),
  ...over,
})
const accepted = (draft: RequestDraft, session: Session, mode: 'print' | 'save' = 'print') => {
  const result = submitRequest(draft, session, mode)
  if (!result.ok) throw new Error(`not ok: ${JSON.stringify(result.errors)}`)
  return result
}
const endCents = (session: Session, day: number): number | null => {
  const input = toForecastInput(session)
  if (input === null) throw new Error('no input')
  const entry = forecast(input).days.find((candidate) => candidate.day === day)
  return entry !== undefined && entry.combined.kind !== 'unavailable' && entry.combined.kind !== 'none'
    ? entry.combined.cents
    : null
}
const messages = (errors: { field: string; message: string }[]): string[] => errors.map((error) => error.message)

describe('which request a cost can have', () => {
  test('F1 the form state of c4, with and without a request', () => {
    for (const session of [danaExampleSession, danaAsked37Session]) {
      const state = requestState(session, 'c4')
      expect(state?.kind).toBe('form')
      expect(state !== null && state.kind === 'form' ? state.original : null).toEqual(original)
    }
  })

  test('F2 an everyday cost, an unknown cost, a court-ordered cost and an uncertain cost give null', () => {
    expect(requestState(danaExampleSession, 'c3')).toBeNull()
    expect(requestState(danaExampleSession, 'c99')).toBeNull()
    const court = run(danaExampleSession, { type: 'addCost', cost: costInput({ label: 'Fine', kind: 'courtOrdered' }) })
    expect(requestState(court, 'c5')).toBeNull()
    const unsure = run(danaExampleSession, { type: 'addCost', cost: costInput({ label: 'Fine', kind: 'uncertain' }) })
    expect(requestState(unsure, 'c5')).toBeNull()
  })

  test('F3 a daily cost, an unknown amount, a zero amount and an unknown day are refused', () => {
    expect(
      rejectionOf(withCost({ schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } } })),
    ).toEqual({ kind: 'timingCostDaily' })
    expect(rejectionOf(withCost({ amount: { kind: 'unknown' } }))).toEqual({ kind: 'timingAmountUnknown' })
    expect(rejectionOf(withCost({ amount: { kind: 'known', cents: 0 } }))).toEqual({
      kind: 'amountInvalid',
      field: 'amount',
    })
    expect(rejectionOf(withCost({ schedule: { kind: 'once', on: { kind: 'unknown' } } }))).toEqual({
      kind: 'timingDateUnknown',
    })
  })

  test('F4 requestCanShow', () => {
    expect(requestCanShow(memory(danaExampleSession, 'c4'))).toBe(true)
    expect(requestCanShow(memory(danaExampleSession, null))).toBe(false)
    expect(requestCanShow(memory(danaExampleSession, 'c3'))).toBe(false)
    expect(requestCanShow(memory(danaExampleSession, 'c99'))).toBe(false)
    expect(requestCanShow(memory({ ...danaExampleSession, plan: null }, 'c4'))).toBe(false)
  })
})

describe('the draft', () => {
  test('F5 a draft with no request', () => {
    expect(draftOfSession(danaExampleSession, 'c4')).toEqual({
      costId: 'c4',
      role: null,
      terms: emptyTerms(),
      wording: { edited: false, text: '' },
      answer: 'drafted',
      agreed: emptyTerms(),
    })
  })

  test('F6 a draft of the asked $37 request', () => {
    const draft = draftOfSession(danaAsked37Session, 'c4')
    expect(draft.terms).toEqual({ shape: 'split', first: { text: '$23', choice: 'typed' }, later: later12 })
    expect(draft.answer).toBe('asked')
    expect(draft.agreed).toEqual(emptyTerms())
  })

  test('F7 a moved-all request and a part-agreed request', () => {
    const moved = draftOfSession(danaMovedAllSession, 'c4')
    expect(moved.terms).toEqual({ shape: 'moveAll', first: { text: '', choice: 'typed' }, later: later12 })
    expect(moved.answer).toBe('agreedInFull')
    const part = draftOfSession(danaPartAgreed20Session, 'c4')
    expect(part.terms).toEqual({ shape: 'split', first: { text: '$23', choice: 'typed' }, later: later12 })
    expect(part.agreed).toEqual({ shape: 'split', first: { text: '$40', choice: 'typed' }, later: later12 })
    expect(part.answer).toBe('agreedInPart')
  })

  test('F7 a later day inside the plan is a picked day', () => {
    const inside = run(danaAsked37Session, {
      type: 'editTimingRequest',
      costId: 'c4',
      proposed: [
        { on: '2026-12-05', cents: 2300 },
        { on: '2026-12-10', cents: 3700 },
      ],
    })
    expect(draftOfSession(inside, 'c4').terms.later).toEqual({ kind: 'day', date: '2026-12-10' })
  })

  test('F8 the starting draft from a held slot', () => {
    expect(startingDraft(danaExampleSession, 'c4', null)).toEqual(draftOfSession(danaExampleSession, 'c4'))
    const own: RequestDraftSlot = { draft: asked37Draft(), session: danaExampleSession }
    expect(startingDraft(danaExampleSession, 'c4', own)).toBe(own.draft)
    const other: RequestDraftSlot = {
      draft: asked37Draft({ role: 'friend', wording: { edited: true, text: 'Mine' } }),
      session: danaAsked37Session,
    }
    const resumed = startingDraft(danaExampleSession, 'c4', other)
    expect(resumed).toEqual({
      ...draftOfSession(danaExampleSession, 'c4'),
      role: 'friend',
      wording: { edited: true, text: 'Mine' },
    })
  })
})

describe('terms', () => {
  test('F9 the installments of a draft', () => {
    expect(installmentsOf(split('23'), original)).toEqual([
      { on: '2026-12-05', cents: 2300 },
      { on: '2026-12-15', cents: 3700 },
    ])
    expect(installmentsOf(split('40.50'), original)).toEqual([
      { on: '2026-12-05', cents: 4050 },
      { on: '2026-12-15', cents: 1950 },
    ])
    expect(installmentsOf({ shape: 'moveAll', first: typed(''), later: later12 }, original)).toEqual([
      { on: '2026-12-15', cents: 6000 },
    ])
  })

  test('F10 empty terms ask for the shape', () => {
    expect(termsErrors(emptyTerms(), original, 'proposed')).toEqual([
      { field: 'req:shape', message: 'Choose how I would pay.' },
    ])
    expect(termsErrors(emptyTerms(), original, 'agreed')).toEqual([
      { field: 'req:agreed:shape', message: 'Choose what they agreed to.' },
    ])
  })

  test('F11 a blank part and no day', () => {
    expect(termsErrors({ shape: 'split', first: typed(''), later: { kind: 'none' } }, original, 'proposed')).toEqual([
      { field: 'req:first', message: 'Enter the part I can pay on the original day.' },
      { field: 'req:later', message: 'Choose the day.' },
    ])
  })

  test('F12 amounts that cannot be read, and amounts out of range', () => {
    const cases: [string, string][] = [
      ['abc', 'Enter an amount in dollars, such as 12 or 12.50.'],
      ['-5', 'Enter an amount of $0 or more.'],
      ['1.234', 'Use no more than two digits after the point.'],
      ['1000000', 'Enter an amount up to $999,999.99.'],
      ['0', 'Enter an amount above $0 and below the original amount.'],
      ['60', 'Enter an amount above $0 and below the original amount.'],
    ]
    for (const [text, message] of cases) {
      const errors = termsErrors(split(text), original, 'proposed')
      expect(errors).toEqual([{ field: 'req:first', message }])
      if (text.length > 2) expect(errors[0]?.message).not.toContain(text)
    }
  })

  test('F13 the two edges of a valid part', () => {
    expect(termsErrors(split('59.99'), original, 'proposed')).toEqual([])
    expect(termsErrors(split('0.01'), original, 'proposed')).toEqual([])
  })

  test('F14 the later day', () => {
    expect(laterOf({ kind: 'other', date: '' })).toEqual([{ field: 'req:later', message: 'Enter the date.' }])
    expect(laterOf({ kind: 'other', date: '2026-02-30' })).toEqual([
      { field: 'req:later', message: 'Enter a real date.' },
    ])
    expect(laterOf({ kind: 'other', date: '2026-12-05' })).toEqual([
      { field: 'req:later', message: 'Choose a day after the original day.' },
    ])
    expect(laterOf({ kind: 'day', date: '2026-12-04' })).toEqual([
      { field: 'req:later', message: 'Choose a day after the original day.' },
    ])
  })

  test('F15 the amount is not read for a full move', () => {
    expect(termsErrors({ shape: 'moveAll', first: typed('abc'), later: later12 }, original, 'proposed')).toEqual([])
  })

  test('F19 an agreed part that is blank', () => {
    expect(termsErrors({ shape: 'split', first: typed(''), later: later12 }, original, 'agreed')).toEqual([
      { field: 'req:agreed:first', message: 'Enter the part they agreed to on the original day.' },
    ])
  })

  test('setShape clears the amount and keeps the day', () => {
    const changed = setShape(split('23'), 'moveAll')
    expect(changed).toEqual({ shape: 'moveAll', first: typed(''), later: later12 })
  })
})

describe('wording', () => {
  test('F16 the wording of a draft', () => {
    const proposed = installmentsOf(split('37'), original)
    const draft = asked37Draft({ terms: split('23') })
    const ok = installmentsOf(draft.terms, original)
    expect(proposed).not.toBeNull()
    expect(wordingOf(draft, original, ok, SUGGESTED)).toBe(H1_TEXT)
    expect(wordingOf(draft, original, null, SUGGESTED)).toBe('')
    expect(wordingOf({ ...draft, wording: { edited: true, text: 'Mine' } }, original, ok, SUGGESTED)).toBe('Mine')
    expect(wordingOf({ ...draft, wording: { edited: true, text: '' } }, original, ok, SUGGESTED)).toBe('')
  })
})

describe('checks before a save', () => {
  test('F17 print needs a role and a shape, save needs only the shape', () => {
    const draft = draftOfSession(danaExampleSession, 'c4')
    expect(requestErrors(draft, danaExampleSession, 'print')).toEqual([
      { field: 'req:role', message: 'Choose who I am asking.' },
      { field: 'req:shape', message: 'Choose how I would pay.' },
    ])
    expect(requestErrors(draft, danaExampleSession, 'save')).toEqual([
      { field: 'req:shape', message: 'Choose how I would pay.' },
    ])
  })

  test('F18 a blank edited wording, and an agreed part with no shape', () => {
    const blankWords = asked37Draft({ wording: { edited: true, text: '   ' } })
    expect(requestErrors(blankWords, danaExampleSession, 'print')).toEqual([
      { field: 'req:wording', message: 'Write what I want to say, or use the suggested wording again.' },
    ])
    const noAgreed = asked37Draft({ answer: 'agreedInPart', agreed: emptyTerms() })
    expect(requestErrors(noAgreed, danaExampleSession, 'print')).toEqual([
      { field: 'req:agreed:shape', message: 'Choose what they agreed to.' },
    ])
  })

  test('a cost that cannot have a request gives one error on the answer', () => {
    expect(requestErrors(asked37Draft({ costId: 'c3' }), danaExampleSession, 'print')).toEqual([
      { field: 'req:answer', message: timingRejectionWords.unknownCost },
    ])
    const daily = withCost({ schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } } })
    expect(requestErrors(asked37Draft({ costId: 'c5' }), daily, 'print')).toEqual([
      { field: 'req:answer', message: timingRejectionWords.timingCostDaily },
    ])
  })
})

describe('what a save sends', () => {
  test('F20 a new request is added as drafted', () => {
    const result = accepted(asked37Draft(), danaExampleSession)
    expect(result.commands).toEqual([
      {
        type: 'addTimingRequest',
        costId: 'c4',
        proposed: [
          { on: '2026-12-05', cents: 2300 },
          { on: '2026-12-15', cents: 3700 },
        ],
      },
    ])
    const [request] = result.session.timingRequests
    expect(request?.status).toBe('drafted')
    expect(request?.agreedInPart).toBeNull()
    expect(request?.proposed).toEqual([
      { on: '2026-12-05', cents: 2300 },
      { on: '2026-12-15', cents: 3700 },
    ])
  })

  test('F21 asked, agreed in full and refused', () => {
    const asked = accepted(asked37Draft({ answer: 'asked' }), danaExampleSession)
    expect(asked.commands.map((command) => command.type)).toEqual(['addTimingRequest', 'setTimingStatus'])
    expect(asked.commands[1]).toEqual({ type: 'setTimingStatus', costId: 'c4', status: 'asked' })
    const agreed = accepted(asked37Draft({ answer: 'agreedInFull' }), danaExampleSession)
    expect(agreed.commands[1]).toEqual({ type: 'setTimingStatus', costId: 'c4', status: 'agreedInFull' })
    expect(toForecastInput(agreed.session)?.effectiveInstallments).toEqual([
      {
        costId: 'c4',
        installments: [
          { on: '2026-12-05', cents: 2300 },
          { on: '2026-12-15', cents: 3700 },
        ],
      },
    ])
    expect(endCents(agreed.session, 7)).toBe(7000)
    expect(endCents(agreed.session, 14)).toBe(0)
    const refused = accepted(asked37Draft({ answer: 'refused' }), danaExampleSession)
    expect(refused.commands[1]).toEqual({ type: 'setTimingStatus', costId: 'c4', status: 'refused' })
    expect(endCents(refused.session, 7)).toBe(3300)
    expect(endCents(refused.session, 14)).toBe(-3700)
    expect(
      forecast(
        toForecastInput(refused.session) ??
          (() => {
            throw new Error('none')
          })(),
      ).firstShortDay,
    ).toEqual({
      day: 11,
      date: '2026-12-11',
      cents: -700,
    })
  })

  test('F22 an agreed part, sent twice', () => {
    const draft: RequestDraft = {
      ...draftOfSession(danaAsked37Session, 'c4'),
      role: 'family',
      answer: 'agreedInPart',
      agreed: split('40'),
    }
    const first = accepted(draft, danaAsked37Session)
    expect(first.commands).toEqual([
      {
        type: 'setTimingAgreedInPart',
        costId: 'c4',
        agreed: [
          { on: '2026-12-05', cents: 4000 },
          { on: '2026-12-15', cents: 2000 },
        ],
      },
    ])
    expect(first.session.timingRequests[0]?.proposed).toEqual([
      { on: '2026-12-05', cents: 2300 },
      { on: '2026-12-15', cents: 3700 },
    ])
    expect(endCents(first.session, 7)).toBe(5300)
    expect(endCents(first.session, 14)).toBe(-1700)
    const again = accepted(draft, first.session)
    expect(again.commands).toEqual([])
    expect(again.session).toBe(first.session)
  })

  test('F23 a change of terms after an agreement sets the status first', () => {
    const changed: TermsDraft = split('30')
    const refused = accepted(
      { ...draftOfSession(danaAgreed37Session, 'c4'), role: 'family', answer: 'refused', terms: changed },
      danaAgreed37Session,
    )
    expect(refused.commands).toEqual([
      { type: 'setTimingStatus', costId: 'c4', status: 'refused' },
      {
        type: 'editTimingRequest',
        costId: 'c4',
        proposed: [
          { on: '2026-12-05', cents: 3000 },
          { on: '2026-12-15', cents: 3000 },
        ],
      },
    ])
    const part = accepted(
      {
        ...draftOfSession(danaAgreed37Session, 'c4'),
        role: 'family',
        answer: 'agreedInPart',
        terms: changed,
        agreed: split('40'),
      },
      danaAgreed37Session,
    )
    expect(part.commands.map((command) => command.type)).toEqual([
      'setTimingStatus',
      'editTimingRequest',
      'setTimingAgreedInPart',
    ])
    expect(part.commands[0]).toEqual({ type: 'setTimingStatus', costId: 'c4', status: 'drafted' })
  })

  test('F24 agreed terms are locked, and a request can be removed', () => {
    const draft = draftOfSession(danaAgreed37Session, 'c4')
    expect(termsLocked(draft, danaAgreed37Session)).toBe(true)
    expect(termsLocked({ ...draft, answer: 'refused' }, danaAgreed37Session)).toBe(false)
    expect(requestErrors({ ...draft, role: 'family', terms: emptyTerms() }, danaAgreed37Session, 'print')).toEqual([])
    const same = accepted({ ...draft, terms: emptyTerms() }, danaAgreed37Session, 'save')
    expect(same.commands).toEqual([])
    expect(same.session).toBe(danaAgreed37Session)
    const removed = removeRequest(danaAgreed37Session, 'c4')
    expect(removed.ok).toBe(true)
    if (!removed.ok) return
    expect(removed.commands).toEqual([{ type: 'removeTimingRequest', costId: 'c4' }])
    expect(removed.session.timingRequests).toEqual([])
    expect(endCents(removed.session, 14)).toBe(-3700)
    const none = removeRequest(danaExampleSession, 'c4')
    expect(none.ok && none.commands).toEqual([])
    expect(none.ok && none.session).toBe(danaExampleSession)
  })

  test('save mode needs no role and no wording', () => {
    const result = accepted(
      asked37Draft({ role: null, wording: { edited: true, text: '' } }),
      danaExampleSession,
      'save',
    )
    expect(result.session.timingRequests).toHaveLength(1)
  })

  test('a draft for a session with no plan gives errors and nothing is built', () => {
    const result = submitRequest(asked37Draft(), emptySession, 'print')
    expect(result.ok).toBe(false)
  })
})

describe('messages', () => {
  test('F25 no message of the form is banned', () => {
    const drafts = [
      draftWith({}),
      asked37Draft({ wording: { edited: true, text: ' ' } }),
      asked37Draft({ answer: 'agreedInPart', agreed: emptyTerms() }),
      draftWith({ terms: { shape: 'split', first: typed(''), later: { kind: 'none' } } }),
    ]
    const found = [
      ...drafts.flatMap((draft) => messages(requestErrors(draft, danaExampleSession, 'print'))),
      ...['abc', '-5', '1.234', '1000000', '0', '60'].flatMap((text) =>
        messages(termsErrors(split(text), original, 'proposed')),
      ),
      ...Object.values(timingRejectionWords),
    ]
    expect(found.length).toBeGreaterThan(10)
    for (const text of found) expect(findBannedPhrases(text)).toEqual([])
  })

  test('F26 no message holds what was typed or the label of the cost', () => {
    const labelled = run(danaExampleSession, {
      type: 'editCost',
      id: 'c4',
      cost: costInput({ label: 'SEED-LABEL-KQ7', amount: { kind: 'known', cents: 6000 } }),
    })
    const errors = termsErrors(split('731.19x'), original, 'proposed')
    expect(errors).toHaveLength(1)
    const text = [
      ...messages(errors),
      ...messages(requestErrors(asked37Draft({ terms: split('731.19x') }), labelled, 'print')),
    ]
    for (const line of text) {
      expect(line).not.toContain('731.19')
      expect(line).not.toContain('SEED-LABEL-KQ7')
    }
  })
})

describe('rejections', () => {
  const OF_TICKET_16: [Rejection, keyof typeof timingRejectionWords][] = [
    [{ kind: 'timingKindNotAllowed' }, 'timingKindNotAllowed'],
    [{ kind: 'timingCostDaily' }, 'timingCostDaily'],
    [{ kind: 'timingAmountUnknown' }, 'timingAmountUnknown'],
    [{ kind: 'timingDateUnknown' }, 'timingDateUnknown'],
    [{ kind: 'timingRequestExists' }, 'timingRequestExists'],
    [{ kind: 'unknownTimingRequest' }, 'unknownTimingRequest'],
    [{ kind: 'timingInstallmentShape' }, 'timingInstallmentShape'],
    [{ kind: 'timingLaterNotAfter' }, 'timingLaterNotAfter'],
    [{ kind: 'timingTotalMismatch' }, 'timingTotalMismatch'],
    [{ kind: 'timingAgreedMissing' }, 'timingAgreedMissing'],
    [{ kind: 'timingRequestAgreed' }, 'timingRequestAgreed'],
    [{ kind: 'costHasRequest' }, 'costHasRequest'],
  ]
  const LITERALS: Record<string, string> = {
    timingKindNotAllowed: 'This payment cannot be moved or split here. Its date and amount stay as they are.',
    timingCostDaily:
      'This cost repeats every day, so it cannot be moved or split here. Its dates and amount stay as they are.',
    timingAmountUnknown: 'The amount of this payment is not known yet. Enter the amount first, then come back to ask.',
    timingDateUnknown: 'This payment has no date yet. Choose its day first, then come back to ask.',
    timingRequestExists: 'This payment already has a request. Open it to change it.',
    unknownTimingRequest: 'There is no request for this payment.',
    timingInstallmentShape: 'Ask to pay all of it on one later day, or part now and the rest on one later day.',
    timingLaterNotAfter: 'Choose a day after the original day.',
    timingTotalMismatch: 'The parts must add up to the original amount.',
    timingAgreedMissing: 'Say what they agreed to first.',
    timingRequestAgreed: 'These terms were agreed. Choose another answer first, then change them.',
    costHasRequest: 'This cost has a request. Remove the request first to change its amount, day or kind.',
  }

  test('Q1 each rejection of ticket 16 has its own line', () => {
    expect(OF_TICKET_16).toHaveLength(12)
    for (const [rejection, name] of OF_TICKET_16) expect(rejectionMessage(rejection)).toBe(LITERALS[name])
    expect(rejectionMessage({ kind: 'amountInvalid', field: 'amount' })).toBe(
      'The amount of this payment is $0, so there is nothing to move or split.',
    )
    expect(rejectionMessage({ kind: 'dateInvalid', field: 'on' })).toBe('Enter a real date.')
    expect(rejectionMessage({ kind: 'labelEmpty' })).toBe('This could not be saved. Check the form and try again.')
  })

  test('Q2 the field of a rejection from the terms', () => {
    const kinds: Rejection[] = [
      { kind: 'timingInstallmentShape' },
      { kind: 'timingLaterNotAfter' },
      { kind: 'timingTotalMismatch' },
      { kind: 'dateInvalid', field: 'on' },
      { kind: 'amountInvalid', field: 'amount' },
      { kind: 'timingRequestAgreed' },
    ]
    expect(kinds.map((kind) => fieldOf(kind, 'terms'))).toEqual([
      'req:shape',
      'req:later',
      'req:later',
      'req:later',
      'req:first',
      'req:answer',
    ])
    expect(requestRejectionError({ kind: 'timingTotalMismatch' }, 'terms').message).toBe(
      'The parts must add up to the original amount.',
    )
  })

  test('Q3 the field of a rejection from the agreed terms and from the status', () => {
    const kinds: Rejection[] = [
      { kind: 'timingInstallmentShape' },
      { kind: 'timingLaterNotAfter' },
      { kind: 'timingTotalMismatch' },
      { kind: 'dateInvalid', field: 'on' },
      { kind: 'amountInvalid', field: 'amount' },
      { kind: 'timingRequestAgreed' },
    ]
    expect(kinds.map((kind) => requestRejectionError(kind, 'agreed').field)).toEqual([
      'req:agreed:shape',
      'req:agreed:later',
      'req:agreed:later',
      'req:agreed:later',
      'req:agreed:first',
      'req:answer',
    ])
    expect(requestRejectionError({ kind: 'timingAgreedMissing' }, 'status').field).toBe('req:answer')
  })
})
