// src/ui/screens/enter/assets-so-far.ts
// The "Assets so far" card of the Enter screen. A total shows only when `tryReview` accepts the form, so it is the figure the
// money picture shows after Review, and it never says a first short day.
import {
  bankAccountWords,
  forecast,
  formatAmount,
  formatMoney,
  toForecastInput,
  type MoneyText,
  type Session,
} from '../../../packages/domain'
import { amountOfDraft, type MoneyDraft } from '../../parts/field-values'
import { BANK_NAMES, bankHolds, tryReview, type EntryDraft } from './entry-form'

export type AssetsSoFar = {
  heading: string
  /** W41, set when nothing is typed. */
  nothing: string | null
  cash: string
  card: string
  /** One line for each account the draft holds, with its count state. N17. */
  bank: { label: string; value: string }[]
  /** The usable total, or null when the form would not be accepted. */
  usable: MoneyText | null
  /** The usable total leaves something out: it carries a dagger and `legend` says what. */
  dagger: boolean
  legend: string[]
  costs: string
  strip: string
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

export function assetsSoFar(draft: EntryDraft, session: Session): AssetsSoFar {
  const nothing =
    !typed(draft.cash) &&
    !typed(draft.card) &&
    !BANK_NAMES.some((name) => bankHolds(draft.bank[name])) &&
    draft.costs.length === 0
  const count = draft.costs.length
  const costs = count === 0 ? 'Costs listed: none yet' : `Costs listed: ${count}`
  const produced = tryReview(draft, session)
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
  return {
    heading: 'Assets so far',
    nothing: nothing ? 'Nothing counted yet.' : null,
    cash: holds(draft.cash),
    card: holds(draft.card),
    bank: bankLines(draft),
    usable,
    dagger,
    legend,
    costs,
    strip,
  }
}
