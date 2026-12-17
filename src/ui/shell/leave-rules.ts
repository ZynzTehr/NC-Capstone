// src/ui/shell/leave-rules.ts
// Leaving the document ends the session. The shell calls this hook once.
import { useEffect } from 'react'
import { emptySession, isEmptySession } from '../../packages/domain/session'
import type { ApplyResult, Command, Session } from '../../packages/domain/types'
import { usePrivateSave } from '../private-save/private-save-context'
import { useDropEntryDraft } from './memory'
import { useSessionRead } from './session-context'

type Deps = {
  dispatch: (command: Command) => ApplyResult
  dropEntryDraft: () => void
  openStart: () => void
  resetPrivateSave?: () => void
}

/** The two handlers: L4 on pagehide and L5 on a pageshow. Both drop keys, pending saves, and unreviewed drafts. */
export function leaveHandlers(deps: Deps): { leave: () => void; show: (event: { persisted: boolean }) => void } {
  const { dispatch, dropEntryDraft, openStart, resetPrivateSave } = deps
  return {
    leave: () => {
      resetPrivateSave?.()
      dropEntryDraft()
      dispatch({ type: 'clear' })
    },
    show: (event) => {
      if (!event.persisted) return
      resetPrivateSave?.()
      dropEntryDraft()
      dispatch({ type: 'clear' })
      openStart()
    },
  }
}

/** True when the browser's own leave prompt is armed. Only unsaved work in the session arms it:
 *  a ZIP typed on Food is not work, and a confirmed up-to-date encrypted save disarms the prompt. */
export function armsLeavePrompt(session: Session, synced = false): boolean {
  return !isEmptySession(session) && !synced
}

/** Calls `run` when the page is hidden for good (`pagehide`). */
export function onPageHide(run: () => void): () => void {
  window.addEventListener('pagehide', run)
  return () => window.removeEventListener('pagehide', run)
}

/** Sets the browser's own leave prompt while unsaved work is in memory (L2, L3), drops keys and session when
 *  the document is hidden for good (L4) and when a stored copy of the page is shown again (L5). */
export function useLeaveRules(openStart: () => void): void {
  const { session, clearSession } = useSessionRead()
  const dropEntryDraft = useDropEntryDraft()
  const { synced, resetOnPageExit } = usePrivateSave()
  const hasWork = armsLeavePrompt(session, synced)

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
    const dispatch = (): ApplyResult => {
      clearSession()
      return { ok: true, session: emptySession, createdId: null }
    }
    const { leave, show } = leaveHandlers({ dispatch, dropEntryDraft, openStart, resetPrivateSave: resetOnPageExit })
    window.addEventListener('pagehide', leave)
    window.addEventListener('pageshow', show)
    return () => {
      window.removeEventListener('pagehide', leave)
      window.removeEventListener('pageshow', show)
    }
  }, [clearSession, dropEntryDraft, openStart, resetOnPageExit])
}
