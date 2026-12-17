// src/design/layout/topic-object.tsx
// Shared tactile pocket objects for the five guide topics, used on the cover list and chapter headers.
// Reuses verified preloaded GuideArt objects and CSS tokens with zero extra network assets.
import type { ReactElement } from 'react'
import { GuideArt } from './guide-art'
import styles from './topic-object.module.css'

export type TopicId = 'release' | 'money' | 'food' | 'hardship' | 'credit'

const PHOTO_OBJECT: Record<
  Exclude<TopicId, 'release' | 'money'>,
  { art: 'food' | 'phone' | 'key'; variant: string | undefined }
> = {
  food: { art: 'food', variant: styles.food },
  hardship: { art: 'phone', variant: styles.phone },
  credit: { art: 'key', variant: styles.key },
}

const SIZE_CLASS: Record<'cover' | 'tag' | 'portrait', string | undefined> = {
  cover: styles.sizeCover,
  tag: styles.sizeTag,
  portrait: styles.sizePortrait,
}

export function TopicObject(props: {
  id: TopicId
  size?: 'cover' | 'tag' | 'portrait'
  className?: string
}): ReactElement {
  const { id, size = 'tag', className } = props
  const classes = (extra: string | undefined): string =>
    [styles.root, SIZE_CLASS[size], extra, className].filter(Boolean).join(' ')

  if (id === 'release') {
    return (
      <span className={classes(styles.card)} aria-hidden="true">
        <span className={styles.miniCard}>
          <svg className={styles.miniCardArc} viewBox="0 0 64 40" aria-hidden="true" focusable="false">
            <circle cx="52" cy="22" r="24" />
            <circle cx="54" cy="22" r="18" />
            <circle cx="56" cy="22" r="12" />
          </svg>
          <GuideArt name="chip" className={styles.miniCardChip} />
          <span className={styles.miniCardDigits} />
        </span>
      </span>
    )
  }

  if (id === 'money') {
    return (
      <span className={classes(styles.plan)} aria-hidden="true">
        <span className={styles.miniSlip}>
          <span className={styles.miniSlipHead} />
          <span className={styles.miniSlipRule} />
          <span className={styles.miniSlipRule} />
          <span className={styles.miniSlipRule} />
        </span>
        <GuideArt name="pencil" className={styles.miniPlanPencil} />
      </span>
    )
  }

  const { art, variant } = PHOTO_OBJECT[id]
  return (
    <span className={classes(variant)} aria-hidden="true">
      <GuideArt name={art} className={styles.img} />
    </span>
  )
}
