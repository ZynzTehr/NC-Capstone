// src/design/primitives/motion/token.test.ts
// The reader of tokens.css: a page's computed value for a time is whatever the built stylesheet wrote, and the build writes 340ms
// as .34s. A time is read in milliseconds either way, and a length in pixels; a value that is not a number is the fallback.
import { describe, expect, test } from 'vite-plus/test'
import { readToken, token } from './play'

describe('the number in a token', () => {
  test('a time in milliseconds, or in seconds as the build writes it, is milliseconds', () => {
    expect(readToken('340ms', 0)).toBe(340)
    expect(readToken(' .34s ', 0)).toBe(340)
    expect(readToken('0.26s', 0)).toBe(260)
    expect(readToken('60ms', 0)).toBe(60)
  })
  test('a length is pixels', () => {
    expect(readToken('8px', 0)).toBe(8)
    expect(readToken('16px', 0)).toBe(16)
  })
  test('anything else is the fallback', () => {
    expect(readToken('', 7)).toBe(7)
    expect(readToken('cubic-bezier(0.22, 1, 0.36, 1)', 7)).toBe(7)
    expect(readToken('1.5rem', 7)).toBe(7)
  })
  test('outside a page there is nothing to read', () => {
    expect(token('--motion-into', 340)).toBe(340)
  })
})
