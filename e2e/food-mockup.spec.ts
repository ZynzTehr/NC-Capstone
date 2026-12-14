// e2e/food-mockup.spec.ts
// Browser suite food-mockup: rows FM1 to FM8 adapted to the third-build GuideSpread California & Essentials screens.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { START_HEADING } from './support/a11y-states.ts'
import { pickOption, selectControl } from './support/entry-count.ts'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const zipBox = (page: Page) => page.getByLabel('ZIP code', { exact: true })
const countyList = (page: Page) => selectControl(page, 'Choose my county instead')
const routeCard = (page: Page) => page.locator('[data-route-card]')
const WIDE = { width: 1280, height: 900 }
const PHONE = { width: 390, height: 844 }

async function openCalifornia(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-03T12:00:00'))
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await page.getByRole('button', { name: 'California county steps', exact: true }).click()
  await expect(heading(page, 'Start food assistance.')).toBeFocused()
}

async function openCard(page: Page, county = 'Los Angeles County'): Promise<void> {
  await openCalifornia(page)
  await pickOption(countyList(page), county)
  await expect(routeCard(page)).toBeVisible()
}

const box = async (locator: ReturnType<Page['locator']>) => {
  const found = await locator.boundingBox()
  if (found === null) throw new Error('the element is not on the page')
  return found
}
const css = (locator: ReturnType<Page['locator']>, property: string) =>
  locator.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property)

test('FM1 the California spread keeps the ZIP form and county card cleanly sized inside the reading column', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FM1 measures; food-california checks the screens')
  await page.setViewportSize(WIDE)
  await openCard(page)
  const main = await box(page.locator('main'))
  expect(main.width).toBeGreaterThan(560)
  const form = await box(page.locator('main form'))
  expect(form.width).toBeLessThanOrEqual(main.width + 1)
  const card = await box(routeCard(page))
  expect(card.width).toBeLessThanOrEqual(main.width + 1)
  expect(card.width).toBeGreaterThan(main.width - 120)
})

test('FM2 the ZIP field has accessible description and stacks cleanly with its button on phones', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FM2 measures; K25 of food-california checks the names')
  await page.setViewportSize(WIDE)
  await openCalifornia(page)
  const field = await box(zipBox(page))
  const help = await box(page.getByText('Stays on this device. Nothing is kept or sent.', { exact: true }))
  expect(help.y).toBeGreaterThanOrEqual(field.y + field.height - 1)
  await expect(zipBox(page)).toHaveAccessibleDescription('Stays on this device. Nothing is kept or sent.')
  await page.setViewportSize(PHONE)
  const phoneField = await box(zipBox(page))
  const phoneButton = await box(page.getByRole('button', { name: 'Show the ways to apply', exact: true }))
  expect(phoneButton.y).toBeGreaterThanOrEqual(phoneField.y + phoneField.height - 1)
})

test('FM3 the food-bank box shows heading, address, official finder link and fallback line on desktop and phone', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FM3 measures; FL3 checks the look')
  await page.setViewportSize(WIDE)
  await openCalifornia(page)
  const part = page.locator('[data-food-now]')
  const title = part.getByRole('heading', { level: 2, name: 'Food needed before benefits arrive' })
  await expect(title).toBeVisible()
  const link = part.getByRole('link', {
    name: 'Open the food bank finder (opens the official site in a new tab)',
    exact: true,
  })
  const address = part.getByText('https://www.cafoodbanks.org/find-food/', { exact: true })
  await expect(address).toBeVisible()
  await expect(link).toBeVisible()
  await expect(page.locator('main').getByText(/^Link not working\?/)).toBeVisible()
  await page.setViewportSize(PHONE)
  const phoneTitle = await box(title)
  const phoneLink = await box(link)
  expect(phoneLink.y).toBeGreaterThan(phoneTitle.y)
})

test('FM4 the route card head displays the county heading and chip inside the framed card', async ({ page, a11y }) => {
  a11y.notApplicable('FM4 measures; FL2 checks the card')
  await page.setViewportSize(WIDE)
  await openCard(page)
  const card = routeCard(page)
  const head = card.locator('[data-card-head]')
  const heading2 = head.getByRole('heading', { level: 2 })
  await expect(heading2).toHaveText('CalFresh, Los Angeles County')
  const chip = head.locator('p').last()
  await expect(chip).toContainText('You chose this county')
  const [cBox, hBox] = await Promise.all([box(card), box(heading2)])
  expect(hBox.x).toBeGreaterThanOrEqual(cBox.x)
  expect(hBox.x + hBox.width).toBeLessThanOrEqual(cBox.x + cBox.width + 1)
})

