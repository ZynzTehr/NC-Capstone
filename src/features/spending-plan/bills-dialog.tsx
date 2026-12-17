// src/features/spending-plan/bills-dialog.tsx
// "Review bills" bill paid/due bulk editor modal body (frame 17-bills).
import { useLayoutEffect, useMemo, useState, type ReactElement } from 'react'
import { monthlyDates, planWindow, weeklyDates, type CostId, type LocalDate, type Session } from '../../domain'
import { dollarsOf, shortDate, type SpendingPlanData } from '../../domain/spending-plan'
import dlg from '../../design/layout/guide-dialog.module.css'
import { GuideIcon } from '../../design/layout/guide-icons'
import { formatReadableDate } from '../../design/primitives/custom-calendar-picker'
import { CustomSelect, type SelectOption } from '../../design/primitives/custom-select'
import styles from './money-dialogs.module.css'
import formStyles from './money-form-dialogs.module.css'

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

export function BillsDialogBody(props: {
  session: Session
  plan: SpendingPlanData
  onDirtyChange: (dirty: boolean) => void
  onUpdateBills: (changes: readonly BillStatusUpdate[]) => void
  onClose: () => void
}): ReactElement {
  const { session, plan, onDirtyChange, onUpdateBills, onClose } = props
  const bills = useMemo(() => reviewableBills(session), [session])
  const [billChoices, setBillChoices] = useState<Record<string, 'due' | 'paid'>>({})

  const dirty = bills.some((bill) => {
    const chosen = billChoices[bill.key]
    return chosen !== undefined && (chosen === 'paid') !== bill.paid
  })
  useLayoutEffect(() => {
    onDirtyChange(dirty)
  }, [dirty, onDirtyChange])
  useLayoutEffect(() => () => onDirtyChange(false), [onDirtyChange])

  return (
    <div className={formStyles.billsStack}>
      <p className={formStyles.billsIntro}>
        Choose “Paid” if the money has already left your balance. These changes only affect your plan. Daily costs start
        on {shortDate(plan.asOf)}.
      </p>
      {bills.length === 0 ? (
        <p className={dlg.copy}>No dated bills are listed in this plan yet.</p>
      ) : (
        <div className={formStyles.billList}>
          {bills.map((bill) => {
            const current = billChoices[bill.key] ?? (bill.paid ? 'paid' : 'due')
            return (
              <div key={bill.key} className={formStyles.billBlock}>
                <h3 className={formStyles.billDate}>{formatReadableDate(bill.date)}</h3>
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
      <div className={formStyles.billsActions}>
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
            onClose()
          }}
        >
          <span>Update my plan</span>
          <GuideIcon name="next" size={18} />
        </button>
        <button type="button" className={styles.cancelBtn} onClick={onClose}>
          Cancel
        </button>
      </div>
    </div>
  )
}
