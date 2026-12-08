// Unit suite back-on-track-picture: rows CK5 to CK8 and CK10 of ticket 43, and the key, rewritten for ticket 64: the pay is
// in the figures from its day, and the green circle's panel carries its own sentence. Expected values are literals.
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

// Ticket 61, stage 3b (U3 A): the screen's own words; the paper keeps the old sentence.
const PAY_DID_NOT_COME = 'If it does not come, remove it or change its day.'

describe('the money picture and the green circle', () => {
  test('CK5 Dana with $70 on Day 13: the panel of Day 13 has the circle sentence, and no other panel does', () => {
    const picture = need(BOT)
    const day13 = panelOf(picture, '2026-12-13')
    expect(day13.ringNote).toBe('Back at $0 or above on this day if the pay I expect comes.')
    for (const panel of picture.panels) if (panel.date !== '2026-12-13') expect(panel.ringNote, panel.date).toBeNull()
    // The day's own figure is the day's own: the $70 is in it, and the panel adds it as its own line.
    expect(day13.moneyAvailable).toEqual({ figure: '−$17 short', lines: [] })
    expect(day13.payCredit).toEqual({ label: 'Pay counted', text: '+$70' })
    expect(day13.moneyLeft).toEqual({ figure: '$43', lines: [] })
    expect(day13.includesPay).toBe(true)
    expect(day13.payNote).toBe(`Counting the expected pay ($70 on Sun Dec 13). ${PAY_DID_NOT_COME}`)
    expect(panelOf(picture, '2026-12-14').payNote).toBe(
      `Counting the expected pay ($70 on Sun Dec 13), from Sun Dec 13. ${PAY_DID_NOT_COME}`,
    )
    expect(panelOf(picture, '2026-12-12').payNote).toBeNull()
    expect(panelOf(picture, '2026-12-12').moneyLeft).toEqual({ figure: '−$17 short', lines: [] })
  })

  test('CK5b the circle on exactly $0 reads $0 and says nothing that means safe', () => {
    const picture = need(withIncome(danaExampleSession, pay(3700, '2026-12-14')))
    expect(panelOf(picture, '2026-12-14').moneyLeft).toEqual({ figure: '$0', lines: [] })
    expect(panelOf(picture, '2026-12-14').ringNote).toBe('Back at $0 or above on this day if the pay I expect comes.')
    expect(marked(picture)).toEqual(['2026-12-14'])
  })

  test('CK6 a day that leaves something out gives a figure with the dagger and the same line as the day', () => {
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
    expect(panel.moneyLeft.figure.startsWith('$')).toBe(true)
    expect(panel.moneyLeft.lines.length).toBeGreaterThan(0)
    expect(picture.legend).toContain(`† ${panel.moneyLeft.lines[0]}`)
    expect(panel.ringNote).not.toBeNull()
  })

  test('CK7 the key lists only the marks the calendar draws, in the mockup order, with the counted pay and the bar after Pay', () => {
    const all = {
      short: true,
      firstShort: true,
      pay: true,
      payCounted: true,
      includesPay: true,
      oneOff: true,
      backOnTrack: true,
    }
    expect(keyWords(all)).toEqual([
      'Short',
      'First short day',
      'Pay expected, not counted',
      'Pay expected, counted',
      'One-off cost',
      'Back at $0 or above if the pay I expect comes',
      'Green bar: figure counts the expected pay',
    ])
    expect(keyWords({ ...all, backOnTrack: false })).toEqual([
      'Short',
      'First short day',
      'Pay expected, not counted',
      'Pay expected, counted',
      'One-off cost',
      'Green bar: figure counts the expected pay',
    ])
    expect(keyWords({ ...all, payCounted: false, includesPay: false, backOnTrack: false })).toEqual([
      'Short',
      'First short day',
      'Pay expected, not counted',
      'One-off cost',
    ])
    expect(keyWords({ ...all, pay: false, payCounted: false, includesPay: false, backOnTrack: false })).toEqual([
      'Short',
      'First short day',
      'One-off cost',
    ])
    expect(
      keyWords({
        short: false,
        firstShort: false,
        pay: false,
        payCounted: false,
        includesPay: false,
        oneOff: false,
        backOnTrack: false,
      }),
    ).toEqual([])
  })

  test('CK8 the pay is in the figures from its day only: the usable total, the tray, the card pocket and the days before it do not move', () => {
    for (const example of [danaExampleSession, reneeExampleSession]) {
      const withPay = need(withIncome(example, pay(7000, '2026-12-13')))
      const without = need(withIncome(example, null))
      expect(withPay.usableTotal).toEqual(without.usableTotal)
      expect(withPay.tray).toEqual(without.tray)
      // Cash pay lands in the cash pocket at the end of the plan, and the card pocket does not move.
      expect(withPay.pockets[0]?.money.figure).not.toBe(without.pockets[0]?.money.figure)
      expect(withPay.pockets.slice(1)).toEqual(without.pockets.slice(1))
      expect(withPay.listDays.slice(0, 12)).toEqual(without.listDays.slice(0, 12))
      expect(figuresOf(withPay)?.slice(0, 12)).toEqual(figuresOf(without)?.slice(0, 12))
      expect(panelMoney(withPay).slice(0, 12)).toEqual(panelMoney(without).slice(0, 12))
      expect(withPay.end).not.toEqual(without.end)
      expect(withPay.headlinePayNote).not.toBeNull()
      expect(without.headlinePayNote).toBeNull()
    }
    // Dana: the end of Day 14 is −$37 without the pay and $33 with it.
    const dana = need(withIncome(danaExampleSession, pay(7000, '2026-12-13')))
    expect(dana.end.money.figure).toBe('$33')
    expect(dana.pockets[0]?.money.figure).toBe('$94')
    expect(dana.headlinePayNote).toBe(
      'These figures count the pay I expect, from Sun Dec 13. Without that pay, Day 14, Mon Dec 14 reads −$37 short.',
    )
  })

  test('CK8b an income with no amount, no day, or a day outside the days drawn draws no circle and no panel sentence', () => {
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
      expect(picture.panels.every((panel) => panel.ringNote === null)).toBe(true)
      expect(picture.calendar?.weeks.flat().some((cell) => cell.name.includes('back at $0 or above'))).toBe(false)
    }
    // A pay after the last day drawn changes no drawn figure and gives no headline note.
    const late = need(withIncome(danaExampleSession, pay(7000, '2026-12-20')))
    expect(figuresOf(late)).toEqual(figuresOf(need(withIncome(danaExampleSession, null))))
    expect(late.headlinePayNote).toBeNull()
    // A pay too small to reach $0 still shows its bar and its sentences, with no circle (CP9).
    const small = need(withIncome(danaExampleSession, pay(1000, '2026-12-13')))
    expect(small.headlinePayNote).not.toBeNull()
    expect(small.payNote[0]).toBe(
      'The green bar under a day means its figure counts the expected pay ($10 on Sun Dec 13), from Sun Dec 13.',
    )
    expect(small.panels.find((panel) => panel.date === '2026-12-13')?.moneyLeft.figure).toBe('−$17 short')
  })

  test('CK10 the list of days reads the same before the pay day, and holds the pay in the days from it', () => {
    const picture = need(BOT)
    const without = need(withIncome(danaExampleSession, null))
    expect(picture.listDays.slice(0, 12)).toEqual(without.listDays.slice(0, 12))
    expect(picture.listDays[12]?.money.figure).toBe('$43')
    expect(picture.listDays[13]?.money.figure).toBe('$33')
    expect(JSON.stringify(picture.listDays)).not.toContain('income')
  })

  test('CK4 not sure: the calendar, the list and the panels run through seven days after the pay day', () => {
    const picture = need({ ...withIncome(danaExampleSession, pay(12000, '2026-12-13')), planLengthUnsure: true })
    expect(picture.listDays.map((day) => day.label).at(-1)).toBe('Day 20, Sun Dec 20')
    expect(picture.listDays).toHaveLength(20)
    expect(picture.panels).toHaveLength(20)
    expect(marked(picture)).toEqual(['2026-12-13'])
    expect(panelOf(picture, '2026-12-13').moneyLeft.figure).toBe('$93')
    const noMark = need({ ...withIncome(danaExampleSession, pay(1000, '2026-12-13')), planLengthUnsure: true })
    // Ticket 53: with no circle the days still run through seven days after the pay day, so its mark shows.
    expect(noMark.listDays).toHaveLength(20)
    expect(noMark.calendar?.weeks.flat().some((cell) => cell.payExpected)).toBe(true)
    // $70 on Day 13 is gone on Day 18, inside the seven days: no circle, and the days run through Day 20.
    const gone = need({ ...BOT, planLengthUnsure: true })
    expect(gone.listDays).toHaveLength(20)
    expect(marked(gone)).toEqual([])
  })

  test('the words say "if the pay I expect comes" and none of them says the money is safe', () => {
    const words = [
      'Back at $0 or above if the pay I expect comes',
      ', back at $0 or above if the pay I expect comes',
      'Back at $0 or above on this day if the pay I expect comes.',
      'Green bar: figure counts the expected pay',
      'Pay expected, counted',
      PAY_DID_NOT_COME,
    ]
    for (const text of words) {
      expect(findBannedPhrases(text)).toEqual([])
      for (const banned of ['safe', 'covered', 'fine', 'all set', 'guaranteed', 'will be back', 'you are']) {
        expect(text.toLowerCase()).not.toContain(banned)
      }
    }
  })
})
