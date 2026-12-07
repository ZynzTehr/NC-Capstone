// src/ui/screens/credit/credit-steps.ts
// The pure parts of the route screen (ticket 57): the step arithmetic and the lines the code fills. No React and no CSS
// import, so a unit test can reach it. A position is 1 to the number of steps, and one past that is the done screen.
import { creditRouteWords } from '../../../packages/content/index'

/** The step a route opens at: a whole number from 1 to the last step. A step past the last is read as the last. */
export function clampStep(step: number, total: number): number {
  if (!Number.isFinite(step)) return 1
  return Math.min(Math.max(Math.trunc(step), 1), Math.max(total, 1))
}

export function nextPosition(position: number, total: number): number {
  return Math.min(position + 1, total + 1)
}

export function previousPosition(position: number): number {
  return Math.max(position - 1, 1)
}

/** C1: "Step 2 of 4". */
export function stepLabel(position: number, total: number): string {
  return creditRouteWords.stepOf.replaceAll('{n}', String(position)).replaceAll('{total}', String(total))
}

export type Footer = {
  /** C5 on the first step, which leaves the route for the question, and C6 on every other. */
  back: { label: string; leaves: boolean }
  /** C7 with the next step's heading, C8 on the last step, and none on the done screen. */
  next: { label: string } | null
}

/** The footer's two buttons for a position. `headings` are the route's step headings in order. */
export function footerFor(position: number, total: number, headings: string[]): Footer {
  const back =
    position === 1
      ? { label: creditRouteWords.changeAnswer, leaves: true }
      : { label: creditRouteWords.back, leaves: false }
  if (position > total) return { back, next: null }
  if (position === total) return { back, next: { label: creditRouteWords.finish } }
  return { back, next: { label: creditRouteWords.next.replaceAll('{heading}', headings[position] ?? '') } }
}

/** C12, with the route's own words after "the steps for". */
export function doneLine(what: string): string {
  return creditRouteWords.doneLine.replaceAll('{what}', what)
}
