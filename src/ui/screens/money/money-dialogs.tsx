// src/ui/screens/money/money-dialogs.tsx
// Accessible modal dialogs for the Spending Plan:
// 1. "What if I buy it?" pure purchase trial (frame 11-purchase) with CustomSelect and optional Add Cost action
// 2. "What can I spend?" today breakdown
// 3. "What can I do?" shortfall options
// 4. "What if payday is late?" pure delay trial (frame 12-delay)
// 5. "Update my plan" edit launcher
import { useEffect, useMemo, useState, type ReactElement, type RefObject } from 'react'
import {
  formatAmount,
  monthlyDates,
  parseMoney,
  planWindow,
  type CostId,
  type LocalDate,
  type Session,
} from '../../../packages/domain'
import { GuideIcon } from '../../guide/guide-icons'
import { MaterialBackdrop } from '../../guide/lightroom'
import { formatReadableDate } from '../../parts/custom-calendar-picker'
import { CustomSelect, type SelectOption } from '../../parts/custom-select'
import { PAY_NAMED } from '../../shell/memory'
import type { ScreenId } from '../../shell/screen-ids'
import type { Subject } from '../../shell/memory'
import { WrenAvatar } from '../../wren/wren-avatar'
import {
  balancePhrase,
  dollarsOf,
  isShort,
  shortDate,
  tryPayDelay,
  tryPurchase,
  type SpendingPlanData,
} from './spending-plan-model'
import styles from './money-dialogs.module.css'

export type MoneyModalKind = 'purchase' | 'today' | 'options' | 'delay' | 'edit' | 'bills' | null

export type BillStatusUpdate = { costId: CostId; date: LocalDate; paid: boolean }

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
    if (cost.schedule.kind === 'once' && cost.schedule.on.kind === 'known') {
      const date = cost.schedule.on.date
      if (date >= from && date <= win.end) {
        rows.push({
          key: `${cost.id}:${date}`,
          costId: cost.id,
          label: cost.label,
          date,
          cents,
          paid: cost.paid.includes(date),
        })
      }
    } else if (cost.schedule.kind === 'monthly') {
      for (const date of monthlyDates(cost.schedule, win.end)) {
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
  }
  return rows.toSorted((a, b) => a.date.localeCompare(b.date) || a.label.localeCompare(b.label))
}

