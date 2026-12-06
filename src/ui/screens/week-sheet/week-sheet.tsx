// src/ui/screens/week-sheet/week-sheet.tsx
// My week sheet: the person chooses which parts print. This screen builds no sheet and reads no clock.
import { useEffect, useState, type ReactElement } from 'react'
import {
  actionLabel,
  weekSheetFigures,
  type ApplicationFact,
  type WeekSheetOptions,
} from '../../../packages/sheets/index'
import { CheckList } from '../../parts/check-list'
import controls from '../../parts/controls.module.css'
import surface from '../../parts/surface.module.css'
import { ProjectedAmount } from '../../parts/projected-amount'
import { useMemory } from '../../shell/memory'
import { ScreenHeading } from '../../shell/screen-heading'
import { useNavigate } from '../../shell/shell'
import { planWeeksNotice, sectionOptionsFor, startSectionsFor } from './section-options'
import styles from './week-sheet.module.css'

const FACT_OPTIONS: { value: ApplicationFact; label: string }[] = [
  { value: 'cash', label: 'Cash on hand' },
  { value: 'card', label: 'Card money, with access and the day counted' },
  { value: 'expectedPay', label: 'Expected pay, marked not received' },
]
const NOTHING_CHOSEN = 'Choose at least one part to print.'
const NO_RECORD_CHOSEN = 'Choose at least one record, or untick action summaries.'
const SECTIONS_ID = 'sections'
const RECORDS_ID = 'actionRecords'
const NOTES_ID = 'actionNotes'

function Row(props: { label: string; children: ReactElement | string }): ReactElement {
  return (
    <div className={styles.row}>
      <span className={styles.label}>{props.label}</span>
      <span className={styles.value}>{props.children}</span>
    </div>
  )
}

