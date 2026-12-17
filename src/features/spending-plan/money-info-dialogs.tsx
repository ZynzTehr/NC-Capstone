// src/features/spending-plan/money-info-dialogs.tsx
// Read-only breakdown and navigation modal bodies: "What can I spend?", "Calendar estimate", "What can I do?", "Update my plan".
import type { ReactElement } from 'react'
import { formatAmount, type LocalDate, type Session } from '../../domain'
import {
  balancePhrase,
  dayReceipt,
  dollarsOf,
  longDayHeading,
  shortDate,
  type SpendingPlanData,
} from '../../domain/spending-plan'
import dlg from '../../design/layout/guide-dialog.module.css'
import { GuideIcon } from '../../design/layout/guide-icons'
import { notCountedLines } from './not-counted'
import { PAY_NAMED, type Subject } from '../../app/memory'
import type { ScreenId } from '../../app/screen-ids'
import styles from './money-dialogs.module.css'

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

export function TodayBreakdownBody(props: {
  session: Session
  plan: SpendingPlanData
  onClose: () => void
  onNavigate: (to: ScreenId, subject?: Partial<Subject>) => void
}): ReactElement {
  const { session, plan, onClose, onNavigate } = props
  const snap = session.snapshot
  return (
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
        ? [...notCountedLines(session, session.plan, plan.withoutPay.withdrawalsNotApplied).values()].map((line) => (
            <p key={line} className={dlg.note}>
              {line}
            </p>
          ))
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
            onClose()
            onNavigate('enter')
          }}
        >
          <span>Update balances</span>
          <GuideIcon name="next" size={18} />
        </button>
        <button type="button" className={dlg.linkBtn} onClick={onClose}>
          Back to plan
        </button>
      </div>
    </div>
  )
}

export function EstimateDialogBody(props: {
  session: Session
  plan: SpendingPlanData
  activeDay: LocalDate
  withPay: boolean
  onToggleWithPay: (next: boolean) => void
  onClose: () => void
  onNavigate: (to: ScreenId, subject?: Partial<Subject>) => void
}): ReactElement {
  const { session, plan, activeDay, withPay, onToggleWithPay, onClose, onNavigate } = props
  const estimateReceipt = dayReceipt(plan, session, activeDay, withPay)
  return (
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
              onClose()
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
              onClose()
              onNavigate('enter', { editCost: PAY_NAMED })
            }}
          >
            <span>Add expected pay</span>
            <GuideIcon name="next" size={18} />
          </button>
        )}
        <button type="button" className={dlg.linkBtn} onClick={onClose}>
          Back to plan
        </button>
      </div>
    </div>
  )
}

export function OptionsDialogBody(props: {
  session: Session
  plan: SpendingPlanData
  onClose: () => void
  onNavigate: (to: ScreenId, subject?: Partial<Subject>) => void
}): ReactElement {
  const { session, plan, onClose, onNavigate } = props
  return (
    <div className={dlg.stack}>
      {session.plan !== null && plan.withoutPay.withdrawalsNotApplied.length > 0
        ? [...notCountedLines(session, session.plan, plan.withoutPay.withdrawalsNotApplied).values()].map((line) => (
            <p key={line} className={dlg.note}>
              {line}
            </p>
          ))
        : null}
      {plan.shortfall !== null ? (
        <p className={dlg.copy}>
          <strong>
            {dollarsOf(plan.shortfall.gapCents)} short on {shortDate(plan.shortfall.date)} without new pay.
          </strong>{' '}
          You’d start with {dollarsOf(plan.shortfall.startCents)} and need {dollarsOf(plan.shortfall.needCents)} that
          day.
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
              onClose()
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
        <button type="button" className={dlg.primary} onClick={onClose}>
          Back to my plan
        </button>
      </div>
    </div>
  )
}

export function EditLauncherBody(props: {
  onOpenBills: () => void
  onClose: () => void
  onNavigate: (to: ScreenId, subject?: Partial<Subject>) => void
}): ReactElement {
  const { onOpenBills, onClose, onNavigate } = props
  return (
    <div className={dlg.stack}>
      <div className={dlg.rows}>
        <button type="button" className={dlg.row} onClick={onOpenBills}>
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
              onClose()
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
        <button type="button" className={dlg.primary} onClick={onClose}>
          Back to my plan
        </button>
      </div>
    </div>
  )
}
