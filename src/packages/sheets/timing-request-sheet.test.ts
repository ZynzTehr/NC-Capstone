// src/packages/sheets/timing-request-sheet.test.ts
// Unit suite timing-request-sheet: rows H1 to H16, R1 to R14 and C9 of ticket 17. Expected values are literals from the
// PRD's Dana table or sums worked in the ticket's rows from their own inputs.
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from '../content/banned-phrases'
import {
  longDate,
  staleTimingWarning,
  timingRequestWords,
  timingTemplate,
  type ReadyTimingTemplate,
  type RequestRoleId,
} from '../content/index'
import { checkedDate, firstStaleDay } from '../content/register-dates.ts'
import {
  apply,
  danaAgreed37Session,
  danaAsked37Session,
  danaExampleSession,
  danaMovedAllSession,
  danaPartAgreed20Session,
  danaRefused37Session,
  emptySession,
  timingAnswerWords,
  timingStatusWords,
  type Amount,
  type Command,
  type Installment,
  type Session,
} from '../domain'
import { toPlainText } from './to-plain-text'
import type { Block, FieldRow, SheetModel, SheetSection } from './types'
import { requestBranches } from './week-sheet'
import { defaultRequestWording, timingRequestSheet } from './timing-request-sheet'

const MINUS = '−'
const FOOTER = { siteUrl: 'site.invalid', printDate: '2026-12-02', versions: [] }
const ready = (today: string): ReadyTimingTemplate => {
  const view = timingTemplate(today)
  if (view === null || !('roles' in view)) throw new Error('not ready')
  return view
}
const TEMPLATE = ready('2026-12-02')
const STALE = ready(firstStaleDay('timing-request'))

const run = (session: Session, ...commands: Command[]): Session => {
  let current = session
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
    current = result.session
  }
  return current
}
const original: Installment = { on: '2026-12-05', cents: 6000 }
const split37: Installment[] = [
  { on: '2026-12-05', cents: 2300 },
  { on: '2026-12-15', cents: 3700 },
]
const split20: Installment[] = [
  { on: '2026-12-05', cents: 4000 },
  { on: '2026-12-15', cents: 2000 },
]
const moveAll: Installment[] = [{ on: '2026-12-15', cents: 6000 }]
const E1_ORIGINAL = `End of plan, Day 14, Mon Dec 14: ${MINUS}$37 short. First short day: Day 11, Fri Dec 11, ${MINUS}$7 short.`
const E1_PROPOSED = 'End of plan, Day 14, Mon Dec 14: $0. First short day: none inside this plan.'
const E7_LINE = 'End of plan, Day 14, Mon Dec 14: $23. First short day: none inside this plan.'
const H1_TEXT =
  'Hello. I am asking about the $60 I planned to pay on Sat Dec 5, 2026. Could I pay $23 on Sat Dec 5, 2026 and the remaining $37 on Tue Dec 15, 2026? The total stays the same. Thank you.'
const H2_TEXT =
  'Hello. I am asking about the $60 I planned to pay on Sat Dec 5, 2026. Could I pay $40 on Sat Dec 5, 2026 and the remaining $20 on Tue Dec 15, 2026? The total stays the same. Thank you.'
const H3_TEXT =
  'Hello. I am asking about the $60 I planned to pay on Sat Dec 5, 2026. Could I pay all of it on Tue Dec 15, 2026 instead? The total stays the same. Thank you.'
const PHONE_COST = {
  type: 'addCost',
  cost: {
    label: 'Phone',
    amount: { kind: 'unknown' },
    schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-03' } },
    permitted: 'cash',
    assigned: 'cash',
    kind: 'everyday',
    issuer: 'notApplicable',
  },
} as const satisfies Command

