// Unit suite back-on-track-picture: rows CK5 to CK8 and CK10 of ticket 43, and the key. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import {
  danaExampleSession,
  reneeExampleSession,
  type Amount,
  type DatedCost,
  type IncomeExpectation,
  type Session,
} from '../../../packages/domain'
import { findBannedPhrases } from '../../../packages/content/banned-phrases'
import { keyEntries } from './calendar-key'
import { moneyPicture, type MoneyPicture } from './money-picture'

const known = (cents: number): Amount => ({ kind: 'known', cents })
const pay = (cents: number, date: string): IncomeExpectation => ({
  amount: known(cents),
  expectedOn: { kind: 'known', date },
  usableOn: { kind: 'known', date },
  method: 'cash',
  confirmed: 'unknown',
})
const withIncome = (session: Session, income: IncomeExpectation | null): Session => ({ ...session, income })
function need(session: Session): MoneyPicture {
  const picture = moneyPicture(session)
  if (picture === null) throw new Error('no picture')
  return picture
}
const panelOf = (picture: MoneyPicture, date: string) => {
  const found = picture.panels.find((panel) => panel.date === date)
  if (found === undefined) throw new Error(`no panel ${date}`)
  return found
}
const marked = (picture: MoneyPicture): string[] =>
  picture.calendar?.weeks
    .flat()
    .filter((cell) => cell.backOnTrack)
    .map((cell) => cell.date) ?? []
const figuresOf = (p: MoneyPicture) => p.calendar?.weeks.flat().map((cell) => cell.figure)
const panelMoney = (p: MoneyPicture) =>
  p.panels.map((panel) => [panel.moneyAvailable, panel.debitsTotal, panel.moneyLeft])
const BOT = withIncome(danaExampleSession, pay(7000, '2026-12-13'))

const keyWords = (flags: Parameters<typeof keyEntries>[0]) => keyEntries(flags).map((entry) => entry.word)

