// src/features/spending-plan/money.tsx
// Spending Plan spread orchestrator: state, dialogs, and layout composition.
import { useCallback, useMemo, useRef, useState, type ReactElement } from 'react'
import { formatAmount, formatDate, type LocalDate, type Session } from '../../domain'
import { balancePhrase, buildSpendingPlan, dayReceipt, dollarsOf, shortDate } from '../../domain/spending-plan'
import { useGuideChrome } from '../../design/layout/guide-chrome'
import { GuideHeader } from '../../design/layout/guide-header'
import { GuideIcon } from '../../design/layout/guide-icons'
import { Lightroom } from '../../design/layout/lightroom'
import { useMemory, useWrenHolder } from '../../app/memory'
import { useSession } from '../../app/session-store'
import { useNavigate } from '../../app/shell'
import { helpAttr } from '../../design/primitives/targets'
import { ComingUpPad } from './coming-up-pad'
import { DailyPlanSection } from './daily-plan-section'
import { monthRangeLabel } from './day-calendar-grid'
import { FoodHelpSection, FoodHelpSources } from './food-help'
import { MoneyDialog, type MoneyModalKind } from './money-dialogs'
import { MoneyHero } from './money-hero'
import styles from './money.module.css'
import { sameProjected, useMoneyMotion } from './use-money-motion'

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

  const monthShiftRef = useRef<{ dir: -1 | 1; targetMonth: string } | null>(null)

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

  const { pendingPayShiftRef, animateDetailLift } = useMoneyMotion({
    showDaily,
    viewMode,
    activeWithPayNow,
    activeMonthKeyNow,
    undoState,
    calendarGridNode,
    boundRef,
    forecastSwitchRef,
    dayDetailRef,
    undoBarRef,
    monthShiftRef,
    stepCalendarMonth,
  })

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
  const activeDayEntry = activeForecast.days.find((d) => d.date === activeDay)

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

          <MoneyHero heroRef={heroRef} session={session} plan={plan} heroFigure={heroFigure} onOpenModal={openModal} />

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

          <ComingUpPad
            plan={plan}
            showDaily={showDaily}
            toggleDailyBtnRef={toggleDailyBtnRef}
            onSelectBillDay={(date) => {
              setSelectedDay(date)
              setShowDaily(true)
              queueMicrotask(() => {
                fullPlanRef.current?.focus({ preventScroll: true })
                fullPlanRef.current?.scrollIntoView({ block: 'start' })
              })
            }}
            onToggleDaily={() => {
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
            onOpenModal={openModal}
            onNavigate={navigate}
          />

          {showDaily ? (
            <DailyPlanSection
              session={session}
              plan={plan}
              heroFigure={heroFigure}
              activeForecast={activeForecast}
              activeDay={activeDay}
              activeDayEntry={activeDayEntry}
              activeWithPay={activeWithPay}
              viewMode={viewMode}
              listExpanded={listExpanded}
              receipt={receipt}
              fullPlanRef={fullPlanRef}
              boundRef={boundRef}
              forecastSwitchRef={forecastSwitchRef}
              dayDetailRef={dayDetailRef}
              onSetCalendarGridNode={setCalendarGridNode}
              onToggleForecastPay={toggleForecastPay}
              onSetViewMode={(mode) => {
                if (viewMode === mode) return
                setViewMode(mode)
                setLiveStatus(mode === 'list' ? 'List view.' : 'Calendar view.')
              }}
              onStepMonth={stepCalendarMonth}
              onSelectCalendarDay={(date) => {
                setSelectedDay(date)
                animateDetailLift()
                if (typeof matchMedia === 'function' && matchMedia('(max-width: 49.375em)').matches) {
                  queueMicrotask(() => dayDetailRef.current?.scrollIntoView({ block: 'center' }))
                }
              }}
              onSelectListDay={setSelectedDay}
              onSetListExpanded={setListExpanded}
              onOpenModal={openModal}
              onNavigate={navigate}
              onBackToSummary={() => {
                setShowDaily(false)
                queueMicrotask(() => heroRef.current?.scrollIntoView({ block: 'start' }))
              }}
            />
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
          return done.ok
        }}
      />
    </div>
  )
}