const freeze = <T>(value: T): T => {
  if (typeof value === 'object' && value !== null) {
    for (const child of Object.values(value)) freeze(child)
    Object.freeze(value)
  }
  return value
}
const branches = (session: Session, proposed: Installment[]) => {
  const found = requestBranches(session, 'c4', proposed)
  if (found === null) throw new Error('no branches')
  return found
}
const sheetOf = (
  session: Session,
  role: RequestRoleId | null = 'family',
  wording: string | null = null,
  template: ReadyTimingTemplate = TEMPLATE,
): SheetModel => {
  const model = timingRequestSheet(session, 'c4', { role, wording }, template, FOOTER)
  if (model === null) throw new Error('no sheet')
  return model
}
const section = (model: SheetModel, id: string): SheetSection => {
  const found = model.sections.find((candidate) => candidate.id === id)
  if (found === undefined) throw new Error(`no section ${id}`)
  return found
}
const textOfBlock = (block: Block): string[] => {
  switch (block.kind) {
    case 'paragraph':
      return [block.text]
    case 'fields':
      return [
        ...(block.heading === null ? [] : [block.heading]),
        ...block.rows.flatMap((row) => [
          row.label,
          row.cell.kind === 'text' ? row.cell.text : row.cell.kind === 'tag' ? row.cell.word : '',
        ]),
      ]
    case 'writeIn':
      return [block.label]
    case 'checklist':
      return block.items
    default:
      return []
  }
}
const allTexts = (model: SheetModel): string[] => [
  model.title,
  ...model.sections.flatMap((s) => [s.heading, ...s.blocks.flatMap(textOfBlock)]),
]
const fieldRows = (block: Block | undefined) => {
  if (block === undefined || block.kind !== 'fields') throw new Error('not a fields block')
  return block.rows
}
const cellText = (row: FieldRow | undefined): string => {
  if (row === undefined) throw new Error('no row')
  const { cell } = row
  return cell.kind === 'text' ? cell.text : cell.kind === 'tag' ? cell.word : `<${cell.kind}>`
}

