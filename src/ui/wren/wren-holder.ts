// src/ui/wren/wren-holder.ts
// The holder of what a person typed to Wren: whether the panel is open, the log, and one pending hop.
// Zero React/CSS/knowledge imports so memory.tsx stays lightweight before the lazy Wren runtime loads.
import type { Cents } from '../../packages/domain'
import type { Subject } from '../shell/memory'
import type { ScreenId } from '../shell/screen-ids'
import type { TargetId, WrenScreen } from './targets'

/** The log holds this many turns. */
export const LOG_LIMIT = 12

export type RefusalId = 'OO1' | 'OO2' | 'OO3' | 'OO4'

export type ClarifyAction =
  | { kind: 'tryPrice'; cents: Cents }
  | { kind: 'tryPayDelay'; days: number }
  | { kind: 'navigate'; to: ScreenId; subject?: Partial<Subject> }
  | { kind: 'openHumanHelp' }
  | { kind: 'askAgain'; hint?: string }

export type ClarifyChoice = { label: string; action: ClarifyAction }

/** What Wren said, as ids and flags, never as the person's words. Only OO3 carries a point on a refusal. */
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
  /** Replaces a turn in the log, for a reply that changed after it was added. */
  replace: (turn: Turn) => void
  /** Holds the one answer that crosses to `to`. */
  setHop: (hop: Hop | null) => void
  /** Delivers a "?" word press to Wren to open and answer under the Word tag. Queues if runtime is still loading. */
  askWord: (entryId: string, returnFocus?: () => void) => void
  /** Listens for "?" word presses synchronously inside the click event. */
  onWord: (listener: (request: WordRequest) => void) => () => void
  /** Consumes a queued "?" word press when the lazy Wren runtime first mounts. */
  takePendingWord: () => WordRequest | null
  /** Marks a screen's DOM as mounted (after its lazy Suspense boundary resolves) so cross-screen spotlights fire reliably. */
  markScreenReady: (screen: WrenScreen) => void
  /** Clears ready state while a lazy screen fallback is mounted. */
  clearScreenReady: () => void
  /** True when the given screen's DOM has already mounted and committed. */
  isScreenReady: (screen: WrenScreen) => boolean
  /** Notifies when a screen's DOM finishes mounting after Suspense resolves. */
  onScreenReady: (listener: (screen: WrenScreen) => void) => () => void
  /** The screen the person is on. A change empties the log and closes the panel, except that a pending hop to this very
   *  screen leaves its one answer in the log. Returns the hop that arrived, or null. */
  enter: (screen: WrenScreen) => Hop | null
  /** Empties everything. */
  drop: () => void
}

export function createWrenHolder(): WrenHolder {
  let state: WrenState = EMPTY
  let serial = 0
  let pendingWord: WordRequest | null = null
  let readyScreen: WrenScreen | null = null
  const listeners = new Set<() => void>()
  const wordListeners = new Set<(request: WordRequest) => void>()
  const readyListeners = new Set<(screen: WrenScreen) => void>()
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
      if (wordListeners.size === 0) {
        pendingWord = request
        set({ ...state, open: true })
        return
      }
      pendingWord = null
      for (const listener of wordListeners) listener(request)
    },
    onWord: (listener) => {
      wordListeners.add(listener)
      return () => wordListeners.delete(listener)
    },
    takePendingWord: () => {
      const next = pendingWord
      pendingWord = null
      return next
    },
    markScreenReady: (screen) => {
      readyScreen = screen
      for (const listener of readyListeners) listener(screen)
    },
    clearScreenReady: () => {
      readyScreen = null
    },
    isScreenReady: (screen) => readyScreen === screen,
    onScreenReady: (listener) => {
      readyListeners.add(listener)
      return () => readyListeners.delete(listener)
    },
    enter: (screen) => {
      if (state.screen === screen) return null
      if (state.screen !== null) pendingWord = null
      const arrived = state.hop !== null && state.hop.to === screen ? state.hop : null
      set({
        screen,
        open: state.screen === null ? state.open : false,
        log: arrived === null ? [] : [arrived.turn],
        hop: null,
        drops: state.drops,
      })
      return arrived
    },
    drop: () => {
      pendingWord = null
      set({ ...EMPTY, screen: state.screen, drops: state.drops + 1 })
    },
  }
}
