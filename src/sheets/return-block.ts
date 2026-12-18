// src/sheets/return-block.ts
// Lightweight, domain-only return block builder shared by ErrorScreen and week-sheet so initial load never pulls content/.
import {
  bankAccountWords,
  bankLinesOf,
  cardAccessWords,
  dayLabel,
  describeBankAccount,
  describeCost,
  describeHardshipRequest,
  describePay,
  forecast,
  formatAmount,
  formatDate,
  formatMoney,
  planLengthText,
  returnLineNumbers,
  toForecastInput,
  toReturnValues,
  type Amount,
  type CostId,
  type ForecastResult,
  type IncomeExpectation,
  type LocalDate,
  type MoneyText,
  type PlanWindow,
  type Projected,
  type ReturnValues,
  type Session,
} from '../domain'
import { describeUnhandled } from './describe-unhandled'
import { toCopyText } from './to-plain-text'
import type { Block, Cell, ContentVersion, FieldRow, NumberedLine, SheetModel, SheetSection } from './types'

/** number is '' for a line that is not numbered. */
export type ReturnLine = { number: string; label: string; value: string }

export const noVersionsText = 'None used on this sheet'
/** Each version as `<id>, version <n>`, joined by `; `. With none, `noVersionsText`. */
export function versionsText(versions: readonly ContentVersion[]): string {
  return versions.length === 0
    ? noVersionsText
    : versions.map((entry) => `${entry.id}, version ${entry.version}`).join('; ')
}

export const NO_FIGURE = 'no figure yet'
const NOTHING_SHORT_YET = 'none shows yet, and these figures leave something out'
const RETURN_HEADING = 'To continue on the website'

const known = (cents: number): Amount => ({ kind: 'known', cents })
export const withYear = (date: LocalDate): string => `${formatDate(date)}, ${date.slice(0, 4)}`
export const figureText = (money: MoneyText): string => money.figure + money.lines.map((line) => ` (${line})`).join('')
const textCell = (value: string): Cell => ({ kind: 'text', text: value })
const paragraph = (value: string): Block => ({ kind: 'paragraph', text: value })
const row = (label: string, cell: Cell): FieldRow => ({ label, hint: null, cell })
const rows = (list: FieldRow[]): Block => ({ kind: 'fields', heading: null, rows: list })

/** The incomes the return values hold, in the order printed. */
export const incomesOfValues = (values: ReturnValues): IncomeExpectation[] =>
  values.income === null ? [] : [values.income, ...(values.moreIncome ?? [])]

export const countedOnTextOf = (values: ReturnValues, plan: PlanWindow): string =>
  dayLabel(plan, values.countedOn) + (values.countedTime === null ? '' : ` at ${values.countedTime}`)

function unreachable(value: never): never {
  throw new Error(`unhandled value: ${describeUnhandled(value)}`)
}

/** What the sheet prints for First short day, and what the check line repeats. */
export function firstShortTextOf(
  result: ForecastResult,
  plan: PlanWindow,
  labelOf: (id: CostId) => string,
  dated = false,
): string {
  const short = result.firstShortDay
  if (short !== null) {
    const entry = result.days.find((candidate) => candidate.date === short.date)
    const projected: Projected = entry === undefined ? { kind: 'complete', cents: short.cents } : entry.combined
    const day = dated ? withYear(short.date) : dayLabel(plan, short.date)
    return `${day}, ${figureText(formatMoney(projected, labelOf))}`
  }
  switch (result.endBalance.kind) {
    case 'complete':
    case 'none':
      return 'none inside this plan'
    case 'partial':
      return NOTHING_SHORT_YET
    case 'unavailable':
      return NO_FIGURE
    default:
      return unreachable(result.endBalance)
  }
}

export const endLabelOf = (plan: PlanWindow, end: LocalDate, dated = false): string =>
  `End of plan, ${dated ? withYear(end) : dayLabel(plan, end)}`

/** With `dated` true each day is written as a full date, `Mon Dec 14, 2026`, in place of its plan label. */
export function checkTextOf(
  result: ForecastResult,
  plan: PlanWindow,
  labelOf: (id: CostId) => string,
  dated = false,
): string {
  const end = figureText(formatMoney(result.endBalance, labelOf))
  return `${endLabelOf(plan, result.window.end, dated)}: ${end}. First short day: ${firstShortTextOf(result, plan, labelOf, dated)}.`
}

