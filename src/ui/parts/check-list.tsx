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
  /** The week sheet's tick list, as the mockup draws it: the legend in the serif, a light rule under each row. */
  ruled?: true
}

/** A group of native checkboxes. `values` holds the ticked options, in the order of `options`. */
export function CheckList(props: CheckListProps): ReactElement {
  const { id, legend, hint, options, values, onChange, error } = props
  const ruled = props.ruled === true
  const toggle = (value: string, ticked: boolean): void => {
    const next = ticked ? [...values, value] : values.filter((held) => held !== value)
    onChange(options.map((option) => option.value).filter((held) => next.includes(held)))
  }
  return (
    <fieldset
      id={id}
      className={ruled ? `${styles.group} ${styles.ruled}` : styles.group}
      aria-describedby={describedBy(id, hint, error)}
    >
      <legend className={styles.legend}>{legend}</legend>
      {options.map((option) => (
        <label key={option.value} className={ruled ? `${styles.option} ${styles.ruledRow}` : styles.option}>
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
