// src/features/release-card/card-fee-dialog.tsx
// "My card fees" modal connecting Release Card lessons directly to session.withdrawals and session.costs (single source of truth).
import { useState, type ReactElement } from 'react'
import {
  apply,
  applyCardFee,
  canWithdrawFromCard,
  formatAmount,
  listSessionCardFees,
  parseMoney,
  type CardFeeKind,
  type LocalDate,
  type Session,
} from '../../domain'
import { GuideDialog } from '../../design/layout/guide-dialog'
import dlg from '../../design/layout/guide-dialog.module.css'
import { GuideIcon } from '../../design/layout/guide-icons'
import { CustomCalendarPicker } from '../../design/primitives/custom-calendar-picker'
import { CustomSelect, type SelectOption } from '../../design/primitives/custom-select'
import { dollarsOf, shortDate } from '../../domain/spending-plan'
import styles from './card-fee-dialog.module.css'

const KIND_OPTIONS: readonly SelectOption[] = [
  { value: 'withdrawal', label: 'ATM cash withdrawal + fees' },
  { value: 'onceFee', label: 'One-time card fee (service or declined)' },
  { value: 'monthlyFee', label: 'Monthly maintenance fee' },
]

export function CardFeeDialog(props: {
  open: boolean
  session: Session
  defaultDate: LocalDate
  onClose: () => void
  onOpenWren: () => void
  onCommit: (next: Session, summary: string) => void
  onGoEnter: () => void
}): ReactElement {
  const { open, session, defaultDate, onClose, onOpenWren, onCommit, onGoEnter } = props
  const [editingId, setEditingId] = useState<string | null>(null)
  const [kind, setKind] = useState<CardFeeKind>('withdrawal')
  const [label, setLabel] = useState('Release-card fee')
  const [cashText, setCashText] = useState('20')
  const [issuerFeeText, setIssuerFeeText] = useState('2')
  const [ownerFeeText, setOwnerFeeText] = useState('3')
  const [feeUnknown, setFeeUnknown] = useState(false)
  const [date, setDate] = useState<LocalDate | null>(defaultDate)
  const [reflected, setReflected] = useState(false)
  const [error, setError] = useState('')

  const savedEntries = listSessionCardFees(session)
  const accessCheck = canWithdrawFromCard(session)

  const resetForm = (): void => {
    setEditingId(null)
    setKind('withdrawal')
    setLabel('Release-card fee')
    setCashText('20')
    setIssuerFeeText('2')
    setOwnerFeeText('3')
    setFeeUnknown(false)
    setDate(defaultDate)
    setReflected(false)
    setError('')
  }

  const closeClean = (): void => {
    resetForm()
    onClose()
  }

  const submit = (): void => {
    const activeDate = date ?? defaultDate
    let cashReceivedCents: number | undefined
    if (kind === 'withdrawal') {
      const parsedCash = parseMoney(cashText.trim())
      if (!parsedCash.ok || parsedCash.amount.kind !== 'known' || parsedCash.amount.cents <= 0) {
        setError('Enter the cash taken out (more than $0).')
        return
      }
      cashReceivedCents = parsedCash.amount.cents
    }

    let feeAmount: { kind: 'known'; cents: number } | { kind: 'unknown' }
    if (feeUnknown) {
      feeAmount = { kind: 'unknown' }
    } else {
      const issuerTrimmed = issuerFeeText.trim()
      const ownerTrimmed = ownerFeeText.trim()
      if (issuerTrimmed === '' || (kind === 'withdrawal' && ownerTrimmed === '')) {
        setError('Enter fee amounts (enter 0 if none), or check “I don’t know the fee yet.”')
        return
      }
      const p1 = parseMoney(issuerTrimmed)
      const p2 =
        kind === 'withdrawal'
          ? parseMoney(ownerTrimmed)
          : { ok: true as const, amount: { kind: 'known' as const, cents: 0 } }
      if (!p1.ok || p1.amount.kind !== 'known' || !p2.ok || p2.amount.kind !== 'known') {
        setError('Enter fee amounts like 0, 2, or 3.50 — or check “I don’t know the fee yet.”')
        return
      }
      feeAmount = { kind: 'known', cents: p1.amount.cents + p2.amount.cents }
    }

    const res = applyCardFee(session, {
      existingId: editingId,
      kind,
      label,
      date: activeDate,
      cashReceivedCents,
      fee: feeAmount,
      reflected,
    })
    if (!res.ok) {
      setError(res.reason)
      return
    }
    onCommit(res.session, res.summary)
    closeClean()
  }

  const dirty =
    editingId !== null ||
    kind !== 'withdrawal' ||
    label !== 'Release-card fee' ||
    cashText !== '20' ||
    issuerFeeText !== '2' ||
    ownerFeeText !== '3' ||
    date !== defaultDate ||
    feeUnknown ||
    reflected

  return (
    <GuideDialog
      open={open}
      title="Use my own card fees"
      titleId="card-fee-modal-title"
      onClose={closeClean}
      onOpenWren={onOpenWren}
      dirty={dirty}
    >
      <div className={dlg.stack}>
        <p className={dlg.copy}>
          Fees updated here change your Spending Plan once — no double counting. Practice choices never appear here.
        </p>

        {savedEntries.length > 0 ? (
          <div key={savedEntries.length} className={`${styles.savedList} ${styles.feeTicket}`}>
            <div className={styles.fieldLabel}>Already in your plan</div>
            {savedEntries.map((entry) => (
              <div key={entry.id} className={styles.savedItem}>
                <div>
                  <strong>
                    {entry.kind === 'withdrawal'
                      ? `Withdrawal ${dollarsOf(entry.withdrawal.cashReceived)}`
                      : entry.cost.label}
                  </strong>
                  <div className={dlg.small}>
                    {entry.kind === 'withdrawal'
                      ? `${shortDate(entry.withdrawal.on)} · Fee ${formatAmount(entry.withdrawal.fee)}${entry.withdrawal.reflected ? ' · Already in balance' : ''}`
                      : `${formatAmount(entry.cost.amount)} · ${entry.cost.schedule.kind === 'monthly' ? 'Monthly' : 'One-time'}`}
                  </div>
                </div>
                <div className={dlg.actions}>
                  <button
                    type="button"
                    className={dlg.linkBtn}
                    onClick={() => {
                      setEditingId(entry.id)
                      setError('')
                      if (entry.kind === 'withdrawal') {
                        setKind('withdrawal')
                        setCashText((entry.withdrawal.cashReceived / 100).toFixed(2).replace(/\.00$/, ''))
                        setFeeUnknown(entry.withdrawal.fee.kind !== 'known')
                        setIssuerFeeText(
                          entry.withdrawal.fee.kind === 'known'
                            ? (entry.withdrawal.fee.cents / 100).toFixed(2).replace(/\.00$/, '')
                            : '',
                        )
                        setOwnerFeeText('0')
                        setDate(entry.withdrawal.on)
                        setReflected(entry.withdrawal.reflected)
                      } else {
                        setKind(entry.cost.schedule.kind === 'monthly' ? 'monthlyFee' : 'onceFee')
                        setLabel(entry.cost.label)
                        setFeeUnknown(entry.cost.amount.kind !== 'known')
                        setIssuerFeeText(
                          entry.cost.amount.kind === 'known'
                            ? (entry.cost.amount.cents / 100).toFixed(2).replace(/\.00$/, '')
                            : '',
                        )
                        setOwnerFeeText('0')
                        setDate(
                          entry.cost.schedule.kind === 'once' && entry.cost.schedule.on.kind === 'known'
                            ? entry.cost.schedule.on.date
                            : entry.cost.schedule.kind === 'monthly'
                              ? entry.cost.schedule.first
                              : defaultDate,
                        )
                        setReflected(entry.cost.paid.length > 0)
                      }
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className={dlg.linkBtn}
                    onClick={() => {
                      const res = apply(
                        session,
                        entry.kind === 'withdrawal'
                          ? { type: 'removeWithdrawal', id: entry.id }
                          : { type: 'removeCost', id: entry.id },
                      )
                      if (res.ok) {
                        if (editingId === entry.id) resetForm()
                        onCommit(res.session, 'Removed card fee from your plan.')
                      }
                    }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        <CustomSelect
          id="card-fee-kind"
          label="Type of fee or withdrawal"
          options={KIND_OPTIONS}
          value={kind}
          onChange={(next) => {
            if (next === 'withdrawal' || next === 'onceFee' || next === 'monthlyFee') {
              setKind(next)
              setEditingId(null)
              setError('')
            }
          }}
        />

        {kind === 'withdrawal' && !accessCheck.ok ? (
          <div className={dlg.note}>
            <p className={dlg.copy}>{accessCheck.reason}</p>
            <button
              type="button"
              className={dlg.linkBtn}
              onClick={() => {
                closeClean()
                onGoEnter()
              }}
            >
              Update card balance & access
            </button>
          </div>
        ) : null}

        {kind === 'withdrawal' ? (
          <div>
            <label htmlFor="card-fee-cash" className={styles.fieldLabel}>
              Cash taken out
            </label>
            <div className={dlg.cashIn}>
              <span aria-hidden="true">$</span>
              <input
                id="card-fee-cash"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={cashText}
                onChange={(event) => {
                  setCashText(event.target.value)
                  setError('')
                }}
              />
            </div>
          </div>
        ) : (
          <div>
            <label htmlFor="card-fee-label" className={styles.fieldLabel}>
              What is the fee for?
            </label>
            <input
              id="card-fee-label"
              type="text"
              className={styles.textIn}
              maxLength={40}
              value={label}
              onChange={(event) => setLabel(event.target.value)}
            />
          </div>
        )}

        <label className={styles.checkInline}>
          <input
            type="checkbox"
            checked={feeUnknown}
            onChange={(event) => {
              setFeeUnknown(event.target.checked)
              setError('')
            }}
          />
          <span>I don’t know the fee yet</span>
        </label>

        {feeUnknown ? null : (
          <>
            <div>
              <label htmlFor="card-fee-issuer" className={styles.fieldLabel}>
                {kind === 'withdrawal' ? 'Card company fee (enter 0 if none)' : 'Fee amount (enter 0 if waived)'}
              </label>
              <div className={dlg.cashIn}>
                <span aria-hidden="true">$</span>
                <input
                  id="card-fee-issuer"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={issuerFeeText}
                  onChange={(event) => {
                    setIssuerFeeText(event.target.value)
                    setError('')
                  }}
                />
              </div>
            </div>

            {kind === 'withdrawal' ? (
              <div>
                <label htmlFor="card-fee-owner" className={styles.fieldLabel}>
                  ATM owner fee (enter 0 if free ATM)
                </label>
                <div className={dlg.cashIn}>
                  <span aria-hidden="true">$</span>
                  <input
                    id="card-fee-owner"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={ownerFeeText}
                    onChange={(event) => {
                      setOwnerFeeText(event.target.value)
                      setError('')
                    }}
                  />
                </div>
              </div>
            ) : null}
          </>
        )}

        <CustomCalendarPicker
          id="card-fee-date"
          label={kind === 'monthlyFee' ? 'First charge date' : 'Date'}
          value={date}
          initialFocus={defaultDate}
          onChange={setDate}
        />

        <label className={styles.checkInline}>
          <input type="checkbox" checked={reflected} onChange={(event) => setReflected(event.target.checked)} />
          <span>Already included in the balances I entered (don’t subtract twice)</span>
        </label>

        <output className={styles.error}>{error}</output>

        <div className={dlg.actions}>
          <button type="button" className={dlg.primary} onClick={submit}>
            <span>{editingId !== null ? 'Apply fee change' : 'Add to my plan'}</span>
            <GuideIcon name="next" size={18} />
          </button>
          <button type="button" className={dlg.linkBtn} onClick={closeClean}>
            Cancel
          </button>
        </div>
      </div>
    </GuideDialog>
  )
}