/** Domain-only numbered return lines (1 through bank accounts), before any content-backed action summaries. */
export function baseReturnLines(values: ReturnValues, plan: PlanWindow): ReturnLine[] {
  const lines: ReturnLine[] = [
    { number: '1', label: 'Plan start, Day 1', value: withYear(values.planStart) },
    { number: '2', label: 'Plan length', value: planLengthText(values.planLength) },
    { number: '3', label: 'Balances counted on', value: countedOnTextOf(values, plan) },
    { number: '4', label: 'Cash', value: formatAmount(values.cash) },
    { number: '5', label: 'Card', value: formatAmount(values.card) },
    {
      number: '6',
      label: 'Card access',
      value: values.cardAccess === null ? 'Does not apply (no card)' : cardAccessWords[values.cardAccess],
    },
  ]
  const withdrawalLabel = 'Withdrawal not yet in these balances'
  if (values.withdrawals.length === 0) lines.push({ number: '7', label: withdrawalLabel, value: 'None' })
  for (const w of values.withdrawals) {
    lines.push({
      number: '7',
      label: withdrawalLabel,
      value: `${dayLabel(plan, w.on)}; cash received ${formatAmount(known(w.cashReceived))}; fee ${formatAmount(w.fee)}`,
    })
  }
  // One line 8 for each income, in order, as line 7 is for each withdrawal.
  if (values.income === null) lines.push({ number: '8', label: 'Expected pay', value: 'None' })
  for (const income of incomesOfValues(values)) {
    lines.push({ number: '8', label: 'Expected pay', value: describePay(income, plan) })
  }
  for (const cost of values.costs) {
    lines.push({ number: String(cost.line), label: cost.label, value: describeCost(cost, plan) })
  }
  const numbers = returnLineNumbers(values)
  if (values.hardshipRequest !== undefined && numbers.hardship !== null) {
    const block = values.hardshipRequest
    const cost = values.costs.find((candidate) => candidate.line === block.line)
    lines.push({
      number: String(numbers.hardship),
      label: `Card bill request for line ${block.line}, ${cost?.label ?? ''}`,
      value: describeHardshipRequest(block, plan),
    })
  }
  bankLinesOf(values.bank).forEach((name, index) => {
    const account = values.bank?.[name]
    if (account === undefined) return
    lines.push({
      number: String(numbers.bank[index]),
      label: bankAccountWords[name],
      value: describeBankAccount(account),
    })
  })
  return lines
}

export function planHeaderSection(values: ReturnValues, end: LocalDate): SheetSection {
  const line = `Plan: Day 1, ${withYear(values.planStart)} to Day ${values.planLength}, ${withYear(end)} (${planLengthText(values.planLength)})`
  return {
    id: 'plan',
    heading: 'My week sheet',
    boxed: false,
    copyByHand: true,
    blocks: [paragraph(line)],
  }
}

export function returnBlockSection(lines: ReturnLine[]): SheetSection {
  const numbered: NumberedLine[] = lines
    .filter((line) => line.number !== '')
    .map((line) => ({
      number: Number(line.number),
      label: line.label,
      hint: null,
      values: [{ label: null, cell: textCell(line.value) }],
    }))
  const printed = lines.filter((line) => line.number === '')
  return {
    id: 'returnBlock',
    heading: RETURN_HEADING,
    boxed: true,
    copyByHand: true,
    blocks: [
      { kind: 'numbered', lines: numbered, newValuesColumn: true },
      rows(printed.map((line) => row(line.label, textCell(line.value)))),
      paragraph('After re-entering these values, compare the Check line with what the website shows.'),
    ],
  }
}

/** Plain text of the plan heading + return block alone, with zero content-register dependencies. */
export function returnBlockCopyText(
  session: Session,
  siteUrl: string,
  versions: readonly ContentVersion[] = [],
): string | null {
  const values = toReturnValues(session, {})
  const input = toForecastInput(session)
  if (values === null || input === null) return null
  const result = forecast(input)
  const plan: PlanWindow = { start: values.planStart, lengthDays: values.planLength }
  const labelOf = (costId: CostId): string => session.costs.find((cost) => cost.id === costId)?.label ?? costId
  const lines = baseReturnLines(values, plan)
  lines.push({ number: '', label: 'Source versions', value: versionsText(versions) })
  lines.push({ number: '', label: 'Check', value: checkTextOf(result, plan, labelOf) })
  const model: SheetModel = {
    kind: 'weekSheet',
    title: 'My week sheet',
    fictional: session.fictional !== null,
    footer: { siteUrl, printDate: '', versions: [...versions] },
    pages: null,
    sections: [planHeaderSection(values, result.window.end), returnBlockSection(lines)],
  }
  return toCopyText(model)
}
