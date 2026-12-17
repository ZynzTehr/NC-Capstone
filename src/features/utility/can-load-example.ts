// src/features/utility/can-load-example.ts
import { isEmptySession, type Session } from '../../domain'

/** True when the session is empty or already holds a fictional example. */
export function canLoadExample(session: Session): boolean {
  return isEmptySession(session) || session.fictional !== null
}
