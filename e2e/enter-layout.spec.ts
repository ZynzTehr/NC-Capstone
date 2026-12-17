// e2e/enter-layout.spec.ts
// Browser suite enter-layout: third-build Enter checklist spread layout (left checklist column + right live available tally desk
// from 64em, stacked below 64em, Plan dates and Also add folds, native radios/checkboxes, sticky tally, keyboard order = DOM order,
// error summary banner, and zero sideways scroll down to 320px). Clock fixed at 2026-12-01 noon.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { ENTER_HEADING, START_HEADING, expectPicture } from './support/a11y-states.ts'
import { pickOption, selectControl } from './support/entry-count.ts'
import { domStops, walkStops } from './support/keyboard.ts'
import { NOTE_DOWN, noteDownFold, openNoteDown } from './support/note-down.ts'
import { openEnter } from './support/open-enter.ts'
import { editFromPicture } from './support/picture-helpers.ts'
import { openPlanDates } from './support/plan-end.ts'
import { ensureCheck, press } from './support/typed-dana.ts'

type Locator = ReturnType<Page['locator']>

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const region = (page: Page, name: string) => page.getByRole('region', { name, exact: true })
const amountIn = (page: Page, legend: string) =>
  page.getByRole('group', { name: legend, exact: true }).getByLabel('Amount in dollars')
const sideColumn = (page: Page) => page.locator('[data-side-column]')
const position = (page: Page) => sideColumn(page).evaluate((element) => getComputedStyle(element).position)
const scrollsSideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

async function openEntry(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
}

/** Dana's fictional example, opened on Enter from the spending plan. */
async function openDana(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  await press(page, 'Try an example')
  await press(page, "Load John's example")
  await expectPicture(page)
  await editFromPicture(page)
}

async function boxOf(locator: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  const found = await locator.boundingBox()
  if (found === null) throw new Error('the element is not on the page')
  return found
}

async function inPageOrder(locators: Locator[]): Promise<boolean> {
  for (let index = 1; index < locators.length; index += 1) {
    const before = locators[index - 1]
    const after = await locators[index]?.elementHandle()
    if (before === undefined || after === undefined || after === null) return false
    const follows = await before.evaluate(
      (element, later) => (element.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
      after,
    )
    if (!follows) return false
  }
  return true
}

const parts = (page: Page): Locator[] => [
  region(page, 'Money I have now'),
  region(page, 'Money coming in'),
  region(page, 'Expenses'),
  page.getByRole('button', { name: 'See my spending plan', exact: true }),
]

test('EL1 at 1280 and 1024 the checklist sits on the left and the live tally desk sits beside it on the right', async ({
  page,
  a11y,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await openDana(page)
  expect(await inPageOrder([...parts(page), sideColumn(page)])).toBe(true)
  for (const width of [1280, 1024]) {
    await page.setViewportSize({ width, height: 800 })
    const [money, coming, expenses, submit, side] = await Promise.all([...parts(page), sideColumn(page)].map(boxOf))
    if (!money || !coming || !expenses || !submit || !side) throw new Error('a part is missing')
    expect(side.x, `${width}: the tally desk is right of the checklist`).toBeGreaterThanOrEqual(
      money.x + money.width - 1,
    )
    expect(coming.y).toBeGreaterThan(money.y + money.height - 1)
    expect(expenses.y).toBeGreaterThan(coming.y + coming.height - 1)
    expect(submit.y).toBeGreaterThan(expenses.y + expenses.height - 1)
    expect(await scrollsSideways(page)).toBe(0)
  }
  await a11y.check('enter/filled')
})

test('EL2 below 56.25em the checklist and tally desk stack cleanly with no sideways scroll down to 320', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('EL2 measures the layout; EL1 checks the filled entry screen')
  await page.setViewportSize({ width: 896, height: 800 })
  await openDana(page)
  for (const width of [896, 640, 360, 320]) {
    await page.setViewportSize({ width, height: 800 })
    const boxes = await Promise.all([...parts(page), sideColumn(page)].map(boxOf))
    for (let index = 1; index < boxes.length; index += 1) {
      expect(boxes[index]?.y ?? 0, `${width}: part ${index} is below part ${index - 1}`).toBeGreaterThan(
        boxes[index - 1]?.y ?? 0,
      )
    }
    expect(await scrollsSideways(page), `${width}: no sideways scroll`).toBe(0)
  }
  await openPlanDates(page)
  await openNoteDown(page)
  await page.setViewportSize({ width: 320, height: 800 })
  expect(await scrollsSideways(page), '320 with folds open: no sideways scroll').toBe(0)
})

test('EL3 checklist headings keep semantic level-2 hierarchy and decorative pocket object hidden from assistive tech', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('EL3 reads the headings; EL4 checks the empty entry screen')
  await page.setViewportSize({ width: 1280, height: 800 })
  await openEntry(page)
  await expect(page.locator('main').getByRole('heading', { level: 2 })).toHaveText([
    'Money I have now',
    'Money coming in',
    'Expenses',
  ])
  await expect(page.locator('main [aria-hidden="true"] img').first()).toBeVisible()
})

