// Unit suite reply: rows CX1, CX3, CX6, CX7 and CX8 of ticket 58 as logic, and the rule that an entry with no thing to point at
// says nothing about a screen. The browser rows are in e2e/wren.spec.ts.
import { describe, expect, test } from 'vite-plus/test'
import { answerFor } from './match'
import { pointFor, replyFor, replyForChip, type Facts } from './reply'

const facts = (present: string[], open: string[]): Facts => ({
  present: (id) => present.includes(id),
  canShow: (to) => open.includes(to),
})

describe('what an answer does about its target', () => {
  test('an entry of this screen points at its thing when the thing is on the page, and at nothing when it is not', () => {
    expect(pointFor('W18', 'enter', facts(['enter-plan-end'], []))).toEqual({ kind: 'here', target: 'enter-plan-end' })
    expect(pointFor('W18', 'enter', facts([], []))).toBeNull()
  })
  test('an entry for every screen points at the thing on whatever screen the person is on', () => {
    expect(pointFor('W02', 'picture', facts(['foot-saved'], []))).toEqual({ kind: 'here', target: 'foot-saved' })
  })
  test('CX1 an entry of another screen offers the hop when that screen can open', () => {
    expect(pointFor('W26', 'enter', facts([], ['picture']))).toEqual({
      kind: 'hop',
      to: 'picture',
      target: 'picture-first-short',
    })
  })
  test('CX3 an entry of a screen that cannot open says so and offers no hop', () => {
    expect(pointFor('W26', 'start', facts([], []))).toEqual({ kind: 'closed' })
    expect(pointFor('W26', 'start', facts([], ['start']))).toEqual({ kind: 'closed' })
  })
  test('CX6 and CX7 an entry whose only screen cannot open says so, marked or not', () => {
    // W55 names the food screen, which cannot open without a place; W12 names the guided start, which opens only on an empty session.
    expect(pointFor('W55', 'start', facts([], []))).toEqual({ kind: 'closed' })
    expect(pointFor('W12', 'enter', facts([], []))).toEqual({ kind: 'closed' })
    expect(pointFor('W55', 'start', facts([], ['food']))).toBeNull()
  })
  test('a screen whose marks are not placed yet is no hop: Wren answers in words there', () => {
    expect(pointFor('W12', 'enter', facts([], ['guided']))).toBeNull()
    expect(pointFor('W45', 'picture', facts([], ['week-sheet']))).toBeNull()
  })
  test('an entry with two screens hops to the first marked one that can open', () => {
    expect(pointFor('W13', 'picture', facts([], ['enter']))).toEqual({ kind: 'hop', to: 'enter', target: 'enter-day1' })
    expect(pointFor('W13', 'picture', facts([], ['guided', 'enter']))).toEqual({
      kind: 'hop',
      to: 'enter',
      target: 'enter-day1',
    })
  })
  test('an entry that names no thing says nothing about a screen, and an About entry has no hop', () => {
    expect(pointFor('W14', 'start', facts([], []))).toBeNull()
    expect(pointFor('W58', 'enter', facts([], ['enter']))).toBeNull()
  })
  test('a reply keeps the near answer, and a refusal and no answer carry no point', () => {
    expect(replyFor(answerFor('do I owe this', 'guided'), 'guided', facts([], []))).toEqual({
      kind: 'refusal',
      id: 'OO1',
    })
    expect(replyFor(answerFor('xyzzy', 'guided'), 'guided', facts([], []))).toEqual({ kind: 'none' })
    expect(replyForChip('W06', 'start', facts(['start-money'], []))).toEqual({
      kind: 'entry',
      id: 'W06',
      point: { kind: 'here', target: 'start-money' },
      alt: null,
    })
  })
})
