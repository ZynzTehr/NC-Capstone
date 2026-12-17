// src/features/spending-plan/day-receipt-aside.tsx
// Serrated day detail & plan summary receipt beside the Money by day notebook.
import type { ReactElement, RefObject } from 'react'
import {
  balancePhrase,
  dayReceipt,
  dollarsOf,
  shortDate,
  type SpendingPlanData,
  type SpendingPlanView,
} from '../../domain/spending-plan'
import { GuideArt } from '../../design/layout/guide-art'
import { GuideIcon } from '../../design/layout/guide-icons'
import { PAY_NAMED } from '../../app/memory'
import type { Navigate } from '../../app/shell'
import { DayBreakdown } from './day-breakdown'
import styles from './day-receipt.module.css'

export function DayReceiptAside(props: {
  dayDetailRef: RefObject<HTMLElement | null>
  plan: SpendingPlanData
  activeForecast: SpendingPlanView
  receipt: NonNullable<ReturnType<typeof dayReceipt>>
  heroFigure: string
  viewMode: 'list' | 'calendar'
  activeWithPay: boolean
  onReviewBills: (trigger: HTMLElement) => void
  onNavigate: Navigate
}): ReactElement {
  const {
    dayDetailRef,
    plan,
    activeForecast,
    receipt,
    heroFigure,
    viewMode,
    activeWithPay,
    onReviewBills,
    onNavigate,
  } = props

  return (
    <aside
      id="day-detail"
      ref={dayDetailRef}
      className={`${styles.strip} surface-receipt`}
      aria-label={viewMode === 'list' ? 'Plan totals' : `Details for ${receipt.heading}`}
      data-day-panel={viewMode === 'calendar' ? '' : undefined}
    >
      <GuideArt name="clip" className={styles.stripClip} />
      <div className={styles.stripInner}>
        {viewMode === 'calendar' ? (
          <DayBreakdown
            plan={plan}
            receipt={receipt}
            activeWithPay={activeWithPay}
            onReviewBills={onReviewBills}
            onManagePay={() => onNavigate('enter', { editCost: PAY_NAMED })}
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

        <button type="button" className={styles.stripEditBtn} onClick={() => onNavigate('enter')}>
          <GuideIcon name="edit" size={15} />
          <span>Edit costs &amp; dates</span>
        </button>
      </div>
    </aside>
  )
}
