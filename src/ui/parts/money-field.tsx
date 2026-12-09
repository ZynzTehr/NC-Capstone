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
  /** Enter's look in the redesign mockup (tickets 55 and 56): one box with a $ before the amount, the ticks as pills beside
   *  it, and the inner label "Amount in dollars" hidden from the eye because the legend already names the box. The input,
   *  the ticks and their names are the same native controls. 'panel' is the guided start's box (ticket 61, stage 3d): the same $
   *  inside the box and the same hidden inner label, with the ticks plain, as they are in an open option. */
  look?: 'stage' | 'panel'
}

/** The pill of Enter's look: a tick's label drawn as a rounded button, its native box still shown inside. */
export const pillClass: string = styles.pill ?? ''

export function MoneyField(props: MoneyFieldProps): ReactElement {
  const { id, label, hint, value, onChange, allowUnknown, allowNoCard, error, inline, look } = props
  const stage = look === 'stage'
  // Both looks draw a $ inside the box and hide the inner label: the legend above the box already names it.
  const signed = stage || look === 'panel'
  // The sign is always drawn outside the typed text, so a saved amount that holds its own $ shows its figure only. A $ with nothing
  // after it is shown as typed: the box is not made to look empty, and the mistake the screen flags for it is one the person sees.
  const withoutSign = value.text.replace(/^\s*\$\s*/, '')
  const shown = signed && withoutSign !== '' ? withoutSign : value.text
  const option = stage ? `${styles.option} ${pillClass}` : styles.option
  const entry = stage ? styles.stageEntry : signed ? styles.panelEntry : inline === true ? styles.entry : undefined
  const toggle = (choice: 'unknown' | 'noCard') => (checked: boolean) =>
    onChange({ text: value.text, choice: checked ? choice : 'typed' })
  const input = (className: string | undefined): ReactElement => (
    <input
      id={id}
      type="text"
      inputMode="decimal"
      className={className}
      value={shown}
      disabled={value.choice !== 'typed'}
      autoComplete="off"
      spellCheck={false}
      aria-label={`${label}: Amount in dollars`}
      aria-invalid={error === undefined ? undefined : true}
      aria-describedby={describedBy(id, hint, error)}
      onChange={(event) => onChange({ text: event.target.value, choice: 'typed' })}
    />
  )
  return (
    <div {...invalidProps(styles.wrap, error)}>
      <fieldset className={styles.group}>
        <legend className={styles.legend}>{label}</legend>
        {hint === undefined ? null : (
          <p id={`${id}-hint`} className={styles.hint}>
            {hint}
          </p>
        )}
        <label htmlFor={id} className={signed ? `${styles.label} ${styles.hiddenLabel}` : styles.label}>
          Amount in dollars
        </label>
        <div className={entry}>
          {signed ? (
            <span className={stage ? styles.sign : styles.panelSign} aria-hidden="true">
              $
            </span>
          ) : null}
          {input(stage ? `${styles.input} ${styles.stageInput}` : styles.input)}
          {allowUnknown ? (
            <label className={option}>
              <input
                type="checkbox"
                className={styles.box}
                aria-label={`${label}: ${unknownAmountWord}`}
                aria-describedby={error === undefined ? undefined : describedBy(id, hint, error)}
                checked={value.choice === 'unknown'}
                onChange={(event) => toggle('unknown')(event.target.checked)}
              />
              {stage ? <span>{unknownAmountWord}</span> : unknownAmountWord}
            </label>
          ) : null}
          {allowNoCard === true ? (
            <label className={option}>
              <input
                type="checkbox"
                className={styles.box}
                aria-describedby={error === undefined ? undefined : describedBy(id, hint, error)}
                checked={value.choice === 'noCard'}
                onChange={(event) => toggle('noCard')(event.target.checked)}
              />
              {stage ? <span>{noCardWord}</span> : noCardWord}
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
