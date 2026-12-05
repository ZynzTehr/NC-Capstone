// Rows MC4 to MC6 and MW1 to MW4 of ticket 45: the picture's lines for a monthly cost, and the strings M1 to M15.
import { describe, expect, test } from 'vite-plus/test'
import { name } from '../../../../app.config'
import { findBannedPhrases } from '../../../packages/content/banned-phrases'
import { timingRejectionWords } from '../../../packages/content/index'
import { weekSheetFigures } from '../../../packages/sheets/index'
import {
  howLongCarriedHeadingBoth,
  howLongCarriedHeadingMonthly,
  howLongCarryClauseBoth,
  howLongCarryClauseMonthly,
  howLongMonthlyCounting,
} from '../../../packages/domain'
import { foodInput, monthly, rentInput, sessionOf } from '../../../packages/domain/monthly-test-support'
import { continueWords } from '../continue/continue-words'
import { ENTER_WHEN_ORDER, WHEN_WORDS } from '../enter/costs-section'
import { moneyPicture } from './money-picture'

const picture = (cost = rentInput(), over: { unsure?: boolean } = {}) => {
  const found = moneyPicture(sessionOf(100000, [cost], { unsure: over.unsure ?? true }))
  if (found === null) throw new Error('no picture')
  return found
}

describe('the money picture of a monthly cost', () => {
  test('MC4 the day panel of Day 32 lists the rent as any cost, and the total says −$600', () => {
    const panel = picture().panels.find((p) => p.date === '2027-01-01')
    expect(panel?.debits.map((d) => d.text)).toEqual(['Rent −$600 (cash)'])
    expect(panel?.debitsTotal.figure).toBe('−$600')
    expect(panel?.heading).toBe('Day 32, Fri Jan 1')
  })

  test('MC5 the cost line says every month on the 1st, and through the last due date when there is one', () => {
    expect(picture().costs).toEqual([
      'Rent: $600 every month on the 1st, from Day 1, Tue Dec 1. Can be paid by: Cash only.',
    ])
    expect(picture(rentInput({ schedule: monthly(1, '2026-12-01', '2027-03-01') })).costs).toEqual([
      'Rent: $600 every month on the 1st, from Day 1, Tue Dec 1 through Mon Mar 1, 2027. Can be paid by: Cash only.',
    ])
  })

  test('the picture of Rent: covers 31 days, runs short Fri Jan 1, and the monthly clause', () => {
    const { howLong } = picture(rentInput(), { unsure: false })
    expect(howLong.covers).toBe('Covers your listed costs for 31 days.')
    expect(howLong.runsShort).toBe('(Money runs short Fri Jan 1)')
    expect(howLong.carryClause).toBe('Monthly costs carry on past the plan end.')
  })

  test('rent first due after the plan is owed later with its amount and date', () => {
    const found = picture(rentInput({ schedule: monthly(1, '2027-01-01') }), { unsure: false })
    expect(found.owedLater).toEqual(['Rent: $600 on Fri Jan 1, 2027. Owed later, and not in the end figure.'])
    expect(found.end.money.figure).toBe('$1,000')
  })

  test('the week sheet figures of Rent read as the picture does', () => {
    const figures = weekSheetFigures(sessionOf(100000, [rentInput()]))
    expect(figures?.end.figure).toBe('$400')
  })

  test('a daily cost alone is worded as it was', () => {
    const { howLong } = picture(foodInput(), { unsure: false })
    expect(howLong.carryClause).toBe('Daily costs carry on past the plan end.')
  })
})

describe('the strings of ticket 45', () => {
  const M = {
    M1: WHEN_WORDS.monthly,
    M9a: howLongCarryClauseMonthly,
    M9b: howLongCarryClauseBoth,
    M10a: howLongCarriedHeadingMonthly,
    M10b: howLongCarriedHeadingBoth,
    M12: howLongMonthlyCounting,
    M14: timingRejectionWords.timingCostMonthly,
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
      M14: 'This cost repeats every month, so it cannot be moved or split here. Its dates and amount stay as they are.',
      M15: 'Add one cost for each line from line 9, in the order on my sheet. A daily cost starts on its first unpaid day. A monthly cost starts on its first unpaid due date.',
    })
    expect(ENTER_WHEN_ORDER.map((when) => WHEN_WORDS[when])).toEqual([
      'One day',
      'Every day',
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
})
