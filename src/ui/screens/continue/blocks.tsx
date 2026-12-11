// src/ui/screens/continue/blocks.tsx
// The repeated blocks of the Continue my work form: withdrawals, still owed days, requests to move a payment and action
// summaries. They hold no state: the screen owns the draft and the errors.
import type { ReactElement } from 'react'
import {
  addDays,
  formatAmount,
  hardshipQuestionIds,
  hardshipStatusMeanings,
  hardshipStatusOrder,
  hardshipTag,
  hardshipTopicWords,
  timingAnswerWords,
  timingStatusWords,
  unknownAmountWord,
  type LocalDate,
  type PlanWindow,
  type TimingStatus,
} from '../../../packages/domain'
import { CheckList } from '../../parts/check-list'
import controls from '../../parts/controls.module.css'
import { DayPicker } from '../../parts/day-picker'
import { distinctNames } from '../../parts/distinct-names'
import type { DayDraft, MoneyDraft } from '../../parts/field-values'
import { MoneyField } from '../../parts/money-field'
import { StatusChoice } from '../../parts/status-choice'
import { amountOfDraft } from '../../parts/field-values'
import { ActionFields } from '../record/action-fields'
import type { RecordDraft } from '../record/record-form'
import styles from '../../parts/surface.module.css'
import { continueWords } from './continue-words'
import {
  eligibleHardship,
  eligibleOwed,
  eligibleTiming,
  isHardshipDated,
  timingInstallments,
  type ActionBlock,
  type ContinueDraft,
  type ExtraRow,
  type HardshipBlock,
  type Shape,
  type StillOwedRow,
  type TimingBlock,
  type WithdrawalRow,
} from './continue-form'

type Errors = ReadonlyMap<string, string>
/** The accessible names of a repeated block and of its remove button, when they differ from the words shown. */
export type BlockNames = { box?: string; remove?: string }

const nameFor = (name: string | undefined, shown: string): string | undefined =>
  name === undefined || name === shown ? undefined : name

const STATUS_ORDER: TimingStatus[] = ['drafted', 'asked', 'agreedInFull', 'agreedInPart', 'refused', 'noAnswer']
const NO_COST_NAME = 'New cost'
const NO_DAY: DayDraft = { kind: 'none' }
const MAX_EXTRAS = 2

function pick<T extends string>(order: readonly T[], value: string): T | null {
  return order.find((entry) => entry === value) ?? null
}

export function WithdrawalBlock(props: {
  row: WithdrawalRow
  plan: PlanWindow | null
  asOf: LocalDate | undefined
  errors: Errors
  onChange: (patch: Partial<WithdrawalRow>, field: string) => void
  onRemove: () => void
  names?: BlockNames
}): ReactElement {
  const { row, plan, asOf, errors, onChange, onRemove, names } = props
  const base = `w:${row.key}`
  return (
    <fieldset className={styles.box} aria-label={nameFor(names?.box, continueWords.withdrawalLegend)}>
      <legend className={styles.boxLegend}>{continueWords.withdrawalLegend}</legend>
      <DayPicker
        id={`${base}:on`}
        label={continueWords.withdrawalDay}
        plan={plan}
        from={asOf}
        value={row.on}
        onChange={(on) => onChange({ on }, `${base}:on`)}
        error={errors.get(`${base}:on`)}
      />
      <MoneyField
        id={`${base}:cashReceived`}
        label={continueWords.withdrawalCash}
        value={row.cashReceived}
        allowUnknown={false}
        onChange={(cashReceived) => onChange({ cashReceived }, `${base}:cashReceived`)}
        error={errors.get(`${base}:cashReceived`)}
      />
      <MoneyField
        id={`${base}:fee`}
        label={continueWords.withdrawalFee}
        value={row.fee}
        allowUnknown
        onChange={(fee) => onChange({ fee }, `${base}:fee`)}
        error={errors.get(`${base}:fee`)}
      />
      <button
        type="button"
        id={`${base}:remove`}
        className={controls.plain}
        onClick={onRemove}
        aria-label={nameFor(names?.remove, continueWords.removeWithdrawal)}
      >
        {continueWords.removeWithdrawal}
      </button>
    </fieldset>
  )
}

