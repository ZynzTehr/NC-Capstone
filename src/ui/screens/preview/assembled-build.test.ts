// Unit suite assembled-build: rows U1 to U19 of ticket 24, covering timing requests, card bill requests, card guide,
// action records, footer versions, locks, screen pickers, and all memory holders. Every expected value is a literal from
// the PRD tables, a string fixed by tickets 17 to 23 (and 2026-12-08 request-words), or a figure worked by hand in ticket
// 24; none is computed by the code under test.
import { afterEach, describe, expect, test, vi } from 'vite-plus/test'
import { siteUrl } from '../../../../app.config'
import { findBannedPhrases } from '../../../packages/content/banned-phrases'
import { cardGuide } from '../../../packages/content/index'
import {
  apply,
  danaAgreed37Session,
  danaAsked37Session,
  danaExampleSession,
  danaPartAgreed20Session,
  danaRefused37Session,
  emptySession,
  forecast,
  hardshipQuestionIds,
  hardshipStatusOrder,
  toForecastInput,
  type ActionInput,
  type ApplyResult,
  type Command,
  type CostInput,
  type HardshipStatus,
  type Session,
  type TimingStatus,
} from '../../../packages/domain'
import {
  checkLine,
  returnLines,
  toPlainText,
  weekSheet,
  type Block,
  type SheetFooter,
  type SheetModel,
  type SheetSection,
  type WeekSheetOptions,
} from '../../../packages/sheets/index'
import { footerRoom, footerText } from '../../parts/footer-text'
import { createCardBillHolder } from '../../shell/card-bill-slot'
import { createContinueHolder } from '../../shell/continue-slot'
import { createEntryHolder } from '../../shell/entry-slot'
import { createGuidedHolder } from '../../shell/guided-slot'
import { dropWork, emptySubject, type Memory } from '../../shell/memory'
import { createQuestionHolder } from '../../shell/question-slot'
import { createRequestHolder } from '../../shell/request-slot'
import { createUpdateHolder } from '../../shell/update-slot'
import { createWrenHolder } from '../../wren/wren-holder'
import { toCardBillDraft } from '../card-bill/card-bill-form'
import { billOf, modeOf } from '../card-bill/card-bill-state'
import { clearWork } from '../clear/clear-work'
import { newContinueDraft } from '../continue/continue-form'
import { submitEntry, toEntryDraft, type EntryDraft } from '../enter/entry-form'
import { emptyAnswers } from '../guided/guided-form'
import { draftOfSession, requestCanShow } from '../request/request-form'
import { newUpdateDraft } from '../update/update-form'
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
    'balanceReturnQuestions',
    'bankingQuestions',
    'returnBlock',
    'resumeCode',
    'handwriting',
  ],
  applicationFacts: ['cash', 'card', 'expectedPay'],
}
const CLOSING = 'A request changes nothing until someone agrees. Money moved to a later day is still owed.'
const ZERO_IF_AGREED =
  'If this is agreed, the plan ends with $0 left. That leaves no room for a cost that is not on my list, and the money moved to a later day is still owed.'
const CARD_ZERO_LINE = 'Nothing is left over at the end of this plan. A cost I have not listed would leave me short.'
const DEBT_OWED =
  'The lower minimum changes this payment only. The remaining card debt is still owed. A lower minimum is not forgiveness. This site does not promise free relief, a credit score result, or permission to stop paying while a request is pending.'
const END = 'End of plan, Day 14, Mon Dec 14: '
const ALL_TOPICS =
  'Dates, Required payments, Interest, Fees, Restrictions, Credit reporting, Later catch-up terms, Confirmation'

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
/** The timing request on c2 with the given proposal and status. */
const timing = (session: Session, status: TimingStatus, proposed = SPLIT_37): Session =>
  run(session, { type: 'addTimingRequest', costId: 'c2', proposed }, { type: 'setTimingStatus', costId: 'c2', status })

