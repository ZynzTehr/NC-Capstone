// src/features/spending-plan/day-calendar-grid.tsx
// Monthly calendar view inside the Money by day notebook: month bar, 7-column grid, tags, and compact key.
import type { ReactElement } from 'react'
import { formatDate, type LocalDate } from '../../domain'
import {
  balancePhrase,
  compactBalance,
  isShort,
  shortDate,
  type DayPayStage,
  type SpendingPlanData,
  type SpendingPlanDay,
  type SpendingPlanView,
} from '../../domain/spending-plan'
import { GuideIcon } from '../../design/layout/guide-icons'
import styles from './day-calendar.module.css'
import shared from './money.module.css'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
const LONG_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const

type MiniMarkKind = 'duePay' | 'usable' | 'outgoing' | 'paper' | 'check'

function weekdayIndex(iso: LocalDate): number {
  return new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)))).getUTCDay()
}

export function monthRangeLabel(first: LocalDate | undefined, last: LocalDate | undefined): string {
  if (first === undefined) return ''
  const m1 = LONG_MONTHS[Number(first.slice(5, 7)) - 1] ?? ''
  const y1 = first.slice(0, 4)
  if (last === undefined || first.slice(0, 7) === last.slice(0, 7)) return `${m1} ${y1}`
  const m2 = LONG_MONTHS[Number(last.slice(5, 7)) - 1] ?? ''
  const y2 = last.slice(0, 4)
  return y1 === y2 ? `${m1} – ${m2} ${y1}` : `${m1} ${y1} – ${m2} ${y2}`
}

function payStageMarker(stage: DayPayStage): MiniMarkKind {
  if (stage === 'Pay available') return 'usable'
  if (stage === 'Check funds') return 'check'
  if (stage === 'Check expected') return 'paper'
  return 'duePay'
}

function MiniMarkIcon(props: { kind: MiniMarkKind }): ReactElement {
  const { kind } = props
  const cls =
    kind === 'usable'
      ? `${styles.calMark} ${styles.calMarkUsable}`
      : kind === 'outgoing'
        ? `${styles.calMark} ${styles.calMarkOutgoing}`
        : kind === 'paper'
          ? `${styles.calMark} ${styles.calMarkPaper}`
          : kind === 'check'
            ? `${styles.calMark} ${styles.calMarkCheck}`
            : styles.calMark
  return <span className={cls} aria-hidden="true" />
}

