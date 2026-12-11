// e2e/enter-balances.spec.ts
// Browser suite enter-balances: rows B1 to B21. The clock is fixed at 2026-12-01 noon. Controls are found by
// role and name. Row B14 is the seeded journey in privacy-guard.spec.ts, and B1 to B19 all run under the guard.
import { closeAbout, openAbout } from './support/about-dialog.ts'
import { name } from '../app.config.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { openEnter } from './support/open-enter.ts'
import { openNoteDown } from './support/note-down.ts'
import { chooseIncomeKind } from './support/typed-income.ts'
import { chooseLength } from './support/plan-end.ts'

const ORIGIN = 'http://127.0.0.1:4173/'
const END_LABEL = 'Money left at the end of Day 14, Mon Dec 14'
const DAY_ONE = 'Day 1, Tue Dec 1'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const press = (page: Page, label: string) => page.getByRole('button', { name: label, exact: true }).click()
const amount = (page: Page, legend: string) =>
  page.getByRole('group', { name: legend, exact: true }).getByLabel('Amount in dollars')
const choose = (page: Page, label: string) => page.getByRole('radio', { name: label, exact: true }).check()
const endFigure = (page: Page) => page.getByText(END_LABEL, { exact: true }).locator('..')
const counted = (page: Page) => page.getByRole('region', { name: 'Assets', exact: true })

/** Fixes the clock, opens Start and opens the entry screen. */
async function openEntry(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
}

/** The B2 entries without pressing Review. */
async function fillDana(page: Page): Promise<void> {
  await page.getByLabel('Day 1: the day I counted this money', { exact: true }).fill('2026-12-01')
  await amount(page, 'Cash').fill('140')
  await amount(page, 'Money on my release card').fill('38')
  await choose(page, 'Available')
}

async function review(page: Page): Promise<void> {
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

async function addWithdrawal(page: Page, cash: string, fee: string, included: boolean): Promise<void> {
  await openNoteDown(page)
  await press(page, 'Add a withdrawal')
  await page.getByLabel('Day I took the cash out', { exact: true }).selectOption({ label: DAY_ONE })
  await amount(page, 'Cash I received').fill(cash)
  await amount(page, 'Fee').fill(fee)
  await choose(page, included ? 'Yes, already included' : 'No, not yet')
}

test('B1 Work on my money opens the entry screen', async ({ page, a11y }) => {
  await openEntry(page)
  await expect(page).toHaveTitle(`Enter money and costs - ${name}`)
  expect(page.url()).toBe(ORIGIN)
  await a11y.check('enter/empty')
})

test('B2 the plain path to the money picture', async ({ page, a11y }) => {
  a11y.notApplicable('B1 checks the empty screen and B3 and B5 check filled and error screens')
  await openEntry(page)
  await fillDana(page)
  await review(page)
  await expect(endFigure(page)).toContainText('$178')
})

test('B3 a withdrawal that is not yet included shows the transfer', async ({ page, a11y }) => {
  await openEntry(page)
  await page.getByLabel('Day 1: the day I counted this money', { exact: true }).fill('2026-12-01')
  await amount(page, 'Cash').fill('40')
  await amount(page, 'Money on my release card').fill('140')
  await choose(page, 'Available')
  await addWithdrawal(page, '100', '2', false)
  await expect(page.getByText('After this transfer: cash $140, card $38. Only the $2 fee is lost.')).toBeVisible()
  await a11y.check('enter/filled')
  await review(page)
  await expect(endFigure(page)).toContainText('$178')
})

test('B4 a withdrawal already included', async ({ page, a11y }) => {
  a11y.notApplicable('B3 checks the same screen with a withdrawal')
  await openEntry(page)
  await fillDana(page)
  await addWithdrawal(page, '100', '2', true)
  await expect(page.getByText('The balances already include this withdrawal. Nothing more is taken off.')).toBeVisible()
  await review(page)
  await expect(endFigure(page)).toContainText('$178')
})

test('B5 a typing mistake shows a message and changes nothing else', async ({ page, a11y }) => {
  await openEntry(page)
  await amount(page, 'Cash').fill('abc')
  await amount(page, 'Money on my release card').fill('38')
  await openNoteDown(page)
  await page.getByLabel('Time I counted it (optional)', { exact: true }).fill('9:30 am')
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Enter money and costs')).toBeVisible()
  await expect(page.getByText('Enter an amount in dollars, such as 12 or 12.50.')).toBeVisible()
  await expect(amount(page, 'Cash')).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByText('1 thing to fix. Nothing is kept yet.')).toBeVisible()
  await expect(amount(page, 'Cash')).toBeFocused()
  await expect(amount(page, 'Money on my release card')).toHaveValue('38')
  await expect(page.getByLabel('Time I counted it (optional)', { exact: true })).toHaveValue('9:30 am')
  await a11y.check('enter/error')
  await amount(page, 'Cash').fill('140')
  await review(page)
})

