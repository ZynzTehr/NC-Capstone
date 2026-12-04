// src/packages/sheets/week-sheet.ts
// The filled week sheet. It is built from the session alone, reads no clock and changes nothing.
import { timingRequestWords } from '../content/index'
import {
  cardAccessWords,
  dayLabel,
  describeCost,
  describeHowLong,
  describeInstallments,
  describePaidInstallments,
  describePay,
  findTimingRequest,
  forecast,
  calendarGrid,
  formatAmount,
  formatDate,
  formatMoney,
  howLong,
  howLongCarriedHeading,
  howLongHeading,
  howLongNoFigureSheet,
  installmentsInEffect,
  planLengthWords,
  returnLineNumbers,
  timingStatusWords,
  describeTimingRequest,
  toForecastInput,
  toReturnValues,
  unresolvedWords,
  type Amount,
  type CostId,
  type CalendarGrid,
  type ForecastResult,
  type HowLongText,
  type Installment,
  type LocalDate,
  type MoneyText,
  type PlanWindow,
  type Projected,
  type ReturnValues,
  type Session,
} from '../domain'
import { handwritingSection } from './blank-week-sheet'
import { describeUnhandled } from './describe-unhandled'
import type { Block, CalendarCell, Cell, FieldRow, NumberedLine, SheetFooter, SheetModel, SheetSection } from './types'

export type WeekSheetSection =
  | 'balances'
  | 'costs'
  | 'firstGap'
  | 'requests'
  | 'returnBlock'
  | 'handwriting'
  | 'applicationSummary'
export type ApplicationFact = 'cash' | 'card' | 'expectedPay'
export type WeekSheetOptions = {
  /** The parts that print. */
  sections: WeekSheetSection[]
  /** Read only when 'applicationSummary' is in sections. */
  applicationFacts: ApplicationFact[]
}
/** number is '' for a line that is not numbered. */
export type ReturnLine = { number: string; label: string; value: string }

/** A kind this file does not handle is a compile error here, and an error at run time. */
function unreachable(value: never): never {
  throw new Error(`unhandled value: ${describeUnhandled(value)}`)
}

const NO_FIGURE = 'no figure yet'
const NOTHING_SHORT_YET = 'none shows yet, and these figures leave something out'
const RETURN_HEADING = 'To continue on the website'
const ASSETS_HEADING = 'Assets'
const COSTS_HEADING = 'Costs and calendar'
const CALENDAR_CAPTION = 'Money left at the end of each day'
const PAY_TAG = 'Pay expected, not counted'

/** Everything the three functions read, computed once for a call. */
type Facts = {
  session: Session
  values: ReturnValues
  plan: PlanWindow
  result: ForecastResult
  howLong: HowLongText
  /** False when no figure can be worked out, so the how-long row says so in its own words. */
  hasHowLong: boolean
  grid: CalendarGrid | null
  labelOf: (costId: CostId) => string
}

/** The facts for the session with the given forecast result, or null when there are no return values. */
function factsWith(session: Session, result: ForecastResult): Facts | null {
  const values = toReturnValues(session)
  const input = toForecastInput(session)
  if (values === null || input === null) return null
  const labelOf = (costId: CostId): string => session.costs.find((cost) => cost.id === costId)?.label ?? costId
  const how = howLong(input)
  const payOn =
    session.income !== null && session.income.expectedOn.kind === 'known' ? session.income.expectedOn.date : null
  return {
    session,
    values,
    plan: { start: values.planStart, lengthDays: values.planLength },
    result,
    howLong: describeHowLong(
      how,
      { start: values.planStart, lengthDays: values.planLength },
      labelOf,
      input.costs.length,
    ),
    hasHowLong: how !== null,
    grid: calendarGrid(input, payOn, labelOf),
    labelOf,
  }
}

function factsOf(session: Session): Facts | null {
  const input = toForecastInput(session)
  return input === null ? null : factsWith(session, forecast(input))
}

const known = (cents: number): Amount => ({ kind: 'known', cents })
const withYear = (date: LocalDate): string => `${formatDate(date)}, ${date.slice(0, 4)}`
const figureText = (money: MoneyText): string => money.figure + money.lines.map((line) => ` (${line})`).join('')
const text = (value: string): Cell => ({ kind: 'text', text: value })
const paragraph = (value: string): Block => ({ kind: 'paragraph', text: value })
const row = (label: string, cell: Cell): FieldRow => ({ label, hint: null, cell })
const rows = (list: FieldRow[]): Block => ({ kind: 'fields', heading: null, rows: list })
const section = (id: string, heading: string, blocks: Block[]): SheetSection => ({
  id,
  heading,
  boxed: false,
  copyByHand: false,
  blocks,
})

