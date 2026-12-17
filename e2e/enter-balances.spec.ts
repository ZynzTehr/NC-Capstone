// e2e/enter-balances.spec.ts
// Browser suite enter-balances: rows B1 to B21. The clock is fixed at 2026-12-01 noon. Controls are found by
// role and name. Row B14 is the seeded journey in privacy-guard.spec.ts, and B1 to B19 all run under the guard.
import { closeAbout, openAbout } from './support/about-dialog.ts'
import { name } from '../app.config.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { ENTER_HEADING, START_HEADING, expectPicture } from './support/a11y-states.ts'
import { dateControl, pickDate, pickOption, selectControl } from './support/entry-count.ts'
import { domStops, tabTo, walkStops } from './support/keyboard.ts'
import { openNoteDown } from './support/note-down.ts'
import { openEnter } from './support/open-enter.ts'
import { editFromPicture, openTodayBreakdown, submitEnter } from './support/picture-helpers.ts'
import { chooseLength, openPlanDates } from './support/plan-end.ts'
import { ensureCheck } from './support/typed-dana.ts'
import { E2E_ORIGIN } from './support/ports.ts'

const ORIGIN = E2E_ORIGIN
const DAY_ONE = 'Day 1, Tue Dec 1'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const press = (page: Page, label: string) => page.getByRole('button', { name: label, exact: true }).click()
const amount = (page: Page, legend: string) =>
  page.getByRole('group', { name: legend, exact: true }).getByLabel('Amount in dollars')
const choose = (page: Page, label: string) => page.getByRole('radio', { name: label, exact: true }).check()

/** Fixes the clock, opens Start and opens the entry screen. */
async function openEntry(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
}

/** The B2 entries without pressing submit. */
async function fillDana(page: Page): Promise<void> {
  await openPlanDates(page)
  await pickDate(dateControl(page, 'Day 1: the day I counted this money'), '2026-12-01')
  await ensureCheck(page, 'chk-cash')
  await amount(page, 'Cash').fill('140')
  await ensureCheck(page, 'chk-card')
  await amount(page, 'Money on my release card').fill('38')
  await choose(page, 'Available')
}

async function addWithdrawal(page: Page, cash: string, fee: string, included: boolean): Promise<void> {
  await openNoteDown(page)
  await press(page, 'Add a withdrawal')
  await pickOption(selectControl(page, 'Day I took the cash out'), DAY_ONE)
  await amount(page, 'Cash I received').fill(cash)
  await amount(page, 'Fee').fill(fee)
  await choose(page, included ? 'Yes, already included' : 'No, not yet')
}

test('B1 Plan my money opens the entry screen', async ({ page, a11y }) => {
  await openEntry(page)
  await expect(page).toHaveTitle(`Enter money and costs - ${name}`)
  expect(page.url()).toBe(ORIGIN)
  await a11y.check('enter/empty')
})

test('B2 the plain path to the money picture', async ({ page, a11y }) => {
  a11y.notApplicable('B1 checks the empty screen and B3 and B5 check filled and error screens')
  await openEntry(page)
  await fillDana(page)
  await submitEnter(page)
  await expect(page.locator('main h1')).toHaveText('$178')
  await expect(page.locator('main aside')).toContainText('$178 left on Dec 14')
})

test('B3 a withdrawal that is not yet included shows the transfer', async ({ page, a11y }) => {
  await openEntry(page)
  await openPlanDates(page)
  await pickDate(dateControl(page, 'Day 1: the day I counted this money'), '2026-12-01')
  await ensureCheck(page, 'chk-cash')
  await amount(page, 'Cash').fill('40')
  await ensureCheck(page, 'chk-card')
  await amount(page, 'Money on my release card').fill('140')
  await choose(page, 'Available')
  await addWithdrawal(page, '100', '2', false)
  await expect(page.getByText('After this transfer: cash $140, card $38. Only the $2 fee is lost.')).toBeVisible()
  await a11y.check('enter/filled')
  await submitEnter(page)
  await expect(page.locator('main aside')).toContainText('$178 left on Dec 14')
})

