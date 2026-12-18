// src/app/money-picture-monthly.test.ts
// Rows MW1 to MW4 of ticket 45 plus migrated banned-phrase checks for live domain how-long and income wording (M24, IW4).
import { describe, expect, test } from 'vite-plus/test'
import { name } from '../../app.config'
import { findBannedPhrases } from '../content/banned-phrases'
import {
  describeHowLong,
  describePay,
  howLong,
  howLongCarriedHeading,
  howLongCarriedHeadingBoth,
  howLongCarriedHeadingMonthly,
  howLongCarryClause,
  howLongCarryClauseBoth,
  howLongCarryClauseMonthly,
  howLongCounting,
  howLongHeading,
  howLongMonthlyCounting,
  howLongNoCostsSheet,
  howLongNoFigureSheet,
  howLongPartial,
  incomeSourceWords,
  laterPaysLine,
  livePay,
  payRepeatWords,
  reneeExampleSession,
  toForecastInput,
  type IncomeExpectation,
} from '../domain'
import { prdDanaSession } from '../domain/fixtures'
import { rentInput, sessionOf } from '../domain/monthly-test-support'
import { ENTER_WHEN_ORDER, WHEN_WORDS } from '../design/primitives/forms/costs-section'
import { continueWords } from '../features/resume/continue-words'
import { weekSheetFigures } from '../sheets/index'

describe('monthly week sheet figures and ticket 45 strings', () => {
  test('the week sheet figures of Rent read $400 at end of plan', () => {
    const figures = weekSheetFigures(sessionOf(100000, [rentInput()]))
    expect(figures?.end.figure).toBe('$400')
  })

  const M = {
    M1: WHEN_WORDS.monthly,
    M9a: howLongCarryClauseMonthly,
    M9b: howLongCarryClauseBoth,
    M10a: howLongCarriedHeadingMonthly,
    M10b: howLongCarriedHeadingBoth,
    M12: howLongMonthlyCounting,
    M15: continueWords.costsIntro,
  }

  test('MW1 each string is the Strings table, word for word', () => {
    expect(M).toEqual({
      M1: 'Every month',
      M9a: 'Monthly costs carry on past the plan end.',
      M9b: 'Daily and monthly costs carry on past the plan end.',
      M10a: 'Monthly costs carried past the plan end',
      M10b: 'Daily and monthly costs carried past the plan end',
      M12: 'A monthly cost keeps coming due on the same day of each month, on the last day of a shorter month, until its last due date if it has one.',
      M15: 'Add one cost for each line from line 9, in the order on my sheet. A daily cost starts on its first unpaid day. A monthly cost starts on its first unpaid due date.',
    })
    expect(ENTER_WHEN_ORDER.map((when) => WHEN_WORDS[when])).toEqual([
      'One day',
      'Every day',
      'Every week',
      'Every month',
      'No date yet',
    ])
  })

  test('MW2 findBannedPhrases finds none', () => {
    for (const [id, text] of Object.entries(M)) expect(findBannedPhrases(text), id).toEqual([])
  })

  test('MW3 none contains the working name of the product', () => {
    for (const [id, text] of Object.entries(M)) expect(text.toLowerCase(), id).not.toContain(name.toLowerCase())
  })

  test('MW4 M9 to M12 say safe, covered, fine, all set, guaranteed, will be or you are nowhere', () => {
    for (const id of ['M9a', 'M9b', 'M10a', 'M10b', 'M12'] as const) {
      expect(M[id], id).not.toMatch(/\b(safe|covered|fine|all set|guaranteed|will be|you are)\b/i)
    }
  })

  test('M24 live how-long wording passes banned-phrase checks', () => {
    const texts: string[] = [
      howLongHeading,
      howLongCarriedHeading,
      howLongCounting,
      howLongPartial,
      howLongNoCostsSheet,
      howLongNoFigureSheet,
      howLongCarryClause,
    ]
    for (const session of [prdDanaSession, reneeExampleSession, sessionOf(100000, [rentInput()])]) {
      const input = toForecastInput(session)
      if (input === null) continue
      const labelOf = (id: string) => session.costs.find((c) => c.id === id)?.label ?? id
      const how = describeHowLong(howLong(input), input.window, labelOf, input.costs.length, livePay(input))
      texts.push(how.covers, ...how.leftOut, ...how.carried.flatMap((c) => [c.label, c.value]))
      if (how.runsShort !== null) texts.push(how.runsShort)
      if (how.carryClause !== null) texts.push(how.carryClause)
      if (how.partialNote !== null) texts.push(how.partialNote)
      if (how.pocketAfterPlan !== null) texts.push(how.pocketAfterPlan.label, how.pocketAfterPlan.date)
      if (how.counting !== null) texts.push(how.counting)
    }
    for (const text of texts) expect(findBannedPhrases(text), text).toEqual([])
  })

  test('IW4 income repeat/source/pay wording passes banned-phrase checks and avoids reassuring words', () => {
    const sampleIncome: IncomeExpectation = {
      amount: { kind: 'known', cents: 8000 },
      expectedOn: { kind: 'known', date: '2026-12-04' },
      usableOn: { kind: 'known', date: '2026-12-05' },
      method: 'payCard',
      confirmed: 'unknown',
      source: 'unemployment',
      repeats: 'weekly',
    }
    const plan = { start: '2026-12-01', lengthDays: 14 }
    const texts = [
      ...Object.values(payRepeatWords),
      ...Object.values(incomeSourceWords),
      describePay(sampleIncome, plan),
      laterPaysLine(['2027-01-08', '2027-01-22']),
      laterPaysLine(['2027-01-08', '2027-01-22'], true),
    ]
    for (const text of texts) {
      expect(findBannedPhrases(text), text).toEqual([])
      for (const banned of ['safe', 'enough', 'will arrive', name.toLowerCase()]) {
        expect(text.toLowerCase(), text).not.toContain(banned)
      }
    }
  })
})
