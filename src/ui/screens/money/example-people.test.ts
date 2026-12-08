// src/ui/screens/money/example-people.test.ts
// Unit suite example-people: rows EX2 to EX10 of ticket 63. The six made-up people the Examples screen adds to Dana and Renee,
// each read through the money picture and the resume code. Every expected value is a literal from
// .scratch/first-build/team/prototypes/2026-12-07/personas/figures.md, which the app computed and a separate checker
// recomputed by hand from the inputs and the PRD's rules.
import { describe, expect, test } from 'vite-plus/test'
import {
  apply,
  decodeResume,
  emptySession,
  encodeResume,
  exampleSessions,
  toReturnValues,
  type ExampleId,
  type Session,
} from '../../../packages/domain'
import { findBannedPhrases } from '../../../packages/content/banned-phrases'
import { moneyPicture, type MoneyPicture } from './money-picture'

type Person = {
  usable: string
  lead: { kind: string; poster: string | null; sub: string | null }
  end: string
  firstShortDate: string | null
  ring: { date: string; figure: string } | null
  pays: string[]
  afterPlan: string | null
  runsShort: string | null
  code: { words: number; lines: number }
  /** "Costs that day" of every plan day, in order. */
  costs: string[]
  /** "Left at the end" of every plan day, in order. */
  left: string[]
}

const CAST: Record<'alma' | 'tomas' | 'wendell' | 'noor' | 'lena' | 'gus', Person> = {
  alma: {
    usable: '$80',
    lead: { kind: 'date', poster: 'Mon Dec 7', sub: 'Day 7, −$6 short' },
    end: '$88',
    firstShortDate: '2026-12-07',
    ring: { date: '2026-12-10', figure: '$120' },
    pays: ['2026-12-10'],
    afterPlan: null,
    runsShort: 'Cash runs short first: Day 7, Mon Dec 7',
    code: { words: 15, lines: 3 },
    costs: ['−$8', '−$8', '−$8', '−$38', '−$8', '−$8', '−$8', '−$8', '−$8', '−$8', '−$8', '−$8', '−$8', '−$8'],
    left: [
      '$72',
      '$64',
      '$56',
      '$18',
      '$10',
      '$2',
      '−$6 short',
      '−$14 short',
      '−$22 short',
      '$120',
      '$112',
      '$104',
      '$96',
      '$88',
    ],
  },
  tomas: {
    usable: '$180',
    lead: { kind: 'date', poster: 'Sat Dec 12', sub: 'Day 12, −$4 short' },
    end: '−$16 short',
    firstShortDate: '2026-12-12',
    ring: null,
    pays: [],
    afterPlan: null,
    runsShort: 'Cash runs short first: Day 12, Sat Dec 12',
    code: { words: 22, lines: 4 },
    costs: ['−$6', '−$6', '−$6', '−$6', '−$66', '−$6', '−$6', '−$6', '−$58', '−$6', '−$6', '−$6', '−$6', '−$6'],
    left: [
      '$174',
      '$168',
      '$162',
      '$156',
      '$90',
      '$84',
      '$78',
      '$72',
      '$14',
      '$8',
      '$2',
      '−$4 short',
      '−$10 short',
      '−$16 short',
    ],
  },
  wendell: {
    usable: '$200',
    lead: { kind: 'date', poster: 'Thu Dec 10', sub: 'Day 10, −$10 short' },
    end: '$62',
    firstShortDate: '2026-12-10',
    ring: { date: '2026-12-11', figure: '$98' },
    pays: ['2026-12-11'],
    afterPlan: null,
    runsShort: 'Bank runs short first: Day 10, Thu Dec 10',
    code: { words: 20, lines: 4 },
    costs: [
      '−$12',
      '−$12',
      '−$12',
      '−$12',
      '−$12',
      '−$102',
      '−$12',
      '−$12',
      '−$12',
      '−$12',
      '−$12',
      '−$12',
      '−$12',
      '−$12',
    ],
    left: ['$188', '$176', '$164', '$152', '$140', '$38', '$26', '$14', '$2', '−$10 short', '$98', '$86', '$74', '$62'],
  },
  noor: {
    usable: '$650',
    lead: { kind: 'sentence', poster: 'No short day in this plan for the costs listed.', sub: null },
    end: '$20',
    firstShortDate: null,
    ring: null,
    pays: [],
    afterPlan: 'First short day after the plan: Mon Jan 18, 2027',
    runsShort: null,
    code: { words: 17, lines: 3 },
    costs: [
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$36',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$306',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
      '−$36',
      '−$6',
      '−$6',
      '−$6',
      '−$6',
    ],
    left: [
      '$644',
      '$638',
      '$632',
      '$626',
      '$620',
      '$614',
      '$608',
      '$602',
      '$596',
      '$560',
      '$554',
      '$548',
      '$542',
      '$536',
      '$530',
      '$524',
      '$518',
      '$512',
      '$506',
      '$200',
      '$194',
      '$188',
      '$182',
      '$176',
      '$170',
      '$164',
      '$158',
      '$152',
      '$146',
      '$140',
      '$134',
      '$128',
      '$122',
      '$116',
      '$110',
      '$104',
      '$98',
      '$92',
      '$86',
      '$80',
      '$44',
      '$38',
      '$32',
      '$26',
      '$20',
    ],
  },
  lena: {
    usable: '$170',
    lead: { kind: 'date', poster: 'Sat Dec 12', sub: 'Day 12, −$1 short' },
    end: '−$25 short',
    firstShortDate: '2026-12-12',
    ring: null,
    pays: [],
    afterPlan: null,
    runsShort: 'Cash runs short first: Day 11, Fri Dec 11',
    code: { words: 16, lines: 3 },
    costs: [
      '−$12',
      '−$14',
      '−$12',
      '−$12',
      '−$12',
      '−$12',
      '−$12',
      '−$12',
      '−$37',
      '−$12',
      '−$12',
      '−$12',
      '−$12',
      '−$12',
    ],
    left: [
      '$158',
      '$144',
      '$132',
      '$120',
      '$108',
      '$96',
      '$84',
      '$72',
      '$35',
      '$23',
      '$11',
      '−$1 short',
      '−$13 short',
      '−$25 short',
    ],
  },
  gus: {
    usable: '$60',
    lead: { kind: 'figure', poster: null, sub: null },
    end: '−$10 short',
    firstShortDate: '2026-12-13',
    ring: null,
    pays: ['2026-12-13'],
    afterPlan: null,
    runsShort: 'Cash runs short first: Day 13, Sun Dec 13',
    code: { words: 21, lines: 4 },
    costs: ['−$5', '−$5', '−$5', '−$5', '−$5', '−$5', '−$5', '−$5', '−$5', '−$5', '−$5', '−$5', '−$5', '−$5'],
    left: ['$55', '$50', '$45', '$40', '$35', '$30', '$25', '$20', '$15', '$10', '$5', '$0', '−$5 short', '−$10 short'],
  },
}

