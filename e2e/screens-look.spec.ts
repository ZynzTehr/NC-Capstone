// e2e/screens-look.spec.ts
// Browser suite screens-look: rows SC1 to SC6 of ticket 55, stage E. My week sheet's figures on a card and its ruled tick
// lists; About and limits as cards under a rule; Continue my work's error summary in the pencil look only while it holds
// an error; a pass over every screen at 320, 768, 1280 and 1440 wide: no sideways scroll, a serif main heading, and
// every control in main at least 44 by 44; and the current tab's side room below 64em. The clock is fixed and
// window.print is stubbed.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { entryCounter } from './support/entry-count.ts'
import { E1, openContinue, typeReturn } from './support/typed-continue.ts'
import { press } from './support/typed-dana.ts'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const PENCIL_EDGE = '2px rgb(179, 54, 27)'
const ERROR_FILL = 'rgb(255, 241, 236)'
const WIDTHS = [320, 768, 1280, 1440]

async function openAt(page: Page, day: string): Promise<void> {
  await page.clock.setFixedTime(new Date(`${day}T12:00:00`))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

async function loadDana(page: Page): Promise<void> {
  await openAt(page, '2026-12-01')
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

const foot = (page: Page, name: string) =>
  page.getByRole('contentinfo').getByRole('button', { name, exact: true }).click()

type Problems = { overflow: number; small: string[]; serif: boolean; mainWidth: number }

/** What the pass looks for on the screen as it is: sideways scroll, a control in main under 44 by 44, the main heading
 *  not in the serif, and the width of main. */
const problemsOf = (page: Page): Promise<Problems> =>
  page.evaluate(() => {
    const small: string[] = []
    for (const element of document.querySelectorAll('main a, main button, main input, main select, main summary')) {
      if (element.getClientRects().length === 0) continue
      if (element instanceof HTMLInputElement && (element.type === 'radio' || element.type === 'checkbox')) continue
      const { width, height } = element.getBoundingClientRect()
      if (width < 44 || height < 44) small.push(`${element.tagName} ${(element.textContent ?? '').trim().slice(0, 30)}`)
    }
    const h1 = document.querySelector('main h1')
    return {
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      small,
      serif: h1 !== null && getComputedStyle(h1).fontFamily.includes('Iowan Old Style'),
      mainWidth: document.querySelector('main')?.getBoundingClientRect().width ?? 0,
    }
  })

async function expectPass(page: Page, screen: string, single: boolean): Promise<void> {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 })
    const found = await problemsOf(page)
    expect(found.overflow, `${screen} at ${width}: sideways scroll`).toBeLessThanOrEqual(0)
    expect(found.small, `${screen} at ${width}: controls under 44 by 44`).toEqual([])
    expect(found.serif, `${screen} at ${width}: the main heading is in the serif`).toBe(true)
    if (single) expect(found.mainWidth, `${screen} at ${width}: the 36rem measure`).toBeLessThanOrEqual(576.5)
  }
}

