// src/packages/content/food-help-hint.test.ts
// Unit suite food-help-hint: the strings S1 to S12 of ticket 51, word for word, and the CalFresh limits record.
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from './banned-phrases.ts'
import {
  calfreshLimits,
  calfreshLimitsView,
  checkContent,
  foodFinderLink,
  foodHelpHintWords,
  register,
  rentLine,
  shortHeading,
  validateRegister,
} from './index.ts'
import type { CalfreshLimitsRecord, Register } from './index.ts'
import { calfreshLimitsRecord } from './records/calfresh-limits.ts'

const planted = (change: Partial<CalfreshLimitsRecord>): Register => [{ ...calfreshLimitsRecord, ...change }]
const dollars = (cents: number) => `$${(cents / 100).toLocaleString('en-US')}`
const fresh = (today: string, change: Partial<CalfreshLimitsRecord> = {}) =>
  checkContent(today, planted({ checked: today, ...change }))
const viewOn = (today: string, change: Partial<CalfreshLimitsRecord> = {}) => calfreshLimitsView(today, planted(change))
const WARNING = (date: string) =>
  `These limits were last checked on ${date}. They may have changed, so they are not shown here. Use the official sources below.`
const kinds = (list: Register) => validateRegister(list).map((problem) => problem.kind)

const WORDS = {
  S1: 'Food help you can ask for',
  S2: 'For one person who buys and makes food on their own.',
  S3: 'CalFresh',
  S4: 'From what you entered, your expected income this month is under the CalFresh limit for one person. The limit is $2,660 a month before taxes (California Department of Social Services, from Oct 1, 2026).',
  S5: 'For one person, the CalFresh limit is $2,660 a month before taxes (California Department of Social Services, from Oct 1, 2026).',
  S6: 'Only the county decides who gets CalFresh. Applying is free.',
  S7: 'How to apply in my county',
  S12: 'Help within 3 days',
  S8a: "You have $100 or less, and you expect under $150 this month. Counties check every application for help within 3 days. Answer the application's questions about the money you have now.",
  S8b: "You have $100 or less right now. If you also expect under $150 this month, counties can give help within 3 days. They check every application for it. Answer the application's questions about the money you have now.",
  S14a: "Your rent of {rent} is more than the {total} you have in cash, card and bank money and expect as income this month. Counties can give help within 3 days when rent and utilities are more than income plus money on hand. They check every application for it. Answer the application's questions about your rent and the money you have now.",
  S14b: "Your rent of {rent} is more than the {hand} you have in cash, card and bank money. If your income this month plus that money is less than your rent and utilities, counties can give help within 3 days. They check every application for it. Answer the application's questions about your rent and the money you have now.",
  S9: 'Money runs short {date}',
  S10: 'Food banks and food pantries give food at no cost.',
  S11: 'Find food near you',
  S13: 'These limits were last checked on {date}. They may have changed, so they are not shown here. Use the official sources below.',
}

