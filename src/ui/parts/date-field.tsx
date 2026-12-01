// src/ui/parts/date-field.tsx
import type { ReactElement } from 'react'
import { describedBy } from './describe-ids'
import styles from './date-field.module.css'

export type DateFieldProps = {
  id: string
  label: string
  hint?: string
  /** 'YYYY-MM-DD' or ''. */
  value: string
  onChange: (value: string) => void
  error?: string
}

export function DateField(props: DateFieldProps): ReactElement {
  const { id, label, hint, value, onChange, error } = props
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {hint === undefined ? null : (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
      <input
        id={id}
        type="date"
        className={styles.input}
        value={value}
        autoComplete="off"
        spellCheck={false}
        aria-invalid={error === undefined ? undefined : true}
        aria-describedby={describedBy(id, hint, error)}
        onChange={(event) => onChange(event.target.value)}
      />
      {error === undefined ? null : (
        <p id={`${id}-error`} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  )
}