export function OwedBlock(props: {
  row: StillOwedRow
  draft: ContinueDraft
  plan: PlanWindow | null
  asOf: LocalDate | undefined
  errors: Errors
  onChange: (patch: Partial<StillOwedRow>, field: string) => void
  onRemove: () => void
  names?: BlockNames
}): ReactElement {
  const { row, draft, plan, asOf, errors, onChange, onRemove, names } = props
  const base = `s:${row.key}`
  return (
    <fieldset className={styles.box} aria-label={nameFor(names?.box, continueWords.owedLegend)}>
      <legend className={styles.boxLegend}>{continueWords.owedLegend}</legend>
      <StatusChoice
        id={`${base}:cost`}
        legend={continueWords.owedCost}
        options={eligibleOwed(draft).map((c) => ({
          value: c.key,
          label: continueWords.lineName(c.line, c.label.trim() === '' ? NO_COST_NAME : c.label),
        }))}
        value={row.costKey}
        onChange={(costKey) => onChange({ costKey, due: { kind: 'none' } }, `${base}:cost`)}
        error={errors.get(`${base}:cost`)}
      />
      <DayPicker
        id={`${base}:due`}
        label={continueWords.owedDue}
        plan={plan}
        value={row.due}
        onChange={(due) => onChange({ due }, `${base}:due`)}
        error={errors.get(`${base}:due`)}
      />
      <DayPicker
        id={`${base}:on`}
        label={continueWords.owedOn}
        plan={plan}
        from={asOf}
        value={row.on}
        onChange={(on) => onChange({ on }, `${base}:on`)}
        otherDate={{ optionLabel: continueWords.owedOtherOption, fieldLabel: continueWords.owedOtherField }}
        error={errors.get(`${base}:on`)}
      />
      <button
        type="button"
        id={`${base}:remove`}
        className={controls.plain}
        onClick={onRemove}
        aria-label={nameFor(names?.remove, continueWords.removeOwed)}
      >
        {continueWords.removeOwed}
      </button>
    </fieldset>
  )
}

function shapeOptions(): { value: string; label: string }[] {
  return [
    { value: 'split', label: continueWords.timingShapeSplit },
    { value: 'move', label: continueWords.timingShapeMove },
  ]
}

/** The rest of a split, as a line under the first part, when the first part is a valid part of the cost. */
function restLine(first: MoneyDraft, cents: number | null, agreed: boolean): string | null {
  const parsed = amountOfDraft(first)
  if (cents === null || !parsed.ok || parsed.amount.kind !== 'known') return null
  if (parsed.amount.cents < 1 || parsed.amount.cents >= cents) return null
  const rest = formatAmount({ kind: 'known', cents: cents - parsed.amount.cents })
  return agreed ? continueWords.agreedRest(rest) : continueWords.rest(rest)
}

