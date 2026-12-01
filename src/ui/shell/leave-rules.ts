// src/ui/shell/leave-rules.ts
// Leaving the document ends the session. The shell calls this hook once.
import { useEffect } from 'react'
import { isEmptySession } from '../../packages/domain'
import { useDropEntryDraft } from './memory'
import { useSession } from './session-store'

/** Sets the browser's own leave prompt while work is in memory (L2, L3), drops the session when the document
 *  is hidden for good (L4) and when a stored copy of the page is shown again (L5). `openStart` shows Start in
 *  place of the current entry. */
export function useLeaveRules(openStart: () => void): void {
  const { session, dispatch } = useSession()
  const dropEntryDraft = useDropEntryDraft()
  const hasWork = !isEmptySession(session)

  useEffect(() => {
    if (!hasWork) return undefined
    const ask = (event: BeforeUnloadEvent): void => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', ask)
    return () => window.removeEventListener('beforeunload', ask)
  }, [hasWork])

  useEffect(() => {
    const leave = (): void => {
      dropEntryDraft()
      dispatch({ type: 'clear' })
    }
    const show = (event: PageTransitionEvent): void => {
      if (!event.persisted) return
      dropEntryDraft()
      dispatch({ type: 'clear' })
      openStart()
    }
    window.addEventListener('pagehide', leave)
    window.addEventListener('pageshow', show)
    return () => {
      window.removeEventListener('pagehide', leave)
      window.removeEventListener('pageshow', show)
    }
  }, [dispatch, dropEntryDraft, openStart])
}
