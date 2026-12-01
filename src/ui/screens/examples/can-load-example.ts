// src/ui/screens/examples/can-load-example.ts
import { isEmptySession, type Session } from '../../../packages/domain'

/** True when the session is empty or already holds a fictional example. */
export function canLoadExample(session: Session): boolean {
  return isEmptySession(session) || session.fictional !== null
}
