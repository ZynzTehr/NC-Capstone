// src/ui/screens/money/money.tsx
// Third-build Spending Plan spread (frames 08-payday, 11-purchase, 12-delay, 14-days, 15-with-pay, 16-other-view).
// Full-bleed table.webp Lightroom scene, $75/$66 hero, red-clipped shortfall ticket, brass-spiral Coming up pad,
// and expandable Money by day comparison (Without pay vs With pay) with List/Calendar toggle and serrated day receipt.
import { useMemo, useRef, useState, type ReactElement } from 'react'
import {
  formatAmount,
  formatDate,
  formatMoney,
  unresolvedWords,
  type LocalDate,
  type Session,
} from '../../../packages/domain'
import { GuideArt } from '../../guide/guide-art'
import { useGuideChrome } from '../../guide/guide-chrome'
import { GuideHeader } from '../../guide/guide-header'
import { GuideIcon } from '../../guide/guide-icons'
import { Lightroom, MaterialBackdrop } from '../../guide/lightroom'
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
} from './spending-plan-model'

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const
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

  const [showDaily, setShowDaily] = useState(false)
  const [withPay, setWithPay] = useState(false)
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

  if (plan === null) return null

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

  const activeForecast = withPay && plan.hasCountedPay ? plan.withPay : plan.withoutPay
  const activeDay =
    selectedDay !== null && activeForecast.days.some((d) => d.date === selectedDay)
      ? selectedDay
      : (plan.shortfall?.date ?? activeForecast.days[0]?.date ?? plan.asOf)
  const receipt = dayReceipt(plan, session, activeDay, withPay)
  const heroFigure = balancePhrase(plan.usableTotal, plan.labelOf).replace(/ left$/, '')
  const usableText = formatMoney(plan.usableTotal, plan.labelOf)
  const endText = formatMoney(plan.withoutPay.endBalance, plan.labelOf)
  const pocketShort = plan.withoutPay.pocketShortfall
  const showPocketShort = pocketShort !== null && (plan.shortfall === null || pocketShort.date < plan.shortfall.date)
  const leadPadCount = activeForecast.days[0] !== undefined ? weekdayIndex(activeForecast.days[0].date) : 0
  const billsByDate = new Map<LocalDate, string>()
  for (const bill of plan.upcomingBills) {
    if (!billsByDate.has(bill.date)) billsByDate.set(bill.date, bill.label)
  }
  const activeDayEntry = activeForecast.days.find((d) => d.date === activeDay)
  const monthLabel = monthRangeLabel(activeForecast.days[0]?.date, activeForecast.days.at(-1)?.date)
  const hasCardBill = session.costs.some((c) => c.kind === 'currentCardMinimum' && c.issuer === 'original')

  return (
    <div className={styles.stage}>
      <div className={styles.backPlate} aria-hidden="true">
        <Lightroom scene="table" scrim="overview" playLight />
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

          <section className={styles.focusHead} aria-label="Today and upcoming shortfall">
            <div className={styles.personalToday} {...helpAttr('picture-usable')}>
              <div className={styles.kickerRow}>
                <div className={styles.nowKicker}>
                  {session.fictional !== null ? `Example · ` : ''}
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
            <output className={styles.undoBar}>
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

              {plan.upcomingBills.slice(0, 1).map((bill) => (
                <div key={`${bill.costId}-${bill.date}`} className={styles.aheadRow}>
                  <button
                    type="button"
                    className={styles.aheadBtn}
                    onClick={() => {
                      setSelectedDay(bill.date)
                      setShowDaily(true)
                      queueMicrotask(() => fullPlanRef.current?.scrollIntoView({ block: 'start' }))
                    }}
                  >
                    <GuideIcon name="paper" size={21} className={styles.rowIcon} />
                    <span className={styles.aheadLabel}>
                      <strong>{bill.label}</strong>
                      <small>Due {shortDate(bill.date)}</small>
                    </span>
                    <strong className={styles.aheadAmount}>
                      {bill.cents === null ? 'Unknown' : dollarsOf(bill.cents)}
                    </strong>
                    <GuideIcon name="next" size={17} />
                  </button>
                </div>
              ))}

              {plan.upcomingPay !== null ? (
                <div className={styles.aheadRow} {...helpAttr('picture-key-pay')}>
                  <button
                    type="button"
                    className={styles.aheadBtn}
                    onClick={() => navigate('enter', { editCost: PAY_NAMED })}
                  >
                    <GuideIcon name="save" size={21} className={styles.rowIcon} />
                    <span className={styles.aheadLabel}>
                      <strong>{plan.upcomingPay.income.method === 'check' ? 'Check expected' : 'Pay expected'}</strong>
                      <small>
                        {plan.upcomingPay.expectedDate === null
                          ? 'Date unknown'
                          : shortDate(plan.upcomingPay.expectedDate)}
                        {plan.upcomingPay.usableDate !== null &&
                        plan.upcomingPay.usableDate !== plan.upcomingPay.expectedDate
                          ? ` · May be usable ${shortDate(plan.upcomingPay.usableDate)}`
                          : ''}
                      </small>
                    </span>
                    <strong className={styles.aheadAmount}>
                      {plan.upcomingPay.cents === null ? 'Unknown' : dollarsOf(plan.upcomingPay.cents)}
                    </strong>
                    <GuideIcon name="next" size={17} />
                  </button>
                  {plan.upcomingPay.reasonNotCounted !== null ? (
                    <p className={styles.rowNote}>{plan.upcomingPay.reasonNotCounted}</p>
                  ) : null}
                  <div className={styles.aheadActions}>
                    <button
                      type="button"
                      className={styles.paidLink}
                      onClick={(event) => openModal('receipt', event.currentTarget)}
                    >
                      I got paid
                    </button>
                    {plan.upcomingPay.counted ? (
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
              ) : null}

              {plan.upcomingBills.slice(1, 3).map((bill) => (
                <div key={`${bill.costId}-${bill.date}`} className={styles.aheadRow}>
                  <button
                    type="button"
                    className={styles.aheadBtn}
                    onClick={() => {
                      setSelectedDay(bill.date)
                      setShowDaily(true)
                      queueMicrotask(() => fullPlanRef.current?.scrollIntoView({ block: 'start' }))
                    }}
                  >
                    <GuideIcon name="paper" size={21} className={styles.rowIcon} />
                    <span className={styles.aheadLabel}>
                      <strong>{bill.label}</strong>
                      <small>Due {shortDate(bill.date)}</small>
                    </span>
                    <strong className={styles.aheadAmount}>
                      {bill.cents === null ? 'Unknown' : dollarsOf(bill.cents)}
                    </strong>
                    <GuideIcon name="next" size={17} />
                  </button>
                </div>
              ))}

              {plan.upcomingBills.length === 0 && plan.upcomingPay === null ? (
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

              {plan.withoutPay.owedLater.length > 0 ? (
                <section aria-label="Owed later" className={styles.noteSection}>
                  <h3 className={styles.noteHeading}>Owed later</h3>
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
            </div>
          </section>

          <div className={styles.calendarToggleRow}>
            <button
              type="button"
              className={styles.togglePlanBtn}
              aria-expanded={showDaily}
              aria-controls="full-daily-plan"
              {...helpAttr('picture-list-toggle')}
              onClick={() => {
                const next = !showDaily
                setShowDaily(next)
                if (next) queueMicrotask(() => fullPlanRef.current?.focus({ preventScroll: false }))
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
              <div className={styles.calendarSpread}>
                <div className={styles.bound}>
                  <MaterialBackdrop tone="bound" />
                  <div className={styles.rings} aria-hidden="true" />
                  <div className={styles.boundInner}>
                    <div className={styles.boundHead}>
                      <div>
                        <h2 id="money-by-day-heading" className={styles.sectionHeading}>
                          Money by day
                        </h2>
                        <p className={styles.boundSub}>
                          {shortDate(plan.asOf)} – {shortDate(plan.planEndDate)} · Covers listed costs only.
                        </p>
                      </div>
                      <button type="button" className={styles.boundEditBtn} onClick={() => navigate('enter')}>
                        <GuideIcon name="edit" size={15} />
                        <span>Edit costs &amp; dates</span>
                      </button>
                    </div>

                    <div className={styles.planSummaryStrip}>
                      <span>
                        Balance on {shortDate(plan.asOf)} · <strong>{heroFigure}</strong>
                      </span>
                      <span>
                        End of plan ({shortDate(plan.planEndDate)}) ·{' '}
                        <strong>{balancePhrase(activeForecast.endBalance, plan.labelOf)}</strong>
                      </span>
                    </div>

                    <fieldset className={styles.forecastSwitch}>
                      <legend className={styles.srOnly}>Compare forecast with or without pay</legend>
                      <button
                        type="button"
                        className={!withPay ? `${styles.projBtn} ${styles.projActive}` : styles.projBtn}
                        aria-pressed={!withPay}
                        onClick={() => setWithPay(false)}
                      >
                        <strong>Without pay</strong>
                        <span>
                          {plan.shortfall !== null
                            ? `${dollarsOf(plan.shortfall.gapCents)} short ${shortDate(plan.shortfall.date)}`
                            : `${balancePhrase(plan.withoutPay.endBalance, plan.labelOf)} ${shortDate(plan.planEndDate)}`}
                        </span>
                      </button>
                      <button
                        type="button"
                        className={
                          withPay && plan.hasCountedPay ? `${styles.projBtn} ${styles.projActive}` : styles.projBtn
                        }
                        aria-pressed={withPay && plan.hasCountedPay}
                        disabled={!plan.hasCountedPay}
                        onClick={() => setWithPay(true)}
                      >
                        <strong>With pay</strong>
                        <span>
                          {plan.hasCountedPay
                            ? `${balancePhrase(plan.withPay.endBalance, plan.labelOf)} ${shortDate(plan.planEndDate)}`
                            : 'No countable pay listed'}
                        </span>
                      </button>
                    </fieldset>

                    {withPay && plan.hasCountedPay ? (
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
                        onClick={() => setViewMode('list')}
                      >
                        List
                      </button>
                      <button
                        type="button"
                        className={viewMode === 'calendar' ? `${styles.viewBtn} ${styles.viewActive}` : styles.viewBtn}
                        aria-pressed={viewMode === 'calendar'}
                        onClick={() => setViewMode('calendar')}
                      >
                        Calendar
                      </button>
                    </fieldset>

                    {viewMode === 'calendar' ? (
                      <>
                        {monthLabel === '' ? null : <div className={styles.calMonth}>{monthLabel}</div>}
                        <div className={styles.calendarGrid}>
                          {WEEKDAYS.map((wd) => (
                            <span key={wd} className={styles.weekdayHead} aria-hidden="true">
                              {wd}
                            </span>
                          ))}
                          {Array.from({ length: leadPadCount }, (_, i) => (
                            <span key={`pad-${i}`} className={styles.calPad} aria-hidden="true" />
                          ))}
                          {activeForecast.days.map((day) => {
                            const short = isShort(day.combined)
                            const firstShort = activeForecast.firstShortDay?.date === day.date
                            const selected = activeDay === day.date
                            const expectedMark = plan.upcomingPay?.expectedDate === day.date
                            const usableMark =
                              plan.hasCountedPay && (plan.input.pay ?? []).some((p) => p.on === day.date)
                            const billTag = billsByDate.get(day.date)
                            return (
                              <button
                                key={day.date}
                                type="button"
                                aria-pressed={selected}
                                className={`${styles.calCell}${short ? ` ${styles.calDeficit}` : ''}${firstShort ? ` ${styles.calFirstShort}` : ''}${selected ? ` ${styles.calSelected}` : ''}`}
                                onClick={() => setSelectedDay(day.date)}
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
                                {usableMark ? (
                                  <span className={styles.tagUsable}>Pay</span>
                                ) : expectedMark ? (
                                  <span className={styles.tagExpected}>Exp</span>
                                ) : billTag !== undefined ? (
                                  <span className={styles.tagBill}>{billTag}</span>
                                ) : null}
                              </button>
                            )
                          })}
                        </div>
                      </>
                    ) : (
                      <div className={styles.dayRows}>
                        {activeForecast.days.map((day) => {
                          const short = isShort(day.combined)
                          const selected = activeDay === day.date
                          return (
                            <button
                              key={day.date}
                              type="button"
                              aria-pressed={selected}
                              className={`${styles.dayRow}${short ? ` ${styles.dayRowRisk}` : ''}${selected ? ` ${styles.dayRowActive}` : ''}`}
                              onClick={() => setSelectedDay(day.date)}
                            >
                              <span>{formatDate(day.date)}</span>
                              <strong>{balancePhrase(day.combined, plan.labelOf)}</strong>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {receipt === null ? null : (
                  <aside className={styles.strip} aria-label={`Details for ${receipt.heading}`} data-day-panel="">
                    <MaterialBackdrop tone="receipt" />
                    <GuideArt name="clip" className={styles.stripClip} />
                    <div className={styles.stripInner}>
                      {activeDayEntry === undefined ? null : (
                        <div className={styles.stripKicker}>Day {activeDayEntry.day}</div>
                      )}
                      <h3 className={styles.stripTitle}>{receipt.heading}</h3>
                      <p className={styles.stripSub}>
                        {withPay && plan.hasCountedPay ? 'With expected pay' : 'Without expected pay'}
                      </p>
                      <div className={styles.stripRows}>
                        {receipt.startCents === null ? null : (
                          <div className={styles.stripPair}>
                            <span>Start of day</span>
                            <strong>{dollarsOf(receipt.startCents)}</strong>
                          </div>
                        )}
                        {receipt.payCountedCents === null ? null : (
                          <div className={`${styles.stripPair} ${styles.stripCredit}`}>
                            <span>Expected pay usable</span>
                            <strong>+{dollarsOf(receipt.payCountedCents)}</strong>
                          </div>
                        )}
                        {receipt.costs.map((cost) => (
                          <div key={`${cost.costId}-${cost.label}`} className={styles.stripPair}>
                            <span>{cost.label}</span>
                            <strong>{cost.cents === null ? 'Unknown' : `−${dollarsOf(cost.cents)}`}</strong>
                          </div>
                        ))}
                        <div className={`${styles.stripPair} ${styles.stripFinal}`}>
                          <span>End of day</span>
                          <strong className={isShort(receipt.endBalance) ? styles.stripShort : undefined}>
                            {balancePhrase(receipt.endBalance, plan.labelOf)}
                          </strong>
                        </div>
                      </div>
                      {!withPay &&
                      plan.upcomingPay !== null &&
                      plan.upcomingPay.expectedDate === activeDay &&
                      plan.upcomingPay.cents !== null ? (
                        <p className={styles.stripNote}>
                          Expected pay ({dollarsOf(plan.upcomingPay.cents)}) is left out of the Without pay view.
                        </p>
                      ) : null}
                      <div className={styles.stripActions}>
                        <button
                          type="button"
                          className={styles.stripLink}
                          onClick={(event) => openModal('bills', event.currentTarget)}
                        >
                          Review bills
                        </button>
                        <button type="button" className={styles.stripLink} onClick={() => navigate('enter')}>
                          Edit costs &amp; dates
                        </button>
                        {hasCardBill ? (
                          <button type="button" className={styles.stripLink} onClick={() => navigate('card-bill')}>
                            Compare a lower card payment
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </aside>
                )}
              </div>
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

      <MoneyDialog
        kind={modalKind}
        dialogRef={modalRef}
        session={session}
        plan={plan}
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