const NOTES: Record<'alma' | 'tomas' | 'wendell' | 'noor' | 'lena' | 'gus', string> = {
  alma: 'Fictional example. The made-up job pay is expected, and the figures from its day count it. The green circle marks the day it brings the money back to $0 or above. Real pay can come late, or be a different amount, or not come.',
  tomas:
    'Fictional example. Several made-up costs fall on the same day, so that day lists each one. The family contribution is one he chooses to make and could ask to split. Nothing here says anyone would agree.',
  wendell:
    'Fictional example. Only the checking account is counted. The made-up savings stay out of every figure. The made-up pay by direct deposit is expected, and the figures from each pay day count it, because the checking account is counted. Real deposits can arrive on another day.',
  noor: 'Fictional example. The plan is 45 days, so monthly costs show by month and a cost due after the plan end is listed as owed later. Rent and the phone bill come again every month, past the plan end.',
  lena: 'Fictional example. A made-up $90 cash withdrawal with a $2 fee comes after the money was counted, so only the fee is lost. Cash can run short before the total does. This is not a fee schedule. Real fees depend on the actual card agreement.',
  gus: 'Fictional example. Some answers are missing, so the figures say what they leave out. Entering the missing amounts fills them in.',
}

function loaded(example: ExampleId): Session {
  const result = apply(emptySession, { type: 'loadExample', example })
  if (!('session' in result)) throw new Error('loadExample failed')
  return result.session
}
function pictureOf(example: ExampleId): MoneyPicture {
  const picture = moneyPicture(loaded(example))
  if (picture === null) throw new Error('no picture')
  return picture
}
const dayCells = (picture: MoneyPicture) => picture.calendar?.weeks.flat().filter((cell) => cell.kind === 'day') ?? []
const ids = ['alma', 'tomas', 'wendell', 'noor', 'lena', 'gus'] as const
const everyone = ['dana', 'renee', ...ids] as const

