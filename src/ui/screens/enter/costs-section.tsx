// src/ui/screens/enter/costs-section.tsx
// The costs part of the Enter money and costs screen. It holds no state: the screen owns the draft and which row is open.
import type { ReactElement } from 'react'
import {
  assignedWords,
  costKindWords,
  issuerWords,
  permittedWords,
  type AssignedPocket,
  type CostId,
  type CostKind,
  type PlanWindow,
} from '../../../packages/domain'
import controls from '../../parts/controls.module.css'
import { DateField } from '../../parts/date-field'
import { DayPicker } from '../../parts/day-picker'
import { distinctNames } from '../../parts/distinct-names'
import { MoneyField } from '../../parts/money-field'
import { StatusChoice } from '../../parts/status-choice'
import { TextField } from '../../parts/text-field'
import { growIn } from '../../motion/play'
import { helpAttr } from '../../wren/targets'
import { EVERYDAY_OPTIONS, OWED_OPTIONS } from '../guided/guided-words'
import { lockedNote, openHere, openHereFor } from '../card-bill/card-bill-words'
import {
  BANK_COST_NOTE,
  costNeedsPocket,
  costOneLine,
  costSummary,
  NO_POCKET_BADGE,
  PERMITTED_ORDER,
  setCostKind,
  setCostPermitted,
  setCostWhen,
  type CostDraft,
  type CostLockKind,
} from './entry-form'
import surface from '../../parts/surface.module.css'
import styles from './costs-section.module.css'

/** The id of the Add a cost button. Focus returns to it when a row is removed. */
export const ADD_ID = 'add-cost'
export { PERMITTED_ORDER }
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
/** The choices of When that the guided start offers. It does not offer Every month yet. */
export const WHEN_ORDER: ('once' | 'daily' | 'noDate')[] = ['once', 'daily', 'noDate']
/** The choices of When on Enter and on Continue my work, with Every month between Every day and No date yet. */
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
/** What a locked cost says and which button it offers, for each kind of request that locks a cost. */
const LOCK_WORDS: Record<CostLockKind, { note: string; open: string; openName: (label: string) => string }> = {
  hardship: {
    note: lockedNote,
    open: openHere,
    openName: openHereFor,
  },
}
/** Continue only: the day of the month, for a sheet that prints a clamped first due date. */
export const DAY_OF_MONTH_LABEL = 'Day of the month on my sheet'
export const DAY_OF_MONTH_HINT =
  'Leave empty unless my sheet says a different day than this date, such as the 31st for a first due date of Feb 28.'
/** The quick names above a cost that is being added: the guided start's own names for an everyday cost and a bill. Each only
 *  fills the Name box. Rent or housing, Child support, Collection payment and Credit card bill are left out: on the guided start
 *  each of them settles what kind of cost it is, and a name alone cannot. */
const QUICK_NAMES = [EVERYDAY_OPTIONS.food, EVERYDAY_OPTIONS.transport, OWED_OPTIONS.phone]
const UNRESOLVED_LINE = 'Neither pocket can be shown to pay this. It stays unresolved and still counts in the gap.'
const CARD_NOT_COUNTED = 'Card is not counted, so it cannot pay this yet.'

export function pick<T extends string>(order: T[], value: string): T | null {
  return order.find((entry) => entry === value) ?? null
}

/** The kind of lock of a cost that has a request. An unsaved cost is never locked. */
function lockOf(cost: CostDraft, locked: ReadonlyMap<CostId, CostLockKind>): CostLockKind | null {
  return cost.id === null ? null : (locked.get(cost.id) ?? null)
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
  /** True when some bank money is counted, so Bank only can pay a cost. Otherwise the cost says it cannot pay yet. */
  bankCounted: boolean
  /** The costs that cannot change their amount, day or kind, each with the kind of lock. */
  locked: ReadonlyMap<CostId, CostLockKind>
  /** Opens the request that locks a cost. */
  onOpenRequest: (costId: CostId) => void
  /** True on Continue my work, where a monthly cost has one more box for the day of the month on the sheet. */
  dayOfMonthField?: boolean
  /** When set, a closed row's name reads `Line <n>: <name>`, counting from this number. */
  firstLine?: number
  /** Enter's look of the redesign mockup (tickets 55 and 56): a row with a short line and a badge, "Change" opening its fields
   *  beneath the row in a dashed box, the segmented controls and the $ before the amount. */
  look?: 'stage'
  /** The key of the cost that "Add a cost" just made and that is still open: it is drawn as the dashed box alone, with quick
   *  names above its fields, since no row of it has been listed yet. */
  adding?: string | null
}

