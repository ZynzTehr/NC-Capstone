// src/design/primitives/motion/device-signals.test.ts
// Unit suite device-signals: rows MG1 to MG8 (ticket 62, stage 2). An injected stand-in for the browser's navigator and for
// matchMedia; no real browser global is touched. The live wrappers are not called here: they have no default and no node
// stand-in, and the browser rows (MB2 to MB5, MB18) read them for real.
import { describe, expect, test } from 'vite-plus/test'
import * as signals from './device-signals'
import { readSignals, sameSignals, watchSignals, type SignalSource } from './device-signals'

type Listener = () => void

/** A stand-in event target that records its listeners and can fire a change. */
function target() {
  const listeners = new Set<Listener>()
  return {
    listeners,
    addEventListener(type: string, listener: Listener) {
      if (type === 'change') listeners.add(listener)
    },
    removeEventListener(type: string, listener: Listener) {
      if (type === 'change') listeners.delete(listener)
    },
    fire() {
      for (const listener of Array.from(listeners)) listener()
    },
  }
}

const media = (matches: boolean) => () => ({ matches })
const source = (nav: object, matchMedia: SignalSource['matchMedia'] | 'none' = media(false)): SignalSource => ({
  nav,
  matchMedia: matchMedia === 'none' ? undefined : matchMedia,
})

describe('reading the device', () => {
  test('MG1 every hint is read as the value the browser gave', () => {
    const read = readSignals(
      source({ connection: { effectiveType: '3g', saveData: true }, deviceMemory: 2, hardwareConcurrency: 4 }),
    )
    expect(read).toEqual({ reduce: false, effectiveType: '3g', saveData: true, memoryGb: 2, cores: 4 })
  })
  test('MG2 a hint the browser does not have is null, and cores are still read', () => {
    expect(readSignals(source({ hardwareConcurrency: 8 }))).toEqual({
      reduce: false,
      effectiveType: null,
      saveData: null,
      memoryGb: null,
      cores: 8,
    })
  })
  test('MG3 a value of the wrong kind is no signal', () => {
    const read = readSignals(
      source({ connection: { effectiveType: 4, saveData: 'yes' }, deviceMemory: '8', hardwareConcurrency: {} }),
    )
    expect(read.effectiveType).toBeNull()
    expect(read.saveData).toBeNull()
    expect(read.memoryGb).toBeNull()
    expect(read.cores).toBeNull()
  })
  test('MG4 a getter that throws gives null, and no exception reaches the page', () => {
    const nav = {
      get connection(): unknown {
        throw new Error('blocked')
      },
      get deviceMemory(): unknown {
        throw new Error('blocked')
      },
      hardwareConcurrency: 4,
    }
    expect(() => readSignals(source(nav))).not.toThrow()
    expect(readSignals(source(nav))).toEqual({
      reduce: false,
      effectiveType: null,
      saveData: null,
      memoryGb: null,
      cores: 4,
    })
    const bare = {
      connection: {
        get effectiveType(): unknown {
          throw new Error('blocked')
        },
        saveData: true,
      },
    }
    expect(readSignals(source(bare))).toMatchObject({ effectiveType: null, saveData: true })
  })
  test('MG5 a browser that cannot say whether motion is reduced is taken as reduced', () => {
    expect(readSignals(source({}, 'none')).reduce).toBe(true)
    expect(
      readSignals(
        source({}, () => {
          throw new Error('blocked')
        }),
      ).reduce,
    ).toBe(true)
    expect(readSignals(source({}, () => null)).reduce).toBe(true)
    expect(readSignals(source({}, media(true))).reduce).toBe(true)
    expect(readSignals(source({}, media(false))).reduce).toBe(false)
  })
  test('MG5 the question asked is the reduce-motion query, and nothing else', () => {
    const asked: string[] = []
    readSignals(
      source({}, (query) => {
        asked.push(query)
        return { matches: false }
      }),
    )
    expect(asked).toEqual(['(prefers-reduced-motion: reduce)'])
  })
  test('MG6 only connection, deviceMemory and hardwareConcurrency are read, and nothing is written', () => {
    const reads: string[] = []
    const writes: string[] = []
    // A recording proxy over each stand-in: any property that is read, asked for, listed or written is seen, whether or not
    // the test named it in advance.
    function recording(prefix: string, base: Record<string | symbol, unknown>): Record<string | symbol, unknown> {
      return new Proxy(base, {
        get(_target, key) {
          reads.push(`${prefix}.${String(key)}`)
          return base[key]
        },
        has(_target, key) {
          reads.push(`${prefix}.in.${String(key)}`)
          return key in base
        },
        ownKeys() {
          reads.push(`${prefix}.keys`)
          return Object.keys(base)
        },
        set(_target, key) {
          writes.push(`${prefix}.${String(key)}`)
          return true
        },
        defineProperty(_target, key) {
          writes.push(`${prefix}.define.${String(key)}`)
          return true
        },
        deleteProperty(_target, key) {
          writes.push(`${prefix}.delete.${String(key)}`)
          return true
        },
      })
    }
    const events = target()
    const connection = recording('connection', {
      effectiveType: '4g',
      saveData: false,
      rtt: 50,
      downlink: 10,
      type: 'wifi',
      addEventListener: (type: string, listener: Listener) => events.addEventListener(type, listener),
      removeEventListener: (type: string, listener: Listener) => events.removeEventListener(type, listener),
    })
    const nav = recording('nav', {
      connection,
      deviceMemory: 8,
      hardwareConcurrency: 8,
      userAgent: 'x',
      userAgentData: {},
      platform: 'x',
      languages: ['en'],
      vendor: 'x',
      mediaDevices: {},
    })
    readSignals(source(nav))
    watchSignals(source(nav), () => undefined)()
    expect([...new Set(reads)].toSorted()).toEqual([
      'connection.addEventListener',
      'connection.effectiveType',
      'connection.removeEventListener',
      'connection.saveData',
      'nav.connection',
      'nav.deviceMemory',
      'nav.hardwareConcurrency',
    ])
    expect(writes).toEqual([])
  })
  test('the same values are the same signals, and a changed value is not', () => {
    const one = readSignals(source({ deviceMemory: 4 }))
    expect(sameSignals(one, readSignals(source({ deviceMemory: 4 })))).toBe(true)
    expect(sameSignals(one, readSignals(source({ deviceMemory: 2 })))).toBe(false)
    expect(sameSignals(one, readSignals(source({ deviceMemory: 4 }, media(true))))).toBe(false)
  })
})

