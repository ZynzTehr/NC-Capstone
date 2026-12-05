// Row MP8 of ticket 45: the sheet's cost lines for a monthly cost, and the carried list under First gap.
import { describe, expect, test } from 'vite-plus/test'
import { countedOn, phoneInput, rentInput, run, sessionOf, known } from '../domain/monthly-test-support'
import type { Session } from '../domain'
import { checkLine, returnLines, weekSheet, type WeekSheetOptions } from './week-sheet'
import type { Block, SheetModel } from './types'

const FOOTER = { siteUrl: 'site.invalid', printDate: '2026-12-02', versions: [] }
const FIRST_GAP: WeekSheetOptions = { sections: ['firstGap', 'returnBlock'], applicationFacts: [] }
const TAIL = 'Can be paid by: Cash only; Paid from: Cash; Kind: Another bill'

const costLines = (session: Session) => {
  const found = returnLines(session)
  if (found === null) throw new Error('no lines')
  return found.filter((line) => /^\d+$/.test(line.number) && Number(line.number) >= 9).map((l) => [l.number, l.value])
}
const R = sessionOf(100000, [rentInput()])

describe('the sheet of a monthly cost', () => {
  test('MP8 line 9 of MP1, the monthly line of MP3, the two lines of MP4', () => {
    expect(costLines(R)).toEqual([['9', `$600; Every month on the 1st, from Day 1, Tue Dec 1; ${TAIL}`]])
    const counted = countedOn(R, '2026-12-08', 40000)
    const paid = run(counted, { type: 'markPaid', costId: 'c1', on: '2026-12-01' })
    expect(costLines(paid)).toEqual([['9', `$600; Every month on the 1st, from Fri Jan 1, 2027; ${TAIL}`]])
    expect(costLines(counted)).toEqual([
      ['9', `$600; One day: Day 1, Tue Dec 1; ${TAIL}`],
      ['10', `$600; Every month on the 1st, from Fri Jan 1, 2027; ${TAIL}`],
    ])
  })

  test('MP8 the clamped first due date of MP6 is one monthly line that names the 31st', () => {
    const session = run(
      sessionOf(
        100000,
        [phoneInput({ amount: known(4000), schedule: { kind: 'monthly', dayOfMonth: 31, first: '2027-01-31' } })],
        { lengthDays: 21, start: '2027-01-25' },
      ),
      {
        type: 'replaceSnapshot',
        asOf: '2027-02-05',
        snapshot: { time: null, cash: known(100000), card: { amount: { kind: 'notApplicable' }, access: 'unknown' } },
      },
      { type: 'markPaid', costId: 'c1', on: '2027-01-31' },
    )
    const tail = 'Can be paid by: Cash only; Paid from: Cash; Kind: Everyday (food, transport or contact)'
    expect(costLines(session)).toEqual([['9', `$40; Every month on the 31st, from Sun Feb 28, 2027; ${tail}`]])
  })

  test('First gap lists the carried rent under the monthly heading, with the counting sentence', () => {
    const model: SheetModel | null = weekSheet(R, FIRST_GAP, FOOTER)
    if (model === null) throw new Error('no sheet')
    const gap = model.sections.find((section) => section.id === 'firstGap')
    const blocks: Block[] = gap?.blocks ?? []
    const fields = blocks.filter((block) => block.kind === 'fields')
    expect(fields.map((block) => block.heading)).toContain('Monthly costs carried past the plan end')
    const text = JSON.stringify(blocks)
    expect(text).toContain('$600, each month through Sat May 1, 2027')
    expect(text).toContain('A monthly cost keeps coming due on the same day of each month')
  })

  test('the printed calendar lists Rent in the cell of Day 1 and of no other day of the plan', () => {
    const model = weekSheet(R, { sections: ['costs'], applicationFacts: [] }, FOOTER)
    if (model === null) throw new Error('no sheet')
    const calendar = model.sections.flatMap((section) => section.blocks).find((block) => block.kind === 'calendar')
    if (calendar === undefined || calendar.kind !== 'calendar') throw new Error('no calendar block')
    const cells = calendar.weeks.flat().filter((cell) => cell.actualLine)
    expect(cells).toHaveLength(14)
    expect(cells[0]?.oneOff).toEqual(['Rent −$600'])
    expect(cells.slice(1).every((cell) => cell.oneOff.length === 0)).toBe(true)
  })

  test('the Check line of Rent is the figures of the forecast', () => {
    expect(checkLine(R)).toContain('End of plan, Day 14')
  })
})
