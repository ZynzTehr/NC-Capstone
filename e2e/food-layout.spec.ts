// e2e/food-layout.spec.ts
// Browser suite food-layout: rows FL1 to FL6 of ticket 55, stage E, the food pages and the route chooser in the redesign
// mockup's look. The ZIP form is an ink card with the county list under a dashed rule; a county's card is a raised card
// with its head and its foot on the warm tint under and over dashed rules; the food-before-benefits part is an ink card;
// each place on the chooser is a card. Every word, link and source stays, in the same page order, and no card hides what
// overflows it. The clock is fixed at 2026-12-03 noon, a day the California records are current.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const zipBox = (page: Page) => page.getByLabel('ZIP code', { exact: true })
const countyList = (page: Page) => page.getByLabel('Choose my county instead', { exact: true })
const routeCard = (page: Page) => page.locator('[data-route-card]')

async function openChooser(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-03T12:00:00'))
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Food', exact: true }).click()
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
}

async function openCalifornia(page: Page): Promise<void> {
  await openChooser(page)
  await page.getByRole('button', { name: 'California · CalFresh', exact: true }).click()
  await expect(heading(page, 'Start food assistance')).toBeFocused()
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

const INK_EDGE = '2px rgb(27, 36, 51)'
const CARD = 'rgb(255, 253, 247)'
const TINT = 'rgb(249, 243, 227)'

const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

test('FL1 the ZIP form is an ink card, the ZIP box is large, and the county list sits under a dashed rule', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FL1 reads the look; K2 of food-california checks the empty screen')
  await openCalifornia(page)
  const form = page.locator('main form')
  const look = await lookOf(form)
  expect(look.border).toBe(INK_EDGE)
  expect(look.radius).toBeGreaterThanOrEqual(12)
  expect(look.fill).toBe(CARD)
  const zip = await zipBox(page).boundingBox()
  expect(zip?.height ?? 0).toBeGreaterThanOrEqual(56)
  const rule = await countyList(page).evaluate((element) => {
    const field = element.parentElement
    return field === null ? '' : `${getComputedStyle(field).borderTopStyle} ${getComputedStyle(field).borderTopColor}`
  })
  expect(rule).toBe('dashed rgb(27, 36, 51)')
  for (const width of [320, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    expect(await sideways(page), `${width}`).toBe(0)
    const [box, card] = await Promise.all([zipBox(page).boundingBox(), form.boundingBox()])
    expect((box?.x ?? 0) + (box?.width ?? 0), `${width}: the box stays in the card`).toBeLessThanOrEqual(
      (card?.x ?? 0) + (card?.width ?? 0),
    )
  }
})

test('FL2 a county card is a raised card: its head and its foot on the tint, every part in the same page order', async ({
  page,
  a11y,
}) => {
  await openCalifornia(page)
  await zipBox(page).fill('94401')
  await page.getByRole('button', { name: 'Show the ways to apply', exact: true }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County', exact: true })).toBeFocused()
  const look = await lookOf(routeCard(page))
  expect(look.border).toBe(INK_EDGE)
  expect(look.shadow).not.toBe('none')
  expect(look.fill).toBe(CARD)
  // Nothing in the card is hidden by it: a long address wraps inside, it is never cut off.
  expect(look.overflow).toBe('visible')
  const head = routeCard(page).locator('[data-card-head]')
  const foot = routeCard(page).locator('[data-card-foot]')
  const headLook = await lookOf(head)
  expect(headLook.fill).toBe(TINT)
  expect(await head.evaluate((element) => getComputedStyle(element).borderBottomStyle)).toBe('dashed')
  expect((await lookOf(foot)).fill).toBe(TINT)
  expect((await lookOf(foot)).style).toBe('dashed')
  await expect(head.getByRole('heading', { level: 2 })).toHaveText('CalFresh, San Mateo County')
  await expect(head).toContainText('ZIP 94401')
  await expect(foot.getByRole('button', { name: 'Not your county? Choose another', exact: true })).toBeVisible()
  await expect(foot).toContainText('The county decides eligibility and timing.')
  // The head, the ways and the foot keep the page order and the screen order.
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

test('FL3 the food-before-benefits part is an ink card, with or without a county card above it', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FL3 reads the look; K2 of food-california checks the screen')
  await openCalifornia(page)
  const part = page.locator('[data-food-now]')
  await expect(part.getByRole('heading', { level: 2 })).toHaveText('Food needed before benefits arrive')
  const look = await lookOf(part)
  expect(look.border).toBe(INK_EDGE)
  expect(look.fill).toBe(CARD)
  await countyList(page).selectOption({ label: 'Alameda County' })
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, Alameda County', exact: true })).toBeVisible()
  expect((await lookOf(part)).border).toBe(INK_EDGE)
})

test('FL4 each place on the route chooser is a raised door card that holds its button and its lines', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FL4 reads the look; K1 of food-california checks the chooser')
  await openChooser(page)
  for (const name of ['California · CalFresh', 'Somewhere else']) {
    const button = page.getByRole('button', { name, exact: true })
    const card = button.locator('xpath=ancestor::li[1]')
    const look = await lookOf(card)
    // Start's door card: the 2 pixel Ink edge, the card fill, radius 18 and the offset shadow.
    expect(look.border, name).toBe(INK_EDGE)
    expect(look.fill, name).toBe(CARD)
    expect(await card.evaluate((element) => getComputedStyle(element).borderTopLeftRadius), name).toBe('18px')
    expect(await card.evaluate((element) => getComputedStyle(element).boxShadow), name).toContain('6px 6px')
    const [inner, outer] = await Promise.all([button.boundingBox(), card.boundingBox()])
    expect((inner?.x ?? 0) > (outer?.x ?? 0), name).toBe(true)
  }
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    expect(await sideways(page), `${width}`).toBe(0)
  }
})

test('FL5 the Somewhere else page takes the wide frame, with its food part as an ink card', async ({ page, a11y }) => {
  a11y.notApplicable('FL5 reads the look; food-entry-only checks the screen')
  await openChooser(page)
  await page.getByRole('button', { name: 'Somewhere else', exact: true }).click()
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  const part = page.locator('[data-food-now]')
  await expect(part).toHaveCount(1)
  expect((await lookOf(part)).border).toBe(INK_EDGE)
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    expect(await sideways(page), `${width}`).toBe(0)
    const main = await page.locator('main').boundingBox()
    // The wide frame: the whole width of the column, up to 1136 pixels from 64em.
    if (width === 1280) expect(main?.width ?? 0, `${width}: the wide frame`).toBeGreaterThan(1100)
    else expect(main?.width ?? 0, `${width}: the narrow window`).toBeLessThanOrEqual(width)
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
    // From the line's foot to the link's text: the line's small margin, the link's own padding and, for the primary
    // link, its edge. It was 32 to 39 pixels before the fix.
    for (const { link, gap } of gaps) expect(gap, `${width}: ${link}`).toBeLessThanOrEqual(24)
  }
})
