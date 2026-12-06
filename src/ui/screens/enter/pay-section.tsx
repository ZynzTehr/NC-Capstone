// src/ui/screens/enter/pay-section.tsx
// The Pay I expect box, drawn by the Enter screen and by the Continue my work screen. It holds no state.
import type { ReactElement } from 'react'
import { payMethodWords, triWords, type PayMethod, type PlanWindow, type Tri } from '../../../packages/domain'
import controls from '../../parts/controls.module.css'
import { DayPicker } from '../../parts/day-picker'
import { MoneyField } from '../../parts/money-field'
import { StatusChoice } from '../../parts/status-choice'
import type { IncomeDraft } from './entry-form'
import surface from '../../parts/surface.module.css'

export const ADD_PAY_ID = 'add-pay'
export const METHOD_ORDER: PayMethod[] = ['cash', 'check', 'directDeposit', 'payCard', 'other', 'unknown']
const TRI_ORDER: Tri[] = ['yes', 'no', 'unknown']

function pick<T extends string>(order: T[], value: string): T | null {
  return order.find((entry) => entry === value) ?? null
}

export type PaySectionProps = {
  income: IncomeDraft | null
  plan: PlanWindow | null
  errors: ReadonlyMap<string, string>
  /** The Add pay I expect button. */
  onAdd: () => void
  /** The Remove expected pay button. */
  onRemove: () => void
  /** `field` is the id of the control that changed. */
  onChange: (patch: Partial<IncomeDraft>, field: string) => void
  /** Enter's look of the redesign mockup (ticket 55): the $ before the amount and its tick as a pill. */
  look?: 'stage'
}

export function PaySection(props: PaySectionProps): ReactElement {
  const { income, plan, errors, onAdd, onRemove, onChange, look } = props
  if (income === null) {
    return (
      <button type="button" id={ADD_PAY_ID} className={controls.plain} onClick={onAdd}>
        Add pay I expect
      </button>
    )
  }
  return (
    <fieldset className={surface.box}>
      <legend className={surface.boxLegend}>Pay I expect</legend>
      <DayPicker
        id="pay:expectedOn"
        label="Day I expect it"
        plan={plan}
        value={income.expectedOn}
        onChange={(value) => onChange({ expectedOn: value }, 'pay:expectedOn')}
        otherDate={{ optionLabel: 'Another date', fieldLabel: 'Date I expect it' }}
        unknownLabel="I don't know"
        error={errors.get('pay:expectedOn')}
      />
      <MoneyField
        id="pay:amount"
        label="Amount"
        value={income.amount}
        allowUnknown
        {...(look === undefined ? {} : { look })}
        onChange={(value) => onChange({ amount: value }, 'pay:amount')}
        error={errors.get('pay:amount')}
      />
      <DayPicker
        id="pay:usableOn"
        label="Day I can use it"
        plan={plan}
        value={income.usableOn}
        onChange={(value) => onChange({ usableOn: value }, 'pay:usableOn')}
        otherDate={{ optionLabel: 'Another date', fieldLabel: 'Date I can use it' }}
        unknownLabel="I don't know"
        error={errors.get('pay:usableOn')}
      />
      <StatusChoice
        id="pay:method"
        legend="How it will be paid"
        options={METHOD_ORDER.map((value) => ({ value, label: payMethodWords[value] }))}
        value={income.method}
        onChange={(value) => onChange({ method: pick(METHOD_ORDER, value) ?? 'unknown' }, 'pay:method')}
        error={errors.get('pay:method')}
      />
      <StatusChoice
        id="pay:confirmed"
        legend="Has the employer confirmed it?"
        options={TRI_ORDER.map((value) => ({ value, label: triWords[value] }))}
        value={income.confirmed}
        onChange={(value) => onChange({ confirmed: pick(TRI_ORDER, value) ?? 'unknown' }, 'pay:confirmed')}
        error={errors.get('pay:confirmed')}
      />
      <button type="button" className={controls.plain} onClick={onRemove}>
        Remove expected pay
      </button>
    </fieldset>
  )
}
