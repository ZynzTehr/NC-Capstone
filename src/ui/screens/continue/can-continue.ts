// src/ui/screens/continue/can-continue.ts
import { isEmptySession, type Session } from '../../../packages/domain'
import type { ContinueDraftSlot } from '../../shell/continue-slot'

/** True when the session is empty, or is exactly the session this screen last stored. */
export function canContinue(session: Session, slot: ContinueDraftSlot | null): boolean {
  return isEmptySession(session) || (slot !== null && slot.stored !== null && slot.stored === session)
}
