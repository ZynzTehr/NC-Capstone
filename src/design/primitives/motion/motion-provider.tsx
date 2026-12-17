// src/design/primitives/motion/motion-provider.tsx
// The motion level for the whole page (ticket 62). It holds the person's choice in memory only (a reload puts it back to
// Automatic), reads the device's signals and the frame probe through src/ui/motion/ only, and puts the level on the page's
// root element as `data-motion`, which every motion rule in the stylesheets is written under. It reads no browser global of
// its own for them, and stores nothing: what a screen gets from here is the level and the id of its reason.
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react'
import { onSignalsChange, readLive, sameSignals, type Signals } from './device-signals'
import { runProbe, type ProbeEnv } from './frame-probe'
import { allowsHeavy, chooseLevel, type Inputs, type MotionChoice, type MotionLevel, type Reason } from './motion-level'

/** What a screen or a feature may know about motion, and no raw hint. A feature that wants to fetch a moving picture reads
 *  `heavyAllowed` and nothing else. The landing page reads `level`. */
export type MotionValue = {
  level: MotionLevel
  reason: Reason
  choice: MotionChoice
  setChoice: (choice: MotionChoice) => void
  reduceOn: boolean
  heavyAllowed: boolean
}

const MotionContext = createContext<MotionValue | null>(null)

/** The motion level in force, the person's choice and the setter. Throws outside the provider, like the shell's hooks. */
export function useMotionLevel(): MotionValue {
  const value = useContext(MotionContext)
  if (value === null) throw new Error('MotionProvider is missing')
  return value
}

const nothing = (): void => undefined

/** The probe starts this long after the page has loaded, so the page's own start-up is not what it measures. */
const SETTLE_MS = 400

/** Everything the provider's effect touches, so a test can stand in for it. */
export type DeviceDeps = {
  readLive: () => Signals
  onSignalsChange: (callback: () => void) => () => void
  probe: ProbeEnv
  /** Calls back once the page has loaded and settled. Returns the function that cancels it. */
  afterLoad: (callback: () => void) => () => void
}

/** What a reading changes in the provider: the signals, and the probe's median gap (null: no result). */
export type DeviceSink = { signals: (next: Signals) => void; probe: (median: number | null) => void }

/** Watches the device for as long as the provider is mounted: the signals once now and at each change, and the probe once the
 *  page has loaded. The probe runs once, and not while the device asks for less motion, because the level is Still then whatever
 *  it reads: it starts when the page has loaded and the setting is off, now or later. Returns the function that stops all of it,
 *  so mounting twice (StrictMode) leaves one watcher. */
export function watchDevice(deps: DeviceDeps, sink: DeviceSink): () => void {
  let latest = deps.readLive()
  let loaded = false
  let probing = false
  let stopProbe = nothing
  const startProbe = (): void => {
    if (!loaded || probing || latest.reduce) return
    probing = true
    stopProbe = runProbe(deps.probe, sink.probe)
  }
  const stopSignals = deps.onSignalsChange(() => {
    latest = deps.readLive()
    sink.signals(latest)
    startProbe()
  })
  // A change between the first render and now is not missed.
  sink.signals(latest)
  const cancelWait = deps.afterLoad(() => {
    loaded = true
    startProbe()
  })
  return () => {
    stopSignals()
    cancelWait()
    stopProbe()
  }
}

const liveProbe: ProbeEnv = {
  nextFrame(callback) {
    const id = requestAnimationFrame(callback)
    return () => cancelAnimationFrame(id)
  },
  after(callback, ms) {
    const id = setTimeout(callback, ms)
    return () => clearTimeout(id)
  },
  hidden: () => document.visibilityState === 'hidden',
  watchVisibility(callback) {
    document.addEventListener('visibilitychange', callback)
    return () => document.removeEventListener('visibilitychange', callback)
  },
}

/** Waits for the page's load event (or takes it as past), then for a short settle. */
function afterLoad(callback: () => void): () => void {
  let cancelSettle = nothing
  const settle = (): void => {
    const id = setTimeout(callback, SETTLE_MS)
    cancelSettle = () => clearTimeout(id)
  }
  if (document.readyState === 'complete') {
    settle()
    return () => cancelSettle()
  }
  const onLoad = (): void => {
    removeEventListener('load', onLoad)
    settle()
  }
  addEventListener('load', onLoad)
  return () => {
    removeEventListener('load', onLoad)
    cancelSettle()
  }
}

const liveDeps: DeviceDeps = { readLive, onSignalsChange, probe: liveProbe, afterLoad }

/** Jumps every running animation of the page to its end. A change of level calls this, so a screen already in view is
 *  not faded or inked in a second time by the new level's rules. A running animation is left at its end state. */
function finishAnimations(): void {
  // The new level's rules are applied first, so a transition the change itself starts is in the list and is finished too
  // (WebKit could start one after the loop, about 1 run in 40 of MB19, before this).
  void document.documentElement.getBoundingClientRect()
  for (const animation of document.getAnimations()) {
    try {
      animation.finish()
    } catch {
      // An animation with no end cannot be finished, and there is nothing to replay in it.
    }
  }
}

export function MotionProvider(props: { children: ReactNode }): ReactElement {
  const [choice, setChoice] = useState<MotionChoice>('auto')
  // The static signals are read before the first render, so the first screen is already at the right level.
  const [signals, setSignals] = useState<Signals>(readLive)
  const [probeMs, setProbeMs] = useState<number | null>(null)
  useEffect(
    () =>
      watchDevice(liveDeps, {
        signals: (next) => setSignals((now) => (sameSignals(now, next) ? now : next)),
        probe: setProbeMs,
      }),
    [],
  )
  const value = useMemo<MotionValue>(() => {
    const inputs: Inputs = {
      reduce: signals.reduce,
      choice,
      saveData: signals.saveData,
      effectiveType: signals.effectiveType,
      memoryGb: signals.memoryGb,
      cores: signals.cores,
      probeMs,
    }
    const { level, reason } = chooseLevel(inputs)
    return { level, reason, choice, setChoice, reduceOn: signals.reduce, heavyAllowed: allowsHeavy(level, inputs) }
  }, [signals, probeMs, choice])
  const { level } = value
  const applied = useRef<MotionLevel | null>(null)
  useLayoutEffect(() => {
    document.documentElement.dataset['motion'] = level
    if (applied.current !== null && applied.current !== level) finishAnimations()
    applied.current = level
  }, [level])
  useEffect(() => {
    if (typeof matchMedia !== 'function') return undefined
    const mq = matchMedia('print')
    const onPrint = (): void => {
      if (mq.matches) finishAnimations()
    }
    mq.addEventListener('change', onPrint)
    addEventListener('beforeprint', finishAnimations)
    return () => {
      mq.removeEventListener('change', onPrint)
      removeEventListener('beforeprint', finishAnimations)
    }
  }, [])
  return <MotionContext value={value}>{props.children}</MotionContext>
}
