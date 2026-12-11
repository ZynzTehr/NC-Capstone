// src/ui/parts/plan-end-field.tsx
// "When does this plan end?": a date field from Day 1 to Day 180, with "I'm not sure" as a tick beside it. Ticking it hides
// the field and shows the note. It holds no state: the draft owns the date and the tick.
import type { ReactElement } from 'react'
import {
  addDays,
  isLocalDate,
  MAX_PLAN_DAYS,
  planEndWords,
  planLengthUnsureLabel,
  planLengthUnsureNote,
} from '../../packages/domain'
import type { HelpMarkSpec } from '../wren/help-mark'
import { helpAttr, type TargetId } from '../wren/targets'
import { DateField } from './date-field'
import { invalidProps } from './field-error'
import styles from './plan-end-field.module.css'

export type PlanEndFieldProps = {
  /** The id of the date input. The tick's id and the note's id are built from it. */
  id: string
  /** Day 1 as typed, 'YYYY-MM-DD' or ''. The picker's first and last dates come from it. */
  start: string
  end: string
  unsure: boolean
  onEnd: (value: string) => void
  onUnsure: (on: boolean) => void
  error?: string
  /** An error that belongs to the tick: it shows beside it while the date field is hidden. */
  unsureError?: string
  /** For a row where the tick stands level with other first lines: its first sentence takes the weight of a field's label,
   *  and its top is the top of the first line. */
  level?: boolean
  /** The ids Wren points at: the date field, and the "I'm not sure" tick and its note (ticket 58). */
  help?: { end: TargetId; unsure: TargetId }
  /** Optional "?" word button beside the plan end label (ticket 58, stage D; placed on Enter only). */
  helpMark?: HelpMarkSpec
}

/** The tick's words as two lines: the first sentence, then the rest muted. The label keeps its full text. */
function unsureLines(): { first: string; rest: string } {
  const at = planLengthUnsureLabel.indexOf('. ')
  if (at < 0) return { first: planLengthUnsureLabel, rest: '' }
  return { first: planLengthUnsureLabel.slice(0, at + 1), rest: planLengthUnsureLabel.slice(at + 2) }
}

const describedByIds = (...ids: (string | null)[]): string | undefined => {
  const found = ids.filter((entry) => entry !== null)
  return found.length === 0 ? undefined : found.join(' ')
}

export const unsureNoteId = (id: string): string => `${id}-unsure-note`

export function PlanEndField(props: PlanEndFieldProps): ReactElement {
  const { id, start, end, unsure, onEnd, onUnsure, error, unsureError, level, help, helpMark } = props
  const valid = isLocalDate(start)
  const lines = unsureLines()
  return (
    <>
      {unsure ? null : (
        <DateField
          id={id}
          label={planEndWords.label}
          hint={planEndWords.hint}
          value={end}
          min={valid ? start : undefined}
          max={valid ? addDays(start, MAX_PLAN_DAYS - 1) : undefined}
          onChange={onEnd}
          error={error}
          help={help?.end}
          helpMark={helpMark}
        />
      )}
      <div
        className={level === true ? styles.unsureLevel : styles.unsure}
        {...(help === undefined ? {} : helpAttr(help.unsure))}
      >
        <div {...invalidProps(styles.tick, unsureError)}>
          <input
            id={`${id}-unsure`}
            type="checkbox"
            className={styles.tickBox}
            checked={unsure}
            aria-invalid={unsureError === undefined ? undefined : true}
            aria-describedby={describedByIds(
              unsure ? unsureNoteId(id) : null,
              unsureError === undefined ? null : `${id}-unsure-error`,
            )}
            onChange={(event) => onUnsure(event.target.checked)}
          />
          <label htmlFor={`${id}-unsure`} className={styles.tickLabel}>
            <span className={styles.tickFirst}>{lines.first}</span>
            {lines.rest === '' ? null : (
              <>
                {' '}
                <span
                  className={unsureError === undefined ? styles.tickMuted : `${styles.tickMuted} ${styles.tickOnTint}`}
                >
                  {lines.rest}
                </span>
              </>
            )}
          </label>
          {unsureError === undefined ? null : (
            <p id={`${id}-unsure-error`} className={styles.error}>
              {unsureError}
            </p>
          )}
        </div>
        {unsure ? <p id={unsureNoteId(id)}>{planLengthUnsureNote}</p> : null}
      </div>
    </>
  )
}
