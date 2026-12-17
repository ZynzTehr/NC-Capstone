// src/ui/guide/guide-header.tsx
// Shared top mast for the cover and inner spreads.
// Uses live product name from app.config.ts, PocketMark SVG, and the Ask Wren slot.
import { useSyncExternalStore, type ReactElement } from 'react'
import { name } from '../../../app.config'
import { isEmptySession } from '../../packages/domain/session'
import { useDraftHeld, useMemory } from '../shell/memory'
import { useNavigate, useScreen } from '../shell/shell'
import { PocketMark } from './guide-icons'
import styles from './guide-header.module.css'

export type MastVariant = 'cover' | 'paper' | 'scene'

/** Sub-views (fees, bank, call script, county, credit route) point their back link to a parent topic rather than "All topics".
 *  Detect that from #main so the header shows "All topics" automatically without ever duplicating a button already inside #main. */
function mainHasSubViewBack(): boolean {
  if (typeof document === 'undefined') return false
  const main = document.getElementById('main')
  if (main === null) return false
  const buttons = [...main.querySelectorAll('button')]
  if (buttons.length === 0) return false
  return !buttons.some((button) => (button.textContent ?? '').replaceAll(/\s+/g, ' ').trim() === 'All topics')
}

function subscribeMainBack(onStoreChange: () => void): () => void {
  if (typeof document === 'undefined' || typeof MutationObserver !== 'function') return () => undefined
  const target = document.getElementById('main') ?? document.body
  const observer = new MutationObserver(onStoreChange)
  observer.observe(target, { childList: true, subtree: true, characterData: true })
  queueMicrotask(onStoreChange)
  return () => observer.disconnect()
}

const NOOP_SUBSCRIBE = (): (() => void) => () => undefined

export function GuideHeader(props: {
  variant: MastVariant
  staticBrand?: boolean
  askSlotRef?: (node: HTMLElement | null) => void
  showWrenSlot?: boolean
  showAllTopics?: boolean
  showClear?: boolean
}): ReactElement {
  const { variant, staticBrand = false, askSlotRef, showWrenSlot = false, showAllTopics, showClear } = props
  const navigate = useNavigate()
  const screen = useScreen()
  const memory = useMemory()
  const draftHeld = useDraftHeld()
  const hasWork = !isEmptySession(memory.session) || draftHeld
  const isCover = screen === 'start' || staticBrand
  const observeSubView = showAllTopics === undefined && !isCover && variant === 'paper'
  const autoAllTopics = useSyncExternalStore(
    observeSubView ? subscribeMainBack : NOOP_SUBSCRIBE,
    observeSubView ? mainHasSubViewBack : () => false,
    () => false,
  )

  const displayAllTopics = !isCover && (showAllTopics ?? autoAllTopics)
  const displayClear = showClear ?? (variant !== 'cover' || hasWork)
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
        {displayAllTopics ? (
          <button type="button" className={`${styles.minor} ${styles.allTopics}`} onClick={() => navigate('start')}>
            All topics
          </button>
        ) : null}
        {displayClear ? (
          <button type="button" className={styles.minor} onClick={() => navigate('clear')}>
            Clear entries
          </button>
        ) : null}
        {showWrenSlot ? <span ref={askSlotRef} className={styles.wrenSlot} /> : null}
      </div>
    </div>
  )
}
