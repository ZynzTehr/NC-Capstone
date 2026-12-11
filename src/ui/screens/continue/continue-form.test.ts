// Unit suite continue-form: rows U1 to U16 and R1 to R13 of ticket 27, including the card bill request rows (U4, U5, R7
// and the card bill parts of U7, U9, U10, U11 and R12). Expected values are literals from the ticket rows and the PRD tables.
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from '../../../packages/content/banned-phrases'
import {
  apply,
  danaExampleSession,
  emptySession,
  replayReturnValues,
  type PastOccurrence,
  type ReturnError,
  type Session,
} from '../../../packages/domain'
import { weekSheetFigures } from '../../../packages/sheets/index'
import { blankBank, newCostDraft, parseMessage, type CostDraft } from '../enter/entry-form'
import { newRecordDraft } from '../record/record-form'
import { recordWords } from '../record/record-words'
import { continueWords } from './continue-words'
import {
  answerError,
  answerKey,
  changeCostRow,
  commandsFor,
  continueErrors,
  eligibleHardship,
  eligibleOwed,
  eligibleTiming,
  mapReturnErrors,
  newActionBlock,
  newContinueDraft,
  newExtraRow,
  newHardshipBlock,
  newTimingBlock,
  nextKey,
  rebuild,
  questionsWithoutRequest,
  removeCostRow,
  repeatedNames,
  returnValuesOf,
  setContinueLength,
  setContinuePlan,
  type ContinueDraft,
  type HardshipBlock,
  type PastAnswerDraft,
} from './continue-form'

const MINUS = '−'
const money = (text: string) => ({ text, choice: 'typed' as const })
const day = (n: number) => ({ kind: 'day' as const, date: `2026-12-${String(n).padStart(2, '0')}` })

function food(patch: Partial<CostDraft> = {}): CostDraft {
  return {
    ...newCostDraft('newc1'),
    label: 'Food',
    amount: money('6'),
    when: 'daily',
    first: day(8),
    last: { kind: 'planEnd' },
    permitted: 'either',
    ...patch,
  }
}
function bus(patch: Partial<CostDraft> = {}): CostDraft {
  return {
    ...newCostDraft('newc2'),
    label: 'Bus',
    amount: money('4'),
    when: 'daily',
    first: day(8),
    last: { kind: 'planEnd' },
    permitted: 'cash',
    ...patch,
  }
}
function family(patch: Partial<CostDraft> = {}): CostDraft {
  return {
    ...newCostDraft('newc3'),
    label: 'Family contribution',
    amount: money('60'),
    when: 'once',
    on: day(5),
    permitted: 'cash',
    kind: 'voluntaryHousehold',
    ...patch,
  }
}

/** Row E1: Dana, agreed $37, Day 7 end. */
function e1(): ContinueDraft {
  return {
    ...newContinueDraft(),
    start: '2026-12-01',
    asOf: day(7),
    cash: money('32'),
    card: money('38'),
    cardAccess: 'available',
    incomes: [
      {
        source: 'job',
        repeats: 'once',
        expectedOn: { kind: 'other', date: '2026-12-15' },
        amount: { text: '', choice: 'unknown' },
        usableOn: { kind: 'unknown' },
        method: 'unknown',
        confirmed: 'no',
      },
    ],
    costs: [food(), bus(), family()],
    timing: [
      {
        ...newTimingBlock('t1'),
        costKey: 'newc3',
        status: 'agreedInFull',
        shape: 'split',
        first: money('23'),
        later: { kind: 'other', date: '2026-12-15' },
        paid: [true, false],
      },
    ],
  }
}

const renee = (over: Partial<ContinueDraft>, essentialsFirst: number): ContinueDraft => ({
  ...newContinueDraft(),
  start: '2026-12-01',
  asOf: day(1),
  cash: money('150'),
  card: { text: '', choice: 'noCard' },
  costs: [
    {
      ...newCostDraft('newc1'),
      label: 'Essentials',
      amount: money('10'),
      when: 'daily',
      first: day(essentialsFirst),
      permitted: 'cash',
    },
    {
      ...newCostDraft('newc2'),
      label: 'Credit card minimum',
      amount: money('40'),
      when: 'once',
      on: day(9),
      permitted: 'cash',
      kind: 'currentCardMinimum',
      issuer: 'original',
    },
  ],
  ...over,
})

const figures = (draft: ContinueDraft) => {
  const result = rebuild(draft)
  if (!result.ok) throw new Error('not rebuilt: ' + JSON.stringify(result.errors))
  const { replay } = result
  if (!replay.result.ok) throw new Error('replay not ok')
  const found = weekSheetFigures(replay.result.session)
  if (found === null) throw new Error('no figures')
  return { result, session: replay.result.session, figures: found }
}

describe('the draft', () => {
  test('U1 a new draft is the literal of the contract', () => {
    expect(newContinueDraft()).toEqual({
      start: '',
      lengthDays: 14,
      lengthText: '14',
      asOf: { kind: 'none' },
      cash: { text: '', choice: 'typed' },
      card: { text: '', choice: 'typed' },
      cardAccess: null,
      bank: blankBank(),
      withdrawals: [],
      incomes: [],
      costs: [],
      stillOwed: [],
      timing: [],
      hardship: null,
      actions: [],
    })
  })

  test('U12 nextKey', () => {
    expect(nextKey('t', [])).toBe('t1')
    expect(nextKey('t', ['t1', 't3'])).toBe('t4')
    expect(nextKey('t', ['t2', 'x9'])).toBe('t3')
  })

  test('U9 setContinuePlan clears a pick outside the new plan and keeps a typed date', () => {
    const draft: ContinueDraft = {
      ...newContinueDraft(),
      start: '2026-12-01',
      asOf: day(9),
      costs: [{ ...food(), on: { kind: 'other', date: '2026-12-30' }, first: day(9) }],
    }
    const moved = setContinuePlan(draft, '2026-12-20', 14)
    expect(moved.asOf).toEqual({ kind: 'none' })
    expect(moved.costs[0]?.first).toEqual({ kind: 'none' })
    expect(moved.costs[0]?.on).toEqual({ kind: 'other', date: '2026-12-30' })
    const long = setContinuePlan({ ...moved, asOf: { kind: 'day', date: '2026-12-17' } }, '2026-12-01', 21)
    expect(long.asOf).toEqual({ kind: 'day', date: '2026-12-17' })
    expect(setContinuePlan(long, '2026-12-01', 14).asOf).toEqual({ kind: 'none' })

    const withHardship: ContinueDraft = {
      ...renee({}, 1),
      hardship: {
        ...newHardshipBlock(),
        costKey: 'newc2',
        status: 'confirmedEffective',
        proposed: money('15'),
        confirmedPayment: money('15'),
        confirmedFrom: day(9),
        confirmedThrough: { kind: 'other', date: '2026-12-25' },
        confirmedOn: { kind: 'unknown' },
        extras: [{ key: 'x1', amount: money('5'), on: day(12) }],
      },
    }
    const shifted = setContinuePlan(withHardship, '2026-12-20', 14)
    expect(shifted.hardship?.confirmedFrom).toEqual({ kind: 'none' })
    expect(shifted.hardship?.confirmedThrough).toEqual({ kind: 'other', date: '2026-12-25' })
    expect(shifted.hardship?.confirmedOn).toEqual({ kind: 'unknown' })
    expect(shifted.hardship?.extras[0]?.on).toEqual({ kind: 'none' })
  })
})

