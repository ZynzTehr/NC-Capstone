// src/ui/guide/sample-release-card.tsx
// Illustrated gold prepaid release card reused inside the cover pocket and on the 3D card-flip lesson.
// Guilloche rings are pure SVG (no inline style attributes) with colours driven by CSS tokens.
import type { ReactElement } from 'react'
import { GuideArt } from './guide-art'
import styles from './sample-release-card.module.css'

const GUILLOCHE_COUNT = 22

export function SampleReleaseCard(props: { variant: 'cover' | 'lesson'; className?: string }): ReactElement {
  const { variant, className } = props
  return (
    <div className={className === undefined ? styles.plastic : `${styles.plastic} ${className}`}>
      <svg className={styles.guilloche} viewBox="0 0 320 200" aria-hidden="true" focusable="false">
        {Array.from({ length: GUILLOCHE_COUNT }, (_, index) => {
          const cx = 225 + index * 3.8
          const rot = 24 + index * 2.1
          return (
            <ellipse
              key={index}
              className={styles.ring}
              cx={cx}
              cy={102}
              rx={78}
              ry={126}
              transform={`rotate(${rot} ${cx} 102)`}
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
