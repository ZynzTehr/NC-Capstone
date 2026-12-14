// src/ui/screens/money/money.tsx
// Third-build Spending Plan spread (frames 08-payday, 11-purchase, 12-delay, 13-receipt, 14-days, 15-with-pay, 16-other-view, 17-bills).
// Scoped table.webp Lightroom plates (zero position:fixed/sticky), $75/$66 hero, red-clipped shortfall ticket,
// brass-spiral Coming up pad, two-tone MoneyRibbon, spiral Money by day pad, and serrated day/plan receipt.
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import {
  formatAmount,
  formatDate,
  formatMoney,
  unresolvedWords,
  type LocalDate,
  type Projected,
  type Session,
} from '../../../packages/domain'
import { GuideArt } from '../../guide/guide-art'
import { useGuideChrome } from '../../guide/guide-chrome'
import { GuideHeader } from '../../guide/guide-header'
import { GuideIcon } from '../../guide/guide-icons'
import { Lightroom, MaterialBackdrop } from '../../guide/lightroom'
import { isFullMotion, playSceneCue, readSceneDeparture } from '../../guide/scene-transition'
import { useSwipe } from '../../guide/use-swipe'
import { play } from '../../motion/play'
import { Eyebrow } from '../../parts/eyebrow'
import { PAY_NAMED, useMemory, useWrenHolder } from '../../shell/memory'
import { ScreenHeading } from '../../shell/screen-heading'
import { useSession } from '../../shell/session-store'
import { useNavigate } from '../../shell/shell'
import { helpAttr } from '../../wren/targets'
import { FoodHelpSection, FoodHelpSources } from './food-help'
import { MoneyDialog, type MoneyModalKind } from './money-dialogs'
import styles from './money.module.css'
import {
  balancePhrase,
  buildSpendingPlan,
  compactBalance,
  dayReceipt,
  dollarsOf,
  isShort,
  shortDate,
  shortDayHeading,
  type DayPayEvent,
  type DayPayStage,
  type SpendingPlanData,
} from './spending-plan-model'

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

