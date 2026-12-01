// src/ui/shell/memory.tsx
import { createContext, useCallback, useContext, useMemo, useState, type ReactElement, type ReactNode } from 'react'

/** Which sheet the preview screen shows. Ticket 09 replaces `kind: string` with its closed list of
 *  sheet kinds. That narrowing is expected and is not a change. `ref` is a route record id for a
 *  route sheet and null for a week sheet. Ticket 23 adds an optional `options` field, which is an
 *  addition. The value is always this object and never a bare kind. */
export type SheetSubject = { kind: string; ref: string | null }

/** What a screen is about. Held in memory only, never in the entry state and never in the address. */
export type Subject = {
  place: string | null // a route record id, for `food`
  costId: string | null // a cost id, for `request`
  sheet: SheetSubject | null // for `sheet`
}
export const emptySubject: Subject = { place: null, costId: null, sheet: null }

/** Ticket 10 adds `session` here. */
export type Memory = { subject: Subject }

type Holder = { memory: Memory; merge: (patch: Partial<Subject> | undefined) => Memory }

const HolderContext = createContext<Holder | null>(null)

function useHolder(): Holder {
  const holder = useContext(HolderContext)
  if (holder === null) throw new Error('MemoryProvider is missing')
  return holder
}

/** The memory is React state. A reload starts again from `emptySubject`. */
export function MemoryProvider(props: { children: ReactNode }): ReactElement {
  const [memory, setMemory] = useState<Memory>({ subject: emptySubject })
  const merge = useCallback(
    (patch: Partial<Subject> | undefined): Memory => {
      const merged: Memory = { ...memory, subject: { ...memory.subject, ...patch } }
      setMemory(merged)
      return merged
    },
    [memory],
  )
  const holder = useMemo(() => ({ memory, merge }), [memory, merge])
  return <HolderContext value={holder}>{props.children}</HolderContext>
}

export function useMemory(): Memory {
  return useHolder().memory
}

/** For the shell's `navigate` alone: the subject changes only through it. */
export function useMergeSubject(): Holder['merge'] {
  return useHolder().merge
}
