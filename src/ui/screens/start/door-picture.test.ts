// src/ui/screens/start/door-picture.test.ts
// Unit suite door-picture: rows DP1 to DP3, and rows ST4 and ST5 of ticket 57 (DP4, the food door, is gone with its picture). The picture on Start's money door is Dana's own calendar, read from the same
// forecast the money picture reads, so it cannot disagree with the example.
import { describe, expect, test } from 'vite-plus/test'
import { creditQuestionWords, register, type Register } from '../../../packages/content/index'
import * as doorPicture from './door-picture'
import { creditDoorPicture, moneyDoorPicture } from './door-picture'

describe('the money door picture', () => {
  const picture = moneyDoorPicture()
  test('DP1 it is titled with the plan month and tagged as a fictional example', () => {
    expect(picture.title).toBe('December 2026')
    expect(picture.tag).toBe('FICTIONAL EXAMPLE')
  })
  test("DP2 the fourteen plan days carry Dana's end-of-day figures, the last four of them short", () => {
    const plan = picture.cells.filter((cell) => cell.kind !== 'outside')
    expect(plan.map((cell) => cell.figure)).toEqual([
      '$153',
      '$143',
      '$133',
      '$123',
      '$53',
      '$43',
      '$33',
      '$23',
      '$13',
      '$3',
      '−$7',
      '−$17',
      '−$27',
      '−$37',
    ])
    expect(plan.map((cell) => cell.kind === 'short')).toEqual([...Array(10).fill(false), ...Array(4).fill(true)])
  })
  test('DP3 three weeks of seven cells: two days before the plan and five after it, with no figure', () => {
    expect(picture.cells).toHaveLength(21)
    expect(picture.cells.slice(0, 2).map((cell) => cell.kind)).toEqual(['outside', 'outside'])
    expect(picture.cells.slice(16).map((cell) => cell.kind)).toEqual(Array(5).fill('outside'))
    expect(picture.cells.filter((cell) => cell.kind === 'outside').every((cell) => cell.figure === '')).toBe(true)
  })
})

/** The shipped register with the named credit routes withdrawn, and every other credit route live. */
const without = (...gone: string[]): Register =>
  register.map((record) =>
    record.kind === 'creditRoute' ? { ...record, withdrawn: gone.includes(record.id) } : record,
  )

describe('the credit door picture, rows ST4 and ST5 of ticket 57', () => {
  test('ST4 the food door has no picture: no FOOD_DOOR_LINES export, and the money door is as it was', () => {
    expect('FOOD_DOOR_LINES' in doorPicture).toBe(false)
    expect(moneyDoorPicture().cells).toHaveLength(21)
  })
  test('ST5 with all five live: the question, the pills of the report, the debt and the name, and "and more"', () => {
    expect(creditDoorPicture(without())).toEqual({
      tag: 'SAMPLE',
      question: 'What brings you here?',
      pills: ['I want to see my credit report', 'I see a debt I do not know', 'I think someone used my name'],
      more: 'and more',
    })
  })
  test('ST5 with the debt withdrawn: the report, the name and child support, and "and more"; never the debt', () => {
    expect(creditDoorPicture(without('credit-debt'))).toEqual({
      tag: 'SAMPLE',
      question: 'What brings you here?',
      pills: [
        'I want to see my credit report',
        'I think someone used my name',
        'I have a question about child support',
      ],
      more: 'and more',
    })
  })
  test('ST5 with the report and the debt withdrawn: three routes are live, so no "and more"', () => {
    expect(creditDoorPicture(without('credit-report', 'credit-debt'))).toEqual({
      tag: 'SAMPLE',
      question: 'What brings you here?',
      pills: ['I think someone used my name', 'I have a question about child support', 'I want to protect my name'],
      more: null,
    })
  })
  test('ST5 the shipped register: no pill names a withdrawn route', () => {
    const shown = creditDoorPicture(register).pills
    for (const record of register) {
      if (record.kind !== 'creditRoute' || !record.withdrawn) continue
      const label = creditQuestionWords.choices.find((choice) => choice.id === record.id)?.label
      expect(label).toBeDefined()
      expect(shown).not.toContain(label)
    }
    expect(shown.length).toBeGreaterThan(0)
  })
})
