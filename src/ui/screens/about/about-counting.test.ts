// Unit suite about-counting: rows AB3 and AB4 of ticket 61, stage 3e (the owner's answers of 2026-12-08, answer 6). About and limits states
// the counted-pay rule as the lead line and two items of ticket 61 (U4 B). The sentences around the rule are the old counting sentence's own:
// nothing is new but the rule, and the words that stay are cut from `howLongCounting`, which the paper and the picture keep.
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from '../../../packages/content/banned-phrases'
import { howLongCounting, payRuleWords } from '../../../packages/domain'
import { COUNTING_AFTER, COUNTING_BEFORE } from './about-words'

const OLD_RULE =
  'Pay I expect counts from the day I can use it when its amount and day are known and it is paid in cash, or by direct deposit into a bank account I count. Other pay is listed and not counted.'

describe('About and limits, how days are counted (AB3, AB4)', () => {
  test('AB3 the words kept around the rule, with the old rule between them, are the old counting sentence word for word', () => {
    expect(`${COUNTING_BEFORE} ${OLD_RULE} ${COUNTING_AFTER}`).toBe(howLongCounting)
  })
  test('AB4 the rule is the lead line and two items the picture and Enter show, and no line is a banned phrase', () => {
    expect(payRuleWords.items).toHaveLength(2)
    for (const line of [
      COUNTING_BEFORE,
      COUNTING_AFTER,
      payRuleWords.lead,
      ...payRuleWords.items,
      payRuleWords.others,
    ]) {
      expect(findBannedPhrases(line), line).toEqual([])
    }
  })
})
