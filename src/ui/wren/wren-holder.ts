// src/ui/wren/wren-holder.ts
// The holder of what a person typed to Wren: whether the panel is open, the log, and one pending hop (ticket 58, decision
// 8). No React import, so a test can reach it. It follows guided-slot.ts: it is memory only, it is dropped with every other
// holder, and it is never in the address, the history state, the title or storage. It does not arm the browser's leave
// prompt: only the session does.
import type { ScreenId } from '../shell/screen-ids'
import type { TargetId, WrenScreen } from './targets'
import type { ClarifyChoice } from './wren-clarify'
import type { RefusalId } from './wren-words'

/** The log holds this many turns. */
export const LOG_LIMIT = 12

/** What Wren said, as ids and flags, never as the person's words. Only OO3 (stage F) carries a point on a refusal. */
export type Reply =
  | { kind: 'entry'; id: string; point: Point | null; alt: string | null }
  | { kind: 'refusal'; id: RefusalId; point?: Point | null }
  | {
      kind: 'local'
      heading?: string
      lines: readonly string[]
      priceCents?: number
      choices?: readonly ClarifyChoice[]
    }
  | { kind: 'clarify'; prompt: string; note: string; choices: readonly ClarifyChoice[]; uncertain?: true }
  | { kind: 'none' }

/** What an answer can do about the thing it names. `here` points at it on this screen; `hop` takes the person to another
 *  screen; `closed` says the other screen cannot open now. */
export type Point =
  | { kind: 'here'; target: TargetId }
  | { kind: 'hop'; to: ScreenId; target: TargetId }
  | { kind: 'closed' }

/** One question and its reply. `word` marks a question a word's mark asked. `ask` is what the person typed or the chip's
 *  own text: it lives here and in the box, and nowhere else. */
export type Turn = { key: number; ask: string; word: boolean; reply: Reply }

/** The turn that crosses to the new screen when the person presses "Take me to {screen} and show me". */
export type Hop = { to: ScreenId; turn: Turn }

/** A request from a "?" mark on the page to open Wren on a word entry and return focus to that button on close. */
export type WordRequest = { entryId: string; returnFocus?: () => void }

export type WrenState = {
  screen: WrenScreen | null
  open: boolean
  log: readonly Turn[]
  hop: Hop | null
  drops: number
}

const EMPTY: WrenState = { screen: null, open: false, log: [], hop: null, drops: 0 }

export type WrenHolder = {
  read: () => WrenState
  subscribe: (listener: () => void) => () => void
  setOpen: (open: boolean) => void
  /** Adds a turn and drops the oldest past the limit. */
  add: (turn: Omit<Turn, 'key'>) => Turn
  /** Takes a turn out of the log, for a reply that changed after it was added. */
  replace: (turn: Turn) => void
  /** Holds the one answer that crosses to `to`. */
  setHop: (hop: Hop | null) => void
  /** Delivers a "?" word press to Wren to open and answer under the Word tag (stage D). */
  askWord: (entryId: string, returnFocus?: () => void) => void
  /** Listens for "?" word presses synchronously inside the click event. */
  onWord: (listener: (request: WordRequest) => void) => () => void
  /** The screen the person is on. A change empties the log and closes the panel, except that a pending hop to this very
   *  screen leaves its one answer in the log. Returns the hop that arrived, or null. */
  enter: (screen: WrenScreen) => Hop | null
  /** Empties everything. */
  drop: () => void
}

export function createWrenHolder(): WrenHolder {
  let state: WrenState = EMPTY
  let serial = 0
  const listeners = new Set<() => void>()
  const wordListeners = new Set<(request: WordRequest) => void>()
  const set = (next: WrenState): void => {
    state = next
    for (const listener of listeners) listener()
  }
  return {
    read: () => state,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    setOpen: (open) => {
      if (state.open !== open) set({ ...state, open })
    },
    add: (turn) => {
      serial += 1
      const made: Turn = { ...turn, key: serial }
      set({ ...state, log: [...state.log, made].slice(-LOG_LIMIT) })
      return made
    },
    replace: (turn) => {
      set({ ...state, log: state.log.map((held) => (held.key === turn.key ? turn : held)) })
    },
    setHop: (hop) => {
      set({ ...state, hop })
    },
    askWord: (entryId, returnFocus) => {
      const request: WordRequest = returnFocus === undefined ? { entryId } : { entryId, returnFocus }
      for (const listener of wordListeners) listener(request)
    },
    onWord: (listener) => {
      wordListeners.add(listener)
      return () => wordListeners.delete(listener)
    },
    enter: (screen) => {
      if (state.screen === screen) return null
      const arrived = state.hop !== null && state.hop.to === screen ? state.hop : null
      set({
        screen,
        open: false,
        log: arrived === null ? [] : [arrived.turn],
        hop: null,
        drops: state.drops,
      })
      return arrived
    },
    drop: () => {
      set({ ...EMPTY, screen: state.screen, drops: state.drops + 1 })
    },
  }
}
