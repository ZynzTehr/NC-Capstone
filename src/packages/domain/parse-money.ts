// src/packages/domain/parse-money.ts
import type { Cents } from './types'

export type MoneyParseError = 'notANumber' | 'negative' | 'tooManyDecimals' | 'tooLarge'
export type MoneyParse =
  | { ok: true; amount: { kind: 'known'; cents: Cents } | { kind: 'notEntered' } }
  | { ok: false; error: MoneyParseError }

// An optional $, optional spaces, whole dollars (plain digits, or comma groups of three), an optional point with
// digits. Whole dollars may be missing when a point and a digit follow. A point with no digit needs whole dollars.
const SHAPE = /^\$? *(?:([0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)(?:\.([0-9]*))?|\.([0-9]+))$/

const SIGNS = ['-', '−']

/** Reads what a person typed in an amount box. The work is done on integers parsed from digit text. */
export function parseMoney(text: string): MoneyParse {
  const trimmed = text.trim()
  if (trimmed === '') return { ok: true, amount: { kind: 'notEntered' } }
  const first = trimmed.charAt(0)
  if (SIGNS.includes(first)) {
    const rest = trimmed.slice(1).trimStart()
    return { ok: false, error: SHAPE.test(rest) ? 'negative' : 'notANumber' }
  }
  const match = SHAPE.exec(trimmed)
  if (match === null) return { ok: false, error: 'notANumber' }
  const whole = (match[1] ?? '').replaceAll(',', '').replace(/^0+/, '')
  const fraction = match[2] ?? match[3] ?? ''
  if (fraction.length > 2) return { ok: false, error: 'tooManyDecimals' }
  if (whole.length > 6) return { ok: false, error: 'tooLarge' }
  const dollars = whole === '' ? 0 : Number.parseInt(whole, 10)
  const cents = fraction === '' ? 0 : Number.parseInt(fraction.padEnd(2, '0'), 10)
  return { ok: true, amount: { kind: 'known', cents: dollars * 100 + cents } }
}
