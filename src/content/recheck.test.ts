// src/content/recheck.test.ts
// Row S10 of ticket 32: records read in Chrome on 2026-12-09 or 2026-12-11 (by an agent on the owner's instruction,
// not by the owner) are dated on or after their read day, and the remaining records keep their floor.
import { describe, expect, test } from 'vite-plus/test'
import { register } from './register.ts'

/** Statewide routes read on or after 2026-12-09 (county records retired under ADR 0005). */
const readOn1209 = ['california', 'somewhere-else']

/** Core guides verified live in Chrome on 2026-12-11. */
const readOn1211 = ['assistance-worksheet', 'card-guide', 'hardship-request', 'jpy8', 'release-pay']

const OWNER_READ_OPEN: readonly string[] = []

describe('S10 the checked dates after the reads of 2026-12-09 and 2026-12-11', () => {
  test('every record that was read on 2026-12-09 is dated on or after that day', () => {
    for (const id of readOn1209) {
      const record = register.find((candidate) => candidate.id === id)
      expect(record, id).toBeDefined()
      expect((record?.checked ?? '') >= '2026-12-09', `${id} ${record?.checked}`).toBe(true)
    }
  })

  test('every record that was read on 2026-12-11 is dated on or after that day', () => {
    for (const id of readOn1211) {
      const record = register.find((candidate) => candidate.id === id)
      expect(record, id).toBeDefined()
      expect((record?.checked ?? '') >= '2026-12-11', `${id} ${record?.checked}`).toBe(true)
    }
  })

  test('no other record is dated before 2026-12-03, except those whose read by the owner is open', () => {
    for (const record of register) {
      if (readOn1209.includes(record.id) || readOn1211.includes(record.id)) continue
      const floor = OWNER_READ_OPEN.includes(record.id) ? '2026-11-25' : '2026-12-03'
      expect(record.checked >= floor, `${record.id} ${record.checked}`).toBe(true)
    }
  })
})
