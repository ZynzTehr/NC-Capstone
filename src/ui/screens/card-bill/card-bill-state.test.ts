// src/ui/screens/card-bill/card-bill-state.test.ts
// Unit suite card-bill-state: rows S1 to S12 and L1 of ticket 19.
import { describe, expect, test } from 'vite-plus/test'
import { hardshipTemplate } from '../../../packages/content/index'
import {
  apply,
  danaExampleSession,
  emptySession,
  hardshipQuestionIds,
  reneeDraftedSession,
  reneeExampleSession,
  type Command,
  type CostInput,
  type Session,
} from '../../../packages/domain'
import { emptySubject, type Subject } from '../../shell/memory'
import { billOf, linksFor, modeOf } from './card-bill-state'

function run(session: Session, ...commands: Command[]): Session {
  let current = session
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
    current = result.session
  }
  return current
}

const onceBill = (over: Partial<CostInput> = {}): CostInput => ({
  label: 'Bill',
  amount: { kind: 'known', cents: 4000 },
  schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-09' } },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'currentCardMinimum',
  issuer: 'original',
  ...over,
})

describe('billOf and modeOf, rows S1 to S12 of ticket 19', () => {
  test('S1 emptySession with no costId gives null bill and form mode', () => {
    const bill = billOf(emptySession, null)
    expect(bill).toBeNull()
    expect(modeOf(emptySession, bill)).toBe('form')
  })

  test('S2 reneeExampleSession with no costId picks c2 in form mode', () => {
    const bill = billOf(reneeExampleSession, null)
    expect(bill?.id).toBe('c2')
    expect(modeOf(reneeExampleSession, bill)).toBe('form')
  })

  test('S3 reneeDraftedSession picks c2 in request mode', () => {
    const bill = billOf(reneeDraftedSession, null)
    expect(bill?.id).toBe('c2')
    expect(modeOf(reneeDraftedSession, bill)).toBe('request')
  })

  test('S4 an oldDormant cost named by costId gives help mode', () => {
    const session = run(emptySession, {
      type: 'addCost',
      cost: onceBill({ label: 'Old or dormant debt', kind: 'oldDormant', issuer: 'notApplicable' }),
    })
    const bill = billOf(session, 'c1')
    expect(bill?.id).toBe('c1')
    expect(modeOf(session, bill)).toBe('help')
  })

  test('S5 an otherBill cost named by costId gives other mode', () => {
    const session = run(emptySession, {
      type: 'addCost',
      cost: onceBill({ label: 'Another bill', kind: 'otherBill', issuer: 'notApplicable' }),
    })
    const bill = billOf(session, 'c1')
    expect(bill?.id).toBe('c1')
    expect(modeOf(session, bill)).toBe('other')
  })

  test('S6 a currentCardMinimum with issuer other and no costId is chosen by rule 4 in help mode', () => {
    const session = run(emptySession, {
      type: 'addCost',
      cost: onceBill({ issuer: 'other' }),
    })
    const bill = billOf(session, null)
    expect(bill?.id).toBe('c1')
    expect(modeOf(session, bill)).toBe('help')
  })

  test('S7 an unknown costId with no other bill gives null and form mode', () => {
    const bill = billOf(emptySession, 'c9')
    expect(bill).toBeNull()
    expect(modeOf(emptySession, bill)).toBe('form')
  })

  test('S8 a costId naming Dana Food (everyday) is ignored', () => {
    const bill = billOf(danaExampleSession, 'c1')
    expect(bill).toBeNull()
    expect(modeOf(danaExampleSession, bill)).toBe('form')
  })

  test('S9 rule 1 wins over a subject costId naming another bill', () => {
    const session = run(reneeDraftedSession, {
      type: 'addCost',
      cost: onceBill({ label: 'Another bill', kind: 'otherBill', issuer: 'notApplicable' }),
    })
    const bill = billOf(session, 'c3')
    expect(bill?.id).toBe('c2')
    expect(modeOf(session, bill)).toBe('request')
  })

  test('S10 held costId stays across navigations and yields to rule 1 once a request is added', () => {
    const withOther = run(reneeExampleSession, {
      type: 'addCost',
      cost: onceBill({ label: 'Another bill', kind: 'otherBill', issuer: 'notApplicable' }),
    })
    let subject: Subject = emptySubject
    expect(subject.costId).toBeNull()
    const merge = (patch?: Partial<Subject>): Subject => {
      subject = { ...subject, ...patch }
      return subject
    }
    merge({ costId: 'c3' })
    // Navigate to routes (no costId patch), then back, forward, back: subject holds one costId.
    merge(undefined)
    expect(subject.costId).toBe('c3')
    const before = billOf(withOther, subject.costId)
    expect(before?.id).toBe('c3')
    expect(modeOf(withOther, before)).toBe('other')

    const withRequest = run(withOther, {
      type: 'addHardshipRequest',
      costId: 'c2',
      terms: {
        proposed: { kind: 'notEntered' },
        unknownTerms: [...hardshipQuestionIds],
        reportedExtras: [],
        confirmed: null,
      },
    })
    const after = billOf(withRequest, subject.costId)
    expect(after?.id).toBe('c2')
    expect(modeOf(withRequest, after)).toBe('request')
  })

  test('S11 a daily card minimum cost only is ignored by rules 2 to 4', () => {
    const session = run(
      emptySession,
      { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
      {
        type: 'addCost',
        cost: {
          label: 'Daily minimum',
          amount: { kind: 'known', cents: 1000 },
          schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
          permitted: 'cash',
          assigned: 'cash',
          kind: 'currentCardMinimum',
          issuer: 'original',
        },
      },
    )
    expect(billOf(session, null)).toBeNull()
    expect(billOf(session, 'c1')).toBeNull()
  })

  test('S12 rule 3 prefers issuer original over an earlier issuer other card minimum', () => {
    const session = run(
      emptySession,
      { type: 'addCost', cost: onceBill({ label: 'Other issuer', issuer: 'other' }) },
      { type: 'addCost', cost: onceBill({ label: 'Original issuer', issuer: 'original' }) },
    )
    const bill = billOf(session, null)
    expect(bill?.id).toBe('c2')
    expect(modeOf(session, bill)).toBe('form')
  })
})

describe('linksFor, row L1 of ticket 19', () => {
  test('L1 returns the exact register link objects for request and help and empty for form and other', () => {
    const view = hardshipTemplate('2026-12-02')
    if (view === null || !('reasons' in view)) throw new Error('expected ready hardship view')
    const requestLinks = linksFor('request', view)
    expect(requestLinks).toHaveLength(1)
    expect(requestLinks[0]).toBe(view.cardLink)

    const helpLinks = linksFor('help', view)
    expect(helpLinks).toBe(view.helpLinks)
    expect(helpLinks).toHaveLength(2)
    expect(helpLinks[0]).toBe(view.helpLinks[0])
    expect(helpLinks[1]).toBe(view.helpLinks[1])

    expect(linksFor('form', view)).toEqual([])
    expect(linksFor('other', view)).toEqual([])
  })
})
