// src/ui/screens/enter/income-words.ts
// The words of the expected income fields that Enter, Continue my work and the guided start share (strings J1 to J8, J25
// to J27 of ticket 54). The choices and the kinds are the domain's own tables.
import { MAX_INCOMES, type IncomeSource, type PayRepeat } from '../../../packages/domain'
import { distinctNames } from '../../parts/distinct-names'
import { ERROR_HOW_OFTEN, HOW_OFTEN } from '../guided/guided-words'

/** J1: the legend of How often and its error. The choices are `payRepeatWords`. */
export const INCOME_HOW_OFTEN = HOW_OFTEN
export const MESSAGE_CHOOSE_HOW_OFTEN = ERROR_HOW_OFTEN
/** J2: the hint under Day I expect it when the income repeats. */
export const HINT_FIRST_PAY_DAY = 'The first pay day.'
/** J3: the hint under Day I can use it when the income repeats. */
export const HINT_FIRST_USABLE =
  'For the first payment. The calendar marks each later payment usable the same number of days after its pay day.'
/** J4: the hint under How often when it is Every month. */
export const HINT_EVERY_MONTH = 'Marked on the same day each month, or on the last day of a shorter month.'
/** J5: the legend of the kind choice. The choices are `incomeSourceWords`. */
export const INCOME_KIND = 'What kind of income'
/** J25: the error when the kind is not chosen. */
export const MESSAGE_CHOOSE_KIND = 'Choose what kind of income.'
/** J8: the line that takes the place of the add button at six incomes. */
export const INCOME_CAP_LINE = `This site keeps up to ${MAX_INCOMES} incomes. Remove one to add another.`
/** J26: the confirmation question for every kind but Pay from a job, and while the kind is not chosen. */
export const CONFIRM_LEGEND_JOB = 'Has the employer confirmed it?'
export const CONFIRM_LEGEND_OTHER = 'Has it been confirmed?'
/** J27: the label of the amount when the income repeats. */
export const AMOUNT_LABEL_ONCE = 'Amount'
export const AMOUNT_LABEL_EACH = 'Amount each payment'

/** The words that already stood on Enter and Continue. */
export const PAY_HEADING = 'Pay I expect'
export const ADD_PAY_LABEL = 'Add pay I expect'
export const REMOVE_PAY_LABEL = 'Remove expected pay'

export const repeatsOften = (repeats: PayRepeat | null): boolean => repeats !== null && repeats !== 'once'
export const confirmLegend = (source: IncomeSource | null): string =>
  source === 'job' ? CONFIRM_LEGEND_JOB : CONFIRM_LEGEND_OTHER
export const amountLabel = (repeats: PayRepeat | null): string =>
  repeatsOften(repeats) ? AMOUNT_LABEL_EACH : AMOUNT_LABEL_ONCE

/** J6: the legend of each income, with its place when there are two or more. */
export const payLegends = (count: number): string[] => distinctNames(Array.from({ length: count }, () => PAY_HEADING))
/** J7: the accessible name of each remove button. The visible words stay `Remove expected pay`. */
export const payRemoveNames = (count: number): string[] =>
  distinctNames(Array.from({ length: count }, () => REMOVE_PAY_LABEL))