describe('the six example people and their figures', () => {
  test.each(ids)('EX2 %s: the headline figures are the hand-checked ones', (id) => {
    const want = CAST[id]
    const picture = pictureOf(id)
    expect(loaded(id).fictional).toBe(id)
    expect(picture.usableTotal.figure).toBe(want.usable)
    expect(picture.lead.kind).toBe(want.lead.kind)
    expect(picture.lead.poster).toBe(want.lead.poster)
    expect(picture.lead.sub).toBe(want.lead.sub)
    expect(picture.end.money.figure).toBe(want.end)
    expect(picture.pocketShort?.label ?? null).toBe(want.runsShort)
    expect(picture.firstShortAfterPlan?.label ?? null).toBe(want.afterPlan)
    expect(dayCells(picture).find((cell) => cell.firstShort)?.date ?? null).toBe(want.firstShortDate)
  })

  test.each(ids)('EX2 %s: every plan day starts, spends and ends at the hand-checked figure', (id) => {
    const want = CAST[id]
    const picture = pictureOf(id)
    expect(picture.panels.map((panel) => panel.debitsTotal.figure.replace('−', ''))).toEqual(
      want.costs.map((cost) => cost.replace('−', '')),
    )
    expect(picture.panels.map((panel) => panel.moneyLeft.figure)).toEqual(want.left)
    // Each day's start is the day before's end.
    for (let at = 1; at < picture.panels.length; at++)
      expect(picture.panels[at]?.moneyAvailable.figure).toBe(want.left[at - 1])
  })

  test.each(ids)('EX2 %s: the note is the ticket text and says Fictional', (id) => {
    const note = pictureOf(id).fictionalNote
    expect(note).toBe(NOTES[id])
    expect(note?.startsWith('Fictional example.')).toBe(true)
    expect(findBannedPhrases(note ?? '')).toEqual([])
  })

  test('EX2 a loaded example that is then edited shows no note, as for Dana', () => {
    const edited = apply(loaded('alma'), {
      type: 'setSnapshot',
      snapshot: {
        time: null,
        cash: { kind: 'known', cents: 1 },
        card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
      },
    })
    if (!('session' in edited)) throw new Error('setSnapshot failed')
    expect(edited.session.fictional).toBe('alma')
    expect(moneyPicture(edited.session)?.fictionalNote).toBeNull()
  })

  test('EX3 Alma: the green circle is on Dec 10 with $120, the pay of $150 is in the figures from that day, and the usable total is $80', () => {
    const picture = pictureOf('alma')
    const rings = dayCells(picture).filter((cell) => cell.backOnTrack)
    expect(rings.map((cell) => cell.date)).toEqual(['2026-12-10'])
    expect(rings[0]?.payExpected).toBe(true)
    expect(rings[0]?.payCounted).toBe(true)
    expect(rings[0]?.name).toContain(', pay expected, counted +$150, back at $0 or above if the pay I expect comes')
    const panel = picture.panels.find((day) => day.date === '2026-12-10')
    expect(panel?.moneyAvailable.figure).toBe('−$22 short')
    expect(panel?.payCredit).toEqual({ label: 'Pay counted', text: '+$150' })
    expect(panel?.moneyLeft.figure).toBe('$120')
    expect(panel?.ringNote).toBe('Back at $0 or above on this day if the pay I expect comes.')
    // The bar is under Dec 10 to 14, and the words With pay are on Dec 11 to 14.
    expect(
      dayCells(picture)
        .filter((cell) => cell.includesPay)
        .map((cell) => cell.date),
    ).toEqual(['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14'])
    expect(picture.usableTotal.figure).toBe('$80')
    expect(picture.headlinePayNote).toBe(
      'These figures count the pay I expect, from Thu Dec 10. Without that pay, Day 14, Mon Dec 14 reads −$62 short.',
    )
  })

  test('EX4 Wendell: the first deposit is Dec 11, short on Dec 10 and the circle on Dec 11; savings are not counted', () => {
    const picture = pictureOf('wendell')
    expect(
      dayCells(picture)
        .filter((cell) => cell.backOnTrack)
        .map((cell) => cell.date),
    ).toEqual(['2026-12-11'])
    const panel = picture.panels.find((day) => day.date === '2026-12-11')
    expect(panel?.moneyLeft.figure).toBe('$98')
    expect(panel?.payCredit).toEqual({ label: 'Pay counted', text: '+$120' })
    expect(
      dayCells(picture)
        .filter((cell) => cell.payExpected)
        .map((cell) => cell.date),
    ).toEqual(CAST.wendell.pays)
    expect(picture.usableTotal.figure).toBe('$200')
    expect(picture.bank.join(' ')).toContain('Savings')
    expect(picture.bank.join(' ')).toContain('$300')
    expect(picture.bank.join(' ').toLowerCase()).toContain('not counted')
  })

  test.each(['tomas', 'noor', 'lena', 'gus'] as const)(
    '%s: no green circle, because no counted pay puts the money back',
    (id) => {
      expect(dayCells(pictureOf(id)).some((cell) => cell.backOnTrack)).toBe(false)
    },
  )

  test('the pay marks are the hand-checked ones: only Alma, Wendell and Gus expect pay', () => {
    for (const id of ids)
      expect(
        dayCells(pictureOf(id))
          .filter((cell) => cell.payExpected)
          .map((cell) => cell.date),
        id,
      ).toEqual(CAST[id].pays)
  })

  test('EX6 Noor: no short day in the plan, rent and the phone bill owed later', () => {
    const picture = pictureOf('noor')
    expect(picture.noShortLine).toBe('No short day in this plan for the costs listed.')
    expect(picture.owedLater).toEqual([
      'Phone: $30 on Wed Feb 10, 2027. Owed later, and not in the end figure.',
      'Rent or housing: $300 on Wed Jan 20, 2027. Owed later, and not in the end figure.',
    ])
    expect(picture.panels).toHaveLength(45)
  })

  test('EX7 Lena: cash runs short on Dec 11, the total on Dec 12, and the $2 fee is a line of Dec 2', () => {
    const picture = pictureOf('lena')
    expect(picture.pocketShort?.label).toBe('Cash runs short first: Day 11, Fri Dec 11')
    expect(picture.firstShort?.label).toBe('First short day: Day 12, Sat Dec 12')
    const dec2 = picture.panels.find((day) => day.date === '2026-12-02')
    expect(dec2?.debits.map((line) => line.text)).toContain('Withdrawal fee −$2')
    expect(dec2?.debitsTotal.figure).toBe('−$14')
  })

  test('EX8 Gus: every figure says what it leaves out, and the unknown phone amount is never zero', () => {
    const picture = pictureOf('gus')
    expect(picture.usableTotal.lines).toEqual(['does not include: card money, access not confirmed'])
    expect(picture.end.money.lines).toEqual([
      'does not include: card money, access not confirmed; Phone, amount not known; Contact, no date',
    ])
    expect(picture.cardAccess).toBe("Card access: I don't know")
    expect(picture.unscheduled).toEqual(['Contact: $15. No date yet, so it is in no figure.'])
    expect(picture.owedLater).toEqual([
      'Rent or housing: $350 on Mon Dec 28, 2026. Owed later, and not in the end figure.',
    ])
  })

  test('Dana and Renee are not changed by the cast: the same sessions, the same first short days', () => {
    expect(pictureOf('dana').lead.poster).toBe('Fri Dec 11')
    expect(pictureOf('dana').usableTotal.figure).toBe('$178')
    expect(pictureOf('dana').end.money.figure).toBe('−$37 short')
    expect(pictureOf('renee').lead.poster).toBe('Sat Dec 12')
    expect(pictureOf('renee').usableTotal.figure).toBe('$150')
    expect(pictureOf('renee').end.money.figure).toBe('−$30 short')
  })

  test('loading each person gives that person and no other, and eight are on offer', () => {
    expect(Object.keys(exampleSessions)).toEqual(['dana', 'renee', 'alma', 'tomas', 'wendell', 'noor', 'lena', 'gus'])
    for (const id of everyone) {
      expect(exampleSessions[id].fictional).toBe(id)
      expect(loaded(id)).toEqual(exampleSessions[id])
    }
  })
})

describe('the resume code of each person', () => {
  test.each(everyone)('EX9 %s: the code round-trips with its mark', (id) => {
    const session = exampleSessions[id]
    const values = toReturnValues(session)
    if (values === null) throw new Error('no values')
    const code = encodeResume(values, id)
    if (!code.ok) throw new Error(code.reason)
    const read = decodeResume(code.words)
    expect(read.ok).toBe(true)
    if (!read.ok) return
    expect(read.fictional).toBe(id)
    expect(read.values).toEqual({ ...values, countedTime: null })
    const sizes: Record<string, { words: number; lines: number }> = {
      ...Object.fromEntries(ids.map((one) => [one, CAST[one].code])),
      dana: { words: 18, lines: 3 },
      renee: { words: 12, lines: 2 },
    }
    expect({ words: code.words.length, lines: code.lines.length }).toEqual(sizes[id])
  })

  test('EX9 no two people share a code', () => {
    const codes = everyone.map((id) => {
      const values = toReturnValues(exampleSessions[id])
      const code = values === null ? null : encodeResume(values, id)
      return code?.ok === true ? code.words.join(' ') : ''
    })
    expect(new Set(codes).size).toBe(8)
    expect(codes.every((code) => code !== '')).toBe(true)
  })
})
