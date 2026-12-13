// src/ui/shell/session-store.tsx
// The one store of the session. It changes only through `dispatch`, which calls `apply`.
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
import { apply, emptySession, type ApplyResult, type Command, type Session } from '../../packages/domain'

export type SessionStore = {
  session: Session
  /** Calls apply(session, command). On ok it stores the new session. On a rejection it stores nothing.
   *  It returns the result either way, so a screen can show a rejection beside its field. */
  dispatch: (command: Command) => ApplyResult
  /** Restores an exact immutable Session snapshot in memory (used for Undo and explicit encrypted-plan unlock). */
  restore: (next: Session) => void
}

type Inside = { store: SessionStore; latest: () => Session }

const StoreContext = createContext<Inside | null>(null)

function useInside(): Inside {
  const inside = useContext(StoreContext)
  if (inside === null) throw new Error('SessionProvider is missing')
  return inside
}

/** The session lives in memory beside the holder, and a reload starts again from the empty session. */
export function SessionProvider(props: { children: ReactNode }): ReactElement {
  const [session, setSession] = useState<Session>(emptySession)
  // The ref lets two dispatch calls in one event each see the session the one before returned.
  const current = useRef<Session>(emptySession)
  const dispatch = useCallback((command: Command): ApplyResult => {
    const result = apply(current.current, command)
    if (result.ok) {
      current.current = result.session
      setSession(result.session)
    }
    return result
  }, [])
  const restore = useCallback((next: Session): void => {
    current.current = next
    setSession(next)
  }, [])
  const latest = useCallback((): Session => current.current, [])
  const inside = useMemo(
    () => ({ store: { session, dispatch, restore }, latest }),
    [session, dispatch, restore, latest],
  )
  return <StoreContext value={inside}>{props.children}</StoreContext>
}

export function useSession(): SessionStore {
  return useInside().store
}

/** For the shell's holder alone: the session as of the last dispatch, also inside the event that dispatched. */
export function useLatestSession(): () => Session {
  return useInside().latest
}
