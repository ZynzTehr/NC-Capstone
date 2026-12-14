// src/ui/screens/money/money-dialogs.tsx
// Accessible modal dialogs for the Spending Plan:
// 1. "What if I buy it?" pure purchase trial (frame 11-purchase)
// 2. "What can I spend?" today breakdown
// 3. "Calendar estimate" ribbon forecast dialog with 1-tap Without/With pay switch
// 4. "What can I do?" shortfall options
// 5. "What if payday is late?" pure delay trial with serrated slip (frame 12-delay)
// 6. "Review bills" bill status editor (frame 17-bills)
// 7. "Money received" pay receipt recorder (frame 13-receipt)
// 8. "Update my plan" edit launcher
import { useMemo, useState, type ReactElement, type RefObject } from 'react'
import {
  formatAmount,
  monthlyDates,
  parseMoney,
  planWindow,
  weeklyDates,
  type CostId,
  type LocalDate,
  type PayReceiptInput,
  type ReceiptPocket,
  type Session,
} from '../../../packages/domain'
import { GuideDialog } from '../../guide/guide-dialog'
import dlg from '../../guide/guide-dialog.module.css'
import { GuideIcon } from '../../guide/guide-icons'
import { CustomCalendarPicker, formatReadableDate } from '../../parts/custom-calendar-picker'
import { CustomSelect, type SelectOption } from '../../parts/custom-select'
import { notCountedLines } from '../../parts/not-counted'
import { PAY_NAMED, type Subject } from '../../shell/memory'
import type { ScreenId } from '../../shell/screen-ids'
import styles from './money-dialogs.module.css'
import {
  balancePhrase,
  dayReceipt,
  dollarsOf,
  incomeSourceLabel,
  isShort,
  longDayHeading,
  shortDate,
  tryPayDelay,
  tryPurchase,
  type SpendingPlanData,
} from './spending-plan-model'

export type MoneyModalKind =
  | 'purchase'
  | 'today'
  | 'estimate'
  | 'options'
  | 'delay'
  | 'edit'
  | 'bills'
  | 'receipt'
  | null

export type BillStatusUpdate = { costId: CostId; date: LocalDate; paid: boolean }

const OPTION_ROWS: readonly { title: string; subtitle: string; to: ScreenId }[] = [
  {
    title: 'Check my balances and costs',
    subtitle: 'Review amounts, due dates, and how you can pay.',
    to: 'enter',
  },
  {
    title: 'Lower my credit card payment',
    subtitle: 'Prepare what to say to your card company.',
    to: 'card-bill',
  },
  {
    title: 'Food & financial help',
    subtitle: 'See the official ways to apply for food assistance. This step asks no money questions.',
    to: 'routes',
  },
]

const EDIT_NAV_ROWS: readonly { title: string; subtitle: string; to: ScreenId; subject?: Partial<Subject> }[] = [
  {
    title: 'Balances, costs & dates',
    subtitle: 'Cash, release card, bank accounts, bills, and plan end date.',
    to: 'enter',
  },
  {
    title: 'Expected pay',
    subtitle: 'Edit amount, arrival day, or when you can spend it.',
    to: 'enter',
    subject: { editCost: PAY_NAMED },
  },
  {
    title: 'Update from today',
    subtitle: 'Enter a fresh balance count and mark paid items.',
    to: 'update',
  },
  {
    title: 'Record what happened',
    subtitle: 'Track applications, card checks, or responses.',
    to: 'record',
  },
]

const BILL_STATUS_OPTIONS: readonly SelectOption[] = [
  { value: 'due', label: 'Still due' },
  { value: 'paid', label: 'Paid' },
]

