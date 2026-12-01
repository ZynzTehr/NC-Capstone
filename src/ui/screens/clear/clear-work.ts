// src/ui/screens/clear/clear-work.ts
import type { ApplyResult, Command } from '../../../packages/domain'

/** Sends `clear`. When it is accepted the draft that was not reviewed is dropped too. */
export function clearWork(dispatch: (command: Command) => ApplyResult, dropEntryDraft: () => void): void {
  if (dispatch({ type: 'clear' }).ok) dropEntryDraft()
}
