// src/design/primitives/forms/cost-draft.ts
// Shared cost draft model, schedule validation, summary formatting, and lock wording.
import {
  assignedWords,
  dayLabel,
  describeCost,
  formatAmount,
  isLocalDate,
  monthlyFirstFits,
  ordinal,
  permittedWords,
  type AssignedPocket,
  type CostId,
  type CostInput,
  type CostKind,
  type DatedCost,
  type PermittedMethod,
  type PlanWindow,
  type ReturnSchedule,
  type Schedule,
  type Session,
} from '../../../domain'
import { amountOfDraft, draftOfAmount, type DayDraft, type MoneyDraft } from '../field-values'
import {
  BLANK_MONEY,
  dayDraftOfDate,
  parseMessage,
  pickedDay,
  sameAmount,
  sameDate,
  type FieldError,
} from './field-errors'

export type CostDraft = {
  id: CostId | null
  key: string
  label: string
  amount: MoneyDraft
  when: 'once' | 'daily' | 'weekly' | 'monthly' | 'noDate'
  on: DayDraft
  first: DayDraft
  last: DayDraft
  due: string
  dueLast: string
  dueDay?: string
  permitted: PermittedMethod | null
  assigned: AssignedPocket
  kind: CostKind
  issuer: 'original' | 'other' | 'unknown' | null
}

export type CostLockKind = 'hardship'
export type CostWhen = CostDraft['when']

export const COSTS_LINE = 'What must be paid in the plan.'
export const PERMITTED_ORDER: PermittedMethod[] = ['cash', 'card', 'either', 'bank', 'otherOrBank', 'unknown']
export const NO_POCKET_BADGE = `Paid from: ${assignedWords.unassigned.toLowerCase()}`

export const COST_LOCKED_NOTE =
  'This bill has a card bill request, so it cannot be removed here, and its amount, date, kind and issuer are fixed.'
export const COST_LOCKED_OPEN = 'Open Ask about my card bill'
export const costLockedOpenFor = (label: string): string => `Open Ask about my card bill for ${label}`

const WHEN_CLEARS = ['when', 'on', 'first', 'last', 'due', 'dueLast', 'dueDay'] as const

/** The costs that cannot change their amount, day or kind, each with the kind of lock. */
export function lockedByRequest(session: Session): ReadonlyMap<CostId, CostLockKind> {
  const locked = new Map<CostId, CostLockKind>()
  if (session.hardshipRequest !== null) locked.set(session.hardshipRequest.costId, 'hardship')
  return locked
}

export function newCostDraft(key: string): CostDraft {
  return {
    id: null,
    key,
    label: '',
    amount: { ...BLANK_MONEY },
    when: 'once',
    on: { kind: 'none' },
    first: { kind: 'none' },
    last: { kind: 'planEnd' },
    due: '',
    dueLast: '',
    permitted: null,
    assigned: 'unassigned',
    kind: 'everyday',
    issuer: null,
  }
}

export function setCostWhen(cost: CostDraft, when: CostWhen): { cost: CostDraft; clear: string[] } {
  return { cost: { ...cost, when }, clear: WHEN_CLEARS.map((name) => `c:${cost.key}:${name}`) }
}

/** The key the next unsaved cost takes: 'newc1', then 'newc2' and so on, never one already in the draft. */
export function nextCostKey(costs: CostDraft[]): string {
  let highest = 0
  for (const cost of costs) {
    const match = /^newc(\d+)$/.exec(cost.key)
    if (match?.[1] !== undefined) highest = Math.max(highest, Number(match[1]))
  }
  return `newc${highest + 1}`
}

export function setCostPermitted(cost: CostDraft, permitted: PermittedMethod): CostDraft {
  return { ...cost, permitted, assigned: 'unassigned' }
}

export function setCostKind(cost: CostDraft, kind: CostKind): CostDraft {
  return { ...cost, kind, issuer: kind === 'currentCardMinimum' ? cost.issuer : null }
}

