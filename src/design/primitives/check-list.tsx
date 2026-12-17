// src/design/primitives/check-list.tsx
import type { ReactElement } from 'react'
import { helpAttr, type TargetId } from './targets'
import { describedBy } from './describe-ids'
import styles from './check-list.module.css'

export type CheckListProps = {
  id: string
  legend: string
  hint?: string
  options: { value: string; label: string; description?: string }[]
  values: string[]
  onChange: (values: string[]) => void
  error?: string
  /** The week sheet's tick list, as the mockup draws it: the legend in the serif, a light rule under each row. */
  ruled?: true
  /** The id Wren points at, set on the group's legend: a group can be taller than the window, and its ring would hide the card. */
  help?: TargetId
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
      <legend className={styles.legend} {...(props.help === undefined ? {} : helpAttr(props.help))}>
        {legend}
      </legend>
      {options.map((option) => {
        const boxId = `${id}-${option.value}`
        const descriptionId = `${boxId}-description`
        const described = [
          ...(option.description === undefined ? [] : [descriptionId]),
          ...(error === undefined ? [] : [describedBy(id, hint, error) ?? '']),
        ].join(' ')
        const box = (
          <input
            id={boxId}
            type="checkbox"
            className={styles.box}
            name={id}
            value={option.value}
            aria-describedby={described === '' ? undefined : described}
            checked={values.includes(option.value)}
            onChange={(event) => toggle(option.value, event.currentTarget.checked)}
          />
        )
        // A row with a description keeps the description outside the label, so it describes the box and is not part of
        // its name. The label still names the box, and a press on the title still ticks it.
        return ruled ? (
          <div key={option.value} className={styles.tick}>
            {box}
            <label htmlFor={boxId} className={styles.tickTitle}>
              {option.label}
            </label>
            {option.description === undefined ? null : (
              <small id={descriptionId} className={styles.tickDescription}>
                {option.description}
              </small>
            )}
          </div>
        ) : (
          <label key={option.value} className={styles.option}>
            {box}
            {option.label}
          </label>
        )
      })}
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
