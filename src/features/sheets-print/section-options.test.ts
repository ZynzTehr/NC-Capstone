// Unit suite section-options: rows SO1 to SO3 and SO5 of ticket 17. Row SO4 needs the card bill session of ticket 18, which is not built.
import { describe, expect, test } from 'vite-plus/test'
import {
  apply,
  danaExampleSession,
  emptySession,
  johnExampleSession,
  type ActionRecord,
  type Session,
} from '../../domain'
import { reneeConfirmedSession } from '../../domain/fixtures'
import {
  SECTION_OPTIONS,
  START_SECTIONS,
  planWeeksNotice,
  sectionOptionsFor,
  startSectionsFor,
} from './section-options'

const values = (session: Parameters<typeof sectionOptionsFor>[0]) =>
  sectionOptionsFor(session).map((entry) => entry.value)

describe('the boxes of My week sheet', () => {
  test('SO1 no request, no Requests box', () => {
    expect(values(danaExampleSession)).toEqual([
      'balances',
      'costs',
      'firstGap',
      'returnBlock',
      'resumeCode',
      'handwriting',
      'applicationSummary',
      'balanceReturnQuestions',
      'bankingQuestions',
    ])
    expect(values(danaExampleSession)).not.toContain('requests')
  })

  test('SO2 a request adds the box after First gap and before the return values', () => {
    const list = sectionOptionsFor(reneeConfirmedSession)
    expect(list.map((entry) => entry.value)).toEqual([
      'balances',
      'costs',
      'firstGap',
      'requests',
      'returnBlock',
      'resumeCode',
      'handwriting',
      'applicationSummary',
      'balanceReturnQuestions',
      'bankingQuestions',
    ])
    expect(list[3]).toEqual({ value: 'requests', label: 'Requests and their terms' })
  })

  test('SO3 the sections that start ticked', () => {
    expect(startSectionsFor(danaExampleSession)).toEqual([
      'balances',
      'costs',
      'firstGap',
      'returnBlock',
      'resumeCode',
      'handwriting',
    ])
    // Ticket 60: a session with a request starts with the code unticked, so its sheet keeps the owner's page cap.
    expect(startSectionsFor(reneeConfirmedSession)).toEqual([
      'balances',
      'costs',
      'firstGap',
      'returnBlock',
      'handwriting',
      'requests',
    ])
  })

  test('SO5 the constants are the ones week-sheet.tsx held before the move', () => {
    expect(START_SECTIONS).toEqual(['balances', 'costs', 'firstGap', 'returnBlock', 'resumeCode', 'handwriting'])
    // Ticket 56, stage D: the names are as they were; a box may now carry the words under its title.
    expect(SECTION_OPTIONS).toEqual([
      { value: 'balances', label: 'Assets', description: 'Counted money, and the day it was counted.' },
      {
        value: 'costs',
        label: 'Costs and the calendar',
        description: 'Each day, with a line to write the real figure.',
      },
      { value: 'firstGap', label: 'First gap and payment restrictions' },
      {
        value: 'returnBlock',
        label: 'Return values, to continue on the website',
        description: 'Leave the return values off a sheet meant for a helper.',
      },
      {
        value: 'resumeCode',
        label: 'Code to continue later',
        description:
          'My words and a square, made from the same values as the return values. Leave them off a sheet meant for a helper.',
      },
      { value: 'handwriting', label: 'Handwriting space', description: 'Ruled lines for notes.' },
      {
        value: 'applicationSummary',
        label: 'Facts for an official application (money on hand, not income)',
      },
      { value: 'balanceReturnQuestions', label: 'Questions about getting my card balance back' },
      { value: 'bankingQuestions', label: 'Questions about bank accounts' },
    ])
  })

  test("SO4b a card bill request also adds the box (row SO4 needs ticket 18's Renee fixture, so Dana is used)", () => {
    const withCardBill = {
      ...danaExampleSession,
      hardshipRequest: {
        costId: 'c4',
        proposed: { kind: 'known' as const, cents: 1500 },
        unknownTerms: [],
        reportedExtras: [],
        confirmed: null,
        status: 'drafted' as const,
      },
    }
    expect(values(withCardBill)).toContain('requests')
  })

  test('SO3b a session with a record starts with the code unticked, and the box is still offered', () => {
    const record: ActionRecord = {
      id: 'a1',
      subject: 'cardBalanceReturn',
      routeId: null,
      channel: null,
      started: { reported: true, on: { kind: 'unknown' } },
      submitted: { reported: true, on: { kind: 'unknown' } },
      evidenceHeld: true,
      verificationRequested: { reported: false, on: { kind: 'unknown' } },
      response: { reported: false, on: { kind: 'unknown' } },
      issued: 'yes',
      usable: 'no',
      access: 'unavailable',
      note: null,
    }
    const withRecord: Session = { ...danaExampleSession, actionRecords: [record] }
    expect(startSectionsFor(withRecord)).not.toContain('resumeCode')
    expect(values(withRecord)).toContain('resumeCode')
    expect(startSectionsFor(danaExampleSession)).toContain('resumeCode')
    expect(startSectionsFor(danaExampleSession, true)).not.toContain('resumeCode')
  })
})

// Row EM5 of ticket 47: the notice of a calendar that prints more than six weeks.
const planOf = (start: string, lengthDays: number): Session => {
  let session = emptySession
  for (const command of [
    { type: 'setPlan', start, lengthDays },
    {
      type: 'setSnapshot',
      snapshot: {
        time: null,
        cash: { kind: 'known', cents: 1000 },
        card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
      },
    },
    {
      type: 'addCost',
      cost: {
        label: 'Food',
        amount: { kind: 'known', cents: 100 },
        schedule: { kind: 'daily', first: start, last: { kind: 'planEnd' } },
        permitted: 'cash',
        assigned: 'cash',
        kind: 'everyday',
        issuer: 'notApplicable',
      },
    },
  ] as const) {
    const result = apply(session, command)
    if (!result.ok) throw new Error(result.rejection.kind)
    session = result.session
  }
  return session
}

describe('the notice of a long calendar', () => {
  test('EM5 none for 14, 21 and 30 days', () => {
    expect(planWeeksNotice(planOf('2026-12-01', 14))).toBeNull()
    expect(planWeeksNotice(planOf('2026-12-01', 21))).toBeNull()
    expect(planWeeksNotice(planOf('2026-12-20', 30))).toBeNull()
    expect(planWeeksNotice(johnExampleSession)).toBeNull()
  })

  test('EM5 180 days says the number of weeks', () => {
    expect(planWeeksNotice(planOf('2026-12-01', 180))).toBe(
      'This plan is 180 days, so the calendar prints 26 weeks. To print fewer pages, untick Costs and the calendar.',
    )
  })

  test('the notice starts above six weeks', () => {
    // Dec 1 is a Tuesday and weeks start on Sunday: 40 days from it fill six week rows, and 41 days reach a seventh.
    expect(planWeeksNotice(planOf('2026-12-01', 40))).toBeNull()
    expect(planWeeksNotice(planOf('2026-12-01', 43))).toBe(
      'This plan is 43 days, so the calendar prints 7 weeks. To print fewer pages, untick Costs and the calendar.',
    )
  })
})
