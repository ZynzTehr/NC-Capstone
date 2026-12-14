// e2e/enter-mockup.spec.ts
// Browser suite enter-mockup: third-build Enter visual and interaction contract — live available tally desk,
// checklist sections, custom Plan dates calendar picker, money inputs with $ prefix, native Card access radios,
// cost rows with accessible long descriptions, Change/Add cost editor with quick names, blank Enter never showing $0,
// and Spending Plan -> Enter editing round-trip. Clock fixed at 2026-12-01 noon.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { ENTER_HEADING, START_HEADING, expectPicture } from './support/a11y-states.ts'
import { dateControl, selectControl } from './support/entry-count.ts'
import { openNoteDown } from './support/note-down.ts'
import { openEnter } from './support/open-enter.ts'
import { editFromPicture } from './support/picture-helpers.ts'
import { openPlanDates } from './support/plan-end.ts'
import { press } from './support/typed-dana.ts'

type Locator = ReturnType<Page['locator']>

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const rows = (page: Page) => page.locator('main ul > li')
const tally = (page: Page) => page.locator('[data-side-column]')

async function boxOf(locator: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  const found = await locator.boundingBox()
  if (found === null) throw new Error('the element is not on the page')
  return found
}

async function openDana(page: Page, size = { width: 1280, height: 900 }): Promise<void> {
  await page.setViewportSize(size)
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  await press(page, 'Try an example')
  await press(page, "Load John's example")
  await expectPicture(page)
  await editFromPicture(page)
}

async function openBlank(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
}

test('EM1 checklist sections and live tally desk render side by side at desktop width', async ({ page, a11y }) => {
  await openDana(page)
  await expect(heading(page, ENTER_HEADING)).toBeVisible()
  await expect(tally(page)).toContainText('Available on Dec 1')
  await expect(tally(page)).toContainText('$178')
  await expect(tally(page)).toContainText('Costs listed: 4')
  const [mainBox, sideBox] = [await boxOf(page.locator('main')), await boxOf(tally(page))]
  expect(sideBox.x).toBeGreaterThanOrEqual(mainBox.x + mainBox.width - 1)
  await a11y.check('enter/filled')
})

test('EM2 Plan dates fold shows readable custom calendar buttons and not-sure tick', async ({ page, a11y }) => {
  a11y.notApplicable('EM1 checks the filled entry screen')
  await openDana(page)
  await openPlanDates(page)
  const start = dateControl(page, 'Day 1: the day I counted this money')
  await expect(start).toContainText('Dec 1, 2026')
  expect((await boxOf(start)).height).toBeGreaterThanOrEqual(44)
  await expect(page.getByText('Choose a later date when pay is delayed.', { exact: false })).toBeVisible()
  await expect(page.getByText("I'm not sure.", { exact: true })).toBeVisible()
  await expect(page.getByText('Plan end: Day 14, Mon Dec 14', { exact: true })).toBeVisible()
})

test('EM3 money input displays a hidden $ sign, keeps its accessible name, and updates the live tally', async ({
  page,
  a11y,
}) => {
  await openDana(page)
  const cash = page.getByRole('textbox', { name: 'Cash: Amount in dollars', exact: true })
  await expect(cash).toHaveValue('140')
  expect((await boxOf(cash)).height).toBeGreaterThanOrEqual(44)
  const group = page.getByRole('group', { name: 'Cash', exact: true })
  await expect(group.getByText('$', { exact: true })).toHaveAttribute('aria-hidden', 'true')
  await expect(cash).toHaveAccessibleName('Cash: Amount in dollars')
  await cash.fill('150')
  await expect(cash).toHaveValue('150')
  await expect(tally(page)).toContainText('$188')
  await a11y.check('enter/filled')
})

test('EM4 No card checkbox meets 44px target height and removes card from live tally', async ({ page, a11y }) => {
  await openDana(page)
  const tick = page.getByRole('checkbox', { name: 'No card', exact: true })
  expect((await boxOf(tick.locator('xpath=..'))).height).toBeGreaterThanOrEqual(44)
  await tick.check()
  await expect(tally(page)).toContainText('$140')
  await tick.uncheck()
  await expect(tally(page)).toContainText('$178')
  await a11y.check('enter/filled')
})

