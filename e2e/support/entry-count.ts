// e2e/support/entry-count.ts
// Counts the field entries a test makes: each text or date filled, each option chosen in a list, each radio chosen
// and each checkbox ticked. Pressing a button is not counted, and a value left at its starting choice is not counted
// because the test never touches it.
import { mkdirSync, writeFileSync } from 'node:fs'
import type { Page } from '../privacy-guard.ts'

type Locator = ReturnType<Page['locator']>

export type EntryCounter = {
  /** Fills a text box or a date box. */
  fill(field: Locator, value: string): Promise<void>
  /** Chooses an option of a list by its label. */
  select(field: Locator, label: string): Promise<void>
  /** Chooses a radio or ticks a checkbox. What kind of income and How often, which ticket 54 made required, count here
   *  like any other answer: the count is what a person types. */
  check(field: Locator): Promise<void>
  /** Counts an entry made some other way, for example with the keyboard. */
  tally(): void
  readonly count: number
}

export function entryCounter(): EntryCounter {
  let count = 0
  return {
    async fill(field, value) {
      await field.fill(value)
      count += 1
    },
    async select(field, label) {
      await field.selectOption({ label })
      count += 1
    },
    async check(field) {
      await field.check()
      count += 1
    },
    tally() {
      count += 1
    },
    get count() {
      return count
    },
  }
}

/** Writes the one line ticket 25 records. The directory is git-ignored. */
export function writeEntryCount(counter: EntryCounter): void {
  mkdirSync('artifacts', { recursive: true })
  writeFileSync('artifacts/entry-count.txt', `Dana original, first entry: ${counter.count} field entries\n`)
}

/** Writes the one line ticket 27 records. The directory is git-ignored. */
export function writeReturnCount(counter: EntryCounter): void {
  mkdirSync('artifacts', { recursive: true })
  writeFileSync(
    'artifacts/return-entry-count.txt',
    `Dana agreed $37 return, Continue my work: ${counter.count} field entries\n`,
  )
}
