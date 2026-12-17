// src/features/spending-plan/what-if-dialog.tsx
// Non-mutating "What if I buy it?" purchase trial and "What if payday is late?" delay trial modal bodies.
import { useState, type ReactElement } from 'react'
import { parseMoney, type Session } from '../../domain'
import {
  balancePhrase,
  dollarsOf,
  isShort,
  shortDate,
  tryPayDelay,
  tryPurchase,
  type SpendingPlanData,
} from '../../domain/spending-plan'
import dlg from '../../design/layout/guide-dialog.module.css'
import { GuideIcon } from '../../design/layout/guide-icons'
import { CustomSelect, type SelectOption } from '../../design/primitives/custom-select'
import { PAY_NAMED, type Subject } from '../../app/memory'
import type { ScreenId } from '../../app/screen-ids'
import styles from './money-dialogs.module.css'
import formStyles from './money-form-dialogs.module.css'

export function PurchaseTrialBody(props: {
  session: Session
  plan: SpendingPlanData
  onClose: () => void
  onAddPurchase: (cents: number, method: 'either' | 'cash' | 'card' | 'bank') => void
}): ReactElement {
  const { session, plan, onClose, onAddPurchase } = props
  const [priceText, setPriceText] = useState('')
  const [method, setMethod] = useState<'either' | 'cash' | 'card' | 'bank'>('either')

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

  return (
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
        <button type="button" className={dlg.primary} onClick={onClose}>
          <span>Back to my plan</span>
        </button>
        {trial !== null && trial.ok ? (
          <button
            type="button"
            className={dlg.outline}
            onClick={() => {
              onAddPurchase(trial.cents, method)
              onClose()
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
  )
}

export function PayDelayBody(props: {
  session: Session
  plan: SpendingPlanData
  payContextLine: string | null
  onClose: () => void
  onNavigate: (to: ScreenId, subject?: Partial<Subject>) => void
}): ReactElement {
  const { session, plan, payContextLine, onClose, onNavigate } = props
  const [delayDays, setDelayDays] = useState(3)
  const delay = tryPayDelay(session, delayDays)

  return (
    <div className={styles.delayStack}>
      {payContextLine !== null ? (
        <p className={formStyles.receiptContext}>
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
      {delay.ok ? (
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
        <p className={dlg.copy}>{delay.reason}</p>
      )}
      <div className={dlg.actions}>
        <button type="button" className={dlg.primary} onClick={onClose}>
          Back to my plan
        </button>
        <button
          type="button"
          className={styles.cancelBtn}
          onClick={() => {
            onClose()
            onNavigate('enter', { editCost: PAY_NAMED })
          }}
        >
          Expected pay
        </button>
      </div>
    </div>
  )
}
