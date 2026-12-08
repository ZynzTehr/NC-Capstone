// Unit suite resume-words: rows RW1 to RW4 of ticket 60.
import { describe, expect, test } from 'vite-plus/test'
import { RESUME_WORDS } from './resume-words'

/** One single-letter change, insertion, deletion or swap of neighbouring letters away. */
function oneAway(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false
  if (a.length === b.length) {
    const at = a.split('').flatMap((letter, index) => (letter === b.charAt(index) ? [] : [index]))
    if (at.length === 1) return true
    const [first, second] = at
    return (
      at.length === 2 &&
      first !== undefined &&
      second !== undefined &&
      second === first + 1 &&
      a.charAt(first) === b.charAt(second) &&
      a.charAt(second) === b.charAt(first)
    )
  }
  const [short, long] = a.length < b.length ? [a, b] : [b, a]
  for (let at = 0; at < long.length; at++) if (long.slice(0, at) + long.slice(at + 1) === short) return true
  return false
}

describe('the word list', () => {
  test('RW1: 1,024 unique words of 4 to 8 letters a to z, in alphabetical order', () => {
    expect(RESUME_WORDS).toHaveLength(1024)
    expect(new Set(RESUME_WORDS).size).toBe(1024)
    for (const word of RESUME_WORDS) expect(word).toMatch(/^[a-z]{4,8}$/)
    expect(RESUME_WORDS).toEqual(RESUME_WORDS.toSorted())
  })

  test('RW2: the first four letters of every word are different', () => {
    expect(new Set(RESUME_WORDS.map((word) => word.slice(0, 4))).size).toBe(1024)
  })

  test('RW3: no two words are one single-letter change, insertion, deletion or swap apart', () => {
    const near: string[] = []
    for (let i = 0; i < RESUME_WORDS.length; i++) {
      for (let j = i + 1; j < RESUME_WORDS.length; j++) {
        const a = RESUME_WORDS[i] ?? ''
        const b = RESUME_WORDS[j] ?? ''
        if (oneAway(a, b)) near.push(`${a} ${b}`)
      }
    }
    expect(near).toEqual([])
  })

  test('RW4: the list is pinned by its SHA-256', async () => {
    const bytes = new TextEncoder().encode(RESUME_WORDS.join(' '))
    const digest = await crypto.subtle.digest('SHA-256', bytes)
    const hex = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
    // Provisional until the owner has read the list (ticket 60, decision 15): one re-pin is allowed after the owner's word.
    expect(hex).toBe('81187ccb150a3ef1072dcb8b281a9a78c798530606883d2831797382b9c9eb42')
  })

  test('the 14 words of Question 7 are gone and "line" is not a code word', () => {
    const gone = 'brewery tavern tankard flagon cellar citadel turret hostel ledger wallet nickel pocket throne trophy'
    for (const word of gone.split(' ')) expect(RESUME_WORDS).not.toContain(word)
    expect(RESUME_WORDS).not.toContain('line')
  })
})