test('B4 a withdrawal already included', async ({ page, a11y }) => {
  a11y.notApplicable('B3 checks the same screen with a withdrawal')
  await openEntry(page)
  await fillDana(page)
  await addWithdrawal(page, '100', '2', true)
  await expect(page.getByText('The balances already include this withdrawal. Nothing more is taken off.')).toBeVisible()
  await submitEnter(page)
  await expect(page.locator('main aside')).toContainText('$178 left on Dec 14')
})

test('B5 a typing mistake shows a message and changes nothing else', async ({ page, a11y }) => {
  await openEntry(page)
  await ensureCheck(page, 'chk-cash')
  await amount(page, 'Cash').fill('abc')
  await ensureCheck(page, 'chk-card')
  await amount(page, 'Money on my release card').fill('38')
  await openNoteDown(page)
  await page.getByLabel('Time I counted it (optional)', { exact: true }).fill('9:30 am')
  await press(page, 'See my spending plan')
  await expect(heading(page, ENTER_HEADING)).toBeVisible()
  await expect(page.getByText('Enter an amount in dollars, such as 12 or 12.50.')).toBeVisible()
  await expect(amount(page, 'Cash')).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByText('1 thing to fix. Nothing is kept yet.')).toBeVisible()
  await expect(amount(page, 'Cash')).toBeFocused()
  await expect(amount(page, 'Money on my release card')).toHaveValue('38')
  await expect(page.getByLabel('Time I counted it (optional)', { exact: true })).toHaveValue('9:30 am')
  await a11y.check('enter/error')
  await amount(page, 'Cash').fill('140')
  await submitEnter(page)
})

test("B6 cash marked I don't know leaves no figure", async ({ page, a11y }) => {
  a11y.notApplicable('B1, B3 and B5 check the entry screen')
  await openEntry(page)
  await ensureCheck(page, 'chk-cash')
  await page.getByRole('group', { name: 'Cash', exact: true }).getByRole('checkbox', { name: "I don't know" }).check()
  await ensureCheck(page, 'chk-card')
  await amount(page, 'Money on my release card').fill('38')
  await choose(page, 'Available')
  await submitEnter(page)
  await expect(page.getByText('no figure yet').first()).toBeVisible()
  await expect(page.getByText('missing: the cash amount').first()).toBeVisible()
})

test('B7 No card removes the card access question', async ({ page, a11y }) => {
  await openEntry(page)
  await ensureCheck(page, 'chk-cash')
  await amount(page, 'Cash').fill('140')
  await ensureCheck(page, 'chk-card')
  await page.getByRole('checkbox', { name: 'No card', exact: true }).check()
  await expect(page.getByRole('radiogroup', { name: 'Card access' })).toHaveCount(0)
  await a11y.check('enter/filled')
  await submitEnter(page)
  await expect(page.locator('main aside')).toContainText('$140 left on Dec 14')
})

test("B8 card access I don't know leaves the card out", async ({ page, a11y }) => {
  a11y.notApplicable('B3 checks the entry screen')
  await openEntry(page)
  await ensureCheck(page, 'chk-cash')
  await amount(page, 'Cash').fill('40')
  await ensureCheck(page, 'chk-card')
  await amount(page, 'Money on my release card').fill('140')
  await choose(page, "I don't know")
  await submitEnter(page)
  await expect(page.locator('main h1')).toHaveText('Up to $40')
  await expect(page.locator('main')).toContainText('does not include: card money, access not confirmed')
  const dlg = await openTodayBreakdown(page)
  await expect(dlg).toContainText('Left out until usable')
})

test('B9 Update my plan brings the answers back', async ({ page, a11y }) => {
  a11y.notApplicable('B1, B3 and B5 check the entry screen')
  await openEntry(page)
  await fillDana(page)
  await submitEnter(page)
  await editFromPicture(page)
  await expect(amount(page, 'Cash')).toHaveValue('140')
  await expect(amount(page, 'Money on my release card')).toHaveValue('38')
  await expect(page.getByRole('radio', { name: 'Available', exact: true })).toBeChecked()
})

