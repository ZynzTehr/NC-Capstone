// src/design/primitives/day-picker.tsx
// Accessible plan-day selector backed by CustomSelect (replacing native <select>).
import type { ReactElement } from 'react'
import { dayLabel, planWindow, type LocalDate, type PlanWindow } from '../../domain'
import { CustomSelect, type SelectOption } from './custom-select'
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
  /** Called with the field's outer box when it is put on the page and with null when it is taken off. */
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
  const labelId = `${id}-label`
  const options: SelectOption[] = [
    { value: NONE, label: 'Choose a day' },
    ...(plan === null ? [] : days.map((entry) => ({ value: DAY + entry.date, label: dayLabel(plan, entry.date) }))),
    ...(planEndLabel === undefined ? [] : [{ value: PLAN_END, label: planEndLabel }]),
    ...(otherDate === undefined ? [] : [{ value: OTHER, label: otherDate.optionLabel }]),
    ...(unknownLabel === undefined ? [] : [{ value: UNKNOWN, label: unknownLabel }]),
  ]

  return (
    <div {...invalidProps(styles.field, error)} {...(rootRef === undefined ? {} : { ref: rootRef })}>
      <span id={labelId} className={styles.label}>
        {label}
      </span>
      {hint === undefined ? null : (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
      <CustomSelect
        id={id}
        labelledBy={labelId}
        options={options}
        value={selectValue(value)}
        disabled={plan === null}
        invalid={error !== undefined}
        describedBy={describedBy(id, hint, error)}
        errorNode={
          error === undefined ? undefined : (
            <p id={`${id}-error`} className={styles.error}>
              {error}
            </p>
          )
        }
        onChange={(next) => onChange(draftOfSelect(next))}
      />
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
