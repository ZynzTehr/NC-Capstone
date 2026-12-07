// e2e/food-mockup.spec.ts
// Browser suite food-mockup: rows FM1 to FM8 of ticket 56, stage D (rows F1 to F13 of the difference list), measured at
// 1280 by 900 and 390 by 844 with the clock fixed at 2026-12-03 noon, a day the California records are current. The food
// pages take the wide frame; the ZIP box is up to 760 pixels; the route card is the mockup's, with its head as a row, its
// two numbered stops, a definition list of the ways to apply, a native proof fold and a foot with a ghost print button; the
// food-bank box is a row with the address written out and the link at the right. Every link keeps its words.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const zipBox = (page: Page) => page.getByLabel('ZIP code', { exact: true })
const countyList = (page: Page) => page.getByLabel('Choose my county instead', { exact: true })
const routeCard = (page: Page) => page.locator('[data-route-card]')
const WIDE = { width: 1280, height: 900 }
const PHONE = { width: 390, height: 844 }

async function openCalifornia(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-03T12:00:00'))
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Food', exact: true }).click()
  await page.getByRole('button', { name: 'California · CalFresh', exact: true }).click()
  await expect(heading(page, 'Start food assistance')).toBeFocused()
}

async function openCard(page: Page, county = 'Los Angeles County'): Promise<void> {
  await openCalifornia(page)
  await countyList(page).selectOption({ label: county })
  await expect(routeCard(page)).toBeVisible()
}

const box = async (locator: ReturnType<Page['locator']>) => {
  const found = await locator.boundingBox()
  if (found === null) throw new Error('the element is not on the page')
  return found
}
const css = (locator: ReturnType<Page['locator']>, property: string) =>
  locator.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property)

test('FM1 the food pages take the wide frame: the ZIP box is at most 760 wide, the route card the whole width', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FM1 measures; food-california checks the screens')
  await page.setViewportSize(WIDE)
  await openCard(page)
  const main = await box(page.locator('main'))
  expect(main.width).toBeCloseTo(1136, 0)
  const form = await box(page.locator('main form'))
  expect(form.width).toBeLessThanOrEqual(760.5)
  expect(form.width).toBeGreaterThan(700)
  const card = await box(routeCard(page))
  expect(card.width).toBeGreaterThan(main.width - 16)
  expect(await css(page.locator('main > p').first(), 'font-size')).toBe('18px')
})

test('FM2 the ZIP field and its button share a row from 64em, with the help under the field and tied to it', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FM2 measures; K25 of food-california checks the names')
  await page.setViewportSize(WIDE)
  await openCalifornia(page)
  const field = await box(zipBox(page))
  const button = await box(page.getByRole('button', { name: 'Show the ways to apply', exact: true }))
  expect(Math.abs(button.y + button.height / 2 - (field.y + field.height / 2))).toBeLessThanOrEqual(8)
  expect(button.x).toBeGreaterThan(field.x + field.width)
  const help = await box(page.getByText('Stays on this device. Nothing is saved or sent.', { exact: true }))
  expect(help.y).toBeGreaterThanOrEqual(field.y + field.height)
  await expect(zipBox(page)).toHaveAccessibleDescription('Stays on this device. Nothing is saved or sent.')
  await page.setViewportSize(PHONE)
  const phoneField = await box(zipBox(page))
  const phoneButton = await box(page.getByRole('button', { name: 'Show the ways to apply', exact: true }))
  expect(phoneButton.y).toBeGreaterThanOrEqual(phoneField.y + phoneField.height)
})

test('FM3 the food-bank box is a row from 64em: heading, text and address at the left, the link at the right as a ghost button', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FM3 measures; FL3 checks the look')
  await page.setViewportSize(WIDE)
  await openCalifornia(page)
  const part = page.locator('[data-food-now]')
  const title = part.getByRole('heading', { level: 2, name: 'Food needed before benefits arrive' })
  expect(await css(title, 'font-size')).toBe('24px')
  const link = part.getByRole('link', {
    name: 'Open the food bank finder (opens the official site in a new tab)',
    exact: true,
  })
  const address = part.getByText('https://www.cafoodbanks.org/find-food/', { exact: true })
  await expect(address).toBeVisible()
  const [t, l, a] = await Promise.all([box(title), box(link), box(address)])
  expect(l.x).toBeGreaterThan(t.x + 500)
  expect(a.x).toBeCloseTo(t.x, 0)
  expect(await css(link, 'border-top-width')).toBe('2px')
  expect(await css(link, 'background-color')).toBe('rgba(0, 0, 0, 0)')
  await expect(part.getByText(/^Link not working\?/)).toBeVisible()
  await page.setViewportSize(PHONE)
  const phoneTitle = await box(title)
  const phoneLink = await box(link)
  expect(phoneLink.y).toBeGreaterThan(phoneTitle.y)
})

