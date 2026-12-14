// src/ui/screens/start/pocket-scene.tsx
// Right-hand tactile denim pocket stage on the cover: Lightroom scene backdrop, pocket.webp back + clipped front lip,
// tucked red fieldbook, MY PLAN slip, gold prepaid release card, loose topic props (food, phone, credit report), and emblem patch.
import { useEffect, useLayoutEffect, useRef, useState, type ReactElement } from 'react'
import { GuideArt } from '../../guide/guide-art'
import type { GuideSceneKey } from '../../guide/guide-assets'
import { COVER_SCENES, Lightroom, MaterialBackdrop } from '../../guide/lightroom'
import { SampleReleaseCard } from '../../guide/sample-release-card'
import { getLastScene, isFullMotion, playSceneCue, readSceneDeparture } from '../../guide/scene-transition'
import { useLandingOpen } from '../../shell/landing-gate'
import styles from './pocket-scene.module.css'

const TOPIC_SCENES: readonly GuideSceneKey[] = ['ride', 'table', 'market', 'call', 'lamp']

export function PocketScene(props: {
  hovered: number | null
  hardshipActive?: boolean
  className?: string
}): ReactElement {
  const { hovered, hardshipActive = false, className } = props
  const landingOpen = useLandingOpen()
  const jeansRef = useRef<HTMLDivElement>(null)
  const prevHoverRef = useRef<number | null>(hovered)
  const [playKey, setPlayKey] = useState(0)
  const [restScene] = useState<GuideSceneKey>(() => getLastScene())

  useEffect(() => {
    if (prevHoverRef.current !== hovered) {
      prevHoverRef.current = hovered
      setPlayKey((k) => k + 1)
    }
  }, [hovered])

  useLayoutEffect(() => {
    if (landingOpen || !isFullMotion()) return undefined
    if (readSceneDeparture() === null) return undefined
    return playSceneCue(
      jeansRef.current,
      [{ translate: '0 100px' }, { translate: '0 0' }],
      480,
      undefined,
      'pocket-return',
    )
  }, [landingOpen])

  const activeScene: GuideSceneKey =
    hovered === null ? restScene : hovered === 3 && hardshipActive ? 'night' : (TOPIC_SCENES[hovered] ?? restScene)
  const hoverState = hovered === null ? 'none' : String(hovered)

  return (
    <aside className={className === undefined ? styles.denim : `${styles.denim} ${className}`} aria-hidden="true">
      <MaterialBackdrop tone="twill" />
      <Lightroom scene={activeScene} scenes={COVER_SCENES} scrim="cover" playLight playKey={playKey} isPocket />
      <div
        ref={jeansRef}
        className={styles.jeans}
        data-hover={hoverState}
        data-unpack={landingOpen ? undefined : 'ready'}
      >
        <GuideArt name="pocket" className={styles.pocketBase} />
        <div className={styles.stuff}>
          <div className={styles.slip}>
            <MaterialBackdrop tone="paper" />
            <div className={styles.slipInner}>
              <span>MY PLAN</span>
              <small>Money in hand</small>
              <div className={styles.notes}>
                <div className={styles.noteLine}>Cash + card balance first</div>
                <div className={styles.noteLine}>Bus pass · groceries · phone</div>
                <div className={styles.noteLine}>Rent &amp; bills due this week</div>
                <div className={styles.noteLine}>Check when payday clears</div>
                <div className={styles.noteLine}>Keep a buffer for Friday</div>
                <div className={styles.noteLine} />
              </div>
            </div>
          </div>

          <div className={styles.fieldbook}>
            <MaterialBackdrop tone="red" />
            <div className={styles.bookbinding} />
            <div className={styles.guideTag}>POCKET MONEY GUIDE</div>
            <div className={styles.booktitle}>
              FIRST WEEK
              <br />
              HOME
            </div>
            <div className={styles.sunburst} />
          </div>

          <div className={styles.walletCard} data-scene-prop="">
            <SampleReleaseCard variant="cover" />
          </div>

          <div className={styles.loose}>
            <GuideArt name="food" className={styles.groceries} />
            <GuideArt name="phone" className={styles.linePhone} />
            <div className={styles.reportSlip}>
              CREDIT
              <br />
              REPORT
              <hr className={styles.reportRule} />
              Account
              <br />
              <strong>Review</strong>
            </div>
          </div>
        </div>
        <div className={styles.lipWrap}>
          <GuideArt name="pocket" className={styles.pocketLip} />
        </div>
        <div className={styles.emblem}>
          <GuideArt name="patch" className={styles.patchImg} />
        </div>
        <div className={styles.jeansShade} />
      </div>
    </aside>
  )
}
