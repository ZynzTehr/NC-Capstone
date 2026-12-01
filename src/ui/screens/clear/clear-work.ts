// src/ui/screens/clear/clear-work.ts
import { isEmptySession, type ApplyResult, type Command, type Session } from '../../../packages/domain'
import type { EntryDraftSlot } from '../../shell/entry-slot'

/** True when the session holds work or the entry slot still holds a draft that was not reviewed. */
export function holdsWork(session: Session, draft: EntryDraftSlot | null): boolean {
  return !isEmptySession(session) || draft !== null
}

/** Sends `clear`. When it is accepted the draft that was not reviewed is dropped too. */
export function clearWork(dispatch: (command: Command) => ApplyResult, dropEntryDraft: () => void): void {
  if (dispatch({ type: 'clear' }).ok) dropEntryDraft()
}
