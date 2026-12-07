// src/ui/landing/landing.tsx
// The still chunk of the opening page (ticket 59): the main region, the three acts as stacked screens, the plates drawn in
// CSS, and the window onto Start drawn in code. Stage A: every level shows this stacked page. It holds no field and reads no
// work. The words are in landing-words.ts, the level in landing-level.ts. The gate, which is in the first load, owns Skip.
import { useEffect, useRef, useState, type ReactElement } from 'react'
import { useMotionLevel } from '../motion/motion-provider'
import { FOOD_DOOR_LINES } from '../screens/start/door-picture'
import { startEntries } from '../screens/start/start-entries'
import { DEMONSTRATION_LINE } from '../shell/demonstration-line'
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
} from './landing-words'

/** The steel door at dusk with a hairline of cold light at its edge, for the eye alone. */
function DoorArt(): ReactElement {
  return (
    <div className={`${styles.art} ${styles.doorArt}`} aria-hidden="true">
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
    <div className={`${styles.art} ${styles.roomArt}`} aria-hidden="true">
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
        <span className={`${styles.leafOpen} ${styles.leafOpenLeft}`} />
        <span className={`${styles.leafOpen} ${styles.leafOpenRight}`} />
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
    <div className={styles.window} aria-hidden="true">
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
  return <p className={styles.foot}>{DEMONSTRATION_LINE}</p>
}

export default function Landing(props: { onLate: (late: boolean) => void; onFinish: () => void }): ReactElement {
  const { onLate } = props
  const { level: motion, heavyAllowed } = useMotionLevel()
  // Within a visit the level only goes down, so the lowest one seen is the one kept.
  const next = landingLevel({ motion, heavyAllowed, stillsOnly: false })
  const [kept, setKept] = useState<LandingLevel>(next)
  const level = lowerOnly(kept, next)
  if (level !== kept) setKept(level)

  const acts = useRef<(HTMLElement | null)[]>([])
  // An act that comes into view is marked seen, which is what the Light level's fade reads. The third act, once half of it
  // (or half the window) is in view, turns Skip into "Open the app".
  useEffect(() => {
    const [, , third] = acts.current
    const marks = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) entry.target.setAttribute('data-seen', '')
          if (entry.target !== third) continue
          const half = entry.rootBounds === null ? 0 : entry.rootBounds.height / 2
          onLate(entry.intersectionRatio >= 0.5 || (half > 0 && entry.intersectionRect.height >= half))
        }
      },
      { threshold: Array.from({ length: 21 }, (_, index) => index / 20) },
    )
    for (const act of acts.current) if (act !== null) marks.observe(act)
    return () => marks.disconnect()
  }, [onLate])
  const place = (index: number) => (element: HTMLElement | null) => {
    acts.current[index] = element
  }

  return (
    <main className={styles.root} data-level={level} aria-label={REGION_NAME}>
      <section ref={place(0)} className={`${styles.act} ${styles.one}`} data-act="1">
        <div className={styles.text}>
          <h1 className={styles.poster}>{DOOR_SHUTS}</h1>
          <p className={styles.sub}>{FIRST_LINE}</p>
        </div>
        <DoorArt />
        <Foot />
      </section>
      <section ref={place(1)} className={`${styles.act} ${styles.two}`} data-act="2">
        <div className={styles.text}>
          <h2 className={styles.poster}>{FREE}</h2>
          <h3 className={styles.posterSmall}>{NO_SIGN_UP}</h3>
          <p className={styles.sub}>{LIBRARY_LINE}</p>
        </div>
        <RoomArt />
        <Foot />
      </section>
      <section ref={place(2)} className={`${styles.act} ${styles.three}`} data-act="3">
        <div className={styles.text}>
          <h2 className={styles.poster}>{COME_IN}</h2>
          <p className={styles.sub}>{DAY_ONE}</p>
        </div>
        <WindowDrawing />
        <Foot />
      </section>
    </main>
  )
}
