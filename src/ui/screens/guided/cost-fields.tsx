// src/ui/screens/guided/cost-fields.tsx
// The fields of a cost the guided start asks: a card fee, Food, Bus or transport, or an added cost. Amount, How often, the
// date and Can be paid by, with Enter's labels where Enter has them. It holds no state.
import type { ReactElement, ReactNode } from 'react'
import { permittedWords, type PermittedMethod, type PlanWindow } from '../../../packages/domain'
import { DateField } from '../../parts/date-field'
import { DayPicker } from '../../parts/day-picker'
import { MoneyField } from '../../parts/money-field'
import { StatusChoice } from '../../parts/status-choice'
import { TextField } from '../../parts/text-field'
import { PERMITTED_ORDER, pick } from '../enter/costs-section'
import styles from './guided.module.css'
import type { CostAnswer } from './guided-form'
import {
  AMOUNT_LABEL,
  BANK_WAY_NOTE,
  DATE_LABELS,
  DATE_UNKNOWN,
  DUE_HINT,
  HOW_OFTEN,
  HOW_OFTEN_OPTIONS,
  NAME_HINT,
  NAME_LABEL,
} from './guided-words'

const HOW_OFTEN_ORDER: ('daily' | 'monthly' | 'once')[] = ['daily', 'monthly', 'once']

/** "I don't know the date": ticked, the cost has no date yet and the date field is not asked. */
export function UnknownDateTick(props: {
  id: string
  checked: boolean
  onChange: (checked: boolean) => void
}): ReactElement {
  return (
    <label className={styles.tick}>
      <input
        id={props.id}
        type="checkbox"
        className={styles.tickBox}
        checked={props.checked}
        onChange={(event) => props.onChange(event.target.checked)}
      />
      {DATE_UNKNOWN}
    </label>
  )
}

/** Can be paid by, with the note of G24 beside "Needs a bank or another way" while Bank account is ticked. */
export function PermittedChoice(props: {
  id: string
  value: PermittedMethod | null
  bank: boolean
  error: string | undefined
  onChange: (value: PermittedMethod | null) => void
}): ReactElement {
  return (
    <StatusChoice
      id={props.id}
      legend="Can be paid by"
      options={PERMITTED_ORDER.map((value) => ({
        value,
        label: permittedWords[value],
        note: props.bank && value === 'otherOrBank' ? BANK_WAY_NOTE : undefined,
      }))}
      value={props.value}
      onChange={(value) => props.onChange(pick(PERMITTED_ORDER, value))}
      error={props.error}
    />
  )
}

export type CostFieldsProps = {
  /** The start of the id of every control: `g:everyday:food`. */
  id: string
  /** The name of the group the fields sit in, for a fee or an added cost. Absent when the panel is the group. */
  legend?: string
  answer: CostAnswer
  plan: PlanWindow
  errors: ReadonlyMap<string, string>
  /** An added cost asks What it is. */
  named?: boolean
  /** The way of paying is fixed, as for a card fee, so it is not asked. */
  noWay?: boolean
  /** Bank account is ticked: "Needs a bank or another way" carries the note of G24. */
  bank: boolean
  onChange: (answer: CostAnswer, clear: string[]) => void
  /** Written under the fields, such as the button that removes a fee. */
  children?: ReactNode
}

export function CostFields(props: CostFieldsProps): ReactElement {
  const { id, legend, answer, plan, errors, named, noWay, bank, onChange, children } = props
  const field = (name: string): string => `${id}:${name}`
  const set = (patch: Partial<CostAnswer>, ...clear: string[]): void =>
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
        label={AMOUNT_LABEL}
        value={answer.amount}
        allowUnknown
        onChange={(amount) => set({ amount }, 'amount')}
        error={errors.get(field('amount'))}
      />
      <StatusChoice
        id={field('when')}
        legend={HOW_OFTEN}
        options={HOW_OFTEN_ORDER.map((value) => ({ value, label: HOW_OFTEN_OPTIONS[value] }))}
        value={answer.when}
        onChange={(value) => set({ when: pick(HOW_OFTEN_ORDER, value) }, 'when', 'first', 'date')}
        error={errors.get(field('when'))}
      />
      {answer.when === 'daily' ? (
        <DayPicker
          id={field('first')}
          label={DATE_LABELS.daily}
          plan={plan}
          value={answer.first}
          onChange={(first) => set({ first }, 'first')}
          error={errors.get(field('first'))}
        />
      ) : null}
      {answer.when === 'monthly' || answer.when === 'once' ? (
        <>
          {answer.dateUnknown ? null : (
            <DateField
              id={field('date')}
              label={DATE_LABELS[answer.when]}
              hint={answer.when === 'monthly' ? DUE_HINT : undefined}
              value={answer.date}
              onChange={(date) => set({ date }, 'date')}
              error={errors.get(field('date'))}
            />
          )}
          <UnknownDateTick
            id={field('dateUnknown')}
            checked={answer.dateUnknown}
            onChange={(dateUnknown) => set({ dateUnknown }, 'date')}
          />
        </>
      ) : null}
      {noWay === true ? null : (
        <PermittedChoice
          id={field('permitted')}
          value={answer.permitted}
          bank={bank}
          error={errors.get(field('permitted'))}
          onChange={(permitted) => set({ permitted }, 'permitted')}
        />
      )}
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
