// src/design/primitives/forms/open-cost-editor.tsx
// Expanded field editor for a single cost row, shared by Enter and Continue my work.
import type { ReactElement } from 'react'
import {
  assignedWords,
  costKindWords,
  issuerWords,
  permittedWords,
  type AssignedPocket,
  type CostKind,
  type PlanWindow,
} from '../../../domain'
import controls from '../controls.module.css'
import { DateField } from '../date-field'
import { DayPicker } from '../day-picker'
import { MoneyField } from '../money-field'
import { StatusChoice } from '../status-choice'
import surface from '../surface.module.css'
import { TextField } from '../text-field'
import { BANK_COST_NOTE } from './bank-draft'
import {
  COST_LOCKED_NOTE,
  COST_LOCKED_OPEN,
  costLockedOpenFor,
  PERMITTED_ORDER,
  setCostKind,
  setCostPermitted,
  setCostWhen,
  type CostDraft,
  type CostLockKind,
} from './cost-draft'
import styles from './costs-section.module.css'

const ASSIGNED_ORDER: AssignedPocket[] = ['cash', 'card', 'unassigned']
const KIND_ORDER: CostKind[] = [
  'everyday',
  'currentCardMinimum',
  'otherBill',
  'oldDormant',
  'collector',
  'courtOrdered',
  'uncertain',
]
const ISSUER_ORDER: ('original' | 'other' | 'unknown')[] = ['original', 'other', 'unknown']

export const WHEN_ORDER: ('once' | 'daily' | 'noDate')[] = ['once', 'daily', 'noDate']
export const ENTER_WHEN_ORDER: CostDraft['when'][] = ['once', 'daily', 'weekly', 'monthly', 'noDate']
export const WHEN_WORDS: Record<CostDraft['when'], string> = {
  once: 'One day',
  daily: 'Every day',
  weekly: 'Every week',
  monthly: 'Every month',
  noDate: 'No date yet',
}
const AMOUNT_LABEL: Record<CostDraft['when'], string> = {
  once: 'Amount',
  daily: 'Amount each day',
  weekly: 'Amount each week',
  monthly: 'Amount each month',
  noDate: 'Amount',
}

export const LOCK_WORDS: Record<CostLockKind, { note: string; open: string; openName: (label: string) => string }> = {
  hardship: {
    note: COST_LOCKED_NOTE,
    open: COST_LOCKED_OPEN,
    openName: costLockedOpenFor,
  },
}

export const DAY_OF_MONTH_LABEL = 'Day of the month on my sheet'
export const DAY_OF_MONTH_HINT =
  'Leave empty unless my sheet says a different day than this date, such as the 31st for a first due date of Feb 28.'

const QUICK_NAMES = ['Food', 'Bus or transport', 'Phone']
const UNRESOLVED_LINE = 'Neither pocket can be shown to pay this. It stays unresolved and still counts in the gap.'
const CARD_NOT_COUNTED = 'Card is not counted, so it cannot pay this yet.'

export function pick<T extends string>(order: T[], value: string): T | null {
  return order.find((entry) => entry === value) ?? null
}

