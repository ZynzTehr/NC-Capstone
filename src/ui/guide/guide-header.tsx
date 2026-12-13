// src/ui/guide/guide-header.tsx
// Shared top mast for the cover and inner spreads.
// Uses live product name from app.config.ts, PocketMark SVG, and the Ask Wren slot.
import type { ReactElement } from 'react'
import { name } from '../../../app.config'
import { isEmptySession } from '../../packages/domain'
import { useDraftHeld, useMemory } from '../shell/memory'
import { useNavigate, useScreen } from '../shell/shell'
import { PocketMark } from './guide-icons'
import styles from './guide-header.module.css'

export type MastVariant = 'cover' | 'paper' | 'scene'

export function GuideHeader(props: {
  variant: MastVariant
  askSlotRef?: (node: HTMLElement | null) => void
  showWrenSlot?: boolean
  showAllTopics?: boolean
}): ReactElement {
  const { variant, askSlotRef, showWrenSlot = false, showAllTopics = false } = props
  const navigate = useNavigate()
  const screen = useScreen()
  const memory = useMemory()
  const draftHeld = useDraftHeld()
  const hasWork = !isEmptySession(memory.session) || draftHeld
  const isCover = screen === 'start'
  const barClass = variant === 'scene' ? styles.sceneBar : variant === 'cover' ? styles.coverBar : styles.paperBar

  return (
    <div className={`${styles.bar} ${barClass}`} data-guide-header="">
      <header className={styles.banner}>
        {isCover ? (
          <span className={styles.brandStatic}>
            <PocketMark className={styles.mark} />
            <span>{name}</span>
          </span>
        ) : (
          <button
            type="button"
            className={styles.brandBtn}
            aria-label={`${name} home`}
            onClick={() => navigate('start')}
          >
            <PocketMark className={styles.mark} />
            <span>{name}</span>
          </button>
        )}
      </header>
      <div className={styles.tools}>
        {showAllTopics && !isCover ? (
          <button type="button" className={`${styles.minor} ${styles.allTopics}`} onClick={() => navigate('start')}>
            All topics
          </button>
        ) : null}
        {hasWork ? (
          <button type="button" className={styles.minor} onClick={() => navigate('clear')}>
            Clear entries
          </button>
        ) : null}
        {showWrenSlot ? <span ref={askSlotRef} className={styles.wrenSlot} /> : null}
      </div>
    </div>
  )
}