describe('defaultRequestWording and requestBranches', () => {
  test('H1 split $37', () => {
    expect(defaultRequestWording(original, split37, TEMPLATE.wording)).toBe(H1_TEXT)
  })
  test('H2 split $20', () => {
    expect(defaultRequestWording(original, split20, TEMPLATE.wording)).toBe(H2_TEXT)
  })
  test('H3 move all', () => {
    expect(defaultRequestWording(original, moveAll, TEMPLATE.wording)).toBe(H3_TEXT)
  })
  test('H4 none of the texts is banned, and an empty list gives the empty text', () => {
    for (const text of [H1_TEXT, H2_TEXT, H3_TEXT]) expect(findBannedPhrases(text)).toEqual([])
    for (const list of [split37, split20, moveAll]) {
      expect(findBannedPhrases(defaultRequestWording(original, list, TEMPLATE.wording))).toEqual([])
    }
    expect(defaultRequestWording(original, [], TEMPLATE.wording)).toBe('')
  })
  test('H5 split $37 on the asked session', () => {
    const found = branches(danaAsked37Session, split37)
    expect(found.original).toBe(E1_ORIGINAL)
    expect(found.proposed).toBe(E1_PROPOSED)
    expect(found.zeroLine).toBe(timingRequestWords.zeroIfAgreed)
  })
  test('H6 split $20', () => {
    const found = branches(danaAsked37Session, split20)
    expect(found.proposed).toBe(
      `End of plan, Day 14, Mon Dec 14: ${MINUS}$17 short. First short day: Day 13, Sun Dec 13, ${MINUS}$7 short.`,
    )
    expect(found.zeroLine).toBeNull()
  })
  test('H7 move all', () => {
    const found = branches(danaAsked37Session, moveAll)
    expect(found.proposed).toBe(E7_LINE)
    expect(found.zeroLine).toBeNull()
  })
  test('H8 one installment of $60 on Dec 10, inside the plan', () => {
    const found = branches(danaAsked37Session, [{ on: '2026-12-10', cents: 6000 }])
    expect(found.proposed).toBe(E1_ORIGINAL)
    expect(found.zeroLine).toBeNull()
  })
  test('H9 Dana on a 21 day plan', () => {
    const session = run(danaAsked37Session, { type: 'setPlan', start: '2026-12-01', lengthDays: 21 })
    const found = branches(session, split37)
    expect(found.original).toBe(
      `End of plan, Day 21, Mon Dec 21: ${MINUS}$107 short. First short day: Day 11, Fri Dec 11, ${MINUS}$7 short.`,
    )
    expect(found.proposed).toBe(
      `End of plan, Day 21, Mon Dec 21: ${MINUS}$107 short. First short day: Day 15, Tue Dec 15, ${MINUS}$47 short.`,
    )
    expect(found.zeroLine).toBeNull()
  })
  test('H10 the cash amount unknown', () => {
    const unknown: Amount = { kind: 'unknown' }
    const session = run(danaAsked37Session, {
      type: 'setSnapshot',
      snapshot: { time: null, cash: unknown, card: { amount: { kind: 'known', cents: 3800 }, access: 'available' } },
    })
    const line =
      'End of plan, Day 14, Mon Dec 14: no figure yet (missing: the cash amount). First short day: no figure yet.'
    const found = branches(session, split37)
    expect(found.original).toBe(line)
    expect(found.proposed).toBe(line)
    expect(found.zeroLine).toBeNull()
  })
  test('H11 a cost with an unknown amount', () => {
    const session = run(danaAsked37Session, PHONE_COST)
    const found = branches(session, split37)
    expect(found.original).toBe(
      `End of plan, Day 14, Mon Dec 14: ${MINUS}$37 short (does not include: Phone, amount not known). First short day: Day 11, Fri Dec 11, ${MINUS}$7 short (does not include: Phone, amount not known).`,
    )
    expect(found.proposed).toBe(
      'End of plan, Day 14, Mon Dec 14: $0 (does not include: Phone, amount not known). First short day: none shows yet, and these figures leave something out.',
    )
    expect(found.zeroLine).toBe(timingRequestWords.zeroIfAgreed)
  })
  test('H12 a request already agreed', () => {
    expect(branches(danaAgreed37Session, split37).zeroLine).toBe(timingRequestWords.zeroInEffect)
    expect(branches(danaPartAgreed20Session, split37).zeroLine).toBeNull()
  })
  test('H13 no plan, no snapshot and an unknown cost id', () => {
    expect(requestBranches(emptySession, 'c4', split37)).toBeNull()
    const noSnapshot = { ...danaAsked37Session, snapshot: null }
    expect(requestBranches(noSnapshot, 'c4', split37)).toBeNull()
    expect(requestBranches(danaAsked37Session, 'c99', split37)).toBeNull()
  })
  test('H14 a deep-frozen session is not changed and a second call returns equal values', () => {
    const frozen = freeze(structuredClone(danaAsked37Session))
    const before = JSON.stringify(frozen)
    const first = requestBranches(frozen, 'c4', split37)
    const second = requestBranches(frozen, 'c4', split37)
    expect(first).toEqual(second)
    expect(JSON.stringify(frozen)).toBe(before)
  })
  test('H15 and H16 the dated texts carry no day number and the existing texts are unchanged', () => {
    const found = branches(danaAsked37Session, split37)
    expect(found.originalDates).toBe(
      `End of plan, Mon Dec 14, 2026: ${MINUS}$37 short. First short day: Fri Dec 11, 2026, ${MINUS}$7 short.`,
    )
    expect(found.proposedDates).toBe('End of plan, Mon Dec 14, 2026: $0. First short day: none inside this plan.')
    expect(found.originalDates).not.toMatch(/Day \d/)
    expect(found.proposedDates).not.toMatch(/Day \d/)
    expect(found.original).toBe(E1_ORIGINAL)
    expect(found.proposed).toBe(E1_PROPOSED)
  })
})

