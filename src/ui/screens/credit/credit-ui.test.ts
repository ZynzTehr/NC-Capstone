// src/ui/screens/credit/credit-ui.test.ts
// Unit suite credit-ui: the pure parts of rows RS1 to RS9 of ticket 57: the step arithmetic, the footer's words and the done
// screen's lines. The browser rows are in e2e/credit.spec.ts.
import { describe, expect, test } from 'vite-plus/test'
import { clampStep, doneLine, footerFor, nextPosition, previousPosition, stepLabel } from './credit-steps'

const HEADINGS = ['Use the one official site', 'Ask for all three', 'Read it part by part', 'The words a report uses']

describe('the step arithmetic', () => {
  test('RS9 a step named by a sideways button is read as it is, and one past the last is the last', () => {
    expect(clampStep(1, 4)).toBe(1)
    expect(clampStep(3, 4)).toBe(3)
    expect(clampStep(4, 4)).toBe(4)
    expect(clampStep(9, 4)).toBe(4)
    expect(clampStep(0, 4)).toBe(1)
    expect(clampStep(-2, 4)).toBe(1)
    expect(clampStep(Number.NaN, 4)).toBe(1)
    expect(clampStep(2.5, 4)).toBe(2)
  })
  test('RS2 and RS3 Next moves one step on and Back one step back; the position after the last step is the done screen', () => {
    expect(nextPosition(1, 4)).toBe(2)
    expect(nextPosition(4, 4)).toBe(5)
    expect(nextPosition(5, 4)).toBe(5)
    expect(previousPosition(5)).toBe(4)
    expect(previousPosition(2)).toBe(1)
    expect(previousPosition(1)).toBe(1)
  })
})

describe('the words the code fills', () => {
  test('RS1 the step line is "Step n of total"', () => {
    expect(stepLabel(1, 4)).toBe('Step 1 of 4')
    expect(stepLabel(3, 3)).toBe('Step 3 of 3')
  })
  test('RS1, RS2 and RS6 the footer: C5 and Next with the next heading on step 1, Back in the middle, C8 on the last step', () => {
    expect(footerFor(1, 4, HEADINGS)).toEqual({
      back: { label: 'Change my answer', leaves: true },
      next: { label: 'Next: Ask for all three' },
    })
    expect(footerFor(2, 4, HEADINGS)).toEqual({
      back: { label: 'Back', leaves: false },
      next: { label: 'Next: Read it part by part' },
    })
    expect(footerFor(4, 4, HEADINGS)).toEqual({
      back: { label: 'Back', leaves: false },
      next: { label: 'Finish this route' },
    })
  })
  test('RS7 the done screen keeps Back and has no Next', () => {
    expect(footerFor(5, 4, HEADINGS)).toEqual({ back: { label: 'Back', leaves: false }, next: null })
  })
  test("RS7 the done line is the ticket's with the route's own words", () => {
    expect(doneLine('getting and reading your free reports')).toBe(
      'Those are the steps for getting and reading your free reports. Nothing you did here was saved or sent. Come back when you have an answer.',
    )
  })
})
