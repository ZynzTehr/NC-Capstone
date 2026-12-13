// src/ui/screens/enter/add-pay-dialog.tsx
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
} from '../../../packages/domain'
import { GuideDialog } from '../../guide/guide-dialog'
import modal from '../../guide/guide-dialog.module.css'
import { GuideIcon } from '../../guide/guide-icons'
import { CustomCalendarPicker } from '../../parts/custom-calendar-picker'
import { CustomSelect, type SelectOption } from '../../parts/custom-select'
import type { IncomeDraft } from './entry-form'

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
  const [amountText, setAmountText] = useState('')
  const [expectedDate, setExpectedDate] = useState<LocalDate | null>(null)
  const [useOpen, setUseOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [method, setMethod] = useState<PayMethod>('unknown')
  const [usableChoice, setUsableChoice] = useState<'unknown' | '0' | '1' | '2' | '3' | 'custom'>('unknown')
  const [customUsable, setCustomUsable] = useState<LocalDate | null>(null)
  const [source, setSource] = useState<IncomeSource>('job')
  const [repeats, setRepeats] = useState<PayRepeat>('once')
  const [error, setError] = useState('')

  const closeClean = useCallback((): void => {
    setAmountText('')
    setExpectedDate(null)
    setUseOpen(false)
    setDetailsOpen(false)
    setMethod('unknown')
    setUsableChoice('unknown')
    setCustomUsable(null)
    setSource('job')
    setRepeats('once')
    setError('')
    onClose()
  }, [onClose])

  const computedUsableDate: LocalDate | null =
    usableChoice === 'unknown'
      ? null
      : usableChoice === 'custom'
        ? customUsable
        : expectedDate === null
          ? null
          : addDays(expectedDate, Number(usableChoice))

  const whyNotCounted: string | null =
    method === 'check'
      ? 'Paper checks stay listed but out of “With pay” until cashed or cleared.'
      : method === 'directDeposit' && !bankCounted
        ? 'Direct deposit counts in “With pay” only when a bank account is counted in your plan.'
        : method === 'other' || method === 'payCard' || method === 'unknown'
          ? 'Expected pay counts in “With pay” only when it arrives as cash or direct deposit to a counted bank account.'
          : null

  const submit = (): void => {
    const trimmed = amountText.trim()
    if (trimmed !== '' && !parseMoney(trimmed).ok) {
      setError('Enter an amount like 120 or leave it blank if unsure.')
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
      <div className={modal.stack}>
        <div>
          <label htmlFor="add-pay-amount" className={modal.copy}>
            <strong>Take-home amount each time</strong>
          </label>
          <div className={modal.cashIn}>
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
              onChange={(event) => {
                setAmountText(event.target.value)
                setError('')
              }}
            />
          </div>
          <p id="add-pay-amount-hint" className={modal.small}>
            After taxes and deductions. Leave it blank if you’re unsure.
          </p>
          <output id="add-pay-error" className={modal.small}>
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
          onChange={setExpectedDate}
        />

        <div className={modal.rows}>
          <button type="button" className={modal.row} aria-expanded={useOpen} onClick={() => setUseOpen((now) => !now)}>
            <strong>When can I use it?</strong>
            <GuideIcon name="caret" size={16} />
          </button>
          {useOpen ? (
            <div className={modal.stack}>
              <CustomSelect
                id="add-pay-method"
                label="How will it arrive?"
                options={METHOD_OPTIONS}
                value={method}
                onChange={(next) => {
                  if (isMethod(next)) setMethod(next)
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
                    setUsableChoice(next)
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
                  onChange={setCustomUsable}
                />
              ) : null}
            </div>
          ) : null}

          <button
            type="button"
            className={modal.row}
            aria-expanded={detailsOpen}
            onClick={() => setDetailsOpen((now) => !now)}
          >
            <strong>
              {SOURCE_OPTIONS.find((s) => s.value === source)?.label ?? 'Job'} ·{' '}
              {EVERY_OPTIONS.find((e) => e.value === repeats)?.label ?? 'Once'} · Change details
            </strong>
            <GuideIcon name="caret" size={16} />
          </button>
          {detailsOpen ? (
            <div className={modal.stack}>
              <CustomSelect
                id="add-pay-source"
                label="Where is it from?"
                options={SOURCE_OPTIONS}
                value={source}
                onChange={(next) => {
                  if (isSource(next)) setSource(next)
                }}
              />
              <CustomSelect
                id="add-pay-every"
                label="How often?"
                options={EVERY_OPTIONS}
                value={repeats}
                onChange={(next) => {
                  if (isRepeat(next)) setRepeats(next)
                }}
              />
            </div>
          ) : null}
        </div>

        <p className={modal.note}>
          {whyNotCounted ??
            'Expected pay never enters your money on hand today. It appears only in the “With pay” comparison from its usable date.'}
        </p>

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