function reviewableBills(
  session: Session,
): { key: string; costId: CostId; label: string; date: LocalDate; cents: number | null; paid: boolean }[] {
  if (session.plan === null || session.snapshot === null) return []
  const win = planWindow(session.plan)
  const from = session.snapshot.asOf
  const rows: { key: string; costId: CostId; label: string; date: LocalDate; cents: number | null; paid: boolean }[] =
    []
  for (const cost of session.costs) {
    if (cost.schedule.kind === 'daily') continue
    const cents = cost.amount.kind === 'known' ? cost.amount.cents : null
    const dates =
      cost.schedule.kind === 'once'
        ? cost.schedule.on.kind === 'known' && cost.schedule.on.date <= win.end
          ? [cost.schedule.on.date]
          : []
        : cost.schedule.kind === 'weekly'
          ? weeklyDates(cost.schedule, win.end)
          : monthlyDates(cost.schedule, win.end)
    for (const date of dates) {
      if (date < from) continue
      rows.push({
        key: `${cost.id}:${date}`,
        costId: cost.id,
        label: cost.label,
        date,
        cents,
        paid: cost.paid.includes(date),
      })
    }
  }
  return rows.toSorted((a, b) => a.date.localeCompare(b.date) || a.label.localeCompare(b.label))
}

