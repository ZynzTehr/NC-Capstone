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
import { creditDoorPicture } from '../screens/start/door-picture'
import { startEntries } from '../screens/start/start-entries'
import { DEMONSTRATION_LINE } from '../shell/demonstration-line'
import gate from '../shell/landing-gate.module.css'
import { ACT_TWO_FILES_AT, LANDING_FILES, pictureFor, POSTER_FONT_EVENT, type FileKey } from './landing-assets'
import { landingLevel, lowerOnly, type LandingLevel } from './landing-level'
import { LandingScrollbar } from './landing-scrollbar'
import styles from './landing.module.css'
import {
  BRAND_NAME,
  COME_IN,
  DAY_ONE,
  DOOR_OPENS,
  FIRST_LINE,
  FREE,
  LIBRARY_LINE,
  NO_SIGN_UP,
  REGION_NAME,
  START_HEADING,
  START_PURPOSE,
  STILLS_ONLY,
} from './landing-words'

/** How long the film's start waits for the poster face, in milliseconds. */
const FONT_WAIT = 2000

/** The film: GSAP, ScrollTrigger and the pinned stage, in a chunk of their own that only the Full level loads. */
const Motion = lazy(() => import('./landing-motion'))

/** A film that fails to load or to draw leaves the stacked page as it is, and says so, so the page shows each act's last still. */
class Quiet extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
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

/** The picture of act 1 or act 2, full-bleed behind the words: a still under everything and, at Full, the still that comes in over
 *  it (act 1: the open door after the door as it is first seen; act 2: the reading room after the sidewalk, the walk film's last
 *  frame after its first). Every file is read from the manifest, so a file that has not been made leaves the act's own plate
 *  (a gradient of the stylesheet) where its picture would be. The film (Full) lays its clip between the last two stills. Each still
 *  carries its place in the stack as `data-layer`, which the film scales and fades by. `layers` is true while the film runs: act 2's
 *  room is the walk's last frame and is not drawn, or asked for, on the stacked page, which shows the sidewalk. For the eye
 *  alone: the pictures have no alternative text, because the words carry the meaning. */
function Picture(props: {
  index: 0 | 1
  level: LandingLevel
  narrow: boolean
  ready: boolean
  settled: boolean
  layers: boolean
}): ReactElement {
  const { index, level, narrow, ready, settled, layers } = props
  const picture = pictureFor(index, level, narrow)
  const still = (key: FileKey | null, layer: 'base' | 'mid' | 'next'): ReactElement | null => {
    if (key === null || LANDING_FILES[key] === undefined) return null
    const shown = layer === 'base' ? ready : index === 0 ? ready : ready && layers
    if (!shown) return null
    const classes = [
      styles.pic,
      layer === 'next' ? styles.next : '',
      index === 1 && layer === 'base' ? styles.sidewalk : '',
    ]
    return (
      <img
        className={classes.filter((name) => name !== '').join(' ')}
        src={LANDING_FILES[key]}
        alt=""
        decoding="async"
        draggable={false}
        data-layer={layer}
      />
    )
  }
  return (
    <div className={styles.art} aria-hidden="true" data-part="art" data-settled={settled ? '' : undefined}>
      {still(picture.base, 'base')}
      {still(picture.mid, 'mid')}
      {still(picture.next, 'next')}
      <span className={styles.tint} />
    </div>
  )
}

/** True while the window is 40em wide or less: the phone's composition and its smaller files. */
function useNarrow(): boolean {
  const [narrow, setNarrow] = useState(() => matchMedia('(max-width: 40em)').matches)
  useEffect(() => {
    const query = matchMedia('(max-width: 40em)')
    const change = (): void => setNarrow(query.matches)
    query.addEventListener('change', change)
    change()
    return () => query.removeEventListener('change', change)
  }, [])
  return narrow
}

/** The poster type, Anton, from the folder's one font file. The words show at once in Impact and take Anton when the file has
 *  arrived, so there is no flash of invisible text. The path comes from the manifest, and the face is added through the font
 *  API because the export check forbids `@font-face` and `url(` in a stylesheet. */
