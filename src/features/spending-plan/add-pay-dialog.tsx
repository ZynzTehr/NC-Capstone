// src/features/spending-plan/add-pay-dialog.tsx
// Third-build "Add expected pay" modal dialog (frames 19-income and 20-income-dates).
// Pure draft editor: Cancel leaves EntryDraft and session completely unchanged.
import { useCallback, useState, type ReactElement } from 'react'
import {
  addDays,
  parseMoney,
  type IncomeSource,
  type LocalDate,
  type PayMethod,
  type PayRepeat,
  type PlanWindow,
} from '../../domain'
import { GuideDialog } from '../../design/layout/guide-dialog'
import modal from '../../design/layout/guide-dialog.module.css'
import { GuideIcon } from '../../design/layout/guide-icons'
import { CustomCalendarPicker } from '../../design/primitives/custom-calendar-picker'
import { CustomSelect, type SelectOption } from '../../design/primitives/custom-select'
import { shortDate } from '../../domain/spending-plan'
import type { IncomeDraft } from '../../design/primitives/forms/income-draft'
import styles from './add-pay-dialog.module.css'

const METHOD_OPTIONS: readonly SelectOption[] = [
  { value: 'unknown', label: 'Not sure yet' },
  { value: 'cash', label: 'Cash' },
  { value: 'directDeposit', label: 'Direct deposit to my bank' },
  { value: 'check', label: 'Paper check' },
  { value: 'payCard', label: 'Pay card' },
  { value: 'other', label: 'Other way' },
]

const USABLE_LAG_OPTIONS: readonly SelectOption[] = [
  { value: 'unknown', label: 'I’m not sure' },
  { value: '0', label: 'Same day' },
  { value: '1', label: 'Next day' },
  { value: '2', label: '2 days later' },
  { value: '3', label: '3 days later' },
  { value: 'custom', label: 'Choose a date' },
]

const EVERY_OPTIONS: readonly SelectOption[] = [
  { value: 'once', label: 'Once' },
  { value: 'weekly', label: 'Every week' },
  { value: 'everyTwoWeeks', label: 'Every two weeks' },
  { value: 'monthly', label: 'Once a month' },
]

const SOURCE_OPTIONS: readonly SelectOption[] = [
  { value: 'job', label: 'Job' },
  { value: 'socialSecurity', label: 'Social Security / SSI' },
  { value: 'unemployment', label: 'Unemployment' },
  { value: 'other', label: 'Other' },
]

const isMethod = (v: string): v is PayMethod =>
  v === 'cash' || v === 'directDeposit' || v === 'check' || v === 'payCard' || v === 'other' || v === 'unknown'
const isRepeat = (v: string): v is PayRepeat =>
  v === 'once' || v === 'weekly' || v === 'everyTwoWeeks' || v === 'monthly'
const isSource = (v: string): v is IncomeSource =>
  v === 'job' || v === 'socialSecurity' || v === 'unemployment' || v === 'other'

function toDayDraft(date: LocalDate | null, plan: PlanWindow | null): IncomeDraft['expectedOn'] {
  if (date === null) return { kind: 'unknown' }
  if (plan !== null && date >= plan.start && date <= addDays(plan.start, plan.lengthDays - 1)) {
    return { kind: 'day', date }
  }
  return { kind: 'other', date }
}

type PayDialogState = {
  amountText: string
  expectedDate: LocalDate | null
  useOpen: boolean
  timingSeen: boolean
  detailsOpen: boolean
  method: PayMethod
  usableChoice: 'unknown' | '0' | '1' | '2' | '3' | 'custom'
  customUsable: LocalDate | null
  source: IncomeSource
  repeats: PayRepeat
  error: string
}

const INITIAL_STATE: PayDialogState = {
  amountText: '',
  expectedDate: null,
  useOpen: false,
  timingSeen: false,
  detailsOpen: false,
  method: 'unknown',
  usableChoice: 'unknown',
  customUsable: null,
  source: 'job',
  repeats: 'once',
  error: '',
}