test('SC1 My week sheet: the ticks ruled in a column beside the paper, the lead card gone', async ({ page, a11y }) => {
  await loadDana(page)
  await press(page, 'My week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()
  await expect(page.locator('[data-sheet-lead]')).toHaveCount(0)
  const group = page.getByRole('group', { name: 'What prints on my sheet' })
  const rows = group.locator('input[type="checkbox"]').locator('xpath=..')
  const rules = await rows.evaluateAll((items) => items.map((item) => getComputedStyle(item).borderBottomStyle))
  expect(rules.length).toBeGreaterThan(3)
  expect(rules.every((rule) => rule === 'solid')).toBe(true)
  const legend = await group.locator('legend').evaluate((element) => getComputedStyle(element).fontFamily)
  expect(legend).toContain('Iowan Old Style')
  await expectPass(page, 'week-sheet', false)
  await a11y.check('week-sheet/fictional')
})

test('SC2 About and limits: a dialog of radius 18 with a sticky head, a body that scrolls, and no sideways scroll', async ({
  page,
  a11y,
}) => {
  await openAt(page, '2026-12-01')
  for (const [width, height] of [
    [1280, 900],
    [390, 844],
    [320, 640],
  ] as const) {
    await page.setViewportSize({ width, height })
    await page.getByRole('contentinfo').getByRole('button', { name: 'About and limits', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'About and limits', exact: true })
    await expect(dialog).toBeVisible()
    const look = await dialog.evaluate((element) => {
      const style = getComputedStyle(element)
      const body = element.querySelector('section')
      const head = element.querySelector('h2')?.parentElement
      return {
        radius: style.borderTopLeftRadius,
        shadow: style.boxShadow,
        width: element.getBoundingClientRect().width,
        edge: `${style.borderTopWidth} ${style.borderTopColor}`,
        bodyMax: body === null ? '' : getComputedStyle(body).maxHeight,
        bodyHeight: body?.getBoundingClientRect().height ?? 0,
        headFlex:
          head === null || head === undefined
            ? ''
            : getComputedStyle(head).flexGrow === '0' && getComputedStyle(head).flexShrink === '0'
              ? 'none'
              : 'grows',
        scrolls: body === null ? false : body.scrollHeight > body.clientHeight,
        sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }
    })
    expect(look.radius, `${width}`).toBe('18px')
    expect(look.shadow, `${width}`).toContain('10px 10px')
    expect(look.width, `${width}`).toBeLessThanOrEqual(640.5)
    expect(look.edge, `${width}`).toBe('2px rgb(27, 36, 51)')
    expect(look.headFlex, `${width}: the head is a box above the scrolling body`).toBe('none')
    expect(look.bodyHeight, `${width}: the body is at most 70 percent of the window`).toBeLessThanOrEqual(
      height * 0.7 + 1,
    )
    expect(look.scrolls, `${width}: the body scrolls`).toBe(true)
    expect(look.sideways, `${width}`).toBe(0)
    if (width === 1280) await a11y.check('about/empty')
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  }
  // 200 percent text: the dialog still fits the window and the Close button is in reach.
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
  await page.getByRole('contentinfo').getByRole('button', { name: 'About and limits', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'About and limits', exact: true })
  const box = await dialog.boundingBox()
  expect(box?.y ?? -1).toBeGreaterThanOrEqual(0)
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(900.5)
  await expect(dialog.getByRole('button', { name: 'Close', exact: true })).toBeInViewport()
})

test('SC3 Continue my work: the summary takes the pencil look while it counts errors, and the plain look after a rebuild', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('SC3 reads the summary; paper-return checks Continue my work')
  await openAt(page, '2026-12-01')
  await openContinue(page)
  const summary = page.locator('main output').last()
  const lookOf = () =>
    summary.evaluate((element) => {
      const style = getComputedStyle(element)
      return { edge: `${style.borderTopWidth} ${style.borderTopColor}`, fill: style.backgroundColor }
    })
  // Empty, it draws nothing.
  expect((await lookOf()).edge).not.toBe(PENCIL_EDGE)
  await press(page, 'Rebuild my figures')
  await expect(summary).toContainText('to fix')
  expect(await lookOf()).toEqual({ edge: PENCIL_EDGE, fill: ERROR_FILL })
  await expectPass(page, 'continue with errors', true)
  // A rebuilt sheet's line is good news, in the plain look.
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await openContinue(page)
  await typeReturn(page, entryCounter(), E1)
  await press(page, 'Rebuild my figures')
  const done = page.getByText('My figures are rebuilt from my sheet.', { exact: true })
  await expect(done).toBeVisible()
  const plain = await done.evaluate((element) => {
    const style = getComputedStyle(element)
    return { edge: style.borderTopStyle, fill: style.backgroundColor }
  })
  expect(plain.edge).toBe('none')
  expect(plain.fill).not.toBe(ERROR_FILL)
})

