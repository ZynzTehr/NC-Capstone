// src/ui/shell/question-slot.test.ts
// Unit row Q1 of ticket 20.
import { describe, expect, test, vi } from 'vite-plus/test'
import { createQuestionHolder } from './question-slot'

describe('createQuestionHolder (Q1)', () => {
  test('Q1 starts null, holds text including empty string, and empties on drop', () => {
    const onChange = vi.fn()
    const holder = createQuestionHolder(onChange)
    expect(holder.read()).toBeNull()
    expect(holder.holds()).toBe(false)

    holder.write('x')
    expect(holder.read()).toBe('x')
    expect(holder.holds()).toBe(true)
    expect(onChange).toHaveBeenCalledTimes(1)

    holder.write('')
    expect(holder.read()).toBe('')
    expect(holder.holds()).toBe(true)
    expect(onChange).toHaveBeenCalledTimes(1)

    holder.drop()
    expect(holder.read()).toBeNull()
    expect(holder.holds()).toBe(false)
    expect(onChange).toHaveBeenCalledTimes(2)
  })
})