export function AddPayDialog(props: {
  open: boolean
  plan: PlanWindow | null
  asOf: LocalDate
  bankCounted: boolean
  onClose: () => void
  onOpenWren: () => void
  onAdd: (draft: IncomeDraft) => void
}): ReactElement {
  const { open, plan, asOf, bankCounted, onClose, onOpenWren, onAdd } = props
  const [form, setForm] = useState<PayDialogState>(INITIAL_STATE)
  const patch = (part: Partial<PayDialogState>): void =>
    setForm((prev) => {
      const next = { ...prev, ...part }
      const trimmed = next.amountText.trim()
      if (!next.timingSeen && next.expectedDate !== null && trimmed !== '' && parseMoney(trimmed).ok) {
        return { ...next, useOpen: true, timingSeen: true }
      }
      return next
    })

  const closeClean = useCallback((): void => {
    setForm(INITIAL_STATE)
    onClose()
  }, [onClose])

  const { amountText, expectedDate, useOpen, detailsOpen, method, usableChoice, customUsable, source, repeats, error } =
    form

  const computedUsableDate: LocalDate | null =
    usableChoice === 'unknown'
      ? null
      : usableChoice === 'custom'
        ? customUsable
        : expectedDate === null
          ? null
          : addDays(expectedDate, Number(usableChoice))

  const trimmedAmount = amountText.trim()
  const tipText =
    trimmedAmount === '' && expectedDate === null
      ? ''
      : method === 'check'
        ? 'Not in the totals yet. Paper checks stay listed until cashed or cleared.'
        : method === 'directDeposit' && !bankCounted
          ? 'Not in the totals yet. Direct deposit counts when a bank account is counted in your plan.'
          : computedUsableDate === null
            ? 'Not in the totals yet. Add the date you can spend it when you know it.'
            : method === 'other' || method === 'payCard' || method === 'unknown'
              ? 'Not in the totals yet. Expected pay counts in “With pay” only as cash or direct deposit to a counted bank account.'
              : `Expected pay stays out of today’s total. “With pay” adds it from ${shortDate(computedUsableDate)}.`

  const submit = (): void => {
    const trimmed = amountText.trim()
    if (trimmed !== '' && !parseMoney(trimmed).ok) {
      patch({ error: 'Enter an amount like 120 or leave it blank if unsure.' })
      return
    }
    onAdd({
      source,
      repeats,
      amount: trimmed === '' ? { text: '', choice: 'unknown' } : { text: trimmed, choice: 'typed' },
      expectedOn: toDayDraft(expectedDate, plan),
      usableOn: toDayDraft(computedUsableDate, plan),
      method,
      confirmed: 'yes',
    })
    closeClean()
  }

  return (
    <GuideDialog
      open={open}
      title="Add expected pay"
      titleId="add-pay-title"
      onClose={closeClean}
      onOpenWren={onOpenWren}
    >
      <div className={`${modal.stack} ${styles.payStack}`}>
        <div>
          <label htmlFor="add-pay-amount" className={styles.payFieldLabel}>
            Take-home amount each time
          </label>
          <div className={`${modal.cashIn} ${styles.payCashIn}`}>
            <span aria-hidden="true">$</span>
            <input
              id="add-pay-amount"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="Unknown"
              maxLength={13}
              value={amountText}
              aria-describedby="add-pay-amount-hint add-pay-error"
              onChange={(event) => patch({ amountText: event.target.value, error: '' })}
            />
          </div>
          <p id="add-pay-amount-hint" className={modal.small}>
            After taxes and deductions. Leave it blank if you’re unsure.
          </p>
          <output id="add-pay-error" className={styles.payError}>
            {error}
          </output>
        </div>

        <CustomCalendarPicker
          id="add-pay-expected"
          label="Pay expected on"
          value={expectedDate}
          initialFocus={asOf}
          allowUnsure
          placeholderLabel="Choose a date"
          onChange={(next) => patch({ expectedDate: next })}
        />

        <div className={styles.payFold}>
          <button
            type="button"
            className={styles.payFoldBtn}
            aria-expanded={useOpen}
            onClick={() => patch({ useOpen: !useOpen, timingSeen: true })}
          >
            <span>When can I use it?</span>
            <GuideIcon name="caret" size={16} className={useOpen ? styles.caretOpen : undefined} />
          </button>
          {useOpen ? (
            <div className={styles.payFoldBody}>
              <CustomSelect
                id="add-pay-method"
                label="How will it arrive?"
                options={METHOD_OPTIONS}
                value={method}
                onChange={(next) => {
                  if (isMethod(next)) patch({ method: next })
                }}
              />
              <CustomSelect
                id="add-pay-usable-choice"
                label="When can you spend it?"
                options={USABLE_LAG_OPTIONS}
                value={usableChoice}
                onChange={(next) => {
                  if (
                    next === 'unknown' ||
                    next === '0' ||
                    next === '1' ||
                    next === '2' ||
                    next === '3' ||
                    next === 'custom'
                  ) {
                    patch({ usableChoice: next })
                  }
                }}
              />
              {usableChoice === 'custom' ? (
                <CustomCalendarPicker
                  id="add-pay-usable-date"
                  label="First day you can spend it"
                  value={customUsable}
                  initialFocus={expectedDate ?? asOf}
                  allowUnsure
                  placeholderLabel="Choose a date"
                  onChange={(next) => patch({ customUsable: next })}
                />
              ) : null}
            </div>
          ) : null}
        </div>

        <div className={styles.payFold}>
          <button
            type="button"
            className={styles.payFoldBtn}
            aria-expanded={detailsOpen}
            onClick={() => patch({ detailsOpen: !detailsOpen })}
          >
            <span>
              {SOURCE_OPTIONS.find((s) => s.value === source)?.label ?? 'Job'} ·{' '}
              {EVERY_OPTIONS.find((e) => e.value === repeats)?.label ?? 'Once'} · Change details
            </span>
            <GuideIcon name="caret" size={16} className={detailsOpen ? styles.caretOpen : undefined} />
          </button>
          {detailsOpen ? (
            <div className={styles.payFoldBody}>
              <CustomSelect
                id="add-pay-source"
                label="Where is it from?"
                options={SOURCE_OPTIONS}
                value={source}
                onChange={(next) => {
                  if (isSource(next)) patch({ source: next })
                }}
              />
              <CustomSelect
                id="add-pay-every"
                label="How often?"
                options={EVERY_OPTIONS}
                value={repeats}
                onChange={(next) => {
                  if (isRepeat(next)) patch({ repeats: next })
                }}
              />
            </div>
          ) : null}
        </div>

        <output className={styles.payTip}>{tipText}</output>

        <div className={modal.actions}>
          <button type="button" className={modal.primary} onClick={submit}>
            <span>Add expected pay</span>
            <GuideIcon name="next" size={18} />
          </button>
          <button type="button" className={modal.linkBtn} onClick={closeClean}>
            Cancel
          </button>
        </div>
      </div>
    </GuideDialog>
  )
}
