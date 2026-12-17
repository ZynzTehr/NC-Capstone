// src/design/primitives/motion/motion-provider.test.ts
// Unit suite motion-provider: row MG9 (ticket 62, stage 2). React runs an effect twice in development (StrictMode), so what
// the provider starts in its effect has to leave nothing behind when it is stopped: one live subscription at a time, and
// each stop calls the remover. The effect's body is `watchDevice`, which takes everything it touches as an argument.
import { describe, expect, test } from 'vite-plus/test'
import type { Signals } from './device-signals'
import type { ProbeEnv } from './frame-probe'
import { watchDevice, type DeviceDeps } from './motion-provider'

const SIGNALS: Signals = { reduce: false, effectiveType: null, saveData: null, memoryGb: null, cores: null }

function fakeDeps() {
  const log = {
    subscribed: 0,
    removed: 0,
    live: 0,
    mostLive: 0,
    afterLoad: 0,
    afterLoadCancelled: 0,
    frames: 0,
    frameCancelled: 0,
  }
  const listeners = new Set<() => void>()
  let current: Signals = SIGNALS
  const probe: ProbeEnv = {
    nextFrame() {
      log.frames += 1
      return () => {
        log.frameCancelled += 1
      }
    },
    after: () => () => undefined,
    hidden: () => false,
    watchVisibility: () => () => undefined,
  }
  const deps: DeviceDeps = {
    readLive: () => current,
    onSignalsChange(callback) {
      log.subscribed += 1
      log.live += 1
      log.mostLive = Math.max(log.mostLive, log.live)
      listeners.add(callback)
      return () => {
        log.removed += 1
        log.live -= 1
        listeners.delete(callback)
      }
    },
    probe,
    afterLoad(callback) {
      log.afterLoad += 1
      callback()
      return () => {
        log.afterLoadCancelled += 1
      }
    },
  }
  return {
    deps,
    log,
    change(next: Signals) {
      current = next
      for (const listener of Array.from(listeners)) listener()
    },
  }
}

describe('the provider watches the device', () => {
  test('MG9 mounted twice under StrictMode, one subscription is live at a time and each unmount removes its own', () => {
    const world = fakeDeps()
    const seen: Signals[] = []
    const apply = { signals: (next: Signals) => seen.push(next), probe: () => undefined }
    const first = watchDevice(world.deps, apply)
    expect(world.log.live).toBe(1)
    first()
    expect(world.log.live).toBe(0)
    const second = watchDevice(world.deps, apply)
    expect(world.log.live).toBe(1)
    expect(world.log.mostLive).toBe(1)
    second()
    expect(world.log).toMatchObject({ subscribed: 2, removed: 2, live: 0 })
  })
  test('the signals are applied at once, and again at each change', () => {
    const world = fakeDeps()
    const seen: Signals[] = []
    const stop = watchDevice(world.deps, { signals: (next) => seen.push(next), probe: () => undefined })
    expect(seen).toEqual([SIGNALS])
    world.change({ ...SIGNALS, saveData: true })
    expect(seen).toEqual([SIGNALS, { ...SIGNALS, saveData: true }])
    stop()
    world.change({ ...SIGNALS, memoryGb: 1 })
    expect(seen).toHaveLength(2)
  })
  test('the probe starts once the page is loaded, and stopping before it ends cancels its frame', () => {
    const world = fakeDeps()
    const stop = watchDevice(world.deps, { signals: () => undefined, probe: () => undefined })
    expect(world.log.afterLoad).toBe(1)
    expect(world.log.frames).toBe(1)
    stop()
    expect(world.log).toMatchObject({ afterLoadCancelled: 1, frameCancelled: 1 })
  })
})

describe('the probe runs once, and not while the device asks for less motion', () => {
  test('a device that asks for less motion is not probed, and is probed from the moment it stops asking', () => {
    const world = fakeDeps()
    world.change({ ...SIGNALS, reduce: true })
    const stop = watchDevice(world.deps, { signals: () => undefined, probe: () => undefined })
    expect(world.log.frames).toBe(0)
    world.change({ ...SIGNALS, reduce: false })
    expect(world.log.frames).toBe(1)
    world.change({ ...SIGNALS, reduce: true })
    world.change({ ...SIGNALS, reduce: false })
    expect(world.log.frames).toBe(1)
    stop()
    expect(world.log.frameCancelled).toBe(1)
  })
})
