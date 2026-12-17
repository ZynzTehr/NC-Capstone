// The words of the expected income fields (strings J1 to J8 and J25 to J27 of ticket 54), word for word, and the rows IE2, IE4,
// IE8 and IE13 that read them.
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from '../../content/banned-phrases'
import { incomeSourceWords, payRepeatWords } from '../../domain'
import {
  amountLabel,
  confirmLegend,
  HINT_EVERY_MONTH,
  HINT_FIRST_PAY_DAY,
  HINT_FIRST_USABLE,
  INCOME_CAP_LINE,
  INCOME_HOW_OFTEN,
  INCOME_KIND,
  MESSAGE_CHOOSE_HOW_OFTEN,
  MESSAGE_CHOOSE_KIND,
  payLegends,
  payRemoveNames,
} from '../../design/primitives/forms/income-words'

describe('the words of the income fields', () => {
  test('J1 to J5, J8, J25 and J27 equal the table', () => {
    expect(INCOME_HOW_OFTEN).toBe('How often')
    expect(Object.values(payRepeatWords)).toEqual(['Just once', 'Every week', 'Every 2 weeks', 'Every month'])
    expect(MESSAGE_CHOOSE_HOW_OFTEN).toBe('Choose how often.')
    expect(HINT_FIRST_PAY_DAY).toBe('The first pay day.')
    expect(HINT_FIRST_USABLE).toBe(
      'For the first payment. The calendar marks each later payment usable the same number of days after its pay day.',
    )
    expect(HINT_EVERY_MONTH).toBe('Marked on the same day each month, or on the last day of a shorter month.')
    expect(INCOME_KIND).toBe('What kind of income')
    expect(Object.values(incomeSourceWords)).toEqual([
      'Pay from a job',
      'Social Security or disability',
      'Unemployment',
      'Other income',
    ])
    expect(MESSAGE_CHOOSE_KIND).toBe('Choose what kind of income.')
    expect(INCOME_CAP_LINE).toBe('This site keeps up to 6 incomes. Remove one to add another.')
    expect(amountLabel('once')).toBe('Amount')
    expect(amountLabel(null)).toBe('Amount')
    expect(amountLabel('weekly')).toBe('Amount each payment')
    expect(amountLabel('everyTwoWeeks')).toBe('Amount each payment')
    expect(amountLabel('monthly')).toBe('Amount each payment')
  })

  test('J26 the confirmation asks the employer for a job only', () => {
    expect(confirmLegend('job')).toBe('Has the employer confirmed it?')
    for (const other of ['socialSecurity', 'unemployment', 'other', null] as const) {
      expect(confirmLegend(other)).toBe('Has it been confirmed?')
    }
  })

  test('J6 and J7 name each income by its place, and one income keeps the plain words', () => {
    expect(payLegends(1)).toEqual(['Pay I expect'])
    expect(payLegends(2)).toEqual(['Pay I expect, 1 of 2', 'Pay I expect, 2 of 2'])
    expect(payRemoveNames(1)).toEqual(['Remove expected pay'])
    expect(payRemoveNames(3)).toEqual([
      'Remove expected pay, 1 of 3',
      'Remove expected pay, 2 of 3',
      'Remove expected pay, 3 of 3',
    ])
  })

  test('none of these promises anything', () => {
    for (const text of [
      HINT_FIRST_PAY_DAY,
      HINT_FIRST_USABLE,
      HINT_EVERY_MONTH,
      INCOME_CAP_LINE,
      MESSAGE_CHOOSE_KIND,
      confirmLegend(null),
      amountLabel('weekly'),
    ]) {
      expect(findBannedPhrases(text)).toEqual([])
      for (const word of ['safe', 'enough', 'will arrive']) expect(text.toLowerCase()).not.toContain(word)
    }
  })
})