describe('the money picture and the back-on-track mark', () => {
  test('CK5 Dana with $70 on Day 13: the panel of Day 13 has the line, and no other panel does', () => {
    const picture = need(BOT)
    expect(panelOf(picture, '2026-12-13').ifIncome).toEqual({
      label: 'If my income arrives:',
      money: { figure: '$43', lines: [] },
    })
    for (const panel of picture.panels) if (panel.date !== '2026-12-13') expect(panel.ifIncome, panel.date).toBeNull()
    expect(panelOf(picture, '2026-12-13').moneyLeft).toEqual({ figure: '−$27 short', lines: [] })
  })

  test('CK5b the what-if of exactly $0 reads $0 and says nothing that means safe', () => {
    const picture = need(withIncome(danaExampleSession, pay(3700, '2026-12-14')))
    expect(panelOf(picture, '2026-12-14').ifIncome?.money).toEqual({ figure: '$0', lines: [] })
    expect(marked(picture)).toEqual(['2026-12-14'])
  })

  test('CK6 a day that leaves something out gives a what-if with the dagger and the same line as the day', () => {
    const costs = [
      ...danaExampleSession.costs,
      {
        id: 'c9',
        label: 'Phone',
        amount: { kind: 'unknown' },
        schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
        permitted: 'cash',
        assigned: 'cash',
        kind: 'everyday',
        issuer: 'notApplicable',
        paid: [],
      } satisfies DatedCost,
    ]
    const session: Session = { ...withIncome(danaExampleSession, pay(7000, '2026-12-13')), costs }
    const picture = need(session)
    const panel = panelOf(picture, '2026-12-13')
    expect(panel.ifIncome?.money.figure.startsWith('$')).toBe(true)
    expect(panel.ifIncome?.money.lines.length).toBeGreaterThan(0)
    expect(panel.ifIncome?.money.lines).toEqual(panel.moneyLeft.lines)
    expect(picture.legend).toContain(`† ${panel.moneyLeft.lines[0]}`)
  })

  test('CK7 the key lists only the marks the calendar draws, in the mockup order', () => {
    const all = { short: true, firstShort: true, pay: true, oneOff: true, backOnTrack: true }
    expect(keyWords(all)).toEqual([
      'Short',
      'First short day',
      'Pay expected, not counted',
      'One-off cost',
      'Back on track if my income arrives',
    ])
    expect(keyWords({ ...all, backOnTrack: false })).toEqual([
      'Short',
      'First short day',
      'Pay expected, not counted',
      'One-off cost',
    ])
    expect(keyWords({ ...all, pay: false, backOnTrack: false })).toEqual(['Short', 'First short day', 'One-off cost'])
    expect(
      keyWords({ ...all, short: false, firstShort: false, pay: false, oneOff: false, backOnTrack: false }),
    ).toEqual([])
  })

  test('CK8 every figure of the picture is equal with and without the income', () => {
    for (const example of [danaExampleSession, reneeExampleSession]) {
      const withPay = need(withIncome(example, pay(7000, '2026-12-13')))
      const without = need(withIncome(example, null))
      expect(withPay.end).toEqual(without.end)
      expect(withPay.firstShort).toEqual(without.firstShort)
      expect(withPay.howLong).toEqual(without.howLong)
      expect(withPay.howLongLegend).toEqual(without.howLongLegend)
      expect(withPay.tray).toEqual(without.tray)
      expect(withPay.usableTotal).toEqual(without.usableTotal)
      expect(withPay.pockets).toEqual(without.pockets)
      expect(withPay.listDays).toEqual(without.listDays)
      expect(withPay.days).toEqual(without.days)
      expect(figuresOf(withPay)).toEqual(figuresOf(without))
      expect(panelMoney(withPay)).toEqual(panelMoney(without))
    }
  })

  test('CK8b an income with no amount, no day, or a day outside the days drawn draws no mark and no panel line', () => {
    const none: (IncomeExpectation | null)[] = [
      null,
      { ...pay(7000, '2026-12-13'), amount: { kind: 'unknown' } },
      { ...pay(7000, '2026-12-13'), expectedOn: { kind: 'unknown' }, usableOn: { kind: 'unknown' } },
      pay(7000, '2026-12-20'),
      pay(1000, '2026-12-13'),
    ]
    for (const income of none) {
      const picture = need(withIncome(danaExampleSession, income))
      expect(marked(picture)).toEqual([])
      expect(picture.panels.every((panel) => panel.ifIncome === null)).toBe(true)
      expect(picture.calendar?.weeks.flat().some((cell) => cell.name.includes('back on track'))).toBe(false)
    }
  })

  test('CK10 the list of days reads the same with and without the mark', () => {
    const picture = need(BOT)
    expect(picture.listDays).toEqual(need(withIncome(danaExampleSession, null)).listDays)
    expect(JSON.stringify(picture.listDays)).not.toContain('income')
  })

  test('CK4 not sure: the calendar, the list and the panels run through seven days after the pay day', () => {
    const picture = need({ ...withIncome(danaExampleSession, pay(12000, '2026-12-13')), planLengthUnsure: true })
    expect(picture.listDays.map((day) => day.label).at(-1)).toBe('Day 20, Sun Dec 20')
    expect(picture.listDays).toHaveLength(20)
    expect(picture.panels).toHaveLength(20)
    expect(marked(picture)).toEqual(['2026-12-13'])
    expect(panelOf(picture, '2026-12-13').ifIncome?.money.figure).toBe('$93')
    const noMark = need({ ...withIncome(danaExampleSession, pay(1000, '2026-12-13')), planLengthUnsure: true })
    // Ticket 53: with no ring the days still run through seven days after the pay day, so its mark shows.
    expect(noMark.listDays).toHaveLength(20)
    expect(noMark.calendar?.weeks.flat().some((cell) => cell.payExpected)).toBe(true)
    // $70 on Day 13 is gone on Day 18, inside the seven days: no ring, and the days run through Day 20.
    const gone = need({ ...BOT, planLengthUnsure: true })
    expect(gone.listDays).toHaveLength(20)
    expect(marked(gone)).toEqual([])
  })

  test('the words say "if my income arrives" and none of them says the money is safe', () => {
    const words = [
      'Back on track if my income arrives',
      ', back on track if my income arrives',
      'If my income arrives:',
    ]
    for (const text of words) {
      expect(findBannedPhrases(text)).toEqual([])
      for (const banned of ['safe', 'covered', 'fine', 'all set', 'guaranteed', 'will be back', 'you are']) {
        expect(text.toLowerCase()).not.toContain(banned)
      }
    }
  })
})