function usePosterFont(): boolean {
  // True once the face has arrived, or cannot, or has been waited for long enough: the film measures its lines in the face the
  // person will see, so it waits for this (lines that fit in Impact may not fit in Anton, or the other way round).
  const [settled, setSettled] = useState(
    () => LANDING_FILES.antonLatin === undefined || typeof FontFace === 'undefined',
  )
  useEffect(() => {
    const path = LANDING_FILES.antonLatin
    if (path === undefined || typeof FontFace === 'undefined') return undefined
    const face = new FontFace('Anton', `url(${path})`)
    let live = true
    const done = setTimeout(() => setSettled(true), FONT_WAIT)
    face.load().then(
      () => {
        if (!live) return
        document.fonts.add(face)
        // A film that is already running measures its lines again in the new face.
        dispatchEvent(new Event(POSTER_FONT_EVENT))
        setSettled(true)
      },
      () => {
        if (live) setSettled(true)
      },
    )
    return () => {
      live = false
      clearTimeout(done)
    }
  }, [])
  return settled
}

/** Start, drawn in code: its heading and its two doors with their own words. No figure and no calendar is drawn. For the
 *  eye alone. */
function WindowDrawing(): ReactElement {
  const money = startEntries.find((entry) => entry.id === 'money')
  const credit = startEntries.find((entry) => entry.id === 'credit')
  const pills = creditDoorPicture().pills.slice(0, 2)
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
            <span className={styles.cardTitle}>{credit?.label}</span>
            <span className={styles.cardNote}>{credit?.description}</span>
            <span className={styles.route}>
              {pills.map((pill, index) => (
                <span key={pill} className={styles.stop}>
                  <span className={styles.dot}>{index + 1}</span>
                  {pill}
                </span>
              ))}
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

  const narrow = useNarrow()
  const fontSettled = usePosterFont()
  // Act 2's files are asked for once the first act has gone by 60 percent (Full only; the other levels bring both stills with the
  // page). The film says when, and the stacked page says it when act 2 comes into view.
  const [ahead, setAhead] = useState(() => typeof IntersectionObserver === 'undefined')
  const second = level !== 'full' || ahead
  const root = useRef<HTMLElement | null>(null)
  const stage = useRef<HTMLDivElement | null>(null)
  const acts = useRef<(HTMLElement | null)[]>([])
  // True while the motion chunk's film is lifting this page into a scrolled stage; false once the film has gone, or has decided not
  // to run (a window it does not fit, a chunk that failed): the stacked page is then the page, and shows each act's last still.
  // Null until the chunk has said, so the first still is the one that shows while it loads.
  const [film, setFilm] = useState<boolean | null>(null)
  const settled = film === false
  const stopped = useCallback(() => setFilm(false), [])
  // The motion chunk is asked for once the first act is on screen, and only at Full.
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (level !== 'full' || !fontSettled) return undefined
    const frame = requestAnimationFrame(() => setArmed(true))
    return () => cancelAnimationFrame(frame)
  }, [level, fontSettled])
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
    if (typeof IntersectionObserver === 'undefined') {
      for (const act of acts.current) act?.setAttribute('data-seen', '')
      return undefined
    }
    const [, , third] = acts.current
    const marks = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) entry.target.setAttribute('data-seen', '')
          const half = entry.rootBounds === null ? 0 : entry.rootBounds.height / 2
          const mostly = entry.intersectionRatio >= 0.5 || (half > 0 && entry.intersectionRect.height >= half)
          const index = acts.current.findIndex((act) => act === entry.target)
          // Act 2's files are asked for once act 1 has gone by 60 percent: act 1 has left the top of the window and 40 percent or
          // less of it is still in view. While the film lifts the acts onto one stage they all lie at the top, and none has left it.
          if (index === 0 && entry.boundingClientRect.top < 0 && entry.intersectionRatio <= 1 - ACT_TWO_FILES_AT) {
            setAhead(true)
          }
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
      <LandingScrollbar />
      <div ref={stage} className={styles.stage}>
        <section ref={place(0)} className={`${styles.act} ${styles.one}`} data-act="1">
          <div className={styles.text} data-part="text">
            <h1 className={styles.poster} tabIndex={-1}>
              {DOOR_OPENS}
            </h1>
            <p className={styles.sub}>{FIRST_LINE}</p>
          </div>
          <Picture index={0} level={level} narrow={narrow} ready settled={settled} layers />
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
          <Picture index={1} level={level} narrow={narrow} ready={second} settled={settled} layers={film === true} />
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
        <Quiet onFail={stopped}>
          <Suspense fallback={null}>
            <Motion
              root={root}
              stage={stage}
              startAt={startAt}
              onFilm={setFilm}
              running={film === true}
              onLate={onLate}
              onAct={reportAct}
              onFinish={onFinish}
              narrow={narrow}
              ahead={ahead}
              onAhead={setAhead}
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
