// Test support for the Enter suites: the sessions they read, and the usable total the money picture gives for one.
import { emptySession, prdDanaSession as danaExampleSession, type Session } from '../../../packages/domain'
import { moneyPicture } from '../money/money-picture'

export { danaExampleSession, emptySession }

/** The usable total the picture shows for a session, as text. */
export function moneyPictureInputs(session: Session | null): string | null {
  if (session === null) return null
  return moneyPicture(session)?.usableTotal.figure ?? null
}