describe('the eligible costs and the repairs', () => {
  test('U11 eligibleTiming, eligibleHardship and eligibleOwed on the E1 and E3 drafts', () => {
    const draft = e1()
    expect(eligibleTiming({ ...draft, timing: [] }, null)).toEqual([
      { key: 'newc3', line: 11, label: 'Family contribution' },
    ])
    expect(eligibleTiming(draft, null)).toEqual([])
    expect(eligibleHardship(draft)).toEqual([])
    expect(eligibleOwed(draft)).toEqual([{ key: 'newc3', line: 11, label: 'Family contribution' }])
    expect(eligibleTiming(draft, 't1')).toEqual([{ key: 'newc3', line: 11, label: 'Family contribution' }])
    const other = { ...draft, timing: [...draft.timing, newTimingBlock('t2')] }
    expect(eligibleTiming(other, 't2')).toEqual([])
    expect(eligibleTiming(other, 't1')).toEqual([{ key: 'newc3', line: 11, label: 'Family contribution' }])

    const e3Draft = renee({ asOf: day(9), cash: money('45') }, 10)
    expect(eligibleHardship(e3Draft)).toEqual([{ key: 'newc2', line: 10, label: 'Credit card minimum' }])
    expect(eligibleTiming(e3Draft, null)).toEqual([])
    const noDateCard = {
      ...e3Draft,
      costs: [e3Draft.costs[0]!, { ...e3Draft.costs[1]!, when: 'noDate' as const }],
    }
    expect(eligibleHardship(noDateCard)).toEqual([{ key: 'newc2', line: 10, label: 'Credit card minimum' }])
    const otherIssuer = {
      ...e3Draft,
      costs: [e3Draft.costs[0]!, { ...e3Draft.costs[1]!, issuer: 'other' as const }],
    }
    expect(eligibleHardship(otherIssuer)).toEqual([])
    const dailyCard = {
      ...e3Draft,
      costs: [e3Draft.costs[0]!, { ...e3Draft.costs[1]!, when: 'daily' as const, first: day(1) }],
    }
    expect(eligibleHardship(dailyCard)).toEqual([])
  })

  test('U10 removeCostRow and changeCostRow repair the blocks, including the card bill block', () => {
    const draft = e1()
    const owed = { key: 's1', costKey: 'newc3', due: day(5), on: day(7) }
    const withOwed = { ...draft, stillOwed: [owed] }
    const removed = removeCostRow(withOwed, 'newc3')
    expect(removed.costs.map((c) => c.key)).toEqual(['newc1', 'newc2'])
    expect(removed.timing).toHaveLength(1)
    expect(removed.timing[0]).toEqual({ ...newTimingBlock('t1'), status: 'agreedInFull' })
    expect(removed.stillOwed[0]).toEqual({ key: 's1', costKey: null, due: { kind: 'none' }, on: { kind: 'none' } })

    const amountChanged = changeCostRow(withOwed, family({ amount: money('70') }))
    expect(amountChanged.timing[0]?.first).toEqual({ text: '', choice: 'typed' })
    expect(amountChanged.timing[0]?.later).toEqual({ kind: 'other', date: '2026-12-15' })
    const dateChanged = changeCostRow(withOwed, family({ on: day(6) }))
    expect(dateChanged.timing[0]?.later).toEqual({ kind: 'none' })
    expect(dateChanged.stillOwed[0]?.due).toEqual({ kind: 'none' })
    expect(dateChanged.stillOwed[0]?.on).toEqual(day(7))
    const kindChanged = changeCostRow(withOwed, family({ kind: 'everyday' }))
    expect(kindChanged.timing[0]?.costKey).toBeNull()
    expect(kindChanged.stillOwed[0]?.costKey).toBe('newc3')

    const hardshipBlock: HardshipBlock = {
      ...newHardshipBlock(),
      costKey: 'newc2',
      status: 'confirmedEffective',
      proposed: money('15'),
      confirmedPayment: money('15'),
      confirmedFrom: day(9),
      confirmedThrough: day(9),
      confirmedOn: day(2),
      paid: true,
    }
    const rDraft = renee({ asOf: day(9), cash: money('45'), hardship: hardshipBlock }, 10)
    const removedCard = removeCostRow(rDraft, 'newc2')
    expect(removedCard.hardship).toEqual({ ...hardshipBlock, costKey: null, paid: false })
    const issuerChanged = changeCostRow(rDraft, { ...rDraft.costs[1]!, issuer: 'other' })
    expect(issuerChanged.hardship).toEqual({ ...hardshipBlock, costKey: null, paid: false })
    const noDateChanged = changeCostRow(rDraft, { ...rDraft.costs[1]!, when: 'noDate' })
    expect(noDateChanged.hardship?.costKey).toBe('newc2')
    expect(noDateChanged.hardship?.paid).toBe(false)
  })
})

