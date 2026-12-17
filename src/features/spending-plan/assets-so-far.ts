// src/features/spending-plan/assets-so-far.ts
// The "Assets so far" card of the Enter screen. A total shows only when `tryReview` accepts the balances and the plan, so it is
// the figure the money picture shows after Review, and it never says a first short day. A cost that is not finished yet (an
// empty one that "Add a cost" opened, or one the review would refuse for any reason: a box still wrong, no name, a day outside
// the plan) is set aside for the total, by asking the review itself which costs it refuses, so an open cost never hides a
// total the balances already give. A cost that has been started still counts in "Costs listed"; the empty box that "Add a
// cost" has just opened does not, as it is not a listed cost until something is in it.
import {
  bankAccountWords,
  cardAccessWords,
  forecast,
  formatAmount,
  formatDate,
  isLocalDate,
  formatMoney,
  toForecastInput,
  type MoneyText,
  type Session,
} from '../../domain'
import { amountOfDraft, type MoneyDraft } from '../../design/primitives/field-values'
import { BANK_NAMES, bankHolds, formAsOf, newCostDraft, submitEntry, type EntryDraft } from './entry-form'
import { smallCalendar, type SmallCalendar } from './small-calendar'

export type AssetsSoFar = {
  heading: string
  /** 'Counted Tue Dec 1': the day the balances were counted, or null while that is not a date. */
  counted: string | null
  /** W41, set when nothing is typed. */
  nothing: string | null
  cash: string
  card: string
  /** The card's access in the app's own words, beside an amount the card holds, or null. */
  cardAccess: string | null
  /** One line for each account the draft holds, with its count state. N17. */
  bank: { label: string; value: string }[]
  /** The usable total, or null when the form would not be accepted. */
  usable: MoneyText | null
  /** The usable total leaves something out: it carries a dagger and `legend` says what. */
  dagger: boolean
  legend: string[]
  costs: string
  strip: string
  /** The small month calendar of the plan, or null while Day 1 is not a date. */
  calendar: SmallCalendar | null
}

/** What a box holds, in words: its amount, "not entered", or exactly what was typed when it is not an amount. */
function holds(draft: MoneyDraft): string {
  const parsed = amountOfDraft(draft)
  if (parsed.ok) return formatAmount(parsed.amount)
  return draft.text.trim()
}

const typed = (value: MoneyDraft): boolean => value.choice !== 'typed' || value.text.trim() !== ''

function bankLines(draft: EntryDraft): AssetsSoFar['bank'] {
  return BANK_NAMES.flatMap((name) => {
    const account = draft.bank[name]
    if (!bankHolds(account)) return []
    return [
      {
        label: bankAccountWords[name],
        value: `${holds(account.amount)}, ${account.counted ? 'counted' : 'not counted'}`,
      },
    ]
  })
}

/** The session the review would produce once every cost it refuses is set aside, or null when it refuses the form for any
 *  other reason. Each pass drops the costs named in the refusal and asks again, so a cost refused by the domain after the
 *  form's own checks (an empty name, a long one, a day outside the plan) is set aside the same way as one with a box wrong. */
function sessionWithoutRefusedCosts(draft: EntryDraft, session: Session): Session | null {
  let current = draft
  for (let pass = 0; pass <= draft.costs.length; pass += 1) {
    const result = submitEntry(current, session)
    if (result.ok) return result.session
    const kept = current.costs.filter(
      (cost) => !result.errors.some((error) => error.field.startsWith(`c:${cost.key}:`)),
    )
    if (kept.length === current.costs.length) return null
    current = { ...current, costs: kept }
  }
  return null
}

/** A cost box that "Add a cost" opened and nothing has been put in. */
const isEmptyBox = (cost: EntryDraft['costs'][number]): boolean =>
  cost.id === null && JSON.stringify(cost) === JSON.stringify(newCostDraft(cost.key))

export type AssetsSummary = Omit<AssetsSoFar, 'calendar'>

export function assetsSummary(draft: EntryDraft, session: Session): AssetsSummary {
  const count = draft.costs.filter((cost) => !isEmptyBox(cost)).length
  const nothing =
    !typed(draft.cash) && !typed(draft.card) && !BANK_NAMES.some((name) => bankHolds(draft.bank[name])) && count === 0
  const costs = count === 0 ? 'Costs listed: none yet' : `Costs listed: ${count}`
  const produced = sessionWithoutRefusedCosts(draft, session)
  let usable: MoneyText | null = null
  let dagger = false
  let legend: string[] = []
  const input = produced === null ? null : toForecastInput(produced)
  if (produced !== null && input !== null) {
    const result = forecast(input)
    const label = (id: string): string => produced.costs.find((cost) => cost.id === id)?.label ?? id
    const money = formatMoney(result.usableTotal, label)
    // No figure at all reads as "no figure yet" in the card, and is not a total.
    usable = money.figure === 'no figure yet' ? null : money
    dagger = result.usableTotal.kind === 'partial'
    legend = dagger ? money.lines.map((line) => `† ${line}`) : []
  }
  const hasFigure = usable !== null && usable.figure !== 'no figure yet'
  const strip =
    hasFigure && usable !== null
      ? `Usable total ${usable.figure}${dagger ? '†' : ''} · ${count} ${count === 1 ? 'cost' : 'costs'}`
      : 'Assets so far: nothing counted yet'
  const asOf = formAsOf(draft, session)
  const cardHeld = amountOfDraft(draft.card)
  return {
    heading: 'Assets so far',
    counted: isLocalDate(asOf) ? `Counted ${formatDate(asOf)}` : null,
    nothing: nothing ? 'Nothing counted yet.' : null,
    cash: holds(draft.cash),
    card: holds(draft.card),
    cardAccess:
      cardHeld.ok && cardHeld.amount.kind === 'known' && draft.cardAccess !== null
        ? cardAccessWords[draft.cardAccess]
        : null,
    bank: bankLines(draft),
    usable,
    dagger,
    legend,
    costs,
    strip,
  }
}

export function assetsSoFar(draft: EntryDraft, session: Session): AssetsSoFar {
  return { ...assetsSummary(draft, session), calendar: smallCalendar(draft) }
}
