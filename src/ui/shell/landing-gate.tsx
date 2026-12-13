// src/ui/shell/landing-gate.tsx
// The gate of the opening page (ticket 59). It is in the first load and draws the dark plate, the brand chip, "Skip to the
// app" and the Motion button at once; the page itself is a lazy chunk that arrives after. The app is mounted under it,
// inert, so Start is ready when the page ends. The page is not a screen: it adds nothing to Back, changes no address, and holds no field and no work.
import {
  Component,
  createContext,
  lazy,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react'
import { MotionDialog } from '../motion/motion-dialog'
import { useMotionLevel } from '../motion/motion-provider'
import { arrive } from '../motion/moves'
import { footLabel } from '../motion/motion-words'
import { PocketMark } from '../guide/guide-icons'
import { BRAND_NAME, OPEN_LABEL, SKIP_LABEL, WELCOME_TITLE } from '../landing/landing-words'
import styles from './landing-gate.module.css'
import { gateState, type GateEvent } from './landing-gate-state'
import { focusAfterHandoff, focusVisibleSupported, type Input } from './handoff-focus'
import { useModalDialog } from './modal-dialog'

const Landing = lazy(() => import('../landing/landing'))

const OpenContext = createContext(false)

/** True until the opening page ends. The helper reads it and draws nothing while it is true. */
export function useLandingOpen(): boolean {
  return useContext(OpenContext)
}

/** A page that fails to load or to draw ends itself, and the person sees the app. No error is shown. */
class Failsafe extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }
  override componentDidCatch(): void {
    this.props.onFail()
  }
  override render(): ReactNode {
    return this.state.failed ? null : this.props.children
  }
}

export function LandingGate(props: { children: ReactNode }): ReactElement {
  const [state, send] = useReducer(gateState, 'open')
  const [late, setLate] = useState(false)
  const motion = useModalDialog()
  const { level } = useMotionLevel()
  const layer = useRef<HTMLDivElement>(null)
  const open = state === 'open'
  // What ended the page, the first event only. A film that ends by scrolling ends with the app already on view at full size.
  const endedBy = useRef<GateEvent | null>(null)
  const end = useCallback((event: GateEvent) => {
    endedBy.current ??= event
    send(event)
  }, [])
  // What the person last used while the page was open: the keyboard, or anything else (a pointer, the wheel, a touch). The ring round
  // the app's heading shows after a handoff only when it was the keyboard.
  const lastInput = useRef<Input>('pointer')
  useEffect(() => {
    if (!open) return undefined
    const key = (): void => {
      lastInput.current = 'keyboard'
    }
    const other = (): void => {
      lastInput.current = 'pointer'
    }
    addEventListener('keydown', key, { capture: true, passive: true })
    const others = ['pointerdown', 'wheel', 'touchstart'] as const
    for (const name of others) addEventListener(name, other, { capture: true, passive: true })
    return () => {
      removeEventListener('keydown', key, { capture: true })
      for (const name of others) removeEventListener(name, other, { capture: true })
    }
  }, [open])
  const skip = useCallback(() => end('skip'), [end])
  const finish = useCallback(() => end('finish'), [end])
  const failed = useCallback(() => end('chunk-failed'), [end])

  // The shell sets the title only when its own title changes, so the gate saves it, writes the welcome title, and puts the
  // saved one back when the page ends.
  useEffect(() => {
    if (!open) return undefined
    const saved = document.title
    document.title = WELCOME_TITLE
    return () => {
      document.title = saved
    }
  }, [open])

  // When the page ends, the app arrives (ticket 62, stage 3): it was mounted under the page, so a mount rule has run where nobody
  // could see it, and the page's exit is what starts the arrival. It is laid down before the first paint of the app, so there is no
  // frame of the finished screen. Nothing waits on it: focus and the scroll below are as they were. When the film ended by scrolling
  // the app was already on view, so it does not arrive again.
  useLayoutEffect(() => {
    if (!open && layer.current !== null) arrive(layer.current, endedBy.current === 'finish')
  }, [open])

  // When the page ends, the app starts at its top and Start's heading takes focus, as the shell does on a screen change.
  useEffect(() => {
    if (open) return
    document.documentElement.scrollTop = 0
    const heading = document.querySelector('main h1')
    if (heading instanceof HTMLElement) {
      focusAfterHandoff(heading, lastInput.current, focusVisibleSupported(document.createElement('div')))
    }
  }, [open])

  return (
    <OpenContext value={open}>
      <div
        ref={layer}
        className={open ? styles.appLayer : undefined}
        inert={open}
        aria-hidden={open ? true : undefined}
        data-app-layer={open ? '' : undefined}
      >
        {props.children}
      </div>
      {open ? (
        <div className={styles.landing} data-landing-open="">
          <div className={styles.brandRow} data-landing-brand="">
            <span className={styles.brand}>
              <PocketMark className={styles.logo} />
              {BRAND_NAME}
            </span>
          </div>
          <div className={styles.chrome} data-landing-chrome="">
            <button type="button" className={`${styles.pill} ${late ? styles.skipOpen : ''}`} onClick={skip}>
              {late ? OPEN_LABEL : SKIP_LABEL}
              <span className={styles.arrow} aria-hidden="true" />
            </button>
            <button type="button" className={styles.pill} onClick={motion.show}>
              {footLabel(level)}
            </button>
          </div>
          <Failsafe onFail={failed}>
            <Suspense fallback={null}>
              <Landing onLate={setLate} onFinish={finish} />
            </Suspense>
          </Failsafe>
          <MotionDialog open={motion.open} dialogRef={motion.dialogRef} onClose={motion.onClose} />
        </div>
      ) : null}
    </OpenContext>
  )
}
