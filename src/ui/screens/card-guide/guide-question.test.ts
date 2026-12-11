// src/ui/screens/card-guide/guide-question.test.ts
// Unit rows Q4 and Q5 of ticket 20.
import { describe, expect, test } from 'vite-plus/test'
import { createQuestionHolder } from '../../shell/question-slot'
import { rememberQuestion, startingQuestion } from './guide-question'

const DEFAULT = 'How can I get my entire remaining balance without issuer fees?'

describe('guide-question (Q4 and Q5)', () => {
  test('Q4 startingQuestion prefers held text including empty string and falls back to default', () => {
    expect(startingQuestion(null, DEFAULT)).toBe(DEFAULT)
    expect(startingQuestion('', DEFAULT)).toBe('')
    expect(startingQuestion('abc', DEFAULT)).toBe('abc')
  })

  test('Q5 rememberQuestion drops default text and writes any other text including empty string', () => {
    const holder = createQuestionHolder()
    holder.write('initial')
    rememberQuestion(holder, DEFAULT, DEFAULT)
    expect(holder.read()).toBeNull()
    rememberQuestion(holder, 'What can I get back?', DEFAULT)
    expect(holder.read()).toBe('What can I get back?')
    rememberQuestion(holder, '', DEFAULT)
    expect(holder.read()).toBe('')
  })
})
