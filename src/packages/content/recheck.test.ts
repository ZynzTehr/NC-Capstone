// src/packages/content/recheck.test.ts
// Row S10 of ticket 32: records read in Chrome on 2026-12-09 or 2026-12-11 (by an agent on the owner's instruction,
// not by the owner) are dated on or after their read day, and the remaining records keep their floor.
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

/** Records verified live in Chrome on 2026-12-11 (agent direct reads on the owner's instruction, not by the owner).
 *  Excludes ca-san-benito (host timeout, row S5), ca-monterey (Seaside/Marina discrepancy held for owner wording),
 *  ca-lassen (withdrawn), and timing-request (site-authored wording with no external link). */
const readOn1211 = [
  'assistance-worksheet',
  'card-guide',
  'hardship-request',
  'jpy8',
  'release-pay',
  'ca-calaveras',
  'ca-lake',
  'ca-madera',
  'ca-mariposa',
  'ca-mendocino',
  'ca-modoc',
  'ca-mono',
  'ca-plumas',
  'ca-sacramento',
  'ca-san-joaquin',
  'ca-san-mateo',
  'ca-santa-cruz',
  'ca-stanislaus',
  'ca-yolo',
]

/** Site-authored wording record still checked on 2026-11-25 pending the owner's read (ticket 32). */
const OWNER_READ_OPEN: readonly string[] = ['timing-request']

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