export function WeekSheetScreen(): ReactElement | null {
  const navigate = useNavigate()
  const memory = useMemory()
  const held = memory.subject.sheet
  const options = sectionOptionsFor(memory.session)
  const weeksNotice = planWeeksNotice(memory.session)
  // A held choice is read through the boxes shown now, so a tick for a box that is not shown is ignored.
  const [sections, setSections] = useState<string[]>(() =>
    held !== null && held.kind === 'weekSheet' && held.options !== undefined
      ? held.options.sections.filter((value) => options.some((option) => option.value === value))
      : startSectionsFor(memory.session),
  )
  const [facts, setFacts] = useState<string[]>(() =>
    held !== null && held.kind === 'weekSheet' && held.options !== undefined ? held.options.applicationFacts : [],
  )
  // Ids that no longer name a record are dropped when the screen opens.
  const recordIds = memory.session.actionRecords.map((record) => record.id)
  const heldOptions = held !== null && held.kind === 'weekSheet' ? held.options : undefined
  const [records, setRecords] = useState<string[]>(() =>
    (heldOptions?.actionIds ?? []).filter((id) => recordIds.includes(id)),
  )
  const [notes, setNotes] = useState<string[]>(() =>
    (heldOptions?.noteIds ?? []).filter((id) =>
      memory.session.actionRecords.some((r) => r.id === id && r.note !== null),
    ),
  )
  const [error, setError] = useState('')
  const [recordError, setRecordError] = useState('')
  const figures = weekSheetFigures(memory.session)

  // Each failed press asks for focus again, so a second press with nothing changed moves focus again.
  const [focusAsk, setFocusAsk] = useState<{ id: string; n: number } | null>(null)
  useEffect(() => {
    if (focusAsk === null) return
    document.getElementById(focusAsk.id)?.querySelector('input')?.focus()
  }, [focusAsk])
  const askFocus = (id: string): void => setFocusAsk((previous) => ({ id, n: (previous?.n ?? 0) + 1 }))

  const noteOptions = memory.session.actionRecords.flatMap((record, index) =>
    records.includes(record.id) && record.note !== null
      ? [{ value: record.id, label: `Note for record ${index + 1}` }]
      : [],
  )

  if (figures === null) return null

  const preview = (): void => {
    const chosen = options.filter((option) => sections.includes(option.value)).map((option) => option.value)
    if (chosen.length === 0) {
      setError(NOTHING_CHOSEN)
      askFocus(SECTIONS_ID)
      return
    }
    const pickedRecords = memory.session.actionRecords.filter((record) => records.includes(record.id))
    const withActions = chosen.includes('actionSummaries')
    if (withActions && pickedRecords.length === 0) {
      setRecordError(NO_RECORD_CHOSEN)
      askFocus(RECORDS_ID)
      return
    }
    const printed: WeekSheetOptions = {
      sections: chosen,
      applicationFacts: chosen.includes('applicationSummary')
        ? FACT_OPTIONS.filter((option) => facts.includes(option.value)).map((option) => option.value)
        : [],
      ...(withActions
        ? {
            actionIds: pickedRecords.map((record) => record.id),
            noteIds: pickedRecords
              .filter((record) => record.note !== null && notes.includes(record.id))
              .map((r) => r.id),
          }
        : {}),
    }
    navigate('sheet', { sheet: { kind: 'weekSheet', ref: null, options: printed } })
  }

  return (
    <>
      <ScreenHeading>My week sheet</ScreenHeading>
      <div className={`${surface.card} ${styles.lead}`} data-sheet-lead="">
        <Row label="Usable total">
          <ProjectedAmount money={figures.usableTotal} />
        </Row>
        <Row label={figures.endLabel}>
          <ProjectedAmount money={figures.end} />
        </Row>
        <Row label="First short day">{figures.firstShort}</Row>
      </div>
      <CheckList
        id={SECTIONS_ID}
        legend="What prints on my sheet"
        hint="Leave the return values off a sheet meant for a helper."
        options={options}
        values={sections}
        ruled
        onChange={(next) => {
          setSections(next)
          setError('')
          if (!next.includes('actionSummaries')) setRecordError('')
        }}
        error={error === '' ? undefined : error}
      />
      {weeksNotice !== null && sections.includes('costs') ? <p>{weeksNotice}</p> : null}
      {sections.includes('applicationSummary') ? (
        <CheckList
          id="applicationFacts"
          legend="Which facts print"
          ruled
          options={FACT_OPTIONS}
          values={facts}
          onChange={setFacts}
        />
      ) : null}
      {sections.includes('actionSummaries') ? (
        <CheckList
          id={RECORDS_ID}
          legend="Which records print"
          ruled
          options={memory.session.actionRecords.map((record, index) => ({
            value: record.id,
            label: `Record ${index + 1}: ${actionLabel(record)}`,
          }))}
          values={records}
          onChange={(next) => {
            setRecords(next)
            setRecordError('')
          }}
          error={recordError === '' ? undefined : recordError}
        />
      ) : null}
      {sections.includes('actionSummaries') && noteOptions.length > 0 ? (
        <CheckList
          id={NOTES_ID}
          legend="Which notes print"
          ruled
          hint="A note prints only when ticked here."
          options={noteOptions}
          values={notes}
          onChange={setNotes}
        />
      ) : null}
      <output className={styles.status}>{error === '' ? recordError : error}</output>
      <button type="button" className={controls.primary} onClick={preview}>
        Preview and print
      </button>
      <button
        type="button"
        className={`${controls.plain} ${styles.stacked}`}
        onClick={() => navigate('sheet', { sheet: { kind: 'blankWeekSheet', ref: null } })}
      >
        Use a blank handwriting sheet
      </button>
      <button type="button" className={`${controls.plain} ${styles.stacked}`} onClick={() => navigate('record')}>
        Record what happened
      </button>
      <button type="button" className={`${controls.plain} ${styles.stacked}`} onClick={() => navigate('enter')}>
        Change my money and costs
      </button>
      <p className={styles.closing}>
        Keep the paper and its return values. A website address alone does not bring my work back.
      </p>
    </>
  )
}
