// src/ui/screens/enter/pay-section.tsx
// The Pay I expect part, drawn by the Enter screen and by the Continue my work screen: a list of up to six incomes, each with
// the shared fields, and the button that adds one. At six the button gives way to the cap line. It holds no state.
import type { ReactElement } from 'react'
import { MAX_INCOMES, type PlanWindow } from '../../../packages/domain'
import controls from '../../parts/controls.module.css'
import surface from '../../parts/surface.module.css'
import { payBase, payField, type IncomeDraft, type PayField } from './entry-form'
import { IncomeFields } from './income-fields'
import {
  ADD_PAY_LABEL,
  INCOME_CAP_LINE,
  PAY_HEADING,
  payLegends,
  payRemoveNames,
  REMOVE_PAY_LABEL,
} from './income-words'
import styles from './pay-section.module.css'

export const ADD_PAY_ID = 'add-pay'

export type PaySectionProps = {
  incomes: readonly IncomeDraft[]
  plan: PlanWindow | null
  errors: ReadonlyMap<string, string>
  /** The Add pay I expect button. */
  onAdd: () => void
  /** The Remove expected pay button of the income at `index`. */
  onRemove: (index: number) => void
  /** `name` is the field that changed on the income at `index`. */
  onChange: (index: number, patch: Partial<IncomeDraft>, name: PayField) => void
  /** Enter's look of the redesign mockup (ticket 55): the segmented choices, the $ before the amount and its tick as a pill. */
  look?: 'stage'
}

export function PaySection(props: PaySectionProps): ReactElement {
  const { incomes, plan, errors, onAdd, onRemove, onChange, look } = props
  const stage = look === 'stage'
  const legends = payLegends(incomes.length)
  const removeNames = payRemoveNames(incomes.length)
  return (
    <>
      {incomes.map((income, index) => {
        const legend = legends[index] ?? PAY_HEADING
        const removeName = removeNames[index] ?? REMOVE_PAY_LABEL
        return (
          <fieldset key={payBase(index)} className={stage ? styles.box : surface.box}>
            <legend
              className={
                stage && incomes.length === 1 ? styles.hiddenLegend : stage ? styles.legend : surface.boxLegend
              }
            >
              {legend}
            </legend>
            <IncomeFields
              idOf={(name) => payField(index, name)}
              income={income}
              plan={plan}
              errors={errors}
              kind
              confirm
              onChange={(patch, name) => onChange(index, patch, name)}
              {...(stage ? { look: 'stage' as const } : {})}
            />
            <button
              type="button"
              className={controls.plain}
              {...(removeName === REMOVE_PAY_LABEL ? {} : { 'aria-label': removeName })}
              onClick={() => onRemove(index)}
            >
              {REMOVE_PAY_LABEL}
            </button>
          </fieldset>
        )
      })}
      {incomes.length >= MAX_INCOMES ? (
        <p className={styles.cap}>{INCOME_CAP_LINE}</p>
      ) : (
        <button type="button" id={ADD_PAY_ID} className={controls.plain} onClick={onAdd}>
          {ADD_PAY_LABEL}
        </button>
      )}
    </>
  )
}
