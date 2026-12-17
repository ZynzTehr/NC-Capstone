// src/features/spending-plan/coming-up-pad.tsx
// Brass-spiral Coming up pad (next bill, next expected pay, unresolved methods) and daily-plan toggle.
import type { ReactElement, RefObject } from 'react'
import { unresolvedWords, type LocalDate } from '../../domain'
import { dollarsOf, shortDate, type SpendingPlanData } from '../../domain/spending-plan'
import { GuideIcon } from '../../design/layout/guide-icons'
import { PAY_NAMED } from '../../app/memory'
import type { Navigate } from '../../app/shell'
import { helpAttr } from '../../design/primitives/targets'
import styles from './coming-up.module.css'
import type { MoneyModalKind } from './money-dialogs'
import shared from './money.module.css'

export function ComingUpPad(props: {
  plan: SpendingPlanData
  showDaily: boolean
  toggleDailyBtnRef: RefObject<HTMLButtonElement | null>
  onSelectBillDay: (date: LocalDate) => void
  onToggleDaily: () => void
  onOpenModal: (kind: Exclude<MoneyModalKind, null>, trigger: HTMLElement | null) => void
  onNavigate: Navigate
}): ReactElement {
  const { plan, showDaily, toggleDailyBtnRef, onSelectBillDay, onToggleDaily, onOpenModal, onNavigate } = props
  const nextBill = plan.upcomingBills[0] ?? null
  const nextPay = plan.upcomingPay
  const payAfterBill =
    nextBill !== null &&
    nextPay !== null &&
    (nextPay.expectedDate ?? nextPay.usableDate ?? '9999-12-31') >= nextBill.date

  const billRow =
    nextBill === null ? null : (
      <div key={`${nextBill.costId}-${nextBill.date}`} className={styles.aheadRow}>
        <button type="button" className={styles.aheadBtn} onClick={() => onSelectBillDay(nextBill.date)}>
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
        <button type="button" className={styles.aheadBtn} onClick={() => onNavigate('enter', { editCost: PAY_NAMED })}>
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
            onClick={(event) => onOpenModal('receipt', event.currentTarget)}
          >
            I got paid
          </button>
          {nextPay.counted ? (
            <button
              type="button"
              className={styles.lateLink}
              onClick={(event) => onOpenModal('delay', event.currentTarget)}
            >
              What if it’s late?
            </button>
          ) : null}
        </div>
      </div>
    )

  return (
    <>
      <section className={`${styles.futurePage} surface-paper`} aria-labelledby="coming-up-heading">
        <div className={shared.rings} aria-hidden="true" />
        <div className={styles.futureInner}>
          <div className={styles.futureHead}>
            <h2 id="coming-up-heading" className={styles.futureTitle}>
              Coming up
            </h2>
            <button
              type="button"
              className={styles.savePrintBtn}
              {...helpAttr('picture-sheet')}
              onClick={() => onNavigate('week-sheet')}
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
              <ul className={shared.noteList}>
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
          onClick={onToggleDaily}
        >
          <span>{showDaily ? 'Hide daily plan' : 'See daily plan & calendar'}</span>
          <GuideIcon name="caret" size={18} className={showDaily ? shared.caretFlipped : undefined} />
        </button>
      </div>
    </>
  )
}
