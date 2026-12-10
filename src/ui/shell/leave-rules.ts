// src/ui/shell/leave-rules.ts
// Leaving the document ends the session. The shell calls this hook once.
import { useEffect } from 'react'
import { isEmptySession, type ApplyResult, type Command, type Session } from '../../packages/domain'
import { useDropEntryDraft } from './memory'
import { useSession } from './session-store'

type Deps = { dispatch: (command: Command) => ApplyResult; dropEntryDraft: () => void; openStart: () => void }

/** The two handlers: L4 on pagehide and L5 on a pageshow. Both drop the draft that was not reviewed. */
export function leaveHandlers(deps: Deps): { leave: () => void; show: (event: { persisted: boolean }) => void } {
  const { dispatch, dropEntryDraft, openStart } = deps
  return {
    leave: () => {
      dropEntryDraft()
      dispatch({ type: 'clear' })
    },
    show: (event) => {
      if (!event.persisted) return
      dropEntryDraft()
      dispatch({ type: 'clear' })
      openStart()
    },
  }
}

/** True when the browser's own leave prompt is armed. Only work in the session arms it: what a screen holds in its own
 *  state, such as a ZIP code typed on the food screen, is not work. */
export function armsLeavePrompt(session: Session): boolean {
  return !isEmptySession(session)
}

/** Calls `run` when the page is hidden for good (`pagehide`). */
export function onPageHide(run: () => void): () => void {
  window.addEventListener('pagehide', run)
  return () => window.removeEventListener('pagehide', run)
}

/** Sets the browser's own leave prompt while work is in memory (L2, L3), drops the session when the document
 *  is hidden for good (L4) and when a stored copy of the page is shown again (L5). `openStart` shows Start in
 *  place of the current entry. */
export function useLeaveRules(openStart: () => void): void {
  const { session, dispatch } = useSession()
  const dropEntryDraft = useDropEntryDraft()
  const hasWork = armsLeavePrompt(session)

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
    const { leave, show } = leaveHandlers({ dispatch, dropEntryDraft, openStart })
    window.addEventListener('pagehide', leave)
    window.addEventListener('pageshow', show)
    return () => {
      window.removeEventListener('pagehide', leave)
      window.removeEventListener('pageshow', show)
    }
  }, [dispatch, dropEntryDraft, openStart])
}