describe('the food help hint words', () => {
  test('each string is the ticket word for word', () => {
    expect(foodHelpHintWords.heading).toBe(WORDS.S1)
    expect(foodHelpHintWords.oneHousehold).toBe(WORDS.S2)
    expect(foodHelpHintWords.calfreshHeading).toBe(WORDS.S3)
    expect(foodHelpHintWords.incomeUnder).toBe(WORDS.S4)
    expect(foodHelpHintWords.limitOnly).toBe(WORDS.S5)
    expect(foodHelpHintWords.countyDecides).toBe(WORDS.S6)
    expect(foodHelpHintWords.apply).toBe(WORDS.S7)
    expect(foodHelpHintWords.threeDaysHeading).toBe(WORDS.S12)
    expect(foodHelpHintWords.threeDaysIncomeUnder).toBe(WORDS.S8a)
    expect(foodHelpHintWords.threeDaysIncomeUnknown).toBe(WORDS.S8b)
    expect(foodHelpHintWords.rentWithIncome).toBe(WORDS.S14a)
    expect(foodHelpHintWords.rentHandOnly).toBe(WORDS.S14b)
    expect(foodHelpHintWords.shortHeading).toBe(WORDS.S9)
    expect(foodHelpHintWords.foodBanks).toBe(WORDS.S10)
    expect(foodHelpHintWords.findFood).toBe(WORDS.S11)
    expect(foodHelpHintWords.staleLimits).toBe(WORDS.S13)
  })

  test("S14a and S14b take the person's own amounts and read as the ticket writes them", () => {
    expect(rentLine('withIncome', '$600', '$160')).toBe(
      "Your rent of $600 is more than the $160 you have in cash, card and bank money and expect as income this month. Counties can give help within 3 days when rent and utilities are more than income plus money on hand. They check every application for it. Answer the application's questions about your rent and the money you have now.",
    )
    expect(rentLine('handOnly', '$600', '$400')).toBe(
      "Your rent of $600 is more than the $400 you have in cash, card and bank money. If your income this month plus that money is less than your rent and utilities, counties can give help within 3 days. They check every application for it. Answer the application's questions about your rent and the money you have now.",
    )
    for (const text of [rentLine('withIncome', '$600', '$160'), rentLine('handOnly', '$600', '$400')]) {
      expect(text).not.toContain('{')
      expect(findBannedPhrases(text), text).toEqual([])
      expect(text, text).not.toMatch(/qualif|eligible|approved|guarantee|will get/i)
    }
  })

  test('S9 takes its date as the picture writes it', () => {
    expect(shortHeading('Fri Dec 11')).toBe('Money runs short Fri Dec 11')
  })

  test('no string passes the banned-phrase check or says qualify, eligible, approved, guarantee or will get', () => {
    const texts = [
      ...Object.values(foodHelpHintWords),
      shortHeading('Fri Dec 11'),
      foodHelpHintWords.staleLimits.replaceAll('{date}', 'December 5 2026'),
    ]
    for (const text of texts) {
      expect(findBannedPhrases(text), text).toEqual([])
      expect(text, text).not.toMatch(/qualif|eligible|approved|guarantee|will get/i)
    }
  })

  test('each eligibility line names the official limit, its source and its date, and S6 stands with it', () => {
    for (const line of [WORDS.S4, WORDS.S5]) {
      expect(line).toContain('$2,660')
      expect(line).toContain('California Department of Social Services')
      expect(line).toContain('Oct 1, 2026')
    }
    expect(foodHelpHintWords.countyDecides).toMatch(/^Only the county decides/)
  })

  test('the dollar figures in the words are the figures of the record', () => {
    const limits = calfreshLimits()
    expect(foodHelpHintWords.incomeUnder).toContain(`${dollars(limits.incomeUnderCents)} a month`)
    expect(foodHelpHintWords.limitOnly).toContain(`${dollars(limits.incomeUnderCents)} a month`)
    expect(foodHelpHintWords.threeDaysIncomeUnder).toContain(`${dollars(limits.expeditedMoneyAtMostCents)} or less`)
    expect(foodHelpHintWords.threeDaysIncomeUnder).toContain(`under ${dollars(limits.expeditedIncomeUnderCents)}`)
    expect(foodHelpHintWords.threeDaysIncomeUnknown).toContain(`${dollars(limits.expeditedMoneyAtMostCents)} or less`)
    expect(foodHelpHintWords.threeDaysIncomeUnknown).toContain(`under ${dollars(limits.expeditedIncomeUnderCents)}`)
    expect(foodHelpHintWords.threeDaysIncomeUnder).toContain(`within ${limits.expeditedWithinDays} days`)
    expect(foodHelpHintWords.threeDaysHeading).toBe(`Help within ${limits.expeditedWithinDays} days`)
    expect(foodHelpHintWords.incomeUnder).toContain('from Oct 1, 2026')
    expect(limits.effectiveFrom).toBe('2026-10-01')
  })

  test('S11 is the existing official food finder, with no typed value in it', () => {
    const link = foodFinderLink()
    expect(link.url).toBe('https://www.cafoodbanks.org/find-food/')
    expect(new URL(link.url).search).toBe('')
  })
})

