// e2e/guided-mockup.spec.ts
// Browser suite guided-mockup: rows GM1 to GM6 of ticket 56, stage C. The guided start as the redesign mockup draws it: a card
// 1120 pixels wide from 64em straight under its heading, a step heading of 1.5 times the text, boxes in panels with a
// 1.5 pixel soft edge and "I don't know" under them, Ink text buttons, a ghost Skip, and the options 48 pixels tall. The
// guided start keeps its own error look (GL5). The clock is 2026-12-01 noon.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { dateControl, selectControl } from './support/entry-count.ts'
import { back, next, openGuided, openOption, panel, stepHeading, toStep, typeAmount } from './support/typed-guided.ts'
import { press } from './support/typed-dana.ts'

type Locator = ReturnType<Page['locator']>

const INK = 'rgb(27, 36, 51)'
const SOFT = 'rgb(72, 81, 100)'
const PRIMARY = 'rgb(36, 59, 107)'
const CONTROL_EDGE = 'rgb(128, 121, 102)'

async function boxOf(locator: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  const found = await locator.boundingBox()
  if (found === null) throw new Error('the element is not on the page')
  return found
}
/** The computed values of the named properties, written in camel case: `paddingTop` reads `padding-top`. */
const style = (locator: Locator, ...names: string[]): Promise<Record<string, string>> =>
  locator.evaluate((element, wanted) => {
    const computed = getComputedStyle(element)
    return Object.fromEntries(
      wanted.map((name) => [name, computed.getPropertyValue(name.replaceAll(/[A-Z]/g, (m) => `-${m.toLowerCase()}`))]),
    )
  }, names)

const card = (page: Page) => page.locator('main h2').first().locator('xpath=..')

test.use({ viewport: { width: 1280, height: 900 } })

test('GM1 the card is 1120 pixels wide at 80, straight under its heading, with 18 by 18 pixels of padding and 24 under it; the step heading is 25.5 pixels', async ({
  page,
  a11y,
}) => {
  await openGuided(page)
  const heading = await boxOf(page.getByRole('heading', { level: 1, name: 'A few questions first' }))
  const frame = await boxOf(card(page))
  expect([frame.x, frame.width]).toEqual([80, 1120])
  expect(frame.y - (heading.y + heading.height), 'the card sits straight under the heading').toBeLessThanOrEqual(2)
  expect(await style(card(page), 'paddingTop', 'paddingLeft', 'paddingBottom', 'marginBottom')).toEqual({
    paddingTop: '18px',
    paddingLeft: '18px',
    paddingBottom: '8px',
    marginBottom: '24px',
  })
  expect(await style(stepHeading(page, 'Taking stock'), 'fontSize', 'marginTop', 'marginBottom')).toEqual({
    fontSize: '25.5px',
    marginTop: '0px',
    marginBottom: '0px',
  })
  // The intro runs the width of the card.
  const second = await boxOf(page.getByText('A few questions will start your money picture.', { exact: false }))
  expect(second.width).toBeGreaterThan(900)
  // The end date is a standard 44 pixel box, 14 rem wide, like every other field (ticket 61, stage 3d, the owner's pick of
  // 2026-12-08: it was as wide as its content and 52 pixels tall; row AL6 of guided-align.spec.ts checks its edge).
  const date = await boxOf(dateControl(page, 'When does this plan end?'))
  expect(date.height).toBeGreaterThanOrEqual(44)
  expect(date.height).toBeLessThanOrEqual(45)
  expect(date.width).toBeCloseTo(224, 0)
  await a11y.check('guided/empty')
})

test('GM2 Back, Next, Skip and the options: Back has a control edge and is 48 tall, Next pads 10 by 22, Skip is a ghost button, an option is 48 tall', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('GM1 checks the first step; the next rows check the others')
  await openGuided(page)
  const backButton = page.getByRole('button', { name: /Back$/ })
  expect(await style(backButton, 'borderTopColor', 'minHeight', 'paddingLeft')).toEqual({
    borderTopColor: CONTROL_EDGE,
    minHeight: '48px',
    paddingLeft: '14px',
  })
  const nextButton = page.getByRole('button', { name: /^Next/ })
  expect(await style(nextButton, 'paddingTop', 'paddingLeft')).toEqual({ paddingTop: '10px', paddingLeft: '22px' })
  const skip = page.getByRole('button', { name: 'Skip the questions and enter my money', exact: true })
  expect(await style(skip, 'backgroundColor', 'borderTopColor', 'borderTopWidth', 'color')).toEqual({
    backgroundColor: 'rgba(0, 0, 0, 0)',
    borderTopColor: PRIMARY,
    borderTopWidth: '2px',
    color: PRIMARY,
  })
  await next(page)
  const first = page.locator('main').getByRole('button', { name: /^Cash/ })
  expect(Math.round((await boxOf(first)).height)).toBe(48)
  await page.setViewportSize({ width: 390, height: 844 })
  expect(Math.round((await boxOf(first)).height)).toBe(48)
  expect(await style(first, 'paddingLeft')).toEqual({ paddingLeft: '14px' })
})

