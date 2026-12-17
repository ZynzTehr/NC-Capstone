// src/design/layout/guide-spread.tsx
// Reusable third-build editorial paper-and-scene spread shell shared across guide chapters.
// Supports both paper-left (53/47, card/bank/plan) and scene-left (45/55, food/hardship/credit) layouts.
import { useLayoutEffect, useRef, type ReactElement, type ReactNode } from 'react'
import { Eyebrow } from '../primitives/eyebrow'
import { ScreenHeading } from '../../app/screen-heading'
import { useGuideChrome } from './guide-chrome'
import type { GuideSceneKey } from './guide-assets'
import { GuideHeader } from './guide-header'
import spread from './guide-spread-shell.module.css'
import { Lightroom, type ScrimKind } from './lightroom'
import { isFullMotion, playSceneCue, readSceneDeparture } from './scene-transition'
import { TopicObject, type TopicId } from './topic-object'

export type SpreadChapter = {
  topic: TopicId
  label: string
  head: string
  accent: string
  /** Optional custom ScreenHeading override when the screen needs a distinct H1 inside main instead. */
  asHeading?: boolean
}

export function GuideSpread(props: {
  scene: GuideSceneKey
  layout?: 'paperLeft' | 'sceneLeft'
  scrim?: ScrimKind
  playLight?: boolean
  playKey?: number
  showEyebrow?: boolean
  chapter?: SpreadChapter
  asideLabel?: string
  asideClassName?: string
  aside?: ReactNode
  children: ReactNode
  after?: ReactNode
}): ReactElement {
  const {
    scene,
    layout = 'paperLeft',
    scrim = layout === 'sceneLeft' ? 'portrait' : 'default',
    playLight = true,
    playKey = 0,
    showEyebrow = true,
    chapter,
    asideLabel,
    asideClassName,
    aside,
    children,
    after,
  } = props
  const chrome = useGuideChrome()
  const titleRef = useRef<HTMLDivElement>(null)
  const titleKey = chapter === undefined ? '' : `${chapter.topic}|${chapter.head}|${chapter.accent}`
  const prevTitleKeyRef = useRef<string | null>(null)
  const left = layout === 'sceneLeft'
  const sceneClasses = [left ? spread.sceneCellLeft : spread.sceneCell, asideClassName].filter(Boolean).join(' ')
  const sceneHasContent = aside !== undefined || chapter !== undefined

  useLayoutEffect(() => {
    const prevKey = prevTitleKeyRef.current
    prevTitleKeyRef.current = titleKey
    if (titleKey === '' || titleRef.current === null || !isFullMotion()) return undefined
    const switchedInPlace = prevKey !== null && prevKey !== titleKey
    const departure = switchedInPlace ? null : readSceneDeparture()
    if (!switchedInPlace && departure === null) return undefined
    return playSceneCue(
      titleRef.current,
      [
        { opacity: 0.12, translate: '0 30px' },
        { opacity: 1, translate: '0 0' },
      ],
      560,
      undefined,
      'scene-title',
    )
  }, [titleKey])

  const sceneEl = (
    <aside
      className={sceneClasses}
      aria-label={asideLabel}
      aria-hidden={sceneHasContent ? undefined : true}
      data-side-column=""
    >
      <Lightroom scene={scene} scrim={scrim} playLight={playLight} playKey={playKey} />
      {chapter === undefined ? null : (
        <div ref={titleRef} className={spread.portraitTitle}>
          <div className={spread.portraitTag}>
            <TopicObject id={chapter.topic} size="portrait" />
            <span className={spread.portraitLabel}>{chapter.label}</span>
          </div>
          {chapter.asHeading === false ? (
            <p className={spread.portraitHead} aria-hidden="true">
              {chapter.head}
              <br />
              <span className={spread.portraitAccent}>{chapter.accent}</span>
            </p>
          ) : (
            <ScreenHeading className={spread.portraitHead}>
              {chapter.head}
              <br />
              <span className={spread.portraitAccent}>{chapter.accent}</span>
            </ScreenHeading>
          )}
        </div>
      )}
      {aside}
    </aside>
  )

  const mainEl = (
    <main id="main" className={left ? spread.mainCellRight : spread.mainCell}>
      {showEyebrow ? <Eyebrow /> : null}
      {children}
    </main>
  )

  return (
    <div
      className={left ? `${spread.spread} ${spread.spreadSceneLeft}` : spread.spread}
      data-spread-scene-left={left ? '' : undefined}
    >
      <div className={`${left ? spread.paperLayerRight : spread.paperLayer} surface-paper`} aria-hidden="true" />
      <div className={left ? spread.headerCellRight : spread.headerCell}>
        <GuideHeader variant="paper" askSlotRef={chrome.setAskSlot} showWrenSlot={chrome.showWren} />
      </div>
      {left ? (
        <>
          {sceneEl}
          {mainEl}
        </>
      ) : (
        <>
          {mainEl}
          {sceneEl}
        </>
      )}
      {after}
    </div>
  )
}
