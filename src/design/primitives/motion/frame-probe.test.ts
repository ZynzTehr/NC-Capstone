// src/design/primitives/motion/frame-probe.test.ts
// Unit suite frame-probe: rows MF1 to MF8 (ticket 62, stage 2), with a fake clock, a fake requestAnimationFrame and a fake
// visibility source. The probe measures the gaps between frames and animates nothing.
import { describe, expect, test } from 'vite-plus/test'
import { medianGap, runProbe, type ProbeEnv } from './frame-probe'
import { chooseLevel, type Inputs } from './motion-level'

/** A page that is shown or hidden, one frame request at a time, and timers on the same clock as the frames. Asking for a
 *  second frame while one is pending is a failure: exactly one run is live. */
function fakePage() {
  let now = 0
  let hidden = false
  let frame: ((time: number) => void) | null = null
  let nextTimer = 1
  const timers = new Map<number, { at: number; callback: () => void }>()
  const watchers = new Set<() => void>()
  const env: ProbeEnv = {
    nextFrame(callback) {
      if (frame !== null) throw new Error('two frames are pending')
      frame = callback
      return () => {
        if (frame === callback) frame = null
      }
    },
    after(callback, ms) {
      const id = nextTimer
      nextTimer += 1
      timers.set(id, { at: now + ms, callback })
      return () => {
        timers.delete(id)
      }
    },
    hidden: () => hidden,
    watchVisibility(callback) {
      watchers.add(callback)
      return () => {
        watchers.delete(callback)
      }
    },
  }
  const page = {
    env,
    /** Delivers `count` frames `gap` ms apart, stopping early if no frame is wanted. Returns how many were delivered. */
    frames(count: number, gap: number): number {
      let delivered = 0
      while (delivered < count && frame !== null) {
        const callback = frame
        frame = null
        now += gap
        callback(now)
        delivered += 1
      }
      return delivered
    },
    /** Lets time pass and runs the timers that fall due. */
    elapse(ms: number): void {
      now += ms
      for (const [id, timer] of Array.from(timers)) {
        if (timer.at <= now) {
          timers.delete(id)
          timer.callback()
        }
      }
    },
    hide(): void {
      hidden = true
      for (const watcher of Array.from(watchers)) watcher()
    },
    show(): void {
      hidden = false
      for (const watcher of Array.from(watchers)) watcher()
    },
    pending: () => ({ frames: frame === null ? 0 : 1, timers: timers.size, watchers: watchers.size }),
  }
  return page
}

/** Runs a probe on a fake page and returns what it handed back. */
function probe(page: ReturnType<typeof fakePage>) {
  const results: (number | null)[] = []
  const stop = runProbe(page.env, (median) => results.push(median))
  return { results, stop }
}

const steady = (count: number, gap: number, start = 0): number[] =>
  Array.from({ length: count }, (_, index) => start + index * gap)

describe('the median gap', () => {
  test('MF1 48 frames 16.7 ms apart have a median of 16.7', () => {
    expect(medianGap(steady(48, 16.7))).toBeCloseTo(16.7, 5)
  })
  test('MF2 the first 3 gaps are start-up frames and are dropped', () => {
    const stamps = [0, 200, 400, 600, ...steady(45, 16.7, 600 + 16.7)]
    expect(medianGap(stamps)).toBeCloseTo(16.7, 5)
  })
  test('MF3 an outlier does not count: 45 gaps of 16.7 with 4 of 120 have a median of 16.7', () => {
    const gaps = [
      ...Array.from({ length: 3 }, () => 16.7),
      ...Array.from({ length: 41 }, () => 16.7),
      120,
      120,
      120,
      120,
    ]
    const stamps = gaps.reduce<number[]>((all, gap) => [...all, (all.at(-1) ?? 0) + gap], [0])
    expect(medianGap(stamps)).toBeCloseTo(16.7, 5)
  })
  test('MF4 fewer than 15 usable gaps is no result, and 15 is a median', () => {
    expect(medianGap(steady(3 + 14 + 1, 50))).toBeNull()
    expect(medianGap(steady(3 + 15 + 1, 50))).toBeCloseTo(50, 5)
    expect(medianGap([])).toBeNull()
    expect(medianGap([5])).toBeNull()
  })
  test('the median of an even number of gaps is the mean of the middle two', () => {
    const gaps = [10, 10, 10, ...Array.from({ length: 16 }, (_, index) => (index < 8 ? 10 : 30))]
    const stamps = gaps.reduce<number[]>((all, gap) => [...all, (all.at(-1) ?? 0) + gap], [0])
    expect(medianGap(stamps)).toBeCloseTo(20, 5)
  })
})

