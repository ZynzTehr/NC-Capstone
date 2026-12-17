// Rows EW2 and EW3 of ticket 47: the strings P1 to P12 are the table's words, and none promises anything.
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from '../content/banned-phrases'
import { planEndWords, planLengthUnsureLabel, planLengthUnsureNote } from '../domain'
import { continueWords } from '../features/resume/continue-words'
import { planLimitLabel, updateMessages } from '../features/spending-plan/update-form'
import { updateWords } from '../features/spending-plan/update-words'

describe('the plan end strings', () => {
  test('EW2 P1 to P8 word for word', () => {
    expect(planEndWords.label).toBe('When does this plan end?')
    expect(planEndWords.hint).toBe('Choose a later date when pay is delayed. A plan can run up to 180 days.')
    expect(planLengthUnsureLabel).toBe("I'm not sure. Show me how long my money will last")
    expect(planLengthUnsureNote).toBe('Set to 14 days. The picture shows how long it lasts.')
    expect(planEndWords.empty).toBe("Choose the plan end date, or choose I'm not sure.")
    expect(planEndWords.beforeDay1).toBe('This date is before Day 1. Choose Day 1 or later.')
    expect(planEndWords.afterLimit('2027-05-29')).toBe(
      'A plan can run up to 180 days. Choose Sat May 29, 2027 or earlier.',
    )
    expect(planEndWords.notReal).toBe('Enter a real date.')
    expect(planEndWords.countAfterEnd('2026-12-25')).toBe(
      'My latest count is dated after this end date. A count cannot be removed, so choose Fri Dec 25, 2026 or later.',
    )
    expect(planEndWords.costAfterEnd).toBe(
      'A cost or withdrawal is dated after this end date. Change or remove it first, then choose this end date.',
    )
  })

  test('EW2 P11 and P12 word for word', () => {
    expect(continueWords.line2).toBe('Line 2: Plan length')
    expect(continueWords.line2Hint).toBe('From line 2 of my sheet, a whole number of days from 1 to 180.')
    expect(continueWords.lengthError).toBe('Enter a whole number of days from 1 to 180.')
    const limit = planLimitLabel('2026-12-01')
    expect(limit).toBe('Day 180, Sat May 29, 2027')
    expect(updateWords.canExtendNotice('Day 10, Thu Dec 10', limit)).toBe(
      'This day is after my plan ends on Day 10, Thu Dec 10. I can extend the plan below, up to Day 180, Sat May 29, 2027, or start a new plan.',
    )
    expect(updateWords.afterEndNotice('Day 180, Sat May 29', limit)).toBe(
      'This day is after my plan ends on Day 180, Sat May 29, and a plan can run only up to Day 180, Sat May 29, 2027. I can start a new plan.',
    )
    expect(updateWords.extendLegend).toBe('Extend my plan?')
    expect(updateWords.extendNo('Day 14, Mon Dec 14')).toBe('No, keep my plan ending Day 14, Mon Dec 14')
    expect(updateWords.extendYes).toBe('Yes, extend my plan')
    expect(updateWords.extendDateLabel).toBe('Extend my plan to')
    expect(updateWords.extendDateHint('Day 14, Mon Dec 14', limit)).toBe(
      'Choose a day after Day 14, Mon Dec 14, up to Day 180, Sat May 29, 2027.',
    )
    expect(updateWords.extendEffect('Day 21, Mon Dec 21')).toBe(
      'A cost listed through the plan end then runs through Day 21, Mon Dec 21. A cost owed later on one of these days then counts on that day.',
    )
    expect(updateMessages.afterEnd(limit)).toBe(
      'This day is after the plan ends, and a plan can run only up to Day 180, Sat May 29, 2027. Start a new plan.',
    )
    expect(updateMessages.canExtend).toBe(
      'This day is after the plan ends. Choose Yes to extend the plan, or start a new plan.',
    )
    expect(updateMessages.extendEmpty).toBe('Choose the day I want my plan to end.')
    expect(updateMessages.extendNotAfter('Day 14, Mon Dec 14')).toBe('Choose a day after Day 14, Mon Dec 14.')
    expect(updateMessages.extendTooFar(limit)).toBe(
      'A plan can run up to Day 180, Sat May 29, 2027. Choose that day or an earlier one.',
    )
    expect(updateMessages.extendNotReach('Sat Dec 12, 2026')).toBe(
      'The plan must reach the day of this count. Choose Sat Dec 12, 2026 or later.',
    )
  })

  test('EW3 none trips the banned phrases or says safe, enough, recommended or hurry', () => {
    const limit = planLimitLabel('2026-12-01')
    const texts = [
      planEndWords.label,
      planEndWords.hint,
      planEndWords.empty,
      planEndWords.beforeDay1,
      planEndWords.afterLimit('2027-05-29'),
      planEndWords.notReal,
      planEndWords.countAfterEnd('2026-12-25'),
      planEndWords.costAfterEnd,
      continueWords.line2Hint,
      continueWords.lengthError,
      updateWords.canExtendNotice('Day 10, Thu Dec 10', limit),
      updateWords.afterEndNotice('Day 180, Sat May 29', limit),
      updateWords.extendLegend,
      updateWords.extendYes,
      updateWords.extendDateHint('Day 14, Mon Dec 14', limit),
      updateWords.planLine('Day 1, Tue Dec 1', 'Day 14, Mon Dec 14'),
      updateWords.planLineLongest('Day 1, Tue Dec 1', 'Day 180, Sat May 29'),
      updateWords.addedLine('7', 'Day 15, Tue Dec 15', 'Day 21, Mon Dec 21'),
      updateMessages.canExtend,
      updateMessages.extendNotReach('Sat Dec 12, 2026'),
    ]
    for (const text of texts) {
      expect(findBannedPhrases(text)).toEqual([])
      expect(/\b(safe|enough|recommend\w*|hurry)\b/i.test(text)).toBe(false)
    }
  })
})
