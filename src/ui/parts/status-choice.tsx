// src/ui/parts/status-choice.tsx
import type { ReactElement } from 'react'
import { describedBy } from './describe-ids'
import { HelpMark, type HelpMarkSpec } from '../wren/help-mark'
import { helpAttr, type TargetId } from '../wren/targets'
import { invalidProps } from './field-error'
import styles from './status-choice.module.css'

export type StatusChoiceProps = {
  id: string
  legend: string
  hint?: string
  /** A disabled option cannot be chosen. Its `note` is written beside it and describes it. */
  options: { value: string; label: string; disabled?: boolean; note?: string }[]
  value: string | null
  onChange: (value: string) => void
  error?: string
  /** Ids of other elements that describe the group, read after its hint and error. */
  describedByIds?: string[]
  /** From a width of 64em the options sit side by side in a row that wraps, as on the guided start. */
  across?: boolean
  /** Enter's segmented control of the redesign mockup (tickets 55 and 56): the options in one box with an Ink frame, side
   *  by side in a row that wraps only when it must. The radios are visually hidden and kept, so their group, their names and
   *  their arrow keys are the same native controls; the focus ring is drawn on the segment. A disabled option's note is
   *  written under the box, not inside its segment. */
  look?: 'segments'
  /** The id Wren points at, set on the group's outer box (ticket 58). */
  help?: TargetId
  /** Optional "?" word button placed beside (never inside) the legend (ticket 58, stage D). */
  helpMark?: HelpMarkSpec
}

export function StatusChoice(props: StatusChoiceProps): ReactElement {
  const { id, legend, hint, options, value, onChange, error, describedByIds = [], across, look, help, helpMark } = props
  const layout = look === 'segments' ? styles.segments : across === true ? styles.across : undefined
  const described = [describedBy(id, hint, error), ...describedByIds].filter((x) => x !== undefined).join(' ')
  /** The group's hint and error, repeated on each option while the group is in error. */
  const inError = error === undefined ? undefined : describedBy(id, hint, error)
  return (
    <div {...invalidProps(styles.wrap, error)} {...(help === undefined ? {} : helpAttr(help))}>
      <fieldset
        id={id}
        className={styles.group}
        role="radiogroup"
        aria-invalid={error === undefined ? undefined : true}
        aria-describedby={described === '' ? undefined : described}
      >
        <legend className={helpMark === undefined ? styles.legend : styles.legendInline}>{legend}</legend>
        {helpMark === undefined ? null : (
          <span className={styles.legendMark}>
            <HelpMark {...helpMark} />
          </span>
        )}
        {hint === undefined ? null : (
          <p
            id={`${id}-hint`}
            className={helpMark === undefined ? styles.hint : `${styles.hint} ${styles.afterLegend}`}
          >
            {hint}
          </p>
        )}
        <div
          className={
            helpMark === undefined
              ? layout
              : layout === undefined
                ? styles.afterLegend
                : `${layout} ${styles.afterLegend}`
          }
        >
          {options.map((option) => (
            <div key={option.value} className={styles.optionRow}>
              <label className={styles.option}>
                <input
                  type="radio"
                  className={styles.radio}
                  name={id}
                  value={option.value}
                  checked={value === option.value}
                  disabled={option.disabled === true}
                  aria-describedby={
                    [option.note === undefined ? undefined : `${id}-${option.value}-note`, inError]
                      .filter((entry) => entry !== undefined)
                      .join(' ') || undefined
                  }
                  onChange={() => onChange(option.value)}
                />
                <span className={styles.optionLabel}>{option.label}</span>
              </label>
              {option.note === undefined || look === 'segments' ? null : (
                <p id={`${id}-${option.value}-note`} className={styles.note}>
                  {option.note}
                </p>
              )}
            </div>
          ))}
        </div>
        {look !== 'segments'
          ? null
          : options.map((option) =>
              option.note === undefined ? null : (
                <p key={option.value} id={`${id}-${option.value}-note`} className={styles.noteBelow}>
                  {option.note}
                </p>
              ),
            )}
        {error === undefined ? null : (
          <p id={`${id}-error`} className={styles.error}>
            {error}
          </p>
        )}
      </fieldset>
    </div>
  )
}
