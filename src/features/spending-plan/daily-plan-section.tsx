// src/features/spending-plan/daily-plan-section.tsx
// Expandable Money by day spread: MoneyRibbon, bound notebook (forecast/view switches + calendar/list), receipt, footer.
import type { ReactElement, RefObject } from 'react'
import type { LocalDate, Session } from '../../domain'
import {
  balancePhrase,
  dayReceipt,
  shortDate,
  type SpendingPlanData,
  type SpendingPlanDay,
  type SpendingPlanView,
} from '../../domain/spending-plan'
import { GuideIcon } from '../../design/layout/guide-icons'
import { Lightroom } from '../../design/layout/lightroom'
import { PAY_NAMED } from '../../app/memory'
import type { Navigate } from '../../app/shell'
import styles from './daily-plan.module.css'
import { DayCalendarGrid } from './day-calendar-grid'
import { DayListView } from './day-list-view'
import { DayReceiptAside } from './day-receipt-aside'
import type { MoneyModalKind } from './money-dialogs'
import { MoneyRibbon } from './money-ribbon'
import shared from './money.module.css'

export function DailyPlanSection(props: {
  session: Session
  plan: SpendingPlanData
  heroFigure: string
  activeForecast: SpendingPlanView
  activeDay: LocalDate
  activeDayEntry: SpendingPlanDay | undefined
  activeWithPay: boolean
  viewMode: 'list' | 'calendar'
  listExpanded: boolean
  receipt: ReturnType<typeof dayReceipt>
  fullPlanRef: RefObject<HTMLElement | null>
  boundRef: RefObject<HTMLDivElement | null>
  forecastSwitchRef: RefObject<HTMLFieldSetElement | null>
  dayDetailRef: RefObject<HTMLElement | null>
  onSetCalendarGridNode: (node: HTMLDivElement | null) => void
  onToggleForecastPay: (next: boolean) => void
  onSetViewMode: (mode: 'list' | 'calendar') => void
  onStepMonth: (dir: -1 | 1) => void
  onSelectCalendarDay: (date: LocalDate) => void
  onSelectListDay: (date: LocalDate) => void
  onSetListExpanded: (next: boolean | ((open: boolean) => boolean)) => void
  onOpenModal: (kind: Exclude<MoneyModalKind, null>, trigger: HTMLElement | null) => void
  onNavigate: Navigate
  onBackToSummary: () => void
}): ReactElement {
  const {
    session,
    plan,
    heroFigure,
    activeForecast,
    activeDay,
    activeDayEntry,
    activeWithPay,
    viewMode,
    listExpanded,
    receipt,
    fullPlanRef,
    boundRef,
    forecastSwitchRef,
    dayDetailRef,
    onSetCalendarGridNode,
    onToggleForecastPay,
    onSetViewMode,
    onStepMonth,
    onSelectCalendarDay,
    onSelectListDay,
    onSetListExpanded,
    onOpenModal,
    onNavigate,
    onBackToSummary,
  } = props
  const hasCardBill = session.costs.some((c) => c.kind === 'currentCardMinimum' && c.issuer === 'original')

  return (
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
        <MoneyRibbon
          session={session}
          plan={plan}
          heroFigure={heroFigure}
          activeDay={activeDay}
          activeDayEntry={activeDayEntry}
          activeWithPay={activeWithPay}
          onOpenModal={onOpenModal}
        />

        <div className={styles.calendarSpread}>
          <div ref={boundRef} className={`${styles.bound} surface-bound`}>
            <div className={shared.rings} aria-hidden="true" />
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
                <legend className={shared.srOnly}>Compare forecast with or without pay</legend>
                <button
                  type="button"
                  className={!activeWithPay ? `${styles.projBtn} ${styles.projActive}` : styles.projBtn}
                  aria-pressed={!activeWithPay}
                  onClick={() => onToggleForecastPay(false)}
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
                  onClick={() => onToggleForecastPay(true)}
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
                <button type="button" className={styles.rangeLink} onClick={() => onNavigate('enter')}>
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
                    onClick={() => onNavigate('enter', { editCost: PAY_NAMED })}
                  >
                    Expected pay
                  </button>
                  .
                </p>
              ) : null}

              <fieldset className={styles.viewSwitch}>
                <legend className={shared.srOnly}>Day layout</legend>
                <button
                  type="button"
                  className={viewMode === 'list' ? `${styles.viewBtn} ${styles.viewActive}` : styles.viewBtn}
                  aria-pressed={viewMode === 'list'}
                  onClick={() => onSetViewMode('list')}
                >
                  List
                </button>
                <button
                  type="button"
                  className={viewMode === 'calendar' ? `${styles.viewBtn} ${styles.viewActive}` : styles.viewBtn}
                  aria-pressed={viewMode === 'calendar'}
                  onClick={() => onSetViewMode('calendar')}
                >
                  Calendar
                </button>
              </fieldset>

              {viewMode === 'calendar' ? (
                <DayCalendarGrid
                  plan={plan}
                  activeForecast={activeForecast}
                  activeDay={activeDay}
                  activeDayEntry={activeDayEntry}
                  onSetCalendarGridNode={onSetCalendarGridNode}
                  onStepMonth={onStepMonth}
                  onSelectDay={onSelectCalendarDay}
                />
              ) : (
                <DayListView
                  session={session}
                  plan={plan}
                  activeForecast={activeForecast}
                  activeDay={activeDay}
                  activeWithPay={activeWithPay}
                  listExpanded={listExpanded}
                  receipt={receipt}
                  onSelectDay={onSelectListDay}
                  onSetListExpanded={onSetListExpanded}
                  onReviewBills={(trigger) => onOpenModal('bills', trigger)}
                  onNavigate={onNavigate}
                />
              )}
            </div>
          </div>

          {receipt === null ? null : (
            <DayReceiptAside
              dayDetailRef={dayDetailRef}
              plan={plan}
              activeForecast={activeForecast}
              receipt={receipt}
              heroFigure={heroFigure}
              viewMode={viewMode}
              activeWithPay={activeWithPay}
              onReviewBills={(trigger) => onOpenModal('bills', trigger)}
              onNavigate={onNavigate}
            />
          )}
        </div>

        <div className={styles.planFoot}>
          <p className={styles.planFootNote}>
            {activeWithPay
              ? 'Expected pay can change. Your starting balance stays the same. Covers listed costs only.'
              : 'Only the balances you entered are included. Covers listed costs only.'}
          </p>
          {hasCardBill ? (
            <button type="button" className={shared.primaryLight} onClick={() => onNavigate('card-bill')}>
              <span>Compare a lower card payment</span>
              <GuideIcon name="next" size={18} />
            </button>
          ) : null}
        </div>

        <button type="button" className={styles.toSummary} onClick={onBackToSummary}>
          <span>Back to summary</span>
          <GuideIcon name="caret" size={16} className={shared.caretFlipped} />
        </button>
      </div>
    </section>
  )
}
