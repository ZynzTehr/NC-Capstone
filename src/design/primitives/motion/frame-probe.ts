// src/design/primitives/motion/frame-probe.ts
// The frame-rate probe (ticket 62, decision 6): how long a frame takes on this page, measured with requestAnimationFrame.
// It animates nothing and draws nothing, reads no other signal, and leaves no callback running. The frame source, the timer
// and the visibility of the tab are handed in, so a test runs it on a fake clock.
import { SLOW_FRAME_MS } from './motion-level'

const nothing = (): void => undefined

/** The coordinator's first guesses (ticket 62, decision 6): one constant each. */
const DROPPED_GAPS = 3
const MOST_GAPS = 45
const LEAST_GAPS = 15
const RUN_MS = 900
const SECOND_RUN_AFTER_MS = 2000

/** What the probe touches. Each function that starts something returns the function that stops it. */
export type ProbeEnv = {
  /** Asks for the next frame. The callback gets that frame's time in milliseconds. */
  nextFrame: (callback: (time: number) => void) => () => void
  /** Calls back once, after `ms` milliseconds. */
  after: (callback: () => void, ms: number) => () => void
  hidden: () => boolean
  /** Calls back each time the tab is shown or hidden. */
  watchVisibility: (callback: () => void) => () => void
}

/** The median gap between frames, in milliseconds, from the times of consecutive frames. The first gaps are start-up frames and
 *  are dropped, and no more than 45 are used. Fewer than 15 usable gaps is no median: null (a run that lasted its time with
 *  so few gaps is read by `measure` as slow instead). */
export function medianGap(times: readonly number[]): number | null {
  const gaps: number[] = []
  for (let index = 1; index < times.length; index += 1) {
    const gap = (times[index] ?? 0) - (times[index - 1] ?? 0)
    if (Number.isFinite(gap)) gaps.push(gap)
  }
  const used = gaps.slice(DROPPED_GAPS, DROPPED_GAPS + MOST_GAPS).toSorted((a, b) => a - b)
  if (used.length < LEAST_GAPS) return null
  const middle = Math.floor(used.length / 2)
  return used.length % 2 === 1 ? (used[middle] ?? null) : ((used[middle - 1] ?? 0) + (used[middle] ?? 0)) / 2
}

type Outcome = { kind: 'median'; ms: number | null } | { kind: 'hidden' }

/** One run: frames until 48 gaps or 900 ms, or until the tab is hidden, whichever comes first. The tab is shown when it starts.
 *  Returns its stop. */
function measure(env: ProbeEnv, done: (outcome: Outcome) => void): () => void {
  const times: number[] = []
  let stopFrame = nothing
  let over = false
  const stopWatching = env.watchVisibility(() => {
    if (env.hidden()) finish({ kind: 'hidden' })
  })
  function finish(outcome: Outcome): void {
    if (over) return
    over = true
    stopFrame()
    stopWatching()
    done(outcome)
  }
  const onFrame = (time: number): void => {
    if (over) return
    if (env.hidden()) {
      finish({ kind: 'hidden' })
      return
    }
    times.push(time)
    const first = times[0] ?? time
    if (times.length > DROPPED_GAPS + MOST_GAPS || time - first >= RUN_MS) {
      // A run that lasted its time with too few gaps for a median drew too few frames: that is the slowest kind of page, so its
      // gap is the run's time over its gaps (the coordinator's ruling of 2026-12-08, MF4), not no result.
      const gaps = times.length - 1
      finish({ kind: 'median', ms: medianGap(times) ?? (gaps > 0 ? (time - first) / gaps : null) })
      return
    }
    stopFrame = env.nextFrame(onFrame)
  }
  stopFrame = env.nextFrame(onFrame)
  return () => {
    over = true
    stopFrame()
    stopWatching()
  }
}

/** The whole probe. One run; if its median is over the slow limit, a second run 2 s later, because the page's own loading drops
 *  frames, and the lower median counts. A run on a tab that is hidden is discarded and tried once more when the tab is shown; a
 *  second hide is no result for that run, so a first median that was measured still counts. `onResult` is called once, with the median or null, and never after the returned stop. Nothing
 *  stays pending after the result or the stop. */
export function runProbe(env: ProbeEnv, onResult: (median: number | null) => void): () => void {
  let stopCurrent = nothing
  let stopped = false
  let retried = false
  const finish = (median: number | null): void => {
    if (stopped) return
    stopped = true
    stopCurrent()
    onResult(median)
  }
  /** A run that met a hidden tab: tried once more when the tab is shown, and no result the second time. A run with no result is
   *  handed to its own continuation, so a second run that ends this way leaves the first run's median standing. */
  const discard = (next: (median: number | null) => void): void => {
    if (stopped) return
    if (retried) {
      next(null)
      return
    }
    retried = true
    stopCurrent = env.watchVisibility(() => {
      if (env.hidden()) return
      stopCurrent()
      run(next)
    })
  }
  const run = (next: (median: number | null) => void): void => {
    if (env.hidden()) {
      discard(next)
      return
    }
    stopCurrent = measure(env, (outcome) => {
      if (stopped) return
      if (outcome.kind === 'median') next(outcome.ms)
      else discard(next)
    })
  }
  run((first) => {
    if (first === null || first <= SLOW_FRAME_MS) {
      finish(first)
      return
    }
    stopCurrent = env.after(() => {
      run((second) => finish(second === null ? first : Math.min(first, second)))
    }, SECOND_RUN_AFTER_MS)
  })
  return () => {
    stopped = true
    stopCurrent()
  }
}