describe('watching the device', () => {
  test('MG8 a change on the connection or on the reduce-motion query calls back once, and the remover leaves no listener', () => {
    const connection = target()
    const query = target()
    let calls = 0
    const stop = watchSignals(
      source({ connection }, () => query),
      () => {
        calls += 1
      },
    )
    expect(connection.listeners.size).toBe(1)
    expect(query.listeners.size).toBe(1)
    connection.fire()
    expect(calls).toBe(1)
    query.fire()
    expect(calls).toBe(2)
    stop()
    expect(connection.listeners.size).toBe(0)
    expect(query.listeners.size).toBe(0)
    connection.fire()
    query.fire()
    expect(calls).toBe(2)
    stop()
    expect(connection.listeners.size).toBe(0)
  })
  test('MG8 a browser with no connection object, or a throwing one, still watches the query', () => {
    const query = target()
    const stop = watchSignals(
      source(
        {
          get connection(): unknown {
            throw new Error('blocked')
          },
        },
        () => query,
      ),
      () => undefined,
    )
    expect(query.listeners.size).toBe(1)
    stop()
    expect(query.listeners.size).toBe(0)
    expect(() => watchSignals(source({}, 'none'), () => undefined)()).not.toThrow()
  })
})

describe('what the module gives out', () => {
  test('MG7 four functions, and the pure ones take their source with no default', () => {
    expect(Object.keys(signals).toSorted()).toEqual([
      'onSignalsChange',
      'readLive',
      'readSignals',
      'sameSignals',
      'watchSignals',
    ])
    expect(signals.readSignals.length).toBe(1)
    expect(signals.watchSignals.length).toBe(2)
  })
})
