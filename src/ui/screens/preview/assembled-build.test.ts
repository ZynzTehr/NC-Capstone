// Unit suite assembled-build: rows U1 to U19 of ticket 24, written for the build as it is. The card bill request and the
// card guide (tickets 18 to 21) were never built, so the rows and the halves of rows that need them are test.skip, each with
// the reason in its name. Every expected value is a literal worked by hand in the ticket (the Both person's table) or a string
// the owner fixed; none is computed by the code under test.
import { afterEach, describe, expect, test, vi } from 'vite-plus/test'
import { siteUrl } from '../../../../app.config'
import { findBannedPhrases } from '../../../packages/content/banned-phrases'
import {
  apply,
  danaAgreed37Session,
  danaAsked37Session,
  danaExampleSession,
  danaPartAgreed20Session,
  danaRefused37Session,
  emptySession,
  forecast,
  toForecastInput,
  type ActionInput,
  type ApplyResult,
  type Command,
  type CostInput,
  type Session,
  type TimingStatus,
} from '../../../packages/domain'
import {
  returnLines,
  checkLine,
  toPlainText,
  weekSheet,
  type Block,
  type SheetFooter,
  type SheetModel,
  type SheetSection,
  type WeekSheetOptions,
} from '../../../packages/sheets/index'
import { footerRoom, footerText } from '../../parts/footer-text'
import { toEntryDraft, submitEntry, type EntryDraft } from '../enter/entry-form'
import { draftOfSession, requestCanShow } from '../request/request-form'
import { clearWork } from '../clear/clear-work'
import { emptyAnswers } from '../guided/guided-form'
import { newContinueDraft } from '../continue/continue-form'
import { newUpdateDraft } from '../update/update-form'
import { createWrenHolder } from '../../wren/wren-holder'
import { createCardBillHolder } from '../../shell/card-bill-slot'
import { createContinueHolder } from '../../shell/continue-slot'
import { createEntryHolder } from '../../shell/entry-slot'
import { createGuidedHolder } from '../../shell/guided-slot'
import { dropWork, emptySubject, type Memory } from '../../shell/memory'
import { createQuestionHolder } from '../../shell/question-slot'
import { createRequestHolder } from '../../shell/request-slot'
import { createUpdateHolder } from '../../shell/update-slot'
import { sectionOptionsFor, startSectionsFor } from '../week-sheet/section-options'
import { buildSheet } from './build-sheet'

afterEach(() => {
  vi.useRealTimers()
})

const MINUS = '−'
const FOOTER: SheetFooter = { siteUrl: 'site.invalid', printDate: '2026-12-02', versions: [] }
const FIVE: WeekSheetOptions = {
  sections: ['balances', 'costs', 'firstGap', 'returnBlock', 'handwriting'],
  applicationFacts: [],
}
const EVERY: WeekSheetOptions = {
  sections: [
    'balances',
    'costs',
    'firstGap',
    'requests',
    'actionSummaries',
    'applicationSummary',
    'returnBlock',
    'resumeCode',
    'handwriting',
  ],
  applicationFacts: ['cash', 'card', 'expectedPay'],
}
const CLOSING = 'A request changes nothing until someone agrees. Money moved to a later day is still owed.'
const ZERO_IF_AGREED =
  'If this is agreed, the plan ends with $0 left. That leaves no room for a cost that is not on my list, and the money moved to a later day is still owed.'
const END = 'End of plan, Day 14, Mon Dec 14: '

const known = (cents: number) => ({ kind: 'known', cents }) as const
const run = (session: Session, ...commands: Command[]): Session => {
  let current = session
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
    current = result.session
  }
  return current
}