test('EL4 Also add is shut on an empty screen and holds time counted and cash withdrawals', async ({ page, a11y }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await openEntry(page)
  const fold = noteDownFold(page)
  await expect(fold).not.toHaveAttribute('open')
  await expect(fold.locator('summary')).toContainText(NOTE_DOWN)
  for (const id of ['time', 'add-withdrawal']) {
    const inner = fold.locator(`[id="${id}"]`)
    await expect(inner).toHaveCount(1)
    await expect(inner).toBeHidden()
  }
  await openNoteDown(page)
  await expect(page.getByLabel('Time I counted it (optional)', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { level: 3, name: 'Cash I took out of the card', exact: true })).toBeVisible()
  await a11y.check('enter/empty')
})

test('EL5 Also add opens on error inside it and leaves itself shut when an error is outside', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('EL5 reads the fold; B20 checks the error screen')
  await openEntry(page)
  await ensureCheck(page, 'chk-cash')
  await amountIn(page, 'Cash').fill('140')
  await ensureCheck(page, 'chk-card')
  await amountIn(page, 'Money on my release card').fill('38')
  await page.getByRole('radio', { name: 'Available', exact: true }).check()
  await openNoteDown(page)
  await press(page, 'Add a withdrawal')
  await pickOption(selectControl(page, 'Day I took the cash out'), 'Day 1, Tue Dec 1')
  await amountIn(page, 'Cash I received').fill('100')
  await noteDownFold(page).locator('summary').click()
  await expect(noteDownFold(page)).not.toHaveAttribute('open')
  await press(page, 'See my spending plan')
  await expect(page.getByText('1 thing to fix. Nothing is kept yet.')).toBeVisible()
  await expect(noteDownFold(page)).toHaveAttribute('open', '')
  await expect(page.getByRole('radio', { name: 'Yes, already included', exact: true })).toBeFocused()
  await openEntry(page)
  await ensureCheck(page, 'chk-cash')
  await amountIn(page, 'Cash').fill('abc')
  await press(page, 'See my spending plan')
  await expect(amountIn(page, 'Cash')).toBeFocused()
  await expect(noteDownFold(page)).not.toHaveAttribute('open')
})

test('EL6 with the keyboard the fold opens and shuts on Enter/Space and Tab order equals page order at 1280 and 360', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('EL6 walks the stops; K1 and B12 check the stops by name')
  await page.setViewportSize({ width: 1280, height: 800 })
  await openEntry(page)
  const wide = await walkStops(page)
  expect(wide.map((stop) => stop.name)).toEqual(await domStops(page))
  expect(wide.filter((stop) => !stop.ring)).toEqual([])
  await noteDownFold(page).locator('summary').focus()
  await page.keyboard.press('Enter')
  await expect(noteDownFold(page)).toHaveAttribute('open', '')
  const opened = (await walkStops(page)).map((stop) => stop.name)
  expect(opened).toEqual(await domStops(page))
  await page.setViewportSize({ width: 360, height: 740 })
  const narrow = (await walkStops(page)).map((stop) => stop.name)
  expect(narrow).toEqual(await domStops(page))
  await noteDownFold(page).locator('summary').focus()
  await page.keyboard.press('Space')
  await expect(noteDownFold(page)).not.toHaveAttribute('open')
})

