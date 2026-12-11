// src/ui/screens/enter/enter.tsx
// The Enter money and costs screen: plan dates, balances, withdrawals, expected pay and costs.
import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import {
  cardAccessWords,
  dayLabel,
  forecast,
  isLocalDate,
  MAX_INCOMES,
  payRuleWords,
  planWindow,
  reflectedWords,
  toForecastInput,
  type CardAccess,
  type PlanWindow,
} from '../../../packages/domain'
import controls from '../../parts/controls.module.css'
import { DateField } from '../../parts/date-field'
import { DayPicker } from '../../parts/day-picker'
import { Eyebrow } from '../../parts/eyebrow'
import { ENTER_STEP } from '../../parts/eyebrow-words'
import { errorSummaryClass } from '../../parts/field-error'
import { focusField } from '../../parts/focus-field'
import type { DayDraft, MoneyDraft } from '../../parts/field-values'
import { notCountedLines, stillSaved } from '../../parts/not-counted'
import { MoneyField } from '../../parts/money-field'
import { PlanEndField } from '../../parts/plan-end-field'
import { ProjectedFigure, ProjectedLines } from '../../parts/projected-amount'
import { StatusChoice } from '../../parts/status-choice'
import { TextField } from '../../parts/text-field'
import { PAY_NAMED, useEntryDraft, useMemory, type EntryDraftSlot } from '../../shell/memory'
import { helpAttr, type TargetId } from '../../wren/targets'
import { ScreenHeading } from '../../shell/screen-heading'
import { useSession } from '../../shell/session-store'
import { useNavigate } from '../../shell/shell'
import { todayLocal } from '../../shell/today'
import {
  errorSummary,
  asksReflected,
  BANK_HEADING,
  BANK_LINE,
  BANK_NAMES,
  bankCounted,
  bankHolds,
  formAsOf,
  lockedByRequest,
  MONEY_LINE_BANK,
  newCostDraft,
  newCostOnDay,
  newIncomeDraft,
  nextCostKey,
  errorsAfterPayRemoval,
  payField,
  payFieldOf,
  setDraftEnd,
  setDraftPlan,
  setDraftUnsure,
  setWithdrawalDay,
  submitEntry,
  toEntryDraft,
  type CostDraft,
  type EntryDraft,
  type IncomeDraft,
  type PayField,
  type WithdrawalDraft,
} from './entry-form'
import { BankFields } from './bank-section'
import { assetsSoFar } from './assets-so-far'
import { AssetsSoFarView } from './assets-so-far-card'
import { distinctNames } from '../../parts/distinct-names'
import { ADD_ID, CostsSection } from './costs-section'
import { ADD_PAY_ID, PaySection } from './pay-section'
import styles from './enter.module.css'
import surface from '../../parts/surface.module.css'
import { SideGrid } from '../../parts/side-grid'
import { transferOf } from './transfer'

const INTRO = "Add the money I have now and the costs I need to cover. Not sure? Choose I don't know."
const PLAN_LINE = 'Which days the calendar covers.'
const MONEY_LINE = 'Cash and card are kept apart.'
export const COSTS_LINE = 'What must be paid in the plan.'
const BACK_TO_PICTURE = 'Back to my money picture'
const ACCESS_ORDER: CardAccess[] = ['available', 'unavailable', 'unknown']
const ADD_WITHDRAWAL_ID = 'add-withdrawal'
/** The Pay I expect heading, which takes focus when the money picture's button opens Enter at it (ticket 61, stage 3b, U3 A). */
const PAY_ID = 'enter-pay'
const BLANK_MONEY: MoneyDraft = { text: '', choice: 'typed' }

const nameOfCost = (label: string): string => (label.trim() === '' ? 'New cost' : label)

function pick<T extends string>(order: T[], value: string): T | null {
  return order.find((entry) => entry === value) ?? null
}

