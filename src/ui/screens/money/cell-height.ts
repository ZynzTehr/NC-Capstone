// src/ui/screens/money/cell-height.ts
// How much taller than the base card a calendar day needs to be on a wide screen (ticket 63, decision 3: the day's money
// figure is always fully inside the box). A day's contents sit over its card, so what they hold never makes the card taller;
// this adds up the contents in pixels at 16 pixel text and says how many half rems to add. Pure arithmetic on what the day
// holds, no measuring, so the same day is the same height at every width: the count line and the Pay chip wrap in a narrow
// card, and the taller height holds the wrapped case.
import type { GridCell } from '../../../packages/domain'

/** What the arithmetic reads of a day. */
export type CellFields = Pick<
  GridCell,
  'kind' | 'listedCount' | 'short' | 'firstShort' | 'payExpected' | 'payCounted' | 'includesPay' | 'planEnd' | 'figure'
>

/** The card's own height at 16 pixel text, in pixels: 6.125 rem. */
export const BASE_PX = 98

/** A step of the grown height: half a rem. */
export const STEP_PX = 8

/** The most steps a day can grow; the biggest is the first short day with three costs and a Pay chip. */
export const MAX_STEPS = 14

/** A sum this close to the base card is the base card: two lines of costs over a figure come to 98.1 and have always fit. */
const TOLERANCE_PX = 0.5

const DATE_STRIP_PX = 23
const NAME_LINE_PX = 13.8
const NAMES_GAP_PX = 3
const RULE_PX = 3.5
const FIGURE_PX = 24
const FIGURE_AND_WORD_PX = 43
const FIGURE_GAP_AFTER_NAMES_PX = 3
const FIGURE_GAP_AFTER_DATE_PX = 8
const PAY_CHIP_PX = 46
/** The words With pay under a later day's figure: 0.6875 rem at a line height of 1.1. */
const WITH_PAY_PX = 12.1
/** The last plan day's bottom padding is 26 pixels where any other day's is 5: the Plan ends bar sits under the contents. */
const PLAN_END_BAR_PX = 21

/** Pixels of the card's border: the first short day's double border is 5, a short or pay day 2, any other 1.5. */
function borderPx(cell: CellFields): number {
  if (cell.firstShort) return 5
  return cell.short || cell.payExpected ? 2 : 1.5
}

/** The lines the day's costs take: none, one for one cost, two for two or more (the count line wraps in a narrow card). */
function nameLines(cell: CellFields): number {
  if (cell.listedCount === 0) return 0
  return cell.listedCount === 1 ? 1 : 2
}

/** What the day's contents need, in pixels. */
export function neededPx(cell: CellFields): number {
  const border = borderPx(cell)
  const lines = nameLines(cell)
  const names = lines === 0 ? 0 : NAMES_GAP_PX + lines * NAME_LINE_PX + RULE_PX
  // A day with no cost and no short word centres its figure, so it needs no gap above it.
  const figureGap = lines > 0 ? FIGURE_GAP_AFTER_NAMES_PX : cell.short ? FIGURE_GAP_AFTER_DATE_PX : 0
  const figure = cell.figure === null ? 0 : figureGap + (cell.short ? FIGURE_AND_WORD_PX : FIGURE_PX)
  const chip = cell.payExpected ? PAY_CHIP_PX : 0
  // The two words show on a day whose figure counts the pay and that is not itself the pay day that counted.
  const withPay = cell.includesPay && !cell.payCounted ? WITH_PAY_PX : 0
  // A last day with no cost, no Pay chip and no With pay is left as it was: its figure is centred and has always cleared the
  // bar. A Pay chip or the words With pay sit under the figure, so they need the bar's room as a cost does.
  const bar = cell.planEnd && (lines > 0 || cell.payExpected || withPay > 0) ? PLAN_END_BAR_PX : 0
  return 6 + border + DATE_STRIP_PX + names + figure + chip + withPay + 5 + bar + border
}

/** The half rems a wide day grows by: 0 for a day that fits the base card. */
export function growSteps(cell: CellFields): number {
  if (cell.kind !== 'day') return 0
  const over = neededPx(cell) - BASE_PX
  return over <= TOLERANCE_PX ? 0 : Math.min(MAX_STEPS, Math.ceil(over / STEP_PX))
}
