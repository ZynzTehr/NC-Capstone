// src/ui/screens/week-sheet/week-sheet.tsx
// My week sheet: the person chooses which parts print. This screen builds no sheet and reads no clock.
import { useEffect, useState, type ReactElement } from 'react'
import {
  weekSheetFigures,
  type ApplicationFact,
  type WeekSheetOptions,
  type WeekSheetSection,
} from '../../../packages/sheets/index'
import { CheckList } from '../../parts/check-list'
import controls from '../../parts/controls.module.css'
import { ProjectedAmount } from '../../parts/projected-amount'
import { useMemory } from '../../shell/memory'
import { ScreenHeading } from '../../shell/screen-heading'
import { useNavigate } from '../../shell/shell'
import styles from './week-sheet.module.css'

const SECTION_OPTIONS: { value: WeekSheetSection; label: string }[] = [
  { value: 'balances', label: 'Balances and plan dates' },
  { value: 'costs', label: 'Costs and the day-by-day table' },
  { value: 'firstGap', label: 'First gap and payment restrictions' },
  { value: 'returnBlock', label: 'Return values, to continue on the website' },
  { value: 'handwriting', label: 'Handwriting space' },
  { value: 'applicationSummary', label: 'Facts for an official application (money on hand, not income)' },
]
const FACT_OPTIONS: { value: ApplicationFact; label: string }[] = [
  { value: 'cash', label: 'Cash on hand' },
  { value: 'card', label: 'Card money, with access and the day counted' },
  { value: 'expectedPay', label: 'Expected pay, marked not received' },
]
const START_SECTIONS: WeekSheetSection[] = ['balances', 'costs', 'firstGap', 'returnBlock', 'handwriting']
const NOTHING_CHOSEN = 'Choose at least one part to print.'
const SECTIONS_ID = 'sections'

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
  const [sections, setSections] = useState<string[]>(() =>
    held !== null && held.kind === 'weekSheet' && held.options !== undefined ? held.options.sections : START_SECTIONS,
  )
  const [facts, setFacts] = useState<string[]>(() =>
    held !== null && held.kind === 'weekSheet' && held.options !== undefined ? held.options.applicationFacts : [],
  )
  const [error, setError] = useState('')
  const figures = weekSheetFigures(memory.session)

  useEffect(() => {
    if (error === '') return
    document.getElementById(SECTIONS_ID)?.querySelector('input')?.focus()
  }, [error])

  if (figures === null) return null

  const preview = (): void => {
    const chosen = SECTION_OPTIONS.filter((option) => sections.includes(option.value)).map((option) => option.value)
    if (chosen.length === 0) {
      setError(NOTHING_CHOSEN)
      return
    }
    const options: WeekSheetOptions = {
      sections: chosen,
      applicationFacts: chosen.includes('applicationSummary')
        ? FACT_OPTIONS.filter((option) => facts.includes(option.value)).map((option) => option.value)
        : [],
    }
    navigate('sheet', { sheet: { kind: 'weekSheet', ref: null, options } })
  }

  return (
    <>
      <ScreenHeading>My week sheet</ScreenHeading>
      <div className={styles.lead}>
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
        options={SECTION_OPTIONS}
        values={sections}
        onChange={(next) => {
          setSections(next)
          setError('')
        }}
        error={error === '' ? undefined : error}
      />
      {sections.includes('applicationSummary') ? (
        <CheckList
          id="applicationFacts"
          legend="Which facts print"
          options={FACT_OPTIONS}
          values={facts}
          onChange={setFacts}
        />
      ) : null}
      <output className={styles.status}>{error}</output>
      <button type="button" className={controls.primary} onClick={preview}>
        Preview and print
      </button>
      <button
        type="button"
        className={controls.plain}
        onClick={() => navigate('sheet', { sheet: { kind: 'blankWeekSheet', ref: null } })}
      >
        Use a blank handwriting sheet
      </button>
      <button type="button" className={controls.plain} onClick={() => navigate('enter')}>
        Change my money and costs
      </button>
      <p className={styles.closing}>
        Keep the paper and its return values. A website address alone does not bring my work back.
      </p>
    </>
  )
}