/** The card bill request on c3 ($15 proposed, all 8 unanswered questions), storing confirmed terms when confirmed. */
const hardship = (session: Session, status: HardshipStatus): Session => {
  const base = run(session, {
    type: 'addHardshipRequest',
    costId: 'c3',
    terms: {
      proposed: known(1500),
      unknownTerms: [...hardshipQuestionIds],
      reportedExtras: [],
      confirmed: null,
    },
  })
  const withConfirmed =
    status === 'confirmedEffective'
      ? run(base, {
          type: 'editHardshipRequest',
          terms: {
            proposed: known(1500),
            unknownTerms: [...hardshipQuestionIds],
            reportedExtras: [],
            confirmed: {
              confirmedOn: unknownDay,
              from: '2026-12-09',
              through: { kind: 'known', date: '2026-12-09' },
              payment: 1500,
            },
          },
        })
      : base
  return run(withConfirmed, { type: 'setHardshipStatus', status })
}

/** Both requests on the Both person: timing on c2 and card bill on c3. */
const requests = (
  session: Session,
  timingStatus: TimingStatus,
  hardshipStatus: HardshipStatus,
  proposed = SPLIT_37,
): Session => hardship(timing(session, timingStatus, proposed), hardshipStatus)

const bothAsked = (cash: number, proposed = SPLIT_37): Session => requests(both(cash), 'asked', 'pending', proposed)
const bothInEffect = (): Session => requests(both(200), 'agreedInFull', 'confirmedEffective')

