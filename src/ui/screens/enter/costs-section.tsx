// src/ui/screens/enter/costs-section.tsx
// The costs part of the Enter money and costs screen. It holds no state: the screen owns the draft and which row is open.
import type { ReactElement } from 'react'
import {
  assignedWords,
  costKindWords,
  issuerWords,
  permittedWords,
  type AssignedPocket,
  type CostKind,
  type PermittedMethod,
  type PlanWindow,
} from '../../../packages/domain'
import controls from '../../parts/controls.module.css'
import { DayPicker } from '../../parts/day-picker'
import { MoneyField } from '../../parts/money-field'
import { StatusChoice } from '../../parts/status-choice'
import { TextField } from '../../parts/text-field'
import { costSummary, setCostKind, setCostPermitted, type CostDraft } from './entry-form'
import styles from './enter.module.css'

/** The id of the Add a cost button. Focus returns to it when a row is removed. */
export const ADD_ID = 'add-cost'
const PERMITTED_ORDER: PermittedMethod[] = ['cash', 'card', 'either', 'otherOrBank', 'unknown']
const ASSIGNED_ORDER: AssignedPocket[] = ['cash', 'card', 'unassigned']
const KIND_ORDER: CostKind[] = [
  'everyday',
  'voluntaryHousehold',
  'currentCardMinimum',
  'otherBill',
  'oldDormant',
  'collector',
  'courtOrdered',
  'uncertain',
]
const ISSUER_ORDER: ('original' | 'other' | 'unknown')[] = ['original', 'other', 'unknown']
const WHEN_ORDER: CostDraft['when'][] = ['once', 'daily', 'noDate']
const WHEN_WORDS: Record<CostDraft['when'], string> = { once: 'One day', daily: 'Every day', noDate: 'No date yet' }
const UNRESOLVED_LINE = 'Neither pocket can be shown to pay this. It stays unresolved and still counts in the gap.'
const CARD_NOT_COUNTED = 'Card is not counted, so it cannot pay this yet.'

function pick<T extends string>(order: T[], value: string): T | null {
  return order.find((entry) => entry === value) ?? null
}

/** What a row is called when its label is still empty. */
function nameOf(cost: CostDraft): string {
  return cost.label.trim() === '' ? 'New cost' : cost.label
}

export type CostsSectionProps = {
  costs: CostDraft[]
  plan: PlanWindow | null
  errors: Map<string, string>
  open: string[]
  onOpen: (key: string) => void
  onClose: (key: string) => void
  /** Replaces one cost. `clear` lists the fields whose shown error goes away with this change. */
  onChange: (cost: CostDraft, clear: string[]) => void
  onRemove: (key: string) => void
  onAdd: () => void
  /** True when a card is counted, so it can pay a cost. Otherwise Card is disabled beside its reason. */
  cardUsable: boolean
}

function OpenCost(props: {
  cost: CostDraft
  plan: PlanWindow | null
  errors: Map<string, string>
  onChange: (cost: CostDraft, clear: string[]) => void
  onClose: () => void
  cardUsable: boolean
}): ReactElement {
  const { cost, plan, errors, onChange, onClose, cardUsable } = props
  const base = `c:${cost.key}`
  const field = (name: string): string => `${base}:${name}`
  const set = (patch: Partial<CostDraft>, ...clear: string[]): void => onChange({ ...cost, ...patch }, clear.map(field))
  return (
    <fieldset className={styles.box}>
      <legend className={styles.boxLegend}>Cost</legend>
      <TextField
        id={field('label')}
        label="What it is"
        hint="A word or two, such as Food or Bus. No names or account numbers."
        value={cost.label}
        maxLength={60}
        onChange={(label) => set({ label }, 'label')}
        error={errors.get(field('label'))}
      />
      <MoneyField
        id={field('amount')}
        label={cost.when === 'daily' ? 'Amount each day' : 'Amount'}
        value={cost.amount}
        allowUnknown
        onChange={(amount) => set({ amount }, 'amount')}
        error={errors.get(field('amount'))}
      />
      <StatusChoice
        id={field('when')}
        legend="When"
        options={WHEN_ORDER.map((value) => ({ value, label: WHEN_WORDS[value] }))}
        value={cost.when}
        onChange={(value) => set({ when: pick(WHEN_ORDER, value) ?? cost.when }, 'when', 'on', 'first', 'last')}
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
      <StatusChoice
        id={field('permitted')}
        legend="Can be paid by"
        options={PERMITTED_ORDER.map((value) => ({ value, label: permittedWords[value] }))}
        value={cost.permitted}
        onChange={(value) => {
          const permitted = pick(PERMITTED_ORDER, value)
          if (permitted !== null) onChange(setCostPermitted(cost, permitted), [field('permitted'), field('assigned')])
        }}
        error={errors.get(field('permitted'))}
      />
      {cost.permitted === 'otherOrBank' || cost.permitted === 'unknown' ? <p>{UNRESOLVED_LINE}</p> : null}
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
          onChange={(value) => set({ assigned: pick(ASSIGNED_ORDER, value) ?? 'unassigned' }, 'assigned')}
          error={errors.get(field('assigned'))}
        />
      ) : null}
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
      <button type="button" className={controls.plain} onClick={onClose}>
        Close this cost
      </button>
    </fieldset>
  )
}

export function CostsSection(props: CostsSectionProps): ReactElement {
  const { costs, plan, errors, open, onOpen, onClose, onChange, onRemove, onAdd, cardUsable } = props
  return (
    <>
      {costs.length === 0 ? null : (
        <ul className={styles.costList}>
          {costs.map((cost) => (
            <li key={cost.key} className={styles.costItem}>
              {open.includes(cost.key) ? (
                <OpenCost
                  cost={cost}
                  plan={plan}
                  errors={errors}
                  onChange={onChange}
                  onClose={() => onClose(cost.key)}
                  cardUsable={cardUsable}
                />
              ) : (
                <>
                  <strong className={styles.costName}>{nameOf(cost)}</strong>
                  <p className={styles.costWords}>{costSummary(cost, plan)}</p>
                  <div className={styles.costActions}>
                    <button
                      type="button"
                      id={`c:${cost.key}:change`}
                      className={controls.plain}
                      aria-label={`Change ${nameOf(cost)}`}
                      onClick={() => onOpen(cost.key)}
                    >
                      Change
                    </button>
                    <button
                      type="button"
                      className={controls.plain}
                      aria-label={`Remove ${nameOf(cost)}`}
                      onClick={() => onRemove(cost.key)}
                    >
                      Remove
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      <button type="button" id={ADD_ID} className={controls.plain} onClick={onAdd}>
        Add a cost
      </button>
    </>
  )
}
