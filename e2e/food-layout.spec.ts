// e2e/food-layout.spec.ts
// Browser suite food-layout: rows FL1 to FL6 adapted to third-build GuideSpread food & essentials screens.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { START_HEADING } from './support/a11y-states.ts'
import { pickOption, selectControl } from './support/entry-count.ts'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const zipBox = (page: Page) => page.getByLabel('ZIP code', { exact: true })
const countyControl = (page: Page) => selectControl(page, 'Choose my county instead')
const routeCard = (page: Page) => page.locator('[data-route-card]')

async function openChooser(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-03T12:00:00'))
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await expect(heading(page, 'Help with essentials.')).toBeFocused()
}

async function openCalifornia(page: Page): Promise<void> {
  await openChooser(page)
  await page.getByRole('button', { name: 'California county steps', exact: true }).click()
  await expect(heading(page, 'Start food assistance.')).toBeFocused()
}

async function openElsewhere(page: Page): Promise<void> {
  await openChooser(page)
  const summary = page.locator('main summary', { hasText: 'In California? Search by ZIP or county' })
  if ((await summary.locator('..').getAttribute('open')) === null) await summary.click()
  await page.getByRole('button', { name: 'Somewhere else', exact: true }).click()
  await expect(heading(page, 'Start food assistance.')).toBeFocused()
}

type Look = { border: string; style: string; radius: number; shadow: string; fill: string; overflow: string }

const lookOf = (locator: ReturnType<Page['locator']>): Promise<Look> =>
  locator.evaluate((element) => {
    const style = getComputedStyle(element)
    return {
      border: `${style.borderTopWidth} ${style.borderTopColor}`,
      style: style.borderTopStyle,
      radius: Number.parseFloat(style.borderTopLeftRadius),
      shadow: style.boxShadow,
      fill: style.backgroundColor,
      overflow: style.overflow,
    }
  })

const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

test('FL1 the ZIP form is a framed card, the ZIP box fits cleanly, and there is zero sideways scroll', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FL1 reads the look; K2 of food-california checks the empty screen')
  await openCalifornia(page)
  const form = page.locator('main form')
  const look = await lookOf(form)
  expect(look.style).not.toBe('none')
  expect(look.radius).toBeGreaterThanOrEqual(4)
  const zip = await zipBox(page).boundingBox()
  expect(zip?.height ?? 0).toBeGreaterThanOrEqual(44)
  await expect(countyControl(page)).toBeVisible()
  for (const width of [320, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    expect(await sideways(page), `${width}`).toBe(0)
    const [box, card] = await Promise.all([zipBox(page).boundingBox(), form.boundingBox()])
    expect((box?.x ?? 0) + (box?.width ?? 0), `${width}: the box stays in the card`).toBeLessThanOrEqual(
      (card?.x ?? 0) + (card?.width ?? 0) + 1,
    )
  }
})

test('FL2 a county card keeps visible overflow, readable head and foot, and page order across widths', async ({
  page,
  a11y,
}) => {
  await openCalifornia(page)
  await zipBox(page).fill('94401')
  await page.getByRole('button', { name: 'Show the ways to apply', exact: true }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County', exact: true })).toBeFocused()
  const look = await lookOf(routeCard(page))
  expect(look.style).not.toBe('none')
  expect(look.overflow).toBe('visible')
  const head = routeCard(page).locator('[data-card-head]')
  const foot = routeCard(page).locator('[data-card-foot]')
  await expect(head.getByRole('heading', { level: 2 })).toHaveText('CalFresh, San Mateo County')
  await expect(head).toContainText('ZIP 94401')
  await expect(foot.getByRole('button', { name: 'Not your county? Choose another', exact: true })).toBeVisible()
  await expect(foot).toContainText('The county decides eligibility and timing.')
  const tops = await Promise.all(
    [
      head,
      routeCard(page).getByRole('heading', { level: 3, name: 'Apply on the official website' }),
      routeCard(page).getByRole('heading', { level: 3, name: 'If the county asks for proof' }),
      foot,
    ].map(async (locator) => (await locator.boundingBox())?.y ?? -1),
  )
  expect(tops.every((top) => top >= 0)).toBe(true)
  expect(tops).toEqual(tops.toSorted((a, b) => a - b))
  for (const width of [320, 768, 1280, 1440]) {
    await page.setViewportSize({ width, height: 800 })
    expect(await sideways(page), `${width}`).toBe(0)
  }
  await a11y.check('food/filled')
})

test('FL3 the food-before-benefits card stays framed with or without a county card above it', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FL3 reads the look; K2 of food-california checks the screen')
  await openCalifornia(page)
  const part = page.locator('[data-food-now]')
  await expect(part.getByRole('heading', { level: 2 })).toHaveText('Food needed before benefits arrive')
  expect((await lookOf(part)).style).not.toBe('none')
  await pickOption(countyControl(page), 'Alameda County')
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, Alameda County', exact: true })).toBeVisible()
  expect((await lookOf(part)).style).not.toBe('none')
})

test('FL4 the Help with essentials spread shows tabs and place choices without sideways scroll', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FL4 reads the look; K1 of food-california checks routes')
  await openChooser(page)
  await expect(page.getByRole('tab', { name: 'Food today', exact: true })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Food benefits', exact: true })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Bill help', exact: true })).toBeVisible()
  const summary = page.locator('main summary', { hasText: 'In California? Search by ZIP or county' })
  await summary.click()
  await expect(page.getByRole('button', { name: 'California · CalFresh', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Somewhere else', exact: true })).toBeVisible()
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    expect(await sideways(page), `${width}`).toBe(0)
  }
})

test('FL5 the Somewhere else spread keeps its food card framed with zero sideways scroll', async ({ page, a11y }) => {
  a11y.notApplicable('FL5 reads the look; food-entry-only checks the screen')
  await openElsewhere(page)
  const part = page.locator('[data-food-now]')
  await expect(part).toHaveCount(1)
  expect((await lookOf(part)).style).not.toBe('none')
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    expect(await sideways(page), `${width}`).toBe(0)
    const main = await page.locator('main').boundingBox()
    expect(main?.width ?? 0, `${width}`).toBeGreaterThan(280)
    expect(main?.width ?? 0, `${width}`).toBeLessThanOrEqual(width)
  }
})

test('FL6 an outside link in a county card or the food part sits close under the line it belongs to', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FL6 measures the spacing; FL2 checks the filled screen')
  await openCalifornia(page)
  await zipBox(page).fill('94401')
  await page.getByRole('button', { name: 'Show the ways to apply', exact: true }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County', exact: true })).toBeFocused()
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    const gaps = await page.evaluate(() =>
      [...document.querySelectorAll('main [data-route-card] a, main [data-food-now] a')].flatMap((link) => {
        const before = link.previousElementSibling
        if (!(before instanceof HTMLParagraphElement)) return []
        const range = document.createRange()
        range.selectNodeContents(link)
        const text = range.getClientRects()[0]
        if (text === undefined) return []
        return [{ link: (link.textContent ?? '').slice(0, 30), gap: text.top - before.getBoundingClientRect().bottom }]
      }),
    )
    expect(gaps.length, `${width}`).toBeGreaterThanOrEqual(4)
    for (const { link, gap } of gaps) expect(gap, `${width}: ${link}`).toBeLessThanOrEqual(32)
  }
})