test('EL7 Card access radios and balance ticks remain native controls with accessible names and keyboard focus rings', async ({
  page,
  a11y,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await openEntry(page)
  await ensureCheck(page, 'chk-cash')
  await ensureCheck(page, 'chk-card')
  const access = page.getByRole('radiogroup', { name: 'Card access', exact: true })
  await expect(access.getByRole('radio')).toHaveCount(3)
  const names = await access
    .getByRole('radio')
    .evaluateAll((radios) => radios.map((radio) => (radio instanceof HTMLInputElement ? radio.name : '')))
  expect(new Set(names).size).toBe(1)
  await access.getByRole('radio', { name: 'Available', exact: true }).focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('ArrowRight')
  await expect(access.getByRole('radio', { name: 'Not available', exact: true })).toBeChecked()
  await expect(access.getByRole('radio', { name: 'Not available', exact: true })).toBeFocused()
  for (const [group, name] of [
    ['Cash', "Cash: I don't know"],
    ['Money on my release card', 'No card'],
  ] as const) {
    const tick = page.getByRole('group', { name: group, exact: true }).getByRole('checkbox', { name, exact: true })
    await expect(tick).toBeVisible()
    await tick.focus()
    await page.keyboard.press('Space')
    await expect(tick).toBeChecked()
  }
  await page.keyboard.press('Space')
  const cash = page.getByRole('textbox', { name: 'Cash: Amount in dollars', exact: true })
  await expect(cash).toHaveCount(1)
  const sign = page.getByRole('group', { name: 'Cash', exact: true }).getByText('$', { exact: true })
  await expect(sign).toHaveAttribute('aria-hidden', 'true')
  await a11y.check('enter/filled')
})

test('EL8 at 1280 by 800 the tally desk stays sticky on desktop and unsticks below 64em', async ({ page, a11y }) => {
  a11y.notApplicable('EL8 reads the position of the side column; EL1 checks the entry screen')
  await page.setViewportSize({ width: 1280, height: 800 })
  await openDana(page)
  await expect.poll(() => position(page)).toBe('sticky')
  await page.getByRole('button', { name: 'See my spending plan', exact: true }).scrollIntoViewIfNeeded()
  await expect(sideColumn(page)).toBeInViewport()
  for (const width of [1023, 360]) {
    await page.setViewportSize({ width, height: 2000 })
    await expect.poll(() => position(page), `${width} wide`).not.toBe('sticky')
  }
})

test('EL9 with reduced motion live tally updates cleanly with no active animations', async ({ page, a11y }) => {
  a11y.notApplicable('EL9 checks animations; EL4 checks the empty entry screen')
  await page.setViewportSize({ width: 1280, height: 800 })
  await openEntry(page)
  await ensureCheck(page, 'chk-cash')
  await amountIn(page, 'Cash').fill('140')
  await ensureCheck(page, 'chk-card')
  await page.getByRole('checkbox', { name: 'No card', exact: true }).check()
  await amountIn(page, 'Cash').fill('150')
  await expect(sideColumn(page)).toContainText('$150')
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
})

test('EL11 an error summary appears at the top of the checklist when validation fails', async ({ page, a11y }) => {
  a11y.notApplicable('EL11 checks error summary placement; B20 checks the error screen')
  for (const width of [1280, 360]) {
    await page.setViewportSize({ width, height: 800 })
    await openEntry(page)
    await ensureCheck(page, 'chk-cash')
    await amountIn(page, 'Cash').fill('abc')
    await press(page, 'See my spending plan')
    const summary = page.locator('main output').filter({ hasText: /to fix\. Nothing is kept yet\./ })
    await expect(summary).toBeVisible()
    const [sumBox, btnBox] = [
      await boxOf(summary),
      await boxOf(page.getByRole('button', { name: 'See my spending plan', exact: true })),
    ]
    expect(btnBox.y, `${width}: submit stays below error summary`).toBeGreaterThan(sumBox.y + sumBox.height)
  }
})

test('EL12 Enter marks a field in error with a visible 2px border and error tint', async ({ page, a11y }) => {
  a11y.notApplicable('the Enter screen is checked by its own suites')
  await openEntry(page)
  await ensureCheck(page, 'chk-cash')
  await amountIn(page, 'Cash').fill('abc')
  await press(page, 'See my spending plan')
  await expect(page.getByText('1 thing to fix. Nothing is kept yet.')).toBeVisible()
  const found = await page.locator('[data-needs-change]').evaluateAll((elements) =>
    elements.map((element) => {
      const style = getComputedStyle(element)
      return {
        edges: [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth],
        barColour: style.borderLeftColor,
        tint: style.backgroundColor,
      }
    }),
  )
  expect(found.length).toBe(1)
  expect(found[0]?.edges).toEqual(['2px', '2px', '2px', '2px'])
  expect(found[0]?.barColour).toBe('rgb(150, 50, 28)')
  expect(found[0]?.tint).toBe('rgb(255, 241, 236)')
})
