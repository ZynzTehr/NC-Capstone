// src/features/spending-plan/check-row.tsx
// Checklist toggle row shared across Enter's Balances, Income, and Expenses groups.
import type { ReactElement } from 'react'
import { GuideIcon } from '../../design/layout/guide-icons'
import { helpAttr, type TargetId } from '../../design/primitives/targets'
import styles from './enter.module.css'

export function CheckRow(props: {
  id: string
  checked: boolean
  label: string
  labelSuffix?: string
  hint?: string
  hasData?: boolean
  help?: TargetId
  onToggle: () => void
}): ReactElement {
  const { id, checked, label, labelSuffix, hint, hasData = false, help, onToggle } = props
  const hasHint = hint !== undefined || (!checked && hasData)
  const rowClasses = [styles.checkRow, checked ? styles.checkRowOn : '', hasHint ? styles.checkRowWithHint : '']
    .filter(Boolean)
    .join(' ')
  return (
    <label htmlFor={id} className={rowClasses} {...(help === undefined ? {} : helpAttr(help))}>
      <input id={id} type="checkbox" checked={checked} className={styles.srCheck} onChange={onToggle} />
      <span className={checked ? `${styles.checkBox} ${styles.checkBoxOn}` : styles.checkBox} aria-hidden="true">
        {checked ? <GuideIcon name="check" size={14} /> : null}
      </span>
      <span className={styles.checkLabel}>
        {label}
        {labelSuffix === undefined ? null : <span className={styles.accountWord}>{labelSuffix}</span>}
      </span>
      {hint === undefined ? (
        !checked && hasData ? (
          <span className={styles.keptTag}>Kept</span>
        ) : null
      ) : (
        <span className={styles.checkHint}>{!checked && hasData ? `${hint} · Kept` : hint}</span>
      )}
    </label>
  )
}
