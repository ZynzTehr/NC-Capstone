// src/design/primitives/motion/motion-level.test.ts
// Unit suite motion-level: rows ML1 to ML18 (ticket 62). The level is a pure function of the device's reduce-motion
// setting, the person's choice and the hints; nothing here reads a browser global.
import { describe, expect, test } from 'vite-plus/test'
import { allowsHeavy, chooseLevel, REASONS, type Inputs, type MotionChoice, type MotionLevel } from './motion-level'

const quiet: Inputs = {
  reduce: false,
  choice: 'auto',
  saveData: null,
  effectiveType: null,
  memoryGb: null,
  cores: null,
  probeMs: null,
}
const given = (patch: Partial<Inputs>): Inputs => ({ ...quiet, ...patch })
const heavy = (level: MotionLevel, patch: Partial<Inputs>): boolean => allowsHeavy(level, given(patch))
const levelOf = (patch: Partial<Inputs>): MotionLevel => chooseLevel(given(patch)).level

describe('the level', () => {
  test('ML1 automatic with every signal null or false is full, for the reason nothing', () => {
    expect(chooseLevel(quiet)).toEqual({ level: 'full', reason: 'nothing' })
    expect(chooseLevel(given({ saveData: false }))).toEqual({ level: 'full', reason: 'nothing' })
  })
  test("ML2 the device's setting beats a choice of full", () => {
    expect(chooseLevel(given({ reduce: true, choice: 'full' }))).toEqual({ level: 'still', reason: 'device' })
  })
  test('ML3 the device asks for less: still, whether the choice is automatic or light', () => {
    expect(levelOf({ reduce: true, choice: 'auto' })).toBe('still')
    expect(levelOf({ reduce: true, choice: 'light' })).toBe('still')
  })
  test('ML4 a choice of still is still, for the reason choice', () => {
    expect(chooseLevel(given({ choice: 'still' }))).toEqual({ level: 'still', reason: 'choice' })
  })
  test('ML5 a choice beats every hint but the device', () => {
    expect(chooseLevel(given({ choice: 'light' }))).toEqual({ level: 'light', reason: 'choice' })
    const slow = { saveData: true, effectiveType: '2g', memoryGb: 1, probeMs: 60 }
    expect(chooseLevel(given({ choice: 'full', ...slow }))).toEqual({ level: 'full', reason: 'choice' })
  })
  test('ML6 save-data lowers automatic to light', () => {
    expect(chooseLevel(given({ saveData: true }))).toEqual({ level: 'light', reason: 'save-data' })
  })
  test('ML7 a slow connection type lowers it, and an unknown value is no signal', () => {
    const types = ['4g', '3g', '2g', 'slow-2g', 'wifi', '', 7]
    const found = types.map((effectiveType) =>
      levelOf({ effectiveType: typeof effectiveType === 'string' ? effectiveType : null }),
    )
    expect(found).toEqual(['full', 'light', 'light', 'light', 'full', 'full', 'full'])
  })
  test('ML8 low memory lowers it, and a number that is not a memory is no signal', () => {
    const found = [8, 4, 2, 0.5, Number.NaN, -1, Number.POSITIVE_INFINITY].map((memoryGb) => levelOf({ memoryGb }))
    expect(found).toEqual(['full', 'full', 'light', 'light', 'full', 'full', 'full'])
    expect(chooseLevel(given({ memoryGb: 2 })).reason).toBe('memory')
    expect(chooseLevel(given({ memoryGb: 0.5 })).reason).toBe('memory')
  })
  test('ML9 cores never decide alone', () => {
    const found = [
      { cores: 2, memoryGb: null },
      { cores: 2, memoryGb: 4 },
      { cores: 2, memoryGb: 8 },
      { cores: 4, memoryGb: 4 },
      { cores: 1, memoryGb: 0.5 },
    ].map((patch) => levelOf(patch))
    expect(found).toEqual(['full', 'light', 'full', 'full', 'light'])
  })
  test('ML10 the frame gap: 22 or less is full, over 22 light, over 45 still, and a bad gap is no result', () => {
    const gaps = [16.7, 22, 22.1, 33.4, 45, 45.1, 0, -3, Number.NaN, null]
    expect(gaps.map((probeMs) => levelOf({ probeMs }))).toEqual([
      'full',
      'full',
      'light',
      'light',
      'light',
      'still',
      'full',
      'full',
      'full',
      'full',
    ])
  })
  test('ML11 the lower level wins, and the reason is the one that set it', () => {
    expect(chooseLevel(given({ saveData: true, probeMs: 50 }))).toEqual({ level: 'still', reason: 'probe-very-slow' })
  })
  test('ML12 the reasons come in a fixed order: save-data, connection, memory, probe-slow', () => {
    expect(chooseLevel(given({ saveData: true, memoryGb: 1 })).reason).toBe('save-data')
    expect(chooseLevel(given({ effectiveType: '2g', memoryGb: 1 })).reason).toBe('connection')
    expect(chooseLevel(given({ memoryGb: 1, probeMs: 30 })).reason).toBe('memory')
    expect(chooseLevel(given({ probeMs: 30 })).reason).toBe('probe-slow')
  })
  test('ML13 the result holds only the level and one of the fixed reasons, and no raw number', () => {
    const loud = given({ saveData: true, effectiveType: '2g', memoryGb: 1, cores: 2, probeMs: 31.4159 })
    for (const patch of [{}, loud, { reduce: true }, { choice: 'still' as const }]) {
      const result = chooseLevel(given(patch))
      expect(Object.keys(result)).toEqual(['level', 'reason'])
      expect(REASONS).toContain(result.reason)
      expect(JSON.stringify(result)).not.toMatch(/\d/)
    }
  })
  test('ML14 with every signal null, the device decides, then the choice, and automatic is full', () => {
    const choices: MotionChoice[] = ['auto', 'full', 'light', 'still']
    for (const reduce of [true, false]) {
      for (const choice of choices) {
        const expected = reduce ? 'still' : choice === 'auto' ? 'full' : choice
        expect(levelOf({ reduce, choice })).toBe(expected)
      }
    }
  })
})

describe('what may fetch a moving picture', () => {
  test('ML15 full with no hint, and full on a fast connection, may', () => {
    expect(heavy('full', {})).toBe(true)
    expect(heavy('full', { saveData: false, effectiveType: '4g' })).toBe(true)
  })
  test('ML16 a person who chose full on a save-data connection may not', () => {
    const inputs = given({ choice: 'full', saveData: true })
    const { level } = chooseLevel(inputs)
    expect(level).toBe('full')
    expect(allowsHeavy(level, inputs)).toBe(false)
  })
  test('ML17 a slow connection type may not, and an unknown one is no signal', () => {
    const found = ['4g', '3g', '2g', 'slow-2g', null, 'wifi'].map((effectiveType) => heavy('full', { effectiveType }))
    expect(found).toEqual([true, false, false, false, true, true])
  })
  test('ML18 only full may', () => {
    expect(heavy('light', {})).toBe(false)
    expect(heavy('still', {})).toBe(false)
    const inputs = given({ reduce: true, choice: 'full' })
    expect(allowsHeavy(chooseLevel(inputs).level, inputs)).toBe(false)
  })
})
