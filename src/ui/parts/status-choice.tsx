// src/ui/parts/status-choice.tsx
import type { ReactElement } from 'react'
import { describedBy } from './describe-ids'
import styles from './status-choice.module.css'

export type StatusChoiceProps = {
  id: string
  legend: string
  hint?: string
  options: { value: string; label: string }[]
  value: string | null
  onChange: (value: string) => void
  error?: string
  /** Ids of other elements that describe the group, read after its hint and error. */
  describedByIds?: string[]
}

export function StatusChoice(props: StatusChoiceProps): ReactElement {
  const { id, legend, hint, options, value, onChange, error, describedByIds = [] } = props
  const described = [describedBy(id, hint, error), ...describedByIds].filter((x) => x !== undefined).join(' ')
  return (
    <fieldset
      id={id}
      className={styles.group}
      role="radiogroup"
      aria-invalid={error === undefined ? undefined : true}
      aria-describedby={described === '' ? undefined : described}
    >
      <legend className={styles.legend}>{legend}</legend>
      {hint === undefined ? null : (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
      {options.map((option) => (
        <label key={option.value} className={styles.option}>
          <input
            type="radio"
            className={styles.radio}
            name={id}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          {option.label}
        </label>
      ))}
      {error === undefined ? null : (
        <p id={`${id}-error`} className={styles.error}>
          {error}
        </p>
      )}
    </fieldset>
  )
}
