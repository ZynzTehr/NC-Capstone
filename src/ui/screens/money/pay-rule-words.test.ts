// Unit suite pay-rule-words: row BD4-U4a of ticket 61, stage 3b (the owner's pick U4 B, with U3 A's words). The words of the counted-pay
// rule and of the note about pay that does not come are short, and none is a banned phrase.
import { describe, expect, test } from 'vite-plus/test'
import { CHANGE_PAY_BUTTON, PAY_DID_NOT_COME_SCREEN, payNotCountedScreen, payRuleWords } from '../../../packages/domain'
import { findBannedPhrases } from '../../../packages/content/banned-phrases'
import { INCOME_AFTER, INCOME_ITEMS, INCOME_LEAD } from '../guided/guided-words'

describe('the pay rule words (BD4-U4a)', () => {
  test('each line is short and none is a banned phrase', () => {
    const lines = [
      payRuleWords.lead,
      ...payRuleWords.items,
      payRuleWords.others,
      payNotCountedScreen,
      PAY_DID_NOT_COME_SCREEN,
      CHANGE_PAY_BUTTON,
      INCOME_LEAD,
      INCOME_AFTER,
    ]
    for (const line of lines) {
      expect(findBannedPhrases(line), line).toEqual([])
      expect(line.split(' ').length, line).toBeLessThanOrEqual(20)
    }
  })
  test('both items are needed, and the lead says so on the picture, Enter and guided step 5', () => {
    expect(payRuleWords.items).toHaveLength(2)
    expect(payRuleWords.lead).toContain('both are true')
    expect(INCOME_LEAD).toContain('both are true')
    expect(INCOME_ITEMS).toEqual(payRuleWords.items)
  })
})
