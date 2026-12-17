import { confirmedTermsOf } from './hardship'
import { effectiveInstallmentsOf } from './timing-request'
import { countedPayments, incomesOf } from './income'
import type { ForecastInput, Session } from './types'

/** Null when there is no plan or no snapshot. The payments that count come from the expected incomes; no other income record and no action record reaches the result. */
export function toForecastInput(session: Session): ForecastInput | null {
  const { plan, snapshot } = session
  if (plan === null || snapshot === null) return null
  const bank = snapshot.bank
  const bankCounted = bank?.checking?.counted === true || bank?.savings?.counted === true
  const pay = countedPayments(incomesOf(session), plan.start, bankCounted)
  return {
    ...(pay.length === 0 ? {} : { pay }),
    window: plan,
    snapshot: {
      asOf: snapshot.asOf,
      cash: snapshot.cash,
      card: snapshot.card,
      ...(snapshot.bank === undefined ? {} : { bank: snapshot.bank }),
    },
    costs: session.costs,
    withdrawals: session.withdrawals,
    effectiveInstallments: effectiveInstallmentsOf(session),
    confirmedTerms: confirmedTermsOf(session.hardshipRequest),
  }
}
