// src/ui/screens/money/ring-watch.test.ts
// Unit suite ring-watch: row BD5-U5h (ticket 61, stage 3c). The first short day's ring is held undrawn until its day is on
// screen, then started once after the cell's own fade-in has run out; every observer is disconnected exactly once, and where
// the browser has no observer nothing is held. `watchRing` takes everything it touches as an argument.
import { describe, expect, test } from 'vite-plus/test'
import { watchRing, type RingEnv, type RingReport } from './ring-watch'

function fakeEnv(options: { observer?: boolean; inkLeft?: number } = {}) {
  const log = { held: 0, released: 0, started: [] as number[], observed: 0, disconnected: 0 }
  let report: ((next: RingReport) => void) | null = null
  const env: RingEnv = {
    observe:
      options.observer === false
        ? null
        : (onReport) => {
            log.observed += 1
            report = onReport
            return () => {
              log.disconnected += 1
            }
          },
    hold: () => {
      log.held += 1
    },
    release: () => {
      log.released += 1
    },
    start: (waitMs) => {
      log.started.push(waitMs)
    },
    inkLeftMs: () => options.inkLeft ?? 0,
  }
  return { env, log, say: (next: RingReport) => report?.(next) }
}

describe('BD5-U5h the ring waits for its day to be on screen', () => {
  test('a report that is not three quarters on screen does nothing, even when it says intersecting', () => {
    const { env, log, say } = fakeEnv()
    watchRing(env)
    expect(log.held).toBe(1)
    say({ intersecting: true, ratio: 0.1 })
    say({ intersecting: true, ratio: 0.74 })
    say({ intersecting: false, ratio: 0.9 })
    expect(log.started).toEqual([])
    expect(log.disconnected).toBe(0)
  })

  test('three quarters on screen starts the ring once, with the wait left of the cell fade-in, and disconnects', () => {
    const { env, log, say } = fakeEnv({ inkLeft: 142 })
    watchRing(env)
    say({ intersecting: true, ratio: 0.75 })
    say({ intersecting: true, ratio: 1 })
    expect(log.started).toEqual([142])
    expect(log.disconnected).toBe(1)
  })

  test('a fade-in that cannot be read waits nothing', () => {
    const { env, log, say } = fakeEnv({ inkLeft: 0 })
    watchRing(env)
    say({ intersecting: true, ratio: 1 })
    expect(log.started).toEqual([0])
  })

  test('with no observer in the browser nothing is held, started or released', () => {
    const { env, log } = fakeEnv({ observer: false })
    const stop = watchRing(env)
    stop()
    expect(log).toEqual({ held: 0, released: 0, started: [], observed: 0, disconnected: 0 })
  })

  test('stopping before the ring starts disconnects once and lets the ring be seen again', () => {
    const { env, log, say } = fakeEnv()
    const stop = watchRing(env)
    stop()
    stop()
    expect(log.disconnected).toBe(1)
    expect(log.released).toBe(1)
    say({ intersecting: true, ratio: 1 })
    expect(log.started).toEqual([])
  })

  test('stopping after the ring has started disconnects nothing more', () => {
    const { env, log, say } = fakeEnv()
    const stop = watchRing(env)
    say({ intersecting: true, ratio: 1 })
    stop()
    expect(log.disconnected).toBe(1)
    expect(log.released).toBe(0)
  })

  test('held and watched again after a stop, as React does in development: one live observer at a time', () => {
    const { env, log } = fakeEnv()
    watchRing(env)()
    watchRing(env)
    expect(log.observed).toBe(2)
    expect(log.disconnected).toBe(1)
    expect(log.held).toBe(2)
    expect(log.released).toBe(1)
  })
})