describe('the values', () => {
  test('U2 returnValuesOf the E1 draft', () => {
    expect(returnValuesOf(e1())).toEqual({
      planStart: '2026-12-01',
      planLength: 14,
      countedOn: '2026-12-07',
      countedTime: null,
      cash: { kind: 'known', cents: 3200 },
      card: { kind: 'known', cents: 3800 },
      cardAccess: 'available',
      withdrawals: [],
      income: {
        amount: { kind: 'unknown' },
        expectedOn: { kind: 'known', date: '2026-12-15' },
        usableOn: { kind: 'unknown' },
        method: 'unknown',
        confirmed: 'no',
      },
      costs: [
        {
          line: 9,
          label: 'Food',
          amount: { kind: 'known', cents: 600 },
          schedule: { kind: 'daily', first: '2026-12-08', last: { kind: 'planEnd' } },
          permitted: 'either',
          assigned: 'unassigned',
          kind: 'everyday',
          issuer: 'notApplicable',
        },
        {
          line: 10,
          label: 'Bus',
          amount: { kind: 'known', cents: 400 },
          schedule: { kind: 'daily', first: '2026-12-08', last: { kind: 'planEnd' } },
          permitted: 'cash',
          assigned: 'cash',
          kind: 'everyday',
          issuer: 'notApplicable',
        },
        {
          line: 11,
          label: 'Family contribution',
          amount: { kind: 'known', cents: 6000 },
          schedule: { kind: 'once', on: '2026-12-05' },
          permitted: 'cash',
          assigned: 'cash',
          kind: 'voluntaryHousehold',
          issuer: 'notApplicable',
        },
      ],
      timingRequests: [
        {
          line: 11,
          status: 'agreedInFull',
          proposed: [
            { on: '2026-12-05', cents: 2300 },
            { on: '2026-12-15', cents: 3700 },
          ],
          inEffect: [
            { on: '2026-12-05', cents: 2300, paid: true },
            { on: '2026-12-15', cents: 3700, paid: false },
          ],
        },
      ],
    })
  })

  test('U3 the E2 draft', () => {
    const draft: ContinueDraft = { ...e1(), cash: money('36'), costs: [food(), bus({ first: day(7) }), family()] }
    const values = returnValuesOf(draft)
    expect(values.cash).toEqual({ kind: 'known', cents: 3600 })
    expect(values.costs[1]?.schedule).toEqual({ kind: 'daily', first: '2026-12-07', last: { kind: 'planEnd' } })
  })

  test('U4 the E3 draft (Renee confirmed $15 payment, Day 9 return) and its PRD figures', () => {
    const draft = renee(
      {
        asOf: day(9),
        cash: money('45'),
        hardship: {
          ...newHardshipBlock(),
          costKey: 'newc2',
          status: 'confirmedEffective',
          proposed: money('15'),
          confirmedPayment: money('15'),
          confirmedFrom: day(9),
          confirmedThrough: day(9),
          confirmedOn: day(2),
          paid: true,
        },
      },
      10,
    )
    const values = returnValuesOf(draft)
    expect(values).toEqual({
      planStart: '2026-12-01',
      planLength: 14,
      countedOn: '2026-12-09',
      countedTime: null,
      cash: { kind: 'known', cents: 4500 },
      card: { kind: 'notApplicable' },
      cardAccess: null,
      withdrawals: [],
      income: null,
      costs: [
        {
          line: 9,
          label: 'Essentials',
          amount: { kind: 'known', cents: 1000 },
          schedule: { kind: 'daily', first: '2026-12-10', last: { kind: 'planEnd' } },
          permitted: 'cash',
          assigned: 'cash',
          kind: 'everyday',
          issuer: 'notApplicable',
        },
        {
          line: 10,
          label: 'Credit card minimum',
          amount: { kind: 'known', cents: 4000 },
          schedule: { kind: 'once', on: '2026-12-09' },
          permitted: 'cash',
          assigned: 'cash',
          kind: 'currentCardMinimum',
          issuer: 'original',
        },
      ],
      hardshipRequest: {
        line: 10,
        status: 'confirmedEffective',
        proposed: { kind: 'known', cents: 1500 },
        confirmed: {
          confirmedOn: { kind: 'known', date: '2026-12-02' },
          from: '2026-12-09',
          through: { kind: 'known', date: '2026-12-09' },
          payment: 1500,
        },
        paid: true,
        extras: [],
        unknownTerms: [],
      },
    })
    expect('timingRequests' in values).toBe(false)
    const rebuilt = figures(draft)
    expect(rebuilt.figures.usableTotal).toEqual({ figure: '$45', lines: [] })
    expect(rebuilt.figures.end).toEqual({ figure: `${MINUS}$5 short`, lines: [] })
    expect(rebuilt.figures.firstShort).toBe(`Day 14, Mon Dec 14, ${MINUS}$5 short`)
    expect(rebuilt.result.questions).toEqual([])
  })

  test('U5 the E4 (pending) and E5 (confirmed, not paid) drafts and their PRD figures', () => {
    const e4Draft = renee(
      {
        hardship: {
          ...newHardshipBlock(),
          costKey: 'newc2',
          status: 'pending',
          proposed: money('15'),
          unknownTerms: ['confirmation', 'dates'],
        },
      },
      1,
    )
    const e4Values = returnValuesOf(e4Draft)
    expect(e4Values.hardshipRequest).toEqual({
      line: 10,
      status: 'pending',
      proposed: { kind: 'known', cents: 1500 },
      confirmed: null,
      paid: false,
      extras: [],
      unknownTerms: ['dates', 'confirmation'],
    })
    const e4Built = figures(e4Draft)
    expect(e4Built.figures.usableTotal).toEqual({ figure: '$150', lines: [] })
    expect(e4Built.figures.end).toEqual({ figure: `${MINUS}$30 short`, lines: [] })
    expect(e4Built.figures.firstShort).toBe(`Day 12, Sat Dec 12, ${MINUS}$10 short`)

    const e5Draft = renee(
      {
        hardship: {
          ...newHardshipBlock(),
          costKey: 'newc2',
          status: 'confirmedEffective',
          proposed: money('15'),
          confirmedPayment: money('15'),
          confirmedFrom: day(9),
          confirmedThrough: day(9),
          confirmedOn: day(2),
          paid: false,
        },
      },
      1,
    )
    const e5Values = returnValuesOf(e5Draft)
    expect(e5Values.hardshipRequest).toEqual({
      line: 10,
      status: 'confirmedEffective',
      proposed: { kind: 'known', cents: 1500 },
      confirmed: {
        confirmedOn: { kind: 'known', date: '2026-12-02' },
        from: '2026-12-09',
        through: { kind: 'known', date: '2026-12-09' },
        payment: 1500,
      },
      paid: false,
      extras: [],
      unknownTerms: [],
    })
    const e5Built = figures(e5Draft)
    expect(e5Built.figures.usableTotal).toEqual({ figure: '$150', lines: [] })
    expect(e5Built.figures.end).toEqual({ figure: `${MINUS}$5 short`, lines: [] })
    expect(e5Built.figures.firstShort).toBe(`Day 14, Mon Dec 14, ${MINUS}$5 short`)
    expect(e5Built.result.questions).toEqual([])
  })

  test('U6 a still owed row prints as stillOwed on its cost, sorted by date', () => {
    const draft: ContinueDraft = {
      ...e1(),
      timing: [],
      costs: [food(), bus(), family(), { ...family(), key: 'newc4', label: 'Other', on: day(3) }],
      stillOwed: [
        { key: 's1', costKey: 'newc3', due: day(5), on: day(7) },
        { key: 's2', costKey: 'newc4', due: day(3), on: day(7) },
      ],
    }
    const values = returnValuesOf(draft)
    expect(values.costs[2]?.stillOwed).toEqual([{ date: '2026-12-05', on: '2026-12-07' }])
    expect('stillOwed' in (values.costs[0] ?? {})).toBe(false)
    const two = returnValuesOf({
      ...draft,
      costs: [
        food(),
        bus(),
        { ...family(), when: 'once', on: day(5) },
        { ...family(), key: 'newc4', label: 'Other', on: day(3) },
      ],
      stillOwed: [
        { key: 's1', costKey: 'newc4', due: day(3), on: day(7) },
        { key: 's2', costKey: 'newc4', due: day(2), on: day(8) },
      ],
    })
    expect(two.costs[3]?.stillOwed).toEqual(
      [
        { date: '2026-12-03', on: '2026-12-07' },
        { date: '2026-12-02', on: '2026-12-08' },
      ].toSorted((a, b) => (a.date < b.date ? -1 : 1)),
    )
  })

  test('U7 two action blocks follow the request lines and carry no note', () => {
    const record = {
      ...newRecordDraft(),
      subject: 'cardBalanceReturn' as const,
      submitted: { reported: true, on: { kind: 'unknown' as const } },
      note: 'private',
    }
    const draft: ContinueDraft = {
      ...e1(),
      actions: [
        { key: 'a1', record },
        { key: 'a2', record: { ...record, note: '' } },
      ],
    }
    const values = returnValuesOf(draft)
    expect(values.actionSummaries?.map((a) => a.line)).toEqual([13, 14])
    expect(JSON.stringify(values)).not.toContain('private')
    expect(values.actionSummaries?.[0] && 'note' in values.actionSummaries[0]).toBe(false)
    const none = returnValuesOf({ ...draft, timing: [] })
    expect(none.actionSummaries?.map((a) => a.line)).toEqual([12, 13])
    const cardCost: CostDraft = {
      ...newCostDraft('newc4'),
      label: 'Credit card minimum',
      amount: money('40'),
      when: 'once',
      on: day(9),
      permitted: 'cash',
      kind: 'currentCardMinimum',
      issuer: 'original',
    }
    const withBoth = returnValuesOf({
      ...draft,
      costs: [...draft.costs, cardCost],
      hardship: {
        ...newHardshipBlock(),
        costKey: 'newc4',
        status: 'pending',
        proposed: money('15'),
      },
    })
    expect(withBoth.actionSummaries?.map((a) => a.line)).toEqual([15, 16])
  })

  test('U8 a split, a move and the agreed shapes', () => {
    const split = returnValuesOf({
      ...e1(),
      timing: [
        {
          ...newTimingBlock('t1'),
          costKey: 'newc3',
          status: 'asked',
          shape: 'split',
          first: money('23'),
          later: { kind: 'other', date: '2026-12-15' },
          paid: [true, false],
        },
      ],
    })
    expect(split.timingRequests?.[0]?.proposed).toEqual([
      { on: '2026-12-05', cents: 2300 },
      { on: '2026-12-15', cents: 3700 },
    ])
    expect(split.timingRequests?.[0]?.inEffect).toEqual([{ on: '2026-12-05', cents: 6000, paid: true }])
    const move = returnValuesOf({
      ...e1(),
      timing: [
        {
          ...newTimingBlock('t1'),
          costKey: 'newc3',
          status: 'drafted',
          shape: 'move',
          later: { kind: 'other', date: '2026-12-15' },
        },
      ],
    })
    expect(move.timingRequests?.[0]?.proposed).toEqual([{ on: '2026-12-15', cents: 6000 }])
    const part = returnValuesOf({
      ...e1(),
      timing: [
        {
          ...newTimingBlock('t1'),
          costKey: 'newc3',
          status: 'agreedInPart',
          shape: 'split',
          first: money('23'),
          later: { kind: 'other', date: '2026-12-15' },
          agreedShape: 'split',
          agreedFirst: money('40'),
          agreedLater: { kind: 'other', date: '2026-12-15' },
        },
      ],
    })
    expect(part.timingRequests?.[0]?.inEffect).toEqual([
      { on: '2026-12-05', cents: 4000, paid: false },
      { on: '2026-12-15', cents: 2000, paid: false },
    ])
  })

  test('the E1 rows rebuild to the PRD figures', () => {
    const e1Result = figures(e1())
    expect(e1Result.figures.usableTotal.figure).toBe('$70')
    expect(e1Result.figures.end.figure).toBe('$0')
    expect(e1Result.figures.firstShort).toBe('none inside this plan')
    expect(e1Result.result.questions).toEqual([])
  })

  test('E2 mid-day Day 7 gives $74 and the same end', () => {
    const e2 = figures({ ...e1(), cash: money('36'), costs: [food(), bus({ first: day(7) }), family()] })
    expect(e2.figures.usableTotal.figure).toBe('$74')
    expect(e2.figures.end.figure).toBe('$0')
    expect(e2.figures.firstShort).toBe('none inside this plan')
  })

  test('E6 card access I do not know leaves card money out', () => {
    const draft: ContinueDraft = {
      ...e1(),
      incomes: [],
      timing: [],
      cardAccess: 'unknown',
      costs: [food(), bus()],
    }
    const e6 = figures(draft)
    expect(e6.figures.usableTotal).toEqual({
      figure: '$32',
      lines: ['does not include: card money, access not confirmed'],
    })
    expect(e6.figures.end.figure).toBe('−$38 short')
    expect(e6.figures.end.lines).toEqual(['does not include: card money, access not confirmed'])
    expect(e6.figures.firstShort).toBe(
      'Day 11, Fri Dec 11, −$8 short (does not include: card money, access not confirmed)',
    )
  })

  test('E4 Renee pending, cost lines only, from Day 1', () => {
    const e4 = figures(renee({}, 1))
    expect(e4.figures.usableTotal).toEqual({ figure: '$150', lines: [] })
    expect(e4.figures.end).toEqual({ figure: `${MINUS}$30 short`, lines: [] })
    expect(e4.figures.firstShort).toBe(`Day 12, Sat Dec 12, ${MINUS}$10 short`)
    expect(e4.result.questions).toEqual([])
  })

  test('E8 and Q10 today values, with the minimum on the counted-on day, ask nothing', () => {
    const e8 = figures(renee({ asOf: day(9), cash: money('55') }, 10))
    expect(e8.figures.usableTotal.figure).toBe('$55')
    expect(e8.figures.end.figure).toBe(`${MINUS}$35 short`)
    expect(e8.figures.firstShort).toBe(`Day 11, Fri Dec 11, ${MINUS}$5 short`)
    expect(e8.result.questions).toEqual([])
  })

  test('E9 card access is kept as typed (AC11)', () => {
    const base: ContinueDraft = {
      ...newContinueDraft(),
      start: '2026-12-01',
      asOf: day(1),
      cash: money('0'),
      card: money('50'),
    }
    const available = figures({ ...base, cardAccess: 'available' })
    expect(available.figures.usableTotal.figure).toBe('$50')
    expect(available.figures.end.figure).toBe('$50')
    expect(available.figures.firstShort).toBe('none inside this plan')
    const unavailable = figures({ ...base, cardAccess: 'unavailable' })
    expect(unavailable.figures.usableTotal).toEqual({ figure: '$0', lines: [] })
    expect(unavailable.figures.end.figure).toBe('$0')
    const unknown = figures({ ...base, cardAccess: 'unknown' })
    expect(unknown.figures.usableTotal.figure).toBe('$0')
    expect(unknown.figures.usableTotal.lines).toEqual(['does not include: card money, access not confirmed'])
    expect(unknown.figures.firstShort).toBe('none shows yet, and these figures leave something out')
    expect(unknown.session.snapshot?.card.access).toBe('unknown')
    expect(unavailable.session.snapshot?.card.access).toBe('unavailable')
  })

  test('E11 a 21 day plan', () => {
    const draft: ContinueDraft = {
      ...e1(),
      lengthDays: 21,
      timing: [
        {
          ...e1().timing[0]!,
          later: day(15),
        },
      ],
    }
    const e11 = figures(draft)
    expect(e11.figures.usableTotal.figure).toBe('$70')
    expect(e11.figures.endLabel).toBe('End of plan, Day 21, Mon Dec 21')
    expect(e11.figures.end.figure).toBe('−$107 short')
    expect(e11.figures.firstShort).toBe('Day 15, Tue Dec 15, −$47 short')
  })

  test('E12 a Food line split at a paid day is partial and repeated', () => {
    const draft: ContinueDraft = {
      ...newContinueDraft(),
      start: '2026-12-01',
      asOf: day(1),
      cash: money('100'),
      card: { text: '', choice: 'noCard' },
      costs: [
        food({ amount: { text: '', choice: 'unknown' }, first: day(1), last: day(2), permitted: 'cash' }),
        { ...food({ amount: { text: '', choice: 'unknown' }, first: day(4), permitted: 'cash' }), key: 'newc2' },
      ],
    }
    const e12 = figures(draft)
    expect(e12.figures.end.figure).toBe('$100')
    expect(e12.figures.end.lines).toEqual(['does not include: Food, amount not known; Food, amount not known'])
    expect(e12.figures.firstShort).toBe('none shows yet, and these figures leave something out')
    expect(repeatedNames(e12.session)).toEqual(['Food'])
  })

  test('U15 repeatedNames', () => {
    expect(repeatedNames(danaExampleSession)).toEqual([])
    const session = figures(e1()).session
    expect(repeatedNames(session)).toEqual([])
    const twice: Session = {
      ...session,
      costs: [
        { ...session.costs[0]!, label: 'food' },
        { ...session.costs[1]!, label: ' Food ' },
        { ...session.costs[2]!, label: 'Other' },
      ],
    }
    expect(repeatedNames(twice)).toEqual(['food'])
  })
})