test("B6 cash marked I don't know leaves no figure", async ({ page, a11y }) => {
  a11y.notApplicable('B1, B3 and B5 check the entry screen')
  await openEntry(page)
  await page.getByRole('group', { name: 'Cash', exact: true }).getByRole('checkbox', { name: "I don't know" }).check()
  await amount(page, 'Money on my release card').fill('38')
  await choose(page, 'Available')
  await review(page)
  await expect(page.getByText('no figure yet').first()).toBeVisible()
  await expect(page.getByText('missing: the cash amount').first()).toBeVisible()
})

test('B7 No card removes the card access question', async ({ page, a11y }) => {
  await openEntry(page)
  await amount(page, 'Cash').fill('140')
  await page.getByRole('checkbox', { name: 'No card', exact: true }).check()
  await expect(page.getByRole('radiogroup', { name: 'Card access' })).toHaveCount(0)
  await a11y.check('enter/filled')
  await review(page)
  await expect(endFigure(page)).toContainText('$140')
})

test("B8 card access I don't know leaves the card out", async ({ page, a11y }) => {
  a11y.notApplicable('B3 checks the entry screen')
  await openEntry(page)
  await amount(page, 'Cash').fill('40')
  await amount(page, 'Money on my release card').fill('140')
  await choose(page, "I don't know")
  await review(page)
  await expect(counted(page)).toContainText('$40')
  await expect(counted(page)).toContainText('does not include: card money, access not confirmed')
})

test('B9 Change my money and costs brings the answers back', async ({ page, a11y }) => {
  a11y.notApplicable('B1, B3 and B5 check the entry screen')
  await openEntry(page)
  await fillDana(page)
  await review(page)
  await press(page, 'Change my money and costs')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await expect(amount(page, 'Cash')).toHaveValue('140')
  await expect(amount(page, 'Money on my release card')).toHaveValue('38')
  await expect(page.getByRole('radio', { name: 'Available', exact: true })).toBeChecked()
})

test('B10 the plan end follows the length', async ({ page, a11y }) => {
  a11y.notApplicable('B1 checks the entry screen')
  await openEntry(page)
  await page.getByLabel('Day 1: the day I counted this money', { exact: true }).fill('2026-12-01')
  await chooseLength(page, '21 days')
  await expect(page.getByText('Plan end: Day 21, Mon Dec 21')).toBeVisible()
  await chooseLength(page, '14 days')
  await expect(page.getByText('Plan end: Day 14, Mon Dec 14')).toBeVisible()
})

test('B11 expected pay is kept and not counted', async ({ page, a11y }) => {
  await openEntry(page)
  await fillDana(page)
  await openNoteDown(page)
  await press(page, 'Add pay I expect')
  await chooseIncomeKind(page)
  await page.getByLabel('Day I expect it', { exact: true }).selectOption({ label: 'Another date' })
  await page.getByLabel('Date I expect it', { exact: true }).fill('2026-12-15')
  await page.getByRole('group', { name: 'Amount', exact: true }).getByRole('checkbox', { name: "I don't know" }).check()
  await page.getByLabel('Day I can use it', { exact: true }).selectOption({ label: "I don't know" })
  const confirmed = page.getByRole('radiogroup', { name: 'Has the employer confirmed it?', exact: true })
  await confirmed.getByRole('radio', { name: 'No', exact: true }).check()
  await a11y.check('enter/filled')
  await review(page)
  await expect(endFigure(page)).toContainText('$178')
  await press(page, 'Change my money and costs')
  await expect(page.getByLabel('Day I expect it', { exact: true })).toHaveValue('other')
  await expect(page.getByLabel('Date I expect it', { exact: true })).toHaveValue('2026-12-15')
  await expect(
    page.getByRole('group', { name: 'Amount', exact: true }).getByRole('checkbox', { name: "I don't know" }),
  ).toBeChecked()
  await expect(page.getByLabel('Day I can use it', { exact: true })).toHaveValue('unknown')
  await expect(confirmed.getByRole('radio', { name: 'No', exact: true })).toBeChecked()
})

