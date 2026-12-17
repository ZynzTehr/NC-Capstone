// src/features/spending-plan/money-ribbon.tsx
// Two-tone Today / Forecast summary ribbon above the Money by day notebook.
import type { ReactElement } from 'react'
import type { LocalDate, Session } from '../../domain'
import {
  balancePhrase,
  isShort,
  shortDate,
  type SpendingPlanData,
  type SpendingPlanDay,
} from '../../domain/spending-plan'
import { GuideIcon } from '../../design/layout/guide-icons'
import type { MoneyModalKind } from './money-dialogs'
import styles from './money-ribbon.module.css'
import shared from './money.module.css'

export function MoneyRibbon(props: {
  session: Session
  plan: SpendingPlanData
  heroFigure: string
  activeDay: LocalDate
  activeDayEntry: SpendingPlanDay | undefined
  activeWithPay: boolean
  onOpenModal: (kind: Exclude<MoneyModalKind, null>, trigger: HTMLElement | null) => void
}): ReactElement {
  const { session, plan, heroFigure, activeDay, activeDayEntry, activeWithPay, onOpenModal } = props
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

  return (
    <fieldset className={styles.moneyRibbon}>
      <legend className={shared.srOnly}>Today and your forecast</legend>
      <button
        type="button"
        className={
          ribbonNowWarn ? `${styles.nowTile} ${styles.watchNow} surface-green` : `${styles.nowTile} surface-green`
        }
        aria-haspopup="dialog"
        onClick={(event) => onOpenModal('today', event.currentTarget)}
      >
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
        onClick={(event) => onOpenModal('estimate', event.currentTarget)}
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
  )
}
