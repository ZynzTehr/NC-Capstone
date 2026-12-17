// src/design/layout/sample-release-card.tsx
// Illustrated gold prepaid release card reused inside the cover pocket and on the 3D card-flip lesson.
// Guilloche rings are pure SVG (no inline style attributes) with colours driven by CSS tokens.
import type { ReactElement } from 'react'
import { GuideArt } from './guide-art'
import styles from './sample-release-card.module.css'

const GUILLOCHE_COUNT = 28

export function SampleReleaseCard(props: { variant: 'cover' | 'lesson'; className?: string }): ReactElement {
  const { variant, className } = props
  return (
    <div className={className === undefined ? styles.plastic : `${styles.plastic} ${className}`}>
      <svg className={styles.guilloche} viewBox="0 0 320 200" aria-hidden="true" focusable="false">
        {Array.from({ length: GUILLOCHE_COUNT }, (_, index) => {
          const cx = 224 + index * 5.76
          const rot = 25 + index * 2
          return (
            <ellipse
              key={index}
              className={styles.ring}
              cx={cx}
              cy={110}
              rx={86.4}
              ry={140}
              transform={`rotate(${rot} ${cx} 110)`}
            />
          )
        })}
      </svg>
      <div className={styles.title}>Release card</div>
      <GuideArt name="chip" className={styles.chip} />
      <div className={styles.emboss}>•••• &nbsp;•••• &nbsp;•••• &nbsp;••••</div>
      <div className={styles.note}>{variant === 'cover' ? 'PREPAID' : 'EXAMPLE ONLY'}</div>
    </div>
  )
}