const typedOn = (date: string): PastAnswerDraft => ({ kind: 'stillOwed', on: { kind: 'other', date } })

const q1 = (): ContinueDraft => ({
  ...e1(),
  timing: [],
  costs: [
    food(),
    bus(),
    {
      ...family(),
      key: 'newc4',
      label: 'Contact',
      amount: money('15'),
      on: day(1),
      permitted: 'either',
      kind: 'everyday',
    },
    family({ key: 'newc3' }),
  ],
})

describe('the questions', () => {
  test('Q1 two groups are asked and the figures are partial', () => {
    const q = figures(q1())
    expect(q.result.questions.map((x) => [x.costId, x.date, x.dropAllowed])).toEqual([
      ['c3', '2026-12-01', true],
      ['c4', '2026-12-05', true],
    ])
    expect(q.figures.usableTotal.figure).toBe('$70')
    expect(q.figures.end.figure).toBe('$0')
    expect(q.figures.end.lines).toEqual([
      'does not include: Contact, due before the count, not marked paid or still owed; Family contribution, due before the count, not marked paid or still owed',
    ])
    expect(q.figures.firstShort).toBe('none shows yet, and these figures leave something out')
  })

  test('Q8 the E1 request with the first part not paid asks about it and allows no Drop', () => {
    const draft = e1()
    const notPaid: ContinueDraft = { ...draft, timing: [{ ...draft.timing[0]!, paid: [false, false] }] }
    const q = figures(notPaid)
    expect(q.result.questions.map((x) => [x.costId, x.date, x.dropAllowed])).toEqual([['c3', '2026-12-05', false]])
  })

  test('a question on a cost that could carry a request is flagged when the sheet has no request block', () => {
    const q = figures(q1())
    const flagged = questionsWithoutRequest(q1(), q.session, q.result.questions)
    expect([...flagged]).toEqual([
      ['c3', { key: 'newc4', line: 11, label: 'Contact' }],
      ['c4', { key: 'newc3', line: 12, label: 'Family contribution' }],
    ])
    const withBlock = e1()
    const asked = figures({ ...withBlock, timing: [{ ...withBlock.timing[0]!, paid: [false, false] }] })
    expect(questionsWithoutRequest(withBlock, asked.session, asked.result.questions).size).toBe(0)
    const withCardBill = renee(
      {
        asOf: day(10),
        cash: money('45'),
        hardship: {
          ...newHardshipBlock(),
          costKey: 'newc2',
          status: 'confirmedEffective',
          proposed: money('15'),
          confirmedPayment: money('15'),
          confirmedFrom: day(9),
          confirmedThrough: day(9),
          confirmedOn: day(2),
          paid: false,
        },
      },
      10,
    )
    const cardAsked = figures(withCardBill)
    expect(cardAsked.result.questions.map((x) => x.costId)).toEqual(['c2'])
    expect(questionsWithoutRequest(withCardBill, cardAsked.session, cardAsked.result.questions).size).toBe(0)
  })

  test('a retyped cost left at Everyday is flagged too, because a new cost starts as Everyday', () => {
    const draft: ContinueDraft = { ...e1(), timing: [], costs: [food(), bus(), family({ kind: 'everyday' })] }
    const q = figures(draft)
    expect(q.result.questions.map((x) => x.costId)).toEqual(['c3'])
    expect([...questionsWithoutRequest(draft, q.session, q.result.questions)]).toEqual([
      ['c3', { key: 'newc3', line: 11, label: 'Family contribution' }],
    ])
    const dated: ContinueDraft = { ...draft, costs: [food(), bus(), family({ kind: 'everyday', when: 'noDate' })] }
    expect(questionsWithoutRequest(dated, figures(dated).session, figures(dated).result.questions).size).toBe(0)
  })

  test('U13 commandsFor on E1 commands and Q1 answers', () => {
    const q = figures(q1())
    const { commands } = q.result.replay
    const answers = new Map<string, PastAnswerDraft>([
      [answerKey(q.result.questions[0]!), { kind: 'paid' }],
      [answerKey(q.result.questions[1]!), { kind: 'drop' }],
    ])
    const built = commandsFor(commands, q.result.questions, answers)
    expect(built[0]).toEqual({ type: 'clear' })
    expect(built.slice(1, 1 + commands.length)).toEqual(commands)
    expect(built.slice(1 + commands.length)).toEqual([
      { type: 'answerPast', costId: 'c3', date: '2026-12-01', answer: { kind: 'paid' } },
      { type: 'answerPast', costId: 'c4', date: '2026-12-05', answer: { kind: 'drop' } },
    ])
    const typed = new Map<string, PastAnswerDraft>([
      [answerKey(q.result.questions[1]!), { kind: 'stillOwed', on: { kind: 'other', date: '2026-12-20' } }],
    ])
    expect(commandsFor(commands, q.result.questions, typed).slice(1 + commands.length)).toEqual([
      { type: 'answerPast', costId: 'c4', date: '2026-12-05', answer: { kind: 'stillOwed', on: '2026-12-20' } },
    ])
    for (const bad of ['', '2026-02-30', '2026-12-06']) {
      const none = new Map<string, PastAnswerDraft>([
        [answerKey(q.result.questions[1]!), { kind: 'stillOwed', on: { kind: 'other', date: bad } }],
      ])
      expect(commandsFor(commands, q.result.questions, none)).toHaveLength(1 + commands.length)
    }
    expect(commandsFor(commands, q.result.questions, new Map())).toHaveLength(1 + commands.length)
  })

  test('BD1-D1b commandsFor carries the example of a code right after clear, and is what it was with none', () => {
    const q = figures(q1())
    const { commands } = q.result.replay
    const none = commandsFor(commands, q.result.questions, new Map())
    expect(commandsFor(commands, q.result.questions, new Map(), null)).toEqual(none)
    const marked = commandsFor(commands, q.result.questions, new Map(), 'dana')
    expect(marked[0]).toEqual({ type: 'clear' })
    expect(marked[1]).toEqual({ type: 'markFictional', example: 'dana' })
    expect(marked.slice(2)).toEqual(none.slice(1))
    let session: Session = emptySession
    for (const command of marked) {
      const next = apply(session, command)
      if (!next.ok) throw new Error('rejected ' + next.rejection.kind)
      session = next.session
    }
    expect(session.fictional).toBe('dana')
  })

  test('the answers rebuild the session: Q2, Q3, Q4, Q5 and Q6', () => {
    const q = figures(q1())
    const questions: PastOccurrence[] = q.result.questions
    const run = (second: PastAnswerDraft) => {
      const answers = new Map<string, PastAnswerDraft>([
        [answerKey(questions[0]!), { kind: 'paid' }],
        [answerKey(questions[1]!), second],
      ])
      let session: Session = emptySession
      for (const command of commandsFor(q.result.replay.commands, questions, answers)) {
        const next = apply(session, command)
        if (!next.ok) throw new Error('rejected ' + next.rejection.kind)
        session = next.session
      }
      const found = weekSheetFigures(session)
      if (found === null) throw new Error('no figures')
      return found
    }
    const q2 = run({ kind: 'paid' })
    expect(q2.end).toEqual({ figure: '$0', lines: [] })
    expect(q2.firstShort).toBe('none inside this plan')
    const q3 = run({ kind: 'stillOwed', on: { kind: 'none' } })
    expect(q3.end.figure).toBe('−$60 short')
    expect(q3.firstShort).toBe('Day 9, Wed Dec 9, −$10 short')
    const q4 = run({ kind: 'stillOwed', on: day(10) })
    expect(q4.end.figure).toBe('−$60 short')
    expect(q4.firstShort).toBe('Day 10, Thu Dec 10, −$20 short')
    const q5 = run({ kind: 'stillOwed', on: { kind: 'other', date: '2026-12-20' } })
    expect(q5.end).toEqual({ figure: '$0', lines: [] })
    expect(q5.firstShort).toBe('none inside this plan')
    const q6 = run({ kind: 'drop' })
    expect(q6.end).toEqual({ figure: '$0', lines: [] })
    expect(q6.firstShort).toBe('none inside this plan')
  })

  test('U14 answerError', () => {
    expect(answerError(typedOn(''), '2026-12-07')).toBeNull()
    expect(answerError(typedOn('2026-02-30'), '2026-12-07')).toBe('Enter a real date.')
    expect(answerError(typedOn('2026-12-06'), '2026-12-07')).toBe('Choose the day I counted, or a later day.')
    expect(answerError(typedOn('2026-12-07'), '2026-12-07')).toBeNull()
    expect(answerError({ kind: 'paid' }, '2026-12-07')).toBeNull()
  })
})

