// src/ui/screens/preview/build-sheet.test.ts
// Rows for sheetCanShow and copyCanShow, row EU16 of ticket 38 for wayBack, and rows U3 to U6 of ticket 40.
import { afterEach, describe, expect, test, vi } from 'vite-plus/test'
import { findBannedPhrases } from '../../../packages/content/banned-phrases'
import { longDate } from '../../../packages/content/index.ts'
import { creditReadsConfirmed } from '../../../packages/content/records/credit-gate.ts'
import { checkedDate, firstStaleDay } from '../../../packages/content/register-dates.ts'
import {
  apply,
  danaAsked37Session,
  danaExampleSession,
  emptySession,
  hardshipQuestionIds,
  reneeConfirmedSession,
  reneeDraftedSession,
  reneeExampleSession,
  type Command,
  type Session,
} from '../../../packages/domain'
import { emptySubject, type Memory, type SheetSubject } from '../../shell/memory'
import { toPlainText } from '../../../packages/sheets/index'
import { buildSheet, copyCanShow, noHeld, sheetCanShow, wayBack } from './build-sheet'

const memoryFor = (sheet: SheetSubject | null): Memory => ({
  subject: { ...emptySubject, sheet },
  session: emptySession,
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('sheetCanShow', () => {
  test('a null subject, an unknown ref and a null ref are false', () => {
    expect(sheetCanShow(memoryFor(null))).toBe(false)
    expect(sheetCanShow(memoryFor({ kind: 'routeCard', ref: 'nope' }))).toBe(false)
    expect(sheetCanShow(memoryFor({ kind: 'routeCard', ref: null }))).toBe(false)
  })
  test('the blank sheet and a current route sheet are true', () => {
    vi.setSystemTime(new Date('2026-12-03T12:00:00'))
    expect(sheetCanShow(memoryFor({ kind: 'blankWeekSheet', ref: null }))).toBe(true)
    expect(sheetCanShow(memoryFor({ kind: 'routeCard', ref: 'ca-san-mateo' }))).toBe(true)
    expect(sheetCanShow(memoryFor({ kind: 'foodNowChecklist', ref: 'somewhere-else' }))).toBe(true)
  })
  test('U4 a route card needs a county, and a checklist needs a place', () => {
    vi.setSystemTime(new Date('2026-12-03T12:00:00'))
    expect(sheetCanShow(memoryFor({ kind: 'routeCard', ref: 'california' }))).toBe(false)
    expect(sheetCanShow(memoryFor({ kind: 'routeCard', ref: 'ca-alameda' }))).toBe(true)
    expect(sheetCanShow(memoryFor({ kind: 'foodNowChecklist', ref: 'california' }))).toBe(true)
    expect(sheetCanShow(memoryFor({ kind: 'foodNowChecklist', ref: 'somewhere-else' }))).toBe(true)
    expect(sheetCanShow(memoryFor({ kind: 'foodNowChecklist', ref: 'ca-alameda' }))).toBe(false)
    expect(sheetCanShow(memoryFor({ kind: 'routeCard', ref: 'somewhere-else' }))).toBe(true)
  })
  test('a stale checklist subject is false and a stale county route card is true', () => {
    vi.setSystemTime(new Date(`${firstStaleDay('california')}T12:00:00`))
    expect(sheetCanShow(memoryFor({ kind: 'foodNowChecklist', ref: 'california' }))).toBe(false)
    expect(sheetCanShow(memoryFor({ kind: 'routeCard', ref: 'ca-san-mateo' }))).toBe(true)
  })
  test('a builder that throws is true, so the error boundary handles it', () => {
    vi.spyOn(Date.prototype, 'getFullYear').mockImplementation(() => {
      throw new Error('planted by test')
    })
    expect(sheetCanShow(memoryFor({ kind: 'routeCard', ref: 'ca-san-mateo' }))).toBe(true)
  })
  test('U3 a route card for a county id builds the county card sheet', () => {
    vi.setSystemTime(new Date('2026-12-03T12:00:00'))
    const sheet = buildSheet({ kind: 'routeCard', ref: 'ca-san-mateo' }, emptySession)
    expect(sheet.title).toBe('Food assistance route: San Mateo County, California · CalFresh')
    expect(sheet.sections.map((section) => section.id)).toEqual([
      'status',
      'ways',
      'proof',
      'foodNow',
      'sources',
      'notes',
    ])
    expect(sheet.footer.versions).toEqual([
      { id: 'ca-san-mateo', version: 1 },
      { id: 'california', version: 2 },
    ])
    expect(toPlainText(sheet)).toBe('')
  })
})

describe('copyCanShow', () => {
  test('is true only for a sheet with a copy-by-hand section', () => {
    vi.setSystemTime(new Date('2026-12-03T12:00:00'))
    expect(copyCanShow(memoryFor({ kind: 'blankWeekSheet', ref: null }))).toBe(true)
    expect(copyCanShow(memoryFor({ kind: 'routeCard', ref: 'ca-san-mateo' }))).toBe(false)
    expect(copyCanShow(memoryFor({ kind: 'foodNowChecklist', ref: 'california' }))).toBe(false)
    expect(copyCanShow(memoryFor(null))).toBe(false)
  })
})

describe('a filled week sheet subject', () => {
  const options = { sections: ['returnBlock' as const], applicationFacts: [] }
  const filled = (session = danaExampleSession, held: SheetSubject['options'] | null = options): Memory => ({
    subject: {
      ...emptySubject,
      sheet: { kind: 'weekSheet', ref: null, ...(held === null ? {} : { options: held }) },
    },
    session,
  })
  test('shows for a session with return values and its options, and for nothing else', () => {
    expect(sheetCanShow(filled())).toBe(true)
    expect(copyCanShow(filled())).toBe(true)
    expect(sheetCanShow(filled(emptySession))).toBe(false)
    expect(copyCanShow(filled(emptySession))).toBe(false)
    expect(sheetCanShow(filled(danaExampleSession, null))).toBe(false)
    expect(copyCanShow(filled(danaExampleSession, null))).toBe(false)
  })
})

describe('wayBack', () => {
  const options = { sections: ['returnBlock' as const], applicationFacts: [] }
  const FOOD_COUNTY = {
    label: 'Back to food assistance',
    to: 'food',
    subject: { place: 'california', county: 'ca-san-mateo' },
  }
  const FOOD_CALIFORNIA = {
    label: 'Back to food assistance',
    to: 'food',
    subject: { place: 'california', county: null },
  }
  const FOOD_ELSEWHERE = { label: 'Back to food assistance', to: 'food', subject: { place: 'somewhere-else' } }

  test('EU16 a week sheet leads to its choices', () => {
    expect(wayBack({ kind: 'weekSheet', ref: null, options })).toEqual({
      label: 'Change what prints',
      to: 'week-sheet',
      subject: {},
    })
  })

  test('U5 a route sheet leads to its own page: a county card to its county, a checklist for california to no county', () => {
    expect(wayBack({ kind: 'routeCard', ref: 'ca-san-mateo' })).toEqual(FOOD_COUNTY)
    expect(wayBack({ kind: 'foodNowChecklist', ref: 'california' })).toEqual(FOOD_CALIFORNIA)
    expect(wayBack({ kind: 'routeCard', ref: 'somewhere-else' })).toEqual(FOOD_ELSEWHERE)
    expect(wayBack({ kind: 'foodNowChecklist', ref: 'somewhere-else' })).toEqual(FOOD_ELSEWHERE)
    expect(wayBack({ kind: 'routeCard', ref: null })).toBeNull()
    expect(wayBack({ kind: 'foodNowChecklist', ref: null })).toBeNull()
  })

  test('U6 the way back is read from the sheet it belongs to, not from a county opened after it', () => {
    const first = wayBack({ kind: 'routeCard', ref: 'ca-san-mateo' })
    wayBack({ kind: 'routeCard', ref: 'ca-alameda' })
    expect(first).toEqual(FOOD_COUNTY)
    expect(first?.subject).toEqual({ place: 'california', county: 'ca-san-mateo' })
  })

  test('EU16 no sheet, a route sheet with no place and the blank week sheet have no way back', () => {
    expect(wayBack(null)).toBeNull()
    expect(wayBack({ kind: 'routeCard', ref: null })).toBeNull()
    expect(wayBack({ kind: 'foodNowChecklist', ref: null })).toBeNull()
    expect(wayBack({ kind: 'blankWeekSheet', ref: null })).toBeNull()
  })

  test('EU16 a kind the preview cannot build yet has no way back', () => {
    for (const kind of ['assistanceWorksheet', 'timingRequest', 'hardshipRequest', 'cardGuide'] as const) {
      expect(wayBack({ kind, ref: null })).toBeNull()
      expect(wayBack({ kind, ref: 'ca-san-mateo' })).toBeNull()
    }
  })

  test('EU16 neither label holds a banned phrase', () => {
    const labels = [
      wayBack({ kind: 'weekSheet', ref: null, options }),
      wayBack({ kind: 'routeCard', ref: 'ca-san-mateo' }),
    ].map((back) => back?.label)
    expect(labels).toEqual(['Change what prints', 'Back to food assistance'])
    for (const label of labels) expect(findBannedPhrases(label ?? '')).toEqual([])
  })
})

const subject = (ref: string | null): SheetSubject => ({ kind: 'timingRequest', ref })
const memory = (ref: string | null, session: Session): Memory => ({
  subject: { ...emptySubject, sheet: subject(ref) },
  session,
})
const ids = (session: Session, ref: string, held = noHeld) =>
  buildSheet(subject(ref), session, false, held).sections.map((section) => section.id)
const rowText = (session: Session, ref: string, label: string): string => {
  const sheet = buildSheet(subject(ref), session)
  for (const section of sheet.sections) {
    for (const block of section.blocks) {
      if (block.kind !== 'fields') continue
      const found = block.rows.find((row) => row.label === label)
      if (found !== undefined && found.cell.kind === 'text') return found.cell.text
    }
  }
  throw new Error(`no row ${label}`)
}
const run = (session: Session, ...commands: Command[]): Session => {
  let current = session
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
    current = result.session
  }
  return current
}

describe('the request sheet, rows B1 to B6 of ticket 17', () => {
  test('B1 the sheet of a saved request, and when it can show', () => {
    vi.setSystemTime(new Date('2026-12-03T12:00:00'))
    expect(ids(danaAsked37Session, 'c4')).toEqual(['payment', 'wording', 'changes', 'answer'])
    expect(buildSheet(subject('c4'), danaAsked37Session).kind).toBe('timingRequest')
    expect(sheetCanShow(memory('c4', danaAsked37Session))).toBe(true)
    expect(sheetCanShow(memory('c4', danaExampleSession))).toBe(false)
  })

  test('B2 a sheet that cannot be built throws', () => {
    vi.setSystemTime(new Date('2026-12-03T12:00:00'))
    expect(() => buildSheet(subject(null), danaAsked37Session)).toThrow('this sheet cannot be built')
    expect(() => buildSheet(subject('c9'), danaAsked37Session)).toThrow('this sheet cannot be built')
    expect(() => buildSheet(subject('c4'), danaExampleSession)).toThrow('this sheet cannot be built')
  })

  test('B3 the role and the wording held for the sheet', () => {
    vi.setSystemTime(new Date('2026-12-03T12:00:00'))
    const held = { requestRole: 'friend', requestWording: 'My words here' } as const
    const sheet = buildSheet(subject('c4'), danaAsked37Session, false, held)
    const text = JSON.stringify(sheet.sections)
    expect(text).toContain('"A friend"')
    expect(sheet.sections.find((section) => section.id === 'wording')?.blocks).toEqual([
      { kind: 'paragraph', text: 'My words here' },
    ])
  })

  test('B4 each sheet shows its own cost, whichever was built last', () => {
    vi.setSystemTime(new Date('2026-12-03T12:00:00'))
    const two = run(
      danaAsked37Session,
      {
        type: 'addCost',
        cost: {
          label: 'Help',
          amount: { kind: 'known', cents: 3000 },
          schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-06' } },
          permitted: 'cash',
          assigned: 'cash',
          kind: 'voluntaryHousehold',
          issuer: 'notApplicable',
        },
      },
      {
        type: 'addTimingRequest',
        costId: 'c5',
        proposed: [
          { on: '2026-12-06', cents: 1500 },
          { on: '2026-12-16', cents: 1500 },
        ],
      },
    )
    expect(rowText(two, 'c4', 'Original')).toBe('$60 on Sat Dec 5, 2026')
    expect(rowText(two, 'c5', 'Original')).toBe('$30 on Sun Dec 6, 2026')
    expect(rowText(two, 'c4', 'Original')).toBe('$60 on Sat Dec 5, 2026')
  })

  test('B5 the copy view is never offered for a request sheet', () => {
    vi.setSystemTime(new Date('2026-12-03T12:00:00'))
    expect(copyCanShow(memory('c4', danaAsked37Session))).toBe(false)
  })

  test('B6 the versions in the footers', () => {
    vi.setSystemTime(new Date('2026-12-03T12:00:00'))
    expect(buildSheet(subject('c4'), danaAsked37Session).footer.versions).toEqual([
      { id: 'timing-request', version: 1 },
    ])
    const week = buildSheet(
      {
        kind: 'weekSheet',
        ref: null,
        options: { sections: ['balances', 'requests'], applicationFacts: [] },
      },
      danaAsked37Session,
    )
    expect(week.footer.versions).toEqual([])
  })
})

const credit = (ref: string | null): SheetSubject => ({ kind: 'creditRoute', ref })

describe('the printed credit route (ticket 57, stage 4)', () => {
  test('PR1 a ready route builds, with the title and the route in the footer; a null, an unknown and a food id build nothing', () => {
    vi.setSystemTime(new Date('2026-12-07T12:00:00'))
    expect(sheetCanShow(memoryFor(credit('credit-identity')))).toBe(true)
    const sheet = buildSheet(credit('credit-identity'), emptySession)
    expect(sheet.kind).toBe('creditRoute')
    expect(sheet.title).toBe('My credit and identity route')
    expect(sheet.footer.versions).toEqual([{ id: 'credit-identity', version: 1 }])
    for (const ref of [null, 'credit-nowhere', 'california', 'credit-reader']) {
      expect(sheetCanShow(memoryFor(credit(ref))), String(ref)).toBe(false)
    }
  })
  test("PR3 a route that is stale has no sheet, the owner's gate holds, and the copy screen can show the steps and the places", () => {
    vi.setSystemTime(new Date('2026-12-07T12:00:00'))
    expect(sheetCanShow(memoryFor(credit('credit-debt')))).toBe(creditReadsConfirmed)
    expect(sheetCanShow(memoryFor(credit('credit-support')))).toBe(creditReadsConfirmed)
    expect(copyCanShow(memoryFor(credit('credit-report')))).toBe(true)
    vi.setSystemTime(new Date(`${firstStaleDay('credit-report')}T12:00:00`))
    expect(sheetCanShow(memoryFor(credit('credit-report')))).toBe(false)
  })
  test('the preview of a credit route has no way back of its own, and no label to check', () => {
    expect(wayBack(credit('credit-report'))).toBeNull()
  })
})

describe('the hardship request sheet and week sheet versions, rows H7 to H11 of ticket 19', () => {
  const hardship: SheetSubject = { kind: 'hardshipRequest', ref: null }
  const mem = (session: Session): Memory => ({ subject: { ...emptySubject, sheet: hardship }, session })

  test('H7 buildSheet with hardshipWording places the wording lines in the request section', () => {
    vi.setSystemTime(new Date('2026-12-03T12:00:00'))
    const sheet = buildSheet(hardship, reneeDraftedSession, false, {
      ...noHeld,
      hardshipWording: { text: 'First line\nSecond line', reasonId: 'incomeLower' },
    })
    expect(sheet.kind).toBe('hardshipRequest')
    const requestSection = sheet.sections.find((section) => section.id === 'request')
    const paragraphs = (requestSection?.blocks ?? []).flatMap((block) =>
      block.kind === 'paragraph' ? [block.text] : [],
    )
    expect(paragraphs).toContain('First line')
    expect(paragraphs).toContain('Second line')
    expect(paragraphs).toContain('Reason I may give: My income is lower than it was.')
  })

  test('H8 a session with no hardship request cannot show or build the sheet', () => {
    vi.setSystemTime(new Date('2026-12-03T12:00:00'))
    expect(sheetCanShow(mem(reneeExampleSession))).toBe(false)
    expect(() => buildSheet(hardship, reneeExampleSession)).toThrow('this sheet cannot be built')
  })

  test('H9 copyCanShow is false for a hardship request sheet', () => {
    vi.setSystemTime(new Date('2026-12-03T12:00:00'))
    expect(sheetCanShow(mem(reneeDraftedSession))).toBe(true)
    expect(copyCanShow(mem(reneeDraftedSession))).toBe(false)
  })

  test('H10 weekSheet footer versions list hardship-request only when requests is ticked and a request exists', () => {
    vi.setSystemTime(new Date('2026-12-03T12:00:00'))
    const withRequests = buildSheet(
      {
        kind: 'weekSheet',
        ref: null,
        options: { sections: ['balances', 'requests', 'returnBlock'], applicationFacts: [] },
      },
      reneeConfirmedSession,
    )
    expect(withRequests.footer.versions).toEqual([{ id: 'hardship-request', version: 1 }])

    const withoutRequests = buildSheet(
      {
        kind: 'weekSheet',
        ref: null,
        options: { sections: ['balances', 'returnBlock'], applicationFacts: [] },
      },
      reneeConfirmedSession,
    )
    expect(withoutRequests.footer.versions).toEqual([])
  })

  test('H11 a request sheet with a plan and balances has a branches section (filled true), and one without has none', () => {
    vi.setSystemTime(new Date('2026-12-03T12:00:00'))
    const withPlan = buildSheet(hardship, reneeDraftedSession)
    expect(withPlan.sections.some((section) => section.id === 'branches')).toBe(true)

    const noPlanSession = run(
      emptySession,
      {
        type: 'addCost',
        cost: {
          label: 'Credit card minimum',
          amount: { kind: 'known', cents: 4000 },
          schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-09' } },
          permitted: 'cash',
          assigned: 'cash',
          kind: 'currentCardMinimum',
          issuer: 'original',
        },
      },
      {
        type: 'addHardshipRequest',
        costId: 'c1',
        terms: {
          proposed: { kind: 'notEntered' },
          unknownTerms: [...hardshipQuestionIds],
          reportedExtras: [],
          confirmed: null,
        },
      },
    )
    const withoutPlan = buildSheet(hardship, noPlanSession)
    expect(withoutPlan.sections.some((section) => section.id === 'branches')).toBe(false)
  })
})

const guideSubject = (ref: string | null): SheetSubject => ({ kind: 'cardGuide', ref })

describe('the release-card and banking guide sheets, rows Q6 to Q9 and Q8b of ticket 20', () => {
  test('Q6 sheetCanShow is true for balance and bank, false for null and other', () => {
    vi.setSystemTime(new Date('2026-12-02T12:00:00'))
    expect(sheetCanShow(memoryFor(guideSubject('balance')))).toBe(true)
    expect(sheetCanShow(memoryFor(guideSubject('bank')))).toBe(true)
    expect(sheetCanShow(memoryFor(guideSubject(null)))).toBe(false)
    expect(sheetCanShow(memoryFor(guideSubject('other')))).toBe(false)
  })

  test('Q7 copyCanShow is false for both guide parts', () => {
    vi.setSystemTime(new Date('2026-12-02T12:00:00'))
    expect(copyCanShow(memoryFor(guideSubject('balance')))).toBe(false)
    expect(copyCanShow(memoryFor(guideSubject('bank')))).toBe(false)
  })

  test('Q8 weekSheet with guide boxes uses held question, defaults when absent, and sets footer version', () => {
    vi.setSystemTime(new Date('2026-12-02T12:00:00'))
    const weekWithGuide: SheetSubject = {
      kind: 'weekSheet',
      ref: null,
      options: {
        sections: ['balances', 'balanceReturnQuestions', 'bankingQuestions', 'returnBlock'],
        applicationFacts: [],
      },
    }
    const withHeld = buildSheet(weekWithGuide, danaExampleSession, false, { ...noHeld, guideQuestion: 'Hello' })
    expect(JSON.stringify(withHeld.sections)).toContain('Hello')
    expect(withHeld.footer.versions).toEqual([{ id: 'card-guide', version: 1 }])

    const withDefault = buildSheet(weekWithGuide, danaExampleSession, false, noHeld)
    expect(JSON.stringify(withDefault.sections)).toContain(
      'How can I get my entire remaining balance without issuer fees?',
    )
    expect(withDefault.footer.versions).toEqual([{ id: 'card-guide', version: 1 }])

    const withoutGuide = buildSheet(
      { kind: 'weekSheet', ref: null, options: { sections: ['balances', 'returnBlock'], applicationFacts: [] } },
      danaExampleSession,
    )
    expect(withoutGuide.footer.versions).toEqual([])
  })

  test('Q8b weekSheet versions order hardship-request before card-guide, and timing-request adds no version', () => {
    vi.setSystemTime(new Date('2026-12-02T12:00:00'))
    const both = buildSheet(
      {
        kind: 'weekSheet',
        ref: null,
        options: { sections: ['requests', 'balanceReturnQuestions'], applicationFacts: [] },
      },
      reneeDraftedSession,
      false,
      noHeld,
    )
    expect(both.footer.versions).toEqual([
      { id: 'hardship-request', version: 1 },
      { id: 'card-guide', version: 1 },
    ])

    const requestOnly = buildSheet(
      { kind: 'weekSheet', ref: null, options: { sections: ['requests'], applicationFacts: [] } },
      reneeDraftedSession,
      false,
      noHeld,
    )
    expect(requestOnly.footer.versions).toEqual([{ id: 'hardship-request', version: 1 }])

    const timingAndGuide = buildSheet(
      {
        kind: 'weekSheet',
        ref: null,
        options: { sections: ['requests', 'balanceReturnQuestions'], applicationFacts: [] },
      },
      danaAsked37Session,
      false,
      noHeld,
    )
    expect(timingAndGuide.footer.versions).toEqual([{ id: 'card-guide', version: 1 }])
  })

  test('Q9 copy true for a week sheet with guide sections holds only returnBlock', () => {
    vi.setSystemTime(new Date('2026-12-02T12:00:00'))
    const sheet = buildSheet(
      {
        kind: 'weekSheet',
        ref: null,
        options: {
          sections: ['balances', 'balanceReturnQuestions', 'bankingQuestions', 'returnBlock'],
          applicationFacts: [],
        },
      },
      danaExampleSession,
      true,
      { ...noHeld, guideQuestion: 'Hello' },
    )
    expect(sheet.sections.map((sec) => sec.id)).toEqual(['plan', 'returnBlock'])
  })
})

describe('the static assistance worksheet, rows S1 to S3 of ticket 21', () => {
  test('S1 buildSheet builds the same assistanceWorksheet model regardless of ref or copy flag', () => {
    vi.setSystemTime(new Date('2026-12-02T12:00:00'))
    const fromNull = buildSheet({ kind: 'assistanceWorksheet', ref: null }, emptySession)
    expect(fromNull.kind).toBe('assistanceWorksheet')
    for (const ref of ['ca-san-mateo', 'california', 'somewhere-else'] as const) {
      expect(buildSheet({ kind: 'assistanceWorksheet', ref }, emptySession), ref).toEqual(fromNull)
    }
    expect(buildSheet({ kind: 'assistanceWorksheet', ref: null }, emptySession, true)).toEqual(fromNull)
  })

  test('S2 sheetCanShow is true on current and stale dates and copyCanShow is false on both', () => {
    const worksheetSubject: SheetSubject = { kind: 'assistanceWorksheet', ref: null }
    for (const day of ['2026-12-02', firstStaleDay('assistance-worksheet')]) {
      vi.setSystemTime(new Date(`${day}T12:00:00`))
      expect(sheetCanShow(memoryFor(worksheetSubject)), day).toBe(true)
      expect(copyCanShow(memoryFor(worksheetSubject)), day).toBe(false)
    }
  })

  test('S3 buildSheet on a stale date prepends the stale warning and updates only printDate', () => {
    const staleDay = firstStaleDay('assistance-worksheet')
    vi.setSystemTime(new Date('2026-12-02T12:00:00'))
    const current = buildSheet({ kind: 'assistanceWorksheet', ref: null }, emptySession)
    vi.setSystemTime(new Date(`${staleDay}T12:00:00`))
    const stale = buildSheet({ kind: 'assistanceWorksheet', ref: null }, emptySession)

    expect(stale.sections[0]?.blocks[0]).toEqual({
      kind: 'paragraph',
      text: expect.stringContaining(
        `This worksheet was last checked on ${longDate(checkedDate('assistance-worksheet'))}.`,
      ),
    })
    expect(stale.sections[0]?.blocks.slice(1)).toEqual(current.sections[0]?.blocks)
    expect(stale.sections.slice(1)).toEqual(current.sections.slice(1))
    expect(stale.footer).toEqual({ ...current.footer, printDate: staleDay })
  })
})