test('GM3 a box in a panel has a 1.5 pixel soft edge, a radius of 8, 44 pixels and at most 20rem, with I do not know under it; text buttons are Ink and bold', async ({
  page,
  a11y,
}) => {
  await openGuided(page)
  await toStep(page, 3, 'Everyday costs')
  await openOption(page, 'Food')
  const food = panel(page, 'Food')
  const money = food.getByRole('textbox', { name: /Amount in dollars/ })
  const look = await style(money, 'borderTopColor', 'borderTopLeftRadius', 'minHeight', 'borderTopWidth')
  expect({ ...look, borderTopWidth: Number.parseFloat(look.borderTopWidth ?? '0') >= 1 }).toEqual({
    borderTopColor: SOFT,
    borderTopLeftRadius: '8px',
    minHeight: '44px',
    borderTopWidth: true,
  })
  const box = await boxOf(money)
  expect(box.height).toBeGreaterThanOrEqual(44)
  expect(box.width).toBeLessThanOrEqual(320)
  const tick = await boxOf(food.getByRole('checkbox', { name: /I don't know/ }).locator('xpath=..'))
  expect(tick.y, "I don't know sits under the box").toBeGreaterThan(box.y + box.height - 1)
  expect(Math.abs(tick.x - box.x)).toBeLessThanOrEqual(24)
  expect(await style(food.getByRole('button', { name: 'Remove Food', exact: true }), 'color', 'fontWeight')).toEqual({
    color: INK,
    fontWeight: '700',
  })
  await a11y.check('guided/empty')
  await back(page)
  await back(page)
  await toStep(page, 2, 'What I have')
  await openOption(page, 'Release card')
  await press(page, 'Add a card fee')
  expect(await style(page.getByRole('button', { name: /^Remove this fee/ }).first(), 'color', 'fontWeight')).toEqual({
    color: INK,
    fontWeight: '700',
  })
})

test('GM4 the income option lays its three fields in columns of 14 rem, 14 rem and the rest, and Remove has a line of its own', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('GL4 checks the income option')
  await openGuided(page)
  await toStep(page, 5, 'Income')
  await openOption(page, 'Pay from a job')
  const row = selectControl(panel(page, 'Pay from a job'), 'Day I expect it').locator('xpath=ancestor::div[3]')
  // Ticket 54 stage 2: How often takes a row of its own and How it will be paid sits under the three fields. Ticket 61, stage 3d
  // (the owner's pick of 2026-12-08): every box is one width, 14 rem, so the first two tracks are 224 pixels, the third takes the
  // rest, and Remove is no longer a fourth track: it has a line of its own under the fields (rows AL4 of guided-align.spec.ts).
  const columns = ((await style(row, 'gridTemplateColumns')).gridTemplateColumns ?? '').split(' ')
  expect(columns.slice(0, 2)).toEqual(['224px', '224px'])
  expect(columns).toHaveLength(3)
})

test('GM5 the step 6 list runs the width of the card', async ({ page, a11y }) => {
  a11y.notApplicable('GL2 checks step 6')
  await openGuided(page)
  await next(page)
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '40')
  for (let at = 0; at < 4; at += 1) await next(page)
  await expect(stepHeading(page, 'Ready to check')).toBeFocused()
  const frame = await boxOf(card(page))
  const list = await boxOf(card(page).locator('ul'))
  expect(list.width).toBeGreaterThan(frame.width - 80)
})

test('GM6 on a phone the step heading is 25.5 pixels, the options are 48 tall and the legend sits 6 pixels above them', async ({
  page,
  a11y,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openGuided(page)
  await toStep(page, 3, 'Everyday costs')
  expect(await style(stepHeading(page, 'Everyday costs'), 'fontSize')).toEqual({ fontSize: '25.5px' })
  const legend = page.getByText('Pick each one that applies, then fill it in.', { exact: true })
  expect(await style(legend, 'marginBottom')).toEqual({ marginBottom: '6px' })
  expect(Math.round((await boxOf(page.locator('main').getByRole('button', { name: /^Food/ }))).height)).toBe(48)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
  await a11y.check('guided/empty')
})