test('FM5 the card has two numbered stops hidden from assistive technology and all three headings', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FM5 measures; FL2 checks the card')
  await page.setViewportSize(WIDE)
  await openCard(page)
  const dots = routeCard(page).locator('span[aria-hidden="true"]')
  await expect(dots).toHaveText(['1', '2'])
  for (const dot of await dots.all()) {
    const found = await box(dot)
    expect(found.width).toBeGreaterThanOrEqual(24)
    expect(found.height).toBeGreaterThanOrEqual(24)
    expect(await css(dot, 'border-top-left-radius')).toBe('50%')
  }
  await expect(routeCard(page).getByRole('heading', { level: 3 })).toHaveText([
    'Apply on the official website',
    'Paper and other ways to apply',
    'If the county asks for proof',
  ])
  await page.setViewportSize(PHONE)
  for (const dot of await dots.all()) expect((await box(dot)).width).toBeGreaterThanOrEqual(24)
})

test('FM6 the ways to apply are a definition list with six rows and safe outside links', async ({ page, a11y }) => {
  a11y.notApplicable('FM6 measures; K10 and K11 of food-california check the rows')
  await page.setViewportSize(WIDE)
  await openCard(page)
  const list = routeCard(page).locator('dl')
  await expect(list).toHaveCount(1)
  const rows = list.locator(':scope > div')
  await expect(rows.locator('dt')).toHaveText([
    'Phone',
    'Mail',
    'Fax',
    'In person',
    'Paper form',
    'California CalFresh line',
  ])
  const first = rows.first()
  await page.setViewportSize(PHONE)
  const [label, text] = await Promise.all([box(first.locator('dt')), box(first.locator('dd'))])
  expect(text.y).toBeGreaterThanOrEqual(label.y + label.height - 1)
  for (const link of await routeCard(page).locator('a').all()) {
    await expect(link).toContainText('(opens the official site in a new tab)')
  }
  await expect(page.locator('main').getByText(/^Link not working\?/)).toBeVisible()
})

test('FM7 the proof options are a native fold and the card foot holds the print and switch buttons', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FM7 measures; K13 of food-california checks the fold')
  await page.setViewportSize(WIDE)
  await openCard(page)
  const details = routeCard(page).locator('details')
  const summary = routeCard(page).locator('summary')
  await expect(summary).toHaveText('Show the options')
  await expect(details).not.toHaveAttribute('open', '')
  await summary.click()
  await expect(details).toHaveAttribute('open', '')
  const foot = routeCard(page).locator('[data-card-foot]')
  await expect(foot.locator('strong')).toHaveText('The county decides eligibility and timing.')
  const print = foot.getByRole('button', { name: 'Print this route card', exact: true })
  const another = foot.getByRole('button', { name: 'Not your county? Choose another', exact: true })
  await expect(print).toBeVisible()
  await expect(another).toBeVisible()
  await page.setViewportSize(PHONE)
  expect((await box(print)).height).toBeGreaterThanOrEqual(44)
  expect((await box(another)).height).toBeGreaterThanOrEqual(44)
})

test('FM8 the unknown-ZIP notice fits cleanly and returning to Help with essentials shows all three tabs', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FM8 measures; K7 of food-california checks the words')
  await page.setViewportSize(WIDE)
  await openCalifornia(page)
  await zipBox(page).fill('00000')
  await page.getByRole('button', { name: 'Show the ways to apply', exact: true }).click()
  const notice = page.locator('main h2', { hasText: 'is not in the California list' }).locator('xpath=..')
  await expect(notice).toBeVisible()
  expect((await box(notice)).width).toBeLessThanOrEqual((await box(page.locator('main'))).width + 1)
  await page.getByRole('button', { name: 'Choose a different place', exact: true }).click()
  await expect(heading(page, 'Help with essentials.')).toBeFocused()
  await expect(page.getByRole('tab')).toHaveText(['Food today', 'Food benefits', 'Bill help'])
})