function Section(props: {
  id: string
  heading: string
  line?: string
  /** The stage number of the redesign mockup, drawn beside the heading of a stage card's first section. */
  num?: string
  /** `item` draws the section as one of the three short items in "Also add": a serif 20 pixel title and a 15 pixel
   *  hint. `group` draws it as a field group of the mockup: its heading in a field label's type, with no rule above it. */
  look?: 'item' | 'group'
  /** The id Wren points at, set on the section (ticket 58). */
  help?: TargetId
  /** The heading can take focus, for "Change or remove expected pay" on the money picture (ticket 61, stage 3b, U3 A). */
  focusHeading?: boolean
  children: ReactNode
}): ReactElement {
  const heading = (
    <h2 id={`enter-${props.id}`} {...(props.focusHeading === true ? { tabIndex: -1 } : {})}>
      {props.heading}
    </h2>
  )
  const line = props.line === undefined ? null : <p className={styles.line}>{props.line}</p>
  return (
    <section
      aria-labelledby={`enter-${props.id}`}
      {...(props.help === undefined ? {} : helpAttr(props.help))}
      className={
        props.look === 'item'
          ? `${styles.section} ${styles.item}`
          : props.look === 'group'
            ? `${styles.section} ${styles.group}`
            : styles.section
      }
    >
      {props.num === undefined ? (
        <>
          {heading}
          {line}
        </>
      ) : (
        <div className={styles.stageHead}>
          <span className={styles.num} aria-hidden="true">
            {props.num}
          </span>
          <div>
            {heading}
            {line}
          </div>
        </div>
      )}
      {props.children}
    </section>
  )
}

/** A stage card of the redesign mockup: the plain card holding one or more sections. */
function Stage(props: { children: ReactNode }): ReactElement {
  return <div className={`${surface.card} ${styles.stage}`}>{props.children}</div>
}

/** The fields "Also add" holds: the time counted, the expected pay and the withdrawals. */
const inFold = (field: string): boolean => field === 'time' || field.startsWith('w:') || payFieldOf(field) !== null

