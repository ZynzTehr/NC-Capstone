// src/ui/screens/enter/enter.tsx
// Third-build "My Spending Plan" checklist entry spread (frames 18-entry, 19-income, 20-income-dates).
// Left 53% cream paper checklist + in-place editors; right 47% table.webp Lightroom with angled serrated live receipt and pencil.
// Unchecking a section hides its prompt without dropping entered data. All validation and commands route through entry-form.ts.
import { useEffect, useRef, useState, type ReactElement } from 'react'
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
import { GuideArt } from '../../guide/guide-art'
import { useGuideChrome } from '../../guide/guide-chrome'
import { GuideHeader } from '../../guide/guide-header'
import { GuideIcon } from '../../guide/guide-icons'
import spread from '../../guide/guide-spread.module.css'
import { Lightroom, MaterialBackdrop } from '../../guide/lightroom'
import { TopicObject } from '../../guide/topic-object'
import controls from '../../parts/controls.module.css'
import { DateField } from '../../parts/date-field'
import { DayPicker } from '../../parts/day-picker'
import { distinctNames } from '../../parts/distinct-names'
import { Eyebrow } from '../../parts/eyebrow'
import { errorSummaryClass } from '../../parts/field-error'
import type { DayDraft, MoneyDraft } from '../../parts/field-values'
import { useFlash } from '../../parts/flash'
import { focusField } from '../../parts/focus-field'
import { MoneyField } from '../../parts/money-field'
import { notCountedLines, stillSaved } from '../../parts/not-counted'
import { PlanEndField } from '../../parts/plan-end-field'
import { ProjectedFigure, ProjectedLines } from '../../parts/projected-amount'
import { StatusChoice } from '../../parts/status-choice'
import surface from '../../parts/surface.module.css'
import { TextField } from '../../parts/text-field'
import { PAY_NAMED, useEntryDraft, useMemory, useWrenHolder, type EntryDraftSlot } from '../../shell/memory'
import { ScreenHeading } from '../../shell/screen-heading'
import { useSession } from '../../shell/session-store'
import { useNavigate } from '../../shell/shell'
import { todayLocal } from '../../shell/today'
import { helpAttr, type TargetId } from '../../wren/targets'
import { shortDate } from '../money/spending-plan-model'
import { AddPayDialog } from './add-pay-dialog'
import { assetsSummary } from './assets-so-far'
import { ADD_ID, CostsSection } from './costs-section'
import styles from './enter.module.css'
import {
  asksReflected,
  bankCounted,
  bankHolds,
  errorSummary,
  errorsAfterPayRemoval,
  formAsOf,
  lockedByRequest,
  newCostDraft,
  newCostOnDay,
  newIncomeDraft,
  nextCostKey,
  payField,
  payFieldOf,
  setDraftEnd,
  setDraftPlan,
  setDraftUnsure,
  setWithdrawalDay,
  submitEntry,
  toEntryDraft,
  type BankName,
  type CostDraft,
  type EntryDraft,
  type IncomeDraft,
  type PayField,
  type WithdrawalDraft,
} from './entry-form'
import { ADD_PAY_ID, PaySection } from './pay-section'
import { transferOf } from './transfer'

export const COSTS_LINE = 'What must be paid in the plan.'
const ACCESS_ORDER: CardAccess[] = ['available', 'unavailable', 'unknown']
const ADD_WITHDRAWAL_ID = 'add-withdrawal'
const PAY_ID = 'enter-pay'
const BLANK_MONEY: MoneyDraft = { text: '', choice: 'typed' }

const nameOfCost = (label: string): string => (label.trim() === '' ? 'New cost' : label)

function pick<T extends string>(order: T[], value: string): T | null {
  return order.find((entry) => entry === value) ?? null
}

function hasMoneyValue(money: MoneyDraft): boolean {
  return money.choice !== 'typed' || money.text.trim() !== ''
}

const inFold = (field: string): boolean => field === 'time' || field.startsWith('w:') || payFieldOf(field) !== null