const countedOnText = (facts: Facts): string => {
  const { values, plan } = facts
  return dayLabel(plan, values.countedOn) + (values.countedTime === null ? '' : ` at ${values.countedTime}`)
}

function dayEntry(facts: Facts, date: LocalDate) {
  return facts.result.days.find((entry) => entry.date === date)
}

/** What the sheet prints for First short day, and what the check line repeats. */
function firstShortText(facts: Facts, dated = false): string {
  const { result, plan, labelOf } = facts
  const short = result.firstShortDay
  if (short !== null) {
    const entry = dayEntry(facts, short.date)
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

const endLabel = (facts: Facts, dated = false): string =>
  `End of plan, ${dated ? withYear(facts.result.window.end) : dayLabel(facts.plan, facts.result.window.end)}`

/** With `dated` true each day is written as a full date, `Mon Dec 14, 2026`, in place of its plan label. */
function checkText(facts: Facts, dated = false): string {
  const end = figureText(formatMoney(facts.result.endBalance, facts.labelOf))
  return `${endLabel(facts, dated)}: ${end}. First short day: ${firstShortText(facts, dated)}.`
}

function linesOf(facts: Facts): ReturnLine[] {
  const { values, plan } = facts
  const lines: ReturnLine[] = [
    { number: '1', label: 'Plan start, Day 1', value: withYear(values.planStart) },
    { number: '2', label: 'Plan length', value: planLengthWords[values.planLength] },
    { number: '3', label: 'Balances counted on', value: countedOnText(facts) },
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
  lines.push({
    number: '8',
    label: 'Expected pay',
    value: values.income === null ? 'None' : describePay(values.income, plan),
  })
  for (const cost of values.costs) {
    lines.push({ number: String(cost.line), label: cost.label, value: describeCost(cost, plan) })
  }
  const numbers = returnLineNumbers(values)
  values.timingRequests?.forEach((block, index) => {
    const cost = values.costs.find((candidate) => candidate.line === block.line)
    lines.push({
      number: String(numbers.timing[index]),
      label: `Request for line ${block.line}, ${cost?.label ?? ''}`,
      value: describeTimingRequest(block, plan),
    })
  })
  lines.push({ number: '', label: 'Source versions', value: 'None used on this sheet' })
  lines.push({ number: '', label: 'Check', value: checkText(facts) })
  return lines
}

/** The numbered and unnumbered lines of the return block, or null when there are no return values. */
export function returnLines(session: Session): ReturnLine[] | null {
  const facts = factsOf(session)
  return facts === null ? null : linesOf(facts)
}

/** The sentence pair that lets a later re-entry be compared with this sheet, or null. */
export function checkLine(session: Session): string | null {
  const facts = factsOf(session)
  return facts === null ? null : checkText(facts)
}

const moneyCell = (projected: Projected, facts: Facts): Cell => ({
  kind: 'money',
  ...formatMoney(projected, facts.labelOf),
})

function planSection(facts: Facts): SheetSection {
  const { values } = facts
  const end = facts.result.window.end
  const line = `Plan: Day 1, ${withYear(values.planStart)} to Day ${values.planLength}, ${withYear(end)} (${values.planLength} days)`
  return {
    id: 'plan',
    heading: 'My week sheet',
    boxed: false,
    copyByHand: true,
    blocks: [paragraph(line)],
  }
}

/** The label and the reason the sheet prints for a saved withdrawal that no longer counts. The screens read it too. */
export function withdrawalNotCounted(plan: PlanWindow, on: string): { label: string; value: string } {
  return { label: `Withdrawal on ${dayLabel(plan, on)} not counted`, value: 'there is no card that can be used' }
}

function balancesSection(facts: Facts, session: Session): SheetSection {
  const { values, plan, result } = facts
  const list: FieldRow[] = [
    row('Counted on', text(countedOnText(facts))),
    row('Cash', text(formatAmount(values.cash))),
    row('Card', text(formatAmount(values.card))),
  ]
  if (values.cardAccess !== null) list.push(row('Card access', text(cardAccessWords[values.cardAccess])))
  list.push(row('Usable total', moneyCell(result.usableTotal, facts)))
  for (const w of values.withdrawals) {
    list.push(
      row(
        `Withdrawal on ${dayLabel(plan, w.on)}`,
        text(`cash received ${formatAmount(known(w.cashReceived))}, fee ${formatAmount(w.fee)}`),
      ),
    )
  }
  for (const id of result.withdrawalsNotApplied) {
    const found = session.withdrawals.find((w) => w.id === id)
    if (found === undefined) continue
    const line = withdrawalNotCounted(plan, found.on)
    list.push(row(line.label, text(line.value)))
  }
  if (values.income !== null) list.push(row('Expected pay, not counted', text(describePay(values.income, plan))))
  return section('balances', ASSETS_HEADING, [rows(list)])
}

function calendarCells(grid: CalendarGrid): CalendarCell[][] {
  return grid.weeks.map((week) =>
    week.map((cell): CalendarCell => {
      if (cell.kind === 'before') return { date: null, figure: null, tags: [], actualLine: false }
      const tags: string[] = []
      if (cell.firstShort) tags.push('First short day')
      if (cell.afterPlan) tags.push('After the plan ends')
      if (cell.payExpected) tags.push(PAY_TAG)
      tags.push(...cell.oneOff)
      return {
        date: cell.dateText,
        figure: cell.figure === null ? null : { kind: 'money', figure: cell.figure.figure, lines: cell.figure.lines },
        tags,
        actualLine: cell.kind === 'day',
      }
    }),
  )
}

function costsSection(facts: Facts): SheetSection {
  const { values, grid } = facts
  const costBlocks: Block[] =
    values.costs.length === 0
      ? [paragraph('No costs are listed.')]
      : [rows(values.costs.map((cost) => row(cost.label, text(describeCost(cost, facts.plan)))))]
  const calendar: Block[] =
    grid === null
      ? []
      : [
          {
            kind: 'calendar',
            caption: CALENDAR_CAPTION,
            weeks: calendarCells(grid),
            legend: grid.legend.map((line) => `† ${line}`),
          },
        ]
  return section('costs', COSTS_HEADING, [...costBlocks, ...calendar])
}

function gapText(facts: Facts): string {
  const { result, labelOf } = facts
  if (result.gapCents === null) return NO_FIGURE
  const amount = formatAmount(known(result.gapCents))
  if (result.endBalance.kind === 'complete') return amount
  return (
    amount +
    formatMoney(result.endBalance, labelOf)
      .lines.map((line) => ` (${line})`)
      .join('')
  )
}

/** Paper has no way to say "not entered", so a blank amount reads as the return line reads it. */
function paperAmount(amount: Amount): string {
  return formatAmount(amount.kind === 'notEntered' ? { kind: 'unknown' } : amount)
}

function firstGapSection(facts: Facts): SheetSection {
  const { result, plan, labelOf } = facts
  const lastDay = dayLabel(plan, result.window.end)
  const list: FieldRow[] = [
    row(endLabel(facts), moneyCell(result.endBalance, facts)),
    row(`Gap through ${lastDay}`, text(gapText(facts))),
    row('First short day', text(firstShortText(facts))),
  ]
  const pocket = result.pocketShortfall
  if (pocket !== null) {
    const entry = dayEntry(facts, pocket.date)
    const projected: Projected =
      entry === undefined
        ? { kind: 'complete', cents: pocket.cents }
        : pocket.pocket === 'cash'
          ? entry.cash
          : entry.card
    list.push(
      row(
        pocket.pocket === 'cash' ? 'Cash runs short first' : 'Card runs short first',
        text(`${dayLabel(plan, pocket.date)}, ${figureText(formatMoney(projected, labelOf))}`),
      ),
    )
  }
  const how = facts.howLong
  // The note and the lines no figure row carries come before the answer, as on the money picture.
  const howParts = [...(how.partialNote === null ? [] : [how.partialNote]), ...how.leftOut.map((line) => `(${line})`)]
  const answer = facts.hasHowLong ? [how.covers, how.runsShort, how.carryClause] : [howLongNoFigureSheet]
  list.push(
    row(howLongHeading, text([...howParts, ...answer].filter((part): part is string => part !== null).join(' '))),
  )
  if (how.pocketAfterPlan !== null)
    list.push(
      row(how.pocketAfterPlan.label, text(`${how.pocketAfterPlan.date}, ${figureText(how.pocketAfterPlan.money)}`)),
    )
  const blocks: Block[] = [rows(list)]
  if (result.unresolved.length > 0) {
    blocks.push({
      kind: 'fields',
      heading: 'Payment method unresolved',
      rows: result.unresolved.map((entry) => row(labelOf(entry.costId), text(unresolvedWords[entry.why]))),
    })
  }
  if (result.unscheduled.length > 0) {
    blocks.push({
      kind: 'fields',
      heading: 'No date yet',
      rows: result.unscheduled.map((entry) => row(labelOf(entry.costId), text(paperAmount(entry.amount)))),
    })
  }
  if (result.owedLater.length > 0) {
    blocks.push({
      kind: 'fields',
      heading: 'Owed after the plan ends',
      rows: result.owedLater.map((entry) =>
        row(labelOf(entry.costId), text(`${paperAmount(entry.amount)} on ${withYear(entry.on)}`)),
      ),
    })
  }
  if (how.carried.length > 0) {
    blocks.push({
      kind: 'fields',
      heading: howLongCarriedHeading,
      rows: how.carried.map((cost) => row(cost.label, text(cost.value))),
    })
  }
  if (how.counting !== null) blocks.push(paragraph(how.counting))
  blocks.push(
    paragraph('This is a list of the needs I entered, not an all-clear result. A figure marked short is unmet need.'),
  )
  return section('firstGap', 'First gap and payment limits', blocks)
}

function returnBlockSection(lines: ReturnLine[]): SheetSection {
  const numbered: NumberedLine[] = lines
    .filter((line) => line.number !== '')
    .map((line) => ({
      number: Number(line.number),
      label: line.label,
      hint: null,
      values: [{ label: null, cell: text(line.value) }],
    }))
  const printed = lines.filter((line) => line.number === '')
  return {
    id: 'returnBlock',
    heading: RETURN_HEADING,
    boxed: true,
    copyByHand: true,
    blocks: [
      { kind: 'numbered', lines: numbered, newValuesColumn: true },
      rows(printed.map((line) => row(line.label, text(line.value)))),
      paragraph('After re-entering these values, compare the Check line with what the website shows.'),
    ],
  }
}

function applicationSection(facts: Facts, chosen: ApplicationFact[]): SheetSection {
  const { values, plan } = facts
  const list: FieldRow[] = []
  if (chosen.includes('cash')) list.push(row('Cash on hand', text(formatAmount(values.cash))))
  if (chosen.includes('card')) {
    const value =
      values.cardAccess === null
        ? formatAmount(values.card)
        : `${formatAmount(values.card)}; access: ${cardAccessWords[values.cardAccess]}; counted ${dayLabel(plan, values.countedOn)}`
    list.push(row('Card money', text(value)))
  }
  if (chosen.includes('expectedPay')) {
    list.push(
      row(
        'Expected pay, not received',
        text(values.income === null ? 'None listed' : describePay(values.income, plan)),
      ),
    )
  }
  return section('applicationSummary', 'Facts for an official application', [
    paragraph('Money on hand, not income'),
    ...(list.length === 0 ? [] : [rows(list)]),
    paragraph('I counted these amounts myself. The agency decides what it needs.'),
  ])
}

/** True when the session holds a timing request or the card bill request. */
export function hasRequest(session: Session): boolean {
  return session.timingRequests.length > 0 || session.hardshipRequest !== null
}

export type RequestBranches = {
  /** The check text of the plan with no effective terms for this cost. */
  original: string
  /** The check text of the plan with the proposed terms in effect. */
  proposed: string
  /** The same text as `original`, with every day written as a full date. */
  originalDates: string
  /** The same text as `proposed`, with every day written as a full date. */
  proposedDates: string
  zeroLine: string | null
}

const isZeroBuffer = (figure: Projected): boolean =>
  (figure.kind === 'complete' || figure.kind === 'partial') && figure.cents === 0

/** What the plan would read with the proposed terms in effect for one cost, and what it reads without them.
 *  Null when the session has no figures or no cost has that id. The session is not changed. */
export function requestBranches(
  session: Session,
  costId: CostId,
  proposed: readonly Installment[],
): RequestBranches | null {
  const input = toForecastInput(session)
  if (input === null || !session.costs.some((cost) => cost.id === costId)) return null
  const others = input.effectiveInstallments.filter((entry) => entry.costId !== costId)
  const copies = proposed.map((item) => ({ on: item.on, cents: item.cents }))
  const without = factsWith(session, forecast({ ...input, effectiveInstallments: others }))
  const proposedResult = forecast({
    ...input,
    effectiveInstallments: [...others, { costId, installments: copies }],
  })
  const withProposed = factsWith(session, proposedResult)
  if (without === null || withProposed === null) return null
  const saved = findTimingRequest(session, costId)
  const inEffect = saved !== undefined && (saved.status === 'agreedInFull' || saved.status === 'agreedInPart')
  const zeroFigure = inEffect ? forecast(input).endBalance : proposedResult.endBalance
  const zeroText = inEffect ? timingRequestWords.zeroInEffect : timingRequestWords.zeroIfAgreed
  return {
    original: checkText(without),
    proposed: checkText(withProposed),
    originalDates: checkText(without, true),
    proposedDates: checkText(withProposed, true),
    zeroLine: isZeroBuffer(zeroFigure) ? zeroText : null,
  }
}

/** One block for each timing request, in session order, then the closing line. Null when there is none. */
function requestsSection(facts: Facts): SheetSection {
  const { session, plan } = facts
  const blocks: Block[] = []
  for (const request of session.timingRequests) {
    const cost = session.costs.find((candidate) => candidate.id === request.costId)
    const paid = (list: Installment[]) => list.map((item) => ({ ...item, paid: cost?.paid.includes(item.on) ?? false }))
    const asked = request.status === 'drafted' || request.status === 'asked'
    const list: FieldRow[] = [
      row(timingRequestWords.sheetOriginal, text(describeInstallments([request.original], plan))),
    ]
    list.push(row(timingRequestWords.weekProposed, text(describeInstallments(request.proposed, plan))))
    if (request.status === 'agreedInPart' && request.agreedInPart !== null) {
      list.push(row(timingRequestWords.weekAgreed, text(describeInstallments(request.agreedInPart, plan))))
    }
    list.push(
      row(timingRequestWords.weekInEffect, text(describePaidInstallments(paid(installmentsInEffect(request)), plan))),
    )
    list.push(row(timingRequestWords.sheetStatus, { kind: 'tag', word: timingStatusWords[request.status] }))
    const branches = requestBranches(session, request.costId, request.proposed)
    if (asked && branches !== null) {
      list.push(row(timingRequestWords.ifNothing, text(branches.original)))
      list.push(row(timingRequestWords.ifAgreed, text(branches.proposed)))
    }
    blocks.push({ kind: 'fields', heading: facts.labelOf(request.costId), rows: list })
    if (asked || request.status === 'agreedInFull' || request.status === 'agreedInPart') {
      if (branches !== null && branches.zeroLine !== null) blocks.push(paragraph(branches.zeroLine))
    } else {
      blocks.push(paragraph(timingRequestWords.weekKept))
    }
  }
  if (session.timingRequests.length > 0) blocks.push(paragraph(timingRequestWords.weekClosing))
  return section('requests', timingRequestWords.weekHeading, blocks)
}

/** The filled week sheet, or null when there are no return values. `footer` is put in the model unchanged. */
export function weekSheet(session: Session, options: WeekSheetOptions, footer: SheetFooter): SheetModel | null {
  const facts = factsOf(session)
  if (facts === null) return null
  const wanted = (id: WeekSheetSection): boolean => options.sections.includes(id)
  const sections: SheetSection[] = [planSection(facts)]
  if (wanted('balances')) sections.push(balancesSection(facts, session))
  if (wanted('costs')) sections.push(costsSection(facts))
  if (wanted('firstGap')) sections.push(firstGapSection(facts))
  if (wanted('requests') && hasRequest(session)) sections.push(requestsSection(facts))
  if (wanted('applicationSummary')) sections.push(applicationSection(facts, options.applicationFacts))
  if (wanted('returnBlock')) sections.push(returnBlockSection(linesOf(facts)))
  if (wanted('handwriting')) sections.push(handwritingSection())
  return {
    kind: 'weekSheet',
    title: 'My week sheet',
    fictional: session.fictional !== null,
    footer,
    pages: null,
    sections,
  }
}

/** The three figures the My week sheet screen shows above its choices, in the words the sheet prints. */
export type WeekSheetFigures = {
  usableTotal: MoneyText
  endLabel: string
  end: MoneyText
  firstShort: string
}

export function weekSheetFigures(session: Session): WeekSheetFigures | null {
  const facts = factsOf(session)
  if (facts === null) return null
  return {
    usableTotal: formatMoney(facts.result.usableTotal, facts.labelOf),
    endLabel: endLabel(facts),
    end: formatMoney(facts.result.endBalance, facts.labelOf),
    firstShort: firstShortText(facts),
  }
}