function monthRangeLabel(first: LocalDate | undefined, last: LocalDate | undefined): string {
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

function payEventDetail(
  event: DayPayEvent,
  date: LocalDate,
  activeWithPay: boolean,
): { credited: boolean; detail: string } {
  const credited = event.counted && activeWithPay && event.creditDate === date
  if (event.isCheck) {
    return { credited: false, detail: 'Left out until you cash the check or the deposit clears.' }
  }
  if (!event.counted) {
    return { credited: false, detail: event.reasonNotCounted ?? 'Check your balance before counting this pay.' }
  }
  if (event.expectedDate === date && event.creditDate !== date) {
    return {
      credited: false,
      detail:
        event.usableDate !== null
          ? `May be usable ${shortDate(event.usableDate)}`
          : 'You haven’t said when it’s available',
    }
  }
  if (credited) return { credited: true, detail: 'Included in this estimate' }
  return { credited: false, detail: 'This view leaves out expected pay' }
}

function DayBreakdown(props: {
  plan: SpendingPlanData
  receipt: NonNullable<ReturnType<typeof dayReceipt>>
  activeWithPay: boolean
  inline?: boolean
  onReviewBills: (trigger: HTMLElement) => void
  onManagePay: () => void
}): ReactElement {
  const { plan, receipt, activeWithPay, inline = false, onReviewBills, onManagePay } = props
  return (
    <>
      {inline ? null : (
        <div className={styles.stripHead}>
          <h3 className={styles.stripTitle}>{receipt.longHeading}</h3>
          <span className={styles.stripDayTag}>Day {receipt.dayNumber}</span>
        </div>
      )}
      <div className={styles.stripRows}>
        {receipt.startCents === null ? null : (
          <div className={styles.stripPair}>
            <span>Start of day</span>
            <strong>{dollarsOf(receipt.startCents)}</strong>
          </div>
        )}
        {receipt.payEvents.map((event) => {
          const { credited, detail } = payEventDetail(event, receipt.date, activeWithPay)
          const amountText =
            event.cents === null ? 'Unknown' : credited ? `+${dollarsOf(event.cents)}` : dollarsOf(event.cents)
          return (
            <div
              key={event.key}
              className={
                credited ? `${styles.payLine} ${styles.payLineCredited}` : `${styles.payLine} ${styles.payLineExcluded}`
              }
            >
              <div className={styles.payLinePair}>
                <span>{event.sourceLabel}</span>
                <strong>{amountText}</strong>
              </div>
              <small className={styles.payLineMeta}>
                <strong>{event.stage}</strong> · {detail}
                <br />
                {event.methodLabel} · {event.confirmedText}
              </small>
            </div>
          )
        })}
        {receipt.costs.map((cost) => (
          <div key={`${cost.costId}-${cost.label}`} className={styles.stripPair}>
            <span>{cost.label}</span>
            <strong>{cost.cents === null ? 'Unknown' : `−${dollarsOf(cost.cents)}`}</strong>
          </div>
        ))}
        <div className={`${styles.stripPair} ${styles.stripFinal}`}>
          <span>End of day</span>
          <strong>{balancePhrase(receipt.endBalance, plan.labelOf)}</strong>
        </div>
      </div>
      {receipt.hasBills || receipt.payEvents.length > 0 ? (
        <div className={styles.stripActions}>
          {receipt.hasBills ? (
            <button type="button" className={styles.stripLink} onClick={(e) => onReviewBills(e.currentTarget)}>
              <span>Review bills</span>
              <GuideIcon name="next" size={14} />
            </button>
          ) : null}
          {receipt.payEvents.length > 0 ? (
            <button type="button" className={styles.stripLink} onClick={onManagePay}>
              <span>Manage pay</span>
              <GuideIcon name="next" size={14} />
            </button>
          ) : null}
        </div>
      ) : null}
      {receipt.pocketBalances.length > 1 ? (
        <details className={styles.pocketFold}>
          <summary className={styles.pocketSummary}>
            <span>Cash, card and bank balances</span>
            <GuideIcon name="caret" size={15} />
          </summary>
          <div className={styles.pocketBody}>
            {receipt.pocketBalances.map((row) => (
              <div key={row.pocket} className={styles.stripPair}>
                <span>{row.label}</span>
                <strong>{compactBalance(row.balance)}</strong>
              </div>
            ))}
            <p className={styles.pocketNote}>
              Each balance shows only the costs you chose to pay that way. Your daily total also subtracts costs you can
              pay any way.
            </p>
          </div>
        </details>
      ) : null}
    </>
  )
}

function sameProjected(a: Projected | undefined, b: Projected | undefined): boolean {
  if (a === undefined || b === undefined) return a === b
  if (a.kind !== b.kind) return false
  if ((a.kind === 'complete' || a.kind === 'partial') && (b.kind === 'complete' || b.kind === 'partial')) {
    return a.cents === b.cents
  }
  return true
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

export function Money(): ReactElement | null {
  const navigate = useNavigate()
  const { session, dispatch, restore } = useSession()
  const memory = useMemory()
  const wrenHolder = useWrenHolder()
  const chrome = useGuideChrome()

  const plan = useMemo(() => buildSpendingPlan(session), [session])
  const [modalKind, setModalKind] = useState<MoneyModalKind>(() =>
    memory.subject.editCost === 'receipt' ? 'receipt' : memory.subject.editCost === 'delay' ? 'delay' : null,
  )
  const [undoState, setUndoState] = useState<{ label: string; previous: Session } | null>(null)
  const modalRef = useRef<HTMLDialogElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  const fullPlanRef = useRef<HTMLElement>(null)
  const heroRef = useRef<HTMLElement>(null)
  const toggleDailyBtnRef = useRef<HTMLButtonElement>(null)
  const boundRef = useRef<HTMLDivElement>(null)
  const forecastSwitchRef = useRef<HTMLFieldSetElement>(null)
  const dayDetailRef = useRef<HTMLElement>(null)
  const undoBarRef = useRef<HTMLOutputElement>(null)
  const [calendarGridNode, setCalendarGridNode] = useState<HTMLDivElement | null>(null)
  const pendingPayShiftRef = useRef<{
    targetWithPay: boolean
    previousTop: number | null
    changedDates: Set<string>
  } | null>(null)
  const monthShiftRef = useRef<{ dir: -1 | 1; targetMonth: string } | null>(null)
  const arrivedFromTableRef = useRef(false)
  const [liveStatus, setLiveStatus] = useState('')

  const [showDaily, setShowDaily] = useState(false)
  const [withPay, setWithPay] = useState(false)
  const [listExpanded, setListExpanded] = useState(true)
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>(() =>
    typeof matchMedia === 'function' && matchMedia('(max-width: 49.375em)').matches ? 'list' : 'calendar',
  )

  const defaultDay =
    memory.subject.day ??
    plan?.shortfall?.date ??
    plan?.upcomingBills[0]?.date ??
    plan?.withoutPay.days[0]?.date ??
    null
  const [selectedDay, setSelectedDay] = useState<LocalDate | null>(defaultDay)

  const activeWithPayNow = plan !== null && withPay && plan.hasCountedPay
  const activeForecastNow = plan === null ? null : activeWithPayNow ? plan.withPay : plan.withoutPay
  const activeDayNow =
    plan === null || activeForecastNow === null
      ? null
      : selectedDay !== null && activeForecastNow.days.some((d) => d.date === selectedDay)
        ? selectedDay
        : (plan.shortfall?.date ?? activeForecastNow.days[0]?.date ?? plan.asOf)
  const activeMonthKeyNow = activeDayNow === null ? '' : activeDayNow.slice(0, 7)

  const stepCalendarMonth = useCallback(
    (dir: -1 | 1): void => {
      if (activeForecastNow === null || activeMonthKeyNow === '') return
      const slice = activeForecastNow.days.filter((d) => d.date.slice(0, 7) === activeMonthKeyNow)
      const visible = slice.length > 0 ? slice : activeForecastNow.days
      const firstDate = visible[0]?.date
      const lastDate = visible.at(-1)?.date
      const firstIdx = firstDate === undefined ? -1 : activeForecastNow.days.findIndex((d) => d.date === firstDate)
      const lastIdx = lastDate === undefined ? -1 : activeForecastNow.days.findIndex((d) => d.date === lastDate)
      const target =
        dir < 0
          ? firstIdx > 0
            ? (activeForecastNow.days[firstIdx - 1]?.date ?? null)
            : null
          : lastIdx >= 0 && lastIdx + 1 < activeForecastNow.days.length
            ? (activeForecastNow.days[lastIdx + 1]?.date ?? null)
            : null
      if (target === null) return
      const targetMonth = target.slice(0, 7)
      monthShiftRef.current = { dir, targetMonth }
      setSelectedDay(target)
      const targetDays = activeForecastNow.days.filter((d) => d.date.slice(0, 7) === targetMonth)
      const label = monthRangeLabel(targetDays[0]?.date, targetDays.at(-1)?.date)
      if (label !== '') setLiveStatus(`${label}.`)
    },
    [activeForecastNow, activeMonthKeyNow],
  )

  useSwipe(calendarGridNode, showDaily && viewMode === 'calendar', stepCalendarMonth)

  // S07: remember if we arrived directly from the table (Enter/Bank) so the bound book rises in 450ms when opened.
  useLayoutEffect(() => {
    const departure = readSceneDeparture()
    if (departure?.wasTable === true) arrivedFromTableRef.current = true
  }, [])

  useLayoutEffect(() => {
    if (!showDaily || !arrivedFromTableRef.current || !isFullMotion()) return undefined
    arrivedFromTableRef.current = false
    return playSceneCue(
      boundRef.current,
      [
        { opacity: 0.48, translate: '0 28px', rotate: '-2deg' },
        { opacity: 1, translate: '0 0', rotate: '0deg' },
      ],
      450,
      undefined,
      'bound-rise',
    )
  }, [showDaily])

  // M06 & M07: scroll anchor preservation, staggered amber highlight ONLY on changed calendar cells, and day-detail lift.
  useLayoutEffect(() => {
    const shift = pendingPayShiftRef.current
    if (shift === null || shift.targetWithPay !== activeWithPayNow) return
    pendingPayShiftRef.current = null
    if (shift.previousTop !== null && forecastSwitchRef.current !== null && scrollY > 0) {
      const delta = forecastSwitchRef.current.getBoundingClientRect().top - shift.previousTop
      if (Math.abs(delta) >= 0.5) scrollBy({ top: delta, behavior: 'instant' })
    }
    if (!isFullMotion()) return
    const shiftColor =
      typeof getComputedStyle === 'function'
        ? getComputedStyle(document.documentElement).getPropertyValue('--g-pay-shift').trim()
        : ''
    if (calendarGridNode !== null && shiftColor !== '') {
      const buttons = [...calendarGridNode.querySelectorAll<HTMLButtonElement>('[data-day]')].filter((btn) => {
        const dayKey = btn.dataset['day']
        return dayKey !== undefined && shift.changedDates.has(dayKey)
      })
      buttons.forEach((cell, idx) => {
        void play(
          cell,
          [
            { boxShadow: `inset 0 0 0 2px ${shiftColor}`, transform: 'translateY(1px)' },
            { boxShadow: 'inset 0 0 0 0 transparent', transform: 'none' },
          ],
          { id: 'pay-shift', duration: 355, delay: idx * 11, easing: 'ease-out' },
          'full',
        )
      })
    }
    if (dayDetailRef.current !== null) {
      void play(
        dayDetailRef.current,
        [
          { opacity: 0.48, transform: 'translateY(5px)' },
          { opacity: 1, transform: 'none' },
        ],
        { id: 'day-detail-shift', duration: 250, easing: 'ease-out' },
        'full',
      )
    }
  }, [activeWithPayNow, calendarGridNode])

  // F05: directional month shift in Full motion only.
  useLayoutEffect(() => {
    const shift = monthShiftRef.current
    if (shift === null || shift.targetMonth !== activeMonthKeyNow) return
    monthShiftRef.current = null
    if (!isFullMotion() || calendarGridNode === null) return
    void play(
      calendarGridNode,
      [
        { opacity: 0.6, transform: `translateX(${shift.dir * 16}px)` },
        { opacity: 1, transform: 'none' },
      ],
      { id: 'cal-month-shift', duration: 210, easing: 'ease-out' },
      'full',
    )
  }, [activeMonthKeyNow, calendarGridNode])

  // M12: focus and scroll into view when an undo / receipt notice appears.
  useEffect(() => {
    if (undoState === null || undoBarRef.current === null) return
    undoBarRef.current.focus({ preventScroll: true })
    undoBarRef.current.scrollIntoView({ block: 'nearest' })
  }, [undoState])

  if (plan === null) return null

  const toggleForecastPay = (next: boolean): void => {
    const nextActive = next && plan.hasCountedPay
    if (nextActive === activeWithPayNow) return
    const prevDays = new Map((activeWithPayNow ? plan.withPay : plan.withoutPay).days.map((d) => [d.date, d.combined]))
    const nextForecastObj = nextActive ? plan.withPay : plan.withoutPay
    const changedDates = new Set<string>()
    for (const day of nextForecastObj.days) {
      if (!sameProjected(prevDays.get(day.date), day.combined)) changedDates.add(day.date)
    }
    pendingPayShiftRef.current = {
      targetWithPay: nextActive,
      previousTop: forecastSwitchRef.current?.getBoundingClientRect().top ?? null,
      changedDates,
    }
    setWithPay(next)
    setLiveStatus(
      `${nextActive ? 'With pay' : 'Without pay'}. ${balancePhrase(nextForecastObj.endBalance, plan.labelOf)} on ${shortDate(plan.planEndDate)}.`,
    )
  }

  const animateDetailLift = (): void => {
    if (!isFullMotion() || dayDetailRef.current === null) return
    void play(
      dayDetailRef.current,
      [
        { opacity: 0.48, transform: 'translateY(5px)' },
        { opacity: 1, transform: 'none' },
      ],
      { id: 'day-detail-shift', duration: 250, easing: 'ease-out' },
      'full',
    )
  }

  const openModal = (kind: Exclude<MoneyModalKind, null>, trigger: HTMLElement | null): void => {
    openerRef.current = trigger
    setModalKind(kind)
  }

  const closeModal = (): void => {
    setModalKind(null)
    const back = openerRef.current
    openerRef.current = null
    if (back !== null)
      queueMicrotask(() => {
        if (back.isConnected) back.focus()
      })
  }

  const activeWithPay = withPay && plan.hasCountedPay
  const activeForecast = activeWithPay ? plan.withPay : plan.withoutPay
  const activeDay =
    selectedDay !== null && activeForecast.days.some((d) => d.date === selectedDay)
      ? selectedDay
      : (plan.shortfall?.date ?? activeForecast.days[0]?.date ?? plan.asOf)
  const receipt = dayReceipt(plan, session, activeDay, activeWithPay)
  const heroFigure = balancePhrase(plan.usableTotal, plan.labelOf).replace(/ left$/, '')
  const usableText = formatMoney(plan.usableTotal, plan.labelOf)
  const endText = formatMoney(plan.withoutPay.endBalance, plan.labelOf)
  const pocketShort = plan.withoutPay.pocketShortfall
  const showPocketShort = pocketShort !== null && (plan.shortfall === null || pocketShort.date < plan.shortfall.date)
  const activeDayEntry = activeForecast.days.find((d) => d.date === activeDay)
  const hasCardBill = session.costs.some((c) => c.kind === 'currentCardMinimum' && c.issuer === 'original')

  // Calendar month slice anchored to activeDay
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

  // Compact mobile calendar key for visible month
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

  // List 7-day week slice anchored to activeDay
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

  // Ribbon readings
  const cardExcluded =
    session.snapshot?.card.amount.kind !== 'notApplicable' && session.snapshot?.card.access !== 'available'
  const ribbonNowLabel = plan.usableTotal.kind === 'unavailable' ? 'Today' : `Today · ${heroFigure}`
  const ribbonNowDetail =
    plan.usableTotal.kind === 'unavailable'
      ? 'Check balances'
      : cardExcluded
        ? 'Release card left out'
        : 'After today’s costs'
  const ribbonNowWarn = plan.usableTotal.kind === 'unavailable' || isShort(plan.todayAfter) || cardExcluded
  const ribbonDayShort = activeDayEntry !== undefined && isShort(activeDayEntry.combined)
  const ribbonDayPartial = activeDayEntry?.combined.kind === 'partial'

  // Coming up next bill & next pay sorted chronologically
  const nextBill = plan.upcomingBills[0] ?? null
  const nextPay = plan.upcomingPay
  const payAfterBill =
    nextBill !== null &&
    nextPay !== null &&
    (nextPay.expectedDate ?? nextPay.usableDate ?? '9999-12-31') >= nextBill.date

  const billRow =
    nextBill === null ? null : (
      <div key={`${nextBill.costId}-${nextBill.date}`} className={styles.aheadRow}>
        <button
          type="button"
          className={styles.aheadBtn}
          onClick={() => {
            setSelectedDay(nextBill.date)
            setShowDaily(true)
            queueMicrotask(() => {
              fullPlanRef.current?.focus({ preventScroll: true })
              fullPlanRef.current?.scrollIntoView({ block: 'start' })
            })
          }}
        >
          <GuideIcon name="paper" size={21} className={styles.rowIcon} />
          <span className={styles.aheadLabel}>
            <strong>{nextBill.label}</strong>
            <small>Due {shortDate(nextBill.date)}</small>
          </span>
          <strong className={styles.aheadAmount}>
            {nextBill.cents === null ? 'Unknown' : dollarsOf(nextBill.cents)}
          </strong>
          <GuideIcon name="next" size={17} />
        </button>
      </div>
    )

  const payInfoLine =
    nextPay === null
      ? null
      : nextPay.reasonNotCounted !== null
        ? nextPay.reasonNotCounted
        : nextPay.usableDate !== null && nextPay.usableDate !== nextPay.expectedDate
          ? `May be usable ${shortDate(nextPay.usableDate)}`
          : null

  const payRow =
    nextPay === null ? null : (
      <div key="upcoming-pay" className={styles.aheadRow} {...helpAttr('picture-key-pay')}>
        <button type="button" className={styles.aheadBtn} onClick={() => navigate('enter', { editCost: PAY_NAMED })}>
          <GuideIcon name="save" size={21} className={styles.rowIcon} />
          <span className={styles.aheadLabel}>
            <strong>{nextPay.income.method === 'check' ? 'Check expected' : 'Pay expected'}</strong>
            <small>{nextPay.expectedDate === null ? 'Date unknown' : shortDate(nextPay.expectedDate)}</small>
          </span>
          <strong className={styles.aheadAmount}>
            {nextPay.cents === null ? 'Unknown' : dollarsOf(nextPay.cents)}
          </strong>
          <GuideIcon name="next" size={17} />
        </button>
        {payInfoLine !== null ? <p className={styles.rowNote}>{payInfoLine}</p> : null}
        <div className={styles.aheadActions}>
          <button
            type="button"
            className={styles.paidLink}
            onClick={(event) => openModal('receipt', event.currentTarget)}
          >
            I got paid
          </button>
          {nextPay.counted ? (
            <button
              type="button"
              className={styles.lateLink}
              onClick={(event) => openModal('delay', event.currentTarget)}
            >
              What if it’s late?
            </button>
          ) : null}
        </div>
      </div>
    )

  return (
    <div className={styles.stage}>
      <div className={styles.backPlate} aria-hidden="true" data-scene-table="">
        <Lightroom scene="table" scrim="overview" playLight wasTable />
      </div>

      <div className={styles.shell}>
        <GuideHeader variant="scene" askSlotRef={chrome.setAskSlot} showWrenSlot={chrome.showWren} />

        <main id="main" className={styles.main}>
          <div className={styles.topRow}>
            <button type="button" className={styles.backLink} onClick={() => navigate('start')}>
              <GuideIcon name="prev" size={17} />
              <span>All topics</span>
            </button>
            <div className={styles.topRight}>
              {session.fictional !== null ? (
                <button
                  type="button"
                  className={styles.sampleStart}
                  onClick={() => {
                    dispatch({ type: 'clear' })
                    navigate('enter')
                  }}
                >
                  <span>Start my own plan</span>
                  <GuideIcon name="next" size={16} />
                </button>
              ) : null}
            </div>
          </div>

          <section ref={heroRef} className={styles.focusHead} aria-label="Today and upcoming shortfall">
            <div className={styles.personalToday} {...helpAttr('picture-usable')}>
              <div className={styles.kickerRow}>
                <div className={styles.nowKicker}>
                  {session.fictional !== null ? 'Example · ' : ''}
                  {shortDate(plan.asOf)} · Money on hand
                </div>
                <Eyebrow />
              </div>
              <ScreenHeading
                className={heroFigure.length > 7 ? `${styles.heroFigure} ${styles.heroLong}` : styles.heroFigure}
              >
                {heroFigure}
              </ScreenHeading>
              <p className={styles.lede}>
                <strong className={styles.ledeStrong}>{balancePhrase(plan.todayAfter, plan.labelOf)}</strong> after
                today’s costs{' '}
                <button
                  type="button"
                  className={styles.infoBtn}
                  aria-label="How is this added up?"
                  onClick={(event) => openModal('today', event.currentTarget)}
                >
                  <GuideIcon name="info" size={20} />
                </button>
              </p>
              {usableText.lines.length > 0 ? <p className={styles.ledeNote}>{usableText.lines.join('; ')}</p> : null}

              <div className={styles.heroActions}>
                <button
                  type="button"
                  className={styles.primaryLight}
                  onClick={(event) => openModal('purchase', event.currentTarget)}
                >
                  <span>What if I buy it?</span>
                  <GuideIcon name="next" size={18} />
                </button>
                <button
                  type="button"
                  className={styles.minorLight}
                  {...helpAttr('picture-change')}
                  onClick={(event) => openModal('edit', event.currentTarget)}
                >
                  <GuideIcon name="edit" size={17} />
                  <span>Update my plan</span>
                </button>
              </div>
            </div>

            <aside className={styles.aheadTicket} {...helpAttr('picture-howlong')}>
              <MaterialBackdrop tone="paper" />
              <GuideArt name="clip" className={styles.clip} />
              <div className={styles.ticketInner}>
                <div className={styles.ticketKicker}>
                  {plan.shortfall !== null ? `${shortDate(plan.shortfall.date)} · Without new pay` : 'Without new pay'}
                </div>
                <h2
                  className={styles.ticketHeading}
                  {...(plan.shortfall !== null ? helpAttr('picture-first-short') : {})}
                >
                  {plan.shortfall !== null
                    ? `${dollarsOf(plan.shortfall.gapCents)} short`
                    : `${balancePhrase(plan.withoutPay.endBalance, plan.labelOf)} on ${shortDate(plan.planEndDate)}`}
                </h2>
                {plan.shortfall !== null ? (
                  <>
                    <p className={styles.ticketCopy}>
                      You’d start with {dollarsOf(plan.shortfall.startCents)} and need{' '}
                      {plan.shortfall.partial ? 'at least ' : ''}
                      {dollarsOf(plan.shortfall.needCents)} for the day.
                    </p>
                    {plan.shortfall.withPayBalance !== null && plan.hasCountedPay ? (
                      <p className={styles.gapContrast}>
                        If pay is ready on time, you’d {isShort(plan.shortfall.withPayBalance) ? 'be ' : 'have '}
                        {balancePhrase(plan.shortfall.withPayBalance, plan.labelOf)}.
                      </p>
                    ) : null}
                    <details className={styles.gapMath}>
                      <summary className={styles.gapSummary}>
                        <span>How we got this amount</span>
                        <GuideIcon name="caret" size={16} />
                      </summary>
                      <div className={styles.gapBody}>
                        <div className={styles.gapPair}>
                          <span>Start of {shortDate(plan.shortfall.date)}</span>
                          <strong>{dollarsOf(plan.shortfall.startCents)}</strong>
                        </div>
                        {plan.shortfall.items.map((item) => (
                          <div key={`${item.costId}-${item.label}`} className={styles.gapPair}>
                            <span>{item.label}</span>
                            <strong>{item.cents === null ? 'Unknown' : `−${dollarsOf(item.cents)}`}</strong>
                          </div>
                        ))}
                        <div className={`${styles.gapPair} ${styles.gapResult}`}>
                          <span>Still needed</span>
                          <strong>{dollarsOf(plan.shortfall.gapCents)}</strong>
                        </div>
                      </div>
                    </details>
                  </>
                ) : (
                  <p className={styles.ticketCopy}>
                    {plan.usableTotal.kind === 'unavailable'
                      ? 'Enter the missing balance to see your plan by day.'
                      : session.costs.length === 0
                        ? 'No costs listed yet. Add a cost to see when money runs short.'
                        : `Covers the costs you listed through ${shortDate(plan.planEndDate)}.`}
                  </p>
                )}
                {showPocketShort ? (
                  <p className={styles.gapContrast}>
                    {pocketShort.pocket === 'cash' ? 'Cash' : pocketShort.pocket === 'card' ? 'Card' : 'Bank'} runs
                    short first: {formatDate(pocketShort.date)}, −{dollarsOf(-pocketShort.cents)} short.
                  </p>
                ) : null}
                {endText.lines.length > 0 ? <p className={styles.rowNote}>{endText.lines.join('; ')}</p> : null}
                <button
                  type="button"
                  className={styles.ticketLink}
                  onClick={(event) => openModal('options', event.currentTarget)}
                >
                  <span>{plan.shortfall !== null ? 'Show my options' : 'See the details'}</span>
                  <GuideIcon name="next" size={17} />
                </button>
              </div>
            </aside>
          </section>

          {undoState === null ? null : (
            <output ref={undoBarRef} tabIndex={-1} className={styles.undoBar}>
              <span>{undoState.label}</span>
              <button
                type="button"
                className={styles.undoBtn}
                onClick={() => {
                  restore(undoState.previous)
                  setUndoState(null)
                }}
              >
                Undo
              </button>
            </output>
          )}

          <section className={styles.futurePage} aria-labelledby="coming-up-heading">
            <MaterialBackdrop tone="paper" />
            <div className={styles.rings} aria-hidden="true" />
            <div className={styles.futureInner}>
              <div className={styles.futureHead}>
                <h2 id="coming-up-heading" className={styles.futureTitle}>
                  Coming up
                </h2>
                <button
                  type="button"
                  className={styles.savePrintBtn}
                  {...helpAttr('picture-sheet')}
                  onClick={() => navigate('week-sheet')}
                >
                  <GuideIcon name="save" size={16} />
                  <span>Save or print</span>
                </button>
              </div>

              {payAfterBill ? (
                <>
                  {billRow}
                  {payRow}
                </>
              ) : (
                <>
                  {payRow}
                  {billRow}
                </>
              )}

              {nextBill === null && nextPay === null ? (
                <p className={styles.rowNote}>No upcoming bills or pay listed yet.</p>
              ) : null}

              {plan.withoutPay.unresolved.length > 0 ? (
                <section aria-label="Payment method unresolved" className={styles.noteSection}>
                  <h3 className={styles.noteHeading}>Payment method unresolved</h3>
                  <ul className={styles.noteList}>
                    {plan.withoutPay.unresolved.map((item) => (
                      <li key={item.costId}>
                        {plan.labelOf(item.costId)}: {unresolvedWords[item.why]}.
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </div>
          </section>

          <div className={styles.calendarToggleRow}>
            <button
              ref={toggleDailyBtnRef}
              type="button"
              className={styles.togglePlanBtn}
              aria-expanded={showDaily}
              aria-controls="full-daily-plan"
              {...helpAttr('picture-list-toggle')}
              onClick={() => {
                const next = !showDaily
                setShowDaily(next)
                if (next) {
                  queueMicrotask(() => {
                    fullPlanRef.current?.focus({ preventScroll: true })
                    fullPlanRef.current?.scrollIntoView({ block: 'start' })
                  })
                } else {
                  queueMicrotask(() => toggleDailyBtnRef.current?.focus({ preventScroll: true }))
                }
              }}
            >
              <span>{showDaily ? 'Hide daily plan' : 'See daily plan & calendar'}</span>
              <GuideIcon name="caret" size={18} className={showDaily ? styles.caretFlipped : undefined} />
            </button>
          </div>

          {showDaily ? (
            <section
              id="full-daily-plan"
              ref={fullPlanRef}
              tabIndex={-1}
              className={styles.fullPlan}
              aria-labelledby="money-by-day-heading"
            >
              <div className={styles.dailyBackPlate} aria-hidden="true">
                <Lightroom scene="table" scrim="overview" />
              </div>

              <div className={styles.fullPlanInner}>
                <fieldset className={styles.moneyRibbon}>
                  <legend className={styles.srOnly}>Today and your forecast</legend>
                  <button
                    type="button"
                    className={ribbonNowWarn ? `${styles.nowTile} ${styles.watchNow}` : styles.nowTile}
                    aria-haspopup="dialog"
                    onClick={(event) => openModal('today', event.currentTarget)}
                  >
                    <MaterialBackdrop tone="green" />
                    <span className={styles.nowLabel}>
                      {ribbonNowLabel} <GuideIcon name="info" size={14} />
                    </span>
                    <strong className={styles.ribbonFigure}>{balancePhrase(plan.todayAfter, plan.labelOf)}</strong>
                    <small className={styles.ribbonSub}>{ribbonNowDetail}</small>
                  </button>
                  <button
                    type="button"
                    className={ribbonDayShort ? `${styles.viewTile} ${styles.needsMoney}` : styles.viewTile}
                    aria-haspopup="dialog"
                    onClick={(event) => openModal('estimate', event.currentTarget)}
                  >
                    <span className={styles.nowLabel}>
                      {activeWithPay ? 'With pay' : 'Without pay'} <GuideIcon name="caret" size={14} />
                    </span>
                    <strong className={styles.ribbonFigure}>
                      {activeDayEntry === undefined ? heroFigure : balancePhrase(activeDayEntry.combined, plan.labelOf)}
                    </strong>
                    <small className={styles.ribbonSub}>
                      {shortDate(activeDay)} · {ribbonDayPartial ? 'Some costs missing' : 'Estimate'}
                    </small>
                  </button>
                </fieldset>

                <div
                  className={
                    viewMode === 'list'
                      ? `${styles.calendarSpread} ${styles.calendarSpreadList}`
                      : styles.calendarSpread
                  }
                >
                  <div ref={boundRef} className={styles.bound}>
                    <MaterialBackdrop tone="bound" />
                    <div className={styles.rings} aria-hidden="true" />
                    <div className={styles.boundInner}>
                      <div className={styles.boundHead}>
                        <h2 id="money-by-day-heading" className={styles.boundTitle}>
                          Money by day
                        </h2>
                        <span className={styles.balanceTag}>
                          Balance on {shortDate(plan.asOf)} · {heroFigure}
                        </span>
                      </div>

                      <fieldset ref={forecastSwitchRef} className={styles.forecastSwitch}>
                        <legend className={styles.srOnly}>Compare forecast with or without pay</legend>
                        <button
                          type="button"
                          className={!activeWithPay ? `${styles.projBtn} ${styles.projActive}` : styles.projBtn}
                          aria-pressed={!activeWithPay}
                          onClick={() => toggleForecastPay(false)}
                        >
                          <strong className={styles.projTitle}>
                            <span>Without pay</span>
                            {!activeWithPay ? <GuideIcon name="check" size={15} /> : null}
                          </strong>
                          <span>
                            {balancePhrase(plan.withoutPay.endBalance, plan.labelOf)} on {shortDate(plan.planEndDate)}
                          </span>
                          {plan.shortfall !== null && plan.shortfall.date < plan.planEndDate ? (
                            <span>You may need more on {shortDate(plan.shortfall.date)}</span>
                          ) : null}
                        </button>
                        <button
                          type="button"
                          className={activeWithPay ? `${styles.projBtn} ${styles.projActive}` : styles.projBtn}
                          aria-pressed={activeWithPay}
                          disabled={!plan.hasCountedPay}
                          onClick={() => toggleForecastPay(true)}
                        >
                          <strong className={styles.projTitle}>
                            <span>With pay</span>
                            {activeWithPay ? <GuideIcon name="check" size={15} /> : null}
                          </strong>
                          <span>
                            {plan.hasCountedPay
                              ? `${balancePhrase(plan.withPay.endBalance, plan.labelOf)} on ${shortDate(plan.planEndDate)}`
                              : 'No countable pay listed'}
                          </span>
                          {plan.hasCountedPay &&
                          plan.withPay.firstShortDay !== null &&
                          plan.withPay.firstShortDay.date < plan.planEndDate ? (
                            <span>You may need more on {shortDate(plan.withPay.firstShortDay.date)}</span>
                          ) : null}
                        </button>
                      </fieldset>

                      <p className={styles.rangeLine}>
                        Plan ends {shortDate(plan.planEndDate)}.{' '}
                        <button type="button" className={styles.rangeLink} onClick={() => navigate('enter')}>
                          Change end date
                        </button>
                      </p>

                      {activeWithPay ? (
                        <p className={styles.payCountNotice}>
                          Includes expected pay from its usable day
                          {plan.payAssumedUsable
                            ? ' (assumed usable on the expected day because no separate usable day was entered)'
                            : ''}
                          . To change or remove it, open{' '}
                          <button
                            type="button"
                            className={styles.inlineLink}
                            onClick={() => navigate('enter', { editCost: PAY_NAMED })}
                          >
                            Expected pay
                          </button>
                          .
                        </p>
                      ) : null}

                      <fieldset className={styles.viewSwitch}>
                        <legend className={styles.srOnly}>Day layout</legend>
                        <button
                          type="button"
                          className={viewMode === 'list' ? `${styles.viewBtn} ${styles.viewActive}` : styles.viewBtn}
                          aria-pressed={viewMode === 'list'}
                          onClick={() => {
                            if (viewMode === 'list') return
                            setViewMode('list')
                            setLiveStatus('List view.')
                          }}
                        >
                          List
                        </button>
                        <button
                          type="button"
                          className={
                            viewMode === 'calendar' ? `${styles.viewBtn} ${styles.viewActive}` : styles.viewBtn
                          }
                          aria-pressed={viewMode === 'calendar'}
                          onClick={() => {
                            if (viewMode === 'calendar') return
                            setViewMode('calendar')
                            setLiveStatus('Calendar view.')
                          }}
                        >
                          Calendar
                        </button>
                      </fieldset>

                      {viewMode === 'calendar' ? (
                        <>
                          {monthLabel === '' ? null : (
                            <div className={styles.calTop}>
                              <button
                                type="button"
                                className={styles.monthBtn}
                                aria-label="Previous month"
                                disabled={prevMonthDate === null}
                                onClick={() => stepCalendarMonth(-1)}
                              >
                                <GuideIcon name="prev" size={18} />
                              </button>
                              <h3 className={styles.calMonthTitle}>{monthLabel}</h3>
                              <button
                                type="button"
                                className={styles.monthBtn}
                                aria-label="Next month"
                                disabled={nextMonthDate === null}
                                onClick={() => stepCalendarMonth(1)}
                              >
                                <GuideIcon name="next" size={18} />
                              </button>
                            </div>
                          )}
                          <div ref={setCalendarGridNode} className={styles.calendarGrid}>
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
                              const payStages = [
                                ...new Set((plan.payEventsByDate.get(day.date) ?? []).map((e) => e.stage)),
                              ]
                              const costTag = plan.costTagByDate.get(day.date) ?? null
                              const tags: { label: string; kind: 'available' | 'expected' | 'bill' }[] = [
                                ...payStages.map((stage): { label: string; kind: 'available' | 'expected' } => ({
                                  label: stage,
                                  kind: stage === 'Pay available' ? 'available' : 'expected',
                                })),
                                ...(costTag === null ? [] : [{ label: costTag, kind: 'bill' as const }]),
                              ]
                              const miniKinds: MiniMarkKind[] = [
                                ...new Set([
                                  ...payStages.map(payStageMarker),
                                  ...(costTag === null ? [] : (['outgoing'] as const)),
                                ]),
                              ]
                              return (
                                <button
                                  key={day.date}
                                  type="button"
                                  data-day={day.date}
                                  aria-pressed={selected}
                                  className={`${styles.calCell}${short ? ` ${styles.calDeficit}` : ''}${firstShort ? ` ${styles.calFirstShort}` : ''}${selected ? ` ${styles.calSelected}` : ''}${isFirstDay ? ` ${styles.calFirstDay}` : ''}${tags.length > 0 ? ` ${styles.calHasTags}` : ''}`}
                                  onClick={() => {
                                    setSelectedDay(day.date)
                                    animateDetailLift()
                                    if (
                                      typeof matchMedia === 'function' &&
                                      matchMedia('(max-width: 49.375em)').matches
                                    ) {
                                      queueMicrotask(() => dayDetailRef.current?.scrollIntoView({ block: 'center' }))
                                    }
                                  }}
                                >
                                  <span className={styles.srOnly}>{formatDate(day.date).replace(/\s+\d+$/, '')} </span>
                                  <strong className={styles.calNum}>{Number(day.date.slice(8, 10))}</strong>
                                  <span className={styles.srOnly}>, </span>
                                  <span className={styles.calBal}>{compactBalance(day.combined)}</span>
                                  <span className={styles.srOnly}>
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
                      ) : (
                        <>
                          <div className={styles.listTop}>
                            <button
                              type="button"
                              className={styles.monthBtn}
                              aria-label="Previous seven days"
                              disabled={prevWeekDate === null}
                              onClick={() => {
                                if (prevWeekDate !== null) {
                                  setSelectedDay(prevWeekDate)
                                  setListExpanded(true)
                                }
                              }}
                            >
                              <GuideIcon name="prev" size={18} />
                            </button>
                            <strong className={styles.listRangeTitle}>{weekRangeLabel}</strong>
                            <button
                              type="button"
                              className={styles.monthBtn}
                              aria-label="Next seven days"
                              disabled={nextWeekDate === null}
                              onClick={() => {
                                if (nextWeekDate !== null) {
                                  setSelectedDay(nextWeekDate)
                                  setListExpanded(true)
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
                              const payLabels = [
                                ...new Set((plan.payEventsByDate.get(day.date) ?? []).map((e) => e.stage)),
                              ]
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
                                        setListExpanded((open) => !open)
                                      } else {
                                        setSelectedDay(day.date)
                                        setListExpanded(true)
                                      }
                                    }}
                                  >
                                    <span className={styles.dayRowLabel}>
                                      <span>{shortDayHeading(day.date)}</span>
                                      {notes.length > 0 ? <small>{notes.join(' · ')}</small> : null}
                                    </span>
                                    <strong className={styles.dayRowBal}>
                                      {balancePhrase(day.combined, plan.labelOf)}
                                    </strong>
                                    <GuideIcon
                                      name="caret"
                                      size={16}
                                      className={expanded ? styles.caretFlipped : undefined}
                                    />
                                  </button>
                                  {expanded && receipt !== null ? (
                                    <div className={styles.inlineDay} data-day-panel="">
                                      <DayBreakdown
                                        plan={plan}
                                        receipt={receipt}
                                        activeWithPay={activeWithPay}
                                        inline
                                        onReviewBills={(trigger) => openModal('bills', trigger)}
                                        onManagePay={() => navigate('enter', { editCost: PAY_NAMED })}
                                      />
                                    </div>
                                  ) : null}
                                </Fragment>
                              )
                            })}
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {receipt === null ? null : (
                    <aside
                      id="day-detail"
                      ref={dayDetailRef}
                      className={styles.strip}
                      aria-label={viewMode === 'list' ? 'Plan totals' : `Details for ${receipt.heading}`}
                      data-day-panel={viewMode === 'calendar' ? '' : undefined}
                    >
                      <MaterialBackdrop tone="receipt" />
                      <GuideArt name="clip" className={styles.stripClip} />
                      <div className={styles.stripInner}>
                        {viewMode === 'calendar' ? (
                          <DayBreakdown
                            plan={plan}
                            receipt={receipt}
                            activeWithPay={activeWithPay}
                            onReviewBills={(trigger) => openModal('bills', trigger)}
                            onManagePay={() => navigate('enter', { editCost: PAY_NAMED })}
                          />
                        ) : null}

                        <div className={viewMode === 'list' ? `${styles.weekly} ${styles.weeklyTop}` : styles.weekly}>
                          <div className={styles.weeklyPair}>
                            <span>Starting balance · {shortDate(plan.asOf)}</span>
                            <strong>{heroFigure}</strong>
                          </div>
                          {plan.hasCountedPay ? (
                            <div className={styles.weeklyPair}>
                              <span>{activeWithPay ? 'Expected pay added' : 'Expected pay'}</span>
                              <strong>{activeWithPay ? `+${dollarsOf(plan.totalCountedPayCents)}` : 'Left out'}</strong>
                            </div>
                          ) : null}
                          <div className={styles.weeklyPair}>
                            <span>Costs through {shortDate(plan.planEndDate)}</span>
                            <strong>−{dollarsOf(plan.totalCostsCents)}</strong>
                          </div>
                          <div className={`${styles.weeklyPair} ${styles.weeklyFinal}`}>
                            <span>On {shortDate(plan.planEndDate)}</span>
                            <strong>{balancePhrase(activeForecast.endBalance, plan.labelOf)}</strong>
                          </div>
                        </div>

                        <button type="button" className={styles.stripEditBtn} onClick={() => navigate('enter')}>
                          <GuideIcon name="edit" size={15} />
                          <span>Edit costs &amp; dates</span>
                        </button>
                      </div>
                    </aside>
                  )}
                </div>

                <div className={styles.planFoot}>
                  <p className={styles.planFootNote}>
                    {activeWithPay
                      ? 'Expected pay can change. Your starting balance stays the same. Covers listed costs only.'
                      : 'Only the balances you entered are included. Covers listed costs only.'}
                  </p>
                  {hasCardBill ? (
                    <button type="button" className={styles.primaryLight} onClick={() => navigate('card-bill')}>
                      <span>Compare a lower card payment</span>
                      <GuideIcon name="next" size={18} />
                    </button>
                  ) : null}
                </div>

                <button
                  type="button"
                  className={styles.toSummary}
                  onClick={() => {
                    setShowDaily(false)
                    queueMicrotask(() => heroRef.current?.scrollIntoView({ block: 'start' }))
                  }}
                >
                  <span>Back to summary</span>
                  <GuideIcon name="caret" size={16} className={styles.caretFlipped} />
                </button>
              </div>
            </section>
          ) : null}

          {plan.withoutPay.owedLater.length > 0 ? (
            <section aria-label="Owed later" className={styles.section}>
              <h2 className={styles.sectionHeading}>Owed later</h2>
              <ul className={styles.noteList}>
                {plan.withoutPay.owedLater.map((item) => (
                  <li key={`${item.costId}-${item.on}`}>
                    {plan.labelOf(item.costId)}: {formatAmount(item.amount)} on {formatDate(item.on)},{' '}
                    {item.on.slice(0, 4)}. Owed later, and not in the end figure.
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <FoodHelpSection />
          <FoodHelpSources />

          <div className={styles.supportFoot}>
            <button type="button" className={styles.supportBtn} onClick={chrome.openHumanHelp}>
              <GuideIcon name="heartHand" size={18} />
              <span>
                You’re not alone. <span className={styles.findHelp}>Find help</span>
              </span>
            </button>
            <div className={styles.quickNav}>
              <button type="button" className={styles.quickLink} onClick={chrome.openSaveOptions}>
                Save options
              </button>
              {(
                [
                  ['routes', 'picture-food', 'Food & financial help'],
                  ['update', 'picture-update', 'Update from today'],
                  ['record', 'picture-record', 'Record what happened'],
                ] as const
              ).map(([to, help, label]) => (
                <button
                  key={to}
                  type="button"
                  className={styles.quickLink}
                  {...helpAttr(help)}
                  onClick={() => navigate(to)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </main>
      </div>

      <output className={styles.srOnly} aria-live="polite">
        {liveStatus}
      </output>

      <MoneyDialog
        kind={modalKind}
        dialogRef={modalRef}
        session={session}
        plan={plan}
        activeDay={activeDay}
        withPay={activeWithPay}
        onToggleWithPay={(next) => toggleForecastPay(next)}
        onClose={closeModal}
        onOpenModal={(next) => setModalKind(next)}
        onOpenWren={() => wrenHolder.setOpen(true)}
        onNavigate={navigate}
        onAddPurchase={(cents, method) => {
          const previous = session
          const done = dispatch({
            type: 'addCost',
            cost: {
              label: 'Extra purchase',
              amount: { kind: 'known', cents },
              schedule: { kind: 'once', on: { kind: 'known', date: plan.asOf } },
              permitted: method,
              assigned: method === 'either' ? 'unassigned' : method,
              kind: 'everyday',
              issuer: 'notApplicable',
            },
          })
          if (done.ok) setUndoState({ label: `Added ${dollarsOf(cents)} purchase today.`, previous })
        }}
        onUpdateBills={(changes) => {
          const previous = session
          let ok = false
          for (const change of changes) {
            const done = dispatch({
              type: change.paid ? 'markPaid' : 'unmarkPaid',
              costId: change.costId,
              on: change.date,
            })
            if (done.ok) ok = true
          }
          if (ok) setUndoState({ label: 'Updated bill statuses.', previous })
        }}
        onRecordReceipt={(input) => {
          const previous = session
          const done = dispatch({ type: 'recordPayReceipt', ...input })
          if (done.ok) {
            setUndoState({
              label: input.alreadyIncluded
                ? `Recorded ${dollarsOf(input.receivedCents)} received (already in balance).`
                : `Added ${dollarsOf(input.receivedCents)} to ${input.pocket}.`,
              previous,
            })
          }
        }}
      />
    </div>
  )
}
