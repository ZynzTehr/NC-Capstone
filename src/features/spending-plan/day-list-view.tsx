// src/features/spending-plan/day-list-view.tsx
// Seven-day paged list view inside the Money by day notebook with inline day breakdown.
import { Fragment, type ReactElement } from 'react'
import type { LocalDate, Session } from '../../domain'
import {
  balancePhrase,
  dayReceipt,
  isShort,
  shortDate,
  shortDayHeading,
  type SpendingPlanData,
  type SpendingPlanView,
} from '../../domain/spending-plan'
import { GuideIcon } from '../../design/layout/guide-icons'
import { PAY_NAMED } from '../../app/memory'
import type { Navigate } from '../../app/shell'
import { DayBreakdown } from './day-breakdown'
import calStyles from './day-calendar.module.css'
import styles from './day-list.module.css'
import shared from './money.module.css'

export function DayListView(props: {
  session: Session
  plan: SpendingPlanData
  activeForecast: SpendingPlanView
  activeDay: LocalDate
  activeWithPay: boolean
  listExpanded: boolean
  receipt: ReturnType<typeof dayReceipt>
  onSelectDay: (date: LocalDate) => void
  onSetListExpanded: (next: boolean | ((open: boolean) => boolean)) => void
  onReviewBills: (trigger: HTMLElement) => void
  onNavigate: Navigate
}): ReactElement {
  const {
    session,
    plan,
    activeForecast,
    activeDay,
    activeWithPay,
    listExpanded,
    receipt,
    onSelectDay,
    onSetListExpanded,
    onReviewBills,
    onNavigate,
  } = props

  const activeIdx = Math.max(
    0,
    activeForecast.days.findIndex((d) => d.date === activeDay),
  )
  const weekStart = Math.floor(activeIdx / 7) * 7
  const weekDays = activeForecast.days.slice(weekStart, weekStart + 7)
  const prevWeekDate = weekStart > 0 ? (activeForecast.days[weekStart - 1]?.date ?? null) : null
  const nextWeekDate =
    weekStart + 7 < activeForecast.days.length ? (activeForecast.days[weekStart + 7]?.date ?? null) : null
  const weekFirst = weekDays[0]?.date
  const weekLast = weekDays.at(-1)?.date
  const weekRangeLabel =
    weekFirst === undefined
      ? ''
      : weekLast === undefined || weekFirst === weekLast
        ? shortDate(weekFirst)
        : `${shortDate(weekFirst)} – ${shortDate(weekLast)}`

  return (
    <>
      <div className={styles.listTop}>
        <button
          type="button"
          className={calStyles.monthBtn}
          aria-label="Previous seven days"
          disabled={prevWeekDate === null}
          onClick={() => {
            if (prevWeekDate !== null) {
              onSelectDay(prevWeekDate)
              onSetListExpanded(true)
            }
          }}
        >
          <GuideIcon name="prev" size={18} />
        </button>
        <strong className={styles.listRangeTitle}>{weekRangeLabel}</strong>
        <button
          type="button"
          className={calStyles.monthBtn}
          aria-label="Next seven days"
          disabled={nextWeekDate === null}
          onClick={() => {
            if (nextWeekDate !== null) {
              onSelectDay(nextWeekDate)
              onSetListExpanded(true)
            }
          }}
        >
          <GuideIcon name="next" size={18} />
        </button>
      </div>
      <div className={styles.dayRows}>
        {weekDays.map((day) => {
          const short = isShort(day.combined)
          const selected = activeDay === day.date
          const expanded = selected && listExpanded
          const payLabels = [...new Set((plan.payEventsByDate.get(day.date) ?? []).map((e) => e.stage))]
          const nonDailyLabels = (plan.costsByDate.get(day.date) ?? [])
            .filter((c) => {
              const match = session.costs.find((sc) => sc.id === c.costId)
              return match !== undefined && match.schedule.kind !== 'daily'
            })
            .map((c) => c.label)
          const notes = [...payLabels, ...nonDailyLabels]
          return (
            <Fragment key={day.date}>
              <button
                type="button"
                aria-pressed={selected}
                aria-expanded={expanded}
                className={`${styles.dayRow}${short ? ` ${styles.dayRowRisk}` : ''}${selected ? ` ${styles.dayRowActive}` : ''}`}
                onClick={() => {
                  if (selected) {
                    onSetListExpanded((open) => !open)
                  } else {
                    onSelectDay(day.date)
                    onSetListExpanded(true)
                  }
                }}
              >
                <span className={styles.dayRowLabel}>
                  <span>{shortDayHeading(day.date)}</span>
                  {notes.length > 0 ? <small>{notes.join(' · ')}</small> : null}
                </span>
                <strong className={styles.dayRowBal}>{balancePhrase(day.combined, plan.labelOf)}</strong>
                <GuideIcon name="caret" size={16} className={expanded ? shared.caretFlipped : undefined} />
              </button>
              {expanded && receipt !== null ? (
                <div className={styles.inlineDay} data-day-panel="">
                  <DayBreakdown
                    plan={plan}
                    receipt={receipt}
                    activeWithPay={activeWithPay}
                    inline
                    onReviewBills={onReviewBills}
                    onManagePay={() => onNavigate('enter', { editCost: PAY_NAMED })}
                  />
                </div>
              ) : null}
            </Fragment>
          )
        })}
      </div>
    </>
  )
}
