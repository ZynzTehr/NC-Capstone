// src/ui/shell/memory.tsx
import { createContext, useCallback, useContext, useMemo, useState, type ReactElement, type ReactNode } from 'react'
import type { Session } from '../../packages/domain'
import type { SheetKind, WeekSheetOptions } from '../../packages/sheets/index'
import { createContinueHolder, type ContinueDraftHolder } from './continue-slot'
import { createEntryHolder, type EntryDraftHolder } from './entry-slot'
import { createGuidedHolder, type GuidedHolder } from './guided-slot'
import { createRequestHolder, type RequestDraftHolder } from './request-slot'
import { useLatestSession, useSession } from './session-store'
import { createUpdateHolder, type UpdateDraftHolder } from './update-slot'
import { createWrenHolder, type WrenHolder } from '../wren/wren-holder'

/** Which sheet the preview screen shows. `ref` is a route record id or a county record id for a route sheet and null for
 *  a week sheet. `options` is read only when `kind` is 'weekSheet': the parts the person chose to
 *  print. The value is always this object and never a bare kind. */
export type SheetSubject = { kind: SheetKind; ref: string | null; options?: WeekSheetOptions }

/** What a screen is about. Held in memory only, never in the entry state and never in the address. */
export type Subject = {
  place: string | null // a route record id, for `food`
  county: string | null // a county record id, for `food` with place `california`. Set only when a preview leads back to a card
  costId: string | null // a cost id, for `request`
  sheet: SheetSubject | null // for `sheet`
  day: string | null // the day selected on the money picture, a local date. Memory only, never in an entry state
  editCost: string | null // a cost id for Enter to open, set by "Choose cash or card", or PAY_NAMED for the Pay I expect part. Memory only
  credit: { route: string; step: number } | null // a credit route record id and the step it opens at, for `credit-route`. Memory only
}
/** The value of `editCost` that opens Enter at its Pay I expect part (ticket 61, stage 3b, U3 A), beside 'cash' and 'new'. */
export const PAY_NAMED = 'pay'
export const emptySubject: Subject = {
  place: null,
  county: null,
  costId: null,
  sheet: null,
  day: null,
  editCost: null,
  credit: null,
}

/** The subject and the session. The session is the store's, read here so a screen's `canShow` sees both. */
export type Memory = { subject: Subject; session: Session }

export type { EntryDraftSlot } from './entry-slot'
export type { RequestDraftSlot } from './request-slot'
export type { ContinueDraftSlot } from './continue-slot'
export type { UpdateDraftSlot } from './update-slot'
export type { GuidedSlot } from './guided-slot'

/** Every holder of unreviewed typing. A ticket that adds a holder adds one member here and one line to dropWork. */
export type WorkHolders = {
  entry: EntryDraftHolder
  request: RequestDraftHolder
  continueDraft: ContinueDraftHolder
  update: UpdateDraftHolder
  guided: GuidedHolder
  /** What was typed to Wren, the helper in the corner (ticket 58). It is not work: it arms no leave prompt. */
  wren: WrenHolder
}

/** Empties every holder. The leave rules and the Clear screen reach it through useDropEntryDraft. */
export function dropWork(holders: WorkHolders): void {
  holders.entry.drop()
  holders.request.drop()
  holders.continueDraft.drop()
  holders.update.drop()
  holders.guided.drop()
  holders.wren.drop()
}

type Holder = {
  memory: Memory
  merge: (patch: Partial<Subject> | undefined) => Memory
  entry: EntryDraftHolder
  request: RequestDraftHolder
  continueDraft: ContinueDraftHolder
  update: UpdateDraftHolder
  guided: GuidedHolder
  wren: WrenHolder
  drop: () => void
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
  const [entry] = useState(createEntryHolder)
  const [request] = useState(createRequestHolder)
  const [continueDraft] = useState(createContinueHolder)
  const [update] = useState(createUpdateHolder)
  const [guided] = useState(createGuidedHolder)
  const [wren] = useState(createWrenHolder)
  // An accepted Clear my work, a hidden document and a restored page also forget the credit route the subject names, so a Back or
  // Forward step cannot reopen it (ticket 57, row CE8).
  const drop = useCallback(() => {
    dropWork({ entry, request, continueDraft, update, guided, wren })
    setSubject((current) => (current.credit === null ? current : { ...current, credit: null }))
  }, [entry, request, continueDraft, update, guided, wren])
  const holder = useMemo(
    () => ({ memory, merge, entry, request, continueDraft, update, guided, wren, drop }),
    [memory, merge, entry, request, continueDraft, update, guided, wren, drop],
  )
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

/** The holder of the request screen's drafts, one slot for each cost. */
export function useRequestDraft(): RequestDraftHolder {
  return useHolder().request
}

/** The holder of the Continue my work draft. */
export function useContinueDraft(): ContinueDraftHolder {
  return useHolder().continueDraft
}

/** The draft slot of the Update from today screen. */
export function useUpdateDraft(): UpdateDraftHolder {
  return useHolder().update
}

/** The holder of the guided start's answers and step. */
export function useGuidedDraft(): GuidedHolder {
  return useHolder().guided
}

/** The holder of what was typed to Wren, the helper in the corner. */
export function useWrenHolder(): WrenHolder {
  return useHolder().wren
}

/** Drops every holder of unreviewed typing. A draft that was not reviewed is dropped with the document, with a restored
 *  page and with an accepted Clear my work. */
export function useDropEntryDraft(): () => void {
  return useHolder().drop
}
