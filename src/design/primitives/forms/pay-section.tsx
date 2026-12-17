// src/design/primitives/forms/pay-section.tsx
// The Pay I expect part, drawn by the Enter screen and by the Continue my work screen.
import type { ReactElement } from 'react'
import { MAX_INCOMES, type PlanWindow } from '../../../domain'
import controls from '../controls.module.css'
import surface from '../surface.module.css'
import { payBase, payField, type IncomeDraft, type PayField } from './income-draft'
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
  onAdd: () => void
  onRemove: (index: number) => void
  onChange: (index: number, patch: Partial<IncomeDraft>, name: PayField) => void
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
