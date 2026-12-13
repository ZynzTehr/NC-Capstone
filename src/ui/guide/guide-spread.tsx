// src/ui/guide/guide-spread.tsx
// Reusable third-build 53/47 editorial paper-and-scene spread shell shared across guide chapters.
import type { ReactElement, ReactNode } from 'react'
import { useGuideChrome } from './guide-chrome'
import type { GuideSceneKey } from './guide-assets'
import { GuideHeader } from './guide-header'
import spread from './guide-spread.module.css'
import { Lightroom, MaterialBackdrop, type ScrimKind } from './lightroom'

export function GuideSpread(props: {
  scene: GuideSceneKey
  scrim?: ScrimKind
  playLight?: boolean
  asideLabel?: string
  asideClassName?: string
  aside?: ReactNode
  children: ReactNode
  after?: ReactNode
}): ReactElement {
  const { scene, scrim = 'default', playLight = false, asideLabel, asideClassName, aside, children, after } = props
  const chrome = useGuideChrome()
  return (
    <div className={spread.spread}>
      <div className={spread.paperLayer} aria-hidden="true">
        <MaterialBackdrop tone="paper" />
      </div>
      <div className={spread.headerCell}>
        <GuideHeader variant="paper" askSlotRef={chrome.setAskSlot} showWrenSlot={chrome.showWren} />
      </div>
      <main id="main" className={spread.mainCell}>
        {children}
      </main>
      <aside
        className={asideClassName === undefined ? spread.sceneCell : `${spread.sceneCell} ${asideClassName}`}
        aria-label={asideLabel}
        aria-hidden={aside === undefined ? true : undefined}
      >
        <Lightroom scene={scene} scrim={scrim} playLight={playLight} />
        {aside}
      </aside>
      {after}
    </div>
  )
}
