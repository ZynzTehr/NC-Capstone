// src/ui/shell/memory.tsx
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
import type { Session } from '../../packages/domain'
import type { SheetKind } from '../../packages/sheets/index'
import type { EntryDraft } from '../screens/enter/entry-form'
import { useLatestSession, useSession } from './session-store'

/** Which sheet the preview screen shows. `ref` is a route record id for a route sheet and null for
 *  a week sheet. Ticket 23 adds an optional `options` field, which is an addition. The value is
 *  always this object and never a bare kind. */
export type SheetSubject = { kind: SheetKind; ref: string | null }

/** What a screen is about. Held in memory only, never in the entry state and never in the address. */
export type Subject = {
  place: string | null // a route record id, for `food`
  costId: string | null // a cost id, for `request`
  sheet: SheetSubject | null // for `sheet`
}
export const emptySubject: Subject = { place: null, costId: null, sheet: null }

/** The subject and the session. The session is the store's, read here so a screen's `canShow` sees both. */
export type Memory = { subject: Subject; session: Session }

/** The Enter money and costs draft, the session object it was built from, and the count of unsaved
 *  withdrawals added to it. */
export type EntryDraftSlot = { draft: EntryDraft; session: Session; added: number }

type EntryDraftHolder = { read: () => EntryDraftSlot | null; write: (slot: EntryDraftSlot) => void; drop: () => void }

type Holder = {
  memory: Memory
  merge: (patch: Partial<Subject> | undefined) => Memory
  entry: EntryDraftHolder
}

const HolderContext = createContext<Holder | null>(null)

function useHolder(): Holder {
  const holder = useContext(HolderContext)
  if (holder === null) throw new Error('MemoryProvider is missing')
  return holder
}

/** The subject is React state. A reload starts again from `emptySubject`. The session comes from the store. */
export function MemoryProvider(props: { children: ReactNode }): ReactElement {
  const [subject, setSubject] = useState<Subject>(emptySubject)
  const { session } = useSession()
  const latest = useLatestSession()
  const memory = useMemo<Memory>(() => ({ subject, session }), [subject, session])
  const merge = useCallback(
    (patch: Partial<Subject> | undefined): Memory => {
      const merged: Memory = { subject: { ...subject, ...patch }, session: latest() }
      setSubject(merged.subject)
      return merged
    },
    [subject, latest],
  )
  // The draft changes with each keystroke, so it is held beside the memory and not in it. It is never a prop
  // or a state of the memory, and a read of it does not draw anything again.
  const slot = useRef<EntryDraftSlot | null>(null)
  const entry = useMemo<EntryDraftHolder>(
    () => ({
      read: () => slot.current,
      write: (next) => {
        slot.current = next
      },
      drop: () => {
        slot.current = null
      },
    }),
    [],
  )
  const holder = useMemo(() => ({ memory, merge, entry }), [memory, merge, entry])
  return <HolderContext value={holder}>{props.children}</HolderContext>
}

export function useMemory(): Memory {
  return useHolder().memory
}

/** For the shell's `navigate` alone: the subject changes only through it. */
export function useMergeSubject(): Holder['merge'] {
  return useHolder().merge
}

/** The draft slot of the Enter money and costs screen. `drop` is `dropEntryDraft`. */
export function useEntryDraft(): EntryDraftHolder {
  return useHolder().entry
}

/** Sets the draft slot to null. A draft that was not reviewed is dropped with it when the document is left. */
export function useDropEntryDraft(): () => void {
  return useHolder().entry.drop
}
