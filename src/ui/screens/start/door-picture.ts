// src/ui/screens/start/door-picture.ts
// The pictures on Start's two doors, the money door and the credit door. No React and no CSS import, so a unit test can reach it.
import {
  creditChoices,
  creditQuestionWords,
  creditStartWords,
  register,
  type Register,
} from '../../../packages/content/index'
import { danaExampleSession } from '../../../packages/domain'
import { fictionalTagText } from '../../parts/eyebrow-words'
import { moneyPicture } from '../money/money-picture'

export type DoorCell = { kind: 'outside' | 'day' | 'short'; figure: string }
export type MoneyDoor = { title: string; tag: string; cells: DoorCell[] }

/** The word the formatter puts after a figure below zero. The picture draws the figure alone and hatches the cell. */
const SHORT_TAIL = ' short'

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

/** The picture on the money door: Dana's calendar in the weeks round her plan, three weeks from the Sunday before it
 *  starts. Each plan day holds the figure the money picture shows for that day, read from the same forecast. The picture
 *  is for the eye alone and the screen hides it from assistive technology. */
export function moneyDoorPicture(): MoneyDoor {
  const picture = moneyPicture(danaExampleSession)
  const start = danaExampleSession.plan?.start
  if (picture === null || start === undefined) throw new Error('the Dana example holds no plan')
  const [year, month, day] = start.split('-').map(Number)
  const before = new Date(year ?? 0, (month ?? 1) - 1, day).getDay()
  const days: DoorCell[] = picture.days.map((entry) => {
    const short = entry.money.figure.endsWith(SHORT_TAIL)
    return {
      kind: short ? 'short' : 'day',
      figure: short ? entry.money.figure.slice(0, -SHORT_TAIL.length) : entry.money.figure,
    }
  })
  const outside: DoorCell = { kind: 'outside', figure: '' }
  const total = Math.ceil((before + days.length) / 7) * 7
  const cells = [
    ...Array.from({ length: before }, () => outside),
    ...days,
    ...Array.from({ length: total - before - days.length }, () => outside),
  ]
  const name = MONTHS[(month ?? 1) - 1] ?? ''
  return { title: `${name} ${String(year)}`, tag: fictionalTagText(danaExampleSession.fictional ?? 'dana'), cells }
}

export type CreditDoor = { tag: string; question: string; pills: string[]; more: string | null }

/** The order the three pills are taken in: the report, the debt, then the name, ahead of child support and protection. */
const PILL_ORDER = ['credit-report', 'credit-debt', 'credit-identity', 'credit-support', 'credit-protect']

/** The picture on the credit door: the first question of the section, three of its live choices as pills, and "and more" when
 *  more than three routes are live. A withdrawn route is never a pill (ticket 57, decision 17). The picture is for the eye
 *  alone and the screen hides it from assistive technology. */
export function creditDoorPicture(from: Register = register): CreditDoor {
  const live = creditChoices('', from)
  const ordered = PILL_ORDER.flatMap((id) => live.filter((choice) => choice.id === id))
  return {
    tag: creditStartWords.doorTag,
    question: creditQuestionWords.question,
    pills: ordered.slice(0, 3).map((choice) => choice.label),
    more: live.length > 3 ? creditStartWords.andMore : null,
  }
}
