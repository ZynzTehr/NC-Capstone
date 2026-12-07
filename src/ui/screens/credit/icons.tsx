// src/ui/screens/credit/icons.tsx
// The six small drawings of the credit section (ticket 57, decision 14): a report, a debt, child support, a name, a shield
// and a plate. Inline SVG drawn in code, with no title text, hidden from assistive technology, and with no namespace address
// (React draws inline SVG without it). The strokes are in credit.module.css, in tokens only.
import type { ReactElement } from 'react'
import styles from './credit.module.css'

export type IconName = 'report' | 'debt' | 'child' | 'name' | 'shield' | 'plate'

/** The icon of each credit route. */
export const ROUTE_ICON: Record<string, IconName> = {
  'credit-report': 'report',
  'credit-debt': 'debt',
  'credit-support': 'child',
  'credit-identity': 'name',
  'credit-protect': 'shield',
}

function Shapes(props: { name: IconName }): ReactElement {
  switch (props.name) {
    case 'report':
      return (
        <>
          <rect x="8" y="4" width="24" height="32" rx="3" />
          <path d="M13 12h14M13 18h14M13 24h8" />
          <path className={styles.accent} d="M22 29l3 3 6-7" />
        </>
      )
    case 'debt':
      return (
        <>
          <rect x="5" y="5" width="22" height="30" rx="3" />
          <path d="M10 12h12M10 18h8" />
          <circle className={styles.accent} cx="25" cy="25" r="6.5" />
          <path className={styles.accent} d="M30 30l6 6" />
        </>
      )
    case 'child':
      return (
        <>
          <circle cx="14" cy="10" r="4.5" />
          <path d="M5 31v-6a9 9 0 0 1 18 0v6" />
          <circle className={styles.accent} cx="31" cy="19" r="3.5" />
          <path className={styles.accent} d="M25.5 32v-4a5.5 5.5 0 0 1 11 0v4" />
          <path d="M5 35h31" />
        </>
      )
    case 'name':
      return (
        <>
          <rect x="4" y="9" width="24" height="17" rx="3" />
          <circle cx="11" cy="16" r="3" />
          <path d="M7 22.5a4.5 4.5 0 0 1 8 0M18 15h6M18 20h6" />
          <rect className={`${styles.accent} ${styles.dashed}`} x="14" y="16" width="24" height="17" rx="3" />
        </>
      )
    case 'shield':
      return (
        <>
          <path d="M20 4l13 5v10c0 8-5.5 13.5-13 17C12.5 32.5 7 27 7 19V9z" />
          <path className={styles.accent} d="M14 20l5 5 8-9" />
        </>
      )
    default:
      return (
        <>
          <circle cx="20" cy="21" r="9" />
          <circle cx="20" cy="21" r="4.5" />
          <path d="M5 8v8a3 3 0 0 0 3 3v13M11 8v8M8 8v8M34 8c-3 2-4 6-4 10 0 2 1 3 4 3v11" />
        </>
      )
  }
}

/** One icon, for the eye alone. */
export function Icon(props: { name: IconName; className?: string }): ReactElement {
  return (
    <svg
      className={`${styles.icon}${props.className === undefined ? '' : ` ${props.className}`}`}
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
    >
      <Shapes name={props.name} />
    </svg>
  )
}