describe('the CalFresh limits record', () => {
  test('it is in the register and holds the four figures, two sources and the valid-through date', () => {
    const record = calfreshLimits()
    expect(register).toContain(record)
    expect(record.household).toBe(1)
    expect(record.incomeUnderCents).toBe(266_000)
    expect(record.expeditedIncomeUnderCents).toBe(15_000)
    expect(record.expeditedMoneyAtMostCents).toBe(10_000)
    expect(record.expeditedWithinDays).toBe(3)
    expect(record.validThrough).toBe('2027-09-30')
    expect(record.links.map((link) => link.url)).toEqual([
      'https://cdss.ca.gov/Portals/9/Additional-Resources/Letters-and-Notices/ACINs/2026/I-40_26.pdf',
      'https://cdss.ca.gov/Portals/9/CalFreshOutreach/CalFreshEligibilityBasics_InteractiveSlideDeck.pdf',
    ])
    expect(record.primarySource).toBe('acin-i-40-26')
  })

  test('the register is valid with it', () => {
    expect(validateRegister()).toEqual([])
  })

  test('a figure that is not a whole number above zero is a problem', () => {
    expect(kinds(planted({ incomeUnderCents: 2660.5 }))).toContain('badFigure')
    expect(kinds(planted({ expeditedIncomeUnderCents: 0 }))).toContain('badFigure')
    expect(kinds(planted({ expeditedMoneyAtMostCents: -1 }))).toContain('badFigure')
    expect(kinds(planted({ expeditedWithinDays: Number.NaN }))).toContain('badFigure')
  })

  test('a valid-through date that is not real or comes before the effective date is a problem', () => {
    expect(kinds(planted({ validThrough: '2027-02-30' }))).toContain('badValidThrough')
    expect(kinds(planted({ validThrough: '2026-09-30' }))).toContain('badValidThrough')
  })

  test('check-content passes on the last valid day and fails the day after, withdrawn or not', () => {
    expect(fresh('2027-09-30')).toEqual([])
    expect(fresh('2027-10-01')).toEqual([{ kind: 'expired', id: 'calfresh-limits', validThrough: '2027-09-30' }])
    expect(fresh('2027-10-01', { withdrawn: true }).map((problem) => problem.kind)).toEqual(['expired'])
  })

  test('check-content flags the record as stale 31 days after it was checked, like every record', () => {
    const problems = checkContent('2027-01-05', register).filter((problem) => problem.id === 'calfresh-limits')
    expect(problems.map((problem) => problem.kind)).toEqual(['stale'])
  })
})

describe('the CalFresh limits view', () => {
  const record = calfreshLimitsRecord

  test('fresh: the figures may show, on the checked day and on day 30 after it', () => {
    expect(viewOn('2026-12-05')).toEqual({ kind: 'current', limits: record })
    expect(viewOn('2027-01-04').kind).toBe('current')
  })

  test('stale on day 31: S13 and the two official sources stand in place of the figures', () => {
    const view = viewOn('2027-01-05')
    expect(view).toEqual({
      kind: 'stale',
      warning: WARNING('December 5 2026'),
      sources: record.links,
    })
    if (view.kind !== 'stale') throw new Error('not stale')
    expect(view.warning).not.toMatch(/\$|more than 30 days/)
    expect(findBannedPhrases(view.warning)).toEqual([])
    expect(view.warning).not.toMatch(/qualif|eligible|approved|guarantee|will get/i)
  })

  test('expired: checked 2027-09-20 and read on 2027-10-01 is stale, with S13 and the checked date', () => {
    expect(viewOn('2027-09-30', { checked: '2027-09-20' }).kind).toBe('current')
    expect(viewOn('2027-10-01', { checked: '2027-09-20' })).toEqual({
      kind: 'stale',
      warning: WARNING('September 20 2027'),
      sources: calfreshLimitsRecord.links,
    })
  })

  test('a date that could not be read is stale, never current, and says the same S13', () => {
    expect(calfreshLimitsView(null, planted({}))).toEqual({
      kind: 'stale',
      warning: WARNING('December 5 2026'),
      sources: calfreshLimitsRecord.links,
    })
  })

  test('withdrawn wins over stale and over expired', () => {
    expect(viewOn('2026-12-05', { withdrawn: true })).toEqual({ kind: 'withdrawn' })
    expect(viewOn('2028-01-01', { withdrawn: true })).toEqual({ kind: 'withdrawn' })
  })
})