function OpenCost(props: {
  cost: CostDraft
  plan: PlanWindow | null
  errors: Map<string, string>
  onChange: (cost: CostDraft, clear: string[]) => void
  onClose: () => void
  cardUsable: boolean
  bankCounted: boolean
  lock: CostLockKind | null
  onOpenRequest: () => void
  /** The name of the row when it is not the legend's own word, and the name of the button that opens its request. */
  boxName: string
  openName: string
  dayOfMonthField: boolean
  look: 'stage' | undefined
  adding: boolean
  /** The first open cost of Enter carries the id Wren points at for "Can be paid by" (ticket 58). */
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

export function CostsSection(props: CostsSectionProps): ReactElement {
  const {
    costs,
    plan,
    errors,
    open,
    onOpen,
    onClose,
    onChange,
    onRemove,
    onAdd,
    cardUsable,
    bankCounted,
    locked,
    onOpenRequest,
  } = props
  const { firstLine, look, adding = null } = props
  const stage = look === 'stage'
  const rows = distinctNames(costs.map(nameOf))
  const openKeys = costs.filter((cost) => open.includes(cost.key)).map((cost) => cost.key)
  const openRows = distinctNames(openKeys.map(() => 'Cost'))
  const openBoxNames = new Map(openKeys.map((key, index) => [key, openRows[index] ?? 'Cost']))
  // Only the first open cost carries Wren's mark for "Can be paid by": the same words repeat in each open cost.
  const firstOpen = costs.find((cost) => open.includes(cost.key))?.key
  return (
    <>
      {costs.length === 0 ? null : (
        <ul className={look === undefined ? styles.costList : `${styles.costList} ${styles.ruled}`}>
          {costs.map((cost, index) => {
            const lock = lockOf(cost, locked)
            const rowName = rows[index] ?? nameOf(cost)
            const isOpen = open.includes(cost.key)
            const isAdding = stage && isOpen && adding === cost.key
            const boxName = isOpen ? (openBoxNames.get(cost.key) ?? 'Cost') : 'Cost'
            const edit = isOpen ? (
              <OpenCost
                cost={cost}
                plan={plan}
                errors={errors}
                onChange={onChange}
                onClose={() => onClose(cost.key)}
                cardUsable={cardUsable}
                bankCounted={bankCounted}
                lock={lockOf(cost, locked)}
                onOpenRequest={() => cost.id !== null && onOpenRequest(cost.id)}
                boxName={boxName}
                dayOfMonthField={props.dayOfMonthField === true}
                look={look}
                adding={isAdding}
                pointer={stage && cost.key === firstOpen}
                openName={lock === null ? '' : LOCK_WORDS[lock].openName(rowName)}
              />
            ) : null
            // Enter keeps the row's head in place while its fields are open beneath it. A cost that "Add a cost" just made has
            // no row to keep: it is the dashed box alone. Continue my work shows the fields in place of the row.
            if (isAdding || (!stage && isOpen)) {
              // A cost that "Add a cost" has just made grows into place (ticket 62, stage 3); removing one is at once.
              return (
                <li key={cost.key} ref={isAdding ? growIn : undefined} className={styles.costItem}>
                  {edit}
                </li>
              )
            }
            // The long line stays available to assistive technology as the row's description whenever the short line drops a fact.
            const describedId = `c:${cost.key}:long`
            const withLong = stage && costSummary(cost, plan) !== costOneLine(cost, plan)
            return (
              <li key={cost.key} className={`${styles.costItem} ${isOpen ? styles.openRow : ''}`}>
                <div className={styles.head}>
                  {stage ? (
                    <span className={styles.nameLine}>
                      <strong className={styles.costName}>{nameOf(cost)}</strong>
                      {costNeedsPocket(cost, plan) ? <span className={styles.badge}>{NO_POCKET_BADGE}</span> : null}
                    </span>
                  ) : (
                    <strong className={styles.costName}>
                      {firstLine === undefined ? nameOf(cost) : `Line ${firstLine + index}: ${nameOf(cost)}`}
                    </strong>
                  )}
                  <p className={styles.costWords}>{stage ? costOneLine(cost, plan) : costSummary(cost, plan)}</p>
                  {withLong ? (
                    <p id={describedId} hidden>
                      {costSummary(cost, plan)}
                    </p>
                  ) : null}
                  {lock === null ? null : <p className={styles.costWords}>{LOCK_WORDS[lock].note}</p>}
                  <div className={styles.costActions}>
                    <button
                      type="button"
                      id={`c:${cost.key}:change`}
                      className={controls.plain}
                      aria-label={`Change ${rowName}`}
                      aria-expanded={stage ? isOpen : undefined}
                      aria-describedby={withLong ? describedId : undefined}
                      onClick={() => (stage && isOpen ? onClose(cost.key) : onOpen(cost.key))}
                    >
                      Change
                    </button>
                    {lock === null ? (
                      <button
                        type="button"
                        className={controls.plain}
                        aria-label={`Remove ${rowName}`}
                        onClick={() => onRemove(cost.key)}
                      >
                        Remove
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={controls.plain}
                        aria-label={LOCK_WORDS[lock].openName(rowName)}
                        onClick={() => cost.id !== null && onOpenRequest(cost.id)}
                      >
                        {LOCK_WORDS[lock].open}
                      </button>
                    )}
                  </div>
                </div>
                {edit}
              </li>
            )
          })}
        </ul>
      )}
      <button
        type="button"
        id={ADD_ID}
        className={look === undefined ? controls.plain : controls.choice}
        {...(stage ? helpAttr('enter-add-cost') : {})}
        onClick={onAdd}
      >
        Add a cost
      </button>
    </>
  )
}