export function Enter(): ReactElement {
  const navigate = useNavigate()
  const { session, dispatch } = useSession()
  const entry = useEntryDraft()
  // "Choose cash or card" names a cost to open. "Add a cost" and "Enter cash" name a place to start.
  const memory = useMemory()
  const [named] = useState(memory.subject.editCost)
  // The day "Add a cost on this day" came from, held for this visit only. It is filled in as the added cost's day.
  const [namedDay] = useState(memory.subject.day)
  const [slot, setSlot] = useState<EntryDraftSlot>(() => {
    const saved = entry.read()
    let base: EntryDraftSlot
    if (saved !== null && saved.session === session) base = saved
    else {
      base = { draft: toEntryDraft(session, todayLocal()), session, added: 0 }
    }
    if (named !== 'new') return base
    const key = nextCostKey(base.draft.costs)
    return { ...base, draft: { ...base.draft, costs: [...base.draft.costs, newCostOnDay(base.draft, key, namedDay)] } }
  })
  const [errors, setErrors] = useState<Map<string, string>>(() => new Map())
  const [summary, setSummary] = useState('')
  // The cost row this visit opens: the one named, or the new one that "Add a cost" made.
  const [startKey] = useState<string | null>(() => {
    if (named === 'new') return slot.draft.costs.at(-1)?.key ?? null
    return named !== null && slot.draft.costs.some((cost) => cost.key === named) ? named : null
  })
  const choosing = startKey !== null && named !== 'new'
  // The cost that "Add a cost" made and that is still open is drawn as the dashed box alone, with its quick names.
  const [adding, setAdding] = useState<string | null>(() => (named === 'new' ? startKey : null))
  const [openCost, setOpenCost] = useState<string[]>(() => (startKey === null ? [] : [startKey]))
  // The field to focus once the next render has put it on the page.
  const pendingFocus = useRef<string | null>(
    startKey !== null
      ? `c:${startKey}:${named === 'new' ? 'label' : 'assigned'}`
      : named === 'cash'
        ? 'cash'
        : named === PAY_NAMED
          ? PAY_ID
          : null,
  )
  const [status, setStatus] = useState(() => {
    const first = slot.draft.costs.find((cost) => cost.key === startKey)
    return choosing && first !== undefined ? `Editing ${nameOfCost(first.label)}.` : ''
  })
  const { draft } = slot
  // "Also add" opens on arrival when it holds an answer, and on Review when a field in it has an error. Otherwise
  // it is closed until the person opens it, and it stays as they leave it.
  const [noteOpen, setNoteOpen] = useState(
    () =>
      named === PAY_NAMED ||
      slot.draft.time.trim() !== '' ||
      slot.draft.incomes.length > 0 ||
      slot.draft.withdrawals.length > 0,
  )

  useEffect(() => {
    const key = pendingFocus.current
    if (key === null) return
    pendingFocus.current = null
    focusField(key)
    // The shell scrolls a screen to its top after a field has taken focus, so the part a button named is brought into view after that.
    if (key === PAY_ID) setTimeout(() => document.getElementById(key)?.scrollIntoView({ block: 'start' }), 0)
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
    if (adding === key) setAdding(null)
    pendingFocus.current = ADD_ID
  }
  const openRow = (key: string): void => {
    setAdding(null)
    setOpenCost([key])
    pendingFocus.current = `c:${key}:label`
  }
  const closeRow = (key: string): void => {
    if (adding === key) setAdding(null)
    setOpenCost(openCost.filter((other) => other !== key))
    pendingFocus.current = `c:${key}:change`
  }
  const addCost = (): void => {
    const key = nextCostKey(draft.costs)
    keep({ ...slot, draft: { ...draft, costs: [...draft.costs, newCostDraft(key)] } })
    setAdding(key)
    setOpenCost([key])
    pendingFocus.current = `c:${key}:label`
  }
  const changeWithdrawal = (key: string, patch: Partial<WithdrawalDraft>, field: string): void =>
    change({ ...draft, withdrawals: draft.withdrawals.map((w) => (w.key === key ? { ...w, ...patch } : w)) }, field)
  const changeIncome = (index: number, patch: Partial<IncomeDraft>, name: PayField): void =>
    change(
      { ...draft, incomes: draft.incomes.map((income, at) => (at === index ? { ...income, ...patch } : income)) },
      payField(index, name),
    )

  const plan: PlanWindow | null = isLocalDate(draft.start) ? { start: draft.start, lengthDays: draft.lengthDays } : null
  const asOf = formAsOf(draft, session)
  const asOfValid = isLocalDate(asOf)
  const end = plan === null ? null : planWindow(plan).end
  const cardUsable = draft.card.choice !== 'noCard' && draft.cardAccess === 'available'
  const savedInput = toForecastInput(session)
  const locked = lockedByRequest(session)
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
      if (result.errors.some((error) => inFold(error.field))) setNoteOpen(true)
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
    for (const command of result.commands) {
      const done = dispatch(command)
      if (!done.ok) {
        setSummary('This did not work. Check the form and try again.')
        return
      }
    }
    navigate('picture')
  }

  const removeWithdrawal = (key: string): void => {
    change({ ...draft, withdrawals: draft.withdrawals.filter((x) => x.key !== key) })
    pendingFocus.current = ADD_WITHDRAWAL_ID
  }
  const addPay = (): void => {
    if (draft.incomes.length >= MAX_INCOMES) return
    change({ ...draft, incomes: [...draft.incomes, newIncomeDraft()] })
    pendingFocus.current = payField(draft.incomes.length, 'source')
  }
  const removePay = (index: number): void => {
    keep({ ...slot, draft: { ...draft, incomes: draft.incomes.filter((_, at) => at !== index) } })
    if (errors.size > 0) {
      const rest = errorsAfterPayRemoval(errors, index)
      setErrors(rest)
      if (rest.size === 0) setSummary('')
    }
    pendingFocus.current = ADD_PAY_ID
  }

  const boxNames = distinctNames(draft.withdrawals.map(() => 'Withdrawal'))
  const removeNames = distinctNames(draft.withdrawals.map(() => 'Remove this withdrawal'))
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

  const time = (
    <div className={`${styles.item} ${styles.timeItem}`}>
      <TextField
        id="time"
        label="Time I counted it (optional)"
        hint="Printed on your sheet so you know when you counted. It does not change any figure."
        value={draft.time}
        maxLength={20}
        onChange={(value) => change({ ...draft, time: value }, 'time')}
        error={errors.get('time')}
      />
    </div>
  )

  const withdrawals = (
    <Section id="withdrawals" heading="Cash I took out of the card" look="item" help="enter-withdrawals">
      <p className={styles.itemHint}>A withdrawal moves money from the card to cash. Only the fee is lost.</p>
      {draft.withdrawals.map((w, index) => {
        const transfer = transferOf(draft, w.key)
        const base = `w:${w.key}`
        const boxName = boxNames[index]
        const removeName = removeNames[index]
        return (
          <fieldset key={w.key} className={surface.box} aria-label={boxName === 'Withdrawal' ? undefined : boxName}>
            <legend className={surface.boxLegend}>Withdrawal</legend>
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
              look="stage"
              onChange={(value) => changeWithdrawal(w.key, { cashReceived: value }, `${base}:cashReceived`)}
              error={errors.get(`${base}:cashReceived`)}
            />
            <MoneyField
              id={`${base}:fee`}
              label="Fee"
              value={w.fee}
              allowUnknown
              look="stage"
              onChange={(value) => changeWithdrawal(w.key, { fee: value }, `${base}:fee`)}
              error={errors.get(`${base}:fee`)}
            />
            {asksReflected(draft, session, w) ? (
              <StatusChoice
                id={`${base}:reflected`}
                legend="Do my cash and card amounts above already include this withdrawal?"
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
            <button
              type="button"
              className={controls.plain}
              aria-label={removeName === 'Remove this withdrawal' ? undefined : removeName}
              onClick={() => removeWithdrawal(w.key)}
            >
              Remove this withdrawal
            </button>
          </fieldset>
        )
      })}
      <button type="button" id={ADD_WITHDRAWAL_ID} className={controls.plain} onClick={addWithdrawal}>
        Add a withdrawal
      </button>
    </Section>
  )

  const form = (
    <>
      <Stage>
        <Section id="plan" heading="Plan dates" line={PLAN_LINE} num="1">
          {draft.planLocked ? (
            <>
              <p {...helpAttr('enter-plan-end')}>
                {plan === null || end === null ? '' : `Plan: ${dayLabel(plan, plan.start)} to ${dayLabel(plan, end)}`}
              </p>
              <p>These dates are fixed because a sheet was printed with them.</p>
            </>
          ) : (
            <>
              <DateField
                id="start"
                label="Day 1: the day I counted this money"
                help="enter-day1"
                helpMark={{ entryId: 'W13', term: 'Day 1' }}
                value={draft.start}
                onChange={(value) => change(setDraftPlan(draft, value, draft.lengthDays, session), 'start')}
                error={errors.get('start')}
              />
              <PlanEndField
                id="end"
                start={draft.start}
                end={draft.end}
                unsure={draft.unsure}
                onEnd={(value) => change(setDraftEnd(draft, value), ['end', 'end-unsure'])}
                onUnsure={(on) => change(setDraftUnsure(draft, on), ['end', 'end-unsure'])}
                error={errors.get('end')}
                unsureError={errors.get('end-unsure')}
                level
                help={{ end: 'enter-plan-end', unsure: 'enter-plan-unsure' }}
                helpMark={{ entryId: 'W18', term: 'plan end' }}
              />
              {plan === null || end === null ? null : (
                <p className={styles.softLine}>{`Plan end: ${dayLabel(plan, end)}`}</p>
              )}
            </>
          )}
          {plan !== null && asOfValid && asOf !== draft.start ? (
            <p className={styles.softLine}>{`Balances counted on: ${dayLabel(plan, asOf)}`}</p>
          ) : null}
        </Section>
      </Stage>

      <Stage>
        <Section
          id="money"
          heading="Money I have now"
          line={BANK_NAMES.some((name) => bankHolds(draft.bank[name])) ? MONEY_LINE_BANK : MONEY_LINE}
          num="2"
          help="enter-money"
        >
          <MoneyField
            id="cash"
            label="Cash"
            value={draft.cash}
            allowUnknown
            look="stage"
            onChange={(value) => change({ ...draft, cash: value }, 'cash')}
            error={errors.get('cash')}
          />
          <MoneyField
            id="card"
            label="Money on my release card"
            value={draft.card}
            allowUnknown
            allowNoCard
            look="stage"
            onChange={(value) => change({ ...draft, card: value }, 'card')}
            error={errors.get('card')}
          />
          {draft.card.choice === 'noCard' ? null : (
            <StatusChoice
              id="cardAccess"
              legend="Card access"
              help="enter-card-access"
              helpMark={{ entryId: 'W21', term: 'card access' }}
              hint="Can the card be used today?"
              options={ACCESS_ORDER.map((value) => ({ value, label: cardAccessWords[value] }))}
              value={draft.cardAccess}
              look="segments"
              onChange={(value) => change({ ...draft, cardAccess: pick(ACCESS_ORDER, value) }, 'cardAccess')}
              error={errors.get('cardAccess')}
            />
          )}
        </Section>

        <Section id="bank" heading={BANK_HEADING} line={BANK_LINE} look="group" help="enter-bank">
          <BankFields
            bank={draft.bank}
            errors={errors}
            look="stage"
            onChange={(bank, field) => change({ ...draft, bank }, field)}
          />
        </Section>

        <details className={styles.fold} open={noteOpen} onToggle={(event) => setNoteOpen(event.currentTarget.open)}>
          <summary className={styles.foldSummary}>
            <span>
              Also add <small>(optional)</small>: time I counted, pay I expect, cash I took out
            </span>
          </summary>
          <div className={styles.foldBody}>
            {time}
            <Section id="pay" heading="Pay I expect" look="item" help="enter-pay" focusHeading>
              <div className={styles.itemHint}>
                <p>{payRuleWords.lead}</p>
                <ul className={styles.ruleList}>
                  {payRuleWords.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <p>The money I have now counts only what I have received.</p>
              </div>
              <PaySection
                incomes={draft.incomes}
                plan={plan}
                errors={errors}
                onAdd={addPay}
                onRemove={removePay}
                onChange={changeIncome}
                look="stage"
              />
            </Section>
            {withdrawals}
          </div>
        </details>
      </Stage>

      <Stage>
        <Section id="costs" heading="Costs I need to cover" line={COSTS_LINE} num="3">
          <output className={`${styles.summary} ${errorSummaryClass}`}>{summary}</output>
          {draft.costs.length === 0 ? <p className={styles.softLine}>No costs listed yet.</p> : null}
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
            adding={adding}
            cardUsable={cardUsable}
            bankCounted={bankCounted(draft.bank)}
            locked={locked}
            onOpenRequest={(costId) =>
              navigate(locked.get(costId) === 'hardship' ? 'card-bill' : 'request', { costId })
            }
            look="stage"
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
      </Stage>

      <div className={styles.actions}>
        <button type="button" className={`${controls.primary} ${styles.review}`} onClick={review}>
          Review my money picture
        </button>
        <button
          type="button"
          className={controls.plain}
          onClick={() => navigate('sheet', { sheet: { kind: 'blankWeekSheet', ref: null } })}
        >
          Print a blank week sheet
        </button>
      </div>
    </>
  )

  return (
    <>
      <Eyebrow step={ENTER_STEP} />
      <ScreenHeading>Enter money and costs</ScreenHeading>
      <p className={styles.intro}>{INTRO}</p>
      <SideGrid side={<AssetsSoFarView card={assetsSoFar(draft, session)} />} rest={form} />
    </>
  )
}
