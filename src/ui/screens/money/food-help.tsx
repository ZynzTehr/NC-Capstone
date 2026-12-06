// src/ui/screens/money/food-help.tsx
// "Food help you can ask for" on the money picture (ticket 51). It compares the person's own numbers with the official
// CalFresh limits for one person, says that only the county decides, and on a short day points to food banks.
// Nothing here changes a figure, a session or the printed sheet.
import type { ReactElement } from 'react'
import {
  calfreshLimitsView,
  foodFinderLink,
  foodHelpHintWords as words,
  rentLine,
  shortHeading,
  type CalfreshLimitsView,
} from '../../../packages/content/index'
import { foodHelpHint, formatAmount, runsShortDate, type FoodHelpGate, type RentHelp } from '../../../packages/domain'
import controls from '../../parts/controls.module.css'
import { ExternalLink } from '../../parts/external-link'
import { useSession } from '../../shell/session-store'
import { useNavigate } from '../../shell/shell'
import { todayLocal } from '../../shell/today'
import day from './day-panel.module.css'
import food from './food-help.module.css'
import styles from './money.module.css'

const HEADING_ID = 'money-food-help'

/** The device's date, or null when it cannot be read. The picture must still show with a broken clock. */
function readToday(): string | null {
  try {
    return todayLocal()
  } catch {
    return null
  }
}

/** The stale limits: S13 and the record's official sources stand in place of the figures. */
function StaleLimits(props: { stale: Extract<CalfreshLimitsView, { kind: 'stale' }> }): ReactElement {
  return (
    <>
      <p>{props.stale.warning}</p>
      {props.stale.sources.map((link) => (
        <ExternalLink key={link.id} link={link} variant="plain" />
      ))}
    </>
  )
}

/** The figure line is chosen by the hint's kind and drawn only when the record's view agrees: when the two disagree,
 *  no figure and no warning show. */
function CalfreshBody(props: {
  kind: 'underLimit' | 'limitOnly' | 'stale'
  limits: CalfreshLimitsView
}): ReactElement | null {
  const { kind, limits } = props
  if (kind === 'stale') return limits.kind === 'stale' ? <StaleLimits stale={limits} /> : null
  if (limits.kind !== 'current') return null
  return <p>{kind === 'underLimit' ? words.incomeUnder : words.limitOnly}</p>
}

function CalfreshPart(props: { kind: 'underLimit' | 'limitOnly' | 'stale'; limits: CalfreshLimitsView }): ReactElement {
  const navigate = useNavigate()
  const body = <CalfreshBody kind={props.kind} limits={props.limits} />
  return (
    <>
      <h3 className={day.subHeading}>{words.calfreshHeading}</h3>
      {body}
      <p>{words.countyDecides}</p>
      <button type="button" className={controls.plain} onClick={() => navigate('routes')}>
        {words.apply}
      </button>
    </>
  )
}

/** S12 with S8a or S8b, then S14a or S14b. The amounts are the person's own and stay on this screen. */
function ThreeDaysPart(props: {
  kind: 'incomeUnder' | 'incomeUnknown' | null
  rent: RentHelp | undefined
}): ReactElement {
  const { kind, rent } = props
  return (
    <>
      <h3 className={day.subHeading}>{words.threeDaysHeading}</h3>
      {kind === null ? null : (
        <p>{kind === 'incomeUnder' ? words.threeDaysIncomeUnder : words.threeDaysIncomeUnknown}</p>
      )}
      {rent === undefined ? null : (
        <p>
          {rentLine(
            rent.kind,
            formatAmount({ kind: 'known', cents: rent.rentCents }),
            formatAmount({ kind: 'known', cents: rent.cents }),
          )}
        </p>
      )}
    </>
  )
}

function ShortDayPart(props: { date: string }): ReactElement {
  return (
    <>
      <h3 className={day.subHeading}>{shortHeading(runsShortDate(props.date))}</h3>
      <p>{words.foodBanks}</p>
      <ExternalLink link={foodFinderLink()} text={words.findFood} variant="plain" />
    </>
  )
}

/** The parts of the hint, in order. Absent when no part shows. */
export function FoodHelpSection(): ReactElement | null {
  const { session } = useSession()
  const view = calfreshLimitsView(readToday())
  let gate: FoodHelpGate = { kind: 'withdrawn' }
  if (view.kind === 'current') gate = { kind: 'current', limits: view.limits }
  if (view.kind === 'stale') gate = { kind: 'stale' }
  const hint = foodHelpHint(session, gate)
  if (hint === null) return null
  return (
    <section aria-labelledby={HEADING_ID} className={`${styles.section} screen-only`}>
      <h2 id={HEADING_ID} className={styles.sectionHeading}>
        {words.heading}
      </h2>
      {hint.calfresh === null && hint.threeDays === null && hint.rent === undefined ? null : (
        <p className={food.muted}>{words.oneHousehold}</p>
      )}
      {hint.calfresh === null ? null : <CalfreshPart kind={hint.calfresh} limits={view} />}
      {hint.threeDays === null && hint.rent === undefined ? null : (
        <ThreeDaysPart kind={hint.threeDays} rent={hint.rent} />
      )}
      {hint.shortOn === null ? null : <ShortDayPart date={hint.shortOn} />}
    </section>
  )
}