export function OpenCostEditor(props: {
  cost: CostDraft
  plan: PlanWindow | null
  errors: Map<string, string>
  onChange: (cost: CostDraft, clear: string[]) => void
  onClose: () => void
  cardUsable: boolean
  bankCounted: boolean
  lock: CostLockKind | null
  onOpenRequest: () => void
  boxName: string
  openName: string
  dayOfMonthField: boolean
  look: 'stage' | undefined
  adding: boolean
  pointer: boolean
}): ReactElement {
  const { cost, plan, errors, onChange, onClose, cardUsable, bankCounted, lock, onOpenRequest, boxName, openName } =
    props
  const { dayOfMonthField, look, adding, pointer } = props
  const stage = look === 'stage'
  const segments = stage ? ({ look: 'segments' } as const) : {}
  const base = `c:${cost.key}`
  const field = (name: string): string => `${base}:${name}`
  const set = (patch: Partial<CostDraft>, ...clear: string[]): void => onChange({ ...cost, ...patch }, clear.map(field))

  const body = (
    <>
      <TextField
        id={field('label')}
        label="What it is"
        hint="A word or two, such as Food or Bus. No names or account numbers."
        value={cost.label}
        maxLength={60}
        onChange={(label) => set({ label }, 'label')}
        error={errors.get(field('label'))}
      />
      {lock === null ? null : (
        <>
          <p>{LOCK_WORDS[lock].note}</p>
          <button type="button" className={controls.plain} aria-label={openName} onClick={onOpenRequest}>
            {LOCK_WORDS[lock].open}
          </button>
        </>
      )}
      {lock === null ? (
        <>
          <MoneyField
            id={field('amount')}
            label={AMOUNT_LABEL[cost.when]}
            value={cost.amount}
            allowUnknown
            {...(look === undefined ? {} : { look })}
            onChange={(amount) => set({ amount }, 'amount')}
            error={errors.get(field('amount'))}
          />
          <StatusChoice
            id={field('when')}
            legend="When"
            options={ENTER_WHEN_ORDER.map((value) => ({ value, label: WHEN_WORDS[value] }))}
            value={cost.when}
            {...segments}
            onChange={(value) => {
              const changed = setCostWhen(cost, pick(ENTER_WHEN_ORDER, value) ?? cost.when)
              onChange(changed.cost, changed.clear)
            }}
            error={errors.get(field('when'))}
          />
          {cost.when === 'once' ? (
            <DayPicker
              id={field('on')}
              label="Day"
              plan={plan}
              value={cost.on}
              onChange={(on) => set({ on }, 'on')}
              otherDate={{ optionLabel: 'A date after the plan ends', fieldLabel: 'Date' }}
              error={errors.get(field('on'))}
            />
          ) : null}
          {cost.when === 'weekly' ? (
            <>
              <DateField
                id={field('due')}
                label="First due date"
                hint="Choose the next day it is due. It repeats on the same weekday every week."
                value={cost.due}
                onChange={(due) => set({ due }, 'due')}
                error={errors.get(field('due'))}
              />
              <DateField
                id={field('dueLast')}
                label="Last due date"
                hint="Leave empty if it goes on."
                value={cost.dueLast}
                onChange={(dueLast) => set({ dueLast }, 'dueLast')}
                error={errors.get(field('dueLast'))}
              />
            </>
          ) : null}
          {cost.when === 'monthly' ? (
            <>
              <DateField
                id={field('due')}
                label="First due date"
                hint="Choose the next day it is due. It repeats on this day of each month."
                value={cost.due}
                onChange={(due) => set({ due }, 'due')}
                error={errors.get(field('due'))}
              />
              <DateField
                id={field('dueLast')}
                label="Last due date"
                hint="Leave empty if it goes on."
                value={cost.dueLast}
                onChange={(dueLast) => set({ dueLast }, 'dueLast')}
                error={errors.get(field('dueLast'))}
              />
              {dayOfMonthField ? (
                <TextField
                  id={field('dueDay')}
                  label={DAY_OF_MONTH_LABEL}
                  hint={DAY_OF_MONTH_HINT}
                  value={cost.dueDay ?? ''}
                  maxLength={2}
                  onChange={(dueDay) => set({ dueDay }, 'dueDay')}
                  error={errors.get(field('dueDay'))}
                />
              ) : null}
            </>
          ) : null}
          {cost.when === 'daily' ? (
            <>
              <DayPicker
                id={field('first')}
                label="First day"
                plan={plan}
                value={cost.first}
                onChange={(first) => set({ first }, 'first', 'last')}
                error={errors.get(field('first'))}
              />
              <DayPicker
                id={field('last')}
                label="Last day"
                plan={plan}
                value={cost.last}
                onChange={(last) => set({ last }, 'last')}
                planEndLabel="Through plan end"
                error={errors.get(field('last'))}
              />
            </>
          ) : null}
        </>
      ) : null}
      <StatusChoice
        id={field('permitted')}
        legend="Can be paid by"
        help={pointer ? 'enter-permitted' : undefined}
        helpMark={pointer ? { entryId: 'W22', term: 'can be paid by' } : undefined}
        options={PERMITTED_ORDER.map((value) => ({ value, label: permittedWords[value] }))}
        value={cost.permitted}
        {...segments}
        onChange={(value) => {
          const permitted = pick(PERMITTED_ORDER, value)
          if (permitted !== null) onChange(setCostPermitted(cost, permitted), [field('permitted'), field('assigned')])
        }}
        error={errors.get(field('permitted'))}
      />
      {cost.permitted === 'otherOrBank' || cost.permitted === 'unknown' ? <p>{UNRESOLVED_LINE}</p> : null}
      {cost.permitted === 'bank' && !bankCounted ? <p>{BANK_COST_NOTE}</p> : null}
      {cost.permitted === 'either' ? (
        <StatusChoice
          id={field('assigned')}
          legend="Paid from"
          hint="One pocket pays the whole cost. To pay part from each, add two costs."
          options={ASSIGNED_ORDER.map((value) => {
            const blocked = value === 'card' && !cardUsable && cost.assigned !== 'card'
            return {
              value,
              label: assignedWords[value],
              disabled: blocked,
              note: blocked ? CARD_NOT_COUNTED : undefined,
            }
          })}
          value={cost.assigned}
          {...segments}
          onChange={(value) => set({ assigned: pick(ASSIGNED_ORDER, value) ?? 'unassigned' }, 'assigned')}
          error={errors.get(field('assigned'))}
        />
      ) : null}
      {lock === null ? (
        <>
          <StatusChoice
            id={field('kind')}
            legend="What kind of cost"
            options={KIND_ORDER.map((value) => ({ value, label: costKindWords[value] }))}
            value={cost.kind}
            onChange={(value) => {
              const kind = pick(KIND_ORDER, value)
              if (kind !== null) onChange(setCostKind(cost, kind), [field('kind'), field('issuer')])
            }}
            error={errors.get(field('kind'))}
          />
          {cost.kind === 'currentCardMinimum' ? (
            <StatusChoice
              id={field('issuer')}
              legend="Who the bill is from"
              options={ISSUER_ORDER.map((value) => ({ value, label: issuerWords[value] }))}
              value={cost.issuer}
              onChange={(value) => set({ issuer: pick(ISSUER_ORDER, value) }, 'issuer')}
              error={errors.get(field('issuer'))}
            />
          ) : null}
        </>
      ) : null}
    </>
  )
  const close = (
    <button type="button" className={controls.plain} onClick={onClose}>
      Close this cost
    </button>
  )
  if (!stage) {
    return (
      <fieldset className={surface.box} aria-label={boxName === 'Cost' ? undefined : boxName}>
        <legend className={surface.boxLegend}>Cost</legend>
        {body}
        {close}
      </fieldset>
    )
  }
  return (
    <fieldset className={styles.editBox} aria-label={boxName === 'Cost' ? undefined : boxName}>
      <legend className={adding ? styles.addLegend : styles.hiddenLegend}>Cost</legend>
      {adding ? (
        <div className={styles.chips}>
          {QUICK_NAMES.map((name) => (
            <button key={name} type="button" className={styles.chip} onClick={() => set({ label: name }, 'label')}>
              {name}
            </button>
          ))}
        </div>
      ) : null}
      <div className={styles.grid}>{body}</div>
      {close}
    </fieldset>
  )
}
