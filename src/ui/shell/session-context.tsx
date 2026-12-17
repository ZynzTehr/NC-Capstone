// src/ui/shell/session-context.tsx
// Lightweight in-memory Session provider without pulling domain/apply or example-sessions into the initial entry chunk.
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react'
import { emptySession } from '../../packages/domain/session'
import type { Session } from '../../packages/domain/types'

export type SessionRead = {
  session: Session
  /** Restores an exact immutable Session snapshot in memory (used for Undo, clear, and encrypted-plan unlock). */
  restore: (next: Session) => void
  /** Clears the in-memory session back to emptySession. */
  clearSession: () => void
}

type Inside = { read: SessionRead; latest: () => Session }

const StoreContext = createContext<Inside | null>(null)

function useInside(): Inside {
  const inside = useContext(StoreContext)
  if (inside === null) throw new Error('SessionProvider is missing')
  return inside
}

/** The session lives in memory beside the holder, and a reload starts again from the empty session. */
export function SessionProvider(props: { children: ReactNode }): ReactElement {
  const [session, setSession] = useState<Session>(emptySession)
  const current = useRef<Session>(emptySession)
  const restore = useCallback((next: Session): void => {
    current.current = next
    setSession(next)
  }, [])
  const clearSession = useCallback((): void => {
    current.current = emptySession
    setSession(emptySession)
  }, [])
  const latest = useCallback((): Session => current.current, [])
  const inside = useMemo(
    () => ({ read: { session, restore, clearSession }, latest }),
    [session, restore, clearSession, latest],
  )
  return <StoreContext value={inside}>{props.children}</StoreContext>
}

export function useSessionRead(): SessionRead {
  return useInside().read
}

/** For the shell's holder and session dispatch: the session as of the last update, synchronously within one event. */
export function useLatestSession(): () => Session {
  return useInside().latest
}
