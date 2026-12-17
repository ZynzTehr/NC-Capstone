// src/design/primitives/help-mark.tsx
// The small "?" button beside a hard word (ticket 58, decision 14). It sits beside the label, legend or heading, never
// inside a <label> or <legend>, so the field or group keeps its accessible name and clicking a label still focuses its
// field. The "?" is an inline SVG so parent textContent stays unchanged (rows HM1 to HM7, CR1).
import { useRef, type ReactElement } from 'react'
import { useWrenHolder } from '../../app/memory'
import styles from './wren-trigger.module.css'
import { markName } from './wren-trigger-words'

export type HelpMarkSpec = { entryId: string; term: string }

export function HelpMark(props: HelpMarkSpec): ReactElement {
  const { entryId, term } = props
  const holder = useWrenHolder()
  const buttonRef = useRef<HTMLButtonElement>(null)
  return (
    <button
      ref={buttonRef}
      type="button"
      className={`${styles.helpMark} screen-only`}
      aria-label={markName(term)}
      data-help-mark={entryId}
      onClick={() => holder.askWord(entryId, () => buttonRef.current?.focus())}
    >
      <span className={styles.helpDisc} aria-hidden="true">
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path d="M5.75 6a2.25 2.25 0 1 1 3.3 2c-.7.42-1.05.82-1.05 1.5v.25" />
          <circle cx="8" cy="12.25" r="0.95" className={styles.helpDot} />
        </svg>
      </span>
    </button>
  )
}
