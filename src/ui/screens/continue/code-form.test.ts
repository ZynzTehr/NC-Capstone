// Unit suite code-form: the pure side of the "Use my code" part of Continue my work (ticket 60, rows RN1, RN2, RN8, RN9 and
// RN15). The figures are the PRD's Dana and Renee rows, read through a code. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import {
  analyse,
  apply,
  danaAgreed37Session,
  danaDay7EndSession,
  danaExampleSession,
  encodeResume,
  reneeExampleSession,
  toReturnValues,
  type Command,
  type IncomeExpectation,
  type ReturnValues,
  type Session,
} from '../../../packages/domain'
import { weekSheetFigures } from '../../../packages/sheets/index'
import { resumeStream, wordsOfStream } from '../../../packages/domain'
import { codeMessage, codeWords } from './code-words'
import { readCode, rebuildFromCode, wordCount } from './code-form'

const run = (session: Session, ...commands: Command[]): Session => {
  let current = session
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
    current = result.session
  }
  return current
}
const valuesOf = (session: Session): ReturnValues => {
  const found = toReturnValues(session)
  if (found === null) throw new Error('no values')
  return found
}
const wordsOf = (session: Session): string => {
  const code = encodeResume(valuesOf(session), session.fictional)
  if (!code.ok) throw new Error(code.reason)
  return code.words.join(' ')
}
/** Reads the words as Continue does and gives the rebuilt session. */
const rebuilt = (text: string) => {
  const read = readCode(analyse(text))
  if (!read.ok) throw new Error(`not read: ${read.outcome.kind}`)
  const { result } = read.rebuilt.replay
  if (!result.ok) throw new Error('not rebuilt')
  return { read, session: result.session, figures: weekSheetFigures(result.session) }
}

const pay = (amount: number, source: IncomeExpectation['source']): IncomeExpectation => ({
  amount: { kind: 'known', cents: amount },
  expectedOn: { kind: 'known', date: '2026-12-10' },
  usableOn: { kind: 'known', date: '2026-12-11' },
  method: 'directDeposit',
  confirmed: 'yes',
  ...(source === undefined ? {} : { source }),
})

describe('a code read and rebuilt', () => {
  test("RN1: Dana's words give the PRD's Original row and the Check line of her sheet", () => {
    const { read, figures, session } = rebuilt(wordsOf(danaExampleSession))
    expect(figures?.usableTotal.figure).toBe('$178')
    expect(figures?.end.figure).toBe('−$37 short')
    expect(figures?.firstShort).toBe('Day 11, Fri Dec 11, −$7 short')
    expect(read.fictional).toBe('dana')
    expect(read.plan).toEqual({ start: '2026-12-01', lengthDays: 14 })
    expect(read.rebuilt.questions).toEqual([])
    expect(session.costs.map((cost) => cost.label)).toEqual(['Food', 'Bus', 'Contact', 'Family contribution'])
  })

  test("RN2: Renee's words give the PRD's Renee original row", () => {
    const { read, figures } = rebuilt(wordsOf(reneeExampleSession))
    expect(figures?.usableTotal.figure).toBe('$150')
    expect(figures?.end.figure).toBe('−$30 short')
    expect(figures?.firstShort).toBe('Day 12, Sat Dec 12, −$10 short')
    expect(read.fictional).toBe('renee')
  })

  test("RN8: a code made on Day 7 after two costs were paid gives Dana's Day 7 rows and asks the same questions the values do", () => {
    const { figures, read } = rebuilt(wordsOf(danaDay7EndSession))
    expect(figures?.usableTotal.figure).toBe('$70')
    expect(figures?.end.figure).toBe('$0')
    expect(figures?.firstShort).toBe('none inside this plan')
    expect(read.rebuilt.questions).toEqual([])
    // Without the paid marks the two costs from before Day 7 are asked about, as the boxes ask them for the same values.
    const unpaid = run(danaAgreed37Session, {
      type: 'replaceSnapshot',
      asOf: '2026-12-07',
      snapshot: {
        time: null,
        cash: { kind: 'known', cents: 3200 },
        card: { amount: { kind: 'known', cents: 3800 }, access: 'available' },
      },
    })
    const asked = rebuilt(wordsOf(unpaid))
    expect(asked.read.rebuilt.questions.map((question) => [question.costId, question.date])).toEqual([
      ['c3', '2026-12-01'],
      ['c4', '2026-12-05'],
    ])
    expect(asked.figures?.end.lines).not.toEqual([])
  })

  test('RN9: six expected incomes change no figure', () => {
    const six = run(danaExampleSession, {
      type: 'setIncomes',
      incomes: [
        pay(20000, undefined),
        pay(1000, 'job'),
        pay(30000, 'socialSecurity'),
        pay(4000, 'unemployment'),
        pay(500, 'other'),
        pay(60000, undefined),
      ],
    })
    const none = run(danaExampleSession, { type: 'clearIncome' })
    const withSix = rebuilt(wordsOf(six))
    const without = rebuilt(wordsOf(none))
    expect(withSix.figures).toEqual(without.figures)
    expect(withSix.session.moreIncome).toHaveLength(5)
    expect(withSix.figures?.usableTotal.figure).toBe('$178')
  })

  test("RN15: Dana's code says it is an example; the rebuilt session does not carry the mark (the gap of Question 12)", () => {
    const dana = rebuilt(wordsOf(danaExampleSession))
    expect(dana.read.fictional).toBe('dana')
    expect(dana.session.fictional).toBeNull()
    const own = rebuilt(wordsOf({ ...danaExampleSession, fictional: null }))
    expect(own.read.fictional).toBeNull()
  })

  test('a code that matches and is refused by the rebuild is a code that cannot be read', () => {
    const mismatched: ReturnValues = { ...valuesOf(danaExampleSession), planLength: 250 }
    const made = encodeResume(mismatched, null)
    if (!made.ok) throw new Error('not made')
    expect(rebuildFromCode(mismatched)).toBeNull()
    expect(readCode(analyse(made.words.join(' ')))).toEqual({ ok: false, outcome: { kind: 'unreadable' } })
  })

  test('EX9: a fictional mark of 9 to 15 matches every line and cannot be read, which is the message of R44', () => {
    const stream = resumeStream(wordsOf(danaExampleSession).split(' '))
    for (let mark = 9; mark <= 15; mark++) {
      const marked = [...stream]
      for (let bit = 0; bit < 4; bit++) marked[10 + bit] = Math.floor(mark / 2 ** (3 - bit)) % 2
      const outcome = analyse(wordsOfStream(marked).join(' ')).outcome
      expect(outcome, `mark ${mark}`).toEqual({ kind: 'unreadable' })
      expect(codeMessage(outcome), `mark ${mark}`).toBe(codeWords.unreadable)
    }
  })

  test('the live count and the one message', () => {
    expect(wordCount(analyse('banyan dogwood'))).toBe(2)
    expect(codeMessage(analyse('').outcome)).toBe(codeWords.empty)
    expect(codeMessage(analyse(wordsOf(danaExampleSession)).outcome)).toBeNull()
  })
})
