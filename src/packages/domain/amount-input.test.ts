// Unit suite amount-input: rows A1 to A30. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import { formatAmount } from './format-money'
import { parseMoney, type MoneyParse, type MoneyParseError } from './parse-money'

const known = (cents: number): MoneyParse => ({ ok: true, amount: { kind: 'known', cents } })
const bad = (error: MoneyParseError): MoneyParse => ({ ok: false, error })
const NOT_ENTERED: MoneyParse = { ok: true, amount: { kind: 'notEntered' } }

function each(inputs: string[], expected: MoneyParse): void {
  for (const input of inputs) expect(parseMoney(input), JSON.stringify(input)).toEqual(expected)
}

describe('parseMoney', () => {
  test('A1 blank is not entered', () => each(['', '   '], NOT_ENTERED))
  test('A2 zero is known', () => each(['0', '000'], known(0)))
  test('A3 whole dollars', () => each(['12'], known(1200)))
  test('A4 one digit after the point is tens of cents', () => each(['12.5'], known(1250)))
  test('A5 two digits after the point', () => each(['12.50'], known(1250)))
  test('A6 a point with no digit after it', () => each(['12.'], known(1200)))
  test('A7 no whole dollars', () => each(['.5', '0.5', '.50'], known(50)))
  test('A8 a dollar sign and spaces', () => each(['$33', '$ 33', '  $33  '], known(3300)))
  test('A9 comma groups', () => each(['1,250', '$1,250', '1250'], known(125000)))
  test('A10 the seed amount', () => each(['731.19', '$731.19'], known(73119)))
  test('A11 comma groups with a fraction', () => each(['1,250.5'], known(125050)))
  test('A12 leading zeros', () => each(['007'], known(700)))
  test('A13 the largest amount', () => each(['999999.99', '999,999.99'], known(99999999)))
  test('A14 seven cents', () => each(['0.07'], known(7)))
  test('A15 too large', () => each(['1000000', '1,000,000', '12345678'], bad('tooLarge')))
  test('A16 leading zeros do not count', () => each(['0000000012'], known(1200)))
  test('A17 too many decimals', () => each(['12.345', '12.500', '.123'], bad('tooManyDecimals')))
  test('A18 negative', () => each(['-5', '−5', '-12.345', '- 5', '-0'], bad('negative')))
  test('A19 a sign and no number', () => each(['-abc', '-'], bad('notANumber')))
  test('A20 letters', () => each(['abc', '12a', 'a12'], bad('notANumber')))
  test('A21 no digit', () => each(['$', '.', '$.'], bad('notANumber')))
  test('A22 a space inside the number', () => each(['12 50', '1 250'], bad('notANumber')))
  test('A23 commas in the wrong place', () =>
    each(['1,25', '12,5', '1,2345', ',123', '1,,250', '1234,567'], bad('notANumber')))
  test('A24 exponent, plus sign, brackets', () => each(['1e3', '+5', '(5)'], bad('notANumber')))
  test('A25 a dollar sign or word in the wrong place', () => each(['5$', '5 USD', '$$5'], bad('notANumber')))
  test('A26 full-width digits', () => each(['１２'], bad('notANumber')))
  test('A27 two points', () => each(['12.5.0', '1.2.3'], bad('notANumber')))
  test('A28 cents add exactly', () => {
    const a = parseMoney('0.1')
    const b = parseMoney('0.2')
    if (!a.ok || !b.ok || a.amount.kind !== 'known' || b.amount.kind !== 'known') throw new Error('not known')
    expect(a.amount.cents + b.amount.cents).toBe(30)
  })
  test('A29 the formatter output reads back to the same cents', () => {
    const cases: [number, string][] = [
      [0, '$0'],
      [50, '$0.50'],
      [1205, '$12.05'],
      [3300, '$33'],
      [125000, '$1,250'],
      [73119, '$731.19'],
    ]
    for (const [cents, text] of cases) {
      expect(formatAmount({ kind: 'known', cents })).toBe(text)
      expect(parseMoney(text)).toEqual(known(cents))
    }
  })
  test('A30 the two choices are not text', () => each(["I don't know", 'No card'], bad('notANumber')))
})
