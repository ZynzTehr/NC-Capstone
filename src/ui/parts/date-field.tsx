// src/ui/parts/date-field.tsx
import type { ReactElement, ReactNode } from 'react'
import { HelpMark, type HelpMarkSpec } from '../wren/help-mark'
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
  /** The box cannot be used: its label and hint are muted and its value is not shown. Nothing moves; the tick under it is still used. */
  disabled?: boolean
  /** Called with the field's outer box when it is put on the page and with null when it is taken off, such as the growth a field
   *  that appears takes. Its identity must not change from one render to the next. */
  rootRef?: (element: HTMLDivElement | null) => void
  /** The id Wren points at, set on the field's outer box (ticket 58). */
  help?: TargetId
  /** Optional "?" word button placed beside (never inside) the label (ticket 58, stage D). */
  helpMark?: HelpMarkSpec
}

export function DateField(props: DateFieldProps): ReactElement {
  const { id, label, hint, value, onChange, error, min, max, children, help, helpMark, disabled, rootRef } = props
  const labelNode = (
    <label htmlFor={id} className={disabled === true ? `${styles.label} ${styles.muted}` : styles.label}>
      {label}
    </label>
  )
  return (
    <div
      {...invalidProps(styles.field, error)}
      {...(help === undefined ? {} : helpAttr(help))}
      {...(rootRef === undefined ? {} : { ref: rootRef })}
    >
      {helpMark === undefined ? (
        labelNode
      ) : (
        <div className={styles.labelRow}>
          {labelNode}
          <HelpMark {...helpMark} />
        </div>
      )}
      {hint === undefined ? null : (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
      <input
        id={id}
        type="date"
        className={styles.input}
        value={disabled === true ? '' : value}
        disabled={disabled}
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