const one = (draft: ContinueDraft, field: string, message: string) =>
  expect(continueErrors(draft)).toEqual([{ field, message }])

describe('the errors', () => {
  test('R1 the empty form has four errors in order', () => {
    expect(continueErrors(newContinueDraft())).toEqual([
      { field: 'start', message: 'Enter the date for Day 1.' },
      { field: 'cash', message: "Enter the amount for line 4, or choose I don't know." },
      { field: 'card', message: "Enter the amount for line 5, or choose I don't know or No card." },
      { field: 'cardAccess', message: 'Choose what line 6 says.' },
    ])
  })

  test('R2 with Line 1 filled the day error replaces the date error', () => {
    expect(continueErrors({ ...newContinueDraft(), start: '2026-12-01' })).toEqual([
      { field: 'asOf', message: 'Choose the day for line 3.' },
      { field: 'cash', message: "Enter the amount for line 4, or choose I don't know." },
      { field: 'card', message: "Enter the amount for line 5, or choose I don't know or No card." },
      { field: 'cardAccess', message: 'Choose what line 6 says.' },
    ])
  })

  test('R3 the parse messages', () => {
    const errors = continueErrors({
      ...e1(),
      timing: [],
      cash: money('abc'),
      card: money('1.234'),
      costs: [food({ amount: money('-5') })],
    })
    expect(errors).toEqual([
      { field: 'cash', message: 'Enter an amount in dollars, such as 12 or 12.50.' },
      { field: 'card', message: 'Use no more than two digits after the point.' },
      { field: 'c:newc1:amount', message: 'Enter an amount of $0 or more.' },
    ])
  })

  test('R5 a request block reports only what is shown', () => {
    const base = e1()
    const block = newTimingBlock('t1')
    const only = (timing: ContinueDraft['timing']) => continueErrors({ ...base, timing })
    expect(only([block])).toEqual([{ field: 't:t1:cost', message: 'Choose the cost line for this request.' }])
    expect(only([{ ...block, costKey: 'newc3' }])).toEqual([
      { field: 't:t1:status', message: 'Choose the status on my sheet.' },
      { field: 't:t1:shape', message: 'Choose how it was proposed.' },
    ])
    const part = { ...block, costKey: 'newc3', status: 'agreedInPart' as const, shape: 'split' as const }
    expect(only([part])).toEqual([
      { field: 't:t1:first', message: 'Enter the amount paid on the original day.' },
      { field: 't:t1:later', message: 'Choose the later day.' },
      { field: 't:t1:agreedShape', message: 'Choose how part of it was agreed.' },
    ])
    expect(only([{ ...part, agreedShape: 'split' }])).toEqual([
      { field: 't:t1:first', message: 'Enter the amount paid on the original day.' },
      { field: 't:t1:later', message: 'Choose the later day.' },
      { field: 't:t1:agreedFirst', message: 'Enter the agreed amount paid on the original day.' },
      { field: 't:t1:agreedLater', message: 'Choose the agreed later day.' },
    ])
  })

  test('R6 a split part of 0, 60 and 61 on a $60 cost, and a later day on the cost day', () => {
    const base = e1()
    const timing = (first: string, later: ContinueDraft['timing'][number]['later']) => [
      { ...base.timing[0]!, first: money(first), later },
    ]
    const later = { kind: 'other' as const, date: '2026-12-15' }
    expect(continueErrors({ ...base, timing: timing('0', later) })).toEqual([
      { field: 't:t1:first', message: 'Enter an amount above $0.' },
    ])
    expect(continueErrors({ ...base, timing: timing('60', later) })).toEqual([
      { field: 't:t1:first', message: 'Enter an amount less than the cost.' },
    ])
    expect(continueErrors({ ...base, timing: timing('61', later) })).toEqual([
      { field: 't:t1:first', message: 'Enter an amount less than the cost.' },
    ])
    expect(continueErrors({ ...base, timing: timing('23', day(5)) })).toEqual([
      { field: 't:t1:later', message: "The later day must be after the cost's day." },
    ])
  })

  test('R7 card bill block errors: missing cost, confirmed payment, confirmed days, reversed range and extras', () => {
    const base = renee({}, 1)
    const withH = (patch: Partial<HardshipBlock>): ContinueDraft => ({
      ...base,
      hardship: { ...newHardshipBlock(), ...patch },
    })
    expect(continueErrors(withH({}))).toEqual([{ field: 'h:cost', message: 'Choose the cost line for this request.' }])
    expect(continueErrors(withH({ costKey: 'newc2' }))).toEqual([
      { field: 'h:status', message: 'Choose the status on my sheet.' },
      { field: 'h:proposed', message: "Enter the proposed payment, or choose I don't know." },
    ])
    expect(continueErrors(withH({ costKey: 'newc2', status: 'pending', proposed: money('15') }))).toEqual([])
    expect(continueErrors(withH({ costKey: 'newc2', status: 'confirmedEffective', proposed: money('15') }))).toEqual([
      { field: 'h:payment', message: 'Enter the confirmed payment for this status.' },
    ])
    expect(
      continueErrors(
        withH({
          costKey: 'newc2',
          status: 'confirmedEffective',
          proposed: money('15'),
          confirmedPayment: money('15'),
        }),
      ),
    ).toEqual([
      { field: 'h:from', message: 'Choose the day the confirmed payment starts.' },
      { field: 'h:through', message: "Choose the day, or choose I don't know." },
      { field: 'h:on', message: "Choose the day, or choose I don't know." },
    ])
    expect(
      continueErrors(
        withH({
          costKey: 'newc2',
          status: 'confirmedEffective',
          proposed: money('15'),
          confirmedPayment: money('15'),
          confirmedFrom: day(10),
          confirmedThrough: day(9),
          confirmedOn: day(2),
        }),
      ),
    ).toEqual([{ field: 'h:through', message: 'The last day is before the first day.' }])
    expect(
      continueErrors(
        withH({
          costKey: 'newc2',
          status: 'pending',
          proposed: money('abc'),
          confirmedPayment: money('-1'),
          confirmedFrom: { kind: 'other', date: '' },
          confirmedThrough: { kind: 'other', date: '2026-02-30' },
          confirmedOn: { kind: 'other', date: '2026-02-30' },
          extras: [
            { ...newExtraRow('x1'), amount: money(''), on: { kind: 'none' } },
            { ...newExtraRow('x2'), amount: money('bad'), on: { kind: 'other', date: '2026-02-30' } },
          ],
        }),
      ),
    ).toEqual([
      { field: 'h:proposed', message: 'Enter an amount in dollars, such as 12 or 12.50.' },
      { field: 'h:payment', message: 'Enter an amount of $0 or more.' },
      { field: 'h:from', message: 'Enter the date.' },
      { field: 'h:through', message: 'Enter a real date.' },
      { field: 'h:on', message: 'Enter a real date.' },
      { field: 'h:x:x1:amount', message: "Enter the amount, or choose I don't know." },
      { field: 'h:x:x1:on', message: "Choose the day, or choose I don't know." },
      { field: 'h:x:x2:amount', message: 'Enter an amount in dollars, such as 12 or 12.50.' },
      { field: 'h:x:x2:on', message: 'Enter a real date.' },
    ])
  })

  test('R8 a still owed row with due after the count and on before it', () => {
    const draft: ContinueDraft = {
      ...e1(),
      timing: [],
      costs: [food(), bus(), family({ on: { kind: 'other', date: '2026-12-05' } })],
      stillOwed: [{ key: 's1', costKey: 'newc3', due: day(9), on: { kind: 'other', date: '2026-12-06' } }],
    }
    expect(continueErrors(draft)).toEqual([
      { field: 's:s1:due', message: 'Choose a day before the day I counted.' },
      { field: 's:s1:on', message: 'Choose the day I counted, or a later day.' },
    ])
  })

  test('R9 a withdrawal needs a card that can be used', () => {
    const withdrawal = { key: 'w1', on: day(7), cashReceived: money('20'), fee: money('2') }
    const base: ContinueDraft = { ...e1(), timing: [], withdrawals: [withdrawal] }
    expect(continueErrors(base)).toEqual([])
    expect(continueErrors({ ...base, card: { text: '', choice: 'noCard' } })).toEqual([
      { field: 'w:w1:on', message: 'A withdrawal needs a card. The card line says No card.' },
    ])
    expect(continueErrors({ ...base, cardAccess: 'unavailable' })).toEqual([
      { field: 'w:w1:on', message: 'A withdrawal needs a card that can be used. Card access is not marked Available.' },
    ])
  })

  test('R11 two still owed rows on one cost and day', () => {
    const draft: ContinueDraft = {
      ...e1(),
      timing: [],
      stillOwed: [
        { key: 's1', costKey: 'newc3', due: day(5), on: day(7) },
        { key: 's2', costKey: 'newc3', due: day(5), on: day(8) },
      ],
    }
    expect(continueErrors(draft)).toEqual([{ field: 's:s2:due', message: 'This day is already listed for this cost.' }])
  })

  test('R13 each remaining message comes alone from a draft that changes only its boxes', () => {
    const base = e1()
    const w: ContinueDraft['withdrawals'][number] = {
      key: 'w1',
      on: day(7),
      cashReceived: money('20'),
      fee: money('2'),
    }
    const withW = (patch: Partial<typeof w>): ContinueDraft => ({
      ...base,
      timing: [],
      withdrawals: [{ ...w, ...patch }],
    })
    one(withW({ on: { kind: 'none' } }), 'w:w1:on', 'Choose the day of the withdrawal.')
    one(withW({ cashReceived: money('') }), 'w:w1:cashReceived', 'Enter the cash received.')
    one(withW({ cashReceived: money('x') }), 'w:w1:cashReceived', 'Enter an amount in dollars, such as 12 or 12.50.')
    one(withW({ cashReceived: money('0') }), 'w:w1:cashReceived', 'Enter the cash received as an amount above $0.')
    one(withW({ fee: money('') }), 'w:w1:fee', "Enter the fee, or choose I don't know.")
    one(withW({ fee: money('x') }), 'w:w1:fee', 'Enter an amount in dollars, such as 12 or 12.50.')
    const pay = (patch: Partial<ContinueDraft['incomes'][number]>): ContinueDraft => ({
      ...base,
      incomes: [{ ...base.incomes[0]!, ...patch }],
    })
    one(pay({ expectedOn: { kind: 'none' } }), 'pay:expectedOn', "Choose the day, or choose I don't know.")
    one(pay({ usableOn: { kind: 'none' } }), 'pay:usableOn', "Choose the day, or choose I don't know.")
    one(pay({ amount: money('') }), 'pay:amount', "Enter the amount, or choose I don't know.")
    one(pay({ amount: money('x') }), 'pay:amount', 'Enter an amount in dollars, such as 12 or 12.50.')
    const costs = (row: CostDraft): ContinueDraft => ({ ...base, timing: [], costs: [food(), bus(), row] })
    one(costs(family({ label: '  ' })), 'c:newc3:label', 'Write what this cost is.')
    one(costs(family({ amount: money('') })), 'c:newc3:amount', "Enter the amount, or choose I don't know.")
    one(
      costs(family({ on: { kind: 'other', date: '2026-11-30' } })),
      'c:newc3:on',
      'This date is before Day 1. Choose Day 1 or later.',
    )
    one(costs(family({ on: { kind: 'none' } })), 'c:newc3:on', 'Choose the day, or choose No date yet.')
    const owed = (patch: Partial<ContinueDraft['stillOwed'][number]>): ContinueDraft => ({
      ...base,
      timing: [],
      stillOwed: [{ key: 's1', costKey: 'newc3', due: day(5), on: day(7), ...patch }],
    })
    one(owed({ costKey: null }), 's:s1:cost', 'Choose the cost line.')
    one(owed({ due: { kind: 'none' } }), 's:s1:due', 'Choose the day it was due.')
    one(owed({ on: { kind: 'none' } }), 's:s1:on', 'Choose the day it counts on.')
    one(owed({ on: { kind: 'other', date: '' } }), 's:s1:on', 'Enter the date.')
    one(owed({ on: { kind: 'other', date: '2026-02-30' } }), 's:s1:on', 'Enter a real date.')
    one({ ...base, timing: [{ ...base.timing[0]!, status: null }] }, 't:t1:status', 'Choose the status on my sheet.')
    one({ ...base, timing: [{ ...base.timing[0]!, later: { kind: 'none' } }] }, 't:t1:later', 'Choose the later day.')
    one(
      { ...base, timing: [{ ...base.timing[0]!, later: { kind: 'other', date: '' } }] },
      't:t1:later',
      'Enter the date.',
    )
    one(
      { ...base, timing: [{ ...base.timing[0]!, later: { kind: 'other', date: '2026-02-30' } }] },
      't:t1:later',
      'Enter a real date.',
    )
    one(
      { ...base, timing: [{ ...base.timing[0]!, first: money('') }] },
      't:t1:first',
      'Enter the amount paid on the original day.',
    )
    one({ ...base, timing: [{ ...base.timing[0]!, shape: null }] }, 't:t1:shape', 'Choose how it was proposed.')
    one(
      { ...base, timing: [{ ...base.timing[0]!, costKey: null }] },
      't:t1:cost',
      'Choose the cost line for this request.',
    )
    one({ ...base, start: 'abc', asOf: { kind: 'none' } }, 'start', 'Enter a real date.')
  })

  test('R13 action blocks report the record messages with their own prefix and never the note', () => {
    const errors = continueErrors({
      ...e1(),
      actions: [{ key: 'a1', record: { ...newRecordDraft(), note: 'x'.repeat(500) } }],
    })
    expect(errors).toEqual([{ field: 'act:a1:subject', message: 'Choose what this is about.' }])
  })
})

