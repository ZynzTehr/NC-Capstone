// src/ui/parts/money-field.tsx
import type { ReactElement } from 'react'
import { noCardWord, unknownAmountWord } from '../../packages/domain'
import { describedBy } from './describe-ids'
import type { MoneyDraft } from './field-values'
import { invalidProps } from './field-error'
import styles from './money-field.module.css'

export type MoneyFieldProps = {
  id: string
  label: string
  hint?: string
  value: MoneyDraft
  onChange: (value: MoneyDraft) => void
  allowUnknown: boolean
  allowNoCard?: boolean
  error?: string
  /** From a width of 64em the box and its ticks sit on one line, as on the guided start. */
  inline?: boolean
}

export function MoneyField(props: MoneyFieldProps): ReactElement {
  const { id, label, hint, value, onChange, allowUnknown, allowNoCard, error, inline } = props
  const toggle = (choice: 'unknown' | 'noCard') => (checked: boolean) =>
    onChange({ text: value.text, choice: checked ? choice : 'typed' })
  return (
    <div {...invalidProps(styles.wrap, error)}>
      <fieldset className={styles.group}>
        <legend className={styles.legend}>{label}</legend>
        {hint === undefined ? null : (
          <p id={`${id}-hint`} className={styles.hint}>
            {hint}
          </p>
        )}
        <label htmlFor={id} className={styles.label}>
          Amount in dollars
        </label>
        <div className={inline === true ? styles.entry : undefined}>
          <input
            id={id}
            type="text"
            inputMode="decimal"
            className={styles.input}
            value={value.text}
            disabled={value.choice !== 'typed'}
            autoComplete="off"
            spellCheck={false}
            aria-label={`${label}: Amount in dollars`}
            aria-invalid={error === undefined ? undefined : true}
            aria-describedby={describedBy(id, hint, error)}
            onChange={(event) => onChange({ text: event.target.value, choice: 'typed' })}
          />
          {allowUnknown ? (
            <label className={styles.option}>
              <input
                type="checkbox"
                className={styles.box}
                aria-label={`${label}: ${unknownAmountWord}`}
                aria-describedby={error === undefined ? undefined : describedBy(id, hint, error)}
                checked={value.choice === 'unknown'}
                onChange={(event) => toggle('unknown')(event.target.checked)}
              />
              {unknownAmountWord}
            </label>
          ) : null}
          {allowNoCard === true ? (
            <label className={styles.option}>
              <input
                type="checkbox"
                className={styles.box}
                aria-describedby={error === undefined ? undefined : describedBy(id, hint, error)}
                checked={value.choice === 'noCard'}
                onChange={(event) => toggle('noCard')(event.target.checked)}
              />
              {noCardWord}
            </label>
          ) : null}
          {error === undefined ? null : (
            <p id={`${id}-error`} className={styles.error}>
              {error}
            </p>
          )}
        </div>
      </fieldset>
    </div>
  )
}