test("FM4 the route card is the mockup's: radius 20, a 7 pixel shadow, a head as a row with the chip at the right", async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FM4 measures; FL2 checks the card')
  await page.setViewportSize(WIDE)
  await openCard(page)
  const card = routeCard(page)
  expect(await css(card, 'border-top-left-radius')).toBe('20px')
  expect(await css(card, 'box-shadow')).toContain('7px 7px')
  const head = card.locator('[data-card-head]')
  const heading2 = head.getByRole('heading', { level: 2 })
  expect(await css(heading2, 'font-size')).toBe('34px')
  const chip = head.locator('p').last()
  expect(await css(chip, 'font-size')).toBe('15px')
  const [h, c] = await Promise.all([box(heading2), box(chip)])
  expect(c.x).toBeGreaterThan(h.x + h.width)
  expect(Math.abs(c.y + c.height / 2 - (h.y + h.height))).toBeLessThan(60)
  expect(c.height).toBeLessThanOrEqual(30)
  expect(await css(head, 'padding-left')).toBe('28px')
  expect(await css(head, 'padding-top')).toBe('22px')
})

test('FM5 the card has two numbered stops of 34 pixels, 28 on a phone, hidden from assistive technology', async ({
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
    expect(found.width).toBeCloseTo(34, 0)
    expect(found.height).toBeCloseTo(34, 0)
    expect(await css(dot, 'border-top-left-radius')).toBe('50%')
    expect(await css(dot, 'background-color')).toBe('rgb(27, 36, 51)')
  }
  await expect(routeCard(page).getByRole('heading', { level: 3 })).toHaveText([
    'Apply on the official website',
    'Paper and other ways to apply',
    'If the county asks for proof',
  ])
  await page.setViewportSize(PHONE)
  for (const dot of await dots.all()) expect((await box(dot)).width).toBeCloseTo(28, 0)
  expect(await css(routeCard(page).locator('[data-card-head] h2'), 'font-size')).toBe('28px')
})

test('FM6 the ways to apply are a definition list: a 150 pixel label column with dotted rules from 64em, one column below', async ({
  page,
  a11y,
}) => {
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
  expect(await css(first, 'grid-template-columns')).toMatch(/^150px /)
  expect(await css(first, 'border-bottom-style')).toBe('dotted')
  expect(await css(rows.last(), 'border-bottom-style')).toBe('none')
  await page.setViewportSize(PHONE)
  const [label, text] = await Promise.all([box(first.locator('dt')), box(first.locator('dd'))])
  expect(text.y).toBeGreaterThanOrEqual(label.y + label.height - 1)
  // Every outside link keeps its words and its line.
  for (const link of await routeCard(page).locator('a').all()) {
    await expect(link).toContainText('(opens the official site in a new tab)')
    await expect(link.locator('xpath=following-sibling::p[1]')).toContainText('Link not working?')
  }
})

test('FM7 the proof options are a native fold with a serif summary, and the foot has a ghost print button beside the link', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FM7 measures; K13 of food-california checks the fold')
  await page.setViewportSize(WIDE)
  await openCard(page)
  const summary = routeCard(page).locator('summary')
  await expect(summary).toHaveText('Show the options')
  expect(await css(summary, 'font-family')).toContain('Iowan Old Style')
  expect(await css(summary, 'font-weight')).toBe('700')
  expect(await summary.evaluate((element) => getComputedStyle(element, '::before').content)).toMatch(/^"\+"( \/ "")?$/)
  await summary.click()
  expect(await summary.evaluate((element) => getComputedStyle(element, '::before').content)).toMatch(/^"−"( \/ "")?$/)
  const foot = routeCard(page).locator('[data-card-foot]')
  await expect(foot.locator('strong')).toHaveText('The county decides eligibility and timing.')
  expect(await css(foot.locator('strong'), 'font-weight')).toBe('700')
  const print = foot.getByRole('button', { name: 'Print this route card', exact: true })
  const another = foot.getByRole('button', { name: 'Not your county? Choose another', exact: true })
  expect(await css(print, 'border-top-width')).toBe('2px')
  expect(await css(print, 'background-color')).toBe('rgba(0, 0, 0, 0)')
  const [p, o] = await Promise.all([box(print), box(another)])
  expect(o.x).toBeGreaterThan(p.x + p.width)
  await page.setViewportSize(PHONE)
  const card = await box(routeCard(page))
  expect((await box(print)).width).toBeGreaterThan(card.width - 60)
})

test('FM8 the notice for a ZIP the list does not hold is radius 14 on the warm fill, and the chooser holds two door cards', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FM8 measures; K7 of food-california checks the words')
  await page.setViewportSize(WIDE)
  await openCalifornia(page)
  await zipBox(page).fill('00000')
  await page.getByRole('button', { name: 'Show the ways to apply', exact: true }).click()
  const notice = page.locator('main h2', { hasText: 'is not in the California list' }).locator('xpath=..')
  expect(await css(notice, 'border-top-left-radius')).toBe('14px')
  expect(await css(notice, 'background-color')).toBe('rgb(255, 250, 240)')
  expect((await box(notice)).width).toBeLessThanOrEqual(760.5)
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Food', exact: true }).click()
  const doors = page.locator('main ul > li')
  await expect(doors).toHaveCount(2)
  const [first, second] = await Promise.all([box(doors.nth(0)), box(doors.nth(1))])
  expect(Math.abs(first.y - second.y)).toBeLessThanOrEqual(1)
  expect(second.x).toBeGreaterThan(first.x + first.width)
})
