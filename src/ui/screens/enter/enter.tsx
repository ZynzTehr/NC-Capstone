// src/ui/screens/enter/enter.tsx
// The Enter money and costs screen: plan dates, balances, withdrawals, expected pay and costs.
import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import {
  cardAccessWords,
  dayLabel,
  forecast,
  isLocalDate,
  payMethodWords,
  planLengthHint,
  planLengthUnsureLabel,
  planLengthUnsureNote,
  planLengthWords,
  planWindow,
  reflectedWords,
  toForecastInput,
  triWords,
  type CardAccess,
  type PayMethod,
  type PlanWindow,
  type Session,
  type Tri,
} from '../../../packages/domain'
import controls from '../../parts/controls.module.css'
import { DateField } from '../../parts/date-field'
import { DayPicker } from '../../parts/day-picker'
import type { DayDraft, MoneyDraft } from '../../parts/field-values'
import { notCountedLines, stillSaved } from '../../parts/not-counted'
import { MoneyField } from '../../parts/money-field'
import { ProjectedFigure, ProjectedLines } from '../../parts/projected-amount'
import { StatusChoice } from '../../parts/status-choice'
import { TextField } from '../../parts/text-field'
import { useEntryDraft, useMemory, type EntryDraftSlot } from '../../shell/memory'
import { ScreenHeading } from '../../shell/screen-heading'
import { useSession } from '../../shell/session-store'
import { useNavigate } from '../../shell/shell'
import { todayLocal } from '../../shell/today'
import {
  errorSummary,
  asksReflected,
  chooseDraftLength,
  formAsOf,
  keepUnsure,
  newCostDraft,
  nextCostKey,
  setDraftPlan,
  setWithdrawalDay,
  submitEntry,
  toEntryDraft,
  type CostDraft,
  type EntryDraft,
  type IncomeDraft,
  type WithdrawalDraft,
} from './entry-form'
import { assetsSoFar } from './assets-so-far'
import { AssetsSoFarView } from './assets-so-far-card'
import { ADD_ID, CostsSection } from './costs-section'
import styles from './enter.module.css'
import { transferOf } from './transfer'

const INTRO = "What you have now and what you must pay. Not sure? Choose I don't know."
const PLAN_LINE = 'Which days the calendar covers.'
const MONEY_LINE = 'Cash and card are kept apart.'
const COSTS_LINE = 'What must be paid in the plan.'
const BACK_TO_PICTURE = 'Back to my money picture'
const ACCESS_ORDER: CardAccess[] = ['available', 'unavailable', 'unknown']
const METHOD_ORDER: PayMethod[] = ['cash', 'check', 'directDeposit', 'payCard', 'other', 'unknown']
const TRI_ORDER: Tri[] = ['yes', 'no', 'unknown']
const UNSURE_NOTE_ID = 'lengthDays-unsure-note'
const ADD_WITHDRAWAL_ID = 'add-withdrawal'
const ADD_PAY_ID = 'add-pay'
const BLANK_MONEY: MoneyDraft = { text: '', choice: 'typed' }
const NEW_INCOME: IncomeDraft = {
  expectedOn: { kind: 'none' },
  amount: BLANK_MONEY,
  usableOn: { kind: 'none' },
  method: 'unknown',
  confirmed: 'unknown',
}

const nameOfCost = (label: string): string => (label.trim() === '' ? 'New cost' : label)

function pick<T extends string>(order: T[], value: string): T | null {
  return order.find((entry) => entry === value) ?? null
}

/** Moves focus to the control of a field. A group of radio buttons takes focus on its first button. */
function focusField(key: string): void {
  const element = document.getElementById(key)
  if (element instanceof HTMLFieldSetElement) element.querySelector('input')?.focus()
  else if (element instanceof HTMLElement) element.focus()
}

function Section(props: { id: string; heading: string; line?: string; children: ReactNode }): ReactElement {
  return (
    <section aria-labelledby={`enter-${props.id}`} className={styles.section}>
      <h2 id={`enter-${props.id}`} className={styles.sectionHeading}>
        {props.heading}
      </h2>
      {props.line === undefined ? null : <p>{props.line}</p>}
      {props.children}
    </section>
  )
}