export function costDraftOf(plan: PlanWindow | null, stored: DatedCost): CostDraft {
  const { schedule } = stored
  let when: CostDraft['when'] = 'noDate'
  let on: DayDraft = { kind: 'none' }
  let first: DayDraft = { kind: 'none' }
  let last: DayDraft = { kind: 'planEnd' }
  let due = ''
  let dueLast = ''
  let dueDay: string | undefined
  if (schedule.kind === 'once') {
    if (schedule.on.kind === 'known') {
      when = 'once'
      on = dayDraftOfDate(plan, schedule.on.date)
    }
  } else if (schedule.kind === 'daily') {
    when = 'daily'
    first = dayDraftOfDate(plan, schedule.first)
    last = schedule.last.kind === 'planEnd' ? { kind: 'planEnd' } : dayDraftOfDate(plan, schedule.last.date)
  } else if (schedule.kind === 'weekly') {
    when = 'weekly'
    due = schedule.first
    dueLast = schedule.last ?? ''
  } else {
    when = 'monthly'
    due = schedule.first
    dueLast = schedule.last ?? ''
    if (schedule.dayOfMonth !== Number(schedule.first.slice(8, 10))) dueDay = String(schedule.dayOfMonth)
  }
  return {
    id: stored.id,
    key: stored.id,
    label: stored.label,
    amount: draftOfAmount(stored.amount),
    when,
    on,
    first,
    last,
    due,
    dueLast,
    ...(dueDay === undefined ? {} : { dueDay }),
    permitted: stored.permitted,
    assigned: stored.assigned,
    kind: stored.kind,
    issuer: stored.issuer === 'notApplicable' ? null : stored.issuer,
  }
}

function monthlyScheduleOf(cost: CostDraft, base: string, errors: FieldError[]): Schedule | null {
  const before = errors.length
  if (cost.due === '') errors.push({ field: `${base}:due`, message: 'Choose the first due date.' })
  else if (!isLocalDate(cost.due)) errors.push({ field: `${base}:due`, message: 'Enter a real date.' })
  if (cost.dueLast !== '' && !isLocalDate(cost.dueLast))
    errors.push({ field: `${base}:dueLast`, message: 'Enter a real date.' })
  else if (cost.dueLast !== '' && isLocalDate(cost.due) && cost.dueLast < cost.due)
    errors.push({ field: `${base}:dueLast`, message: 'The last day is before the first day.' })
  const named = cost.dueDay ?? ''
  const dayOfMonth = named === '' ? Number(cost.due.slice(8, 10)) : Number(named)
  if (named !== '' && isLocalDate(cost.due) && (!/^\d{1,2}$/.test(named) || !monthlyFirstFits(dayOfMonth, cost.due)))
    errors.push({ field: `${base}:dueDay`, message: 'This day does not fit the first due date.' })
  if (errors.length > before) return null
  return cost.dueLast === ''
    ? { kind: 'monthly', dayOfMonth, first: cost.due }
    : { kind: 'monthly', dayOfMonth, first: cost.due, last: cost.dueLast }
}

function weeklyScheduleOf(cost: CostDraft, base: string, errors: FieldError[]): Schedule | null {
  const before = errors.length
  if (cost.due === '') errors.push({ field: `${base}:due`, message: 'Choose the first due date.' })
  else if (!isLocalDate(cost.due)) errors.push({ field: `${base}:due`, message: 'Enter a real date.' })
  if (cost.dueLast !== '' && !isLocalDate(cost.dueLast))
    errors.push({ field: `${base}:dueLast`, message: 'Enter a real date.' })
  else if (cost.dueLast !== '' && isLocalDate(cost.due) && cost.dueLast < cost.due)
    errors.push({ field: `${base}:dueLast`, message: 'The last day is before the first day.' })
  if (errors.length > before) return null
  return cost.dueLast === ''
    ? { kind: 'weekly', first: cost.due }
    : { kind: 'weekly', first: cost.due, last: cost.dueLast }
}

/** The checks on one cost that need no session, in the order of the fields, and the input they build. */
export function costInputOf(cost: CostDraft): { ok: true; input: CostInput } | { ok: false; errors: FieldError[] } {
  const base = `c:${cost.key}`
  const errors: FieldError[] = []
  const amount = amountOfDraft(cost.amount)
  if (!amount.ok) errors.push({ field: `${base}:amount`, message: parseMessage(amount.error) })
  let schedule: Schedule | null = null
  if (cost.when === 'noDate') {
    schedule = { kind: 'once', on: { kind: 'unknown' } }
  } else if (cost.when === 'once') {
    const date = pickedDay(cost.on)
    if (cost.on.kind === 'other' && cost.on.date === '')
      errors.push({ field: `${base}:on`, message: 'Enter the date.' })
    else if (date === null) errors.push({ field: `${base}:on`, message: 'Choose the day, or choose No date yet.' })
    else schedule = { kind: 'once', on: { kind: 'known', date } }
  } else if (cost.when === 'weekly') {
    schedule = weeklyScheduleOf(cost, base, errors)
  } else if (cost.when === 'monthly') {
    schedule = monthlyScheduleOf(cost, base, errors)
  } else {
    const first = pickedDay(cost.first)
    if (first === null) errors.push({ field: `${base}:first`, message: 'Choose the first day.' })
    const lastDay = pickedDay(cost.last)
    if (cost.last.kind !== 'planEnd' && lastDay === null)
      errors.push({ field: `${base}:last`, message: 'Choose the last day.' })
    if (first !== null && (cost.last.kind === 'planEnd' || lastDay !== null)) {
      schedule = {
        kind: 'daily',
        first,
        last: cost.last.kind === 'planEnd' || lastDay === null ? { kind: 'planEnd' } : { kind: 'date', date: lastDay },
      }
    }
  }
  if (cost.permitted === null) errors.push({ field: `${base}:permitted`, message: 'Choose how this can be paid.' })
  if (!amount.ok || schedule === null || cost.permitted === null) return { ok: false, errors }
  let assigned: AssignedPocket = 'unassigned'
  if (cost.permitted === 'cash') assigned = 'cash'
  else if (cost.permitted === 'card') assigned = 'card'
  else if (cost.permitted === 'bank') assigned = 'bank'
  else if (cost.permitted === 'either') assigned = cost.assigned
  return {
    ok: true,
    input: {
      label: cost.label,
      amount: amount.amount,
      schedule,
      permitted: cost.permitted,
      assigned,
      kind: cost.kind,
      issuer: cost.kind === 'currentCardMinimum' ? (cost.issuer ?? 'unknown') : 'notApplicable',
    },
  }
}

