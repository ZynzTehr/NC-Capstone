// src/ui/guide/guide-art.tsx
// The single audited component outside src/ui/landing/ permitted to render <img>, strictly from GUIDE_FILES.
import type { ReactElement } from 'react'
import { GUIDE_FILES, GUIDE_IMAGE_KEYS, type GuideImageKey } from './guide-assets'
import styles from './guide-art.module.css'

let pageUnloading = false
if (typeof addEventListener === 'function') {
  addEventListener(
    'pagehide',
    () => {
      pageUnloading = true
    },
    true,
  )
  addEventListener(
    'pageshow',
    () => {
      pageUnloading = false
    },
    true,
  )
}

export function GuideArt(props: { name: GuideImageKey; className?: string }): ReactElement | null {
  const { name, className } = props
  if (pageUnloading || GUIDE_FILES[name] === undefined) return null
  const cls = className === undefined ? styles.art : `${styles.art} ${className}`
  return <img className={cls} src={GUIDE_FILES[name]} alt="" aria-hidden="true" decoding="async" draggable={false} />
}

/** Deterministic preloader mounted once after Skip so every chapter draws from cache with zero choice-dependent requests. */
export function GuidePreloader(): ReactElement | null {
  if (pageUnloading) return null
  return (
    <div className={styles.preload} aria-hidden="true" data-guide-preload="">
      {GUIDE_IMAGE_KEYS.map((key) =>
        GUIDE_FILES[key] === undefined ? null : (
          <img
            key={key}
            className={styles.preloadItem}
            src={GUIDE_FILES[key]}
            alt=""
            decoding="async"
            draggable={false}
          />
        ),
      )}
    </div>
  )
}