test('SC4 the pass over the sheet screens and the food pages at 320, 768, 1280 and 1440', async ({ page, a11y }) => {
  a11y.notApplicable('SC4 measures the screens; each is checked by its own suite')
  await loadDana(page)
  await press(page, 'My week sheet')
  await expectPass(page, 'week-sheet', false)
  await press(page, 'Copy by hand instead')
  await expect(heading(page, 'Copy by hand')).toBeFocused()
  await expectPass(page, 'copy', true)
  await page.setViewportSize({ width: 1280, height: 800 })
  await foot(page, 'Blank sheet to print')
  await expect(heading(page, 'Blank week sheet')).toBeFocused()
  await expectPass(page, 'blank sheet', false)
  await page.setViewportSize({ width: 1280, height: 800 })
  await foot(page, 'Clear my work')
  await expect(heading(page, 'Clear my work')).toBeFocused()
  await expectPass(page, 'clear', true)
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Food', exact: true }).click()
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await expectPass(page, 'routes', false)
  await page.setViewportSize({ width: 1280, height: 800 })
  await press(page, 'Somewhere else')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await expectPass(page, 'somewhere else', false)
})

test('SC5 the pass over the less-used screens at 320, 768, 1280 and 1440, each in its single column', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('SC5 measures the screens; each is checked by its own suite')
  await loadDana(page)
  await press(page, 'Update from today')
  await expect(heading(page, 'Update from today')).toBeFocused()
  await expectPass(page, 'update', true)
  // The two text buttons at the foot keep a line each, as on the other screens, at the widest width.
  const [costs, back] = await Promise.all(
    ['Change my costs', 'Back to my money picture'].map((name) =>
      page.getByRole('button', { name, exact: true }).boundingBox(),
    ),
  )
  expect(back?.y ?? 0).toBeGreaterThanOrEqual((costs?.y ?? 0) + (costs?.height ?? 0))
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goBack()
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await page.getByRole('button', { name: /^(Prepare a request|Open my request) for Family contribution$/ }).click()
  await expect(heading(page, 'Prepare my request')).toBeFocused()
  await expectPass(page, 'request', true)
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goBack()
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'My week sheet')
  await press(page, 'Record what happened')
  await expect(heading(page, 'Record what happened')).toBeFocused()
  await expectPass(page, 'record', true)
  await page.setViewportSize({ width: 1280, height: 800 })
  await openAt(page, '2026-12-01')
  await press(page, 'Try a fictional example')
  await expect(heading(page, 'Try a fictional example')).toBeFocused()
  await expectPass(page, 'examples', true)
})

test('SC6 below 64em the current tab is a pill with side room, and at 320 the first four tabs share one row and the fifth wraps', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('SC6 measures the tabs; S22 and the start suite check the bar')
  await loadDana(page)
  const nav = page.getByRole('navigation', { name: 'Screens' })
  await nav.getByRole('button', { name: 'Food', exact: true }).click()
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  const current = nav.locator('button[aria-current="page"]')
  await expect(current).toHaveText('Food')
  for (const width of [390, 768]) {
    await page.setViewportSize({ width, height: 800 })
    const pill = await current.boundingBox()
    expect(pill?.height ?? 0, `${width}`).toBeGreaterThanOrEqual(44)
    expect(
      (pill?.width ?? 0) - (pill?.height ?? 0),
      `${width}: the pill is wider than it is tall`,
    ).toBeGreaterThanOrEqual(12)
  }
  await page.setViewportSize({ width: 320, height: 800 })
  const tops = await nav
    .getByRole('button')
    .evaluateAll((buttons) => buttons.map((button) => Math.round(button.getBoundingClientRect().top)))
  // "Credit and ID" is too wide to share the row at 320: the first four tabs stay on one row and the fifth wraps below them.
  expect(tops).toHaveLength(5)
  expect(new Set(tops.slice(0, 4)).size, 'one row at 320').toBe(1)
  expect(tops[4] ?? 0).toBeGreaterThan(tops[0] ?? 0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
})
