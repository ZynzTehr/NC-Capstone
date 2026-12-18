// src/sheets/hardship-request.test.ts
// Unit rows V7 to V9 and Q1 to Q18 of ticket 19, plus Ticket 64 counted-pay disclosure on hardshipRequestSheet.
import { describe, expect, test } from 'vite-plus/test'
import {
  debtOwedNote,
  hardshipTemplate,
  longDate,
  notReliefHeading,
  notReliefLines,
  register,
  sourcesHeading,
  unknownTermsLine,
  zeroBufferLine,
} from '../content/index'
import { checkedDate, firstStaleDay } from '../content/register-dates'
import {
  apply,
  emptySession,
  hardshipQuestionIds,
  hardshipStatusOrder,
  hardshipStatusWords,
  reneeExampleSession,
  type Amount,
  type Command,
  type Session,
} from '../domain'
import { reneeConfirmedSession, reneeDraftedSession } from '../domain/fixtures'
import {
  allAnswered,
  branchHeadings,
  hardshipBranchRows,
  hardshipPayNote,
  hardshipRequestSheet,
  hardshipSummaryBlocks,
  noPlanYet,
  originalStays,
  requestSheetTitle,
} from './hardship-request'
import type { Block, Cell, FieldRow, SheetModel, SheetSection } from './types'

const MINUS = '−'
const INPUT = { siteUrl: 'site.invalid', printDate: '2026-12-02' }
const known = (cents: number): Amount => ({ kind: 'known', cents })

const run = (session: Session, ...commands: Command[]): Session => {
  let current = session
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
    current = result.session
  }
  return current
}

const section = (model: SheetModel, id: string): SheetSection => {
  const found = model.sections.find((s) => s.id === id)
  if (found === undefined) throw new Error(`no section ${id}`)
  return found
}

const cellText = (cell: Cell): string => {
  if (cell.kind === 'text') return cell.text
  if (cell.kind === 'tag') return `[${cell.word}]`
  if (cell.kind === 'money') return cell.figure + cell.lines.map((line) => ` (${line})`).join('')
  return ''
}

const rowsOf = (block: Block | undefined): [string, string][] => {
  if (block === undefined || block.kind !== 'fields') throw new Error('expected fields block')
  return block.rows.map((r: FieldRow) => [r.label, cellText(r.cell)])
}

const reneeCash155Pending = (): Session => {
  const base = run(
    reneeDraftedSession,
    {
      type: 'setSnapshot',
      snapshot: {
        time: null,
        cash: known(15500),
        card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
      },
    },
    { type: 'setHardshipStatus', status: 'pending' },
  )
  return base
}

describe('hardshipBranchRows (V7 to V9)', () => {
  test('V7 hardshipBranchRows of reneeDraftedSession returns original and proposed rows', () => {
    const rows = hardshipBranchRows(reneeDraftedSession)
    expect(rows).toHaveLength(2)
    expect(rows[0]).toEqual({
      heading: branchHeadings.original,
      endLabel: 'End of plan, Day 14, Mon Dec 14',
      end: { figure: `${MINUS}$30 short`, lines: [] },
      firstShort: `Day 12, Sat Dec 12, ${MINUS}$10 short`,
      zeroBuffer: false,
    })
    expect(rows[1]).toEqual({
      heading: branchHeadings.proposed,
      endLabel: 'End of plan, Day 14, Mon Dec 14',
      end: { figure: `${MINUS}$5 short`, lines: [] },
      firstShort: `Day 14, Mon Dec 14, ${MINUS}$5 short`,
      zeroBuffer: false,
    })
  })

  test('V8 hardshipBranchRows of confirmed, refused and pending', () => {
    const confirmed = hardshipBranchRows(reneeConfirmedSession)
    expect(confirmed).toHaveLength(1)
    expect(confirmed[0]?.heading).toBe('With the confirmed payment')
    expect(confirmed[0]?.end.figure).toBe(`${MINUS}$5 short`)

    const refused = hardshipBranchRows(run(reneeConfirmedSession, { type: 'setHardshipStatus', status: 'refused' }))
    expect(refused).toHaveLength(1)
    expect(refused[0]?.heading).toBe('With the original minimum')
    expect(refused[0]?.end.figure).toBe(`${MINUS}$30 short`)

    const pending = hardshipBranchRows(run(reneeDraftedSession, { type: 'setHardshipStatus', status: 'pending' }))
    expect(pending).toEqual(hardshipBranchRows(reneeDraftedSession))
  })

  test('V9 Renee with cash $155, pending, proposed $15 has zeroBuffer on proposed row only', () => {
    const rows = hardshipBranchRows(reneeCash155Pending())
    expect(rows).toEqual([
      {
        heading: 'With the original minimum',
        endLabel: 'End of plan, Day 14, Mon Dec 14',
        end: { figure: `${MINUS}$25 short`, lines: [] },
        firstShort: `Day 12, Sat Dec 12, ${MINUS}$5 short`,
        zeroBuffer: false,
      },
      {
        heading: 'If the issuer confirms my proposed payment',
        endLabel: 'End of plan, Day 14, Mon Dec 14',
        end: { figure: '$0', lines: [] },
        firstShort: 'none inside this plan',
        zeroBuffer: true,
      },
    ])
  })
})

