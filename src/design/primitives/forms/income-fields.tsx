// src/design/primitives/forms/income-fields.tsx
// The fields of one expected income, shared by Enter and Continue my work.
import type { ReactElement, ReactNode } from 'react'
import {
  incomeSourceWords,
  payMethodWords,
  payRepeatWords,
  triWords,
  type IncomeSource,
  type PayMethod,
  type PayRepeat,
  type PlanWindow,
  type Tri,
} from '../../../domain'
import { DayPicker } from '../day-picker'
import type { DayDraft, MoneyDraft } from '../field-values'
import { MoneyField } from '../money-field'
import { StatusChoice } from '../status-choice'
import type { PayField } from './income-draft'
import styles from './income-fields.module.css'
import {
  amountLabel,
  confirmLegend,
  HINT_EVERY_MONTH,
  HINT_FIRST_PAY_DAY,
  HINT_FIRST_USABLE,
  INCOME_HOW_OFTEN,
  INCOME_KIND,
  repeatsOften,
} from './income-words'
import { pick } from './open-cost-editor'

export const METHOD_ORDER: PayMethod[] = ['cash', 'check', 'directDeposit', 'payCard', 'other', 'unknown']
export const SOURCE_ORDER: IncomeSource[] = ['job', 'socialSecurity', 'unemployment', 'other']
export const REPEAT_ORDER: PayRepeat[] = ['once', 'weekly', 'everyTwoWeeks', 'monthly']
const TRI_ORDER: Tri[] = ['yes', 'no', 'unknown']

export type IncomeValues = {
  source?: IncomeSource | null
  repeats: PayRepeat | null
  expectedOn: DayDraft
  amount: MoneyDraft
  usableOn: DayDraft
  method: PayMethod
  confirmed?: Tri
}

export type IncomeFieldsProps = {
  idOf: (name: PayField) => string
  income: IncomeValues
  plan: PlanWindow | null
  errors: ReadonlyMap<string, string>
  onChange: (patch: Partial<IncomeValues>, name: PayField) => void
  kind: boolean
  confirm: boolean
  look?: 'stage' | 'panel'
  className?: string
  children?: ReactNode
}

export function IncomeFields(props: IncomeFieldsProps): ReactElement {
  const { idOf, income, plan, errors, onChange, kind, confirm, look, className, children } = props
  const stage = look === 'stage'
  const repeating = repeatsOften(income.repeats)
  const choice = stage ? ({ look: 'segments' } as const) : ({ across: true } as const)
  const radios = { across: true } as const
  const error = (name: PayField): string | undefined => errors.get(idOf(name))

  return (
    <div className={className ?? styles.grid}>
      {kind ? (
        <StatusChoice
          id={idOf('source')}
          legend={INCOME_KIND}
          options={SOURCE_ORDER.map((value) => ({ value, label: incomeSourceWords[value] }))}
          value={income.source ?? null}
          {...radios}
          onChange={(value) => onChange({ source: pick(SOURCE_ORDER, value) }, 'source')}
          error={error('source')}
        />
      ) : null}
      <StatusChoice
        id={idOf('repeats')}
        legend={INCOME_HOW_OFTEN}
        {...(income.repeats === 'monthly' ? { hint: HINT_EVERY_MONTH } : {})}
        options={REPEAT_ORDER.map((value) => ({ value, label: payRepeatWords[value] }))}
        value={income.repeats}
        {...radios}
        onChange={(value) => onChange({ repeats: pick(REPEAT_ORDER, value) }, 'repeats')}
        error={error('repeats')}
      />
      <DayPicker
        id={idOf('expectedOn')}
        label="Day I expect it"
        {...(repeating ? { hint: HINT_FIRST_PAY_DAY } : {})}
        plan={plan}
        value={income.expectedOn}
        onChange={(value) => onChange({ expectedOn: value }, 'expectedOn')}
        otherDate={{ optionLabel: 'Another date', fieldLabel: 'Date I expect it' }}
        unknownLabel="I don't know"
        error={error('expectedOn')}
      />
      <MoneyField
        id={idOf('amount')}
        label={amountLabel(income.repeats)}
        value={income.amount}
        allowUnknown
        {...(look === undefined ? {} : { look })}
        onChange={(value) => onChange({ amount: value }, 'amount')}
        error={error('amount')}
      />
      <DayPicker
        id={idOf('usableOn')}
        label="Day I can use it"
        {...(repeating ? { hint: HINT_FIRST_USABLE } : {})}
        plan={plan}
        value={income.usableOn}
        onChange={(value) => onChange({ usableOn: value }, 'usableOn')}
        otherDate={{ optionLabel: 'Another date', fieldLabel: 'Date I can use it' }}
        unknownLabel="I don't know"
        error={error('usableOn')}
      />
      <StatusChoice
        id={idOf('method')}
        legend="How it will be paid"
        options={METHOD_ORDER.map((value) => ({ value, label: payMethodWords[value] }))}
        value={income.method}
        across
        onChange={(value) => onChange({ method: pick(METHOD_ORDER, value) ?? 'unknown' }, 'method')}
        error={error('method')}
      />
      {confirm ? (
        <StatusChoice
          id={idOf('confirmed')}
          legend={confirmLegend(income.source ?? null)}
          options={TRI_ORDER.map((value) => ({ value, label: triWords[value] }))}
          value={income.confirmed ?? 'unknown'}
          {...choice}
          onChange={(value) => onChange({ confirmed: pick(TRI_ORDER, value) ?? 'unknown' }, 'confirmed')}
          error={error('confirmed')}
        />
      ) : null}
      {children}
    </div>
  )
}
