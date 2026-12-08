// e2e/support/a11y-states.ts
// The session recipes Z0 to Z7 of the `accessibility` suite. Each fixes the clock with page.clock.setFixedTime and stubs
// window.print to count calls, as the week-sheet suite does. Reaching a screen here uses mouse clicks. The keyboard paths
// are in the suite itself.
import { name } from '../../app.config.ts'
import { firstStaleDay } from '../../src/packages/content/register-dates.ts'
import { expect } from '../privacy-guard.ts'
import type { Page } from '../privacy-guard.ts'
import { entryCounter } from './entry-count.ts'
import { addCost, DANA_COSTS, press, typeBalances, typeDana } from './typed-dana.ts'
import { openEnter } from './open-enter.ts'

export const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
export const printCalls = (page: Page) => page.evaluate(() => Number(Reflect.get(window, 'printCalls')))
/** The sheet element of a preview, which the print checks read. Ticket 30 names it `main section[tabindex="0"]`, which
 *  is only the scrolling wrapper of a table and is missing from a sheet with no table, so the suites' own way is used:
 *  the parent of the sheet's strip. */
export const sheetOf = (page: Page) => page.locator('[data-sheet-strip]').locator('..')

/** The day the shipped California records were checked is 2026-12-03, so a clock before it shows a warning on the food
 *  screen. The recipes that reach the food screen with the clock of Day 1 set this clock before they open it. */
export const FOOD_DAY = '2026-12-03'

export async function setClock(page: Page, day: string): Promise<void> {
  await page.clock.setFixedTime(new Date(`${day}T12:00:00`))
}

async function stubPrint(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
}

/** Opens Start with the clock fixed at noon of the day and window.print counted. */
export async function openAt(page: Page, day: string): Promise<void> {
  await setClock(page, day)
  await stubPrint(page)
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

/** Z0: open `/`, nothing typed. The ticket gives the clock 2026-12-02. The shipped California records are checked on
 *  2026-12-03, and a clock before that day shows their warning, so Z0 uses 2026-12-03 (spec, Revised Plan, 2026-12-03). */
export const z0 = (page: Page) => openAt(page, FOOD_DAY)

/** Z1: Dana typed through the entry screen, then the picture. Food and Contact stay unassigned, so the picture shows
 *  `picture/unresolved`. */
export async function z1(page: Page): Promise<void> {
  await openAt(page, '2026-12-01')
  await openEnter(page)
  await typeDana(page, entryCounter())
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(page.getByText('Usable total', { exact: true }).locator('..')).toContainText('$178')
}

/** Z2: $140 cash, $38 on an available card, Family contribution and a Phone cost whose amount is not known. */
export async function z2(page: Page): Promise<void> {
  await openAt(page, '2026-12-01')
  await openEnter(page)
  const c = entryCounter()
  await typeBalances(page, c, '140', '38')
  const family = DANA_COSTS[3]
  if (family === undefined) throw new Error('the Dana costs have no fourth entry')
  await addCost(page, c, family)
  await addCost(page, c, { label: 'Phone', amount: 'unknown', day: 'Day 3, Thu Dec 3', permitted: 'Cash only' })
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(page.getByText('Usable total', { exact: true }).locator('..')).toContainText('$178')
  await expect(
    page.getByText('Money left at the end of Day 14, Mon Dec 14', { exact: true }).locator('..'),
  ).toContainText('$118')
}

/** Z3: $100 cash, no card, one Rent cost on Day 3 that needs a bank or another way. */
export async function z3(page: Page): Promise<void> {
  await openAt(page, '2026-12-01')
  await openEnter(page)
  const c = entryCounter()
  await typeBalances(page, c, '100', null)
  await addCost(page, c, {
    label: 'Rent',
    amount: '20',
    day: 'Day 3, Thu Dec 3',
    permitted: 'Needs a bank or another way',
  })
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

/** Loads one of the two fictional examples from Start, with the clock of the day. */
async function loadExample(page: Page, day: string, which: "Dana's example" | "Renee's example"): Promise<void> {
  await openAt(page, day)
  await press(page, 'Try a fictional example')
  await press(page, `Load ${which}`)
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

/** Z4: Dana's fictional example. */
export const z4 = (page: Page) => loadExample(page, '2026-12-01', "Dana's example")
/** Z5: Renee's fictional example. */
export const z5 = (page: Page) => loadExample(page, '2026-12-01', "Renee's example")
/** Z6: Z0 with the clock of Z1, so Day 1 is `Day 1, Tue Dec 1`. */
export const z6 = (page: Page) => openAt(page, '2026-12-01')
/** Z7: Dana's example on the first day the record `timing-request` is stale, so Day 1 is that day. */
export const z7 = (page: Page) => loadExample(page, firstStaleDay('timing-request'), "Dana's example")

/** Plants the one title failure and presses the blank sheet's button with the keyboard (About and limits is a dialog and
 *  changes no title), as `openErrorScreen` of
 *  `e2e/start.spec.ts` does. The error screen then shows. */
export async function breakScreen(page: Page): Promise<void> {
  await page.evaluate(() => {
    const original = Object.getOwnPropertyDescriptor(Document.prototype, 'title')
    let armed = true
    Object.defineProperty(document, 'title', {
      configurable: true,
      get: () => String(original?.get?.call(document)),
      set: (value: string) => {
        if (armed) {
          armed = false
          throw new Error('planted title failure')
        }
        original?.set?.call(document, value)
      },
    })
  })
  for (let step = 0; step < 90; step += 1) {
    await page.keyboard.press(page.context().browser()?.browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab')
    // Start, the picture and Enter have their own blank-sheet button, and the foot has no link there (ticket 61, stage 3b, U2 A).
    if ((await page.evaluate(() => (document.activeElement?.textContent ?? '').trim())) === 'Print a blank week sheet')
      break
  }
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Something went wrong on this screen')).toBeFocused()
}

export const titleOf = (screenTitle: string): string => `${screenTitle} - ${name}`
