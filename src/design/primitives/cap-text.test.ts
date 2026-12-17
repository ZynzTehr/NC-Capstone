// Unit suite cap-text: rows TA1 to TA4 of ticket 17.
import { describe, expect, test } from 'vite-plus/test'
import { capText } from './cap-text'

describe('capText', () => {
  test('TA1 short text is returned as it is', () => {
    expect(capText('abc', 600, 12)).toBe('abc')
  })

  test('TA2 a thirteenth line is cut with its break', () => {
    const lines = Array.from({ length: 13 }, (_, index) => `l${index + 1}`)
    expect(capText(lines.join('\n'), 600, 12)).toBe(lines.slice(0, 12).join('\n'))
    const twelve = lines.slice(0, 12)
    expect(capText(`${twelve.join('\n')}\n`, 600, 12)).toBe(twelve.join('\n'))
  })

  test('TA3 a long line is cut to 600 characters and line breaks are one kind', () => {
    expect(capText('a'.repeat(700), 600, 12)).toBe('a'.repeat(600))
    expect(capText('a\r\nb\rc', 600, 12)).toBe('a\nb\nc')
  })

  test('TA4 the two limits together', () => {
    const forty9 = Array.from({ length: 12 }, () => 'x'.repeat(49)).join('\n')
    expect(capText(forty9, 600, 12)).toBe(forty9)
    expect(forty9).toHaveLength(599)
    const fifty = Array.from({ length: 12 }, () => 'x'.repeat(50)).join('\n')
    const cut = capText(fifty, 600, 12)
    expect(cut).toHaveLength(600)
    expect(cut.split('\n').at(-1)).toHaveLength(39)
  })
})