test('B10 the plan end follows the length', async ({ page, a11y }) => {
  a11y.notApplicable('B1 checks the entry screen')
  await openEntry(page)
  await openPlanDates(page)
  await pickDate(dateControl(page, 'Day 1: the day I counted this money'), '2026-12-01')
  await chooseLength(page, '21 days')
  await expect(page.getByText('Plan end: Day 21, Mon Dec 21')).toBeVisible()
  await chooseLength(page, '14 days')
  await expect(page.getByText('Plan end: Day 14, Mon Dec 14')).toBeVisible()
})

test('B11 expected pay is kept and not counted', async ({ page, a11y }) => {
  await openEntry(page)
  await fillDana(page)
  await ensureCheck(page, 'chk-pay')
  await press(page, '+ Add expected pay')
  const dlg = page.getByRole('dialog', { name: 'Add expected pay', exact: true })
  await pickDate(dateControl(dlg, 'Pay expected on'), '2026-12-15')
  await dlg.getByRole('button', { name: 'Add expected pay', exact: true }).click()
  const confirmed = page.getByRole('radiogroup', { name: 'Has the employer confirmed it?', exact: true })
  await confirmed.getByRole('radio', { name: 'No', exact: true }).check()
  await a11y.check('enter/filled')
  await submitEnter(page)
  await expect(page.locator('main aside')).toContainText('$178 left on Dec 14')
  await editFromPicture(page)
  await expect(selectControl(page, 'Day I expect it')).toContainText('Another date')
  await expect(dateControl(page, 'Date I expect it')).toContainText('Dec 15, 2026')
  await expect(
    page.getByRole('group', { name: 'Amount', exact: true }).getByRole('checkbox', { name: "I don't know" }),
  ).toBeChecked()
  await expect(selectControl(page, 'Day I can use it')).toContainText("I don't know")
  await expect(confirmed.getByRole('radio', { name: 'No', exact: true })).toBeChecked()
})

test.describe('at 360 pixels wide', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('B12 the plain path with the keyboard only, through the whole form', async ({ page, a11y }) => {
    a11y.notApplicable('B1 and B3 check the entry screen')
    await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
    await page.goto('/')
    await expect(heading(page, START_HEADING)).toBeVisible()
    await tabTo(page, /Plan my money/)
    await page.keyboard.press('Enter')
    await expect(heading(page, ENTER_HEADING)).toBeFocused()

    await tabTo(page, 'Cash')
    await page.keyboard.press('Space')
    await tabTo(page, 'Release card')
    await page.keyboard.press('Space')
    await tabTo(page, 'Amount in dollars', { group: 'Cash' })
    await page.keyboard.type('140')
    await tabTo(page, 'Amount in dollars', { group: 'Money on my release card' })
    await page.keyboard.type('38')
    await tabTo(page, 'Available')
    await page.keyboard.press('Space')
    await expect(page.getByRole('radio', { name: 'Available', exact: true })).toBeChecked()

    await openNoteDown(page)
    const stops = await walkStops(page)
    expect(stops.map((stop) => stop.name)).toEqual(await domStops(page))
    expect(stops.filter((stop) => !stop.ring)).toEqual([])

    await page.locator('main h1').focus()
    await tabTo(page, 'See my spending plan')
    await page.keyboard.press('Enter')
    await expectPicture(page)
    await expect(page.locator('main aside')).toContainText('$178 left on Dec 14')
  })
})

test('B20 a typed date that is the count date asks the question', async ({ page, a11y }) => {
  await openEntry(page)
  await fillDana(page)
  await openNoteDown(page)
  await press(page, 'Add a withdrawal')
  await pickOption(selectControl(page, 'Day I took the cash out'), 'An earlier date')
  await pickDate(dateControl(page, 'Date I took the cash out'), '2026-12-01')
  await amount(page, 'Cash I received').fill('100')
  const question = page.getByRole('radiogroup', {
    name: 'Do my cash and card amounts above already include this withdrawal?',
    exact: true,
  })
  await expect(question).toBeVisible()
  await press(page, 'See my spending plan')
  await expect(page.getByText('Say whether the balances already include this withdrawal.')).toBeVisible()
  await expect(page.getByText('1 thing to fix. Nothing is kept yet.')).toBeVisible()
  await expect(question.getByRole('radio', { name: 'Yes, already included', exact: true })).toBeFocused()
  await a11y.check('enter/error')
  await choose(page, 'Yes, already included')
  await submitEnter(page)
  await expect(page.locator('main aside')).toContainText('$178 left on Dec 14')
})