export function MoneyDialog(props: {
  kind: MoneyModalKind
  dialogRef: RefObject<HTMLDialogElement | null>
  session: Session
  plan: SpendingPlanData
  activeDay: LocalDate
  withPay: boolean
  onToggleWithPay: (next: boolean) => void
  onClose: () => void
  onOpenModal: (kind: Exclude<MoneyModalKind, null>) => void
  onOpenWren: () => void
  onNavigate: (to: ScreenId, subject?: Partial<Subject>) => void
  onAddPurchase: (cents: number, method: 'either' | 'cash' | 'card' | 'bank') => void
  onUpdateBills: (changes: readonly BillStatusUpdate[]) => void
  onRecordReceipt: (input: PayReceiptInput) => void
}): ReactElement {
  const {
    kind,
    dialogRef,
    session,
    plan,
    activeDay,
    withPay,
    onToggleWithPay,
    onClose,
    onOpenModal,
    onOpenWren,
    onNavigate,
    onAddPurchase,
    onUpdateBills,
    onRecordReceipt,
  } = props
  const [priceText, setPriceText] = useState('')
  const [method, setMethod] = useState<'either' | 'cash' | 'card' | 'bank'>('either')
  const [delayDays, setDelayDays] = useState(3)
  const bills = useMemo(() => reviewableBills(session), [session])
  const [billChoices, setBillChoices] = useState<Record<string, 'due' | 'paid'>>({})

  const defaultPocket: ReceiptPocket =
    session.snapshot?.bank?.checking !== undefined
      ? 'checking'
      : session.snapshot?.bank?.savings !== undefined
        ? 'savings'
        : 'cash'
  const defaultRemainingDate = plan.upcomingPay?.usableDate ?? null
  const [receiptAmountText, setReceiptAmountText] = useState('')
  const [receiptPocket, setReceiptPocket] = useState<ReceiptPocket>(defaultPocket)
  const [alreadyIncluded, setAlreadyIncluded] = useState<boolean | null>(null)
  const [keepRemaining, setKeepRemaining] = useState<boolean>(true)
  const [remainingDate, setRemainingDate] = useState<LocalDate | null>(defaultRemainingDate)
  const [receiptError, setReceiptError] = useState('')

  const snap = session.snapshot
  const pocketCents = (p: ReceiptPocket): number | null => {
    const amt =
      p === 'cash' ? snap?.cash : p === 'checking' ? snap?.bank?.checking?.amount : snap?.bank?.savings?.amount
    return amt?.kind === 'known' ? amt.cents : null
  }
  const pocketLabel = (p: ReceiptPocket, name: string): string => {
    const cents = pocketCents(p)
    return cents === null ? name : `${name} · ${dollarsOf(cents)}`
  }
  const pocketOptions: SelectOption[] = [
    { value: 'cash', label: pocketLabel('cash', 'Cash') },
    { value: 'checking', label: pocketLabel('checking', 'Checking') },
    ...(snap?.bank?.savings !== undefined ? [{ value: 'savings', label: pocketLabel('savings', 'Savings') }] : []),
  ]
  const currentCents = pocketCents(receiptPocket)
  const currentPocketBalanceText = currentCents === null ? 'current' : dollarsOf(currentCents)
  const parsedReceipt = receiptAmountText.trim() === '' ? null : parseMoney(receiptAmountText.trim())
  const receiptCents =
    parsedReceipt !== null && parsedReceipt.ok && parsedReceipt.amount.kind === 'known'
      ? parsedReceipt.amount.cents
      : null
  const expectedPayCents = plan.upcomingPay?.cents ?? null
  const remainingPreviewCents =
    expectedPayCents !== null && receiptCents !== null && receiptCents > 0 && receiptCents < expectedPayCents
      ? expectedPayCents - receiptCents
      : null

  const methodOptions: SelectOption[] = [
    { value: 'either', label: 'Any money I can use' },
    { value: 'cash', label: 'Cash' },
    ...(session.snapshot?.card.access === 'available' ? [{ value: 'card', label: 'Release card' }] : []),
    ...(session.snapshot?.bank?.checking?.counted === true || session.snapshot?.bank?.savings?.counted === true
      ? [{ value: 'bank', label: 'Bank account' }]
      : []),
  ]

  const parsedPrice = priceText.trim() === '' ? null : parseMoney(priceText.trim())
  const trial =
    parsedPrice !== null && parsedPrice.ok && parsedPrice.amount.kind === 'known'
      ? tryPurchase(session, parsedPrice.amount.cents, method)
      : null
  const delay = kind === 'delay' ? tryPayDelay(session, delayDays) : null
  const estimateReceipt = kind === 'estimate' ? dayReceipt(plan, session, activeDay, withPay) : null

  const payContextLine =
    plan.upcomingPay === null
      ? null
      : [
          incomeSourceLabel(plan.upcomingPay.income.source),
          ...(plan.upcomingPay.cents === null ? [] : [dollarsOf(plan.upcomingPay.cents)]),
          ...(plan.upcomingPay.expectedDate === null ? [] : [`Expected ${shortDate(plan.upcomingPay.expectedDate)}`]),
        ].join(' · ')

  const title =
    kind === 'purchase'
      ? 'What if I buy it?'
      : kind === 'today'
        ? 'What can I spend?'
        : kind === 'estimate'
          ? 'Calendar estimate'
          : kind === 'options'
            ? 'What can I do?'
            : kind === 'delay'
              ? 'What if payday is late?'
              : kind === 'bills'
                ? 'Review bills'
                : kind === 'receipt'
                  ? 'Money received'
                  : 'Update my plan'

  const showInlineWren = kind === 'purchase' || kind === 'delay' || kind === 'bills' || kind === 'receipt'
  const closeAndReset = (): void => {
    setPriceText('')
    setMethod('either')
    setBillChoices({})
    setReceiptAmountText('')
    setAlreadyIncluded(null)
    setKeepRemaining(true)
    setRemainingDate(defaultRemainingDate)
    setReceiptError('')
    onClose()
  }

  const billsDirty =
    kind === 'bills' &&
    bills.some((bill) => {
      const chosen = billChoices[bill.key]
      return chosen !== undefined && (chosen === 'paid') !== bill.paid
    })
  const receiptDirty =
    kind === 'receipt' &&
    (receiptAmountText.trim() !== '' ||
      alreadyIncluded !== null ||
      !keepRemaining ||
      remainingDate !== defaultRemainingDate)

  return (
    <GuideDialog
      open={kind !== null}
      title={title}
      titleId="money-modal-title"
      dialogRef={dialogRef}
      onClose={closeAndReset}
      onOpenWren={showInlineWren ? onOpenWren : undefined}
      dirty={billsDirty || receiptDirty}
    >
      {kind === 'purchase' ? (
        <div className={styles.purchaseStack}>
          <p className={dlg.copy}>
            Try an extra cost for today. Leave out anything you already planned for. This won’t change your plan.
          </p>
          <div className={styles.amountField}>
            <label htmlFor="trial-price" className={styles.fieldLabel}>
              How much would it cost?
            </label>
            <div className={dlg.cashIn}>
              <span aria-hidden="true">$</span>
              <input
                id="trial-price"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                maxLength={13}
                value={priceText}
                aria-describedby="trial-price-error"
                onChange={(event) => setPriceText(event.target.value)}
              />
            </div>
            <output id="trial-price-error" className={styles.error}>
              {parsedPrice !== null && !parsedPrice.ok ? 'Enter an amount like 12 or 12.50.' : ''}
            </output>
          </div>

          {methodOptions.length > 2 ? (
            <CustomSelect
              id="trial-method"
              label="How would you pay?"
              options={methodOptions}
              value={method}
              onChange={(next) => {
                if (next === 'either' || next === 'cash' || next === 'card' || next === 'bank') setMethod(next)
              }}
            />
          ) : null}

          <output className={styles.statusOut} aria-live="polite">
            {trial === null ? null : !trial.ok ? (
              <p className={styles.error}>{trial.reason}</p>
            ) : (
              <div key={`${trial.cents}-${method}`} className={styles.trySlip}>
                <div className={styles.tryTop}>After today’s costs</div>
                <div className={styles.tryNumbers}>
                  <div>
                    <span>Without it</span>
                    <strong>{balancePhrase(trial.beforeToday, plan.labelOf)}</strong>
                  </div>
                  <GuideIcon name="next" size={18} />
                  <div>
                    <span>With it</span>
                    <strong className={isShort(trial.afterToday) ? styles.shortText : undefined}>
                      {balancePhrase(trial.afterToday, plan.labelOf)}
                    </strong>
                  </div>
                </div>

                {trial.todayPocketShort === null ? null : (
                  <p className={styles.shortWarn}>
                    You’d be {dollarsOf(-trial.todayPocketShort.cents)} short in {trial.todayPocketShort.pocket} today.
                  </p>
                )}

                <div className={styles.impactLine}>
                  <strong>{trial.hasCountedPay ? 'Without expected pay' : 'Looking ahead'}</strong>
                  <p>
                    You’d {isShort(trial.afterFocus) ? 'be ' : 'have '}
                    {balancePhrase(trial.afterFocus, plan.labelOf)} on {shortDate(trial.focusDate)}
                    {isShort(trial.beforeFocus) &&
                    isShort(trial.afterFocus) &&
                    (trial.beforeFocus.kind === 'complete' || trial.beforeFocus.kind === 'partial')
                      ? ` instead of ${dollarsOf(-trial.beforeFocus.cents)}`
                      : ''}
                    .
                  </p>
                  {trial.focusCosts.length > 0 ? (
                    <p className={dlg.small}>
                      Due {shortDate(trial.focusDate)} · {trial.focusCosts.join(', ')}
                    </p>
                  ) : null}
                </div>

                {trial.hasCountedPay && trial.withPayFocus !== null ? (
                  <div className={styles.impactLine}>
                    <strong>If pay is ready on time</strong>
                    <p>
                      You’d {isShort(trial.withPayFocus) ? 'be ' : 'have '}
                      {balancePhrase(trial.withPayFocus, plan.labelOf)} on {shortDate(trial.focusDate)}.
                    </p>
                  </div>
                ) : null}

                <p className={dlg.small}>
                  Includes your entries through {shortDate(trial.planEndDate)}. Keep money for bills after that date.
                </p>
              </div>
            )}
          </output>

          <div className={dlg.actions}>
            <button type="button" className={dlg.primary} onClick={closeAndReset}>
              <span>Back to my plan</span>
            </button>
            {trial !== null && trial.ok ? (
              <button
                type="button"
                className={dlg.outline}
                onClick={() => {
                  onAddPurchase(trial.cents, method)
                  closeAndReset()
                }}
              >
                Add this cost to my plan
              </button>
            ) : null}
            {priceText !== '' ? (
              <button type="button" className={dlg.linkBtn} onClick={() => setPriceText('')}>
                Try another price
              </button>
            ) : null}
          </div>
        </div>
      ) : kind === 'today' ? (
        <div className={dlg.stack}>
          <p className={dlg.copy}>Based on your entries for {shortDate(plan.asOf)}. Expected pay is left out.</p>
          <div className={styles.pairs}>
            {snap === null
              ? null
              : [
                  ['Cash on hand', formatAmount(snap.cash)],
                  ...(snap.card.amount.kind !== 'notApplicable'
                    ? [
                        [
                          'Release card',
                          snap.card.access === 'available' ? formatAmount(snap.card.amount) : 'Left out until usable',
                        ],
                      ]
                    : []),
                  ...(snap.bank?.checking !== undefined
                    ? [
                        [
                          'Checking account',
                          snap.bank.checking.counted
                            ? formatAmount(snap.bank.checking.amount)
                            : `${formatAmount(snap.bank.checking.amount)} · Not counted`,
                        ],
                      ]
                    : []),
                  ...(snap.bank?.savings !== undefined
                    ? [
                        [
                          'Savings account',
                          snap.bank.savings.counted
                            ? formatAmount(snap.bank.savings.amount)
                            : `${formatAmount(snap.bank.savings.amount)} · Not counted`,
                        ],
                      ]
                    : []),
                ].map(([label, value]) => (
                  <div key={label} className={styles.pair}>
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}
            <div className={`${styles.pair} ${styles.pairTotal}`}>
              <span>Money you can spend now</span>
              <strong>{balancePhrase(plan.usableTotal, plan.labelOf).replace(/ left$/, '')}</strong>
            </div>
            {plan.todayCosts.map((item) => (
              <div key={`${item.costId}-${item.label}`} className={styles.pair}>
                <span>{item.label}</span>
                <strong>{item.cents === null ? 'Unknown' : `−${dollarsOf(item.cents)}`}</strong>
              </div>
            ))}
            <div className={`${styles.pair} ${styles.pairTotal}`}>
              <span>After today’s listed costs</span>
              <strong>{balancePhrase(plan.todayAfter, plan.labelOf)}</strong>
            </div>
          </div>
          {session.plan !== null && plan.withoutPay.withdrawalsNotApplied.length > 0
            ? [...notCountedLines(session, session.plan, plan.withoutPay.withdrawalsNotApplied).values()].map(
                (line) => (
                  <p key={line} className={dlg.note}>
                    {line}
                  </p>
                ),
              )
            : null}
          {plan.shortfall !== null ? (
            <p className={dlg.note}>
              Without new pay, you’d be {dollarsOf(plan.shortfall.gapCents)} short on {shortDate(plan.shortfall.date)}.
            </p>
          ) : null}
          <div className={dlg.actions}>
            <button
              type="button"
              className={dlg.primary}
              onClick={() => {
                closeAndReset()
                onNavigate('enter')
              }}
            >
              <span>Update balances</span>
              <GuideIcon name="next" size={18} />
            </button>
            <button type="button" className={dlg.linkBtn} onClick={closeAndReset}>
              Back to plan
            </button>
          </div>
        </div>
      ) : kind === 'estimate' ? (
        <div className={dlg.stack}>
          <p className={dlg.copy}>
            <strong>
              {withPay && plan.hasCountedPay ? 'With pay' : 'Without pay'} · {longDayHeading(activeDay)}
            </strong>
          </p>
          <p className={dlg.copy}>
            {withPay && plan.hasCountedPay
              ? 'This estimate adds expected money on the day you can use it. Your money today stays the same.'
              : 'This estimate counts the balances you entered and leaves out expected pay.'}
          </p>
          {estimateReceipt === null ? null : (
            <div className={styles.pairs}>
              {estimateReceipt.startCents === null ? null : (
                <div className={styles.pair}>
                  <span>Start of day</span>
                  <strong>{dollarsOf(estimateReceipt.startCents)}</strong>
                </div>
              )}
              {estimateReceipt.payCountedCents === null ? null : (
                <div className={styles.pair}>
                  <span>Expected pay</span>
                  <strong>+{dollarsOf(estimateReceipt.payCountedCents)}</strong>
                </div>
              )}
              {estimateReceipt.costs.map((cost) => (
                <div key={`${cost.costId}-${cost.label}`} className={styles.pair}>
                  <span>{cost.label}</span>
                  <strong>{cost.cents === null ? 'Unknown' : `−${dollarsOf(cost.cents)}`}</strong>
                </div>
              ))}
              <div className={`${styles.pair} ${styles.pairTotal}`}>
                <span>End of day</span>
                <strong>{balancePhrase(estimateReceipt.endBalance, plan.labelOf)}</strong>
              </div>
            </div>
          )}
          <div className={dlg.actions}>
            {plan.hasCountedPay ? (
              <button
                type="button"
                className={dlg.primary}
                onClick={() => {
                  onToggleWithPay(!withPay)
                  closeAndReset()
                }}
              >
                <span>{withPay ? 'See without pay' : 'See with pay'}</span>
                <GuideIcon name="next" size={18} />
              </button>
            ) : (
              <button
                type="button"
                className={dlg.primary}
                onClick={() => {
                  closeAndReset()
                  onNavigate('enter', { editCost: PAY_NAMED })
                }}
              >
                <span>Add expected pay</span>
                <GuideIcon name="next" size={18} />
              </button>
            )}
            <button type="button" className={dlg.linkBtn} onClick={closeAndReset}>
              Back to plan
            </button>
          </div>
        </div>
      ) : kind === 'options' ? (
        <div className={dlg.stack}>
          {session.plan !== null && plan.withoutPay.withdrawalsNotApplied.length > 0
            ? [...notCountedLines(session, session.plan, plan.withoutPay.withdrawalsNotApplied).values()].map(
                (line) => (
                  <p key={line} className={dlg.note}>
                    {line}
                  </p>
                ),
              )
            : null}
          {plan.shortfall !== null ? (
            <p className={dlg.copy}>
              <strong>
                {dollarsOf(plan.shortfall.gapCents)} short on {shortDate(plan.shortfall.date)} without new pay.
              </strong>{' '}
              You’d start with {dollarsOf(plan.shortfall.startCents)} and need {dollarsOf(plan.shortfall.needCents)}{' '}
              that day.
            </p>
          ) : (
            <p className={dlg.copy}>Review your balances, bills, or assistance routes from here.</p>
          )}
          <div className={dlg.rows}>
            {OPTION_ROWS.map((item) => (
              <button
                key={item.to}
                type="button"
                className={dlg.row}
                onClick={() => {
                  closeAndReset()
                  onNavigate(item.to)
                }}
              >
                <span>
                  <strong>{item.title}</strong>
                  <small>{item.subtitle}</small>
                </span>
                <GuideIcon name="next" size={18} />
              </button>
            ))}
          </div>
          <div className={dlg.actions}>
            <button type="button" className={dlg.primary} onClick={closeAndReset}>
              Back to my plan
            </button>
          </div>
        </div>
      ) : kind === 'delay' ? (
        <div className={styles.delayStack}>
          {payContextLine !== null ? (
            <p className={styles.receiptContext}>
              <strong>{payContextLine}</strong>
            </p>
          ) : null}
          <p className={styles.delayLead}>Count from the day you can use the money. Your plan won’t change.</p>
          <fieldset className={styles.delayOptions}>
            <legend className={styles.srOnly}>Days late</legend>
            {[1, 3, 7].map((days) => (
              <button
                key={days}
                type="button"
                className={delayDays === days ? `${styles.segment} ${styles.segmentActive}` : styles.segment}
                aria-pressed={delayDays === days}
                onClick={() => setDelayDays(days)}
              >
                {days === 1 ? '1 day' : `${days} days`}
              </button>
            ))}
          </fieldset>
          {delay !== null && delay.ok ? (
            <output className={styles.delaySlip} aria-live="polite">
              <div className={styles.delaySlipSmall}>Pay available</div>
              <div className={styles.delayRoute}>
                <span>{shortDate(delay.originalDate)}</span>
                <GuideIcon name="next" size={18} />
                <strong key={delay.delayedDate} className={styles.delayDateEm}>
                  {shortDate(delay.delayedDate)}
                </strong>
              </div>
              <h3 className={isShort(delay.lateBalance) ? styles.delayShortTitle : styles.delayTitle}>
                {isShort(delay.lateBalance)
                  ? `${balancePhrase(delay.lateBalance, plan.labelOf)} on ${shortDate(delay.focusDate)}`
                  : `You’d still have ${balancePhrase(delay.lateBalance, plan.labelOf)} on ${shortDate(delay.focusDate)}`}
              </h3>
              <div className={styles.delaySlipSmall}>End of day · {shortDate(delay.focusDate)}</div>
              <div className={styles.pairs}>
                <div className={styles.pair}>
                  <span>On time</span>
                  <strong>{balancePhrase(delay.onTimeBalance, plan.labelOf)}</strong>
                </div>
                <div className={styles.pair}>
                  <span>{delay.delayDays === 1 ? '1 day' : `${delay.delayDays} days`} late</span>
                  <strong>{balancePhrase(delay.lateBalance, plan.labelOf)}</strong>
                </div>
              </div>
              {delay.dueItems.length > 0 ? (
                <div className={styles.delayCosts}>
                  <strong className={styles.delayCostsTitle}>Due that day</strong>
                  {delay.dueItems.map((item) => (
                    <div key={`${item.costId}-${item.label}`} className={styles.pair}>
                      <span>{item.label}</span>
                      <strong>{item.cents === null ? 'Unknown' : dollarsOf(item.cents)}</strong>
                    </div>
                  ))}
                </div>
              ) : null}
              {delay.afterPlanEnd ? (
                <p className={styles.delaySlipNote}>You couldn’t use this money until after your plan ends.</p>
              ) : delay.delayedDateBalance !== null &&
                !isShort(delay.delayedDateBalance) &&
                delay.focusDate !== delay.delayedDate ? (
                <p className={styles.delaySlipNote}>
                  You’d have {balancePhrase(delay.delayedDateBalance, plan.labelOf)} in total on{' '}
                  {shortDate(delay.delayedDate)}.
                </p>
              ) : null}
            </output>
          ) : (
            <p className={dlg.copy}>{delay !== null && !delay.ok ? delay.reason : ''}</p>
          )}
          <div className={dlg.actions}>
            <button type="button" className={dlg.primary} onClick={closeAndReset}>
              Back to my plan
            </button>
            <button
              type="button"
              className={styles.cancelBtn}
              onClick={() => {
                closeAndReset()
                onNavigate('enter', { editCost: PAY_NAMED })
              }}
            >
              Expected pay
            </button>
          </div>
        </div>
      ) : kind === 'bills' ? (
        <div className={styles.billsStack}>
          <p className={styles.billsIntro}>
            Choose “Paid” if the money has already left your balance. These changes only affect your plan. Daily costs
            start on {shortDate(plan.asOf)}.
          </p>
          {bills.length === 0 ? (
            <p className={dlg.copy}>No dated bills are listed in this plan yet.</p>
          ) : (
            <div className={styles.billList}>
              {bills.map((bill) => {
                const current = billChoices[bill.key] ?? (bill.paid ? 'paid' : 'due')
                return (
                  <div key={bill.key} className={styles.billBlock}>
                    <h3 className={styles.billDate}>{formatReadableDate(bill.date)}</h3>
                    <CustomSelect
                      id={`bill-status-${bill.key}`}
                      label={`${bill.label} · ${bill.cents === null ? 'Unknown' : dollarsOf(bill.cents)}`}
                      options={BILL_STATUS_OPTIONS}
                      value={current}
                      onChange={(next) => {
                        if (next === 'due' || next === 'paid') {
                          setBillChoices((prev) => ({ ...prev, [bill.key]: next }))
                        }
                      }}
                    />
                  </div>
                )
              })}
            </div>
          )}
          <div className={styles.billsActions}>
            <button
              type="button"
              className={dlg.primary}
              onClick={() => {
                const changes: BillStatusUpdate[] = []
                for (const bill of bills) {
                  const chosen = billChoices[bill.key]
                  if (chosen === undefined) continue
                  const nextPaid = chosen === 'paid'
                  if (nextPaid !== bill.paid) changes.push({ costId: bill.costId, date: bill.date, paid: nextPaid })
                }
                if (changes.length > 0) onUpdateBills(changes)
                closeAndReset()
              }}
            >
              <span>Update my plan</span>
              <GuideIcon name="next" size={18} />
            </button>
            <button type="button" className={styles.cancelBtn} onClick={closeAndReset}>
              Cancel
            </button>
          </div>
        </div>
      ) : kind === 'receipt' ? (
        <div className={styles.receiptStack}>
          <p className={styles.receiptLead}>
            Only enter money you can use now. If a check hasn’t cleared, come back when the funds are available.
          </p>
          {payContextLine !== null ? (
            <p className={styles.receiptContext}>
              <strong>{payContextLine}</strong>
            </p>
          ) : null}

          <div className={styles.amountField}>
            <label htmlFor="receipt-amount" className={styles.fieldLabel}>
              How much can you use now?
            </label>
            <div className={dlg.cashIn}>
              <span aria-hidden="true">$</span>
              <input
                id="receipt-amount"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                maxLength={13}
                value={receiptAmountText}
                aria-describedby="receipt-error"
                onChange={(event) => {
                  setReceiptAmountText(event.target.value)
                  setReceiptError('')
                }}
              />
            </div>
            <output id="receipt-error" className={styles.error}>
              {receiptError}
            </output>
          </div>

          <div className={styles.compactControl}>
            <CustomSelect
              id="receipt-pocket"
              label="Where is the money now?"
              options={pocketOptions}
              value={receiptPocket}
              onChange={(next) => {
                if (next === 'cash' || next === 'checking' || next === 'savings') setReceiptPocket(next)
              }}
            />
          </div>

          <fieldset className={styles.radioGroup}>
            <legend className={styles.fieldLabel}>Is it already in the {currentPocketBalanceText} balance?</legend>
            <label className={styles.radioRow}>
              <input
                type="radio"
                name="receipt-included"
                checked={alreadyIncluded === false}
                onChange={() => {
                  setAlreadyIncluded(false)
                  setReceiptError('')
                }}
              />
              <span>No, add it</span>
            </label>
            <label className={styles.radioRow}>
              <input
                type="radio"
                name="receipt-included"
                checked={alreadyIncluded === true}
                onChange={() => {
                  setAlreadyIncluded(true)
                  setReceiptError('')
                }}
              />
              <span>Yes, it’s already included</span>
            </label>
          </fieldset>

          {remainingPreviewCents !== null ? (
            <div className={styles.restBlock}>
              <label className={styles.checkInline}>
                <input
                  type="checkbox"
                  checked={keepRemaining}
                  onChange={(event) => setKeepRemaining(event.target.checked)}
                />
                <span>I still expect {dollarsOf(remainingPreviewCents)}</span>
              </label>
              {keepRemaining ? (
                <div className={styles.compactControl}>
                  <CustomCalendarPicker
                    id="receipt-rest-date"
                    label="When can you use the rest? (optional)"
                    value={remainingDate}
                    initialFocus={plan.upcomingPay?.usableDate ?? plan.asOf}
                    allowUnsure
                    placeholderLabel="Choose a date"
                    onChange={setRemainingDate}
                  />
                </div>
              ) : null}
            </div>
          ) : null}

          <div className={dlg.actions}>
            <button
              type="button"
              className={dlg.primary}
              onClick={() => {
                if (receiptCents === null || receiptCents < 1) {
                  setReceiptError('Enter an amount greater than $0.')
                  return
                }
                if (alreadyIncluded === null) {
                  setReceiptError('Choose whether this money is already in your balance.')
                  return
                }
                onRecordReceipt({
                  incomeIndex: plan.upcomingPay?.index ?? 0,
                  receivedCents: receiptCents,
                  pocket: receiptPocket,
                  alreadyIncluded,
                  keepRemaining,
                  remainingUsableOn: keepRemaining ? remainingDate : null,
                })
                closeAndReset()
              }}
            >
              <span>Update my plan</span>
              <GuideIcon name="next" size={18} />
            </button>
            <button type="button" className={styles.cancelBtn} onClick={closeAndReset}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className={dlg.stack}>
          <div className={dlg.rows}>
            <button
              type="button"
              className={dlg.row}
              onClick={() => {
                setBillChoices({})
                onOpenModal('bills')
              }}
            >
              <span>
                <strong>Review bills</strong>
                <small>Mark upcoming bills as paid or still due.</small>
              </span>
              <GuideIcon name="next" size={18} />
            </button>
            {EDIT_NAV_ROWS.map((item) => (
              <button
                key={item.title}
                type="button"
                className={dlg.row}
                onClick={() => {
                  closeAndReset()
                  onNavigate(item.to, item.subject)
                }}
              >
                <span>
                  <strong>{item.title}</strong>
                  <small>{item.subtitle}</small>
                </span>
                <GuideIcon name="next" size={18} />
              </button>
            ))}
          </div>
          <div className={dlg.actions}>
            <button type="button" className={dlg.primary} onClick={closeAndReset}>
              Back to my plan
            </button>
          </div>
        </div>
      )}
    </GuideDialog>
  )
}
