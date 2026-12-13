// src/packages/domain/food-help.ts
// Which parts of "Food help you can ask for" show on the money picture, and the values they need. It reads the session
// and the official limits it is given, and nothing else. It holds no wording. It changes no figure and no session.
import { addDays, daysBetween } from './dates'
import { incomesOf, payDays } from './income'
import { howLong } from './how-long'
import { toForecastInput } from './to-forecast-input'
import type { Amount, Cents, LocalDate, Session } from './types'

/** The official CalFresh limits for one person, in cents. The content record holds them. */
export type FoodHelpLimits = {
  /** Gross monthly income at or over this is compared with no CalFresh part at all. */
  incomeUnderCents: Cents
  /** Help within 3 days: income this month under this. */
  expeditedIncomeUnderCents: Cents
  /** Help within 3 days: money on hand of this much or less. */
  expeditedMoneyAtMostCents: Cents
}

/** The expected income counts as this month's income when its day is Day 1 through Day 30. */
export const INCOME_MONTH_DAYS = 30

/** What the limits record allows today. `stale` is a record 30 days past its checked date or past its valid-through
 *  date: no figure is compared or shown. `withdrawn` is a record closed to use: nothing is shown from it. */
export type FoodHelpGate = { kind: 'current'; limits: FoodHelpLimits } | { kind: 'stale' } | { kind: 'withdrawn' }

/** Rent and utilities more than income plus money on hand (S14a, S14b). `withIncome`: the income is known and `cents` is
 *  the money on hand plus that income. `handOnly`: the income is not known and `cents` is the money on hand. */
export type RentHelp = { kind: 'withIncome' | 'handOnly'; rentCents: Cents; cents: Cents }

export type FoodHelpHint = {
  /** `underLimit` is S4, `limitOnly` is S5, `stale` is the stale warning with the official sources in place of
   *  either, null is no CalFresh part. */
  calfresh: 'underLimit' | 'limitOnly' | 'stale' | null
  /** `incomeUnder` is S8a, `incomeUnknown` is S8b, null is no 3 day part. */
  threeDays: 'incomeUnder' | 'incomeUnknown' | null
  /** The first short day, or null when no day is short. */
  shortOn: LocalDate | null
  /** S14a or S14b. The key is absent when neither shows. */
  rent?: RentHelp
}

/** A cost is rent when its name, trimmed and lower-cased, is exactly one of these. Nothing else is guessed. */
const RENT_NAMES = ['rent or housing', 'rent', 'housing', 'mortgage', 'rent or mortgage']

const centsOf = (amount: Amount): Cents | null => (amount.kind === 'known' ? amount.cents : null)

/** Whether a date falls from Day 1 through Day 30 of the plan. False when there is no plan to count the days from. */
function inIncomeMonth(plan: Session['plan'], date: LocalDate): boolean {
  if (plan === null) return false
  const day = daysBetween(plan.start, date) + 1
  return day >= 1 && day <= INCOME_MONTH_DAYS
}

/** The sum, in cents, of every payment of every expected income whose pay day falls from Day 1 through Day 30. Null
 *  when no payment falls in those days, when any income's first pay day is not known, or when any payment in those days
 *  has an amount that is not known: an income that is not entered, not known or outside those days is never taken as
 *  zero. An income whose payments all fall after Day 30 adds nothing. */
export function incomeThisMonth(session: Session): Cents | null {
  const { plan } = session
  const incomes = incomesOf(session)
  if (plan === null || incomes.some((income) => income.expectedOn.kind !== 'known')) return null
  let total: Cents = 0
  let found = false
  for (const income of incomes) {
    const due = payDays(income, addDays(plan.start, INCOME_MONTH_DAYS - 1), plan.start).filter((date) =>
      inIncomeMonth(plan, date),
    )
    if (due.length === 0) continue
    const cents = centsOf(income.amount)
    if (cents === null) return null
    found = true
    total += cents * due.length
  }
  return found ? total : null
}

/** Cash, the release card and every bank account that was entered, counted toward the plan or not, in cents. The
 *  agency counts all of it, so card access and the person's choice to count a bank account do not matter. "No card"
 *  and an account that does not exist add nothing. Null when any amount that exists is not known. */
