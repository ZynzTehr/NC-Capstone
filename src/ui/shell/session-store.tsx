// src/ui/shell/session-store.tsx
// Session dispatch hook binding domain/apply onto SessionProvider. Imported by lazy screens that edit the session.
import { useCallback, useMemo } from 'react'
import { apply } from '../../packages/domain/apply'
import type { ApplyResult, Command, Session } from '../../packages/domain/types'
import { SessionProvider, useLatestSession, useSessionRead } from './session-context'

export { SessionProvider, useLatestSession }

export type SessionStore = {
  session: Session
  /** Calls apply(session, command). On ok it stores the new session. On a rejection it stores nothing.
   *  It returns the result either way, so a screen can show a rejection beside its field. */
  dispatch: (command: Command) => ApplyResult
  /** Restores an exact immutable Session snapshot in memory (used for Undo and explicit encrypted-plan unlock). */
  restore: (next: Session) => void
}

export function useSession(): SessionStore {
  const { session, restore } = useSessionRead()
  const latest = useLatestSession()
  const dispatch = useCallback(
    (command: Command): ApplyResult => {
      const result = apply(latest(), command)
      if (result.ok) restore(result.session)
      return result
    },
    [latest, restore],
  )
  return useMemo(() => ({ session, dispatch, restore }), [session, dispatch, restore])
}
