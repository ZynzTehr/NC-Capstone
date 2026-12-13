// src/ui/guide/guide-icons.tsx
// Purpose-drawn 24-unit SVG icons from docs/third-build/controls/icons/ and the guide chrome, plus PocketMark.
// All colours come from CSS classes reading tokens.css so colour-use.test.ts stays clean.
import type { ReactElement } from 'react'
import styles from './guide-icons.module.css'

export type GuideIconName =
  | 'alert'
  | 'calendar'
  | 'caret'
  | 'check'
  | 'checkbox'
  | 'checked'
  | 'close'
  | 'device'
  | 'lock'
  | 'next'
  | 'paper'
  | 'prev'
  | 'radio'
  | 'search'
  | 'selected'
  | 'shared'
  | 'swipe'
  | 'today'
  | 'up'
  | 'print'
  | 'add'
  | 'turn'
  | 'info'
  | 'phone'
  | 'card'
  | 'edit'
  | 'save'
  | 'heartHand'

export function GuideIcon(props: { name: GuideIconName; size?: number; className?: string }): ReactElement {
  const { name, size = 20, className } = props
  const cls = className === undefined ? styles.icon : `${styles.icon} ${className}`
  return (
    <svg
      className={cls}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {iconBody(name)}
    </svg>
  )
}

function iconBody(name: GuideIconName): ReactElement {
  switch (name) {
    case 'alert':
      return (
        <>
          <path className={styles.alertFill} d="M10.3 4a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3z" />
          <path d="M12 9v4m0 3v.5" />
        </>
      )
    case 'calendar':
      return (
        <>
          <rect x="3" y="5" width="18" height="16" rx="3" />
          <path d="M8 3v4m8-4v4M3 10h18m-14 4h1m3 0h1m-5 3h1m3 0h1" />
          <path className={styles.goldFill} d="M15 13h3v4h-3z" />
        </>
      )
    case 'caret':
      return <path d="M5 8.5 12 15l7-6.5" />
    case 'check':
      return <path d="m4 12 5 5L20 6" />
    case 'checkbox':
      return <rect x="3" y="3" width="18" height="18" rx="4" />
    case 'checked':
      return (
        <>
          <rect className={styles.forestFill} x="3" y="3" width="18" height="18" rx="4" />
          <path className={styles.paperStroke} d="m7 12 3 3 7-7" />
        </>
      )
    case 'close':
      return <path d="m5 5 14 14M5 19 19 5" />
    case 'device':
      return (
        <>
          <rect x="5.5" y="2" width="13" height="20" rx="3" />
          <path d="M10 5h4m-3 14h2" />
          <path className={styles.forestStroke} d="m9 12 2 2 4-5" />
        </>
      )
    case 'lock':
      return (
        <>
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4m-5 4v2" />
        </>
      )
    case 'next':
      return <path d="M4 12h16m-7-7 7 7-7 7" />
    case 'paper':
      return (
        <>
          <path d="M5 7V3h10l4 4v14H5v-5m10-13v5h4m-9 4h5m-5 4h4" />
          <path className={styles.redStroke} d="M3 14V8a2 2 0 0 1 4 0v4a1 1 0 0 1-2 0V9" />
        </>
      )
    case 'prev':
      return <path d="M20 12H4m7-7-7 7 7 7" />
    case 'radio':
      return <circle cx="12" cy="12" r="9" />
    case 'search':
      return (
        <>
          <circle cx="10" cy="10" r="7" />
          <path d="m15 15 6 6" />
        </>
      )
    case 'selected':
      return (
        <>
          <circle className={styles.forestStroke} cx="12" cy="12" r="9" />
          <circle className={styles.forestDot} cx="12" cy="12" r="5" />
        </>
      )
    case 'shared':
      return (
        <>
          <rect x="2" y="4" width="20" height="13" rx="2" />
          <path d="M8 21h8m-4-4v4M6 14c.4-3.8 6.7-3.8 7 0m2.5-2.3c1.6 0 2.6.8 2.8 2.3" />
          <circle cx="9.5" cy="8.4" r="1.7" />
          <path d="M14.5 7a1.5 1.5 0 0 1 0 3" />
        </>
      )
    case 'swipe':
      return (
        <path d="M2 6h20m-4-3 4 3-4 3M6 3 2 6l4 3m4 12-5-6c-1-2 1-3 2-2l3 2V9a1.5 1.5 0 0 1 3 0v4c4 0 6 1 6 4l-1 4" />
      )
    case 'today':
      return (
        <>
          <circle cx="12" cy="12" r="7" />
          <path d="M12 2v4m0 12v4m10-10h-4M6 12H2" />
          <circle className={styles.goldFill} cx="12" cy="12" r="3" stroke="none" />
        </>
      )
    case 'up':
      return <path d="M5 19 19 5M6 5h13v13" />
    case 'print':
      return <path d="M6 8V3h12v5M6 18H3V8h18v10h-3M6 14h12v7H6zM17 11h1" />
    case 'add':
      return <path d="M4 12h16M12 4v16" />
    case 'turn':
      return <path d="M3 11a9 9 0 1 1 2 7M3 4v7h7" />
    case 'info':
      return <path d="M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7v.4" />
    case 'phone':
      return <path d="M6 3h3l2 5-3 2q2 4 6 6l2-3 5 2v3q0 3-3 3C11 21 3 13 3 6q0-3 3-3Z" />
    case 'card':
      return <path d="M2 5h20v14H2zM2 10h20M6 15h3" />
    case 'edit':
      return <path d="M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4" />
    case 'save':
      return <path d="M5 4h14v17l-7-5-7 5z" />
    default:
      return (
        <>
          <path
            className={styles.heartFill}
            d="M12 11.5S7.5 8.6 7.5 5.8a2.5 2.5 0 0 1 4.5-1.5 2.5 2.5 0 0 1 4.5 1.5c0 2.8-4.5 5.7-4.5 5.7Z"
          />
          <path d="M3 16h3.5l3 2.5h5.5a1.5 1.5 0 0 0 0-3H11l-1.5-1H6M3 14v7h3v-7Z" />
        </>
      )
  }
}

/** Stitched pocket emblem from the third-build reference. Decorative beside live app name text. */
export function PocketMark(props: { className?: string }): ReactElement {
  return (
    <svg className={props.className} viewBox="0 0 74 72" aria-hidden="true" focusable="false">
      <circle className={styles.markCoin} cx="45" cy="19" r="16" strokeWidth="4" />
      <path className={styles.markHighlight} d="M36 16a10 10 0 0 1 12-6" strokeLinecap="round" strokeWidth="3" />
      <path className={styles.markPocket} d="M4 24 70 19l-3 30q-.6 6-7 9L37 69 13 58q-5-2-6-9z" />
      <path className={styles.markLip} d="M5 24 69 19" strokeWidth="4" />
      <path
        className={styles.markStitch}
        d="M14 32 16 47q.2 3 4 5L37 60 54 51q4-2 4-5l2-18"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray="3.5 6.4"
      />
      <path className={styles.markSpark} d="m6 14 11 2m-3-13 8 7" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}