export function DayCalendarGrid(props: {
  plan: SpendingPlanData
  activeForecast: SpendingPlanView
  activeDay: LocalDate
  activeDayEntry: SpendingPlanDay | undefined
  onSetCalendarGridNode: (node: HTMLDivElement | null) => void
  onStepMonth: (dir: -1 | 1) => void
  onSelectDay: (date: LocalDate) => void
}): ReactElement {
  const { plan, activeForecast, activeDay, activeDayEntry, onSetCalendarGridNode, onStepMonth, onSelectDay } = props
  const activeMonthKey = activeDay.slice(0, 7)
  const monthDays = activeForecast.days.filter((d) => d.date.slice(0, 7) === activeMonthKey)
  const visibleMonthDays = monthDays.length > 0 ? monthDays : activeForecast.days
  const firstMonthDate = visibleMonthDays[0]?.date
  const lastMonthDate = visibleMonthDays.at(-1)?.date
  const firstMonthIdx =
    firstMonthDate === undefined ? -1 : activeForecast.days.findIndex((d) => d.date === firstMonthDate)
  const lastMonthIdx = lastMonthDate === undefined ? -1 : activeForecast.days.findIndex((d) => d.date === lastMonthDate)
  const prevMonthDate = firstMonthIdx > 0 ? (activeForecast.days[firstMonthIdx - 1]?.date ?? null) : null
  const nextMonthDate =
    lastMonthIdx >= 0 && lastMonthIdx + 1 < activeForecast.days.length
      ? (activeForecast.days[lastMonthIdx + 1]?.date ?? null)
      : null
  const leadPadCount = firstMonthDate !== undefined ? weekdayIndex(firstMonthDate) : 0
  const monthLabel = monthRangeLabel(firstMonthDate, lastMonthDate)

  const calendarKeyPay = new Map<DayPayStage, number[]>()
  let calendarKeyHasBill = false
  for (const day of visibleMonthDays) {
    const stages = new Set((plan.payEventsByDate.get(day.date) ?? []).map((e) => e.stage))
    for (const stage of stages) {
      const nums = calendarKeyPay.get(stage) ?? []
      nums.push(Number(day.date.slice(8, 10)))
      calendarKeyPay.set(stage, nums)
    }
    if (plan.costTagByDate.has(day.date)) calendarKeyHasBill = true
  }

  return (
    <>
      {monthLabel === '' ? null : (
        <div className={styles.calTop}>
          <button
            type="button"
            className={styles.monthBtn}
            aria-label="Previous month"
            disabled={prevMonthDate === null}
            onClick={() => onStepMonth(-1)}
          >
            <GuideIcon name="prev" size={18} />
          </button>
          <h3 className={styles.calMonthTitle}>{monthLabel}</h3>
          <button
            type="button"
            className={styles.monthBtn}
            aria-label="Next month"
            disabled={nextMonthDate === null}
            onClick={() => onStepMonth(1)}
          >
            <GuideIcon name="next" size={18} />
          </button>
        </div>
      )}
      <div ref={onSetCalendarGridNode} className={styles.calendarGrid}>
        {WEEKDAYS.map((wd) => (
          <span key={wd} className={styles.weekdayHead} aria-hidden="true">
            {wd}
          </span>
        ))}
        {Array.from({ length: leadPadCount }, (_, i) => (
          <span key={`pad-${i}`} className={styles.calPad} aria-hidden="true" />
        ))}
        {visibleMonthDays.map((day) => {
          const short = isShort(day.combined)
          const firstShort = activeForecast.firstShortDay?.date === day.date
          const selected = activeDay === day.date
          const isFirstDay = day.date === plan.asOf
          const payStages = [...new Set((plan.payEventsByDate.get(day.date) ?? []).map((e) => e.stage))]
          const costTag = plan.costTagByDate.get(day.date) ?? null
          const tags: { label: string; kind: 'available' | 'expected' | 'bill' }[] = [
            ...payStages.map((stage): { label: string; kind: 'available' | 'expected' } => ({
              label: stage,
              kind: stage === 'Pay available' ? 'available' : 'expected',
            })),
            ...(costTag === null ? [] : [{ label: costTag, kind: 'bill' as const }]),
          ]
          const miniKinds: MiniMarkKind[] = [
            ...new Set([...payStages.map(payStageMarker), ...(costTag === null ? [] : (['outgoing'] as const))]),
          ]
          return (
            <button
              key={day.date}
              type="button"
              data-day={day.date}
              aria-pressed={selected}
              className={`${styles.calCell}${short ? ` ${styles.calDeficit}` : ''}${firstShort ? ` ${styles.calFirstShort}` : ''}${selected ? ` ${styles.calSelected}` : ''}${isFirstDay ? ` ${styles.calFirstDay}` : ''}${tags.length > 0 ? ` ${styles.calHasTags}` : ''}`}
              onClick={() => onSelectDay(day.date)}
            >
              <span className={shared.srOnly}>{formatDate(day.date).replace(/\s+\d+$/, '')} </span>
              <strong className={styles.calNum}>{Number(day.date.slice(8, 10))}</strong>
              <span className={shared.srOnly}>, </span>
              <span className={styles.calBal}>{compactBalance(day.combined)}</span>
              <span className={shared.srOnly}>
                {day.combined.kind === 'complete' || day.combined.kind === 'partial'
                  ? short
                    ? ' short'
                    : ' left'
                  : ' no figure'}
              </span>
              {tags.length > 0 ? (
                <>
                  <span className={styles.dayTags}>
                    {tags.map((tag) => (
                      <span
                        key={tag.label}
                        className={
                          tag.kind === 'available'
                            ? styles.tagUsable
                            : tag.kind === 'expected'
                              ? styles.tagExpected
                              : styles.tagBill
                        }
                      >
                        {tag.label}
                      </span>
                    ))}
                  </span>
                  <span className={styles.miniMarks} aria-hidden="true">
                    {miniKinds.map((mk) => (
                      <MiniMarkIcon key={mk} kind={mk} />
                    ))}
                  </span>
                </>
              ) : null}
            </button>
          )
        })}
      </div>

      {calendarKeyPay.size > 0 || calendarKeyHasBill ? (
        <div className={styles.calendarKey}>
          {[...calendarKeyPay.entries()].map(([stage, nums]) => (
            <span key={stage}>
              <MiniMarkIcon kind={payStageMarker(stage)} />
              {stage} · {nums.join(', ')}
            </span>
          ))}
          {calendarKeyHasBill ? (
            <span>
              <MiniMarkIcon kind="outgoing" />
              Bill or cost
            </span>
          ) : null}
        </div>
      ) : null}

      {activeDayEntry === undefined ? null : (
        <p className={styles.dayGlance}>
          {shortDate(activeDay)} · {balancePhrase(activeDayEntry.combined, plan.labelOf)}
        </p>
      )}

      <p className={styles.dayHint}>
        Choose a date for details.{' '}
        {activeForecast.firstShortDay !== null ? (
          <>
            <span className={styles.gapKey}>Stripes mark days you may run short.</span>{' '}
          </>
        ) : null}
        {plan.hasAnyPayEvents ? 'Pay dates are estimates.' : null}
      </p>
    </>
  )
}