describe('mapReturnErrors', () => {
  const draft = e1()
  const map = (line: number, rejection: ReturnError['rejection']) => mapReturnErrors(draft, [{ line, rejection }])
  const GENERIC = 'This could not be rebuilt. Check this part and try again.'

  test('R12 each row of the table, word for word', () => {
    expect(map(1, { kind: 'dateInvalid', field: 'start' })).toEqual([{ field: 'start', message: 'Enter a real date.' }])
    expect(map(3, { kind: 'asOfOutsidePlan' })).toEqual([{ field: 'asOf', message: 'Choose a day inside the plan.' }])
    expect(map(4, { kind: 'amountInvalid', field: 'cash' })).toEqual([
      { field: 'cash', message: 'Enter an amount from $0 to $999,999.99.' },
    ])
    expect(map(5, { kind: 'notApplicableNotAllowed', field: 'card' })).toEqual([
      { field: 'card', message: 'Enter an amount from $0 to $999,999.99.' },
    ])
    const withW: ContinueDraft = {
      ...draft,
      withdrawals: [{ key: 'w1', on: day(7), cashReceived: money('1'), fee: money('1') }],
    }
    expect(mapReturnErrors(withW, [{ line: 7, rejection: { kind: 'withdrawalAfterPlanEnd' } }])).toEqual([
      { field: 'w:w1:on', message: 'This date is after the plan ends. Choose a day inside the plan.' },
    ])
    expect(map(9, { kind: 'labelEmpty' })).toEqual([{ field: 'c:newc1:label', message: 'Write what this cost is.' }])
    expect(map(9, { kind: 'labelTooLong' })).toEqual([
      { field: 'c:newc1:label', message: 'Keep this to 60 characters or fewer.' },
    ])
    expect(map(9, { kind: 'amountInvalid', field: 'amount' })).toEqual([
      { field: 'c:newc1:amount', message: 'Enter an amount from $0 to $999,999.99.' },
    ])
    expect(map(9, { kind: 'dateBeforePlanStart' })).toEqual([
      { field: 'c:newc1:on', message: 'This date is before Day 1. Choose Day 1 or later.' },
    ])
    expect(map(9, { kind: 'rangeReversed' })).toEqual([
      { field: 'c:newc1:last', message: 'The last day is before the first day.' },
    ])
    expect(map(9, { kind: 'dayOutsidePlan', field: 'first' })).toEqual([
      { field: 'c:newc1:first', message: 'Choose a day inside the plan.' },
    ])
    expect(map(9, { kind: 'assignmentNotPermitted' })).toEqual([
      { field: 'c:newc1:assigned', message: 'This cost cannot be paid from that pocket. Choose again.' },
    ])
    expect(map(11, { kind: 'timingTotalMismatch' })).toEqual([
      { field: 't:t1:first', message: 'Enter an amount less than the cost.' },
    ])
    expect(map(11, { kind: 'timingLaterNotAfter' })).toEqual([
      { field: 't:t1:later', message: "The later day must be after the cost's day." },
    ])
    expect(map(11, { kind: 'timingInstallmentShape' })).toEqual([
      { field: 't:t1:shape', message: 'Choose how it was proposed.' },
    ])
    expect(map(11, { kind: 'timingKindNotAllowed' })).toEqual([
      { field: 't:t1:cost', message: 'Choose the cost line for this request.' },
    ])
    const owed: ContinueDraft = { ...draft, stillOwed: [{ key: 's1', costKey: 'newc3', due: day(5), on: day(7) }] }
    expect(mapReturnErrors(owed, [{ line: 11, rejection: { kind: 'notPastOccurrence' } }])).toEqual([
      { field: 's:s1:due', message: 'This is not a day that cost was due before the day I counted.' },
    ])
    expect(mapReturnErrors(owed, [{ line: 11, rejection: { kind: 'stillOwedBeforeCount' } }])).toEqual([
      { field: 's:s1:on', message: 'Choose the day I counted, or a later day.' },
    ])
    const acted: ContinueDraft = { ...draft, actions: [{ key: 'a1', record: newRecordDraft() }] }
    expect(mapReturnErrors(acted, [{ line: 13, rejection: { kind: 'actionRouteInvalid' } }])).toEqual([
      { field: 'act:a1:subject', message: GENERIC },
    ])
    expect(map(9, { kind: 'noPlan' })).toEqual([{ field: 'c:newc1:label', message: GENERIC }])
    expect(map(6, { kind: 'noPlan' })).toEqual([{ field: 'cardAccess', message: GENERIC }])

    const hDraft = renee(
      {
        hardship: {
          ...newHardshipBlock(),
          costKey: 'newc2',
          status: 'confirmedEffective',
          proposed: money('15'),
          confirmedPayment: money('15'),
          confirmedFrom: day(9),
          confirmedThrough: day(9),
          confirmedOn: day(2),
          extras: [{ key: 'x1', amount: money('5'), on: day(10) }],
        },
        bank: { checking: account('200', true), savings: account('', false) },
        actions: [{ key: 'a1', record: newRecordDraft() }],
      },
      1,
    )
    const mapH = (line: number, rejection: ReturnError['rejection']) => mapReturnErrors(hDraft, [{ line, rejection }])
    for (const kind of [
      'hardshipKindNotAllowed',
      'hardshipIssuerNotAllowed',
      'hardshipRequestExists',
      'unknownCost',
    ] as const) {
      expect(mapH(10, { kind })).toEqual([{ field: 'h:cost', message: 'Choose the cost line for this request.' }])
    }
    expect(mapH(10, { kind: 'hardshipTermInvalid' })).toEqual([{ field: 'h:unknownTerms', message: GENERIC }])
    expect(mapH(10, { kind: 'amountInvalid', field: 'proposed' })).toEqual([
      { field: 'h:proposed', message: 'Enter an amount from $0 to $999,999.99.' },
    ])
    expect(mapH(10, { kind: 'amountInvalid', field: 'payment' })).toEqual([
      { field: 'h:payment', message: 'Enter an amount from $0 to $999,999.99.' },
    ])
    expect(mapH(10, { kind: 'confirmationMissing' })).toEqual([
      { field: 'h:payment', message: 'Enter the confirmed payment for this status.' },
    ])
    expect(mapH(10, { kind: 'extraInvalid', index: 0, field: 'amount' })).toEqual([
      { field: 'h:x:x1:amount', message: 'Enter an amount from $0 to $999,999.99.' },
    ])
    expect(mapH(10, { kind: 'extraInvalid', index: 0, field: 'on' })).toEqual([
      { field: 'h:x:x1:on', message: 'Enter a real date.' },
    ])
    expect(mapH(10, { kind: 'tooManyExtras' })).toEqual([{ field: 'h:add-extra', message: GENERIC }])
    // Line 9 Essentials, 10 Credit card minimum, 11 Card bill request, 12 Checking, 13 Action 1.
    expect(mapH(12, { kind: 'amountInvalid', field: 'bank' })).toEqual([
      { field: 'bank:checking', message: 'Enter an amount from $0 to $999,999.99.' },
    ])
    expect(mapH(13, { kind: 'actionRouteInvalid' })).toEqual([{ field: 'act:a1:subject', message: GENERIC }])
  })
})

