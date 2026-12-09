// src/ui/screens/enter/income-fields.tsx
// The fields of one expected income, shared by Enter, Continue my work and (without the kind and the confirmation) the guided
// boxes: What kind of income, How often, Day I expect it, Amount, Day I can use it, How it will be paid and the confirmation
// (ticket 54, decision 13). The fields come in that order on the page and in Tab. The group holds no state.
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
} from '../../../packages/domain'
import { DayPicker } from '../../parts/day-picker'
import type { DayDraft, MoneyDraft } from '../../parts/field-values'
import { MoneyField } from '../../parts/money-field'
import { StatusChoice } from '../../parts/status-choice'
import { pick } from './costs-section'
import type { PayField } from './entry-form'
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
import styles from './income-fields.module.css'

export const METHOD_ORDER: PayMethod[] = ['cash', 'check', 'directDeposit', 'payCard', 'other', 'unknown']
export const SOURCE_ORDER: IncomeSource[] = ['job', 'socialSecurity', 'unemployment', 'other']
export const REPEAT_ORDER: PayRepeat[] = ['once', 'weekly', 'everyTwoWeeks', 'monthly']
const TRI_ORDER: Tri[] = ['yes', 'no', 'unknown']

/** What the group reads. A guided box has no `source` and no `confirmed`: its kind is the box and its confirmation stays
 *  unknown. */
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
  /** The id of one control of this income: `pay2:amount`, or `g:income:job:amount` on the guided start. */
  idOf: (name: PayField) => string
  income: IncomeValues
  plan: PlanWindow | null
  errors: ReadonlyMap<string, string>
  /** `name` is the field that changed, so its error can go. */
  onChange: (patch: Partial<IncomeValues>, name: PayField) => void
  /** Asks What kind of income. Off for a guided box, which is its own kind. */
  kind: boolean
  /** Asks the confirmation. Off on the guided start. */
  confirm: boolean
  /** Enter's look: the choices as the mockup's segmented control, and the amount with its $ and its pill. The guided start's
   *  look ('panel') keeps the radios and draws the amount with its $ inside the box and its ticks plain. */
  look?: 'stage' | 'panel'
  /** The class of the box the fields sit in, in place of the two columns of Enter and Continue. The guided start gives its own. */
  className?: string
  /** Written last inside the box, such as the guided box's Remove button. */
  children?: ReactNode
}

export function IncomeFields(props: IncomeFieldsProps): ReactElement {
  const { idOf, income, plan, errors, onChange, kind, confirm, look, className, children } = props
  const stage = look === 'stage'
  const repeating = repeatsOften(income.repeats)
  const choice = stage ? ({ look: 'segments' } as const) : ({ across: true } as const)
  // The kind and How often have the longest words: in Enter's narrow column they do not fit one segmented row, so they are
  // native radios in Enter's look, as How it will be paid is. The three short answers of the confirmation keep the segments.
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
