// src/ui/landing/landing.tsx
// The still chunk of the opening page (ticket 59): the main region, the three acts as stacked screens, the plates drawn in
// CSS, and the window onto Start drawn in code. This stacked page is every level's page: at Full the motion chunk (stage B)
// lifts the same markup into a scrolled film, and if that chunk is slow or fails the stacked page is still a whole page. It
// holds no field and reads no work. The words are in landing-words.ts, the level in landing-level.ts. The gate, which is in
// the first load, owns Skip.
import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { useMotionLevel } from '../motion/motion-provider'
import { FOOD_DOOR_LINES } from '../screens/start/door-picture'
import { startEntries } from '../screens/start/start-entries'
import { DEMONSTRATION_LINE } from '../shell/demonstration-line'
import gate from '../shell/landing-gate.module.css'
import { landingLevel, lowerOnly, type LandingLevel } from './landing-level'
import styles from './landing.module.css'
import {
  BRAND_NAME,
  COME_IN,
  DAY_ONE,
  DOOR_SHUTS,
  FIRST_LINE,
  FREE,
  LIBRARY_LINE,
  NO_SIGN_UP,
  REGION_NAME,
  START_HEADING,
  START_PURPOSE,
  STILLS_ONLY,
} from './landing-words'

/** The film: GSAP, ScrollTrigger and the pinned stage, in a chunk of their own that only the Full level loads. */
const Motion = lazy(() => import('./landing-motion'))

/** A film that fails to load or to draw leaves the stacked page as it is. */
class Quiet extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }
  override render(): ReactNode {
    return this.state.failed ? null : this.props.children
  }
}

/** The steel door at dusk with a hairline of cold light at its edge, for the eye alone. */
function DoorArt(): ReactElement {
  return (
    <div className={`${styles.art} ${styles.doorArt}`} aria-hidden="true" data-part="art">
      <span className={styles.doorFrame}>
        <span className={styles.leaf} />
        <span className={styles.handle} />
        <span className={styles.slit} />
      </span>
      <span className={styles.spill} />
    </div>
  )
}

/** The library doors opening on a reading room: shelves, three public computers and green lamps. */
function RoomArt(): ReactElement {
  return (
    <div className={`${styles.art} ${styles.roomArt}`} aria-hidden="true" data-part="art">
      <span className={styles.arch}>
        <span className={styles.backWindow} />
        <span className={`${styles.shelf} ${styles.shelfLeft}`} />
        <span className={`${styles.shelf} ${styles.shelfRight}`} />
        <span className={styles.table} />
        <span className={`${styles.monitor} ${styles.monitorOne}`} />
        <span className={`${styles.monitor} ${styles.monitorTwo}`} />
        <span className={`${styles.monitor} ${styles.monitorThree}`} />
        <span className={`${styles.lamp} ${styles.lampOne}`} />
        <span className={`${styles.lamp} ${styles.lampTwo}`} />
        <span className={styles.floor} />
        <span className={`${styles.leafOpen} ${styles.leafOpenLeft}`} data-part="leaf" />
        <span className={`${styles.leafOpen} ${styles.leafOpenRight}`} data-part="leaf" />
      </span>
    </div>
  )
}

/** Start, drawn in code: its heading and its two doors with their own words. No figure and no calendar is drawn. For the
 *  eye alone. */
