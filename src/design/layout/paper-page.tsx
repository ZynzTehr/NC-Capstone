// src/design/layout/paper-page.tsx
// Unified paper-surface page layout sharing GuideHeader and surface-paper with the spread screens.
import type { ReactElement, ReactNode } from 'react'
import { Eyebrow } from '../primitives/eyebrow'
import { useGuideChrome } from './guide-chrome'
import { GuideHeader } from './guide-header'
import styles from './paper-page.module.css'

export function PaperPage(props: {
  children: ReactNode
  wide?: boolean
  eyebrow?: boolean
  error?: boolean
  showClear?: boolean
}): ReactElement {
  const { children, wide = false, eyebrow = true, error = false, showClear } = props
  const chrome = useGuideChrome()
  return (
    <div className={`${styles.page} surface-paper`}>
      <div className={`${styles.headerWrap} screen-only`}>
        <GuideHeader
          variant="paper"
          staticBrand={error}
          showAllTopics={!error}
          showClear={error ? false : showClear}
          askSlotRef={chrome.setAskSlot}
          showWrenSlot={!error && chrome.showWren}
        />
      </div>
      <div className={styles.column}>
        <main id="main" className={wide ? undefined : styles.measure}>
          {eyebrow ? <Eyebrow /> : null}
          {children}
        </main>
      </div>
    </div>
  )
}