describe('a probe run', () => {
  test('MF1 a steady page gives its median once, and leaves nothing pending', () => {
    const page = fakePage()
    const { results } = probe(page)
    page.frames(200, 16.7)
    expect(results).toHaveLength(1)
    expect(results[0]).toBeCloseTo(16.7, 5)
    expect(page.pending()).toEqual({ frames: 0, timers: 0, watchers: 0 })
  })
  test('MF4 a run ends at 900 ms: with 15 usable gaps it is their median, and with fewer the page drew too few frames, so its gap is the time of the run over its gaps', () => {
    // The coordinator's ruling of 2026-12-08: the slowest pages are the ones that cannot fill a run, so a run that lasts its
    // 900 ms with too few gaps is read as slow (its mean gap), not as no result. A run cut short by a hidden tab is still none.
    const few = fakePage()
    const a = probe(few)
    few.frames(500, 53)
    few.elapse(2000)
    few.frames(500, 53)
    expect(a.results).toHaveLength(1)
    expect(a.results[0]).toBeCloseTo(53, 5)
    const crawl = fakePage()
    const c = probe(crawl)
    crawl.frames(500, 300)
    crawl.elapse(2000)
    crawl.frames(500, 300)
    expect(c.results).toHaveLength(1)
    expect(c.results[0]).toBeCloseTo(300, 5)
    expect(crawl.pending()).toEqual({ frames: 0, timers: 0, watchers: 0 })
    const enough = fakePage()
    const b = probe(enough)
    enough.frames(500, 50)
    // 50 ms is over the slow limit, so there is a second run 2 s later; both read 50.
    enough.elapse(2000)
    enough.frames(500, 50)
    expect(b.results).toHaveLength(1)
    expect(b.results[0]).toBeCloseTo(50, 5)
    expect(few.pending()).toEqual({ frames: 0, timers: 0, watchers: 0 })
  })
  test('MF5 a tab hidden at frame 10 discards the run, and it is tried once more when the tab is shown', () => {
    const page = fakePage()
    const { results } = probe(page)
    page.frames(9, 16.7)
    page.hide()
    expect(results).toEqual([])
    expect(page.pending().frames).toBe(0)
    page.show()
    expect(page.pending().frames).toBe(1)
    page.frames(200, 16.7)
    expect(results).toHaveLength(1)
    expect(results[0]).toBeCloseTo(16.7, 5)
  })
  test('MF5 a second hide gives no result', () => {
    const page = fakePage()
    const { results } = probe(page)
    page.frames(9, 16.7)
    page.hide()
    page.show()
    page.frames(5, 16.7)
    page.hide()
    expect(results).toEqual([null])
    page.show()
    expect(page.pending()).toEqual({ frames: 0, timers: 0, watchers: 0 })
  })
  test('MF5 a page loaded in a hidden tab waits to be shown', () => {
    const page = fakePage()
    page.hide()
    const { results } = probe(page)
    expect(page.pending().frames).toBe(0)
    page.show()
    page.frames(200, 16.7)
    expect(results).toHaveLength(1)
  })
  test('MF5 a hide in the second run, after a retry, keeps the first median', () => {
    const page = fakePage()
    page.hide()
    const { results } = probe(page)
    page.show()
    page.frames(200, 40)
    expect(results).toEqual([])
    page.elapse(2000)
    page.frames(5, 40)
    page.hide()
    expect(results).toHaveLength(1)
    expect(results[0]).toBeCloseTo(40, 5)
    page.show()
    expect(page.pending()).toEqual({ frames: 0, timers: 0, watchers: 0 })
  })
  test('MF5 a second run that starts in a hidden tab, after a retry, keeps the first median', () => {
    const page = fakePage()
    page.hide()
    const { results } = probe(page)
    page.show()
    page.frames(200, 40)
    page.hide()
    page.elapse(2000)
    expect(results).toHaveLength(1)
    expect(results[0]).toBeCloseTo(40, 5)
    expect(page.pending()).toEqual({ frames: 0, timers: 0, watchers: 0 })
  })
  test('MF6 a first median of 22 or less is the only probe', () => {
    const page = fakePage()
    const { results } = probe(page)
    page.frames(200, 22)
    expect(results).toHaveLength(1)
    expect(page.pending().timers).toBe(0)
    page.elapse(10_000)
    expect(page.pending().frames).toBe(0)
  })
  test('MF6 a slow first median is probed again 2 s later, and the lower median counts', () => {
    const page = fakePage()
    const { results } = probe(page)
    page.frames(200, 40)
    expect(results).toEqual([])
    expect(page.pending()).toMatchObject({ frames: 0, timers: 1 })
    page.elapse(1999)
    expect(page.pending().frames).toBe(0)
    page.elapse(1)
    expect(page.pending().frames).toBe(1)
    page.frames(200, 18)
    expect(results).toHaveLength(1)
    expect(results[0]).toBeCloseTo(18, 5)
    expect(page.pending()).toEqual({ frames: 0, timers: 0, watchers: 0 })
  })
  test('MF6 a second run that is slower, or has no result, leaves the first median', () => {
    const slower = fakePage()
    const a = probe(slower)
    slower.frames(200, 40)
    slower.elapse(2000)
    slower.frames(200, 60)
    expect(a.results).toHaveLength(1)
    expect(a.results[0]).toBeCloseTo(40, 5)
    const none = fakePage()
    const b = probe(none)
    none.frames(200, 40)
    none.elapse(2000)
    none.frames(500, 53)
    expect(b.results).toHaveLength(1)
    expect(b.results[0]).toBeCloseTo(40, 5)
  })
  test('MF7 stopping at any point leaves no frame, timer or listener pending', () => {
    for (const stage of ['before the first frame', 'mid-run', 'between the runs', 'mid second run'] as const) {
      const page = fakePage()
      const { stop, results } = probe(page)
      if (stage !== 'before the first frame') page.frames(10, 40)
      if (stage === 'between the runs' || stage === 'mid second run') {
        page.frames(200, 40)
        if (stage === 'mid second run') {
          page.elapse(2000)
          page.frames(10, 40)
        }
      }
      stop()
      expect(page.pending(), stage).toEqual({ frames: 0, timers: 0, watchers: 0 })
      page.frames(100, 40)
      page.elapse(10_000)
      expect(results, stage).toEqual([])
    }
  })
  test('MF7 a mount, an unmount and a second mount (StrictMode) leave one live run', () => {
    const page = fakePage()
    const first = probe(page)
    first.stop()
    const second = probe(page)
    page.frames(200, 16.7)
    expect(first.results).toEqual([])
    expect(second.results).toHaveLength(1)
    expect(page.pending()).toEqual({ frames: 0, timers: 0, watchers: 0 })
  })
  test('MF8 a 30 frames-a-second cap reads 33.3 ms, which the level makes Light', () => {
    const page = fakePage()
    const { results } = probe(page)
    page.frames(200, 1000 / 30)
    page.elapse(2000)
    page.frames(200, 1000 / 30)
    expect(results).toHaveLength(1)
    const quiet: Inputs = {
      reduce: false,
      choice: 'auto',
      saveData: null,
      effectiveType: null,
      memoryGb: null,
      cores: null,
      probeMs: results[0] ?? null,
    }
    expect(results[0]).toBeCloseTo(33.3, 1)
    expect(chooseLevel(quiet)).toEqual({ level: 'light', reason: 'probe-slow' })
  })
})