const ERROR_MESSAGES = [
  'Enter the date for Day 1.',
  'Enter a real date.',
  'Choose the day for line 3.',
  "Enter the amount for line 4, or choose I don't know.",
  "Enter the amount for line 5, or choose I don't know or No card.",
  'Choose what line 6 says.',
  'Choose the day of the withdrawal.',
  'Enter the cash received.',
  'Enter the cash received as an amount above $0.',
  "Enter the fee, or choose I don't know.",
  'A withdrawal needs a card. The card line says No card.',
  'A withdrawal needs a card that can be used. Card access is not marked Available.',
  "Choose the day, or choose I don't know.",
  'Enter the date.',
  "Enter the amount, or choose I don't know.",
  'Write what this cost is.',
  'This date is before Day 1. Choose Day 1 or later.',
  'Choose the cost line.',
  'Choose the day it was due.',
  'Choose a day before the day I counted.',
  'Choose the day it counts on.',
  'Choose the day I counted, or a later day.',
  'This day is already listed for this cost.',
  'Choose the cost line for this request.',
  'Choose the status on my sheet.',
  'Choose how it was proposed.',
  'Choose how part of it was agreed.',
  'Enter the amount paid on the original day.',
  'Enter the agreed amount paid on the original day.',
  'Enter an amount above $0.',
  'Enter an amount less than the cost.',
  'Choose the later day.',
  'Choose the agreed later day.',
  "The later day must be after the cost's day.",
  'This is not a day that cost was due before the day I counted.',
  'Keep this to 60 characters or fewer.',
  'Enter an amount from $0 to $999,999.99.',
  'Choose a day inside the plan.',
  'This date is after the plan ends. Choose a day inside the plan.',
  'The last day is before the first day.',
  'This cost cannot be paid from that pocket. Choose again.',
  "Enter the proposed payment, or choose I don't know.",
  'Enter the confirmed payment for this status.',
  'Choose the day the confirmed payment starts.',
]

const RECORD_MESSAGES = [
  recordWords.errSubject,
  recordWords.errRoute,
  recordWords.errChannel,
  recordWords.errDayPlan,
  recordWords.errDayNoPlan,
  recordWords.errDateEmpty,
  recordWords.errDateReal,
  parseMessage('notANumber'),
  parseMessage('negative'),
  parseMessage('tooManyDecimals'),
  parseMessage('tooLarge'),
]

describe('the fixed strings', () => {
  test('U16 no string is empty and none meets a banned phrase', () => {
    const plan = { start: '2026-12-01', lengthDays: 14 as const }
    const texts: string[] = [
      ...Object.values(continueWords).filter((value): value is string => typeof value === 'string'),
      continueWords.repeated(['Food', 'Bus']),
      continueWords.rest('$37'),
      continueWords.agreedRest('$20'),
      continueWords.paidLegend({ on: '2026-12-05', cents: 2300 }, plan),
      continueWords.questionLegend('Phone', 'amount not known', 'Day 3, Thu Dec 3'),
      continueWords.lineName(9, 'Food'),
      continueWords.noRequestNote(11, 'Family contribution'),
      ...ERROR_MESSAGES,
      ...RECORD_MESSAGES,
    ]
    for (const error of continueErrors(newContinueDraft())) expect(ERROR_MESSAGES).toContain(error.message)
    for (const text of texts) {
      expect(text).not.toBe('')
      expect(findBannedPhrases(text)).toEqual([])
    }
    expect(continueWords.paidLegend({ on: '2026-12-05', cents: 2300 }, plan)).toBe(
      'Paid or not: $23 on Day 5, Sat Dec 5',
    )
    expect(continueWords.questionLegend('Phone', 'amount not known', 'Day 3, Thu Dec 3')).toBe(
      'Phone, amount not known, due Day 3, Thu Dec 3',
    )
  })
})

