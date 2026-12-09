// src/ui/parts/day-picker.tsx
import type { ReactElement } from 'react'
import { dayLabel, planWindow, type LocalDate, type PlanWindow } from '../../packages/domain'
import { DateField } from './date-field'
import { describedBy } from './describe-ids'
import type { DayDraft } from './field-values'
import { invalidProps } from './field-error'
import styles from './day-picker.module.css'

export type DayPickerProps = {
  id: string
  label: string
  hint?: string
  plan: PlanWindow | null
  from?: LocalDate
  value: DayDraft
  onChange: (value: DayDraft) => void
  otherDate?: { optionLabel: string; fieldLabel: string }
  unknownLabel?: string
  planEndLabel?: string
  error?: string
  /** Called with the field's outer box when it is put on the page and with null when it is taken off. Its identity must not change
   *  from one render to the next. */
  rootRef?: (element: HTMLDivElement | null) => void
}

const NONE = 'none'
const OTHER = 'other'
const UNKNOWN = 'unknown'
const PLAN_END = 'planEnd'
const DAY = 'day:'

function selectValue(value: DayDraft): string {
  switch (value.kind) {
    case 'none':
      return NONE
    case 'day':
      return DAY + value.date
    case 'other':
      return OTHER
    case 'unknown':
      return UNKNOWN
    case 'planEnd':
      return PLAN_END
    default:
      throw new Error('day-picker: unrecognised day draft')
  }
}

function draftOfSelect(text: string): DayDraft {
  if (text.startsWith(DAY)) return { kind: 'day', date: text.slice(DAY.length) }
  if (text === OTHER) return { kind: 'other', date: '' }
  if (text === UNKNOWN) return { kind: 'unknown' }
  if (text === PLAN_END) return { kind: 'planEnd' }
  return { kind: 'none' }
}

export function DayPicker(props: DayPickerProps): ReactElement {
  const { id, label, plan, from, value, onChange, otherDate, unknownLabel, planEndLabel, error, rootRef } = props
  const hint = plan === null ? 'Enter Day 1 first.' : props.hint
  const days = plan === null ? [] : planWindow(plan).days.filter((entry) => from === undefined || entry.date >= from)
  return (
    <div {...invalidProps(styles.field, error)} {...(rootRef === undefined ? {} : { ref: rootRef })}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {hint === undefined ? null : (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
      <select
        id={id}
        className={`${styles.input} ${styles.select}`}
        value={selectValue(value)}
        disabled={plan === null}
        aria-invalid={error === undefined ? undefined : true}
        aria-describedby={describedBy(id, hint, error)}
        onChange={(event) => onChange(draftOfSelect(event.target.value))}
      >
        <option value={NONE}>Choose a day</option>
        {plan === null
          ? null
          : days.map((entry) => (
              <option key={entry.date} value={DAY + entry.date}>
                {dayLabel(plan, entry.date)}
              </option>
            ))}
        {planEndLabel === undefined ? null : <option value={PLAN_END}>{planEndLabel}</option>}
        {otherDate === undefined ? null : <option value={OTHER}>{otherDate.optionLabel}</option>}
        {unknownLabel === undefined ? null : <option value={UNKNOWN}>{unknownLabel}</option>}
      </select>
      {error === undefined ? null : (
        <p id={`${id}-error`} className={styles.error}>
          {error}
        </p>
      )}
      {value.kind === 'other' && otherDate !== undefined ? (
        <div className={styles.date}>
          <DateField
            id={`${id}-date`}
            label={otherDate.fieldLabel}
            value={value.date}
            onChange={(date) => onChange({ kind: 'other', date })}
          />
        </div>
      ) : null}
    </div>
  )
}
