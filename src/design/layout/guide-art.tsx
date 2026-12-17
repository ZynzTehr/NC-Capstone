// src/design/layout/guide-art.tsx
// The single audited component permitted to render <img>, strictly from GUIDE_FILES.
import type { ReactElement } from 'react'
import { GUIDE_FILES, type GuideImageKey } from './guide-assets'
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
