// src/features/spending-plan/use-enter-form.ts
// Stateful form controller hook for the Enter spending-plan spread.
import { useEffect, useRef, useState } from 'react'
import { forecast, isLocalDate, MAX_INCOMES, planWindow, toForecastInput, type PlanWindow } from '../../domain'
import type { DayDraft } from '../../design/primitives/field-values'
import { focusField } from '../../design/primitives/focus-field'
import { bankHolds, type BankName } from '../../design/primitives/forms/bank-draft'
import { lockedByRequest, newCostDraft, nextCostKey, type CostDraft } from '../../design/primitives/forms/cost-draft'
import { ADD_ID } from '../../design/primitives/forms/costs-section'
import { BLANK_MONEY, errorSummary } from '../../design/primitives/forms/field-errors'
import {
  errorsAfterPayRemoval,
  newIncomeDraft,
  payField,
  payFieldOf,
  type IncomeDraft,
  type PayField,
} from '../../design/primitives/forms/income-draft'
import { ADD_PAY_ID } from '../../design/primitives/forms/pay-section'
import { notCountedLines } from './not-counted'
import { PAY_NAMED, useEntryDraft, useMemory, type EntryDraftSlot } from '../../app/memory'
import { useSession } from '../../app/session-store'
import { useNavigate } from '../../app/shell'
import { todayLocal } from '../../app/today'
import { hasMoneyValue } from './balances-section'
import { ADD_WITHDRAWAL_ID } from './enter-folds'
import {
  formAsOf,
  newCostOnDay,
  setWithdrawalDay,
  submitEntry,
  toEntryDraft,
  type EntryDraft,
  type WithdrawalDraft,
} from './entry-form'

export const PAY_ID = 'enter-pay'
const nameOfCost = (label: string): string => (label.trim() === '' ? 'New cost' : label)
const inFold = (field: string): boolean => field === 'time' || field.startsWith('w:') || payFieldOf(field) !== null

export function useEnterForm() {
  const navigate = useNavigate()
  const { session, dispatch } = useSession()
  const entry = useEntryDraft()
  const memory = useMemory()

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
    const effectiveDraft: EntryDraft =
      !showCard && !hasMoneyValue(draft.card) ? { ...draft, card: { text: '', choice: 'noCard' } } : draft
    const result = submitEntry(effectiveDraft, session)
    if (!result.ok) {
      setErrors(new Map(result.errors.map((error) => [error.field, error.message])))
      setSummary(errorSummary(result.errors.length))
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

  return {
    navigate,
    session,
    entry,
    draft,
    errors,
    summary,
    choosing,
    adding,
    openCost,
    status,
    showCash,
    setShowCash,
    showCard,
    setShowCard,
    showChecking,
    setShowChecking,
    showSavings,
    setShowSavings,
    showPay,
    setShowPay,
    showDaily,
    setShowDaily,
    showBills,
    setShowBills,
    showCardBill,
    setShowCardBill,
    addPayOpen,
    setAddPayOpen,
    tallyInfoOpen,
    setTallyInfoOpen,
    datesOpen,
    setDatesOpen,
    noteOpen,
    setNoteOpen,
    plan,
    asOf,
    asOfValid,
    end,
    cardUsable,
    locked,
    savedDraft,
    notCounted,
    change,
    changeBank,
    changeCost,
    removeCost,
    openRow,
    closeRow,
    addCost,
    changeWithdrawal,
    changeIncome,
    review,
    removeWithdrawal,
    addPay,
    removePay,
    addWithdrawal,
    setWithdrawalOn,
  }
}
