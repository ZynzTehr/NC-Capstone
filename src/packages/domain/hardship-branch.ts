// src/packages/domain/hardship-branch.ts
// Worked branches for a card bill hardship request. Pure: copies inputs and never changes the session.
import { toForecastInput } from './to-forecast-input'
import type { ForecastInput, ForecastResult, HardshipStatus, Session } from './types'

export type HardshipInputs = {
  /** The forecast input the session gives now, so only status Confirmed has confirmed terms. */
  now: ForecastInput
  /** The same with no confirmed terms. */
  original: ForecastInput
  /** The same, as if the issuer confirmed the proposed payment on the request's own occurrence. Null when it cannot be built. */
  proposed: ForecastInput | null
}

/** The forecast inputs for a session's card bill request, or null without a request, plan, snapshot or cost. */
export function hardshipInputs(session: Session): HardshipInputs | null {
  const req = session.hardshipRequest
  if (req === null) return null
  const cost = session.costs.find((candidate) => candidate.id === req.costId)
  if (cost === undefined) return null
  const now = toForecastInput(session)
  if (now === null) return null
  const original: ForecastInput = { ...now, confirmedTerms: [] }
  let proposed: ForecastInput | null = null
  if (req.proposed.kind === 'known' && cost.schedule.kind === 'once' && cost.schedule.on.kind === 'known') {
    const { date } = cost.schedule.on
    proposed = {
      ...now,
      confirmedTerms: [
        {
          costId: req.costId,
          from: date,
          through: { kind: 'known', date },
          payment: req.proposed.cents,
          extras: [],
        },
      ],
    }
  }
  return { now, original, proposed }
}

/** True for the statuses with no answer that changes the plan: drafted, asked, pending, offered, accepted. */
export function hasWorkedBranch(status: HardshipStatus): boolean {
  return (
    status === 'drafted' || status === 'asked' || status === 'pending' || status === 'offered' || status === 'accepted'
  )
}

/** True when the end figure is exactly 0 cents, complete or partial. False for unavailable and none. */
export function endsAtZero(result: ForecastResult): boolean {
  return (
    (result.endBalance.kind === 'complete' || result.endBalance.kind === 'partial') && result.endBalance.cents === 0
  )
}