test.describe('at 360 pixels wide', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('B12 the plain path with the keyboard only, through the whole form', async ({ page, a11y }) => {
    a11y.notApplicable('B1 and B3 check the entry screen')
    await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
    await page.goto('/')
    await expect(heading(page, 'What do you need today?')).toBeVisible()
    // WebKit on macOS moves plain Tab between form fields only. Alt+Tab reaches buttons and links.
    const webkit = page.context().browser()?.browserType().name() === 'webkit'
    const key = webkit ? 'Alt+Tab' : 'Tab'
    const stop = () =>
      page.evaluate(() => {
        const element = document.activeElement
        if (element === null) return { name: '', ring: 0 }
        const text =
          element instanceof HTMLInputElement
            ? (element.labels?.[0]?.textContent ?? '')
            : (element.getAttribute('aria-label') ?? element.textContent ?? '')
        const style = getComputedStyle(element)
        return { name: text.trim(), ring: style.outlineStyle === 'none' ? 0 : Number.parseFloat(style.outlineWidth) }
      })
    const tabTo = async (label: string): Promise<void> => {
      // 40: from the foot of the page round to Review, past the three stops "Also add" opens (ticket 55).
      for (let step = 0; step < 40; step += 1) {
        await page.keyboard.press(key)
        if ((await stop()).name === label) return
      }
      throw new Error(`Tab never reached ${label}`)
    }
    await tabTo('Work on my money')
    await page.keyboard.press('Enter')
    await expect(heading(page, 'A few questions first')).toBeFocused()
    await tabTo('Skip the questions and enter my money')
    await page.keyboard.press('Enter')
    await expect(heading(page, 'Enter money and costs')).toBeFocused()

    // Walk Tab through the whole screen. Every stop has a ring, and the stops are exactly these. "Also add" is
    // opened with Enter when Tab reaches it (ticket 55), so the walk still passes every field of the form.
    const expected = [
      'Assets so far: nothing counted yetShow, Show assets so far',
      'What does Day 1 mean?',
      'Day 1: the day I counted this money',
      'What does plan end mean?',
      'When does this plan end?',
      "I'm not sure. Show me how long my money will last",
      'Amount in dollars',
      "I don't know",
      'Amount in dollars',
      "I don't know",
      'No card',
      'What does card access mean?',
      'Available',
      'Amount in dollars',
      "I don't know",
      'Count this money toward my plan',
      'Amount in dollars',
      "I don't know",
      'Count this money toward my plan',
      'Also add (optional): time I counted, pay I expect, cash I took out',
      'Time I counted it (optional)',
      'Add pay I expect',
      'Add a withdrawal',
      'Add a cost',
      'Review my money picture',
      'Print a blank week sheet',
      'About and limits',
    ]
    const seen: string[] = []
    const dateLabel = 'Day 1: the day I counted this money'
    for (let presses = 0; presses < 50 && seen.at(-1) !== 'About and limits'; presses += 1) {
      await page.keyboard.press(key)
      const here = await stop()
      expect(here.ring, `ring on ${here.name}`).toBeGreaterThan(0)
      // A date box has one stop for each of its parts in Chromium. They count as one.
      if ((here.name === dateLabel || here.name === 'When does this plan end?') && seen.at(-1) === here.name) continue
      seen.push(here.name)
      if (seen.length === 7) await page.keyboard.type('140')
      if (seen.length === 9) await page.keyboard.type('38')
      if (here.name === 'Available') await page.keyboard.press('Space')
      if (here.name === 'Also add (optional): time I counted, pay I expect, cash I took out')
        await page.keyboard.press('Enter')
    }
    expect(seen).toEqual(expected)

    await tabTo('Review my money picture')
    await page.keyboard.press('Enter')
    await expect(heading(page, 'Will my money last?')).toBeFocused()
    await expect(endFigure(page)).toContainText('$178')
  })
})

test('B20 a typed date that is the count date asks the question', async ({ page, a11y }) => {
  await openEntry(page)
  await fillDana(page)
  await openNoteDown(page)
  await press(page, 'Add a withdrawal')
  await page.getByLabel('Day I took the cash out', { exact: true }).selectOption({ label: 'An earlier date' })
  await page.getByLabel('Date I took the cash out', { exact: true }).fill('2026-12-01')
  await amount(page, 'Cash I received').fill('100')
  const question = page.getByRole('radiogroup', {
    name: 'Do my cash and card amounts above already include this withdrawal?',
    exact: true,
  })
  await expect(question).toBeVisible()
  await press(page, 'Review my money picture')
  await expect(page.getByText('Say whether the balances already include this withdrawal.')).toBeVisible()
  await expect(page.getByText('1 thing to fix. Nothing is kept yet.')).toBeVisible()
  await expect(question.getByRole('radio', { name: 'Yes, already included', exact: true })).toBeFocused()
  await a11y.check('enter/error')
  await choose(page, 'Yes, already included')
  await review(page)
  await expect(endFigure(page)).toContainText('$178')
})