export function Enter(): ReactElement {
  const navigate = useNavigate()
  const { session, dispatch } = useSession()
  const entry = useEntryDraft()
  // "Choose cash or card" names a cost to open. "Add a cost" and "Enter cash" name a place to start.
  const memory = useMemory()
  const [named] = useState(memory.subject.editCost)
  const [slot, setSlot] = useState<EntryDraftSlot>(() => {
    const saved = entry.read()
    let base: EntryDraftSlot
    if (saved !== null && saved.session === session) base = saved
    else {
      const rebuilt = toEntryDraft(session, todayLocal())
      base = {
        draft: saved === null ? rebuilt : keepUnsure(rebuilt, saved.draft, saved.unsureFor === session),
        session,
        added: 0,
      }
    }
    if (named !== 'new') return base
    const key = nextCostKey(base.draft.costs)
    return { ...base, draft: { ...base.draft, costs: [...base.draft.costs, newCostDraft(key)] } }
  })
  const [errors, setErrors] = useState<Map<string, string>>(() => new Map())
  const [summary, setSummary] = useState('')
  // The cost row this visit opens: the one named, or the new one that "Add a cost" made.
  const [startKey] = useState<string | null>(() => {
    if (named === 'new') return slot.draft.costs.at(-1)?.key ?? null
    return named !== null && slot.draft.costs.some((cost) => cost.key === named) ? named : null
  })
  const choosing = startKey !== null && named !== 'new'
  const [openCost, setOpenCost] = useState<string[]>(() => (startKey === null ? [] : [startKey]))
  // The field to focus once the next render has put it on the page.
  const pendingFocus = useRef<string | null>(
    startKey !== null ? `c:${startKey}:${named === 'new' ? 'label' : 'assigned'}` : named === 'cash' ? 'cash' : null,
  )
  const [status, setStatus] = useState(() => {
    const first = slot.draft.costs.find((cost) => cost.key === startKey)
    return choosing && first !== undefined ? `Editing ${nameOfCost(first.label)}.` : ''
  })
  const { draft } = slot

  useEffect(() => {
    const key = pendingFocus.current
    if (key === null) return
    pendingFocus.current = null
    focusField(key)
  })

  const keep = (next: EntryDraftSlot): void => {
    setSlot(next)
    entry.write(next)
  }
  const change = (next: EntryDraft, field?: string | string[]): void => {
    keep({ ...slot, draft: next })
    const cleared = field === undefined ? [] : typeof field === 'string' ? [field] : field
    if (!cleared.some((key) => errors.has(key))) return
    const rest = new Map(errors)
    for (const key of cleared) rest.delete(key)
    setErrors(rest)
    if (rest.size === 0) setSummary('')
  }
  const changeCost = (next: CostDraft, clear: string[]): void => {
    const before = draft.costs.find((c) => c.key === next.key)
    if (choosing && next.key === startKey && before !== undefined && before.assigned !== next.assigned) {
      const name = nameOfCost(next.label)
      setStatus(
        next.assigned === 'unassigned'
          ? `${name} is not assigned to cash or card yet.`
          : `${name} will be paid from ${next.assigned}.`,
      )
    }
    change({ ...draft, costs: draft.costs.map((c) => (c.key === next.key ? next : c)) }, clear)
  }
  const removeCost = (key: string): void => {
    const prefix = `c:${key}:`
    const rest = new Map([...errors].filter(([field]) => !field.startsWith(prefix)))
    keep({ ...slot, draft: { ...draft, costs: draft.costs.filter((c) => c.key !== key) } })
    if (rest.size !== errors.size) {
      setErrors(rest)
      if (rest.size === 0) setSummary('')
    }
    setOpenCost(openCost.filter((other) => other !== key))
    pendingFocus.current = ADD_ID
  }
  const openRow = (key: string): void => {
    setOpenCost([key])
    pendingFocus.current = `c:${key}:label`
  }
  const closeRow = (key: string): void => {
    setOpenCost(openCost.filter((other) => other !== key))
    pendingFocus.current = `c:${key}:change`
  }
  const addCost = (): void => {
    const key = nextCostKey(draft.costs)
    keep({ ...slot, draft: { ...draft, costs: [...draft.costs, newCostDraft(key)] } })
    setOpenCost([key])
    pendingFocus.current = `c:${key}:label`
  }
  const changeWithdrawal = (key: string, patch: Partial<WithdrawalDraft>, field: string): void =>
    change({ ...draft, withdrawals: draft.withdrawals.map((w) => (w.key === key ? { ...w, ...patch } : w)) }, field)
  const changeIncome = (patch: Partial<IncomeDraft>, field: string): void =>
    change({ ...draft, income: draft.income === null ? null : { ...draft.income, ...patch } }, field)

  const plan: PlanWindow | null = isLocalDate(draft.start) ? { start: draft.start, lengthDays: draft.lengthDays } : null
  const asOf = formAsOf(draft, session)
  const asOfValid = isLocalDate(asOf)
  const end = plan === null ? null : planWindow(plan).end
  const cardUsable = draft.card.choice !== 'noCard' && draft.cardAccess === 'available'
  const savedInput = toForecastInput(session)
  const savedDraft = toEntryDraft(session, todayLocal())
  const notCounted =
    session.plan === null || savedInput === null
      ? new Map<string, string>()
      : notCountedLines(session, session.plan, forecast(savedInput).withdrawalsNotApplied)

  const review = (): void => {
    const result = submitEntry(draft, session)
    if (!result.ok) {
      setErrors(new Map(result.errors.map((error) => [error.field, error.message])))
      setSummary(errorSummary(result.errors.length))
      const first = result.errors[0]
      if (first !== undefined) {
        // A cost row that is closed opens first, and focus moves once its field is on the page.
        const owners = result.errors.flatMap((error) => {
          const owner = /^c:([^:]+):/.exec(error.field)?.[1]
          return owner === undefined ? [] : [owner]
        })
        if (owners.length > 0) setOpenCost([...new Set(owners)])
        pendingFocus.current = first.field
      }
      return
    }
    let produced: Session = session
    for (const command of result.commands) {
      const done = dispatch(command)
      if (!done.ok) {
        setSummary('This could not be saved. Check the form and try again.')
        return
      }
      produced = done.session
    }
    // Only the session this Review produced may keep the third choice checked when the form comes back.
    entry.write({ ...slot, unsureFor: draft.unsure ? produced : null })
    navigate('picture')
  }

  const removeWithdrawal = (key: string): void => {
    change({ ...draft, withdrawals: draft.withdrawals.filter((x) => x.key !== key) })
    pendingFocus.current = ADD_WITHDRAWAL_ID
  }
  const addPay = (): void => {
    change({ ...draft, income: NEW_INCOME })
    pendingFocus.current = 'pay:expectedOn'
  }
  const removePay = (): void => {
    change({ ...draft, income: null })
    pendingFocus.current = ADD_PAY_ID
  }

  const addWithdrawal = (): void => {
    const added = slot.added + 1
    const fresh: WithdrawalDraft = {
      id: null,
      key: `new${added}`,
      on: { kind: 'none' },
      cashReceived: BLANK_MONEY,
      fee: BLANK_MONEY,
      reflected: null,
    }
    keep({ ...slot, added, draft: { ...draft, withdrawals: [...draft.withdrawals, fresh] } })
    pendingFocus.current = `w:${fresh.key}:on`
  }

  const setWithdrawalOn = (w: WithdrawalDraft, on: DayDraft): void => {
    change(setWithdrawalDay(draft, session, w.key, on), `w:${w.key}:on`)
  }

  return (
    <>
      <ScreenHeading>Enter money and costs</ScreenHeading>
      <p>{INTRO}</p>
      <AssetsSoFarView card={assetsSoFar(draft, session)} />

      <Section id="plan" heading="Plan dates" line={PLAN_LINE}>
        {draft.planLocked ? (
          <>
            <p>
              {plan === null || end === null ? '' : `Plan: ${dayLabel(plan, plan.start)} to ${dayLabel(plan, end)}`}
            </p>
            <p>These dates are fixed because a sheet was printed with them.</p>
          </>
        ) : (
          <>
            <DateField
              id="start"
              label="Day 1: the day I counted this money"
              value={draft.start}
              onChange={(value) => change(setDraftPlan(draft, value, draft.lengthDays, session), 'start')}
              error={errors.get('start')}
            />
            <StatusChoice
              id="lengthDays"
              legend="How long is this plan?"
              hint={planLengthHint}
              options={[
                { value: '14', label: planLengthWords[14] },
                { value: '21', label: planLengthWords[21] },
                { value: 'unsure', label: planLengthUnsureLabel },
              ]}
              value={draft.unsure ? 'unsure' : String(draft.lengthDays)}
              onChange={(value) =>
                change(
                  chooseDraftLength(
                    draft,
                    draft.start,
                    value === '21' ? '21' : value === 'unsure' ? 'unsure' : '14',
                    session,
                  ),
                  'lengthDays',
                )
              }
              error={errors.get('lengthDays')}
              describedByIds={draft.unsure ? [UNSURE_NOTE_ID] : []}
            />
            {draft.unsure ? <p id={UNSURE_NOTE_ID}>{planLengthUnsureNote}</p> : null}
            {plan === null || end === null ? null : <p>{`Plan end: ${dayLabel(plan, end)}`}</p>}
          </>
        )}
        <TextField
          id="time"
          label="Time I counted it (optional)"
          hint="Printed on your sheet so you know when you counted. It does not change any figure."
          value={draft.time}
          maxLength={20}
          onChange={(value) => change({ ...draft, time: value }, 'time')}
          error={errors.get('time')}
        />
        {plan !== null && asOfValid && asOf !== draft.start ? (
          <p>{`Balances counted on: ${dayLabel(plan, asOf)}`}</p>
        ) : null}
      </Section>

      <Section id="money" heading="Money I have now" line={MONEY_LINE}>
        <MoneyField
          id="cash"
          label="Cash"
          value={draft.cash}
          allowUnknown
          onChange={(value) => change({ ...draft, cash: value }, 'cash')}
          error={errors.get('cash')}
        />
        <MoneyField
          id="card"
          label="Money on my release card"
          value={draft.card}
          allowUnknown
          allowNoCard
          onChange={(value) => change({ ...draft, card: value }, 'card')}
          error={errors.get('card')}
        />
        {draft.card.choice === 'noCard' ? null : (
          <StatusChoice
            id="cardAccess"
            legend="Card access"
            hint="Can the card be used today?"
            options={ACCESS_ORDER.map((value) => ({ value, label: cardAccessWords[value] }))}
            value={draft.cardAccess}
            onChange={(value) => change({ ...draft, cardAccess: pick(ACCESS_ORDER, value) }, 'cardAccess')}
            error={errors.get('cardAccess')}
          />
        )}
      </Section>

      <Section id="withdrawals" heading="Cash I took out of the card">
        <p>A withdrawal moves money from the card to cash. Only the fee is lost.</p>
        {draft.withdrawals.map((w) => {
          const transfer = transferOf(draft, w.key)
          const base = `w:${w.key}`
          return (
            <fieldset key={w.key} className={styles.box}>
              <legend className={styles.boxLegend}>Withdrawal</legend>
              <DayPicker
                id={`${base}:on`}
                label="Day I took the cash out"
                plan={plan}
                from={asOfValid ? asOf : undefined}
                value={w.on}
                onChange={(value) => setWithdrawalOn(w, value)}
                otherDate={{ optionLabel: 'An earlier date', fieldLabel: 'Date I took the cash out' }}
                error={errors.get(`${base}:on`)}
              />
              <MoneyField
                id={`${base}:cashReceived`}
                label="Cash I received"
                value={w.cashReceived}
                allowUnknown={false}
                onChange={(value) => changeWithdrawal(w.key, { cashReceived: value }, `${base}:cashReceived`)}
                error={errors.get(`${base}:cashReceived`)}
              />
              <MoneyField
                id={`${base}:fee`}
                label="Fee"
                value={w.fee}
                allowUnknown
                onChange={(value) => changeWithdrawal(w.key, { fee: value }, `${base}:fee`)}
                error={errors.get(`${base}:fee`)}
              />
              {asksReflected(draft, session, w) ? (
                <StatusChoice
                  id={`${base}:reflected`}
                  legend="Do the balances above already include this withdrawal?"
                  options={[
                    { value: 'yes', label: reflectedWords.yes },
                    { value: 'no', label: reflectedWords.no },
                  ]}
                  value={w.reflected === null ? null : w.reflected ? 'yes' : 'no'}
                  onChange={(value) => changeWithdrawal(w.key, { reflected: value === 'yes' }, `${base}:reflected`)}
                  error={errors.get(`${base}:reflected`)}
                />
              ) : null}
              {transfer === null ? null : transfer.kind === 'included' ? (
                <p>The balances already include this withdrawal. Nothing more is taken off.</p>
              ) : (
                <p>
                  {'After this transfer: cash '}
                  <ProjectedFigure money={transfer.cash} />
                  {', card '}
                  <ProjectedFigure money={transfer.card} />
                  {transfer.fee === null ? '.' : `. Only the ${transfer.fee} fee is lost.`}
                  <ProjectedLines moneys={[transfer.cash, transfer.card]} />
                </p>
              )}
              {w.id !== null && notCounted.has(w.id) && stillSaved(draft, savedDraft, w.key) ? (
                <p>{notCounted.get(w.id)}</p>
              ) : null}
              <button type="button" className={controls.plain} onClick={() => removeWithdrawal(w.key)}>
                Remove this withdrawal
              </button>
            </fieldset>
          )
        })}
        <button type="button" id={ADD_WITHDRAWAL_ID} className={controls.plain} onClick={addWithdrawal}>
          Add a withdrawal
        </button>
      </Section>

      <Section id="pay" heading="Pay I expect">
        <p>Expected pay is written down and not counted. The plan uses only money I have received.</p>
        {draft.income === null ? (
          <button type="button" id={ADD_PAY_ID} className={controls.plain} onClick={addPay}>
            Add pay I expect
          </button>
        ) : (
          <fieldset className={styles.box}>
            <legend className={styles.boxLegend}>Pay I expect</legend>
            <DayPicker
              id="pay:expectedOn"
              label="Day I expect it"
              plan={plan}
              value={draft.income.expectedOn}
              onChange={(value) => changeIncome({ expectedOn: value }, 'pay:expectedOn')}
              otherDate={{ optionLabel: 'Another date', fieldLabel: 'Date I expect it' }}
              unknownLabel="I don't know"
              error={errors.get('pay:expectedOn')}
            />
            <MoneyField
              id="pay:amount"
              label="Amount"
              value={draft.income.amount}
              allowUnknown
              onChange={(value) => changeIncome({ amount: value }, 'pay:amount')}
              error={errors.get('pay:amount')}
            />
            <DayPicker
              id="pay:usableOn"
              label="Day I can use it"
              plan={plan}
              value={draft.income.usableOn}
              onChange={(value) => changeIncome({ usableOn: value }, 'pay:usableOn')}
              otherDate={{ optionLabel: 'Another date', fieldLabel: 'Date I can use it' }}
              unknownLabel="I don't know"
              error={errors.get('pay:usableOn')}
            />
            <StatusChoice
              id="pay:method"
              legend="How it will be paid"
              options={METHOD_ORDER.map((value) => ({ value, label: payMethodWords[value] }))}
              value={draft.income.method}
              onChange={(value) => changeIncome({ method: pick(METHOD_ORDER, value) ?? 'unknown' }, 'pay:method')}
              error={errors.get('pay:method')}
            />
            <StatusChoice
              id="pay:confirmed"
              legend="Has the employer confirmed it?"
              options={TRI_ORDER.map((value) => ({ value, label: triWords[value] }))}
              value={draft.income.confirmed}
              onChange={(value) => changeIncome({ confirmed: pick(TRI_ORDER, value) ?? 'unknown' }, 'pay:confirmed')}
              error={errors.get('pay:confirmed')}
            />
            <button type="button" className={controls.plain} onClick={removePay}>
              Remove expected pay
            </button>
          </fieldset>
        )}
      </Section>

      <Section id="costs" heading="Costs I need to cover" line={COSTS_LINE}>
        <CostsSection
          costs={draft.costs}
          plan={plan}
          errors={errors}
          open={openCost}
          onOpen={openRow}
          onClose={closeRow}
          onChange={changeCost}
          onRemove={removeCost}
          onAdd={addCost}
          cardUsable={cardUsable}
        />
        {choosing ? (
          <>
            <output className={styles.status}>{status}</output>
            <button type="button" className={controls.plain} onClick={review}>
              {BACK_TO_PICTURE}
            </button>
          </>
        ) : null}
      </Section>

      <output className={styles.summary}>{summary}</output>
      <button type="button" className={controls.primary} onClick={review}>
        Review my money picture
      </button>
      <button
        type="button"
        className={controls.plain}
        onClick={() => navigate('sheet', { sheet: { kind: 'blankWeekSheet', ref: null } })}
      >
        Print a blank week sheet
      </button>
    </>
  )
}