test('B13 every text field turns off autofill and spellcheck, and no native date or select inputs remain', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('B1 and B3 check the entry screen')
  await openEntry(page)
  await ensureCheck(page, 'chk-cash')
  await ensureCheck(page, 'chk-card')
  await ensureCheck(page, 'chk-checking')
  await ensureCheck(page, 'chk-savings')
  await openNoteDown(page)
  await press(page, 'Add a withdrawal')
  await pickOption(selectControl(page, 'Day I took the cash out'), 'An earlier date')
  await expect(page.locator('main input[type="date"], main select')).toHaveCount(0)
  const texts = page.locator('main input[type="text"]')
  const total = await texts.count()
  expect(total).toBeGreaterThanOrEqual(7)
  for (let index = 0; index < total; index += 1) {
    const input = texts.nth(index)
    await expect(input).toHaveAttribute('autocomplete', 'off')
    await expect(input).toHaveAttribute('spellcheck', 'false')
  }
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
  await submitEnter(page)
  await page.goBack()
  await expect(heading(page, ENTER_HEADING)).toBeVisible()
  await page.goForward()
  await expect(page.locator('main h1')).toHaveText('$178')
  await expect(page.locator('main aside')).toContainText('$178 left on Dec 14')
  expect(await page.evaluate(() => Reflect.get(window, 'mark') as unknown)).toBe('still here')
})

test('B16 a typed value survives a visit to About and limits, which opens over the screen', async ({ page, a11y }) => {
  a11y.notApplicable('B1 checks the entry screen')
  await openEntry(page)
  await ensureCheck(page, 'chk-cash')
  await amount(page, 'Cash').fill('140')
  const before = await page.evaluate(() => history.length)
  await openAbout(page)
  await expect(page).toHaveTitle(`Enter money and costs - ${name}`)
  expect(await page.evaluate(() => history.length)).toBe(before)
  await closeAbout(page)
  await expect(heading(page, ENTER_HEADING)).toBeVisible()
  await expect(amount(page, 'Cash')).toHaveValue('140')
})

test('B17 a removed withdrawal stays removed', async ({ page, a11y }) => {
  a11y.notApplicable('B3 checks the entry screen')
  await openEntry(page)
  await fillDana(page)
  await addWithdrawal(page, '100', '2', true)
  await submitEnter(page)
  await editFromPicture(page)
  await expect(page.getByRole('group', { name: 'Withdrawal', exact: true })).toHaveCount(1)
  await press(page, 'Remove this withdrawal')
  await submitEnter(page)
  await editFromPicture(page)
  await expect(page.getByRole('group', { name: 'Withdrawal', exact: true })).toHaveCount(0)
})

test('B18 leaving the page drops a draft that was not reviewed', async ({ page, a11y }) => {
  a11y.notApplicable('B1 checks the entry screen')
  await openEntry(page)
  await ensureCheck(page, 'chk-cash')
  await amount(page, 'Cash').fill('140')
  await page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })
  await expect(heading(page, START_HEADING)).toBeVisible()
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
  await ensureCheck(page, 'chk-cash')
  await expect(amount(page, 'Cash')).toHaveValue('')
  await openPlanDates(page)
  await expect(dateControl(page, 'Day 1: the day I counted this money')).toContainText('Dec 1, 2026')
})

test('B19 a clear drops a draft that was not reviewed', async ({ page, a11y }) => {
  a11y.notApplicable('B1 checks the entry screen')
  await openEntry(page)
  await ensureCheck(page, 'chk-cash')
  await amount(page, 'Cash').fill('140')
  await page.goBack()
  await expect(heading(page, START_HEADING)).toBeVisible()
  await press(page, 'Try an example')
  await press(page, "Load Dana's example")
  await page.locator('footer').getByRole('button', { name: 'Clear my work', exact: true }).click()
  await press(page, 'Clear my work now')
  await press(page, 'Back to start')
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
  await ensureCheck(page, 'chk-cash')
  await ensureCheck(page, 'chk-card')
  await expect(amount(page, 'Cash')).toHaveValue('')
  await expect(amount(page, 'Money on my release card')).toHaveValue('')
})
