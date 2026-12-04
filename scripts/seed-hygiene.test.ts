// scripts/seed-hygiene.test.ts
// Suite seed-hygiene: a seed's forms are long enough that a browser build number cannot hold one.
import { describe, expect, test } from 'vite-plus/test'
import { seeds, seedSearchForms, type Seed } from '../e2e/seeds.ts'

/** Every reason this seed could match text that does not hold its typed value. Empty when the seed is safe. */
export function seedProblems(seed: Seed): string[] {
  const problems: string[] = []
  if (seed.kind === 'amount') {
    if (!/^\d+\.\d{2}$/.test(seed.typed)) problems.push(`${seed.typed} is not dollars and two digits of cents`)
    if (seed.typed.replace('.', '').length < 5) problems.push(`${seed.typed} has fewer than five digits as cents`)
  } else if (seed.kind === 'zip') {
    if (!/^\d{5}$/.test(seed.typed)) problems.push(`${seed.typed} is not five digits`)
  } else if (!seed.typed.startsWith('SEED-')) {
    problems.push(`${seed.typed} does not start with SEED-`)
  }
  for (const form of seedSearchForms(seed)) {
    if (form.length < 5) problems.push(`the form ${form} of ${seed.typed} is shorter than five characters`)
  }
  return problems
}

/** Every pair of different seeds where a search form of one is inside a search form of the other. Empty when none is. */
export function seedClashes(all: Seed[]): string[] {
  const clashes: string[] = []
  for (const a of all) {
    for (const b of all) {
      if (a.typed === b.typed) continue
      const inside = seedSearchForms(a).find((form) => seedSearchForms(b).some((other) => other.includes(form)))
      if (inside !== undefined) clashes.push(`a form of ${a.typed} is inside a form of ${b.typed}`)
    }
  }
  return clashes
}

const amount = (typed: string): Seed => ({ kind: 'amount', typed })
const text = (typed: string): Seed => ({ kind: 'text', typed })

describe('seed-hygiene', () => {
  test('S1 every seed in the file is safe', () => {
    for (const seed of seeds) expect(seedProblems(seed), seed.typed).toEqual([])
  })

  test('S2 a short amount is a problem, for its cents and for its form', () => {
    for (const typed of ['3.61', '86.57', '0.50']) {
      const problems = seedProblems(amount(typed))
      expect(problems.length, typed).toBeGreaterThanOrEqual(2)
      expect(
        problems.some((problem) => problem.includes('fewer than five digits as cents')),
        typed,
      ).toBe(true)
      expect(
        problems.some((problem) => problem.includes('shorter than five characters')),
        typed,
      ).toBe(true)
    }
  })

  test('S3 a long amount is safe', () => {
    for (const typed of ['113.61', '186.57', '129.38', '141.76', '731.19']) {
      expect(seedProblems(amount(typed)), typed).toEqual([])
    }
  })

  test('S4 a text seed must start with SEED-', () => {
    expect(seedProblems(text('KQ7')).length).toBeGreaterThan(0)
    expect(seedProblems(text('SEED-ASK-M9'))).toEqual([])
  })

  test('S5 no typed value appears twice', () => {
    const typed = seeds.map((seed) => seed.typed)
    expect(new Set(typed).size).toBe(typed.length)
  })

  test('S6 no search form of one seed is inside a search form of another', () => {
    expect(seedClashes(seeds)).toEqual([])
  })

  test('S7 the clash finder names the pairs it should', () => {
    const words = seedClashes([text('SEED-WORDS-V2'), text('SEED-WORDS-V6')])
    expect(words).toContain('a form of SEED-WORDS-V2 is inside a form of SEED-WORDS-V6')
    expect(words).toContain('a form of SEED-WORDS-V6 is inside a form of SEED-WORDS-V2')
    expect(seedClashes([amount('731.19'), amount('1731.19')]).length).toBeGreaterThan(0)
    expect(seedClashes([amount('113.61'), amount('141.76')])).toEqual([])
  })
})
