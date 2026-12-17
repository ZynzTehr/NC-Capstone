// src/design/primitives/text-field.tsx
import type { ReactElement } from 'react'
import { describedBy } from './describe-ids'
import { invalidProps } from './field-error'
import styles from './text-field.module.css'

export type TextFieldProps = {
  id: string
  label: string
  hint?: string
  value: string
  onChange: (value: string) => void
  maxLength: number
  error?: string
  /** The keyboard a phone offers, such as 'numeric' for a whole number. */
  inputMode?: 'numeric' | 'decimal' | 'text'
}

export function TextField(props: TextFieldProps): ReactElement {
  const { id, label, hint, value, onChange, maxLength, error, inputMode } = props
  return (
    <div {...invalidProps(styles.field, error)}>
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
        type="text"
        inputMode={inputMode}
        className={styles.input}
        value={value}
        maxLength={maxLength}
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
