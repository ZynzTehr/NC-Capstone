// src/ui/screens/week-sheet/week-sheet.tsx
// My week sheet: one screen. The tick list and the actions are in a column beside the paper, and the paper changes as
// boxes are ticked, so it is the preview and the person presses Print on the same screen. The sheet is built from the
// ticks and the session, as the printer gets it. This screen holds the ticks and builds nothing else.
import { useEffect, useState, type ReactElement } from 'react'
import {
  actionLabel,
  type ApplicationFact,
  type WeekSheetOptions,
  type WeekSheetSection,
} from '../../../packages/sheets/index'
import { toForecastInput, toReturnValues } from '../../../packages/domain'
import { useGuideChrome } from '../../guide/guide-chrome'
import { CheckList } from '../../parts/check-list'
import { usePrivateSave } from '../../private-save/private-save-context'
import controls from '../../parts/controls.module.css'
import { fictionalTagText } from '../../parts/eyebrow-words'
import { SheetView } from '../../parts/sheet-view'
import { SideGrid } from '../../parts/side-grid'
import { useLockOnPrint } from '../../shell/lock-on-print'
import { useGuideQuestion, useMemory } from '../../shell/memory'
import type { ScreenId } from '../../shell/screen-ids'
import { useSession } from '../../shell/session-store'
import { ScreenHeading } from '../../shell/screen-heading'
import { useNavigate } from '../../shell/shell'
import { buildSheet, noHeld } from '../preview/build-sheet'
import { printSheet } from '../preview/print-sheet'
import { planWeeksNotice, sectionOptionsFor, startSectionsFor } from './section-options'
import styles from './week-sheet.module.css'
import { helpAttr } from '../../wren/targets'

const FACT_OPTIONS: { value: ApplicationFact; label: string }[] = [
  { value: 'cash', label: 'Cash on hand' },
  { value: 'card', label: 'Card money, with access and the day counted' },
  { value: 'expectedPay', label: 'Expected pay, marked not received' },
]
const NOTHING_CHOSEN = 'Choose at least one part to print.'
const NO_RECORD_CHOSEN = 'Choose at least one record, or untick action summaries.'
const AFTER_PRINT =
  'If nothing printed, choose Copy by hand instead and write the boxed lines on paper. Your work is still here.'
const AFTER_PRINT_PLAIN = 'If nothing printed, your work is still here.'
const SECTIONS_ID = 'sections'
const RECORDS_ID = 'actionRecords'
const NOTES_ID = 'actionNotes'

