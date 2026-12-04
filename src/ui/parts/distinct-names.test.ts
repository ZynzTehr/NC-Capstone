// Unit suite distinct-names: row N6.
import { describe, expect, test } from 'vite-plus/test'
import { distinctNames } from './distinct-names'

describe('distinctNames', () => {
  test('a list with no repeat is returned unchanged', () => {
    expect(distinctNames(['a', 'b'])).toEqual(['a', 'b'])
  })
  test('two equal names each gain their position', () => {
    expect(distinctNames(['a', 'a'])).toEqual(['a, 1 of 2', 'a, 2 of 2'])
  })
  test('a unique name between two repeats is unchanged and the repeats count in list order', () => {
    expect(distinctNames(['a', 'b', 'a'])).toEqual(['a, 1 of 2', 'b', 'a, 2 of 2'])
  })
  test('names are compared after trimming and lower-casing, and each entry keeps its own text', () => {
    expect(distinctNames(['Food', ' food', 'Bus'])).toEqual(['Food, 1 of 2', ' food, 2 of 2', 'Bus'])
  })
  test('an empty list gives an empty list', () => {
    expect(distinctNames([])).toEqual([])
  })
  test('three equal names count to three', () => {
    expect(distinctNames(['x', 'x', 'x'])).toEqual(['x, 1 of 3', 'x, 2 of 3', 'x, 3 of 3'])
  })
})