export function sameSchedule(a: Schedule, b: Schedule): boolean {
  if (a.kind === 'once') return b.kind === 'once' && sameDate(a.on, b.on)
  if (a.kind === 'weekly') return b.kind === 'weekly' && a.first === b.first && a.last === b.last
  if (a.kind === 'monthly') {
    return b.kind === 'monthly' && a.dayOfMonth === b.dayOfMonth && a.first === b.first && a.last === b.last
  }
  if (b.kind !== 'daily' || a.first !== b.first) return false
  return a.last.kind === 'planEnd' ? b.last.kind === 'planEnd' : b.last.kind === 'date' && a.last.date === b.last.date
}

export function sameCost(stored: DatedCost, input: CostInput): boolean {
  return (
    stored.label === input.label.trim() &&
    sameAmount(stored.amount, input.amount) &&
    sameSchedule(stored.schedule, input.schedule) &&
    stored.permitted === input.permitted &&
    stored.assigned === input.assigned &&
    stored.kind === input.kind &&
    stored.issuer === input.issuer
  )
}

export function costInputOrThrow(cost: CostDraft): CostInput {
  const built = costInputOf(cost)
  if (!built.ok) throw new Error('cost-draft: a cost that failed its check reached the commands')
  return built.input
}

function returnScheduleOf(schedule: Schedule): ReturnSchedule {
  if (schedule.kind === 'daily') return schedule
  if (schedule.kind === 'weekly') {
    return { kind: 'weekly', first: schedule.first, ...(schedule.last === undefined ? {} : { last: schedule.last }) }
  }
  if (schedule.kind === 'monthly') {
    return {
      kind: 'monthly',
      first: schedule.first,
      ...(schedule.last === undefined ? {} : { last: schedule.last }),
      ...(schedule.dayOfMonth === Number(schedule.first.slice(8, 10)) ? {} : { dayOfMonth: schedule.dayOfMonth }),
    }
  }
  return schedule.on.kind === 'known' ? { kind: 'once', on: schedule.on.date } : { kind: 'noDate' }
}

export function costSummary(cost: CostDraft, plan: PlanWindow | null): string {
  const built = costInputOf(cost)
  if (!built.ok || plan === null) return 'not finished'
  const { input } = built
  return describeCost({ ...input, schedule: returnScheduleOf(input.schedule) }, plan)
}

export function costOneLine(cost: CostDraft, plan: PlanWindow | null): string {
  const built = costInputOf(cost)
  if (!built.ok || plan === null) return 'not finished'
  const { input } = built
  const { schedule } = input
  let when: string
  if (schedule.kind === 'daily') when = 'every day'
  else if (schedule.kind === 'weekly') when = `every week from ${dayLabel(plan, schedule.first)}`
  else if (schedule.kind === 'monthly')
    when = `every month on the ${ordinal(schedule.dayOfMonth ?? Number(schedule.first.slice(8, 10)))}`
  else when = schedule.on.kind === 'known' ? `on ${dayLabel(plan, schedule.on.date)}` : 'with no date'
  const pocket = input.permitted === 'either' && input.assigned !== 'unassigned' ? assignedWords[input.assigned] : null
  const amount = formatAmount(input.amount)
  const head = input.amount.kind === 'known' ? `${amount} ${when}` : `${amount} · ${when}`
  return `${head} · ${pocket ?? permittedWords[input.permitted]}`
}

export function costNeedsPocket(cost: CostDraft, plan: PlanWindow | null): boolean {
  const built = costInputOf(cost)
  return built.ok && plan !== null && built.input.permitted === 'either' && built.input.assigned === 'unassigned'
}
