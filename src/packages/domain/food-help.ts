// src/packages/domain/food-help.ts
// Which parts of "Food help you can ask for" show on the money picture, and the values they need. It reads the session
// and the official limits it is given, and nothing else. It holds no wording. It changes no figure and no session.
import { daysBetween } from './dates'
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

export type FoodHelpHint = {
  /** `underLimit` is S4, `limitOnly` is S5, `stale` is the stale warning with the official sources in place of
   *  either, null is no CalFresh part. */
  calfresh: 'underLimit' | 'limitOnly' | 'stale' | null
  /** `incomeUnder` is S8a, `incomeUnknown` is S8b, null is no 3 day part. */
  threeDays: 'incomeUnder' | 'incomeUnknown' | null
  /** The first short day, or null when no day is short. */
  shortOn: LocalDate | null
}

const centsOf = (amount: Amount): Cents | null => (amount.kind === 'known' ? amount.cents : null)

/** The kept expected income, in cents, when its amount is known and its day falls from Day 1 through Day 30. Otherwise
 *  null: an income that is not entered, not known or outside those days is never taken as zero. */
export function incomeThisMonth(session: Session): Cents | null {
  const { income, plan } = session
  if (income === null || plan === null || income.expectedOn.kind !== 'known') return null
  const day = daysBetween(plan.start, income.expectedOn.date) + 1
  if (day < 1 || day > INCOME_MONTH_DAYS) return null
  return centsOf(income.amount)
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

function firstShortDate(session: Session): LocalDate | null {
  const input = toForecastInput(session)
  if (input === null) return null
  const found = howLong(input)
  return found !== null && found.outcome.kind === 'short' ? found.outcome.firstShort.date : null
}

/** Null when no part shows, so the section is absent. The short day part does not depend on the limits record. */
export function foodHelpHint(session: Session, gate: FoodHelpGate): FoodHelpHint | null {
  let calfresh: FoodHelpHint['calfresh'] = null
  let threeDays: FoodHelpHint['threeDays'] = null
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
  }

  const shortOn = firstShortDate(session)
  if (calfresh === null && threeDays === null && shortOn === null) return null
  return { calfresh, threeDays, shortOn }
}