export function WeekSheetScreen(): ReactElement | null {
  const navigate = useNavigate()
  const chrome = useGuideChrome()
  const save = usePrivateSave()
  const memory = useMemory()
  const guideQuestion = useGuideQuestion()
  const { session, dispatch } = useSession()
  const held = memory.subject.sheet
  const options = sectionOptionsFor(memory.session)
  const weeksNotice = planWeeksNotice(memory.session)
  // A held choice is read through the boxes shown now, so a tick for a box that is not shown is ignored.
  const [sections, setSections] = useState<string[]>(() =>
    held !== null && held.kind === 'weekSheet' && held.options !== undefined
      ? held.options.sections.filter((value) => options.some((option) => option.value === value))
      : startSectionsFor(memory.session, save.deviceChoice === 'shared'),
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
  const [asked, setAsked] = useState(false)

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

  const chosen = options.filter((option) => sections.includes(option.value)).map((option) => option.value)
  const pickedRecords = memory.session.actionRecords.filter((record) => records.includes(record.id))
  const withActions = chosen.includes('actionSummaries')

  /** The choice for these parts, as the printer gets it. */
  const optionsFor = (parts: WeekSheetSection[]): WeekSheetOptions => ({
    sections: parts,
    applicationFacts: parts.includes('applicationSummary')
      ? FACT_OPTIONS.filter((option) => facts.includes(option.value)).map((option) => option.value)
      : [],
    ...(parts.includes('actionSummaries')
      ? {
          actionIds: pickedRecords.map((record) => record.id),
          noteIds: pickedRecords.filter((record) => record.note !== null && notes.includes(record.id)).map((r) => r.id),
        }
      : {}),
  })

  // The paper beside the ticks. While the action summaries have no record chosen the paper leaves them out, and the
  // press of Print or Copy by hand says why. The sheet is built from the session as it is now.
  const live = chosen.filter((value) => value !== 'actionSummaries' || pickedRecords.length > 0)
  const sheet =
    live.length === 0 || toReturnValues(session) === null
      ? null
      : buildSheet({ kind: 'weekSheet', ref: null, options: optionsFor(live) }, session, false, {
          ...noHeld,
          guideQuestion: guideQuestion.read(),
        })
  // A print from the browser's own menu fixes the plan dates only while there is a sheet on the paper to print.
  useLockOnPrint(sheet !== null)

  if (toReturnValues(memory.session) === null) return null

  /** The choice to print or copy, or null after saying what is missing. */
  const ready = (): WeekSheetOptions | null => {
    if (chosen.length === 0) {
      setError(NOTHING_CHOSEN)
      askFocus(SECTIONS_ID)
      return null
    }
    if (withActions && pickedRecords.length === 0) {
      setRecordError(NO_RECORD_CHOSEN)
      askFocus(RECORDS_ID)
      return null
    }
    return optionsFor(chosen)
  }

  const print = (): void => {
    if (ready() === null) return
    printSheet({ filled: true, dispatch, print: () => window.print() })
    setAsked(true)
  }

  const copyable = sheet !== null && sheet.sections.some((section) => section.copyByHand)
  const boxed = sheet !== null && sheet.sections.some((section) => section.boxed)
  const hasPicture = toForecastInput(memory.session) !== null
  /** Leaving for another screen keeps the ticks in memory, so a way back to this screen finds the boxes as they were. */
  const leave = (to: ScreenId): void => {
    navigate(to, { sheet: { kind: 'weekSheet', ref: null, options: optionsFor(chosen) } })
  }

  return (
    <>
      <div className="screen-only">
        <ScreenHeading>My week sheet</ScreenHeading>
        <p className={styles.lead}>This is what the printer gets.</p>
      </div>
      <SideGrid
        placement="left"
        side={
          <div className={`screen-only ${styles.side}`} data-sheet-controls="">
            <CheckList
              id={SECTIONS_ID}
              help="sheet-sections"
              legend="What prints on my sheet"
              options={options}
              values={sections}
              ruled
              onChange={(next) => {
                setSections(next)
                setError('')
                setAsked(false)
                if (!next.includes('actionSummaries')) setRecordError('')
              }}
              error={error === '' ? undefined : error}
            />
            {weeksNotice !== null && sections.includes('costs') ? <p>{weeksNotice}</p> : null}
            {sections.includes('resumeCode') ? (
              <p>
                The return code holds your plan dates, balances, bills and expected pay, and leaves out Wren chats and
                free-text notes. It is not encrypted — anyone who sees it can read those figures.
              </p>
            ) : null}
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
            <output className={styles.status}>
              {error === ''
                ? recordError === ''
                  ? asked
                    ? boxed
                      ? AFTER_PRINT
                      : AFTER_PRINT_PLAIN
                    : ''
                  : recordError
                : error}
            </output>
            <div className={styles.actions}>
              <button
                type="button"
                className={`${controls.primary} ${styles.print}`}
                onClick={print}
                {...helpAttr('sheet-print')}
              >
                Print this sheet
              </button>
              <p className={styles.closing}>
                {save.deviceChoice === 'shared'
                  ? 'On a shared printer, collect every page from the tray and clear this tab before you leave.'
                  : 'Keep the paper and its return values. A website address alone does not bring my work back.'}
              </p>
              <button type="button" className={controls.plain} onClick={chrome.openSaveOptions}>
                Save options
              </button>
              {hasPicture ? (
                <button type="button" className={controls.choice} onClick={() => leave('picture')}>
                  Back to my money picture
                </button>
              ) : null}
              <button type="button" className={controls.plain} onClick={() => leave('enter')}>
                Change my money and costs
              </button>
              <button
                type="button"
                className={controls.plain}
                onClick={() => navigate('sheet', { sheet: { kind: 'blankWeekSheet', ref: null } })}
              >
                Use a blank handwriting sheet
              </button>
              <button type="button" className={controls.plain} onClick={() => leave('record')}>
                Record what happened
              </button>
              {copyable ? (
                <button
                  type="button"
                  className={controls.plain}
                  onClick={() => {
                    const chosenNow = ready()
                    if (chosenNow !== null)
                      navigate('copy', { sheet: { kind: 'weekSheet', ref: null, options: chosenNow } })
                  }}
                >
                  Copy by hand instead
                </button>
              ) : null}
              <button type="button" className={controls.plain} onClick={() => leave('start')}>
                Back to start
              </button>
            </div>
          </div>
        }
        rest={
          <div className={styles.desk} data-desk="">
            {sheet === null ? (
              <div className={`screen-only ${styles.empty}`} aria-hidden="true">
                {chosen.length === 0 ? NOTHING_CHOSEN : NO_RECORD_CHOSEN}
              </div>
            ) : (
              <div className={styles.paper}>
                {session.fictional === null ? null : (
                  <span className={`screen-only ${styles.stamp}`} aria-hidden="true" data-paper-stamp="">
                    {fictionalTagText(session.fictional)}
                  </span>
                )}
                <SheetView sheet={sheet} />
              </div>
            )}
          </div>
        }
      />
    </>
  )
}
