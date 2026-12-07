// src/ui/parts/date-field.tsx
import type { ReactElement, ReactNode } from 'react'
import { helpAttr, type TargetId } from '../wren/targets'
import { describedBy } from './describe-ids'
import { invalidProps } from './field-error'
import styles from './date-field.module.css'

export type DateFieldProps = {
  id: string
  label: string
  hint?: string
  /** 'YYYY-MM-DD' or ''. */
  value: string
  onChange: (value: string) => void
  error?: string
  /** The first and last date the browser's picker offers. A typed date outside them is still checked by the screen. */
  min?: string
  max?: string
  /** Written under the field, inside its highlight when it is in error, such as the tick that goes with a date. */
  children?: ReactNode
  /** The id Wren points at, set on the field's outer box (ticket 58). */
  help?: TargetId
}

export function DateField(props: DateFieldProps): ReactElement {
  const { id, label, hint, value, onChange, error, min, max, children, help } = props
  return (
    <div {...invalidProps(styles.field, error)} {...(help === undefined ? {} : helpAttr(help))}>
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
        min={min}
        max={max}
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
      {children}
    </div>
  )
}