export function TimingBlockView(props: {
  block: TimingBlock
  draft: ContinueDraft
  plan: PlanWindow | null
  errors: Errors
  onChange: (patch: Partial<TimingBlock>, fields: string[]) => void
  onRemove: () => void
  names?: BlockNames
}): ReactElement {
  const { block, draft, plan, errors, onChange, onRemove, names } = props
  const base = `t:${block.key}`
  const options = eligibleTiming(draft, block.key)
  const found = timingInstallments(draft, block)
  const original = found?.original ?? null
  const from = original === null ? undefined : addDays(original.on, 1)
  const later = (
    shape: Shape,
    agreed: boolean,
    first: MoneyDraft,
    day: DayDraft,
    onFirst: (value: MoneyDraft) => void,
    onShape: (value: Shape) => void,
    onDay: (value: DayDraft) => void,
  ): ReactElement => {
    const prefix = agreed ? 'agreed' : ''
    const name = (rest: string): string =>
      `${base}:${prefix === '' ? rest : prefix + rest[0]?.toUpperCase() + rest.slice(1)}`
    const rest = shape === 'split' ? restLine(first, original?.cents ?? null, agreed) : null
    return (
      <>
        <StatusChoice
          id={name('shape')}
          legend={agreed ? continueWords.agreedShape : continueWords.timingShape}
          options={shapeOptions()}
          value={shape}
          onChange={(value) => onShape(pick(['split', 'move'] as const, value))}
          error={errors.get(name('shape'))}
        />
        {shape === 'split' ? (
          <>
            <MoneyField
              id={name('first')}
              label={agreed ? continueWords.agreedFirst : continueWords.timingFirst}
              value={first}
              allowUnknown={false}
              onChange={onFirst}
              error={errors.get(name('first'))}
            />
            {rest === null ? null : <p>{rest}</p>}
          </>
        ) : null}
        {shape === null ? null : (
          <DayPicker
            id={name('later')}
            label={agreed ? continueWords.agreedLater : continueWords.timingLater}
            plan={plan}
            from={from}
            value={day}
            onChange={onDay}
            otherDate={{ optionLabel: continueWords.timingLaterOption, fieldLabel: continueWords.timingLaterField }}
            error={errors.get(name('later'))}
          />
        )}
      </>
    )
  }
  const effect = block.status === null || found === null ? null : found.inEffect
  return (
    <fieldset className={styles.box} aria-label={nameFor(names?.box, continueWords.timingLegend)}>
      <legend className={styles.boxLegend}>{continueWords.timingLegend}</legend>
      <StatusChoice
        id={`${base}:cost`}
        legend={continueWords.timingCost}
        hint={options.length === 0 && block.costKey === null ? continueWords.noTimingCost : undefined}
        options={options.map((c) => ({
          value: c.key,
          label: continueWords.lineName(c.line, c.label.trim() === '' ? NO_COST_NAME : c.label),
        }))}
        value={block.costKey}
        onChange={(costKey) =>
          onChange(
            {
              costKey,
              shape: null,
              first: { text: '', choice: 'typed' },
              later: { kind: 'none' },
              agreedShape: null,
              agreedFirst: { text: '', choice: 'typed' },
              agreedLater: { kind: 'none' },
              paid: [false, false],
            },
            [`${base}:cost`],
          )
        }
        error={errors.get(`${base}:cost`)}
      />
      {block.costKey === null ? null : (
        <>
          <StatusChoice
            id={`${base}:status`}
            legend={continueWords.timingStatus}
            options={STATUS_ORDER.map((value) => ({
              value,
              label: `[${timingStatusWords[value]}] ${timingAnswerWords[value]}`,
            }))}
            value={block.status}
            onChange={(value) =>
              onChange({ status: pick(STATUS_ORDER, value), paid: [false, false] }, [`${base}:status`])
            }
            error={errors.get(`${base}:status`)}
          />
          {later(
            block.shape,
            false,
            block.first,
            block.later,
            (first) => onChange({ first }, [`${base}:first`]),
            (shape) =>
              onChange({ shape, first: { text: '', choice: 'typed' }, paid: [false, false] }, [
                `${base}:shape`,
                `${base}:first`,
              ]),
            (day) => onChange({ later: day, paid: [false, false] }, [`${base}:later`]),
          )}
          {block.status === 'agreedInPart'
            ? later(
                block.agreedShape,
                true,
                block.agreedFirst,
                block.agreedLater,
                (agreedFirst) => onChange({ agreedFirst }, [`${base}:agreedFirst`]),
                (agreedShape) =>
                  onChange({ agreedShape, agreedFirst: { text: '', choice: 'typed' }, paid: [false, false] }, [
                    `${base}:agreedShape`,
                    `${base}:agreedFirst`,
                  ]),
                (agreedLater) => onChange({ agreedLater, paid: [false, false] }, [`${base}:agreedLater`]),
              )
            : null}
          {effect === null || plan === null
            ? null
            : effect.map((installment, index) => (
                <StatusChoice
                  key={`${installment.on}-${installment.cents}`}
                  id={`${base}:paid${index + 1}`}
                  legend={continueWords.paidLegend(installment, plan)}
                  options={[
                    { value: 'paid', label: continueWords.paid },
                    { value: 'notPaid', label: continueWords.notPaid },
                  ]}
                  value={block.paid[index] === true ? 'paid' : 'notPaid'}
                  onChange={(value) =>
                    onChange(
                      { paid: index === 0 ? [value === 'paid', block.paid[1]] : [block.paid[0], value === 'paid'] },
                      [],
                    )
                  }
                />
              ))}
        </>
      )}
      <button
        type="button"
        id={`${base}:remove`}
        className={controls.plain}
        onClick={onRemove}
        aria-label={nameFor(names?.remove, continueWords.removeTiming)}
      >
        {continueWords.removeTiming}
      </button>
    </fieldset>
  )
}