// Rows EC1 to EC4 of ticket 47: line 2 is a whole number of days. Expected values are the ticket's literals.
const ERROR = 'Enter a whole number of days from 1 to 180.'
const typedDraft = (text: string): ContinueDraft =>
  setContinueLength({ ...newContinueDraft(), start: '2026-12-01', asOf: day(1) }, text)

describe('line 2, the plan length', () => {
  test('EC1 a whole number from 1 to 180 is accepted, anything else is refused beside the field', () => {
    const ten = typedDraft('10')
    expect(ten.lengthDays).toBe(10)
    expect(continueErrors(ten).filter((e) => e.field === 'lengthDays')).toEqual([])
    for (const text of ['0', '181', '14.5', 'abc', '', ' ', '-3', '1e1']) {
      const draft = typedDraft(text)
      expect(continueErrors(draft).filter((e) => e.field === 'lengthDays')).toEqual([
        { field: 'lengthDays', message: ERROR },
      ])
    }
    expect(continueErrors(typedDraft('180')).filter((e) => e.field === 'lengthDays')).toEqual([])
    expect(continueErrors(typedDraft('1')).filter((e) => e.field === 'lengthDays')).toEqual([])
  })

  test('a bad length leaves the length where it was', () => {
    const draft = setContinueLength(typedDraft('10'), '181')
    expect(draft.lengthDays).toBe(10)
    expect(draft.lengthText).toBe('181')
  })

  test('F2 typing line 2 one digit at a time changes no other answer', () => {
    const start: ContinueDraft = { ...newContinueDraft(), start: '2026-12-01', asOf: day(5), lengthDays: 14 }
    const oneDay = setContinueLength(start, '1')
    expect(oneDay.asOf).toEqual(day(5))
    expect(continueErrors(oneDay).filter((e) => e.field === 'asOf')).toEqual([
      { field: 'asOf', message: 'Choose a day inside the plan.' },
    ])
    const eighteen = setContinueLength(oneDay, '18')
    expect(eighteen.asOf).toEqual(day(5))
    expect(eighteen.lengthDays).toBe(18)
    expect(continueErrors(eighteen).filter((e) => e.field === 'asOf')).toEqual([])
  })

  test('F2 a typo in line 2 survives an edit of line 1, with its error', () => {
    const typo = typedDraft('1O')
    const edited = setContinuePlan(typo, '2026-12-02', typo.lengthDays)
    expect(edited.lengthText).toBe('1O')
    expect(continueErrors(edited).filter((e) => e.field === 'lengthDays')).toEqual([
      { field: 'lengthDays', message: ERROR },
    ])
  })

  test('F7 line 2 takes what the sheet prints: spaces and a trailing day or days', () => {
    for (const [text, days] of [
      [' 21 ', 21],
      ['10 days', 10],
      ['1 day', 1],
      ['180 days', 180],
      ['14 Days', 14],
    ] as const) {
      const draft = typedDraft(text)
      expect(draft.lengthDays).toBe(days)
      expect(continueErrors(draft).filter((e) => e.field === 'lengthDays')).toEqual([])
    }
    for (const text of ['0 days', '181 days', '5 daysx', 'days', '12 weeks'])
      expect(continueErrors(typedDraft(text)).filter((e) => e.field === 'lengthDays')).toEqual([
        { field: 'lengthDays', message: ERROR },
      ])
  })

  test('EC2 a 10 day plan typed in comes back as the same plan and the same Check line', () => {
    const draft: ContinueDraft = {
      ...typedDraft('10'),
      cash: money('100'),
      card: { text: '', choice: 'noCard' },
      costs: [food({ amount: money('10'), first: day(1), last: { kind: 'planEnd' }, permitted: 'cash' })],
    }
    const built = figures(draft)
    expect(built.result.values.planLength).toBe(10)
    expect(built.session.plan).toEqual({ start: '2026-12-01', lengthDays: 10 })
    expect(built.figures.endLabel).toBe('End of plan, Day 10, Thu Dec 10')
    expect(built.figures.end.figure).toBe('$0')
  })

  test('EC3 14 and 21 typed give the plans the old choices gave', () => {
    for (const days of [14, 21]) {
      const built = figures({ ...e1(), ...setContinueLength(e1(), String(days)) })
      expect(built.session.plan).toEqual({ start: '2026-12-01', lengthDays: days })
    }
  })

  test('EC4 a line 2 of 181 that reaches the replay is mapped to the field', () => {
    const values = { ...figures(e1()).result.values, planLength: 181 }
    const replay = replayReturnValues(values)
    if (replay.result.ok) throw new Error('accepted')
    expect(mapReturnErrors(e1(), replay.result.errors)).toEqual([{ field: 'lengthDays', message: ERROR }])
  })
})

const account = (text: string, counted: boolean) => ({ amount: money(text), counted })
const bankFood = (): CostDraft => ({
  ...newCostDraft('newc1'),
  label: 'Food',
  amount: money('10'),
  when: 'daily',
  first: day(1),
  last: { kind: 'planEnd' },
  permitted: 'bank',
})
const typedBank = (over: Partial<ContinueDraft> = {}): ContinueDraft => ({
  ...newContinueDraft(),
  start: '2026-12-01',
  asOf: day(1),
  cash: money('40'),
  card: { text: '', choice: 'noCard' },
  bank: { checking: account('200', true), savings: account('500', false) },
  costs: [bankFood()],
  ...over,
})

describe('bank accounts on Continue my work (ticket 46)', () => {
  test('KP4 the values carry the accounts after the cost line', () => {
    const values = returnValuesOf(typedBank())
    expect(values.bank).toEqual({
      checking: { amount: { kind: 'known', cents: 20000 }, counted: true },
      savings: { amount: { kind: 'known', cents: 50000 }, counted: false },
    })
    expect(values.costs.map((c) => c.line)).toEqual([9])
    expect('bank' in returnValuesOf({ ...typedBank(), bank: blankBank() })).toBe(false)
  })

  test('KP5 a cost set to Bank only rebuilds as bank', () => {
    const { session } = figures(typedBank())
    expect(session.costs[0]).toMatchObject({ permitted: 'bank', assigned: 'bank' })
  })

  test('KP6 the typed lines rebuild the session, and the Check line is the sheet', () => {
    let original: Session = emptySession
    for (const command of [
      { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
      {
        type: 'setSnapshot',
        snapshot: {
          time: null,
          cash: { kind: 'known', cents: 4000 },
          card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
          bank: {
            checking: { amount: { kind: 'known', cents: 20000 }, counted: true },
            savings: { amount: { kind: 'known', cents: 50000 }, counted: false },
          },
        },
      },
      {
        type: 'addCost',
        cost: {
          label: 'Food',
          amount: { kind: 'known', cents: 1000 },
          schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
          permitted: 'bank',
          assigned: 'unassigned',
          kind: 'everyday',
          issuer: 'notApplicable',
        },
      },
    ] as const) {
      const done = apply(original, command)
      if (!done.ok) throw new Error(`rejected ${done.rejection.kind}`)
      original = done.session
    }
    const built = figures(typedBank())
    expect(built.session.snapshot).toEqual({ ...original.snapshot, time: null })
    expect(built.session.costs).toEqual(original.costs)
    expect(built.figures).toEqual(weekSheetFigures(original))
  })

  test('KP7 the tick on with no amount is refused beside that account', () => {
    expect(continueErrors(typedBank({ bank: { checking: account('', true), savings: account('', false) } }))).toEqual([
      { field: 'bank:checking', message: "Enter an amount for this account, or choose I don't know." },
    ])
  })

  test('KP8 a rejection at a bank line maps to that account, not a generic line', () => {
    const draft = typedBank()
    const values = { ...returnValuesOf(draft) }
    const rejection = { kind: 'amountInvalid', field: 'bank' } as const
    expect(mapReturnErrors(draft, [{ line: 10, rejection }])).toEqual([
      { field: 'bank:checking', message: 'Enter an amount from $0 to $999,999.99.' },
    ])
    expect(mapReturnErrors(draft, [{ line: 11, rejection }])).toEqual([
      { field: 'bank:savings', message: 'Enter an amount from $0 to $999,999.99.' },
    ])
    const only = typedBank({ bank: { checking: account('', false), savings: account('500', true) } })
    expect(mapReturnErrors(only, [{ line: 10, rejection }])[0]?.field).toBe('bank:savings')
    expect(values.bank?.checking?.counted).toBe(true)
  })

  test('an action summary rejection is still found after the bank lines', () => {
    const draft = typedBank({ actions: [newActionBlock('a1')] })
    const rejection = { kind: 'actionRouteInvalid' } as const
    expect(mapReturnErrors(draft, [{ line: 12, rejection }])[0]?.field).toBe('act:a1:subject')
  })
})
