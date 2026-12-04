// src/ui/parts/check-list.tsx
import type { ReactElement } from 'react'
import { describedBy } from './describe-ids'
import styles from './check-list.module.css'

export type CheckListProps = {
  id: string
  legend: string
  hint?: string
  options: { value: string; label: string }[]
  values: string[]
  onChange: (values: string[]) => void
  error?: string
}

/** A group of native checkboxes. `values` holds the ticked options, in the order of `options`. */
export function CheckList(props: CheckListProps): ReactElement {
  const { id, legend, hint, options, values, onChange, error } = props
  const toggle = (value: string, ticked: boolean): void => {
    const next = ticked ? [...values, value] : values.filter((held) => held !== value)
    onChange(options.map((option) => option.value).filter((held) => next.includes(held)))
  }
  return (
    <fieldset id={id} className={styles.group} aria-describedby={describedBy(id, hint, error)}>
      <legend className={styles.legend}>{legend}</legend>
      {options.map((option) => (
        <label key={option.value} className={styles.option}>
          <input
            type="checkbox"
            className={styles.box}
            name={id}
            value={option.value}
            aria-describedby={error === undefined ? undefined : describedBy(id, hint, error)}
            checked={values.includes(option.value)}
            onChange={(event) => toggle(option.value, event.currentTarget.checked)}
          />
          {option.label}
        </label>
      ))}
      {hint === undefined ? null : (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
      {error === undefined ? null : (
        <p id={`${id}-error`} className={styles.error}>
          {error}
        </p>
      )}
    </fieldset>
  )
}
