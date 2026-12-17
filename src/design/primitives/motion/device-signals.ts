// src/design/primitives/motion/device-signals.ts
// What the browser says about the device and the connection (ticket 62, stage 2). This is the one file in the app that
// names the browser's global object for them, under the allowed-files table of scripts/source-bans.ts (the owner's word of
// 2026-12-08), and it reads exactly three of its properties: connection, deviceMemory and hardwareConcurrency. Nothing
// else is read and nothing is written. The values stay in this folder: the level (motion-level.ts) is a function of them,
// and what leaves is the level and the id of a reason, never a number.
//
// How the file keeps to its table. The pure functions take their source as a plain argument with no default, so the live
// global is named in one place only: the two thin wrappers at the bottom. The forms an alias, a destructuring, a default
// argument and a bracket take are never written here, and the scan fails each of them.

/** The part of the browser's connection object this file reads. A browser that has none (Safari, Firefox) leaves it out. */
declare global {
  interface Navigator {
    readonly connection?: unknown
    readonly deviceMemory?: unknown
  }
}

/** What a reading holds. A hint a browser does not give, or gives in a form that is not one, is null. `reduce` is true when
 *  the device asks for less motion, and also when the browser cannot say: accessibility first. */
export type Signals = {
  reduce: boolean
  saveData: boolean | null
  effectiveType: string | null
  memoryGb: number | null
  cores: number | null
}

/** The three properties, as a stand-in for the browser's global object can give them. Each is read once, inside a guard, because a
 *  getter may throw. */
export type SignalSource = {
  nav: { readonly connection?: unknown; readonly deviceMemory?: unknown; readonly hardwareConcurrency?: unknown }
  /** The page's matchMedia, or undefined where there is none. */
  matchMedia: ((query: string) => unknown) | undefined
}

const REDUCE_QUERY = '(prefers-reduced-motion: reduce)'

type Listening = {
  addEventListener: (type: string, listener: () => void) => void
  removeEventListener: (type: string, listener: () => void) => void
}

/** Runs a read that may throw. A blocked or broken property is no signal. */
function guarded<T>(read: () => T): T | null {
  try {
    return read()
  } catch {
    return null
  }
}

type Bag = Record<string, unknown>

const isBag = (value: unknown): value is Bag => typeof value === 'object' && value !== null

function isListening(value: unknown): value is Listening {
  const ok = guarded(
    () =>
      isBag(value) &&
      typeof value['addEventListener'] === 'function' &&
      typeof value['removeEventListener'] === 'function',
  )
  return ok === true
}

/** One property of an object the browser gave, or null when it is not an object, has no such property or throws. */
function field(holder: unknown, name: string): unknown {
  return guarded(() => (isBag(holder) ? holder[name] : null))
}

const asText = (value: unknown): string | null => (typeof value === 'string' ? value : null)
const asFlag = (value: unknown): boolean | null => (typeof value === 'boolean' ? value : null)
const asNumber = (value: unknown): number | null => (typeof value === 'number' ? value : null)

/** The reduce-motion query, or null when the browser cannot make one. */
function reduceQuery(source: SignalSource): unknown {
  const ask = source.matchMedia
  return ask === undefined ? null : guarded(() => ask(REDUCE_QUERY))
}

/** Reads every signal from the source. It reads the three properties of the browser and the reduce-motion query, and
 *  nothing else; it writes nothing. */
export function readSignals(source: SignalSource): Signals {
  const connection = guarded(() => source.nav.connection)
  const matches = field(reduceQuery(source), 'matches')
  return {
    reduce: typeof matches === 'boolean' ? matches : true,
    saveData: asFlag(field(connection, 'saveData')),
    effectiveType: asText(field(connection, 'effectiveType')),
    memoryGb: asNumber(guarded(() => source.nav.deviceMemory)),
    cores: asNumber(guarded(() => source.nav.hardwareConcurrency)),
  }
}

/** True when two readings hold the same values. */
export function sameSignals(a: Signals, b: Signals): boolean {
  return (
    a.reduce === b.reduce &&
    a.saveData === b.saveData &&
    a.effectiveType === b.effectiveType &&
    a.memoryGb === b.memoryGb &&
    a.cores === b.cores
  )
}

/** Calls `callback` whenever the connection reports a change or the device's reduce-motion setting changes. Returns the function
 *  that takes both listeners away again; it may be called more than once. */
export function watchSignals(source: SignalSource, callback: () => void): () => void {
  const watched: Listening[] = []
  const connection = guarded(() => source.nav.connection)
  if (isListening(connection)) watched.push(connection)
  const query = reduceQuery(source)
  if (isListening(query)) watched.push(query)
  for (const target of watched) target.addEventListener('change', callback)
  return () => {
    for (const target of watched) target.removeEventListener('change', callback)
  }
}

/** The live source: the browser's own three properties, read when asked for, and its own matchMedia. */
function liveSource(): SignalSource {
  return {
    nav: {
      get connection() {
        return navigator.connection
      },
      get deviceMemory() {
        return navigator.deviceMemory
      },
      get hardwareConcurrency() {
        return navigator.hardwareConcurrency
      },
    },
    matchMedia: typeof matchMedia === 'function' ? (query) => matchMedia(query) : undefined,
  }
}

/** The signals as the page is now. */
export function readLive(): Signals {
  return readSignals(liveSource())
}

/** Calls `callback` when the live signals change. Returns the function that stops it. */
export function onSignalsChange(callback: () => void): () => void {
  return watchSignals(liveSource(), callback)
}