function WindowDrawing(): ReactElement {
  const money = startEntries.find((entry) => entry.id === 'money')
  const food = startEntries.find((entry) => entry.id === 'food')
  return (
    <div className={styles.window} aria-hidden="true" data-part="window">
      <div className={styles.windowBar}>{BRAND_NAME}</div>
      <div className={styles.windowBody}>
        <div className={styles.startHeading}>{START_HEADING}</div>
        <p className={styles.startPurpose}>{START_PURPOSE}</p>
        <div className={styles.cards}>
          <div className={`${styles.card} ${styles.cardMoney}`}>
            <span className={styles.cardTitle}>{money?.label}</span>
            <span className={styles.cardNote}>{money?.description}</span>
          </div>
          <div className={styles.card}>
            <span className={styles.cardTitle}>{food?.label}</span>
            <span className={styles.cardNote}>{food?.description}</span>
            <span className={styles.route}>
              <span className={styles.stop}>
                <span className={styles.dot}>1</span>
                {FOOD_DOOR_LINES[0]}
              </span>
              <span className={styles.stop}>
                <span className={styles.dot}>2</span>
                {FOOD_DOOR_LINES[1]}
              </span>
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

/** The demonstration notice, at the foot of every act. */
function Foot(): ReactElement {
  return (
    <p className={styles.foot} data-part="foot">
      {DEMONSTRATION_LINE}
    </p>
  )
}

export default function Landing(props: { onLate: (late: boolean) => void; onFinish: () => void }): ReactElement {
  const { onLate, onFinish } = props
  const { level: motion, heavyAllowed } = useMotionLevel()
  const [stillsOnly, setStillsOnly] = useState(false)
  // Within a visit the level only goes down, so the lowest one seen is the one kept.
  const next = landingLevel({ motion, heavyAllowed, stillsOnly })
  const [kept, setKept] = useState<LandingLevel>(next)
  const level = lowerOnly(kept, next)
  if (level !== kept) setKept(level)

  const root = useRef<HTMLElement | null>(null)
  const stage = useRef<HTMLDivElement | null>(null)
  const acts = useRef<(HTMLElement | null)[]>([])
  // True while the motion chunk's film is lifting this page into a scrolled stage.
  const [film, setFilm] = useState(false)
  // The motion chunk is asked for once the first act is on screen, and only at Full.
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (level !== 'full') return undefined
    const frame = requestAnimationFrame(() => setArmed(true))
    return () => cancelAnimationFrame(frame)
  }, [level])
  // The act in view: the film reports it while it runs, and the observer below while the stacked page shows. "Stills only" keeps
  // that act in view, and the film, when it starts late, starts at it.
  const seen = useRef(0)
  const pressed = useRef(false)
  const stillsFocused = useRef(false)
  // True once a hand has moved the page (wheel, touch, key or the scroll bar) before the film began. A scroll that a reload
  // restored is not that, and the film opens at its start then, as it always has.
  const moved = useRef(false)
  const reportAct = useCallback((index: number) => {
    seen.current = index
  }, [])
  const startAt = useCallback(() => (moved.current ? seen.current : 0), [])
  const press = useCallback(() => {
    pressed.current = true
    setStillsOnly(true)
  }, [])
  // "Stills only" sits in the gate's row of buttons, after Skip and the Motion button, so that is the Tab order.
  const [row] = useState(() => document.querySelector('[data-landing-open] > [data-landing-chrome]'))

  // When "Stills only" goes (pressed, or the level fell for another reason while it had focus), focus goes to the heading of the
  // act in view, not to the body, so a keyboard user keeps their place.
  const before = useRef(level)
  useLayoutEffect(() => {
    const was = before.current
    before.current = level
    if (was !== 'full' || level === 'full') return
    if (pressed.current || stillsFocused.current) {
      acts.current[seen.current]?.querySelector<HTMLElement>('h1, h2')?.focus({ preventScroll: true })
    }
    pressed.current = false
    stillsFocused.current = false
  }, [level])

  // When the film goes (a press, a lower level, a device that asks for less motion, or a window too small for an act) the stacked
  // page comes back, and the act that was in view stays in view.
  const ran = useRef(false)
  useLayoutEffect(() => {
    if (film) {
      ran.current = true
      return
    }
    if (!ran.current) return
    ran.current = false
    acts.current[seen.current]?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [film])

  // Until the film starts a hand may move the stacked page, which the film then starts from.
  useEffect(() => {
    if (level !== 'full' || film) return undefined
    const mark = (): void => {
      moved.current = true
    }
    const events = ['wheel', 'touchmove', 'keydown', 'pointerdown'] as const
    for (const name of events) addEventListener(name, mark, { passive: true })
    return () => {
      for (const name of events) removeEventListener(name, mark)
    }
  }, [level, film])

  // An act that comes into view is marked seen, which is what the Light level's fade reads. The third act, once half of it
  // (or half the window) is in view, turns Skip into "Open the app". While the film runs the acts lie on one stage, so the
  // film says when the button changes.
  useEffect(() => {
    if (film) return undefined
    const [, , third] = acts.current
    const marks = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) entry.target.setAttribute('data-seen', '')
          const half = entry.rootBounds === null ? 0 : entry.rootBounds.height / 2
          const mostly = entry.intersectionRatio >= 0.5 || (half > 0 && entry.intersectionRect.height >= half)
          const index = acts.current.findIndex((act) => act === entry.target)
          if (mostly && index >= 0) seen.current = index
          if (entry.target === third) onLate(mostly)
        }
      },
      { threshold: Array.from({ length: 21 }, (_, index) => index / 20) },
    )
    for (const act of acts.current) if (act !== null) marks.observe(act)
    return () => marks.disconnect()
  }, [onLate, film])
  const place = (index: number) => (element: HTMLElement | null) => {
    acts.current[index] = element
  }

  return (
    <main ref={root} className={styles.root} data-level={level} aria-label={REGION_NAME}>
      <div ref={stage} className={styles.stage}>
        <section ref={place(0)} className={`${styles.act} ${styles.one}`} data-act="1">
          <div className={styles.text} data-part="text">
            <h1 className={styles.poster} tabIndex={-1}>
              {DOOR_SHUTS}
            </h1>
            <p className={styles.sub}>{FIRST_LINE}</p>
          </div>
          <DoorArt />
          <Foot />
        </section>
        <section ref={place(1)} className={`${styles.act} ${styles.two}`} data-act="2">
          <div className={styles.text} data-part="text">
            <h2 className={styles.poster} tabIndex={-1}>
              {FREE}
            </h2>
            <h3 className={styles.posterSmall}>{NO_SIGN_UP}</h3>
            <p className={styles.sub}>{LIBRARY_LINE}</p>
          </div>
          <RoomArt />
          <Foot />
        </section>
        <section ref={place(2)} className={`${styles.act} ${styles.three}`} data-act="3">
          <div className={styles.text} data-part="text">
            <h2 className={styles.poster} tabIndex={-1}>
              {COME_IN}
            </h2>
            <p className={styles.sub}>{DAY_ONE}</p>
          </div>
          <WindowDrawing />
          <Foot />
        </section>
      </div>
      {level === 'full' && armed ? (
        <Quiet>
          <Suspense fallback={null}>
            <Motion
              root={root}
              stage={stage}
              startAt={startAt}
              onFilm={setFilm}
              onLate={onLate}
              onAct={reportAct}
              onFinish={onFinish}
            />
          </Suspense>
        </Quiet>
      ) : null}
      {level === 'full' && row !== null
        ? createPortal(
            <button
              type="button"
              className={gate.pill}
              onClick={press}
              onFocus={() => {
                stillsFocused.current = true
              }}
              onBlur={(event) => {
                // A button that is leaving the page loses its focus without a person moving it.
                if (event.currentTarget.isConnected) stillsFocused.current = false
              }}
            >
              {STILLS_ONLY}
            </button>,
            row,
          )
        : null}
    </main>
  )
}
