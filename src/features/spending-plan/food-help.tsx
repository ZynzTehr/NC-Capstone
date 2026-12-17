// src/features/spending-plan/food-help.tsx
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
  type OfficialLink,
} from '../../content/index'
import {
  foodComesFirst,
  foodHelpHint,
  forecast,
  formatAmount,
  runsShortDate,
  toForecastInput,
  type FoodHelpGate,
  type FoodHelpHint,
  type RentHelp,
} from '../../domain'
import controls from '../../design/primitives/controls.module.css'
import { ExternalLink } from '../../design/primitives/external-link'
import { SourceIndex } from '../../design/primitives/source-index'
import { useSession } from '../../app/session-store'
import { useNavigate } from '../../app/shell'
import { todayLocal } from '../../app/today'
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
      <h3 className={food.subHeading}>{words.calfreshHeading}</h3>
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
      <h3 className={food.subHeading}>{words.threeDaysHeading}</h3>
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

function ShortDayPart(props: { date: string; withoutPayShort: string | null }): ReactElement {
  const { date, withoutPayShort } = props
  return (
    <>
      <h3 className={food.subHeading}>{shortHeading(runsShortDate(date))}</h3>
      {withoutPayShort !== null && withoutPayShort !== date ? (
        <p className={food.muted}>
          That date counts your expected pay. Without new pay, your plan first runs short on{' '}
          {runsShortDate(withoutPayShort)}.
        </p>
      ) : null}
      <p>{words.foodBanks}</p>
      <ExternalLink link={foodFinderLink()} text={words.findFood} variant="plain" />
    </>
  )
}

/** The hint and the record's view of the limits, for the person's own numbers and today's date. */
function useFoodHint(): { hint: FoodHelpHint | null; view: CalfreshLimitsView } {
  const { session } = useSession()
  const view = calfreshLimitsView(readToday())
  let gate: FoodHelpGate = { kind: 'withdrawn' }
  if (view.kind === 'current') gate = { kind: 'current', limits: view.limits }
  if (view.kind === 'stale') gate = { kind: 'stale' }
  return { hint: foodHelpHint(session, gate), view }
}

/** Whether the picture draws "Food help you can ask for" first among its sections (ticket 57, stage 4, rows FH1 to FH4). The
 *  money picture places the section by this and by nothing else; the section's words, its links and every figure are the same
 *  wherever it sits. */
export function useFoodFirst(): boolean {
  return foodComesFirst(useFoodHint().hint)
}

/** The parts of the hint, in order. Absent when no part shows. */
export function FoodHelpSection(): ReactElement | null {
  const { session } = useSession()
  const { hint, view } = useFoodHint()
  if (hint === null) return null
  const baseInput = toForecastInput(session)
  const withoutPayShort =
    baseInput === null
      ? null
      : (forecast({ ...baseInput, pay: [] }).days.find((d) => {
          const c = d.combined
          return (c.kind === 'complete' || c.kind === 'partial') && c.cents < 0
        })?.date ?? null)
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
      {hint.shortOn === null ? null : <ShortDayPart date={hint.shortOn} withoutPayShort={withoutPayShort} />}
    </section>
  )
}

/** The official addresses for any outside links shown in Food help you can ask for (review-12). Absent when no outside
 *  link is shown on this screen, and screen-only to match the section above it. */
export function FoodHelpSources(): ReactElement | null {
  const { hint, view } = useFoodHint()
  if (hint === null) return null
  const links: OfficialLink[] = []
  const seen = new Set<string>()
  const add = (link: OfficialLink): void => {
    if (seen.has(link.id)) return
    seen.add(link.id)
    links.push(link)
  }
  if (hint.calfresh === 'stale' && view.kind === 'stale') {
    for (const link of view.sources) add(link)
  }
  if (hint.shortOn !== null) add(foodFinderLink())
  if (links.length === 0) return null
  return (
    <div className={`${styles.section} screen-only`}>
      <SourceIndex links={links} />
    </div>
  )
}