export function moneyOnHand(session: Session): Cents | null {
  const { snapshot } = session
  if (snapshot === null) return null
  const cash = centsOf(snapshot.cash)
  if (cash === null) return null
  let total = cash
  if (snapshot.card.amount.kind !== 'notApplicable') {
    const card = centsOf(snapshot.card.amount)
    if (card === null) return null
    total += card
  }
  for (const account of [snapshot.bank?.checking, snapshot.bank?.savings]) {
    if (account === undefined) continue
    const cents = centsOf(account.amount)
    if (cents === null) return null
    total += cents
  }
  return total
}

/** Whether a cost named as rent is a month's rent: one that repeats every month, or one entered once with no date yet
 *  or dated from Day 1 through Day 30. A cost entered once on a later day (or with no plan to place it) is not, and a
 *  cost paid every day is never: the app does not multiply a nightly rate. */
function countsAsThisMonthsRent(cost: Session['costs'][number], plan: Session['plan']): boolean {
  const { schedule } = cost
  if (schedule.kind === 'monthly') return true
  if (schedule.kind === 'daily' || schedule.kind === 'weekly') return false
  return schedule.on.kind !== 'known' || inIncomeMonth(plan, schedule.on.date)
}

/** The sum of this month's rent: the costs named as rent that count (see `countsAsThisMonthsRent`). Null when none
 *  counts. Unknown when any counted cost has an amount that is not known, never zero. A cost that does not count never
 *  makes it unknown. Whether a cost is paid or what kind it is does not matter. */
export function rentThisMonth(session: Session): Amount | null {
  let total = 0
  let found = false
  let unknown = false
  for (const cost of session.costs) {
    if (!RENT_NAMES.includes(cost.label.trim().toLowerCase())) continue
    if (!countsAsThisMonthsRent(cost, session.plan)) continue
    found = true
    const cents = centsOf(cost.amount)
    if (cents === null) unknown = true
    else total += cents
  }
  if (!found) return null
  return unknown ? { kind: 'unknown' } : { kind: 'known', cents: total }
}

function firstShortDate(session: Session): LocalDate | null {
  const input = toForecastInput(session)
  if (input === null) return null
  const found = howLong(input)
  return found !== null && found.outcome.kind === 'short' ? found.outcome.firstShort.date : null
}

/** Whether the money picture draws "Food help you can ask for" first among its sections (ticket 57, stage 4): when the person's
 *  own numbers compare under the official limits. That is a CalFresh line that says the income is under the limit, any help
 *  within 3 days line, or a rent line. The limit alone, a stale limit and a short day alone leave the section where it sits.
 *  It reads the hint and nothing else, so it changes no figure and no word. */
export function foodComesFirst(hint: FoodHelpHint | null): boolean {
  if (hint === null) return false
  return hint.calfresh === 'underLimit' || hint.threeDays !== null || hint.rent !== undefined
}

/** Null when no part shows, so the section is absent. The short day part does not depend on the limits record. */
export function foodHelpHint(session: Session, gate: FoodHelpGate): FoodHelpHint | null {
  let calfresh: FoodHelpHint['calfresh'] = null
  let threeDays: FoodHelpHint['threeDays'] = null
  let rent: RentHelp | undefined
  if (gate.kind === 'stale') calfresh = 'stale'
  if (gate.kind === 'current') {
    const { limits } = gate
    const income = incomeThisMonth(session)
    calfresh = 'limitOnly'
    if (income !== null) calfresh = income < limits.incomeUnderCents ? 'underLimit' : null
    const onHand = moneyOnHand(session)
    if (onHand !== null && onHand <= limits.expeditedMoneyAtMostCents) {
      if (income === null) threeDays = 'incomeUnknown'
      else if (income < limits.expeditedIncomeUnderCents) threeDays = 'incomeUnder'
    }
    // Only when the CalFresh part shows: income known to be at or over the limit shows no 3 day part at all.
    const rentAmount = rentThisMonth(session)
    if (calfresh !== null && onHand !== null && rentAmount?.kind === 'known') {
      const cents = income === null ? onHand : onHand + income
      if (cents < rentAmount.cents)
        rent = { kind: income === null ? 'handOnly' : 'withIncome', rentCents: rentAmount.cents, cents }
    }
  }

  const shortOn = firstShortDate(session)
  if (calfresh === null && threeDays === null && shortOn === null) return null
  return rent === undefined ? { calfresh, threeDays, shortOn } : { calfresh, threeDays, shortOn, rent }
}
