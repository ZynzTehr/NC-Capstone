import type { ForecastInput, Session } from './types'

/** Null when there is no plan or no snapshot. Income, action records and requests never reach the result. */
export function toForecastInput(session: Session): ForecastInput | null {
  const { plan, snapshot } = session
  if (plan === null || snapshot === null) return null
  return {
    window: plan,
    snapshot: { asOf: snapshot.asOf, cash: snapshot.cash, card: snapshot.card },
    costs: session.costs,
    withdrawals: session.withdrawals,
    effectiveInstallments: [],
    confirmedTerms: [],
  }
}