describe('the request sheet', () => {
  test('R1 the model and its sections', () => {
    const model = sheetOf(danaAsked37Session)
    expect(model.kind).toBe('timingRequest')
    expect(model.title).toBe('My request')
    expect(model.fictional).toBe(true)
    expect(model.pages).toBeNull()
    expect(model.footer).toEqual(FOOTER)
    expect(model.sections.map((s) => s.id)).toEqual(['payment', 'wording', 'changes', 'answer'])
    for (const s of model.sections) {
      expect(s.boxed).toBe(false)
      expect(s.copyByHand).toBe(false)
    }
  })
  test('R2 the payment section', () => {
    const payment = section(sheetOf(danaAsked37Session), 'payment')
    const [fields, total] = payment.blocks
    const rows = fieldRows(fields)
    expect(rows.map((row) => [row.label, cellText(row), row.hint])).toEqual([
      ['Who I am asking', 'A family member', null],
      ['Original', '$60 on Sat Dec 5, 2026', null],
      ['What I am asking for', '$23 on Sat Dec 5, 2026; $37 on Tue Dec 15, 2026', null],
      ['Status', 'WAITING FOR AN ANSWER', null],
      ['In effect now', '$60 on Sat Dec 5, 2026 (not paid)', null],
    ])
    expect(rows[3]?.cell.kind).toBe('tag')
    expect(fields !== undefined && fields.kind === 'fields' && fields.heading).toBeNull()
    expect(total).toEqual({
      kind: 'paragraph',
      text: 'The total stays the same. Money moved to a later day is still owed.',
    })
    expect(payment.blocks).toHaveLength(2)
  })
  test('R3 the wording section', () => {
    const first = section(sheetOf(danaAsked37Session), 'wording')
    expect(first.blocks).toEqual([{ kind: 'paragraph', text: H1_TEXT }])
    const lines = section(sheetOf(danaAsked37Session, 'family', 'Line one\r\n\n  Line two  \nLine three'), 'wording')
    expect(lines.blocks).toEqual([
      { kind: 'paragraph', text: 'Line one' },
      { kind: 'paragraph', text: 'Line two' },
      { kind: 'paragraph', text: 'Line three' },
    ])
    for (const empty of ['', '   ']) {
      expect(section(sheetOf(danaAsked37Session, 'family', empty), 'wording').blocks).toEqual([
        { kind: 'writeIn', label: 'My words', lines: 4 },
      ])
    }
  })
  test('R4 the changes section', () => {
    const changes = section(sheetOf(danaAsked37Session), 'changes')
    expect(changes.heading).toBe('What this would change')
    const rows = fieldRows(changes.blocks[0])
    expect(rows.map((row) => [row.label, cellText(row)])).toEqual([
      [
        'If nothing changes',
        `End of plan, Mon Dec 14, 2026: ${MINUS}$37 short. First short day: Fri Dec 11, 2026, ${MINUS}$7 short.`,
      ],
      ['If this is agreed in full', 'End of plan, Mon Dec 14, 2026: $0. First short day: none inside this plan.'],
    ])
    expect(changes.blocks[1]).toEqual({ kind: 'paragraph', text: timingRequestWords.zeroIfAgreed })
  })
  test('R5 the zero line follows the status', () => {
    expect(section(sheetOf(danaAgreed37Session), 'changes').blocks[1]).toEqual({
      kind: 'paragraph',
      text: timingRequestWords.zeroInEffect,
    })
    expect(section(sheetOf(danaRefused37Session), 'changes').blocks[1]).toEqual({
      kind: 'paragraph',
      text: timingRequestWords.zeroIfAgreed,
    })
    expect(section(sheetOf(danaMovedAllSession), 'changes').blocks).toHaveLength(1)
  })
  test('R6 the answer section', () => {
    const answer = section(sheetOf(danaAsked37Session), 'answer')
    expect(answer.heading).toBe('The answer I received')
    expect(answer.blocks).toEqual([
      {
        kind: 'checklist',
        items: ['They agreed to what I asked', 'They agreed to something different', 'They said no', 'No answer yet'],
      },
      { kind: 'writeIn', label: 'What was agreed, in my words', lines: 2 },
      {
        kind: 'paragraph',
        text: 'Nothing changes until someone agrees. When they answer, open this request on the website and choose their answer.',
      },
    ])
  })
  test('R7 a null role is a blank cell', () => {
    const rows = fieldRows(section(sheetOf(danaAsked37Session, null), 'payment').blocks[0])
    expect(rows[0]?.cell).toEqual({ kind: 'blank' })
  })
  test('R8 no request, an unknown cost and no plan give null', () => {
    const inputs = { role: null, wording: null }
    expect(timingRequestSheet(danaExampleSession, 'c4', inputs, TEMPLATE, FOOTER)).toBeNull()
    expect(timingRequestSheet(danaAsked37Session, 'c99', inputs, TEMPLATE, FOOTER)).toBeNull()
    expect(timingRequestSheet({ ...danaAsked37Session, plan: null }, 'c4', inputs, TEMPLATE, FOOTER)).toBeNull()
  })
  test('R9 agreed in part', () => {
    const rows = fieldRows(section(sheetOf(danaPartAgreed20Session), 'payment').blocks[0])
    expect(cellText(rows[3])).toBe('AGREED TO SOMETHING DIFFERENT')
    expect(cellText(rows[2])).toBe('$23 on Sat Dec 5, 2026; $37 on Tue Dec 15, 2026')
    expect(cellText(rows[4])).toBe('$40 on Sat Dec 5, 2026 (not paid); $20 on Tue Dec 15, 2026 (not paid)')
  })
  test('R10 a paid first installment', () => {
    const paid = run(danaAgreed37Session, { type: 'markPaid', costId: 'c4', on: '2026-12-05' })
    const rows = fieldRows(section(sheetOf(paid), 'payment').blocks[0])
    expect(cellText(rows[4])).toBe('$23 on Sat Dec 5, 2026 (paid); $37 on Tue Dec 15, 2026 (not paid)')
  })
  test('R11 the plain text of the sheet is empty', () => {
    expect(toPlainText(sheetOf(danaAsked37Session))).toBe('')
  })
  test('R12 no banned phrase and no word safe', () => {
    for (const session of [danaAsked37Session, danaAgreed37Session, danaPartAgreed20Session]) {
      for (const text of allTexts(sheetOf(session))) {
        expect(findBannedPhrases(text)).toEqual([])
        expect(text.toLowerCase()).not.toMatch(/\bsafe\b/)
      }
    }
  })
  test('R13 no day number, no plan section and no Day 1 line', () => {
    for (const session of [danaAsked37Session, danaAgreed37Session, danaPartAgreed20Session]) {
      const model = sheetOf(session)
      expect(model.sections.some((s) => s.id === 'plan')).toBe(false)
      for (const text of [...allTexts(model), model.title, JSON.stringify(model.footer)]) {
        expect(text).not.toMatch(/Day \d/)
      }
    }
  })
  test('R14 the changed tags and answer are not banned and say nothing about part or pending', () => {
    for (const text of [
      timingStatusWords.asked,
      timingStatusWords.agreedInPart,
      timingAnswerWords.asked,
      timingAnswerWords.agreedInPart,
    ]) {
      expect(findBannedPhrases(text), text).toEqual([])
      expect(text, text).not.toMatch(/\bpart of it\b|\bpending\b|\bin part\b/i)
    }
  })
  test('C9 a stale view puts its warning first, a fresh view does not', () => {
    const stale = section(sheetOf(danaAsked37Session, 'family', null, STALE), 'payment')
    expect(stale.blocks[0]).toEqual({
      kind: 'paragraph',
      text: staleTimingWarning.replaceAll('{date}', longDate(checkedDate('timing-request'))),
    })
    expect(stale.blocks[1]?.kind).toBe('fields')
    expect(section(sheetOf(danaAsked37Session), 'payment').blocks[0]?.kind).toBe('fields')
  })
  test('PS-17 defaultRequestWording ignores Object.prototype keys', () => {
    const raw = { split: 'Keep {constructor} and {__proto__}.', move: 'Keep {constructor} and {__proto__}.' }
    expect(defaultRequestWording(original, split37, raw)).toBe('Keep {constructor} and {__proto__}.')
    expect(defaultRequestWording(original, moveAll, raw)).toBe('Keep {constructor} and {__proto__}.')
  })
  test('Gate 3 L1-B4: requestBranches and timingRequestSheet disclose counted pay and removal without day numbers', () => {
    expect(branches(danaAsked37Session, split37).payNote).toBeNull()
    const withPay = run(danaAsked37Session, {
      type: 'setIncome',
      income: {
        amount: { kind: 'known', cents: 10000 },
        expectedOn: { kind: 'known', date: '2026-12-10' },
        usableOn: { kind: 'known', date: '2026-12-10' },
        method: 'cash',
        confirmed: 'no',
      },
    })
    const found = branches(withPay, split37)
    expect(found.payNote).toEqual({
      screen:
        'These figures count the pay I expect, from Thu Dec 10. If it does not come, remove it or change its day.',
      paper:
        'These figures count the pay I expect, from Thu Dec 10, 2026. If it does not come, choose Change my money and costs, then under Pay I expect choose Remove expected pay or change its day.',
    })
    const model = sheetOf(withPay)
    const paragraphs = section(model, 'changes').blocks.flatMap((b) => (b.kind === 'paragraph' ? [b.text] : []))
    expect(paragraphs).toContain(found.payNote?.paper)
    for (const text of [...allTexts(model), model.title, JSON.stringify(model.footer)]) {
      expect(text).not.toMatch(/Day \d/)
    }
  })
})
