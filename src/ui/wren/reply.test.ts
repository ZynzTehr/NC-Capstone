// Unit suite reply: rows CX1, CX3 and CX6 to CX8 of ticket 58 as logic, and the rule that an entry with no thing to point at
// says nothing about a screen. The browser rows are in e2e/wren.spec.ts.
import { describe, expect, test } from 'vite-plus/test'
import { ENTRIES, pointedScreens } from './answers'
import { answerFor } from './match'
import { pointFor, replyFor, replyForChip, type Facts } from './reply'
import { GUIDED_TARGET_STEP, guidedTargetArrives, LATER_STEP_TARGETS, MARKED_SCREENS, type TargetId } from './targets'

const facts = (present: string[], open: string[], absent: readonly string[] = []): Facts => ({
  present: (id) => present.includes(id),
  canShow: (to) => open.includes(to),
  arrives: (id) => !absent.includes(id),
})

/** Facts for a guided start that reopens on `step`, with the guided start and Enter able to open and nothing drawn yet. */
const heldAt = (step: number): Facts => ({
  present: () => false,
  canShow: (to) => ['guided', 'enter'].includes(to),
  arrives: (id: TargetId) => guidedTargetArrives(id, step),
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
  })
  test('CX8 an entry whose screen can open offers the hop to its thing, on every screen the stage C marks', () => {
    expect(pointFor('W12', 'enter', facts([], ['guided']))).toEqual({
      kind: 'hop',
      to: 'guided',
      target: 'guided-skip',
    })
    expect(pointFor('W45', 'picture', facts([], ['week-sheet']))).toEqual({
      kind: 'hop',
      to: 'week-sheet',
      target: 'sheet-sections',
    })
    expect(pointFor('W55', 'start', facts([], ['food']))).toEqual({ kind: 'hop', to: 'food', target: 'food-zip' })
    expect(pointFor('W52', 'start', facts([], ['clear']))).toEqual({ kind: 'hop', to: 'clear', target: 'clear-button' })
  })
  test('CX9 a thing a person does not find on arriving is never offered as a hop, so the next screen gets its turn', () => {
    // W17 (bank) lists the guided start first, but its bank option sits on a later step: from Start on an empty session the hop
    // goes to Enter money and costs, which always has it.
    expect(pointFor('W17', 'start', facts([], ['guided', 'enter'], LATER_STEP_TARGETS))).toEqual({
      kind: 'hop',
      to: 'enter',
      target: 'enter-bank',
    })
    expect(pointFor('W16', 'start', facts([], ['guided', 'enter'], LATER_STEP_TARGETS))).toEqual({
      kind: 'hop',
      to: 'enter',
      target: 'enter-pay',
    })
    // W15 names only the guided start's later step: the screen opens, so it is not "closed", and there is no button.
    expect(pointFor('W15', 'enter', facts([], ['guided'], LATER_STEP_TARGETS))).toBeNull()
    // Clear with no work held and Record with nothing saved draw no such thing on arrival, so they offer no button either.
    expect(pointFor('W52', 'start', facts([], ['clear'], ['clear-button']))).toBeNull()
    expect(pointFor('W42', 'picture', facts([], ['record'], ['record-choose']))).toBeNull()
  })
  test('CX9 the guided start opens on the step the person left, so a hop to its thing is offered only when that step has it', () => {
    // A held slot at step 3 (answered something on step 1, pressed Next twice, then went to the Food tab): W13's day 1 line and
    // W12's skip button are on step 1, and the bank option is on step 2, so none arrives: W13 and W17 go to Enter money and costs.
    expect(pointFor('W13', 'food', heldAt(3))).toEqual({ kind: 'hop', to: 'enter', target: 'enter-day1' })
    // W12 names only the guided start: it opens, so it is not "closed", and there is no button.
    expect(pointFor('W12', 'food', heldAt(3))).toBeNull()
    expect(pointFor('W17', 'food', heldAt(3))).toEqual({ kind: 'hop', to: 'enter', target: 'enter-bank' })
    // The same asks with the slot held at step 1 or at the step that has the thing go to the guided start.
    expect(pointFor('W13', 'food', heldAt(1))).toEqual({ kind: 'hop', to: 'guided', target: 'guided-day1' })
    expect(pointFor('W17', 'food', heldAt(2))).toEqual({ kind: 'hop', to: 'guided', target: 'guided-bank' })
    expect(pointFor('W16', 'food', heldAt(5))).toEqual({ kind: 'hop', to: 'guided', target: 'guided-income' })
    expect(pointFor('W16', 'food', heldAt(4))).toEqual({ kind: 'hop', to: 'enter', target: 'enter-pay' })
  })
  test('the later-step list names exactly the guided targets that are not on step 1', () => {
    const later = Object.entries(GUIDED_TARGET_STEP).filter(([, step]) => step !== 1)
    expect(later.map(([id]) => id).toSorted()).toEqual(LATER_STEP_TARGETS.toSorted())
    for (const id of LATER_STEP_TARGETS) expect(guidedTargetArrives(id, 1)).toBe(false)
  })
  test('every screen an entry points at has its marks placed, so no answer is left without its hop', () => {
    for (const entry of ENTRIES) {
      // The About dialog is not a screen the shell opens, so no hop goes there.
      for (const screen of pointedScreens(entry).filter((own) => own !== 'about'))
        expect(MARKED_SCREENS, `${entry.id} on ${screen}`).toContain(screen)
    }
  })
  test('an entry with two screens hops to the first one that can open', () => {
    expect(pointFor('W13', 'picture', facts([], ['enter']))).toEqual({ kind: 'hop', to: 'enter', target: 'enter-day1' })
    // The guided start is the entry's first screen and it is marked now, so it wins when it can open.
    expect(pointFor('W13', 'picture', facts([], ['guided', 'enter']))).toEqual({
      kind: 'hop',
      to: 'guided',
      target: 'guided-day1',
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
  test('stage F credit points: W67 hops to credit, W61 to W66 point only on credit-route and never hop, OO3 hops to credit', () => {
    expect(pointFor('W67', 'credit', facts(['credit-questions'], []))).toEqual({
      kind: 'here',
      target: 'credit-questions',
    })
    expect(pointFor('W67', 'start', facts([], ['credit']))).toEqual({
      kind: 'hop',
      to: 'credit',
      target: 'credit-questions',
    })
    expect(pointFor('W67', 'credit-route', facts([], ['credit']))).toEqual({
      kind: 'hop',
      to: 'credit',
      target: 'credit-questions',
    })
    expect(pointFor('W61', 'credit-route', facts(['credit-word-bureau'], []))).toEqual({
      kind: 'here',
      target: 'credit-word-bureau',
    })
    expect(pointFor('W61', 'credit-route', facts([], []))).toBeNull()
    expect(pointFor('W61', 'credit', facts([], ['credit-route']))).toBeNull()
    expect(pointFor('W61', 'start', facts([], ['credit-route']))).toBeNull()
    expect(replyFor(answerFor('I was scammed', 'start'), 'start', facts([], ['credit']))).toEqual({
      kind: 'refusal',
      id: 'OO3',
      point: { kind: 'hop', to: 'credit', target: 'credit-questions' },
    })
    expect(replyFor(answerFor('I was scammed', 'credit'), 'credit', facts(['credit-questions'], ['credit']))).toEqual({
      kind: 'refusal',
      id: 'OO3',
      point: { kind: 'here', target: 'credit-questions' },
    })
    expect(replyFor(answerFor('I was scammed', 'about'), 'about', facts([], []))).toEqual({
      kind: 'refusal',
      id: 'OO3',
    })
  })
})