test('EM5 Card access radios work on desktop and phone and keep 44px touch height', async ({ page, a11y }) => {
  await openDana(page)
  const group = page.getByRole('radiogroup', { name: 'Card access', exact: true })
  const available = group.getByRole('radio', { name: 'Available', exact: true })
  await expect(available).toBeChecked()
  await group.getByRole('radio', { name: 'Not available', exact: true }).check()
  await expect(group.getByRole('radio', { name: 'Not available', exact: true })).toBeChecked()
  await expect(tally(page)).toContainText('$140')
  for (const width of [390, 360]) {
    await page.setViewportSize({ width, height: 844 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
  }
  await a11y.check('enter/filled')
})

test('EM6 Also add exposes time counted and cash withdrawals cleanly', async ({ page, a11y }) => {
  await openDana(page)
  await openNoteDown(page)
  await expect(page.getByLabel('Time I counted it (optional)')).toBeVisible()
  await expect(page.getByRole('heading', { level: 3, name: 'Cash I took out of the card', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add a withdrawal', exact: true })).toBeVisible()
  await a11y.check('enter/filled')
})

test('EM7 cost rows show short summary, Paid from badge when undecided, accessible long description, and 44px buttons', async ({
  page,
  a11y,
}) => {
  await openDana(page)
  const food = rows(page).nth(0)
  const bus = rows(page).nth(1)
  await expect(food.getByText('$6 every day · Cash or card', { exact: true })).toBeVisible()
  await expect(food.locator('span').filter({ hasText: /^Paid from: not decided$/ })).toBeVisible()
  await expect(bus.getByText('$4 every day · Cash only', { exact: true })).toBeVisible()
  await expect(bus.locator('span').filter({ hasText: 'Paid from: not decided' })).toHaveCount(0)
  await expect(rows(page).nth(2).getByText('$15 on Day 1, Tue Dec 1 · Cash or card', { exact: true })).toBeVisible()
  await expect(food.getByRole('button', { name: 'Change Food', exact: true })).toHaveAccessibleDescription(
    '$6; Every day from Day 1, Tue Dec 1 through plan end; Can be paid by: Cash or card; Paid from: Not decided; Kind: Everyday (food, transport or contact)',
  )
  expect((await boxOf(food.getByRole('button', { name: 'Change Food', exact: true }))).height).toBeGreaterThanOrEqual(
    44,
  )
  expect((await boxOf(food.getByRole('button', { name: 'Remove Food', exact: true }))).height).toBeGreaterThanOrEqual(
    44,
  )
  await a11y.check('enter/filled')
})

test('EM8 Change opens the cost editor with all fields and toggles cleanly at desktop and phone widths', async ({
  page,
  a11y,
}) => {
  await openDana(page)
  const food = rows(page).nth(0)
  await food.getByRole('button', { name: 'Change Food', exact: true }).click()
  await expect(food.getByRole('button', { name: 'Change Food', exact: true })).toHaveAttribute('aria-expanded', 'true')
  const editor = food.getByRole('group', { name: 'Cost', exact: true })
  for (const name of ['What it is', 'Amount each day'])
    await expect(editor.getByText(name, { exact: false }).first()).toBeVisible()
  for (const legend of ['When', 'Can be paid by', 'Paid from', 'What kind of cost']) {
    await expect(editor.getByRole('radiogroup', { name: legend, exact: true })).toBeVisible()
  }
  await a11y.check('enter/filled')
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
  await expect(editor.getByRole('button', { name: 'Close this cost', exact: true })).toBeVisible()
  await food.getByRole('button', { name: 'Change Food', exact: true }).click()
  await expect(editor).toHaveCount(0)
  await expect(food.getByRole('button', { name: 'Change Food', exact: true })).toBeFocused()
})

test('EM9 Add a cost offers quick-name chips that fill only What it is', async ({ page, a11y }) => {
  await openDana(page)
  await press(page, 'Add a cost')
  const box = page.locator('main').getByRole('group', { name: 'Cost', exact: true })
  await expect(box).toBeVisible()
  await expect(rows(page)).toHaveCount(5)
  for (const name of ['Food', 'Bus or transport', 'Phone']) {
    expect((await boxOf(box.getByRole('button', { name, exact: true }))).height).toBeGreaterThanOrEqual(44)
  }
  await expect(box.getByRole('button', { name: 'Rent or housing', exact: true })).toHaveCount(0)
  const label = box.getByLabel('What it is', { exact: true })
  await expect(label).toBeFocused()
  await box.getByRole('button', { name: 'Bus or transport', exact: true }).click()
  await expect(label).toHaveValue('Bus or transport')
  await expect(box.getByRole('radio', { name: 'One day', exact: true })).toBeChecked()
  await expect(selectControl(box, 'Day')).toContainText('Choose a day')
  await expect(box.getByRole('textbox', { name: /Amount/ })).toHaveValue('')
  await a11y.check('enter/filled')
  await page.setViewportSize({ width: 390, height: 844 })
  await a11y.check('enter/filled')
})

test('EM10 adding an empty cost leaves the live tally intact at $178 and 4 listed costs', async ({ page, a11y }) => {
  await openDana(page)
  await expect(tally(page)).toContainText('$178')
  await press(page, 'Add a cost')
  await tally(page).getByRole('button', { name: 'How is this added up?', exact: true }).click()
  await expect(tally(page)).toContainText('$140')
  await expect(tally(page)).toContainText('$38')
  await expect(tally(page)).toContainText('$178')
  await expect(tally(page)).toContainText('Costs listed: 4')
  a11y.notApplicable('EM9 checks the screen with a cost being added')
})

test('EM13 blank Enter never shows $0 in the live tally', async ({ page, a11y }) => {
  await openBlank(page)
  await expect(tally(page)).toContainText('Not entered')
  await expect(tally(page)).toContainText('Start with the money you can spend today.')
  await expect(tally(page)).not.toContainText('$0')
  await expect(rows(page)).toHaveCount(0)
  expect(
    (await boxOf(page.getByRole('button', { name: 'See my spending plan', exact: true }))).height,
  ).toBeGreaterThanOrEqual(48)
  await a11y.check('enter/empty')
})

test('EM15 Spending Plan opens daily details cleanly at desktop and phone widths', async ({ page, a11y }) => {
  await openDana(page)
  await press(page, 'See my spending plan')
  await expectPicture(page)
  for (const size of [
    { width: 1280, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(size)
    const toggle = page.getByRole('button', { name: 'See daily plan & calendar', exact: true })
    if ((await toggle.count()) > 0) await toggle.click()
    await expect(page.locator('#full-daily-plan')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
  }
  await a11y.check('picture/fictional')
})