const unknownDay = { kind: 'unknown' } as const
const notDone = { reported: false, on: unknownDay } as const
const help: ActionInput = {
  subject: 'assistance',
  routeId: 'california',
  channel: 'online',
  started: { reported: true, on: { kind: 'known', date: '2026-12-02' } },
  submitted: { reported: true, on: unknownDay },
  evidenceHeld: false,
  verificationRequested: notDone,
  response: notDone,
  issued: 'unknown',
  usable: 'unknown',
  access: 'notApplicable',
  note: null,
}
const cardRecord: ActionInput = {
  subject: 'cardBalanceReturn',
  routeId: null,
  channel: null,
  started: notDone,
  submitted: { reported: true, on: unknownDay },
  evidenceHeld: false,
  verificationRequested: notDone,
  response: notDone,
  issued: 'unknown',
  usable: 'no',
  access: 'unavailable',
  note: null,
}
/** The help record and the card record as ticket 22 defines them. */
const records = (session: Session): Session =>
  run(session, { type: 'addAction', action: help }, { type: 'addAction', action: cardRecord })

const essentials: CostInput = {
  label: 'Essentials',
  amount: known(1000),
  schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'everyday',
  issuer: 'notApplicable',
}
const family: CostInput = {
  label: 'Family contribution',
  amount: known(6000),
  schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-05' } },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'voluntaryHousehold',
  issuer: 'notApplicable',
}
const minimum: CostInput = {
  label: 'Credit card minimum',
  amount: known(4000),
  schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-09' } },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'currentCardMinimum',
  issuer: 'original',
}
/** The Both person: c1 Essentials, c2 Family contribution, c3 Credit card minimum. */
const both = (cash: number): Session =>
  run(
    emptySession,
    { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
    {
      type: 'setSnapshot',
      snapshot: { time: null, cash: known(cash * 100), card: { amount: { kind: 'notApplicable' }, access: 'unknown' } },
    },
    { type: 'addCost', cost: essentials },
    { type: 'addCost', cost: family },
    { type: 'addCost', cost: minimum },
  )
const SPLIT_37 = [
  { on: '2026-12-05', cents: 2300 },
  { on: '2026-12-15', cents: 3700 },
]
/** The timing request on c2 with the Dana split, in the given status. */
const timing = (session: Session, status: TimingStatus, proposed = SPLIT_37): Session =>
  run(session, { type: 'addTimingRequest', costId: 'c2', proposed }, { type: 'setTimingStatus', costId: 'c2', status })
const bothAsked = (cash: number) => timing(both(cash), 'asked')

const build = (session: Session, options: WeekSheetOptions, footer: SheetFooter = FOOTER): SheetModel => {
  const model = weekSheet(session, options, footer)
  if (model === null) throw new Error('no sheet')
  return model
}
const sectionOf = (model: SheetModel, id: string): SheetSection => {
  const found = model.sections.find((candidate) => candidate.id === id)
  if (found === undefined) throw new Error(`no section ${id}`)
  return found
}
const ids = (model: SheetModel): string[] => model.sections.map((one) => one.id)
const texts = (section: SheetSection): string[] =>
  section.blocks.flatMap((block): string[] => {
    if (block.kind === 'paragraph') return [block.text]
    if (block.kind === 'fields')
      return [
        block.heading ?? '',
        ...block.rows.map(
          (row) =>
            `${row.label}: ${row.cell.kind === 'tag' ? `[${row.cell.word}]` : row.cell.kind === 'text' ? row.cell.text : ''}`,
        ),
      ]
    return []
  })
const rowText = (section: SheetSection, label: string): string => {
  for (const block of section.blocks) {
    if (block.kind !== 'fields') continue
    const row = block.rows.find((candidate) => candidate.label === label)
    if (row === undefined) continue
    if (row.cell.kind === 'text') return row.cell.text
    if (row.cell.kind === 'money') return row.cell.figure
  }
  throw new Error(`no row ${label}`)
}
/** The money figure of a day of the printed calendar, by its date number. */
function dayOf(model: SheetModel, day: number): string {
  const calendar = sectionOf(model, 'costs').blocks.find(
    (block): block is Extract<Block, { kind: 'calendar' }> => block.kind === 'calendar',
  )
  if (calendar === undefined) throw new Error('no calendar')
  for (const cell of calendar.weeks.flat()) {
    if (cell.date !== null && cell.date.endsWith(String(day)) && Number(cell.date.replace(/\D/g, '')) === day) {
      if (cell.figure?.kind === 'money') return cell.figure.figure
    }
  }
  throw new Error(`no figure for day ${day}`)
}

describe('assembled build, the sheet', () => {
  test('U1 the printed sections follow one order, and the boxes follow another', () => {
    const session = records(bothAsked(200))
    const all = build(session, { ...EVERY, actionIds: ['a4', 'a5'] })
    expect(ids(all)).toEqual([
      'plan',
      'balances',
      'costs',
      'firstGap',
      'requests',
      'actionSummaries',
      'applicationSummary',
      'returnBlock',
      'resumeCode',
      'handwriting',
    ])
    // With only the five defaults and a request held, the request is on the paper only when its box is ticked.
    expect(ids(build(session, FIVE))).toEqual(['plan', 'balances', 'costs', 'firstGap', 'returnBlock', 'handwriting'])
    // The boxes of rule S6: the request box comes after First gap, and the action box is last.
    expect(sectionOptionsFor(session).map((option) => option.label)).toEqual([
      'Assets',
      'Costs and the calendar',
      'First gap and payment restrictions',
      'Requests and their terms',
      'Return values, to continue on the website',
      'Code to continue later',
      'Handwriting space',
      'Facts for an official application (money on hand, not income)',
      'Questions about getting my card balance back',
      'Questions about bank accounts',
      'Action summaries (what I wrote down on Record what happened)',
    ])
    // A session with a request starts with the request box ticked and the code box unticked.
    expect(startSectionsFor(session)).toEqual([
      'balances',
      'costs',
      'firstGap',
      'returnBlock',
      'handwriting',
      'requests',
    ])
    expect(sectionOptionsFor(both(200)).map((option) => option.label)).not.toContain('Requests and their terms')
  })

  test('U2 the numbered lines run on from the last cost line with no repeat and no gap', () => {
    const lines = returnLines(records(danaAgreed37Session), [], { actionIds: ['a5', 'a6'] })
    if (lines === null) throw new Error('no lines')
    expect(lines.map((line) => line.number)).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
      '10',
      '11',
      '12',
      '13',
      '14',
      '15',
      '',
      '',
    ])
    expect(lines.slice(8, 15).map((line) => line.label)).toEqual([
      'Food',
      'Bus',
      'Contact',
      'Family contribution',
      'Request for line 12, Family contribution',
      'California, Online',
      'Card balance return',
    ])
    expect(lines.slice(-2).map((line) => line.label)).toEqual(['Source versions', 'Check'])
  })

  test('U3 the request line of the Both person follows her cost lines, and the records follow it', () => {
    const lines = returnLines(records(timing(both(200), 'agreedInFull')), [], { actionIds: ['a4', 'a5'] })
    if (lines === null) throw new Error('no lines')
    const numbered = lines.filter((line) => line.number !== '')
    expect(numbered.map((line) => Number(line.number))).toEqual(Array.from({ length: 14 }, (_, index) => index + 1))
    expect(numbered.slice(8).map((line) => line.label)).toEqual([
      'Essentials',
      'Family contribution',
      'Credit card minimum',
      'Request for line 10, Family contribution',
      'California, Online',
      'Card balance return',
    ])
  })

  test('U4 the plain text keeps the request line, the Source versions row, the Check line and the closing sentence in order', () => {
    const session = records(timing(both(200), 'agreedInFull'))
    const text = toPlainText(
      build(session, { sections: ['returnBlock'], applicationFacts: [], actionIds: ['a4', 'a5'] }),
    )
    const order = [
      '10. Family contribution: ',
      '11. Credit card minimum: ',
      `12. Request for line 10, Family contribution: Status: [AGREED IN FULL]; Proposed: $23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026; In effect: $23 on Day 5, Sat Dec 5 (not paid); $37 on Tue Dec 15, 2026 (not paid)`,
      '13. California, Online: ',
      '14. Card balance return: ',
      'Source versions: california, version 2',
      `Check: ${END}${MINUS}$3 short. First short day: Day 14, Mon Dec 14, ${MINUS}$3 short.`,
      'After re-entering these values, compare the Check line with what the website shows.',
    ]
    let from = 0
    for (const part of order) {
      const at = text.indexOf(part, from)
      expect(at, part).toBeGreaterThanOrEqual(from)
      from = at + part.length
    }
    expect(text).not.toContain('Request block')
  })

  test('U5 the footer versions and the Source versions row are the same list, each once, in the same order', () => {
    vi.setSystemTime(new Date('2026-12-02T12:00:00'))
    const session = records(bothAsked(200))
    const model = buildSheet(
      {
        kind: 'weekSheet',
        ref: null,
        options: { ...EVERY, sections: ['requests', 'actionSummaries', 'returnBlock'], actionIds: ['a4', 'a5'] },
      },
      session,
    )
    // The timing request record is on neither. The help record's route is the one version, and the card record names none.
    expect(model.footer.versions).toEqual([{ id: 'california', version: 2 }])
    const rows = returnLines(session, model.footer.versions, { actionIds: ['a4', 'a5'] })
    expect(rows?.find((row) => row.label === 'Source versions')?.value).toBe('california, version 2')
    expect(rowText(sectionOf(model, 'returnBlock'), 'Source versions')).toBe('california, version 2')
  })

  test('U6 a sheet with no version lists none, and the footer has no Versions part', () => {
    vi.setSystemTime(new Date('2026-12-02T12:00:00'))
    const only = buildSheet(
      { kind: 'weekSheet', ref: null, options: { sections: ['requests', 'returnBlock'], applicationFacts: [] } },
      bothAsked(200),
    )
    expect(only.footer.versions).toEqual([])
    expect(footerText(only.footer)).not.toContain('Versions:')
    expect(rowText(sectionOf(only, 'returnBlock'), 'Source versions')).toBe('None used on this sheet')
    const plain = buildSheet(
      { kind: 'weekSheet', ref: null, options: { sections: ['returnBlock'], applicationFacts: [] } },
      danaExampleSession,
    )
    expect(plain.footer.versions).toEqual([])
    expect(rowText(sectionOf(plain, 'returnBlock'), 'Source versions')).toBe('None used on this sheet')
    const asked = buildSheet(
      { kind: 'weekSheet', ref: null, options: { sections: ['requests', 'returnBlock'], applicationFacts: [] } },
      danaAsked37Session,
    )
    expect(asked.footer.versions).toEqual([])
    expect(rowText(sectionOf(asked, 'returnBlock'), 'Source versions')).toBe('None used on this sheet')
  })

  test('U7 the request sheet carries the timing request record and no other version', () => {
    vi.setSystemTime(new Date('2026-12-02T12:00:00'))
    const sheet = buildSheet({ kind: 'timingRequest', ref: 'c4' }, danaAsked37Session, false, {
      requestRole: 'family',
      requestWording: null,
    })
    expect(sheet.footer.versions).toEqual([{ id: 'timing-request', version: 1 }])
  })

  test('U8 the requests section holds each block with its paragraph, then the closing line once', () => {
    const section = sectionOf(build(bothAsked(200), { ...FIVE, sections: ['requests'] }), 'requests')
    const lines = texts(section)
    expect(lines[0]).toBe('Family contribution')
    expect(lines.filter((line) => line === CLOSING)).toHaveLength(1)
    expect(lines.at(-1)).toBe(CLOSING)
    // With no timing request the section is not on the paper, so there is no closing line.
    expect(ids(build(both(200), { ...FIVE, sections: ['requests', 'returnBlock'] }))).not.toContain('requests')
  })

  test('U9 the zero line is under its own request, once, and says nothing of safety', () => {
    const proposed = [
      { on: '2026-12-05', cents: 3500 },
      { on: '2026-12-15', cents: 2500 },
    ]
    const section = sectionOf(
      build(timing(both(215), 'asked', proposed), { ...FIVE, sections: ['requests'] }),
      'requests',
    )
    const lines = texts(section)
    expect(lines.filter((line) => line === ZERO_IF_AGREED)).toHaveLength(1)
    expect(lines.indexOf(ZERO_IF_AGREED)).toBeGreaterThan(
      lines.findIndex((line) => line.startsWith('If this is agreed in full')),
    )
    expect(rowText(section, 'If nothing changes')).toBe(
      `${END}${MINUS}$25 short. First short day: Day 12, Sat Dec 12, ${MINUS}$5 short.`,
    )
    expect(rowText(section, 'If this is agreed in full')).toBe(`${END}$0. First short day: none inside this plan.`)
    const plain = lines.join(' ')
    for (const word of ['safe', 'covered', 'fine', 'savings'])
      expect(plain).not.toMatch(new RegExp(`\\b${word}\\b`, 'i'))
    expect(findBannedPhrases(plain)).toEqual([])
  })

  test('U10 the Check line follows the state of the timing request', () => {
    expect(checkLine(timing(both(200), 'asked'))).toBe(
      `${END}${MINUS}$40 short. First short day: Day 11, Fri Dec 11, ${MINUS}$10 short.`,
    )
    expect(checkLine(timing(both(200), 'agreedInFull'))).toBe(
      `${END}${MINUS}$3 short. First short day: Day 14, Mon Dec 14, ${MINUS}$3 short.`,
    )
    expect(checkLine(timing(both(200), 'refused'))).toBe(
      `${END}${MINUS}$40 short. First short day: Day 11, Fri Dec 11, ${MINUS}$10 short.`,
    )
  })

  test('U11 the figures of the sheet agree with the hand-worked table for the Both person', () => {
    const neither = build(both(200), FIVE)
    const agreed = build(timing(both(200), 'agreedInFull'), FIVE)
    expect([dayOf(neither, 5), dayOf(neither, 9), dayOf(neither, 14)]).toEqual(['$90', '$10', `${MINUS}$40 short`])
    expect([dayOf(agreed, 5), dayOf(agreed, 9), dayOf(agreed, 14)]).toEqual(['$127', '$47', `${MINUS}$3 short`])
    expect(rowText(sectionOf(agreed, 'firstGap'), 'Gap through Day 14, Mon Dec 14')).toBe('$3')
    expect(rowText(sectionOf(neither, 'firstGap'), 'Gap through Day 14, Mon Dec 14')).toBe('$40')
    const owed = sectionOf(agreed, 'firstGap').blocks.flatMap((block) => (block.kind === 'fields' ? block.rows : []))
    expect(owed.find((row) => row.label === 'Family contribution')?.cell).toEqual({
      kind: 'text',
      text: '$37 on Tue Dec 15, 2026',
    })
    expect(
      sectionOf(neither, 'firstGap')
        .blocks.flatMap((block) => (block.kind === 'fields' ? block.rows : []))
        .some((row) => row.label === 'Family contribution'),
    ).toBe(false)
  })

  test.skip('U12 each request kind computed on top of the other needs the card bill request (tickets 18 to 21 were never built)', () => {})

  test('U13 every status word on a sheet is one of the timing request words, and no sheet says anything banned', () => {
    vi.setSystemTime(new Date('2026-12-02T12:00:00'))
    const WORDS = new Set([
      'DRAFTED',
      'WAITING FOR AN ANSWER',
      'AGREED IN FULL',
      'AGREED TO SOMETHING DIFFERENT',
      'REFUSED',
      'NO ANSWER',
    ])
    const states: Session[] = [
      timing(both(200), 'drafted'),
      timing(both(200), 'asked'),
      timing(both(200), 'agreedInFull'),
      timing(both(200), 'refused'),
      timing(both(200), 'noAnswer'),
      danaPartAgreed20Session,
      danaRefused37Session,
      records(timing(both(200), 'agreedInFull')),
    ]
    const seen = new Set<string>()
    for (const session of states) {
      const sheets: SheetModel[] = [
        build(session, { ...EVERY, actionIds: session.actionRecords.map((record) => record.id) }),
        buildSheet({ kind: 'weekSheet', ref: null, options: EVERY }, session, true),
      ]
      const costId = session.timingRequests[0]?.costId ?? null
      if (costId !== null) {
        sheets.push(
          buildSheet({ kind: 'timingRequest', ref: costId }, session, false, {
            requestRole: 'family',
            requestWording: null,
          }),
        )
      }
      for (const sheet of sheets) {
        const plain = toPlainText(sheet)
        for (const match of plain.matchAll(/\[([A-Z][A-Z ]+)\]/g)) {
          expect(WORDS.has(match[1] ?? ''), `${match[1]} is a status word`).toBe(true)
          seen.add(match[1] ?? '')
        }
        expect(findBannedPhrases(plain)).toEqual([])
        const section = sheet.sections.map((one) => texts(one).join(' ')).join(' ')
        expect(findBannedPhrases(section)).toEqual([])
      }
    }
    // Each of the six words reaches a sheet in brackets: one printed without them, or not at all, is noticed.
    expect([...seen].toSorted()).toEqual([...WORDS].toSorted())
  })

  test('U14 the footer of the fullest week sheet is three printed lines or fewer', () => {
    const session = records(bothAsked(200))
    const model = build(
      session,
      { ...EVERY, actionIds: ['a4', 'a5'] },
      { siteUrl, printDate: '2026-12-02', versions: [] },
    )
    expect(model.footer.versions).toEqual([{ id: 'california', version: 2 }])
    expect(footerRoom(model.footer)).toBe('three')
  })
})

