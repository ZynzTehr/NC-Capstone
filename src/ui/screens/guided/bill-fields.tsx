// src/ui/screens/guided/bill-fields.tsx
// The fields of a bill the guided start asks: Amount, Due date, How often (Repeats every month or Just once) and Can be
// paid by. A bill with a due date and Repeats every month is ticket 45's monthly cost. It holds no state.
import type { ReactElement, ReactNode } from 'react'
import { DateField } from '../../parts/date-field'
import { MoneyField } from '../../parts/money-field'
import { StatusChoice } from '../../parts/status-choice'
import { TextField } from '../../parts/text-field'
import { pick } from '../enter/costs-section'
import { PermittedChoice, UnknownDateTick } from './cost-fields'
import styles from './guided.module.css'
import type { BillAnswer } from './guided-form'
import {
  AMOUNT_LABEL,
  CARD_BILL_AMOUNT,
  DATE_LABELS,
  DUE_HINT,
  HOW_OFTEN,
  NAME_HINT,
  NAME_LABEL,
  REPEAT_OPTIONS,
} from './guided-words'

const REPEAT_ORDER: BillAnswer['repeats'][] = ['monthly', 'once']

export type BillFieldsProps = {
  /** The start of the id of every control: `g:bills:housing`. */
  id: string
  /** The name of the group the fields sit in, for an added bill. Absent when the panel is the group. */
  legend?: string
  answer: BillAnswer
  errors: ReadonlyMap<string, string>
  /** An added bill asks What it is. */
  named?: boolean
  /** The credit card bill asks Minimum payment in place of Amount. */
  creditCard?: boolean
  bank: boolean
  onChange: (answer: BillAnswer, clear: string[]) => void
  /** Written under the fields, such as the line under Child support or the button that removes a bill. */
  children?: ReactNode
}

export function BillFields(props: BillFieldsProps): ReactElement {
  const { id, legend, answer, errors, named, creditCard, bank, onChange, children } = props
  const field = (name: string): string => `${id}:${name}`
  const set = (patch: Partial<BillAnswer>, ...clear: string[]): void =>
    onChange({ ...answer, ...patch }, clear.map(field))
  const fields = (
    <>
      {named === true ? (
        <TextField
          id={field('name')}
          label={NAME_LABEL}
          hint={NAME_HINT}
          value={answer.name}
          maxLength={60}
          onChange={(name) => set({ name }, 'name')}
          error={errors.get(field('name'))}
        />
      ) : null}
      <MoneyField
        id={field('amount')}
        label={creditCard === true ? CARD_BILL_AMOUNT : AMOUNT_LABEL}
        value={answer.amount}
        allowUnknown
        onChange={(amount) => set({ amount }, 'amount')}
        error={errors.get(field('amount'))}
      />
      {answer.dueUnknown ? null : (
        <DateField
          id={field('due')}
          label={DATE_LABELS.bill}
          hint={DUE_HINT}
          value={answer.due}
          onChange={(due) => set({ due }, 'due')}
          error={errors.get(field('due'))}
        />
      )}
      <UnknownDateTick
        id={field('dueUnknown')}
        checked={answer.dueUnknown}
        onChange={(dueUnknown) => set({ dueUnknown }, 'due')}
      />
      <StatusChoice
        id={field('repeats')}
        legend={HOW_OFTEN}
        options={REPEAT_ORDER.map((value) => ({ value, label: REPEAT_OPTIONS[value] }))}
        value={answer.repeats}
        onChange={(value) => set({ repeats: pick(REPEAT_ORDER, value) ?? answer.repeats })}
        error={errors.get(field('repeats'))}
      />
      <PermittedChoice
        id={field('permitted')}
        value={answer.permitted}
        bank={bank}
        error={errors.get(field('permitted'))}
        onChange={(permitted) => set({ permitted }, 'permitted')}
      />
      {children}
    </>
  )
  return legend === undefined ? (
    fields
  ) : (
    <fieldset className={styles.fields}>
      <legend className={styles.fieldsLegend}>{legend}</legend>
      {fields}
    </fieldset>
  )
}