function ModalShell(props: {
  open: boolean
  title: string
  titleId: string
  dialogRef: RefObject<HTMLDialogElement | null>
  onClose: () => void
  children: ReactElement
}): ReactElement {
  const { open, title, titleId, dialogRef, onClose, children } = props

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog === null) return undefined
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
    const onBackdrop = (event: MouseEvent): void => {
      if (event.target === dialog) onClose()
    }
    dialog.addEventListener('click', onBackdrop)
    return () => dialog.removeEventListener('click', onBackdrop)
  }, [open, dialogRef, onClose])

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <MaterialBackdrop tone="paper" />
      <div className={styles.inner}>
        <div className={styles.head}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <button type="button" className={styles.closeBtn} aria-label="Close" onClick={onClose}>
            <GuideIcon name="close" size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function MoneyDialog(props: {
  kind: MoneyModalKind
  dialogRef: RefObject<HTMLDialogElement | null>
  session: Session
  plan: SpendingPlanData
  onClose: () => void
  onOpenModal: (kind: Exclude<MoneyModalKind, null>) => void
  onOpenWren: () => void
  onNavigate: (to: ScreenId, subject?: Partial<Subject>) => void
  onAddPurchase: (cents: number, method: 'either' | 'cash' | 'card' | 'bank') => void
  onUpdateBills: (changes: readonly BillStatusUpdate[]) => void
}): ReactElement {
  const { kind, dialogRef, session, plan, onClose, onOpenModal, onOpenWren, onNavigate, onAddPurchase, onUpdateBills } =
    props
  const [priceText, setPriceText] = useState('')
  const [method, setMethod] = useState<'either' | 'cash' | 'card' | 'bank'>('either')
  const [delayDays, setDelayDays] = useState(3)
  const bills = useMemo(() => reviewableBills(session), [session])
  const [billChoices, setBillChoices] = useState<Record<string, 'due' | 'paid'>>({})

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

  const title =
    kind === 'purchase'
      ? 'What if I buy it?'
      : kind === 'today'
        ? 'What can I spend?'
        : kind === 'options'
          ? 'What can I do?'
          : kind === 'delay'
            ? 'What if payday is late?'
            : kind === 'bills'
              ? 'Review bills'
              : 'Update my plan'

  return (
    <ModalShell
      open={kind !== null}
      title={title}
      titleId="money-modal-title"
      dialogRef={dialogRef}
      onClose={() => {
        setPriceText('')
        setMethod('either')
        setBillChoices({})
        onClose()
      }}
    >
      {kind === 'purchase' ? (
        <div className={styles.stack}>
          <button
            type="button"
            className={styles.wrenInline}
            onClick={() => {
              onClose()
              onOpenWren()
            }}
          >
            <WrenAvatar pose="rest" className={styles.wrenInlineBird} />
            <span>Ask Wren</span>
          </button>
          <p className={styles.copy}>
            Try an extra cost for today. Leave out anything you already planned for. This won’t change your plan unless
            you add it.
          </p>
          <div className={styles.amountField}>
            <label htmlFor="trial-price" className={styles.fieldLabel}>
              How much would it cost?
            </label>
            <div className={styles.cashIn}>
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
              <div className={styles.trySlip}>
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
                    {isShort(trial.beforeFocus) && isShort(trial.afterFocus)
                      ? ` instead of ${balancePhrase(trial.beforeFocus, plan.labelOf)}`
                      : ''}
                    .
                  </p>
                  {trial.focusCosts.length > 0 ? (
                    <p className={styles.small}>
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

                <p className={styles.small}>
                  Includes your entries through {shortDate(trial.planEndDate)}. Your plan hasn’t changed.
                </p>
              </div>
            )}
          </output>

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.primary}
              onClick={() => {
                setPriceText('')
                onClose()
              }}
            >
              <span>Back to my plan</span>
            </button>
            {trial !== null && trial.ok ? (
              <button
                type="button"
                className={styles.outline}
                onClick={() => {
                  onAddPurchase(trial.cents, method)
                  setPriceText('')
                  onClose()
                }}
              >
                Add this cost to my plan
              </button>
            ) : null}
            {priceText !== '' ? (
              <button type="button" className={styles.linkBtn} onClick={() => setPriceText('')}>
                Try another price
              </button>
            ) : null}
          </div>
        </div>
      ) : kind === 'today' ? (
        <div className={styles.stack}>
          <p className={styles.copy}>Based on your entries for {shortDate(plan.asOf)}. Expected pay is left out.</p>
          <div className={styles.pairs}>
            {session.snapshot === null ? null : (
              <>
                <div className={styles.pair}>
                  <span>Cash on hand</span>
                  <strong>{formatAmount(session.snapshot.cash)}</strong>
                </div>
                {session.snapshot.card.amount.kind !== 'notApplicable' ? (
                  <div className={styles.pair}>
                    <span>Release card</span>
                    <strong>
                      {session.snapshot.card.access === 'available'
                        ? formatAmount(session.snapshot.card.amount)
                        : 'Left out until usable'}
                    </strong>
                  </div>
                ) : null}
                {session.snapshot.bank?.checking?.counted === true ? (
                  <div className={styles.pair}>
                    <span>Checking account</span>
                    <strong>{formatAmount(session.snapshot.bank.checking.amount)}</strong>
                  </div>
                ) : null}
                {session.snapshot.bank?.savings?.counted === true ? (
                  <div className={styles.pair}>
                    <span>Savings account</span>
                    <strong>{formatAmount(session.snapshot.bank.savings.amount)}</strong>
                  </div>
                ) : null}
              </>
            )}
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
          {plan.shortfall !== null ? (
            <p className={styles.reserve}>
              Without new pay, you’d be {dollarsOf(plan.shortfall.gapCents)} short on {shortDate(plan.shortfall.date)}.
            </p>
          ) : null}
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.primary}
              onClick={() => {
                onClose()
                onNavigate('enter')
              }}
            >
              <span>Update balances</span>
              <GuideIcon name="next" size={18} />
            </button>
            <button type="button" className={styles.linkBtn} onClick={onClose}>
              Back to plan
            </button>
          </div>
        </div>
      ) : kind === 'options' ? (
        <div className={styles.stack}>
          {plan.shortfall !== null ? (
            <p className={styles.copy}>
              <strong>
                {dollarsOf(plan.shortfall.gapCents)} short on {shortDate(plan.shortfall.date)} without new pay.
              </strong>{' '}
              You’d start with {dollarsOf(plan.shortfall.startCents)} and need {dollarsOf(plan.shortfall.needCents)}{' '}
              that day.
            </p>
          ) : (
            <p className={styles.copy}>Review your balances, bills, or assistance routes from here.</p>
          )}
          <div className={styles.editRows}>
            <button
              type="button"
              className={styles.editRow}
              onClick={() => {
                onClose()
                onNavigate('enter')
              }}
            >
              <span>
                <strong>Check my balances and costs</strong>
                <small>Review amounts, due dates, and how you can pay.</small>
              </span>
              <GuideIcon name="next" size={18} />
            </button>
            <button
              type="button"
              className={styles.editRow}
              onClick={() => {
                onClose()
                onNavigate('card-bill')
              }}
            >
              <span>
                <strong>Lower my credit card payment</strong>
                <small>Prepare what to say to your card company.</small>
              </span>
              <GuideIcon name="next" size={18} />
            </button>
            <button
              type="button"
              className={styles.editRow}
              onClick={() => {
                onClose()
                onNavigate('routes')
              }}
            >
              <span>
                <strong>Food & financial help</strong>
                <small>See the official ways to apply for food assistance. This step asks no money questions.</small>
              </span>
              <GuideIcon name="next" size={18} />
            </button>
          </div>
          <div className={styles.actions}>
            <button type="button" className={styles.primary} onClick={onClose}>
              Back to my plan
            </button>
          </div>
        </div>
      ) : kind === 'delay' ? (
        <div className={styles.stack}>
          <p className={styles.copy}>Count from the day you can use the money. Your plan won’t change.</p>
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
            <output className={styles.trySlip} aria-live="polite">
              <div className={styles.small}>Pay available</div>
              <div className={styles.delayRoute}>
                <span>{shortDate(delay.originalDate)}</span>
                <GuideIcon name="next" size={18} />
                <strong>{shortDate(delay.delayedDate)}</strong>
              </div>
              <h3 className={isShort(delay.lateBalance) ? styles.delayShortTitle : styles.delayTitle}>
                {isShort(delay.lateBalance)
                  ? `${balancePhrase(delay.lateBalance, plan.labelOf)} on ${shortDate(delay.focusDate)}`
                  : `You’d still have ${balancePhrase(delay.lateBalance, plan.labelOf)} on ${shortDate(delay.focusDate)}`}
              </h3>
              <div className={styles.pairs}>
                <div className={styles.pair}>
                  <span>On time ({shortDate(delay.focusDate)})</span>
                  <strong>{balancePhrase(delay.onTimeBalance, plan.labelOf)}</strong>
                </div>
                <div className={styles.pair}>
                  <span>
                    {delay.delayDays === 1 ? '1 day' : `${delay.delayDays} days`} late ({shortDate(delay.focusDate)})
                  </span>
                  <strong>{balancePhrase(delay.lateBalance, plan.labelOf)}</strong>
                </div>
              </div>
              {delay.dueItems.length > 0 ? (
                <div className={styles.impactLine}>
                  <strong>Due {shortDate(delay.focusDate)}</strong>
                  {delay.dueItems.map((item) => (
                    <div key={`${item.costId}-${item.label}`} className={styles.pair}>
                      <span>{item.label}</span>
                      <strong>{item.cents === null ? 'Unknown' : dollarsOf(item.cents)}</strong>
                    </div>
                  ))}
                </div>
              ) : null}
              {delay.afterPlanEnd ? (
                <p className={styles.small}>You couldn’t use this money until after your plan ends.</p>
              ) : null}
            </output>
          ) : (
            <p className={styles.copy}>{delay !== null && !delay.ok ? delay.reason : ''}</p>
          )}
          <div className={styles.actions}>
            <button type="button" className={styles.primary} onClick={onClose}>
              Back to my plan
            </button>
          </div>
        </div>
      ) : kind === 'bills' ? (
        <div className={styles.stack}>
          <button
            type="button"
            className={styles.wrenInline}
            onClick={() => {
              setBillChoices({})
              onClose()
              onOpenWren()
            }}
          >
            <WrenAvatar pose="rest" className={styles.wrenInlineBird} />
            <span>Ask Wren</span>
          </button>
          <p className={styles.copy}>
            Choose “Paid” if the money has already left your balance. These changes only affect your plan. Daily costs
            start on {shortDate(plan.asOf)}.
          </p>
          {bills.length === 0 ? (
            <p className={styles.copy}>No dated bills are listed in this plan yet.</p>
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
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.primary}
              onClick={() => {
                const changes: BillStatusUpdate[] = []
                for (const bill of bills) {
                  const chosen = billChoices[bill.key]
                  if (chosen === undefined) continue
                  const nextPaid = chosen === 'paid'
                  if (nextPaid !== bill.paid) changes.push({ costId: bill.costId, date: bill.date, paid: nextPaid })
                }
                if (changes.length > 0) onUpdateBills(changes)
                setBillChoices({})
                onClose()
              }}
            >
              <span>Update my plan</span>
              <GuideIcon name="next" size={18} />
            </button>
            <button
              type="button"
              className={styles.linkBtn}
              onClick={() => {
                setBillChoices({})
                onClose()
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className={styles.stack}>
          <div className={styles.editRows}>
            <button
              type="button"
              className={styles.editRow}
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
            <button
              type="button"
              className={styles.editRow}
              onClick={() => {
                onClose()
                onNavigate('enter')
              }}
            >
              <span>
                <strong>Balances, costs & dates</strong>
                <small>Cash, release card, bank accounts, bills, and plan end date.</small>
              </span>
              <GuideIcon name="next" size={18} />
            </button>
            <button
              type="button"
              className={styles.editRow}
              onClick={() => {
                onClose()
                onNavigate('enter', { editCost: PAY_NAMED })
              }}
            >
              <span>
                <strong>Expected pay</strong>
                <small>Edit amount, arrival day, or when you can spend it.</small>
              </span>
              <GuideIcon name="next" size={18} />
            </button>
            <button
              type="button"
              className={styles.editRow}
              onClick={() => {
                onClose()
                onNavigate('update')
              }}
            >
              <span>
                <strong>Update from today</strong>
                <small>Enter a fresh balance count and mark paid items.</small>
              </span>
              <GuideIcon name="next" size={18} />
            </button>
            <button
              type="button"
              className={styles.editRow}
              onClick={() => {
                onClose()
                onNavigate('record')
              }}
            >
              <span>
                <strong>Record what happened</strong>
                <small>Track applications, card checks, or responses.</small>
              </span>
              <GuideIcon name="next" size={18} />
            </button>
          </div>
          <div className={styles.actions}>
            <button type="button" className={styles.primary} onClick={onClose}>
              Back to my plan
            </button>
          </div>
        </div>
      )}
    </ModalShell>
  )
}