const make = () => {
  const entry = createEntryHolder()
  const request = createRequestHolder()
  const continueDraft = createContinueHolder()
  const update = createUpdateHolder()
  const guided = createGuidedHolder()
  const cardBill = createCardBillHolder()
  const question = createQuestionHolder()
  const wren = createWrenHolder()
  return { entry, request, continueDraft, update, guided, cardBill, question, wren }
}

describe('assembled build, the entry and the screens that read the session', () => {
  test('U15 a cost with a request cannot change its amount, day or kind, and the entry form says so beside its label', () => {
    const session = bothAsked(200)
    const higher: CostInput = { ...family, amount: known(6100) }
    for (const command of [
      { type: 'editCost', id: 'c2', cost: higher },
      { type: 'removeCost', id: 'c2' },
    ] as const) {
      const result = apply(session, command)
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.rejection.kind).toBe('costHasRequest')
    }
    // An edit of only the label is accepted.
    expect(apply(session, { type: 'editCost', id: 'c2', cost: { ...family, label: 'Family help' } }).ok).toBe(true)
    // The costs with no request are not held.
    expect(apply(session, { type: 'editCost', id: 'c3', cost: { ...minimum, amount: known(4100) } }).ok).toBe(true)
    // The entry form gives its message beside the cost's label.
    const draft: EntryDraft = toEntryDraft(session, '2026-12-01')
    const changed = {
      ...draft,
      costs: draft.costs.map((cost) =>
        cost.id === 'c2' ? { ...cost, amount: { text: '61', choice: 'typed' as const } } : cost,
      ),
    }
    const outcome = submitEntry(changed, session)
    expect(outcome.ok).toBe(false)
    if (!outcome.ok) {
      expect(outcome.errors.find((error) => error.field === 'c:c2:label')?.message).toBe(
        'This cost has a request. Remove the request first to change its amount, day or kind.',
      )
    }
  })

  test('U16 the request screen shows only a household payment', () => {
    const session = bothAsked(200)
    const memory = (costId: string | null): Memory => ({ subject: { ...emptySubject, costId }, session })
    expect(requestCanShow(memory('c3'))).toBe(false)
    expect(requestCanShow(memory('c2'))).toBe(true)
    expect(requestCanShow(memory(null))).toBe(false)
  })

  test.skip('U17 the card bill screen and its held bill need the card bill request (tickets 18 to 21 were never built)', () => {})

  test('U18 only an agreed request gives effective installments, and a refusal gives the original forecast', () => {
    const original = toForecastInput(both(200))
    const refused = toForecastInput(timing(both(200), 'refused'))
    const asked = toForecastInput(timing(both(200), 'asked'))
    const agreed = toForecastInput(timing(both(200), 'agreedInFull'))
    if (original === null || refused === null || asked === null || agreed === null) throw new Error('no forecast input')
    expect(original.effectiveInstallments).toEqual([])
    expect(refused.effectiveInstallments).toEqual([])
    expect(asked.effectiveInstallments).toEqual([])
    expect(agreed.effectiveInstallments).toEqual([{ costId: 'c2', installments: SPLIT_37 }])
    expect(forecast(refused)).toEqual(forecast(original))
    expect(forecast(asked)).toEqual(forecast(original))
  })

  test('U19 Clear my work, a hidden page and a restored page empty every holder of unsaved typing, each alone and all together', () => {
    const write = {
      entry: (h: ReturnType<typeof make>) =>
        h.entry.write({ draft: toEntryDraft(emptySession, '2026-12-01'), session: emptySession, added: 0 }),
      request: (h: ReturnType<typeof make>) =>
        h.request.write('c4', { draft: draftOfSession(danaExampleSession, 'c4'), session: danaExampleSession }),
      continueDraft: (h: ReturnType<typeof make>) => h.continueDraft.write({ draft: newContinueDraft(), stored: null }),
      update: (h: ReturnType<typeof make>) =>
        h.update.write({ draft: newUpdateDraft(danaExampleSession, '2026-12-07'), session: danaExampleSession }),
      guided: (h: ReturnType<typeof make>) => h.guided.write({ answers: emptyAnswers(), step: 2 }),
      wren: (h: ReturnType<typeof make>) => h.wren.add({ ask: 'plan end', word: false, reply: { kind: 'none' } }),
    }
    const held = (h: ReturnType<typeof make>) => ({
      entry: h.entry.read() !== null,
      request: h.request.holds(),
      continueDraft: h.continueDraft.holds(),
      update: h.update.holds(),
      guided: h.guided.holds(),
      wren: h.wren.read().log.length > 0,
    })
    const all = make()
    for (const put of Object.values(write)) put(all)
    expect(held(all)).toEqual({
      entry: true,
      request: true,
      continueDraft: true,
      update: true,
      guided: true,
      wren: true,
    })
    dropWork(all)
    expect(held(all)).toEqual({
      entry: false,
      request: false,
      continueDraft: false,
      update: false,
      guided: false,
      wren: false,
    })
    for (const [name, put] of Object.entries(write)) {
      const alone = make()
      put(alone)
      expect(Object.values(held(alone)).filter(Boolean), `${name} alone is held`).toHaveLength(1)
      dropWork(alone)
      expect(Object.values(held(alone)).filter(Boolean), `${name} alone is emptied`).toHaveLength(0)
    }
    // Only the contract of clearWork is read here: it runs the drop it is given when the clear is accepted, and not when it is
    // refused. That the Clear screen hands it the function that reaches dropWork (shell memory `drop`) is not read in this
    // suite; the browser row N3 reads it for the request holder only, so the other holders are unverified on that path.
    for (const [ok, dropped] of [
      [true, 1],
      [false, 0],
    ] as const) {
      const drop = vi.fn()
      clearWork(
        (): ApplyResult =>
          ok
            ? { ok, session: emptySession, createdId: null }
            : { ok, session: emptySession, rejection: { kind: 'noPlan' } },
        drop,
      )
      expect(drop, `clearWork with ok ${String(ok)}`).toHaveBeenCalledTimes(dropped)
    }
  })

  test.skip('U19b the card bill draft and wording and the guide question are holders only when tickets 19 and 20 are built', () => {})
})

describe('assembled build, rows that need the card bill request', () => {
  test.skip('U2b to U4b, U5b, U6b, U7b, U8b, U9b, U10b to U12b the numbered card bill line, its version, its blocks and its states (tickets 18 to 21 were never built)', () => {})
})
