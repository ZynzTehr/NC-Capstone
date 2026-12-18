// src/features/spending-plan/received-dialog.tsx
// "Money received" pay receipt recorder modal body (frame 13-receipt).
import { useLayoutEffect, useState, type ReactElement } from 'react'
import { parseMoney, type LocalDate, type PayReceiptInput, type ReceiptPocket, type Session } from '../../domain'
import { dollarsOf, type SpendingPlanData } from '../../domain/spending-plan'
import dlg from '../../design/layout/guide-dialog.module.css'
import { GuideIcon } from '../../design/layout/guide-icons'
import { CustomCalendarPicker } from '../../design/primitives/custom-calendar-picker'
import { CustomSelect, type SelectOption } from '../../design/primitives/custom-select'
import styles from './money-dialogs.module.css'
import formStyles from './money-form-dialogs.module.css'

export function ReceivedDialogBody(props: {
  session: Session
  plan: SpendingPlanData
  payContextLine: string | null
  onDirtyChange: (dirty: boolean) => void
  onRecordReceipt: (input: PayReceiptInput) => boolean
  onClose: () => void
}): ReactElement {
  const { session, plan, payContextLine, onDirtyChange, onRecordReceipt, onClose } = props
  const snap = session.snapshot
  const defaultPocket: ReceiptPocket =
    snap?.bank?.checking !== undefined ? 'checking' : snap?.bank?.savings !== undefined ? 'savings' : 'cash'
  const defaultRemainingDate = plan.upcomingPay?.usableDate ?? null

  const [receiptAmountText, setReceiptAmountText] = useState('')
  const [receiptPocket, setReceiptPocket] = useState<ReceiptPocket>(defaultPocket)
  const [alreadyIncluded, setAlreadyIncluded] = useState<boolean | null>(null)
  const [keepRemaining, setKeepRemaining] = useState<boolean>(true)
  const [remainingDate, setRemainingDate] = useState<LocalDate | null>(defaultRemainingDate)
  const [receiptError, setReceiptError] = useState('')

  const dirty =
    receiptAmountText.trim() !== '' ||
    alreadyIncluded !== null ||
    !keepRemaining ||
    remainingDate !== defaultRemainingDate
  useLayoutEffect(() => {
    onDirtyChange(dirty)
  }, [dirty, onDirtyChange])
  useLayoutEffect(() => () => onDirtyChange(false), [onDirtyChange])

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

  return (
    <div className={formStyles.receiptStack}>
      <p className={formStyles.receiptLead}>
        Only enter money you can use now. If a check hasn’t cleared, come back when the funds are available.
      </p>
      {payContextLine !== null ? (
        <p className={formStyles.receiptContext}>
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

      <div className={formStyles.compactControl}>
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

      <fieldset className={formStyles.radioGroup}>
        <legend className={styles.fieldLabel}>Is it already in the {currentPocketBalanceText} balance?</legend>
        <label className={formStyles.radioRow}>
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
        <label className={formStyles.radioRow}>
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
        <div className={formStyles.restBlock}>
          <label className={formStyles.checkInline}>
            <input
              type="checkbox"
              checked={keepRemaining}
              onChange={(event) => setKeepRemaining(event.target.checked)}
            />
            <span>I still expect {dollarsOf(remainingPreviewCents)}</span>
          </label>
          {keepRemaining ? (
            <div className={formStyles.compactControl}>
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
            const pocketMissingBalance =
              !alreadyIncluded &&
              (receiptPocket === 'cash'
                ? snap?.cash.kind !== 'known'
                : snap?.bank?.[receiptPocket] !== undefined && snap.bank[receiptPocket]?.amount.kind !== 'known')
            if (pocketMissingBalance) {
              setReceiptError(
                'Enter your current balance for this pocket first, or choose “Yes, it’s already included.”',
              )
              return
            }
            const applied = onRecordReceipt({
              incomeIndex: plan.upcomingPay?.index ?? 0,
              receivedCents: receiptCents,
              pocket: receiptPocket,
              alreadyIncluded,
              keepRemaining,
              remainingUsableOn: keepRemaining ? remainingDate : null,
            })
            if (!applied) {
              setReceiptError('Could not update this balance. Check your entered balances and try again.')
              return
            }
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
