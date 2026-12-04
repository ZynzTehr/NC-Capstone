import type { Session } from './types'

export const emptySession: Session = {
  fictional: null,
  plan: null,
  dayOneLocked: false,
  planLengthUnsure: false,
  snapshot: null,
  costs: [],
  withdrawals: [],
  income: null,
  timingRequests: [],
  hardshipRequest: null,
  actionRecords: [],
  nextId: 1,
}

/** False for any session that holds work in memory, a loaded example included. */
export function isEmptySession(session: Session): boolean {
  return (
    session.fictional === null &&
    session.plan === null &&
    session.snapshot === null &&
    session.income === null &&
    session.hardshipRequest === null &&
    session.costs.length === 0 &&
    session.withdrawals.length === 0 &&
    session.timingRequests.length === 0 &&
    session.actionRecords.length === 0
  )
}
