// src/packages/content/food-help-hint.ts
// The words of "Food help you can ask for" on the money picture (ticket 51, S1 to S12), and the official limits they
// compare with. Each eligibility line compares the person's own numbers with a named, dated official limit and is
// followed by S6 (content rule 6). None says that a person qualifies or does not.
import { daysFrom, isStale, longDate } from './dates.ts'
import { linkOf, sourceIndexOf } from './links.ts'
import { register } from './register.ts'
import { californiaRecord } from './records/california.ts'
import type { CalfreshLimitsRecord, ContentDate, OfficialLink, Register } from './types.ts'

export const foodHelpHintWords = {
  /** S1. Heading level 2. */
  heading: 'Food help you can ask for',
  /** S2. Muted. */
  oneHousehold: 'For one person who buys and makes food on their own.',
  /** S3. Heading level 3. */
  calfreshHeading: 'CalFresh',
  /** S4. The person's income is known and under the limit. */
  incomeUnder:
    'From what you entered, your expected income this month is under the CalFresh limit for one person. The limit is $2,660 a month before taxes (California Department of Social Services, from Oct 1, 2026).',
  /** S5. The person's income this month is not known. */
  limitOnly:
    'For one person, the CalFresh limit is $2,660 a month before taxes (California Department of Social Services, from Oct 1, 2026).',
  /** S6. Follows S4 and S5. */
  countyDecides: 'Only the county decides who gets CalFresh. Applying is free.',
  /** S7. A button to the app's own food help. */
  apply: 'How to apply in my county',
  /** S12. Heading level 3. */
  threeDaysHeading: 'Help within 3 days',
  /** S8a. Money on hand is $100 or less and income this month is under $150. */
  threeDaysIncomeUnder:
    "You have $100 or less, and you expect under $150 this month. Counties check every application for help within 3 days. Answer the application's questions about the money you have now.",
  /** S8b. Money on hand is $100 or less and income this month is not known. */
  threeDaysIncomeUnknown:
    "You have $100 or less right now. If you also expect under $150 this month, counties can give help within 3 days. They check every application for it. Answer the application's questions about the money you have now.",
  /** S14a (ticket 52). Rent is more than the money on hand plus this month's income. {rent} and {total} are the person's
   *  own amounts, written by the money formatter. */
  rentWithIncome:
    "Your rent of {rent} is more than the {total} you have in cash, card and bank money and expect as income this month. Counties can give help within 3 days when rent and utilities are more than income plus money on hand. They check every application for it. Answer the application's questions about your rent and the money you have now.",
  /** S14b (ticket 52). Rent is more than the money on hand, and the income this month is not known. {rent} and {hand}
   *  are the person's own amounts. */
  rentHandOnly:
    "Your rent of {rent} is more than the {hand} you have in cash, card and bank money. If your income this month plus that money is less than your rent and utilities, counties can give help within 3 days. They check every application for it. Answer the application's questions about your rent and the money you have now.",
  /** S9. Heading level 3. {date} is the first short day as the picture writes it, for example `Fri Dec 11`. */
  shortHeading: 'Money runs short {date}',
  /** S10. */
  foodBanks: 'Food banks and food pantries give food at no cost.',
  /** S13. Stands in place of S4 and S5 when the limits are stale, past their valid-through date or the date is not
   *  known. {date} is `longDate(checked)`. */
  staleLimits:
    'These limits were last checked on {date}. They may have changed, so they are not shown here. Use the official sources below.',
  /** S11. The text of the outside link. */
  findFood: 'Find food near you',
} as const

/** S9 with its date. */
export function shortHeading(date: string): string {
  return foodHelpHintWords.shortHeading.replaceAll('{date}', date)
}

/** S14a or S14b with the person's amounts, already written by the money formatter: `amount` is the money on hand plus
 *  the income (S14a) or the money on hand (S14b). */
export function rentLine(kind: 'withIncome' | 'handOnly', rent: string, amount: string): string {
  const text = kind === 'withIncome' ? foodHelpHintWords.rentWithIncome : foodHelpHintWords.rentHandOnly
  return text.replaceAll('{rent}', rent).replace(kind === 'withIncome' ? '{total}' : '{hand}', amount)
}

/** The record that holds the CalFresh limits. Throws when the register has none. */
export function calfreshLimits(from: Register = register): CalfreshLimitsRecord {
  const found = from.find((record): record is CalfreshLimitsRecord => record.kind === 'calfreshLimits')
  if (found === undefined) throw new Error('the register holds no CalFresh limits record')
  return found
}

/** S11's link: the existing official food finder of the statewide record. */
export function foodFinderLink(): OfficialLink {
  return linkOf(californiaRecord, 'food-banks')
}

export type CalfreshLimitsView =
  | { kind: 'current'; limits: CalfreshLimitsRecord }
  /** Stale (30 days past its checked date), past its valid-through date or no readable date. S13 stands in place of
   *  the figures, with the official sources. */
  | { kind: 'stale'; warning: string; sources: OfficialLink[] }
  | { kind: 'withdrawn' }

/** Whether the limits may show today. Withdrawn wins over stale, as in the other records. A date that could not be
 *  read (`null`) is stale: no figure is shown on a day nobody can name. */
export function calfreshLimitsView(today: ContentDate | null, from: Register = register): CalfreshLimitsView {
  const record = calfreshLimits(from)
  if (record.withdrawn) return { kind: 'withdrawn' }
  if (today === null || isStale(record.checked, today) || daysFrom(record.validThrough, today) > 0) {
    return {
      kind: 'stale',
      warning: foodHelpHintWords.staleLimits.replaceAll('{date}', longDate(record.checked)),
      sources: sourceIndexOf(record),
    }
  }
  return { kind: 'current', limits: record }
}
