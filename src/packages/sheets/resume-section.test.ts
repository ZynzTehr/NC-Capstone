// Unit suite resume-section: rows RZ1 to RZ6 and RZ8 of ticket 60 (stage C). The words on the printed sheet are the card's words,
// made from the same return values as the return block. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import {
  apply,
  danaExampleSession,
  decodeResume,
  encodeResume,
  reneeExampleSession,
  toReturnValues,
  type Command,
  type Session,
} from '../domain'
import { blankWeekSheet } from './blank-week-sheet'
import {
  RESUME_CANNOT,
  RESUME_CHECK_NOTE,
  RESUME_HEADING,
  RESUME_HOW_TO,
  RESUME_PRIVACY_NOTE,
  resumeCountText,
} from './resume-section'
import { toPlainText } from './to-plain-text'
import type { Block, SheetModel } from './types'
import { weekSheet, type WeekSheetOptions } from './week-sheet'

const FOOTER = { siteUrl: 'site.invalid', printDate: '2026-12-02', versions: [] }
const WITH_CODE: WeekSheetOptions = {
  sections: ['balances', 'costs', 'firstGap', 'returnBlock', 'resumeCode', 'handwriting'],
  applicationFacts: [],
}
const WITHOUT_CODE: WeekSheetOptions = {
  ...WITH_CODE,
  sections: WITH_CODE.sections.filter((id) => id !== 'resumeCode'),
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
const build = (session: Session, options: WeekSheetOptions = WITH_CODE): SheetModel => {
  const model = weekSheet(session, options, FOOTER)
  if (model === null) throw new Error('no sheet')
  return model
}
const cardWords = (session: Session, chosen: string[] = []): { words: string[]; lines: string[][] } => {
  const values = toReturnValues(session, { actionIds: chosen })
  if (values === null) throw new Error('no values')
  const code = encodeResume(values, session.fictional)
  if (!code.ok) throw new Error(code.reason)
  return code
}
const codeBlock = (model: SheetModel): string[][] => {
  const block = model.sections
    .find((section) => section.id === 'resumeCode')
    ?.blocks.find((entry) => entry.kind === 'code')
  if (block === undefined || block.kind !== 'code') throw new Error('no code block')
  return block.lines
}

const tooEarly = (): Session =>
  run(
    danaExampleSession,
    { type: 'clear' },
    { type: 'setPlan', start: '2025-12-31', lengthDays: 14 },
    {
      type: 'setSnapshot',
      snapshot: {
        time: null,
        cash: { kind: 'known', cents: 100 },
        card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
      },
    },
  )

describe('the code on the week sheet', () => {
  test("RZ2: Dana's sheet with the box ticked has a boxed section in the ticket's order, after the return block", () => {
    const model = build(danaExampleSession)
    const ids = model.sections.map((section) => section.id)
    expect(ids.indexOf('resumeCode')).toBe(ids.indexOf('returnBlock') + 1)
    const section = model.sections.find((entry) => entry.id === 'resumeCode')
    expect(section).toMatchObject({ heading: 'My code to continue later', boxed: true, copyByHand: true })
    const kinds = (section?.blocks ?? []).map((block) => block.kind)
    expect(kinds).toEqual(['paragraph', 'code', 'paragraph', 'paragraph', 'paragraph'])
    const paragraphs = (section?.blocks ?? []).flatMap((block: Block) =>
      block.kind === 'paragraph' ? [block.text] : [],
    )
    expect(paragraphs).toEqual([
      '36 words in 9 lines',
      'To continue, go to the website address at the foot of this page, choose Continue my work, and type these words. Capital letters, spaces and the line numbers do not matter.',
      'The last word of each line checks that line. If the site points to a line, read that line again on this paper.',
      'Keep this sheet private. Anyone who sees these words can read the numbers in them.',
    ])
    expect(RESUME_HEADING).toBe('My code to continue later')
    expect(RESUME_HOW_TO).toBe(paragraphs[1])
    expect(RESUME_CHECK_NOTE).toBe(paragraphs[2])
    expect(RESUME_PRIVACY_NOTE).toBe(paragraphs[3])
    expect(resumeCountText(36, 9)).toBe(paragraphs[0])
  })

  test("RZ3: the sheet's words are the card's words, and decode to the return block's values with a chosen action", () => {
    expect(codeBlock(build(danaExampleSession))).toEqual(cardWords(danaExampleSession).lines)
    const withAction = run(danaExampleSession, {
      type: 'addAction',
      action: {
        subject: 'assistance',
        routeId: 'california',
        channel: 'online',
        started: { reported: true, on: { kind: 'known', date: '2026-12-02' } },
        submitted: { reported: false, on: { kind: 'unknown' } },
        evidenceHeld: true,
        verificationRequested: { reported: false, on: { kind: 'unknown' } },
        response: { reported: false, on: { kind: 'unknown' } },
        issued: 'unknown',
        usable: 'unknown',
        access: 'notApplicable',
        note: null,
      },
    })
    const ids = withAction.actionRecords.map((record) => record.id)
    const model = build(withAction, {
      ...WITH_CODE,
      sections: [...WITH_CODE.sections, 'actionSummaries'],
      actionIds: ids,
    })
    const lines = codeBlock(model)
    expect(lines).toEqual(cardWords(withAction, ids).lines)
    const read = decodeResume(lines.flat())
    expect(read.ok).toBe(true)
    if (!read.ok) return
    const values = toReturnValues(withAction, { actionIds: ids })
    expect(read.values).toEqual({ ...values, countedTime: null })
    expect(read.values.actionSummaries).toHaveLength(1)
  })

  test('RZ4: with the box unticked there is no section', () => {
    expect(build(danaExampleSession, WITHOUT_CODE).sections.map((section) => section.id)).not.toContain('resumeCode')
  })

  test('RZ1: the blank week sheet has no code section', () => {
    expect(
      blankWeekSheet({ siteUrl: 'site.invalid', printDate: '2026-12-02' }).sections.map((section) => section.id),
    ).not.toContain('resumeCode')
  })

  test('RZ5: the plain-text view has the heading, the lines as Line n: words, and the three notes, with no square', () => {
    const text = toPlainText(build(danaExampleSession))
    const section = text.slice(text.indexOf('My code to continue later'))
    const lines = cardWords(danaExampleSession).lines
    expect(section.split('\n')).toEqual([
      'My code to continue later',
      '36 words in 9 lines',
      ...lines.map((words, at) => `Line ${at + 1}: ${words.join(' ')}`),
      RESUME_HOW_TO,
      RESUME_CHECK_NOTE,
      RESUME_PRIVACY_NOTE,
    ])
    expect(text).not.toMatch(/square|QR|camera|scan/i)
  })

  test('RZ6: a fictional example is marked fictional on the sheet, and a person own numbers are not', () => {
    expect(build(danaExampleSession).fictional).toBe(true)
    expect(build(reneeExampleSession).fictional).toBe(true)
    expect(build({ ...danaExampleSession, fictional: null }).fictional).toBe(false)
  })

  test('RZ8: numbers that cannot be coded print R11 in the place of the words', () => {
    const section = build(tooEarly()).sections.find((entry) => entry.id === 'resumeCode')
    expect(section?.blocks).toEqual([{ kind: 'paragraph', text: RESUME_CANNOT }])
    expect(RESUME_CANNOT).toBe('These numbers do not fit in a code. My week sheet still prints them.')
  })

  test('RZ8: with the return values unticked, numbers that cannot be coded leave the section off, not a false R11', () => {
    const options: WeekSheetOptions = {
      ...WITH_CODE,
      sections: WITH_CODE.sections.filter((id) => id !== 'returnBlock'),
    }
    const ids = build(tooEarly(), options).sections.map((section) => section.id)
    expect(ids).not.toContain('resumeCode')
    expect(ids).not.toContain('returnBlock')
    // A code that can be made is still printed with the return values unticked.
    expect(build(danaExampleSession, options).sections.map((section) => section.id)).toContain('resumeCode')
  })
})
