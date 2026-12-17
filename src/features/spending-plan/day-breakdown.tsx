// src/features/spending-plan/day-breakdown.tsx
// Single-day start, pay events, costs, end-of-day balance, and pocket breakdown rows.
import type { ReactElement } from 'react'
import type { LocalDate } from '../../domain'
import {
  balancePhrase,
  compactBalance,
  dayReceipt,
  dollarsOf,
  shortDate,
  type DayPayEvent,
  type SpendingPlanData,
} from '../../domain/spending-plan'
import { GuideIcon } from '../../design/layout/guide-icons'
import styles from './day-receipt.module.css'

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

export function DayBreakdown(props: {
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