export function HardshipBlockView(props: {
  block: HardshipBlock
  draft: ContinueDraft
  plan: PlanWindow | null
  errors: Errors
  onChange: (patch: Partial<HardshipBlock>, fields: string[]) => void
  onChangeExtra: (key: string, patch: Partial<ExtraRow>, field: string) => void
  onAddExtra: () => void
  onRemoveExtra: (key: string) => void
  onRemove: () => void
  names?: BlockNames
}): ReactElement {
  const { block, draft, plan, errors, onChange, onChangeExtra, onAddExtra, onRemoveExtra, onRemove, names } = props
  const options = eligibleHardship(draft)
  const hasPayment = block.confirmedPayment.choice !== 'typed' || block.confirmedPayment.text.trim() !== ''
  const dated = isHardshipDated(draft, block.costKey)
  const extraBoxes = distinctNames(block.extras.map(() => continueWords.extraLegend))
  const extraRemoves = distinctNames(block.extras.map(() => continueWords.removeExtra))
  return (
    <fieldset className={styles.box} aria-label={nameFor(names?.box, continueWords.hardshipLegend)}>
      <legend className={styles.boxLegend}>{continueWords.hardshipLegend}</legend>
      <StatusChoice
        id="h:cost"
        legend={continueWords.hardshipCost}
        hint={options.length === 0 && block.costKey === null ? continueWords.noHardshipCost : undefined}
        options={options.map((c) => ({
          value: c.key,
          label: continueWords.lineName(c.line, c.label.trim() === '' ? NO_COST_NAME : c.label),
        }))}
        value={block.costKey}
        onChange={(costKey) => onChange({ costKey, paid: false }, ['h:cost'])}
        error={errors.get('h:cost')}
      />
      {block.costKey === null ? null : (
        <>
          <StatusChoice
            id="h:status"
            legend={continueWords.timingStatus}
            options={hardshipStatusOrder.map((value) => ({
              value,
              label: `${hardshipTag(value)} ${hardshipStatusMeanings[value]}`,
            }))}
            value={block.status}
            onChange={(value) => onChange({ status: pick(hardshipStatusOrder, value) }, ['h:status', 'h:payment'])}
            error={errors.get('h:status')}
          />
          <MoneyField
            id="h:proposed"
            label={continueWords.hardshipProposed}
            value={block.proposed}
            allowUnknown
            onChange={(proposed) => onChange({ proposed }, ['h:proposed'])}
            error={errors.get('h:proposed')}
          />
          <MoneyField
            id="h:payment"
            label={continueWords.hardshipPayment}
            hint={continueWords.hardshipPaymentHint}
            value={block.confirmedPayment}
            allowUnknown={false}
            onChange={(confirmedPayment) => {
              const blank = confirmedPayment.choice === 'typed' && confirmedPayment.text.trim() === ''
              onChange(
                {
                  confirmedPayment,
                  ...(blank ? { confirmedFrom: NO_DAY, confirmedThrough: NO_DAY, confirmedOn: NO_DAY } : {}),
                },
                blank ? ['h:payment', 'h:from', 'h:through', 'h:on'] : ['h:payment'],
              )
            }}
            error={errors.get('h:payment')}
          />
          {!hasPayment ? null : (
            <>
              <DayPicker
                id="h:from"
                label={continueWords.hardshipFrom}
                plan={plan}
                value={block.confirmedFrom}
                otherDate={{
                  optionLabel: continueWords.hardshipOtherOption,
                  fieldLabel: continueWords.hardshipFromField,
                }}
                onChange={(confirmedFrom) => onChange({ confirmedFrom }, ['h:from', 'h:through'])}
                error={errors.get('h:from')}
              />
              <DayPicker
                id="h:through"
                label={continueWords.hardshipThrough}
                plan={plan}
                value={block.confirmedThrough}
                otherDate={{
                  optionLabel: continueWords.hardshipOtherOption,
                  fieldLabel: continueWords.hardshipThroughField,
                }}
                unknownLabel={unknownAmountWord}
                onChange={(confirmedThrough) => onChange({ confirmedThrough }, ['h:through'])}
                error={errors.get('h:through')}
              />
              <DayPicker
                id="h:on"
                label={continueWords.hardshipOn}
                plan={plan}
                value={block.confirmedOn}
                otherDate={{
                  optionLabel: continueWords.hardshipOtherOption,
                  fieldLabel: continueWords.hardshipOnField,
                }}
                unknownLabel={unknownAmountWord}
                onChange={(confirmedOn) => onChange({ confirmedOn }, ['h:on'])}
                error={errors.get('h:on')}
              />
            </>
          )}
          {!dated ? null : (
            <StatusChoice
              id="h:paid"
              legend={continueWords.hardshipPaid}
              options={[
                { value: 'paid', label: continueWords.paid },
                { value: 'notPaid', label: continueWords.notPaid },
              ]}
              value={block.paid ? 'paid' : 'notPaid'}
              onChange={(value) => onChange({ paid: value === 'paid' }, [])}
            />
          )}
          {block.extras.map((extra, index) => (
            <fieldset
              key={extra.key}
              className={styles.box}
              aria-label={nameFor(extraBoxes[index], continueWords.extraLegend)}
            >
              <legend className={styles.boxLegend}>{continueWords.extraLegend}</legend>
              <MoneyField
                id={`h:x:${extra.key}:amount`}
                label={continueWords.extraAmount}
                value={extra.amount}
                allowUnknown
                onChange={(amount) => onChangeExtra(extra.key, { amount }, `h:x:${extra.key}:amount`)}
                error={errors.get(`h:x:${extra.key}:amount`)}
              />
              <DayPicker
                id={`h:x:${extra.key}:on`}
                label={continueWords.extraDay}
                plan={plan}
                value={extra.on}
                otherDate={{
                  optionLabel: continueWords.hardshipOtherOption,
                  fieldLabel: continueWords.extraDateField,
                }}
                unknownLabel={unknownAmountWord}
                onChange={(on) => onChangeExtra(extra.key, { on }, `h:x:${extra.key}:on`)}
                error={errors.get(`h:x:${extra.key}:on`)}
              />
              <button
                type="button"
                id={`h:x:${extra.key}:remove`}
                className={controls.plain}
                onClick={() => onRemoveExtra(extra.key)}
                aria-label={nameFor(extraRemoves[index], continueWords.removeExtra)}
              >
                {continueWords.removeExtra}
              </button>
            </fieldset>
          ))}
          {block.extras.length >= MAX_EXTRAS ? null : (
            <button type="button" id="h:add-extra" className={controls.plain} onClick={onAddExtra}>
              {continueWords.addExtra}
            </button>
          )}
          <CheckList
            id="h:unknownTerms"
            legend={continueWords.hardshipUnknown}
            hint={continueWords.hardshipUnknownHint}
            options={hardshipQuestionIds.map((value) => ({ value, label: hardshipTopicWords[value] }))}
            values={block.unknownTerms}
            onChange={(values) =>
              onChange({ unknownTerms: hardshipQuestionIds.filter((id) => values.includes(id)) }, ['h:unknownTerms'])
            }
            error={errors.get('h:unknownTerms')}
          />
        </>
      )}
      <button
        type="button"
        id="h:remove"
        className={controls.plain}
        onClick={onRemove}
        aria-label={nameFor(names?.remove, continueWords.removeHardship)}
      >
        {continueWords.removeHardship}
      </button>
    </fieldset>
  )
}

export function ActionBlockView(props: {
  block: ActionBlock
  today: string
  plan: PlanWindow | null
  errors: Errors
  onChange: (record: RecordDraft, field: string) => void
  onRemove: () => void
  names?: BlockNames
}): ReactElement {
  const { block, today, plan, errors, onChange, onRemove, names } = props
  const prefix = `act:${block.key}`
  return (
    <fieldset className={styles.box} aria-label={nameFor(names?.box, continueWords.actionLegend)}>
      <legend className={styles.boxLegend}>{continueWords.actionLegend}</legend>
      <ActionFields
        prefix={prefix}
        draft={block.record}
        today={today}
        plan={plan}
        errors={errors}
        withNote={false}
        onChange={onChange}
      />
      <button
        type="button"
        id={`${prefix}:remove`}
        className={controls.plain}
        onClick={onRemove}
        aria-label={nameFor(names?.remove, continueWords.removeAction)}
      >
        {continueWords.removeAction}
      </button>
    </fieldset>
  )
}
