// e2e/support/entry-count.ts
// Counts the field entries a test makes: each text or date filled, each option chosen in a list, each radio chosen
// and each checkbox ticked. Pressing a button is not counted, and a value left at its starting choice is not counted
// because the test never touches it.
import { mkdirSync, writeFileSync } from 'node:fs'
import type { Page } from '../privacy-guard.ts'

export type Locator = ReturnType<Page['locator']>

/** Finds a CustomSelect combobox by its exact accessible name. */
export function selectControl(scope: Page | Locator, label: string): Locator {
  return scope.getByRole('combobox', { name: label, exact: true })
}

/** Finds a CustomCalendarPicker trigger button by its field label (accessible name includes label + selected date). */
export function dateControl(scope: Page | Locator, label: string): Locator {
  const escaped = label.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return scope.getByRole('button', { name: new RegExp(`^${escaped}(?:\\s|$)`) })
}

/** Chooses an option by exact label on either a CustomSelect combobox or a native select. */
export async function pickOption(field: Locator, label: string): Promise<void> {
  const role = await field.getAttribute('role')
  if (role === 'combobox') {
    await field.click()
    const listId = await field.getAttribute('aria-controls')
    const page = field.page()
    const listbox = listId === null ? page.getByRole('listbox') : page.locator(`[id="${listId}"]`)
    await listbox.getByRole('option', { name: label, exact: true }).click()
    return
  }
  await field.selectOption({ label })
}

/** Chooses an option by zero-based index on either a CustomSelect combobox or a native select. */
export async function pickOptionIndex(field: Locator, index: number): Promise<void> {
  const role = await field.getAttribute('role')
  if (role === 'combobox') {
    await field.click()
    const listId = await field.getAttribute('aria-controls')
    const page = field.page()
    const listbox = listId === null ? page.getByRole('listbox') : page.locator(`[id="${listId}"]`)
    await listbox.getByRole('option').nth(index).click()
    return
  }
  await field.selectOption({ index })
}

/** Sets a value on either a CustomCalendarPicker button (YYYY-MM-DD or '') or a text/date input. */
export async function pickDate(field: Locator, value: string): Promise<void> {
  const popup = await field.getAttribute('aria-haspopup')
  if (popup === 'dialog') {
    await field.click()
    const page = field.page()
    const dialog = page.locator('dialog[open]').last()
    if (value === '') {
      await dialog.getByRole('button', { name: /not sure/i }).click()
      return
    }
    const direct = dialog.locator(`button[data-date="${value}"]:not([disabled])`)
    if ((await direct.count()) > 0 && (await direct.isVisible())) {
      await direct.click()
      return
    }
    const toggle = dialog.getByRole('button', { name: 'Type a date instead', exact: true })
    if (await toggle.isVisible()) await toggle.click()
    await dialog.getByLabel('Date (YYYY-MM-DD)', { exact: true }).fill(value)
    await dialog.getByRole('button', { name: 'Use date', exact: true }).click()
    return
  }
  await field.fill(value)
}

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
      await pickDate(field, value)
      count += 1
    },
    async select(field, label) {
      await pickOption(field, label)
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
