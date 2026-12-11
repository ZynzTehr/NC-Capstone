// src/packages/content/recheck.test.ts
// Row S10 of ticket 32, as narrowed on 2026-12-09: the records read on 2026-12-09 (by Claude in Chrome, on the owner's instruction,
// not by the owner) are dated on or after that day, and the others keep a floor, so a record added later with an old date fails.
import { describe, expect, test } from 'vite-plus/test'
import { register } from './register.ts'

/** The records of Tables 1 and 1b that the reads of 2026-12-09 reached and answered: confirmed, corrected or withdrawn, with the
 *  row S5 retry at 17:02 to 17:05 (Alpine, Humboldt, Sierra, Sutter). */
const readOn1209 = [
  'california',
  'somewhere-else',
  ...[
    'alameda',
    'alpine',
    'amador',
    'butte',
    'colusa',
    'contra-costa',
    'del-norte',
    'el-dorado',
    'fresno',
    'glenn',
    'humboldt',
    'imperial',
    'inyo',
    'kern',
    'kings',
    'los-angeles',
    'marin',
    'merced',
    'napa',
    'nevada',
    'orange',
    'placer',
    'riverside',
    'san-bernardino',
    'san-diego',
    'san-francisco',
    'san-luis-obispo',
    'santa-barbara',
    'santa-clara',
    'shasta',
    'sierra',
    'siskiyou',
    'solano',
    'sonoma',
    'sutter',
    'tehama',
    'trinity',
    'tulare',
    'tuolumne',
    'ventura',
    'yuba',
  ].map((county) => `ca-${county}`),
]

/** Records still checked on 2026-11-25 because the owner's read is open (ticket 32). */
const OWNER_READ_OPEN: readonly string[] = [
  'timing-request',
  'hardship-request',
  'card-guide',
  'jpy8',
  'release-pay',
  'assistance-worksheet',
]

describe('S10 the checked dates after the reads of 2026-12-09', () => {
  test('every record that was read on 2026-12-09 is dated on or after that day', () => {
    for (const id of readOn1209) {
      const record = register.find((candidate) => candidate.id === id)
      expect(record, id).toBeDefined()
      expect((record?.checked ?? '') >= '2026-12-09', `${id} ${record?.checked}`).toBe(true)
    }
  })

  test('no other record is dated before 2026-12-03, except those whose read by the owner is open', () => {
    for (const record of register) {
      if (readOn1209.includes(record.id)) continue
      const floor = OWNER_READ_OPEN.includes(record.id) ? '2026-11-25' : '2026-12-03'
      expect(record.checked >= floor, `${record.id} ${record.checked}`).toBe(true)
    }
  })
})
