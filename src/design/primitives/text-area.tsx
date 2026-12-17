// src/design/primitives/text-area.tsx
// The one multi-line part. It cuts what is typed or pasted beyond its two limits, at once and with no message.
import type { ReactElement } from 'react'
import { capText } from './cap-text'
import { describedBy } from './describe-ids'
import type { TextFieldProps } from './text-field'
import { invalidProps } from './field-error'
import styles from './text-field.module.css'
import areaStyles from './text-area.module.css'

export type TextAreaProps = TextFieldProps & { maxLines: number }

export function TextArea(props: TextAreaProps): ReactElement {
  const { id, label, hint, value, onChange, maxLength, maxLines, error } = props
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
      <textarea
        id={id}
        rows={6}
        className={`${styles.input} ${areaStyles.area}`}
        value={value}
        maxLength={maxLength}
        autoComplete="off"
        spellCheck={false}
        aria-invalid={error === undefined ? undefined : true}
        aria-describedby={describedBy(id, hint, error)}
        onChange={(event) => onChange(capText(event.target.value, maxLength, maxLines))}
      />
      {error === undefined ? null : (
        <p id={`${id}-error`} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  )
}