describe('hardshipRequestSheet and hardshipSummaryBlocks (Q1 to Q18)', () => {
  test('Q1 sheet identity, footer and section order for reneeDraftedSession', () => {
    const sheet = hardshipRequestSheet(reneeDraftedSession, null, INPUT)
    if (sheet === null) throw new Error('expected sheet')
    expect(sheet.kind).toBe('hardshipRequest')
    expect(sheet.title).toBe(requestSheetTitle)
    expect(sheet.fictional).toBe(true)
    expect(sheet.pages).toBeNull()
    expect(sheet.footer).toEqual({
      siteUrl: 'site.invalid',
      printDate: '2026-12-02',
      versions: [{ id: 'hardship-request', version: 1 }],
    })
    expect(sheet.sections.map((s) => s.id)).toEqual(['request', 'terms', 'branches', 'questions', 'sources', 'notes'])
    for (const s of sheet.sections) {
      expect(s.boxed).toBe(false)
      expect(s.copyByHand).toBe(false)
    }
  })

  test('Q2 request section of Q1 holds checked line, status/bill fields and 3 default wording paragraphs', () => {
    const sheet = hardshipRequestSheet(reneeDraftedSession, null, INPUT)
    if (sheet === null) throw new Error('expected sheet')
    const req = section(sheet, 'request')
    expect(req.heading).toBe('Request')
    expect(req.blocks[0]).toEqual({
      kind: 'paragraph',
      text: `Official sources checked ${longDate(checkedDate('hardship-request'))}.`,
    })
    expect(rowsOf(req.blocks[1])).toEqual([
      ['Status', '[DRAFTED]'],
      ['Bill', 'Credit card minimum'],
      ['Minimum due', '$40'],
      ['Due on', 'Day 9, Wed Dec 9'],
    ])
    expect(req.blocks.slice(2)).toEqual([
      {
        kind: 'paragraph',
        text: 'I am contacting you about my credit card account. I am having trouble paying the full minimum right now.',
      },
      {
        kind: 'paragraph',
        text: 'I would like to ask for a temporary lower minimum payment. The amount I can pay is on my sheet.',
      },
      {
        kind: 'paragraph',
        text: 'Please tell me the dates it would apply, any fees or interest, and how the account would be reported. Please confirm the terms.',
      },
    ])
  })

  test('Q3 custom wording splits/trims lines, adds known reason, ignores unknown reason and empty wording', () => {
    const withReason = hardshipRequestSheet(
      reneeDraftedSession,
      { text: 'First line\n\n  Second line  ', reasonId: 'incomeLower' },
      INPUT,
    )
    if (withReason === null) throw new Error('expected sheet')
    expect(section(withReason, 'request').blocks.slice(2)).toEqual([
      { kind: 'paragraph', text: 'First line' },
      { kind: 'paragraph', text: 'Second line' },
      { kind: 'paragraph', text: 'Reason I may give: My income is lower than it was.' },
    ])

    const badReason = hardshipRequestSheet(reneeDraftedSession, { text: '   ', reasonId: 'nope' }, INPUT)
    if (badReason === null) throw new Error('expected sheet')
    expect(section(badReason, 'request').blocks).toHaveLength(2)
  })

  test('Q4 terms section of Q1', () => {
    const sheet = hardshipRequestSheet(reneeDraftedSession, null, INPUT)
    if (sheet === null) throw new Error('expected sheet')
    const terms = section(sheet, 'terms')
    expect(terms.heading).toBe(notReliefHeading)
    expect(terms.blocks.slice(0, 3)).toEqual(notReliefLines.map((text) => ({ kind: 'paragraph', text })))
    expect(rowsOf(terms.blocks[3])).toEqual([
      ['Proposed payment', '$15'],
      ['Confirmed payment', 'None yet'],
      ['Confirmed from', 'None yet'],
      ['Confirmed through', 'None yet'],
      ['Confirmed on', 'None yet'],
      ['Fee or catch-up amount', 'None reported'],
    ])
    expect(terms.blocks.slice(4)).toEqual([
      { kind: 'paragraph', text: debtOwedNote },
      { kind: 'paragraph', text: unknownTermsLine },
    ])
  })

  test('Q5 branches section of Q1', () => {
    const sheet = hardshipRequestSheet(reneeDraftedSession, null, INPUT)
    if (sheet === null) throw new Error('expected sheet')
    const branches = section(sheet, 'branches')
    expect(branches.heading).toBe('What this does to my plan')
    expect(branches.blocks).toHaveLength(2)
    expect(branches.blocks[0]?.kind === 'fields' && branches.blocks[0].heading).toBe('With the original minimum')
    expect(rowsOf(branches.blocks[0])).toEqual([
      ['End of plan, Day 14, Mon Dec 14', `${MINUS}$30 short`],
      ['First short day', `Day 12, Sat Dec 12, ${MINUS}$10 short`],
    ])
    expect(branches.blocks[1]?.kind === 'fields' && branches.blocks[1].heading).toBe(
      'If the issuer confirms my proposed payment',
    )
    expect(rowsOf(branches.blocks[1])).toEqual([
      ['End of plan, Day 14, Mon Dec 14', `${MINUS}$5 short`],
      ['First short day', `Day 14, Mon Dec 14, ${MINUS}$5 short`],
    ])
  })

  test('Q6 reneeConfirmedSession terms and single confirmed branch', () => {
    const sheet = hardshipRequestSheet(reneeConfirmedSession, null, INPUT)
    if (sheet === null) throw new Error('expected sheet')
    expect(rowsOf(section(sheet, 'terms').blocks[3])).toEqual([
      ['Proposed payment', '$15'],
      ['Confirmed payment', '$15'],
      ['Confirmed from', 'Day 9, Wed Dec 9'],
      ['Confirmed through', 'Day 9, Wed Dec 9'],
      ['Confirmed on', 'Day 2, Wed Dec 2'],
      ['Fee or catch-up amount', 'None reported'],
    ])
    const branches = section(sheet, 'branches')
    expect(branches.blocks).toHaveLength(1)
    expect(branches.blocks[0]?.kind === 'fields' && branches.blocks[0].heading).toBe('With the confirmed payment')
    expect(rowsOf(branches.blocks[0])).toEqual([
      ['End of plan, Day 14, Mon Dec 14', `${MINUS}$5 short`],
      ['First short day', `Day 14, Mon Dec 14, ${MINUS}$5 short`],
    ])
  })

  test('Q7 reneeConfirmedSession with status refused marks stored confirmed rows not in effect and adds originalStays', () => {
    const refused = run(reneeConfirmedSession, { type: 'setHardshipStatus', status: 'refused' })
    const sheet = hardshipRequestSheet(refused, null, INPUT)
    if (sheet === null) throw new Error('expected sheet')
    expect(rowsOf(section(sheet, 'terms').blocks[3])).toEqual([
      ['Proposed payment', '$15'],
      ['Confirmed payment', '$15 (not in effect)'],
      ['Confirmed from', 'Day 9, Wed Dec 9 (not in effect)'],
      ['Confirmed through', 'Day 9, Wed Dec 9 (not in effect)'],
      ['Confirmed on', 'Day 2, Wed Dec 2 (not in effect)'],
      ['Fee or catch-up amount', 'None reported'],
    ])
    const branches = section(sheet, 'branches')
    expect(branches.blocks).toHaveLength(2)
    expect(rowsOf(branches.blocks[0])).toEqual([
      ['End of plan, Day 14, Mon Dec 14', `${MINUS}$30 short`],
      ['First short day', `Day 12, Sat Dec 12, ${MINUS}$10 short`],
    ])
    expect(branches.blocks[1]).toEqual({ kind: 'paragraph', text: originalStays })
  })

  test('Q8 confirmed with unknown through date carries confirmedEndUnknown on end and first short day', () => {
    const unknownEnd = run(reneeConfirmedSession, {
      type: 'editHardshipRequest',
      terms: {
        proposed: known(1500),
        unknownTerms: [],
        reportedExtras: [],
        confirmed: {
          confirmedOn: { kind: 'known', date: '2026-12-02' },
          from: '2026-12-09',
          through: { kind: 'unknown' },
          payment: 1500,
        },
      },
    })
    const sheet = hardshipRequestSheet(unknownEnd, null, INPUT)
    if (sheet === null) throw new Error('expected sheet')
    expect(rowsOf(section(sheet, 'terms').blocks[3])).toContainEqual(['Confirmed through', "I don't know"])
    expect(rowsOf(section(sheet, 'branches').blocks[0])).toEqual([
      [
        'End of plan, Day 14, Mon Dec 14',
        `${MINUS}$5 short (does not include: the end date of the confirmed payment for Credit card minimum)`,
      ],
      [
        'First short day',
        `Day 14, Mon Dec 14, ${MINUS}$5 short (does not include: the end date of the confirmed payment for Credit card minimum)`,
      ],
    ])
  })

  test('Q9 confirmed with two extras prints both rows and extraMissing on end figure', () => {
    const withExtras = run(reneeConfirmedSession, {
      type: 'editHardshipRequest',
      terms: {
        proposed: known(1500),
        unknownTerms: [],
        reportedExtras: [
          { amount: known(500), on: { kind: 'known', date: '2026-12-09' } },
          { amount: { kind: 'unknown' }, on: { kind: 'unknown' } },
        ],
        confirmed: reneeConfirmedSession.hardshipRequest?.confirmed ?? null,
      },
    })
    const sheet = hardshipRequestSheet(withExtras, null, INPUT)
    if (sheet === null) throw new Error('expected sheet')
    const termRows = rowsOf(section(sheet, 'terms').blocks[3])
    expect(termRows.filter(([label]) => label === 'Fee or catch-up amount')).toEqual([
      ['Fee or catch-up amount', '$5; Day 9, Wed Dec 9'],
      ['Fee or catch-up amount', "I don't know; I don't know"],
    ])
    expect(rowsOf(section(sheet, 'branches').blocks[0])[0]?.[1]).toBe(
      `${MINUS}$10 short (does not include: a fee or catch-up amount for Credit card minimum, amount or date not known)`,
    )
  })

  test('Q10 zero buffer line follows proposed branch only on cash $155 pending', () => {
    const sheet = hardshipRequestSheet(reneeCash155Pending(), null, INPUT)
    if (sheet === null) throw new Error('expected sheet')
    const blocks = section(sheet, 'branches').blocks
    expect(blocks).toHaveLength(3)
    expect(blocks[0]?.kind).toBe('fields')
    expect(blocks[1]?.kind).toBe('fields')
    expect(blocks[2]).toEqual({ kind: 'paragraph', text: zeroBufferLine })
  })

  test('Q11 questions table lists unanswered questions in hardshipQuestionIds order or allAnswered', () => {
    const allEight = run(reneeDraftedSession, {
      type: 'editHardshipRequest',
      terms: {
        proposed: known(1500),
        unknownTerms: [...hardshipQuestionIds],
        reportedExtras: [],
        confirmed: null,
      },
    })
    const sheetAll = hardshipRequestSheet(allEight, null, INPUT)
    if (sheetAll === null) throw new Error('expected sheet')
    const tableBlock = section(sheetAll, 'questions').blocks[0]
    expect(tableBlock?.kind).toBe('table')
    if (tableBlock?.kind !== 'table') throw new Error('expected table')
    expect(tableBlock.caption).toBe('Questions still unanswered')
    expect(tableBlock.columns).toEqual(['Question', 'What the issuer said'])
    expect(tableBlock.rows).toHaveLength(8)
    for (const row of tableBlock.rows) {
      expect(row[0]?.kind).toBe('text')
      expect(row[1]).toEqual({ kind: 'blank' })
    }

    const oneFee = run(reneeDraftedSession, {
      type: 'editHardshipRequest',
      terms: { proposed: known(1500), unknownTerms: ['fees'], reportedExtras: [], confirmed: null },
    })
    const sheetOne = hardshipRequestSheet(oneFee, null, INPUT)
    if (sheetOne === null) throw new Error('expected sheet')
    const oneBlock = section(sheetOne, 'questions').blocks[0]
    expect(oneBlock?.kind === 'table' && oneBlock.rows).toHaveLength(1)

    const sheetNone = hardshipRequestSheet(reneeDraftedSession, null, INPUT)
    if (sheetNone === null) throw new Error('expected sheet')
    expect(section(sheetNone, 'questions').blocks).toEqual([{ kind: 'paragraph', text: allAnswered }])
  })

  test('Q12 sources and notes sections hold CFPB cardLink from register and write-in lines', () => {
    const view = hardshipTemplate('2026-12-02')
    if (view === null || !('reasons' in view)) throw new Error('expected ready template')
    const sheet = hardshipRequestSheet(reneeDraftedSession, null, INPUT)
    if (sheet === null) throw new Error('expected sheet')
    const sources = section(sheet, 'sources')
    expect(sources.heading).toBe(sourcesHeading)
    expect(sources.blocks).toEqual([
      { kind: 'source', label: 'CFPB payment difficulty guidance', url: view.cardLink.url },
      {
        kind: 'paragraph',
        text: 'You contact the issuer through its official channels. This site does not send or negotiate.',
      },
    ])
    expect(section(sheet, 'notes').blocks).toEqual([
      { kind: 'writeIn', label: 'The day I asked, and how:', lines: 1 },
      { kind: 'writeIn', label: 'What the issuer said:', lines: 3 },
    ])
  })

  test('Q13 no plan or no snapshot omits branches section and prints full date without a plan', () => {
    const noPlan = run(
      emptySession,
      {
        type: 'addCost',
        cost: {
          label: 'Credit card minimum',
          amount: known(4000),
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
    const sheetNoPlan = hardshipRequestSheet(noPlan, null, INPUT)
    if (sheetNoPlan === null) throw new Error('expected sheet')
    expect(sheetNoPlan.sections.map((s) => s.id)).not.toContain('branches')
    expect(rowsOf(section(sheetNoPlan, 'request').blocks[1])).toContainEqual(['Due on', 'Wed Dec 9, 2026'])
    expect(hardshipSummaryBlocks(noPlan)).toContainEqual({ kind: 'paragraph', text: noPlanYet })

    const planNoSnap = run(noPlan, { type: 'setPlan', start: '2026-12-01', lengthDays: 14 })
    const sheetPlanNoSnap = hardshipRequestSheet(planNoSnap, null, INPUT)
    if (sheetPlanNoSnap === null) throw new Error('expected sheet')
    expect(sheetPlanNoSnap.sections.map((s) => s.id)).not.toContain('branches')
    expect(rowsOf(section(sheetPlanNoSnap, 'request').blocks[1])).toContainEqual(['Due on', 'Day 9, Wed Dec 9'])
    expect(hardshipSummaryBlocks(planNoSnap)).toContainEqual({ kind: 'paragraph', text: noPlanYet })
  })

  test('Q14 withdrawn template, missing request or missing cost returns null', () => {
    const withdrawnReg = register.map((r) => (r.id === 'hardship-request' ? { ...r, withdrawn: true } : r))
    expect(hardshipRequestSheet(reneeDraftedSession, null, INPUT, withdrawnReg)).toBeNull()
    expect(hardshipRequestSheet(reneeExampleSession, null, INPUT)).toBeNull()
    expect(hardshipRequestSheet({ ...reneeDraftedSession, costs: [] }, null, INPUT)).toBeNull()
  })

  test('Q15 all eight statuses print their hardshipStatusWords tag cell', () => {
    for (const status of hardshipStatusOrder) {
      const session = run(reneeConfirmedSession, { type: 'setHardshipStatus', status })
      const sheet = hardshipRequestSheet(session, null, INPUT)
      if (sheet === null) throw new Error('expected sheet')
      const fields = section(sheet, 'request').blocks[1]
      if (fields === undefined || fields.kind !== 'fields') throw new Error('expected fields')
      expect(fields.rows[0]?.cell).toEqual({ kind: 'tag', word: hardshipStatusWords[status] })
    }
  })

  test('Q16 stale template on day 91 puts warning after checked line and keeps all text', () => {
    const stale = hardshipRequestSheet(reneeDraftedSession, null, {
      siteUrl: 'site.invalid',
      printDate: firstStaleDay('hardship-request'),
    })
    const fresh = hardshipRequestSheet(reneeDraftedSession, null, INPUT)
    if (stale === null || fresh === null) throw new Error('expected sheets')
    const blocks = section(stale, 'request').blocks
    expect(blocks[0]).toEqual({
      kind: 'paragraph',
      text: `Official sources checked ${longDate(checkedDate('hardship-request'))}.`,
    })
    expect(blocks[1]).toEqual({
      kind: 'paragraph',
      text: `These links and questions were last checked on ${longDate(checkedDate('hardship-request'))}. That is more than 90 days ago. The official pages may have changed.`,
    })
    expect(blocks.slice(2)).toEqual(section(fresh, 'request').blocks.slice(1))
  })

  test('Q17 request sheet does not mutate session and keeps typed wording in request section only', () => {
    const before = structuredClone(reneeDraftedSession)
    const sheet = hardshipRequestSheet(reneeDraftedSession, { text: 'UNIQUE-WORDING-MARKER', reasonId: null }, INPUT)
    if (sheet === null) throw new Error('expected sheet')
    expect(reneeDraftedSession).toEqual(before)
    for (const s of sheet.sections) {
      const serialized = JSON.stringify(s)
      if (s.id === 'request') expect(serialized).toContain('UNIQUE-WORDING-MARKER')
      else expect(serialized).not.toContain('UNIQUE-WORDING-MARKER')
    }
  })

  test('Q18 hardshipSummaryBlocks of reneeDraftedSession returns blocks in exact order', () => {
    const blocks = hardshipSummaryBlocks(reneeDraftedSession)
    expect(blocks.map((b) => b.kind)).toEqual([
      'fields',
      'paragraph',
      'paragraph',
      'paragraph',
      'paragraph',
      'paragraph',
      'fields',
      'fields',
      'paragraph',
    ])
    expect(blocks[0]?.kind === 'fields' && blocks[0].heading).toBe('Card bill request')
    expect(blocks.at(-1)).toEqual({ kind: 'paragraph', text: allAnswered })
  })

  test('ticket 64: hardshipPayNote and hardshipRequestSheet disclose counted expected pay when present', () => {
    expect(hardshipPayNote(reneeDraftedSession)).toBeNull()
    const withPay = run(reneeDraftedSession, {
      type: 'setIncome',
      income: {
        amount: known(10000),
        expectedOn: { kind: 'known', date: '2026-12-10' },
        usableOn: { kind: 'known', date: '2026-12-10' },
        method: 'cash',
        confirmed: 'no',
      },
    })
    const note = hardshipPayNote(withPay)
    expect(note?.screen).toBe(
      'These figures count the pay I expect, from Thu Dec 10. If it does not come, remove it or change its day.',
    )
    expect(note?.paper).toBe(
      'These figures count the pay I expect, from Thu Dec 10, 2026. If it does not come, choose Change my money and costs, then under Pay I expect choose Remove expected pay or change its day.',
    )
    const sheet = hardshipRequestSheet(withPay, null, INPUT)
    if (sheet === null) throw new Error('expected sheet')
    expect(section(sheet, 'branches').blocks.at(-1)).toEqual({ kind: 'paragraph', text: note?.paper })
  })
})
