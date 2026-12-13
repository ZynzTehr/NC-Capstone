// src/ui/parts/date-field.tsx
// Accessible date field backed by CustomCalendarPicker (modal 44x44 calendar + typed YYYY-MM-DD fallback),
// replacing native <input type="date"> across all entry, update, guided, and record screens.
import type { ReactElement, ReactNode } from 'react'
import { isLocalDate } from '../../packages/domain'
import { todayLocal } from '../shell/today'
import { HelpMark, type HelpMarkSpec } from '../wren/help-mark'
import { helpAttr, type TargetId } from '../wren/targets'
import { CustomCalendarPicker } from './custom-calendar-picker'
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
  /** The first and last date the calendar picker offers. A typed date outside them is still checked by the screen. */
  min?: string
  max?: string
  /** Written under the field, inside its highlight when it is in error, such as the tick that goes with a date. */
  children?: ReactNode
  /** The box cannot be used: its label and hint are muted and its value is not shown. Nothing moves; the tick under it is still used. */
  disabled?: boolean
  /** Called with the field's outer box when it is put on the page and with null when it is taken off. */
  rootRef?: (element: HTMLDivElement | null) => void
  /** The id Wren points at, set on the field's outer box. */
  help?: TargetId
  /** Optional "?" word button placed beside (never inside) the label. */
  helpMark?: HelpMarkSpec
}

export function DateField(props: DateFieldProps): ReactElement {
  const { id, label, hint, value, onChange, error, min, max, children, help, helpMark, disabled, rootRef } = props
  const labelId = `${id}-label`
  const safeValue = disabled === true || !isLocalDate(value) ? null : value
  const safeMin = min !== undefined && isLocalDate(min) ? min : undefined
  const safeMax = max !== undefined && isLocalDate(max) ? max : undefined
  const labelNode = (
    <span id={labelId} className={disabled === true ? `${styles.label} ${styles.muted}` : styles.label}>
      {label}
    </span>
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
      <CustomCalendarPicker
        id={id}
        label={label}
        labelledBy={labelId}
        hideLabel
        value={safeValue}
        min={safeMin}
        max={safeMax}
        initialFocus={todayLocal()}
        allowUnsure
        placeholderLabel="Choose a date"
        disabled={disabled}
        invalid={error !== undefined}
        describedBy={describedBy(id, hint, error)}
        errorNode={
          error === undefined ? undefined : (
            <p id={`${id}-error`} className={styles.error}>
              {error}
            </p>
          )
        }
        onChange={(next) => onChange(next ?? '')}
      />
      {children}
    </div>
  )
}