function CheckRow(props: {
  id: string
  checked: boolean
  label: string
  labelSuffix?: string
  hint?: string
  hasData?: boolean
  help?: TargetId
  onToggle: () => void
}): ReactElement {
  const { id, checked, label, labelSuffix, hint, hasData = false, help, onToggle } = props
  const hasHint = hint !== undefined || (!checked && hasData)
  const rowClasses = [styles.checkRow, checked ? styles.checkRowOn : '', hasHint ? styles.checkRowWithHint : '']
    .filter(Boolean)
    .join(' ')
  return (
    <label htmlFor={id} className={rowClasses} {...(help === undefined ? {} : helpAttr(help))}>
      <input id={id} type="checkbox" checked={checked} className={styles.srCheck} onChange={onToggle} />
      <span className={checked ? `${styles.checkBox} ${styles.checkBoxOn}` : styles.checkBox} aria-hidden="true">
        {checked ? <GuideIcon name="check" size={14} /> : null}
      </span>
      <span className={styles.checkLabel}>
        {label}
        {labelSuffix === undefined ? null : <span className={styles.accountWord}>{labelSuffix}</span>}
      </span>
      {hint === undefined ? (
        !checked && hasData ? (
          <span className={styles.keptTag}>Kept</span>
        ) : null
      ) : (
        <span className={styles.checkHint}>{!checked && hasData ? `${hint} · Kept` : hint}</span>
      )}
    </label>
  )
}