test('B13 every field turns off autofill and spellcheck', async ({ page, a11y }) => {
  a11y.notApplicable('B1 and B3 check the entry screen')
  await openEntry(page)
  await openNoteDown(page)
  await press(page, 'Add a withdrawal')
  await page.getByLabel('Day I took the cash out', { exact: true }).selectOption({ label: 'An earlier date' })
  await press(page, 'Add pay I expect')
  await page.getByLabel('Day I expect it', { exact: true }).selectOption({ label: 'Another date' })
  const texts = page.locator('main input[type="text"], main input[type="date"]')
  const total = await texts.count()
  expect(total).toBeGreaterThanOrEqual(8)
  for (let index = 0; index < total; index += 1) {
    const input = texts.nth(index)
    await expect(input).toHaveAttribute('autocomplete', 'off')
    await expect(input).toHaveAttribute('spellcheck', 'false')
  }
  const money = page.locator('main input[inputmode="decimal"]')
  expect(await money.count()).toBe(7)
  await expect(page.locator('main input[type="text"]:not([inputmode="decimal"])')).toHaveCount(1)
})

test('B21 the time field says what it is for', async ({ page, a11y }) => {
  a11y.notApplicable('B1 checks the empty screen, and this row reads one line of it')
  await openEntry(page)
  await openNoteDown(page)
  const time = page.getByLabel('Time I counted it (optional)', { exact: true })
  await expect(time).toHaveAccessibleDescription(
    'Printed on your sheet so you know when you counted. It does not change any figure.',
  )
  await expect(
    page.getByText('Printed on your sheet so you know when you counted. It does not change any figure.'),
  ).toBeVisible()
})

test('B15 Back and Forward keep the pages without a reload', async ({ page, a11y }) => {
  a11y.notApplicable('B2 checks the same screens')
  await openEntry(page)
  await page.evaluate(() => {
    Object.defineProperty(window, 'mark', { value: 'still here', configurable: true })
  })
  await fillDana(page)
  await review(page)
  await page.goBack()
  await expect(heading(page, 'Enter money and costs')).toBeVisible()
  await page.goForward()
  await expect(heading(page, 'Will my money last?')).toBeVisible()
  await expect(endFigure(page)).toContainText('$178')
  expect(await page.evaluate(() => Reflect.get(window, 'mark') as unknown)).toBe('still here')
})

test('B16 a typed value survives a visit to About and limits, which opens over the screen', async ({ page, a11y }) => {
  a11y.notApplicable('B1 checks the entry screen')
  await openEntry(page)
  await amount(page, 'Cash').fill('140')
  const before = await page.evaluate(() => history.length)
  await openAbout(page)
  await expect(page).toHaveTitle(`Enter money and costs - ${name}`)
  expect(await page.evaluate(() => history.length)).toBe(before)
  await closeAbout(page)
  await expect(heading(page, 'Enter money and costs')).toBeVisible()
  await expect(amount(page, 'Cash')).toHaveValue('140')
})

test('B17 a removed withdrawal stays removed', async ({ page, a11y }) => {
  a11y.notApplicable('B3 checks the entry screen')
  await openEntry(page)
  await fillDana(page)
  await addWithdrawal(page, '100', '2', true)
  await review(page)
  await press(page, 'Change my money and costs')
  await expect(page.getByRole('group', { name: 'Withdrawal', exact: true })).toHaveCount(1)
  await press(page, 'Remove this withdrawal')
  await review(page)
  await press(page, 'Change my money and costs')
  await expect(page.getByRole('group', { name: 'Withdrawal', exact: true })).toHaveCount(0)
})

test('B18 leaving the page drops a draft that was not reviewed', async ({ page, a11y }) => {
  a11y.notApplicable('B1 checks the entry screen')
  await openEntry(page)
  await amount(page, 'Cash').fill('140')
  await page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await expect(amount(page, 'Cash')).toHaveValue('')
  await expect(page.getByLabel('Day 1: the day I counted this money', { exact: true })).toHaveValue('2026-12-01')
})

test('B19 a clear drops a draft that was not reviewed', async ({ page, a11y }) => {
  a11y.notApplicable('B1 checks the entry screen')
  await openEntry(page)
  await amount(page, 'Cash').fill('140')
  await page.goBack()
  await page.goBack()
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await press(page, 'Clear my work')
  await press(page, 'Clear my work now')
  await press(page, 'Back to start')
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await expect(amount(page, 'Cash')).toHaveValue('')
  await expect(amount(page, 'Money on my release card')).toHaveValue('')
})