const shippedGuide = () => {
  const view = cardGuide('2026-12-02')
  if (view === null || !('defaultQuestion' in view)) throw new Error('expected ready card guide')
  return { content: view, question: view.defaultQuestion }
}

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
            `${row.label}: ${
              row.cell.kind === 'tag'
                ? `[${row.cell.word}]`
                : row.cell.kind === 'text'
                  ? row.cell.text
                  : row.cell.kind === 'money'
                    ? row.cell.figure
                    : ''
            }`,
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
const blockRowsOf = (section: SheetSection, heading: string): Record<string, string> => {
  const block = section.blocks.find((candidate) => candidate.kind === 'fields' && candidate.heading === heading)
  if (block === undefined || block.kind !== 'fields') throw new Error(`no block ${heading}`)
  const out: Record<string, string> = {}
  for (const row of block.rows) {
    out[row.label] =
      row.cell.kind === 'text'
        ? row.cell.text
        : row.cell.kind === 'money'
          ? row.cell.figure
          : row.cell.kind === 'tag'
            ? `[${row.cell.word}]`
            : ''
  }
  return out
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
  test('U1 the printed sections follow one order (including both guide sections), and the boxes follow another', () => {
    const session = records(bothAsked(200))
    const all = build(session, { ...EVERY, actionIds: ['a4', 'a5'], guide: shippedGuide() })
    expect(ids(all)).toEqual([
      'plan',
      'balances',
      'costs',
      'firstGap',
      'requests',
      'actionSummaries',
      'applicationSummary',
      'balanceReturnQuestions',
      'bankingQuestions',
      'returnBlock',
      'resumeCode',
      'handwriting',
    ])
    // With only the five defaults and requests held, requests are on paper only when ticked.
    expect(ids(build(session, FIVE))).toEqual(['plan', 'balances', 'costs', 'firstGap', 'returnBlock', 'handwriting'])
    // The boxes of rule S6: one Requests box after First gap, both guide boxes, action box last.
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
    // A session with a timing request, a card bill request, or both starts with Requests ticked and Code unticked.
    for (const held of [session, hardship(both(200), 'pending')]) {
      expect(startSectionsFor(held)).toEqual([
        'balances',
        'costs',
        'firstGap',
        'returnBlock',
        'handwriting',
        'requests',
      ])
    }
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

  test('U3 the timing and card bill request lines of the Both person follow her cost lines, then the records, with no gap', () => {
    const lines = returnLines(records(bothInEffect()), [], { actionIds: ['a4', 'a5'] })
    if (lines === null) throw new Error('no lines')
    const numbered = lines.filter((line) => line.number !== '')
    expect(numbered.map((line) => Number(line.number))).toEqual(Array.from({ length: 15 }, (_, index) => index + 1))
    expect(numbered.slice(8).map((line) => line.label)).toEqual([
      'Essentials',
      'Family contribution',
      'Credit card minimum',
      'Request for line 10, Family contribution',
      'Card bill request for line 11, Credit card minimum',
      'California, Online',
      'Card balance return',
    ])
  })

  test('U4 the plain text keeps both request lines, the records, Source versions, Check and the closing sentence in order', () => {
    const session = records(bothInEffect())
    const text = toPlainText(
      build(session, { sections: ['returnBlock'], applicationFacts: [], actionIds: ['a4', 'a5'] }),
    )
    const order = [
      '10. Family contribution: ',
      '11. Credit card minimum: ',
      '12. Request for line 10, Family contribution: Status: [AGREED IN FULL]; Proposed: $23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026; In effect: $23 on Day 5, Sat Dec 5 (not paid); $37 on Tue Dec 15, 2026 (not paid)',
      `13. Card bill request for line 11, Credit card minimum: Status: [CONFIRMED]; Proposed payment: $15; Confirmed payment, and paid or not: $15 (not paid); Confirmed from day: Day 9, Wed Dec 9; Confirmed through day: Day 9, Wed Dec 9; Confirmed on: I don't know; Reported fee or catch-up amount, and day: None; Questions still unanswered: ${ALL_TOPICS}`,
      '14. California, Online: ',
      '15. Card balance return: ',
      'Source versions: california, version 2',
      `Check: ${END}$22. First short day: none inside this plan.`,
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

  test('U5 the footer versions and the Source versions row are the same list (hardship, guide, california), each once, in order', () => {
    vi.setSystemTime(new Date('2026-12-02T12:00:00'))
    const session = records(bothAsked(200))
    const model = buildSheet(
      {
        kind: 'weekSheet',
        ref: null,
        options: {
          ...EVERY,
          sections: ['requests', 'actionSummaries', 'balanceReturnQuestions', 'bankingQuestions', 'returnBlock'],
          actionIds: ['a4', 'a5'],
        },
      },
      session,
    )
    // Timing request record is on neither; footer order is hardship-request, card-guide, california.
    expect(model.footer.versions).toEqual([
      { id: 'hardship-request', version: 1 },
      { id: 'card-guide', version: 1 },
      { id: 'california', version: 2 },
    ])
    const expectedRow = 'hardship-request, version 1; card-guide, version 1; california, version 2'
    const rows = returnLines(session, model.footer.versions, { actionIds: ['a4', 'a5'] })
    expect(rows?.find((row) => row.label === 'Source versions')?.value).toBe(expectedRow)
    const sheetRow = rowText(sectionOf(model, 'returnBlock'), 'Source versions')
    expect(sheetRow).toBe(expectedRow)
    expect(sheetRow.split('; ')).toEqual(model.footer.versions.map((entry) => `${entry.id}, version ${entry.version}`))
  })

  test('U6 requests-only with card bill lists hardship-request alone; plain or timing-only lists none', () => {
    vi.setSystemTime(new Date('2026-12-02T12:00:00'))
    const withCard = buildSheet(
      { kind: 'weekSheet', ref: null, options: { sections: ['requests', 'returnBlock'], applicationFacts: [] } },
      bothAsked(200),
    )
    expect(withCard.footer.versions).toEqual([{ id: 'hardship-request', version: 1 }])
    expect(footerText(withCard.footer)).toContain('Versions: hardship-request v1')
    expect(rowText(sectionOf(withCard, 'returnBlock'), 'Source versions')).toBe('hardship-request, version 1')

    const plain = buildSheet(
      { kind: 'weekSheet', ref: null, options: { sections: ['returnBlock'], applicationFacts: [] } },
      danaExampleSession,
    )
    expect(plain.footer.versions).toEqual([])
    expect(footerText(plain.footer)).not.toContain('Versions:')
    expect(rowText(sectionOf(plain, 'returnBlock'), 'Source versions')).toBe('None used on this sheet')

    const timingOnly = buildSheet(
      { kind: 'weekSheet', ref: null, options: { sections: ['requests', 'returnBlock'], applicationFacts: [] } },
      danaAsked37Session,
    )
    expect(timingOnly.footer.versions).toEqual([])
    expect(footerText(timingOnly.footer)).not.toContain('Versions:')
    expect(rowText(sectionOf(timingOnly, 'returnBlock'), 'Source versions')).toBe('None used on this sheet')
  })

  test('U7 each request sheet carries its own template record version and no other', () => {
    vi.setSystemTime(new Date('2026-12-02T12:00:00'))
    const timingSheet = buildSheet({ kind: 'timingRequest', ref: 'c4' }, danaAsked37Session, false, {
      requestRole: 'family',
      requestWording: null,
    })
    expect(timingSheet.footer.versions).toEqual([{ id: 'timing-request', version: 1 }])
    const cardSheet = buildSheet({ kind: 'hardshipRequest', ref: null }, bothAsked(200))
    expect(cardSheet.footer.versions).toEqual([{ id: 'hardship-request', version: 1 }])
  })

  test('U8 the requests section orders timing block, closing line once, then card bill blocks; card-bill-only omits closing line', () => {
    const combined = sectionOf(build(bothAsked(200), { ...FIVE, sections: ['requests'] }), 'requests')
    const lines = texts(combined)
    expect(lines[0]).toBe('Family contribution')
    expect(lines.filter((line) => line === CLOSING)).toHaveLength(1)
    const closingAt = lines.indexOf(CLOSING)
    const cardAt = lines.indexOf('Card bill request')
    expect(closingAt).toBeGreaterThan(0)
    expect(cardAt).toBeGreaterThan(closingAt)
    expect(lines.filter((line) => line === DEBT_OWED)).toHaveLength(1)

    // Card bill request alone: no timing closing line, debt-owed note once.
    const cardOnly = sectionOf(build(hardship(both(200), 'pending'), { ...FIVE, sections: ['requests'] }), 'requests')
    const cardLines = texts(cardOnly)
    expect(cardLines).not.toContain(CLOSING)
    expect(cardLines[0]).toBe('Card bill request')
    expect(cardLines.filter((line) => line === DEBT_OWED)).toHaveLength(1)

    // With no requests at all the section is omitted.
    expect(ids(build(both(200), { ...FIVE, sections: ['requests', 'returnBlock'] }))).not.toContain('requests')
  })

  test('U9 each request prints its own zero-buffer line once under its own branch, never the original branch, and says nothing of safety', () => {
    const proposed = [
      { on: '2026-12-05', cents: 3500 },
      { on: '2026-12-15', cents: 2500 },
    ]
    const section = sectionOf(build(bothAsked(215, proposed), { ...FIVE, sections: ['requests'] }), 'requests')
    const lines = texts(section)
    expect(lines.filter((line) => line === ZERO_IF_AGREED)).toHaveLength(1)
    expect(lines.filter((line) => line === CARD_ZERO_LINE)).toHaveLength(1)
    expect(ZERO_IF_AGREED).not.toBe(CARD_ZERO_LINE)

    const closingAt = lines.indexOf(CLOSING)
    const timingZeroAt = lines.indexOf(ZERO_IF_AGREED)
    const cardOrigAt = lines.indexOf('With the original minimum')
    const cardPropAt = lines.indexOf('If the issuer confirms my proposed payment')
    const cardZeroAt = lines.indexOf(CARD_ZERO_LINE)
    // Timing zero line sits under timing request (before closing line); card zero line follows proposed branch only.
    expect(timingZeroAt).toBeGreaterThan(lines.findIndex((line) => line.startsWith('If this is agreed in full')))
    expect(timingZeroAt).toBeLessThan(closingAt)
    expect(cardOrigAt).toBeGreaterThan(closingAt)
    expect(cardPropAt).toBeGreaterThan(cardOrigAt)
    expect(cardZeroAt).toBeGreaterThan(cardPropAt)

    expect(rowText(section, 'If nothing changes')).toBe(
      `${END}${MINUS}$25 short. First short day: Day 12, Sat Dec 12, ${MINUS}$5 short.`,
    )
    expect(rowText(section, 'If this is agreed in full')).toBe(`${END}$0. First short day: none inside this plan.`)
    expect(blockRowsOf(section, 'With the original minimum')).toEqual({
      'End of plan, Day 14, Mon Dec 14': `${MINUS}$25 short`,
      'First short day': `Day 12, Sat Dec 12, ${MINUS}$5 short`,
    })
    expect(blockRowsOf(section, 'If the issuer confirms my proposed payment')).toEqual({
      'End of plan, Day 14, Mon Dec 14': '$0',
      'First short day': 'none inside this plan',
    })

    // Rule S4: when the original plan itself ends at $0 ($240 - $140 - $60 - $40 = $0), the card bill's original branch
    // must never print the zero-buffer line.
    const originalZero = sectionOf(
      build(hardship(both(240), 'pending'), { ...FIVE, sections: ['requests'] }),
      'requests',
    )
    expect(blockRowsOf(originalZero, 'With the original minimum')['End of plan, Day 14, Mon Dec 14']).toBe('$0')
    expect(texts(originalZero)).not.toContain(CARD_ZERO_LINE)

    const plain = lines.join(' ')
    for (const word of ['safe', 'covered', 'fine', 'savings'])
      expect(plain).not.toMatch(new RegExp(`\\b${word}\\b`, 'i'))
    expect(findBannedPhrases(plain)).toEqual([])
  })

  test('U10 the Check line follows all five combined states of timing and card bill requests', () => {
    expect(checkLine(requests(both(200), 'asked', 'pending'))).toBe(
      `${END}${MINUS}$40 short. First short day: Day 11, Fri Dec 11, ${MINUS}$10 short.`,
    )
    expect(checkLine(requests(both(200), 'agreedInFull', 'pending'))).toBe(
      `${END}${MINUS}$3 short. First short day: Day 14, Mon Dec 14, ${MINUS}$3 short.`,
    )
    expect(checkLine(requests(both(200), 'asked', 'confirmedEffective'))).toBe(
      `${END}${MINUS}$15 short. First short day: Day 13, Sun Dec 13, ${MINUS}$5 short.`,
    )
    expect(checkLine(requests(both(200), 'agreedInFull', 'confirmedEffective'))).toBe(
      `${END}$22. First short day: none inside this plan.`,
    )
    expect(checkLine(requests(both(200), 'refused', 'refused'))).toBe(
      `${END}${MINUS}$40 short. First short day: Day 11, Fri Dec 11, ${MINUS}$10 short.`,
    )
  })

  test('U11 the figures of the sheet agree with the hand-worked table across all five Both states', () => {
    const cases = [
      {
        label: 'neither in effect',
        session: requests(both(200), 'asked', 'pending'),
        days: ['$90', '$10', `${MINUS}$40 short`],
        end: `${MINUS}$40 short`,
        firstShort: `Day 11, Fri Dec 11, ${MINUS}$10 short`,
        gap: '$40',
        owed: false,
      },
      {
        label: 'timing agreed only',
        session: requests(both(200), 'agreedInFull', 'pending'),
        days: ['$127', '$47', `${MINUS}$3 short`],
        end: `${MINUS}$3 short`,
        firstShort: `Day 14, Mon Dec 14, ${MINUS}$3 short`,
        gap: '$3',
        owed: true,
      },
      {
        label: 'card bill confirmed only',
        session: requests(both(200), 'asked', 'confirmedEffective'),
        days: ['$90', '$35', `${MINUS}$15 short`],
        end: `${MINUS}$15 short`,
        firstShort: `Day 13, Sun Dec 13, ${MINUS}$5 short`,
        gap: '$15',
        owed: false,
      },
      {
        label: 'both in effect',
        session: requests(both(200), 'agreedInFull', 'confirmedEffective'),
        days: ['$127', '$72', '$22'],
        end: '$22',
        firstShort: 'none inside this plan',
        gap: '$0',
        owed: true,
      },
      {
        label: 'both refused',
        session: requests(both(200), 'refused', 'refused'),
        days: ['$90', '$10', `${MINUS}$40 short`],
        end: `${MINUS}$40 short`,
        firstShort: `Day 11, Fri Dec 11, ${MINUS}$10 short`,
        gap: '$40',
        owed: false,
      },
    ] as const
    for (const one of cases) {
      const sheet = build(one.session, FIVE)
      expect([dayOf(sheet, 5), dayOf(sheet, 9), dayOf(sheet, 14)], one.label).toEqual([...one.days])
      const firstGap = sectionOf(sheet, 'firstGap')
      expect(rowText(firstGap, 'End of plan, Day 14, Mon Dec 14'), one.label).toBe(one.end)
      expect(rowText(firstGap, 'First short day'), one.label).toBe(one.firstShort)
      expect(rowText(firstGap, 'Gap through Day 14, Mon Dec 14'), one.label).toBe(one.gap)
      expect(rowText(sectionOf(sheet, 'returnBlock'), 'Check'), one.label).toBe(
        `${END}${one.end}. First short day: ${one.firstShort}.`,
      )
      const rows = firstGap.blocks.flatMap((block) => (block.kind === 'fields' ? block.rows : []))
      const owed = rows.find((row) => row.label === 'Family contribution')
      if (one.owed) {
        expect(owed?.cell, one.label).toEqual({ kind: 'text', text: '$37 on Tue Dec 15, 2026' })
      } else {
        expect(owed, one.label).toBeUndefined()
      }
    }
  })

  test('U12 each request kind computes its proposal branch on top of the other in-effect request', () => {
    // Timing agreed + card bill pending: card bill original includes agreed timing (−$3 short), proposal adds to $22.
    const timingAgreed = sectionOf(
      build(requests(both(200), 'agreedInFull', 'pending'), { ...FIVE, sections: ['requests'] }),
      'requests',
    )
    expect(blockRowsOf(timingAgreed, 'With the original minimum')).toEqual({
      'End of plan, Day 14, Mon Dec 14': `${MINUS}$3 short`,
      'First short day': `Day 14, Mon Dec 14, ${MINUS}$3 short`,
    })
    expect(blockRowsOf(timingAgreed, 'If the issuer confirms my proposed payment')).toEqual({
      'End of plan, Day 14, Mon Dec 14': '$22',
      'First short day': 'none inside this plan',
    })

    // Timing asked + card bill confirmed: timing original includes confirmed card bill (−$15 short), proposal adds to $22.
    const cardConfirmed = sectionOf(
      build(requests(both(200), 'asked', 'confirmedEffective'), { ...FIVE, sections: ['requests'] }),
      'requests',
    )
    expect(rowText(cardConfirmed, 'If nothing changes')).toBe(
      `${END}${MINUS}$15 short. First short day: Day 13, Sun Dec 13, ${MINUS}$5 short.`,
    )
    expect(rowText(cardConfirmed, 'If this is agreed in full')).toBe(
      `${END}$22. First short day: none inside this plan.`,
    )
  })

  test('U13 every status word across all timing and card bill sheets comes from the fixed sets, and nothing banned appears', () => {
    vi.setSystemTime(new Date('2026-12-02T12:00:00'))
    const TIMING_WORDS = [
      'DRAFTED',
      'WAITING FOR AN ANSWER',
      'AGREED IN FULL',
      'AGREED TO SOMETHING DIFFERENT',
      'REFUSED',
      'NO ANSWER',
    ]
    const HARDSHIP_WORDS = ['DRAFTED', 'ASKED', 'PENDING', 'OFFERED', 'ACCEPTED', 'CONFIRMED', 'REFUSED', 'NO ANSWER']
    const ALLOWED = new Set([...TIMING_WORDS, ...HARDSHIP_WORDS])
    const states: Session[] = [
      timing(both(200), 'drafted'),
      timing(both(200), 'asked'),
      timing(both(200), 'agreedInFull'),
      timing(both(200), 'refused'),
      timing(both(200), 'noAnswer'),
      danaPartAgreed20Session,
      danaRefused37Session,
      records(bothInEffect()),
      ...hardshipStatusOrder.map((status) => hardship(both(200), status)),
    ]
    const seen = new Set<string>()
    for (const session of states) {
      const sheets: SheetModel[] = [
        build(session, {
          ...EVERY,
          actionIds: session.actionRecords.map((record) => record.id),
          guide: shippedGuide(),
        }),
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
      if (session.hardshipRequest !== null) {
        sheets.push(buildSheet({ kind: 'hardshipRequest', ref: null }, session))
      }
      for (const sheet of sheets) {
        const plain = toPlainText(sheet)
        for (const match of plain.matchAll(/\[([A-Z][A-Z ]+)\]/g)) {
          expect(ALLOWED.has(match[1] ?? ''), `${match[1]} is a status word`).toBe(true)
          seen.add(match[1] ?? '')
        }
        expect(findBannedPhrases(plain)).toEqual([])
        const joined = sheet.sections.map((one) => texts(one).join(' ')).join(' ')
        expect(findBannedPhrases(joined)).toEqual([])
      }
    }
    expect([...seen].toSorted()).toEqual([...ALLOWED].toSorted())
  })

  test('U14 the footer of the fullest week sheet (hardship, guide, california) is three printed lines or fewer', () => {
    vi.setSystemTime(new Date('2026-12-02T12:00:00'))
    const session = records(bothAsked(200))
    const model = buildSheet(
      {
        kind: 'weekSheet',
        ref: null,
        options: {
          ...EVERY,
          actionIds: ['a4', 'a5'],
        },
      },
      session,
    )
    expect(model.footer.siteUrl).toBe(siteUrl)
    expect(model.footer.versions).toEqual([
      { id: 'hardship-request', version: 1 },
      { id: 'card-guide', version: 1 },
      { id: 'california', version: 2 },
    ])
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
  test('U15 both timing and card bill locks reject amount changes and removes in guard order, while label edits pass', () => {
    const session = bothAsked(200)
    const higherFamily: CostInput = { ...family, amount: known(6100) }
    const higherCard: CostInput = { ...minimum, amount: known(4100) }

    // Unknown cost wins first, then costHasRequest (c2), then costHasHardshipRequest (c3).
    const unknownEdit = apply(session, { type: 'editCost', id: 'c999', cost: higherFamily })
    expect(unknownEdit.ok).toBe(false)
    if (!unknownEdit.ok) expect(unknownEdit.rejection.kind).toBe('unknownCost')

    for (const command of [
      { type: 'editCost', id: 'c2', cost: higherFamily },
      { type: 'removeCost', id: 'c2' },
    ] as const) {
      const result = apply(session, command)
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.rejection.kind).toBe('costHasRequest')
    }
    for (const command of [
      { type: 'editCost', id: 'c3', cost: higherCard },
      { type: 'removeCost', id: 'c3' },
    ] as const) {
      const result = apply(session, command)
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.rejection.kind).toBe('costHasHardshipRequest')
    }
    // Label-only edits are accepted for both locked costs.
    expect(apply(session, { type: 'editCost', id: 'c2', cost: { ...family, label: 'Family help' } }).ok).toBe(true)
    expect(apply(session, { type: 'editCost', id: 'c3', cost: { ...minimum, label: 'Card bill' } }).ok).toBe(true)

    // The entry form gives each locked cost its own message beside its label.
    const draft: EntryDraft = toEntryDraft(session, '2026-12-01')
    const changeCost = (id: string, amount: string): EntryDraft => ({
      ...draft,
      costs: draft.costs.map((cost) =>
        cost.id === id ? { ...cost, amount: { text: amount, choice: 'typed' } } : cost,
      ),
    })
    const timingOutcome = submitEntry(changeCost('c2', '61'), session)
    expect(timingOutcome.ok).toBe(false)
    if (!timingOutcome.ok) {
      expect(timingOutcome.errors.find((error) => error.field === 'c:c2:label')?.message).toBe(
        'This cost has a request. Remove the request first to change its amount, day or kind.',
      )
    }
    const cardOutcome = submitEntry(changeCost('c3', '41'), session)
    expect(cardOutcome.ok).toBe(false)
    if (!cardOutcome.ok) {
      expect(cardOutcome.errors.find((error) => error.field === 'c:c3:label')?.message).toBe(
        'This bill has a card bill request. Its amount, date, kind and who it is from cannot change here. Open Ask about my card bill and remove the request first.',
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

  test('U17 billOf and modeOf pick the card bill request regardless of held costId, or fall back to the original card bill', () => {
    const withBoth = bothAsked(200)
    const fromC2 = billOf(withBoth, 'c2')
    const fromNull = billOf(withBoth, null)
    expect(fromC2?.id).toBe('c3')
    expect(modeOf(withBoth, fromC2)).toBe('request')
    expect(fromNull?.id).toBe('c3')
    expect(modeOf(withBoth, fromNull)).toBe('request')

    // With only the timing request and held costId c2, rule 3 picks the original current card minimum (c3) in form mode.
    const timingOnly = timing(both(200), 'asked')
    const picked = billOf(timingOnly, 'c2')
    expect(picked?.id).toBe('c3')
    expect(modeOf(timingOnly, picked)).toBe('form')
  })

  test('U18 only agreed timing and confirmed card bill requests change forecast inputs; pending and refused match original', () => {
    const original = toForecastInput(both(200))
    const pending = toForecastInput(requests(both(200), 'asked', 'pending'))
    const timingOnly = toForecastInput(requests(both(200), 'agreedInFull', 'pending'))
    const cardOnly = toForecastInput(requests(both(200), 'asked', 'confirmedEffective'))
    const bothOn = toForecastInput(requests(both(200), 'agreedInFull', 'confirmedEffective'))
    const refused = toForecastInput(requests(both(200), 'refused', 'refused'))
    if (
      original === null ||
      pending === null ||
      timingOnly === null ||
      cardOnly === null ||
      bothOn === null ||
      refused === null
    )
      throw new Error('no forecast input')
    expect(original.effectiveInstallments).toEqual([])
    expect(original.confirmedTerms).toEqual([])
    expect(pending.effectiveInstallments).toEqual([])
    expect(pending.confirmedTerms).toEqual([])
    expect(refused.effectiveInstallments).toEqual([])
    expect(refused.confirmedTerms).toEqual([])
    expect(timingOnly.effectiveInstallments).toEqual([{ costId: 'c2', installments: SPLIT_37 }])
    expect(timingOnly.confirmedTerms).toEqual([])
    expect(cardOnly.effectiveInstallments).toEqual([])
    expect(cardOnly.confirmedTerms).toEqual([
      { costId: 'c3', from: '2026-12-09', through: { kind: 'known', date: '2026-12-09' }, payment: 1500, extras: [] },
    ])
    expect(bothOn.effectiveInstallments).toEqual([{ costId: 'c2', installments: SPLIT_37 }])
    expect(bothOn.confirmedTerms).toEqual([
      { costId: 'c3', from: '2026-12-09', through: { kind: 'known', date: '2026-12-09' }, payment: 1500, extras: [] },
    ])
    expect(forecast(pending)).toEqual(forecast(original))
    expect(forecast(refused)).toEqual(forecast(original))
  })

  test('U19 Clear my work, a hidden page and a restored page empty all eight holders of unsaved typing, each alone and all together', () => {
    const write = {
      entry: (h: ReturnType<typeof make>) =>
        h.entry.write({ draft: toEntryDraft(emptySession, '2026-12-01'), session: emptySession, added: 0 }),
      request: (h: ReturnType<typeof make>) =>
        h.request.write('c4', { draft: draftOfSession(danaExampleSession, 'c4'), session: danaExampleSession }),
      continueDraft: (h: ReturnType<typeof make>) => h.continueDraft.write({ draft: newContinueDraft(), stored: null }),
      update: (h: ReturnType<typeof make>) =>
        h.update.write({ draft: newUpdateDraft(danaExampleSession, '2026-12-07'), session: danaExampleSession }),
      guided: (h: ReturnType<typeof make>) => h.guided.write({ answers: emptyAnswers(), step: 2 }),
      cardBillDraft: (h: ReturnType<typeof make>) =>
        h.cardBill.writeDraft({ draft: toCardBillDraft(emptySession, null), session: emptySession }),
      cardBillWording: (h: ReturnType<typeof make>) =>
        h.cardBill.writeWording({ text: 'Card words typed by the test', reasonId: null }),
      question: (h: ReturnType<typeof make>) => h.question.write('Question typed by the test'),
      wren: (h: ReturnType<typeof make>) => h.wren.add({ ask: 'plan end', word: false, reply: { kind: 'none' } }),
    }
    const held = (h: ReturnType<typeof make>) => ({
      entry: h.entry.read() !== null,
      request: h.request.holds(),
      continueDraft: h.continueDraft.holds(),
      update: h.update.holds(),
      guided: h.guided.holds(),
      cardBill: h.cardBill.holds(),
      question: h.question.holds(),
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
      cardBill: true,
      question: true,
      wren: true,
    })
    dropWork(all)
    expect(held(all)).toEqual({
      entry: false,
      request: false,
      continueDraft: false,
      update: false,
      guided: false,
      cardBill: false,
      question: false,
      wren: false,
    })
    for (const [label, put] of Object.entries(write)) {
      const alone = make()
      put(alone)
      expect(Object.values(held(alone)).filter(Boolean), `${label} alone is held`).toHaveLength(1)
      dropWork(alone)
      expect(Object.values(held(alone)).filter(Boolean), `${label} alone is emptied`).toHaveLength(0)
    }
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
})