export function Enter(): ReactElement {
  const navigate = useNavigate()
  const { session, dispatch } = useSession()
  const entry = useEntryDraft()
  const memory = useMemory()
  const wrenHolder = useWrenHolder()
  const chrome = useGuideChrome()

  const [named] = useState(memory.subject.editCost)
  const [namedDay] = useState(memory.subject.day)
  const [slot, setSlot] = useState<EntryDraftSlot>(() => {
    const saved = entry.read()
    let base: EntryDraftSlot
    if (saved !== null && saved.session === session) base = saved
    else base = { draft: toEntryDraft(session, todayLocal()), session, added: 0 }
    if (named !== 'new') return base
    const key = nextCostKey(base.draft.costs)
    return { ...base, draft: { ...base.draft, costs: [...base.draft.costs, newCostOnDay(base.draft, key, namedDay)] } }
  })
  const [errors, setErrors] = useState<Map<string, string>>(() => new Map())
  const [summary, setSummary] = useState('')
  const [startKey] = useState<string | null>(() => {
    if (named === 'new') return slot.draft.costs.at(-1)?.key ?? null
    return named !== null && slot.draft.costs.some((cost) => cost.key === named) ? named : null
  })
  const choosing = startKey !== null && named !== 'new'
  const [adding, setAdding] = useState<string | null>(() => (named === 'new' ? startKey : null))
  const [openCost, setOpenCost] = useState<string[]>(() => (startKey === null ? [] : [startKey]))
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

  // Which checklist categories are currently expanded. Unchecking hides prompts without dropping entered draft values.
  const [showCash, setShowCash] = useState(() => named === 'cash' || hasMoneyValue(draft.cash))
  const [showCard, setShowCard] = useState(() => draft.card.choice !== 'noCard' && hasMoneyValue(draft.card))
  const [showChecking, setShowChecking] = useState(() => bankHolds(draft.bank.checking))
  const [showSavings, setShowSavings] = useState(() => bankHolds(draft.bank.savings))
  const [showPay, setShowPay] = useState(() => named === PAY_NAMED || draft.incomes.length > 0)
  const [showDaily, setShowDaily] = useState(() => draft.costs.some((c) => c.when === 'daily'))
  const [showBills, setShowBills] = useState(
    () => startKey !== null || draft.costs.some((c) => c.when !== 'daily' && c.kind !== 'currentCardMinimum'),
  )
  const [showCardBill, setShowCardBill] = useState(() => draft.costs.some((c) => c.kind === 'currentCardMinimum'))
  const [addPayOpen, setAddPayOpen] = useState(false)
  const [tallyInfoOpen, setTallyInfoOpen] = useState(false)
  const [datesOpen, setDatesOpen] = useState(() => session.plan !== null || draft.planLocked)
  const [noteOpen, setNoteOpen] = useState(
    () => draft.time.trim() !== '' || draft.withdrawals.length > 0 || named === PAY_NAMED,
  )

  useEffect(() => {
    const key = pendingFocus.current
    if (key === null) return
    pendingFocus.current = null
    focusField(key)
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
  const changeBank = (name: BankName, patch: Partial<EntryDraft['bank'][BankName]>, field: string): void => {
    change({ ...draft, bank: { ...draft.bank, [name]: { ...draft.bank[name], ...patch } } }, field)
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
  const addCost = (preset?: 'daily' | 'cardMinimum'): void => {
    const key = nextCostKey(draft.costs)
    const fresh = newCostDraft(key)
    const filled: CostDraft =
      preset === 'daily'
        ? {
            ...fresh,
            label: 'Daily costs',
            when: 'daily',
            first: isLocalDate(draft.start) ? { kind: 'day', date: draft.start } : { kind: 'none' },
            last: { kind: 'planEnd' },
            permitted: 'either',
            kind: 'everyday',
          }
        : preset === 'cardMinimum'
          ? {
              ...fresh,
              label: 'Credit card minimum',
              when: 'once',
              permitted: 'either',
              kind: 'currentCardMinimum',
              issuer: 'original',
            }
          : fresh
    keep({ ...slot, draft: { ...draft, costs: [...draft.costs, filled] } })
    setAdding(key)
    setOpenCost([key])
    setShowBills(true)
    pendingFocus.current = preset === undefined ? `c:${key}:label` : `c:${key}:amount`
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
    // If card is not checked and nothing was entered for card, treat it cleanly as noCard so Cash-only plans work seamlessly.
    const effectiveDraft: EntryDraft =
      !showCard && !hasMoneyValue(draft.card) ? { ...draft, card: { text: '', choice: 'noCard' } } : draft
    const result = submitEntry(effectiveDraft, session)
    if (!result.ok) {
      setErrors(new Map(result.errors.map((error) => [error.field, error.message])))
      setSummary(errorSummary(result.errors.length))
      // Reveal any hidden section holding a validation error so focus lands visibly.
      for (const err of result.errors) {
        if (err.field === 'start' || err.field === 'end' || err.field === 'end-unsure') setDatesOpen(true)
        if (err.field === 'cash') setShowCash(true)
        if (err.field === 'card' || err.field === 'cardAccess') setShowCard(true)
        if (err.field.startsWith('bank:checking')) setShowChecking(true)
        if (err.field.startsWith('bank:savings')) setShowSavings(true)
        if (payFieldOf(err.field) !== null) setShowPay(true)
        if (err.field.startsWith('c:')) setShowBills(true)
        if (inFold(err.field)) setNoteOpen(true)
      }
      const first = result.errors[0]
      if (first !== undefined) {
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
    entry.drop()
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

  const tally = assetsSummary(
    !showCard && !hasMoneyValue(draft.card) ? { ...draft, card: { text: '', choice: 'noCard' } } : draft,
    session,
  )
  const hasNoMoney =
    !hasMoneyValue(draft.cash) &&
    (!showCard || !hasMoneyValue(draft.card)) &&
    !bankHolds(draft.bank.checking) &&
    !bankHolds(draft.bank.savings) &&
    draft.costs.length === 0
  const usableFigure = tally.usable === null ? 'Not entered' : tally.usable.figure
  const usableFlash = useFlash(usableFigure)
  const hasAnyExpensesOpen = showDaily || showBills || showCardBill || draft.costs.length > 0
  const hasExistingPlan = session.snapshot !== null && session.plan !== null

  return (
    <div className={spread.spread}>
      <div className={spread.paperLayer} aria-hidden="true">
        <MaterialBackdrop tone="paper" />
      </div>

      <div className={`${spread.headerCell} ${styles.entryHeaderCell}`}>
        <div className={styles.mobileBanner} aria-hidden="true">
          <Lightroom scene="table" focal="top" scrim="default" wasTable />
          <span className={styles.mobileBannerScrim} />
        </div>
        <GuideHeader variant="paper" askSlotRef={chrome.setAskSlot} showWrenSlot={chrome.showWren} />
      </div>

      <main id="main" className={`${spread.mainCell} ${styles.entryMainCell}`}>
        <div className={`${spread.subBar} ${styles.entrySubBar}`}>
          <button type="button" className={spread.backLink} onClick={() => navigate('start')}>
            <GuideIcon name="prev" size={16} />
            <span>All topics</span>
          </button>
          <button type="button" className={spread.backLink} onClick={chrome.openSaveOptions}>
            <GuideIcon name="save" size={16} />
            <span>Save options</span>
            <GuideIcon name="caret" size={14} />
          </button>
        </div>

        <Eyebrow />

        <div className={spread.chapterTag}>
          <TopicObject id="money" size="tag" />
          <span className={spread.chapterLabel}>Plan my money</span>
        </div>

        <ScreenHeading className={`${spread.headline} ${styles.entryHeadline}`}>
          My spending <em className={spread.headlineAccent}>plan.</em>
        </ScreenHeading>

        <p className={`${spread.lede} ${styles.entryLede}`}>
          Check what you have. If you don’t know a balance, choose “Not sure.” Enter 0 only if you know it’s zero.
        </p>

        <output className={`${styles.summary} ${errorSummaryClass}`}>{summary}</output>

        <section className={styles.checkGroup} aria-labelledby="group-now" {...helpAttr('enter-money')}>
          <h2 id="group-now" className={styles.groupKicker}>
            Money I have now
          </h2>
          <div className={styles.twoCol}>
            <CheckRow
              id="chk-cash"
              checked={showCash}
              label="Cash"
              hasData={hasMoneyValue(draft.cash)}
              onToggle={() => setShowCash((now) => !now)}
            />
            <CheckRow
              id="chk-card"
              checked={showCard}
              label="Release card"
              hasData={draft.card.choice !== 'noCard' && hasMoneyValue(draft.card)}
              onToggle={() => {
                if (!showCard && draft.card.choice === 'noCard') {
                  change({ ...draft, card: BLANK_MONEY }, 'card')
                }
                setShowCard((now) => !now)
              }}
            />
          </div>

          {showCash ? (
            <div className={styles.revealBox}>
              <MoneyField
                id="cash"
                label="Cash"
                value={draft.cash}
                allowUnknown
                look="stage"
                onChange={(value) => change({ ...draft, cash: value }, 'cash')}
                error={errors.get('cash')}
              />
            </div>
          ) : null}

          {showCard ? (
            <div className={styles.revealBox}>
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
            </div>
          ) : null}

          <div className={styles.twoCol}>
            <CheckRow
              id="chk-checking"
              checked={showChecking}
              label="Checking"
              labelSuffix=" account"
              hasData={bankHolds(draft.bank.checking)}
              help="enter-bank"
              onToggle={() => setShowChecking((now) => !now)}
            />
            <CheckRow
              id="chk-savings"
              checked={showSavings}
              label="Savings"
              labelSuffix=" account"
              hasData={bankHolds(draft.bank.savings)}
              onToggle={() => setShowSavings((now) => !now)}
            />
          </div>

          {(['checking', 'savings'] as const).map((kind) => {
            const visible = kind === 'checking' ? showChecking : showSavings
            if (!visible) return null
            const label = kind === 'checking' ? 'Checking account' : 'Savings account'
            const id = `bank:${kind}:amount`
            return (
              <div key={kind} className={styles.revealBox}>
                <MoneyField
                  id={id}
                  label={label}
                  value={draft.bank[kind].amount}
                  allowUnknown
                  look="stage"
                  onChange={(amount) => changeBank(kind, { amount }, id)}
                  error={errors.get(id)}
                />
                <label className={styles.countToggle}>
                  <input
                    type="checkbox"
                    checked={draft.bank[kind].counted}
                    onChange={(event) => changeBank(kind, { counted: event.target.checked }, id)}
                  />
                  <span>Count this {kind} balance toward my plan</span>
                </label>
              </div>
            )
          })}
        </section>

        <section className={styles.checkGroup} aria-labelledby="group-in">
          <h2 id="group-in" className={styles.groupKicker}>
            Money coming in
          </h2>
          <CheckRow
            id="chk-pay"
            checked={showPay}
            label="Expected pay"
            hint="Paychecks or benefits"
            hasData={draft.incomes.length > 0}
            onToggle={() => setShowPay((now) => !now)}
          />
          {showPay ? (
            <div id={PAY_ID} tabIndex={-1} className={styles.revealBox} {...helpAttr('enter-pay')}>
              <div className={styles.payHead}>
                <p className={styles.smallNote}>{payRuleWords.lead}</p>
                {draft.incomes.length < MAX_INCOMES ? (
                  <button
                    type="button"
                    id={draft.incomes.length === 0 ? ADD_PAY_ID : undefined}
                    className={styles.addBtn}
                    onClick={() => setAddPayOpen(true)}
                  >
                    + Add expected pay
                  </button>
                ) : null}
              </div>
              {draft.incomes.length > 0 ? (
                <PaySection
                  incomes={draft.incomes}
                  plan={plan}
                  errors={errors}
                  onAdd={addPay}
                  onRemove={removePay}
                  onChange={changeIncome}
                  look="stage"
                />
              ) : null}
            </div>
          ) : null}
        </section>

        <section className={styles.checkGroup} aria-labelledby="group-out">
          <h2 id="group-out" className={styles.groupKicker}>
            Expenses
          </h2>
          <CheckRow
            id="chk-daily"
            checked={showDaily}
            label="Daily costs"
            hint="Meals, rides"
            hasData={draft.costs.some((c) => c.when === 'daily')}
            onToggle={() => {
              if (!showDaily && !draft.costs.some((c) => c.when === 'daily')) addCost('daily')
              setShowDaily((now) => !now)
            }}
          />
          <CheckRow
            id="chk-bills"
            checked={showBills}
            label="Bills & other expenses"
            hint="Rent, phone, one-time costs"
            hasData={draft.costs.some((c) => c.when !== 'daily' && c.kind !== 'currentCardMinimum')}
            help={hasAnyExpensesOpen ? undefined : 'enter-add-cost'}
            onToggle={() => setShowBills((now) => !now)}
          />
          <CheckRow
            id="chk-card-bill"
            checked={showCardBill}
            label="Credit card minimum"
            hasData={draft.costs.some((c) => c.kind === 'currentCardMinimum')}
            onToggle={() => {
              if (!showCardBill && !draft.costs.some((c) => c.kind === 'currentCardMinimum')) addCost('cardMinimum')
              setShowCardBill((now) => !now)
            }}
          />

          {hasAnyExpensesOpen ? (
            <div className={styles.revealBox}>
              <CostsSection
                costs={draft.costs}
                plan={plan}
                errors={errors}
                open={openCost}
                onOpen={openRow}
                onClose={closeRow}
                onChange={changeCost}
                onRemove={removeCost}
                onAdd={() => addCost()}
                adding={adding}
                cardUsable={cardUsable}
                bankCounted={bankCounted(draft.bank)}
                locked={locked}
                onOpenRequest={(costId) => navigate('card-bill', { costId })}
                look="stage"
              />
              {choosing ? <output className={styles.status}>{status}</output> : null}
            </div>
          ) : null}
        </section>

        <details className={styles.fold} open={datesOpen} onToggle={(event) => setDatesOpen(event.currentTarget.open)}>
          <summary className={styles.foldSummary} {...(!datesOpen && !draft.unsure ? helpAttr('enter-plan-end') : {})}>
            <span {...(!datesOpen ? helpAttr('enter-day1') : {})}>
              Plan dates ·{' '}
              {plan !== null && end !== null
                ? `${shortDate(plan.start)} – ${shortDate(end)} (${plan.lengthDays} days)`
                : 'Choose dates'}
            </span>
            <GuideIcon name="caret" size={16} />
          </summary>
          <div className={styles.foldBody}>
            {draft.planLocked ? (
              <>
                <p {...(datesOpen ? helpAttr('enter-plan-end') : {})}>
                  {plan === null || end === null ? '' : `Plan: ${dayLabel(plan, plan.start)} to ${dayLabel(plan, end)}`}
                </p>
                <p className={styles.smallNote}>These dates are fixed because a sheet was printed with them.</p>
              </>
            ) : (
              <>
                <DateField
                  id="start"
                  label="Day 1: the day I counted this money"
                  help={datesOpen ? 'enter-day1' : undefined}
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
                  help={datesOpen ? { end: 'enter-plan-end', unsure: 'enter-plan-unsure' } : undefined}
                  helpMark={{ entryId: 'W18', term: 'plan end' }}
                />
                {plan === null || end === null ? null : (
                  <p className={styles.smallNote}>{`Plan end: ${dayLabel(plan, end)}`}</p>
                )}
              </>
            )}
          </div>
        </details>

        <details className={styles.fold} open={noteOpen} onToggle={(event) => setNoteOpen(event.currentTarget.open)}>
          <summary className={styles.foldSummary}>
            <span>
              Also add <small>(optional)</small>: time I counted, pay I expect, cash I took out
            </span>
            <GuideIcon name="caret" size={16} />
          </summary>
          <div className={styles.foldBody}>
            <TextField
              id="time"
              label="Time I counted it (optional)"
              hint="Printed on your sheet so you know when you counted. It does not change any figure."
              value={draft.time}
              maxLength={20}
              onChange={(value) => change({ ...draft, time: value }, 'time')}
              error={errors.get('time')}
            />

            <div className={styles.withdrawals} {...helpAttr('enter-withdrawals')}>
              <h3 className={styles.subHeading}>Cash I took out of the card</h3>
              <p className={styles.smallNote}>A withdrawal moves money from the card to cash. Only the fee is lost.</p>
              {draft.withdrawals.map((w, index) => {
                const transfer = transferOf(draft, w.key)
                const base = `w:${w.key}`
                const boxName = boxNames[index]
                const removeName = removeNames[index]
                return (
                  <fieldset
                    key={w.key}
                    className={surface.box}
                    aria-label={boxName === 'Withdrawal' ? undefined : boxName}
                  >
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
                        onChange={(value) =>
                          changeWithdrawal(w.key, { reflected: value === 'yes' }, `${base}:reflected`)
                        }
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
            </div>
          </div>
        </details>

        <div className={spread.actions}>
          <button type="button" className={spread.primary} onClick={review}>
            <span>See my spending plan</span>
            <GuideIcon name="next" size={18} />
          </button>
          {hasExistingPlan ? (
            <button
              type="button"
              className={spread.linkBtn}
              onClick={() => {
                entry.drop()
                navigate('picture')
              }}
            >
              Cancel
            </button>
          ) : (
            <button
              type="button"
              className={spread.linkBtn}
              onClick={() => navigate('sheet', { sheet: { kind: 'blankWeekSheet', ref: null } })}
            >
              Blank worksheet
            </button>
          )}
        </div>
      </main>

      <aside
        className={`${spread.sceneCell} ${styles.deskCell}`}
        aria-label="Live available money tally"
        data-side-column=""
      >
        <Lightroom scene="table" scrim="portrait" playLight wasTable />
        <div className={styles.tallyBoard} data-scene-table="">
          <div className={styles.receiptCard} {...helpAttr('enter-assets')}>
            <MaterialBackdrop tone="receipt" />
            <div className={styles.receiptInner}>
              <div className={styles.receiptHead}>
                <span className={styles.receiptDate}>
                  Available on {asOfValid ? shortDate(asOf) : shortDate(todayLocal())}
                </span>
                <button
                  type="button"
                  className={styles.receiptWhy}
                  aria-expanded={tallyInfoOpen}
                  onClick={() => setTallyInfoOpen((now) => !now)}
                >
                  How is this added up?
                </button>
              </div>
              <p className={`${styles.receiptFigure} ${usableFlash}`} data-usable-figure="">
                {usableFigure}
              </p>
              <p className={styles.receiptSub}>
                {hasNoMoney ? 'Start with the money you can spend today.' : tally.costs}
              </p>
              {showCard && draft.card.choice !== 'noCard' && draft.cardAccess !== 'available' ? (
                <p className={styles.receiptExclusion}>
                  {draft.cardAccess === 'unavailable'
                    ? 'Release card not included — unavailable funds aren’t counted in usable money.'
                    : 'Release card not included yet — choose Available once you confirm you can use it.'}
                </p>
              ) : null}
              {tallyInfoOpen ? (
                <>
                  <dl className={styles.receiptBreakdown}>
                    <div>
                      <dt>Cash</dt>
                      <dd>{tally.cash}</dd>
                    </div>
                    <div>
                      <dt>Release card</dt>
                      <dd>{tally.cardAccess === null ? tally.card : `${tally.card} (${tally.cardAccess})`}</dd>
                    </div>
                    {tally.bank.map((account) => (
                      <div key={account.label}>
                        <dt>{account.label}</dt>
                        <dd>{account.value}</dd>
                      </div>
                    ))}
                  </dl>
                  {tally.legend.map((line) => (
                    <p key={line} className={styles.receiptNote}>
                      {line}
                    </p>
                  ))}
                </>
              ) : null}
            </div>
          </div>
        </div>
        <div className={styles.pencilLayer} aria-hidden="true">
          <GuideArt name="pencil" className={styles.pencilArt} />
        </div>
      </aside>

      <AddPayDialog
        open={addPayOpen}
        plan={plan}
        asOf={asOfValid ? asOf : todayLocal()}
        bankCounted={bankCounted(draft.bank)}
        onClose={() => setAddPayOpen(false)}
        onOpenWren={() => wrenHolder.setOpen(true)}
        onAdd={(incomeDraft) => {
          if (draft.incomes.length >= MAX_INCOMES) return
          change({ ...draft, incomes: [...draft.incomes, incomeDraft] })
          setShowPay(true)
        }}
      />
    </div>
  )
}
