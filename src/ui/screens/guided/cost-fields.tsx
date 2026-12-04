// src/ui/screens/guided/cost-fields.tsx
// The fields one box of step 2, 3 or 4 opens: Enter's own cost fields, with Enter's labels and words. It holds no state.
import type { ReactElement, ReactNode } from 'react'
import { permittedWords, type PermittedMethod, type PlanWindow } from '../../../packages/domain'
import { DayPicker } from '../../parts/day-picker'
import { MoneyField } from '../../parts/money-field'
import { StatusChoice } from '../../parts/status-choice'
import { PERMITTED_ORDER, WHEN_ORDER, WHEN_WORDS, pick } from '../enter/costs-section'
import styles from './guided.module.css'
import type { CostAnswer } from './guided-form'
import { BANK_WAY_NOTE, CARD_BILL_AMOUNT, CARD_BILL_DAY } from './guided-words'

export type CostFieldsProps = {
  /** The start of the id of every control: `g:everyday:food`. */
  id: string
  /** The name of the group, which is the name of the box it belongs to. */
  legend: string
  answer: CostAnswer
  plan: PlanWindow
  errors: ReadonlyMap<string, string>
  /** The credit card bill asks Minimum payment and Due day in place of Amount, When and the day. */
  creditCard?: boolean
  /** The way of paying is fixed, as for a card fee, so it is not asked. */
  noWay?: boolean
  /** Bank account is chosen: "Needs a bank or another way" carries the note of G24. */
  bank: boolean
  onChange: (answer: CostAnswer, clear: string[]) => void
  /** Written under the fields, such as the line under Child support or the button that removes a fee. */
  children?: ReactNode
}

export function CostFields(props: CostFieldsProps): ReactElement {
  const { id, legend, answer, plan, errors, creditCard, noWay, bank, onChange, children } = props
  const field = (name: string): string => `${id}:${name}`
  const set = (patch: Partial<CostAnswer>, ...clear: string[]): void =>
    onChange({ ...answer, ...patch }, clear.map(field))
  return (
    <fieldset className={styles.fields}>
      <legend className={styles.fieldsLegend}>{legend}</legend>
      {creditCard === true ? (
        <>
          <MoneyField
            id={field('amount')}
            label={CARD_BILL_AMOUNT}
            value={answer.amount}
            allowUnknown
            onChange={(amount) => set({ amount }, 'amount')}
            error={errors.get(field('amount'))}
          />
          <DayPicker
            id={field('on')}
            label={CARD_BILL_DAY}
            plan={plan}
            value={answer.on}
            onChange={(on) => set({ on, when: 'once' }, 'on')}
            unknownLabel="I don't know"
            error={errors.get(field('on'))}
          />
        </>
      ) : (
        <>
          <MoneyField
            id={field('amount')}
            label={answer.when === 'daily' ? 'Amount each day' : 'Amount'}
            value={answer.amount}
            allowUnknown
            onChange={(amount) => set({ amount }, 'amount')}
            error={errors.get(field('amount'))}
          />
          <StatusChoice
            id={field('when')}
            legend="When"
            options={WHEN_ORDER.map((value) => ({ value, label: WHEN_WORDS[value] }))}
            value={answer.when}
            onChange={(value) => set({ when: pick(WHEN_ORDER, value) }, 'when', 'on', 'first')}
            error={errors.get(field('when'))}
          />
          {answer.when === 'once' ? (
            <DayPicker
              id={field('on')}
              label="Day"
              plan={plan}
              value={answer.on}
              onChange={(on) => set({ on }, 'on')}
              error={errors.get(field('on'))}
            />
          ) : null}
          {answer.when === 'daily' ? (
            <DayPicker
              id={field('first')}
              label="First day"
              plan={plan}
              value={answer.first}
              onChange={(first) => set({ first }, 'first')}
              error={errors.get(field('first'))}
            />
          ) : null}
        </>
      )}
      {noWay === true ? null : (
        <StatusChoice
          id={field('permitted')}
          legend="Can be paid by"
          options={PERMITTED_ORDER.map((value) => ({
            value,
            label: permittedWords[value],
            note: bank && value === 'otherOrBank' ? BANK_WAY_NOTE : undefined,
          }))}
          value={answer.permitted}
          onChange={(value) => {
            const permitted: PermittedMethod | null = pick(PERMITTED_ORDER, value)
            set({ permitted }, 'permitted')
          }}
          error={errors.get(field('permitted'))}
        />
      )}
      {children}
    </fieldset>
  )
}
