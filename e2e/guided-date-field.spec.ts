// e2e/guided-date-field.spec.ts
// Browser suite guided-date-field: ticket 61, the owner's two changes of 2026-12-09 in the guided steps. (1) "I don't know the
// date" mutes a cost's or bill's date field and disables its box instead of taking the field away, so nothing moves. (2) The
// field that How often brings in (First day, First due date, Date) grows in with the Polished panel growth. Every row runs
// under the privacy guard, in Chromium and WebKit.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { dateControl, selectControl } from './support/entry-count.ts'
import { chooseMotion, FAST_DEVICE, stubDevice } from './support/motion.ts'
import { arrived, fillBill, fillCost, next, openGuided, openOption, option, panel } from './support/typed-guided.ts'

type Locator = ReturnType<Page['locator']>
const MUTED_INK = 'rgb(72, 81, 100)'
const INK = 'rgb(27, 36, 51)'

/** The place and the look of the date field's parts: its label, its hint (when it has one), its box and the tick. */
async function read(scope: Locator, name: string): Promise<Record<string, unknown>> {
  const box = dateControl(scope, name)
  return box.evaluate((control) => {
    const cell = control.parentElement?.parentElement ?? control.parentElement
    // Places are measured from the top left of the open option, so a scroll of the page is not a move.
    const room = control.closest('fieldset, [role="group"]')?.getBoundingClientRect()
    const rect = (element: Element | null): number[] | null => {
      if (element === null) return null
      const found = element.getBoundingClientRect()
      return [found.x - (room?.x ?? 0), found.y - (room?.y ?? 0), found.width, found.height].map(
        (value) => Math.round(value * 10) / 10,
      )
    }
    const label = document.getElementById(`${control.id}-label`)
    const hint = cell?.querySelector('p[id$="-hint"]') ?? null
    const tick = cell?.querySelector('input[type="checkbox"]') ?? null
    const below = control.closest('fieldset, [role="group"]')?.querySelector('[id$=":permitted"]') ?? null
    let behind: Element | null = control
    let ground = 'rgba(0, 0, 0, 0)'
    while (behind !== null) {
      ground = getComputedStyle(behind).backgroundColor
      if (ground !== 'rgba(0, 0, 0, 0)') break
      behind = behind.parentElement
    }
    const valueText = document.getElementById(`${control.id}-value`)?.textContent?.trim() ?? ''
    return {
      places: [rect(label), rect(hint), rect(control), rect(tick), rect(below)],
      labelColour: label === null ? null : getComputedStyle(label).color,
      hintColour: hint === null ? null : getComputedStyle(hint).color,
      hasHint: hint !== null,
      disabled: control instanceof HTMLButtonElement && control.disabled,
      value: valueText === 'Choose a date' ? '' : valueText,
      ground,
    }
  })
}

/** The relative luminance of an `rgb(r, g, b)` colour. */
function light(text: string): number {
  const parts = (text.match(/\d+/gu) ?? ['0', '0', '0']).slice(0, 3).map(Number)
  const lin = parts.map((part) => {
    const unit = part / 255
    return unit <= 0.04045 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * (lin[0] ?? 0) + 0.7152 * (lin[1] ?? 0) + 0.0722 * (lin[2] ?? 0)
}

/** The contrast of two `rgb(r, g, b)` colours. */
function contrast(a: string, b: string): number {
  const [high, low] = [light(a), light(b)].toSorted((x, y) => y - x)
  return ((high ?? 0) + 0.05) / ((low ?? 0) + 0.05)
}

for (const width of [390, 1280]) {
  test.describe(`the date field with I don't know the date, at ${width}`, () => {
    test.use({ viewport: { width, height: 900 } })

    test(`DT1 a cost's date stays, muted and disabled, and nothing moves, at ${width}`, async ({ page, a11y }) => {
      await openGuided(page)
      await toStepN(page, 3)
      await openOption(page, 'Food')
      const food = panel(page, 'Food')
      await fillCost(food, { amount: '6', often: 'Every month', date: '2026-12-15' })
      const tick = food.getByRole('checkbox', { name: "I don't know the date" })
      const before = await read(food, 'First due date')
      expect(before['places']).not.toContain(null)
      expect(before['disabled']).toBe(false)
      expect(before['labelColour']).toBe(INK)
      await tick.check()
      const during = await read(food, 'First due date')
      // The label, the hint and the box are in place, in the muted colour, and the box is disabled and holds no date.
      await expect(dateControl(food, 'First due date')).toBeVisible()
      await expect(dateControl(food, 'First due date')).toBeDisabled()
      await expect(food.getByText('Choose the next day it is due.', { exact: true })).toBeVisible()
      expect(during['hasHint']).toBe(true)
      expect([during['labelColour'], during['hintColour']]).toEqual([MUTED_INK, MUTED_INK])
      expect(during['value']).toBe('')
      expect(during['places']).toEqual(before['places'])
      expect(contrast(MUTED_INK, String(during['ground']))).toBeGreaterThanOrEqual(4.5)
      await a11y.check('guided/filled')
      // Unticking brings the field back as it was, with its date.
      await tick.uncheck()
      const after = await read(food, 'First due date')
      expect(after['disabled']).toBe(false)
      expect(after['labelColour']).toBe(INK)
      expect(after['value']).toBe('Dec 15, 2026')
      expect(after['places']).toEqual(before['places'])
    })

    test(`DT2 a bill's Due date is muted and disabled the same way, at ${width}`, async ({ page, a11y }) => {
      await openGuided(page)
      await toStepN(page, 4)
      await openOption(page, 'Rent or housing')
      const rent = panel(page, 'Rent or housing')
      await fillBill(rent, { amount: '600' })
      const before = await read(rent, 'Due date')
      await rent.getByRole('checkbox', { name: "I don't know the date" }).check()
      const during = await read(rent, 'Due date')
      await expect(dateControl(rent, 'Due date')).toBeDisabled()
      expect([during['labelColour'], during['hintColour']]).toEqual([MUTED_INK, MUTED_INK])
      expect(during['places']).toEqual(before['places'])
      a11y.notApplicable('DT1 runs axe on the muted state')
    })
  })
}

const TITLES = ['What I have', 'Everyday costs', 'Payments I owe']

/** Step 1 to step `n` (3 or 4), waiting for each step before the press that leaves it: a press that lands while a step slides in
 *  can be lost. */
async function toStepN(page: Page, n: number): Promise<void> {
  for (let at = 2; at <= n; at += 1) {
    await next(page)
    await arrived(page, TITLES[at - 2] ?? '')
    await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()))
  }
}

async function toFood(page: Page): Promise<Locator> {
  await stubDevice(page, FAST_DEVICE)
  await openGuided(page)
  await toStepN(page, 3)
  await openOption(page, 'Food')
  await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()))
  return panel(page, 'Food')
}
const grown = (page: Page) =>
  page.evaluate(() =>
    document
      .querySelector('main')
      ?.getAnimations({ subtree: true })
      .filter((animation) => animation.id === 'panel-grow')
      .map((animation) => {
        const effect = animation.effect
        const frames = effect instanceof KeyframeEffect ? effect.getKeyframes() : []
        return {
          target: effect instanceof KeyframeEffect ? (effect.target?.tagName.toLowerCase() ?? '') : '',
          duration: Number(effect?.getTiming().duration),
          properties: [...new Set(frames.flatMap((frame) => Object.keys(frame)))]
            .filter((key) => !['offset', 'easing', 'composite', 'computedOffset'].includes(key))
            .toSorted(),
        }
      }),
  )

test.describe('the field How often brings in grows in', () => {
  test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 900 } })

  test('DT3 at Full Every day, Every month and Once on a date each grow their field by the panel growth', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('DT3 reads the animations')
    const food = await toFood(page)
    for (const [often, kind, label] of [
      ['Every day', 'select', 'First day'],
      ['Every month', 'date', 'First due date'],
    ] as const) {
      await food.getByRole('radiogroup', { name: 'How often', exact: true }).getByRole('radio', { name: often }).check()
      await expect(kind === 'select' ? selectControl(food, label) : dateControl(food, label)).toBeVisible()
      const found = await grown(page)
      expect(found, often).toHaveLength(1)
      expect(found?.[0]?.duration).toBe(220)
      expect(found?.[0]?.properties).toEqual(expect.arrayContaining(['height', 'opacity']))
      await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()))
    }
    // Every month to Once on a date keeps the same date field: nothing new appears, so nothing grows.
    await food
      .getByRole('radiogroup', { name: 'How often', exact: true })
      .getByRole('radio', { name: 'Once, on a date' })
      .check()
    await expect(dateControl(food, 'Date')).toBeVisible()
    expect(await grown(page)).toEqual([])
    // Focus stays on the radio the person chose (Safari does not focus a radio that is clicked, so only Chromium is asked).
    if (page.context().browser()?.browserType().name() === 'chromium') {
      await expect(food.getByRole('radio', { name: 'Once, on a date' })).toBeFocused()
    }
  })

  test('DT3 an open option whose cost already has a How often does not grow the field again', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('DT3 reads the animations')
    const food = await toFood(page)
    await fillCost(food, { amount: '6', often: 'Every month', date: '2026-12-15' })
    await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()))
    await option(page, 'Food').click()
    await expect(option(page, 'Food')).toHaveAttribute('aria-expanded', 'false')
    await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()))
    await option(page, 'Food').click()
    await expect(dateControl(food, 'First due date')).toBeVisible()
    // Only the panel's own growth: the field that was already chosen does not grow again inside it.
    expect(await grown(page)).toHaveLength(1)
  })

  test('DT4 at Light the field fades for at most 150 ms and does not grow', async ({ page, a11y }) => {
    a11y.notApplicable('DT4 reads the animations at Light')
    await stubDevice(page, FAST_DEVICE)
    await openGuided(page)
    await chooseMotion(page, 'Light')
    await toStepN(page, 3)
    await openOption(page, 'Food')
    await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()))
    const food = panel(page, 'Food')
    await food
      .getByRole('radiogroup', { name: 'How often', exact: true })
      .getByRole('radio', { name: 'Every month' })
      .check()
    const found = await grown(page)
    expect(found).toHaveLength(1)
    expect(found?.[0]?.properties).toEqual(['opacity'])
    expect(found?.[0]?.duration).toBeLessThanOrEqual(150)
  })

  test('DT5 at Still the field appears at once', async ({ page, a11y }) => {
    a11y.notApplicable('DT5 reads the animations at Still')
    await stubDevice(page, FAST_DEVICE)
    await openGuided(page)
    await chooseMotion(page, 'Still')
    await toStepN(page, 3)
    await openOption(page, 'Food')
    const food = panel(page, 'Food')
    await food
      .getByRole('radiogroup', { name: 'How often', exact: true })
      .getByRole('radio', { name: 'Every month' })
      .check()
    await expect(dateControl(food, 'First due date')).toBeVisible()
    expect(await grown(page)).toEqual([])
  })
})

test.describe('the device asks for less motion', () => {
  test.use({ reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } })

  test('DT5 under reduced motion the field appears at once', async ({ page, a11y }) => {
    a11y.notApplicable('DT5 reads the animations under reduced motion')
    await openGuided(page)
    await toStepN(page, 3)
    await openOption(page, 'Food')
    const food = panel(page, 'Food')
    await food
      .getByRole('radiogroup', { name: 'How often', exact: true })
      .getByRole('radio', { name: 'Every day' })
      .check()
    await expect(selectControl(food, 'First day')).toBeVisible()
    expect(
      await page.evaluate(() => document.getAnimations().filter((animation) => animation.id === 'panel-grow')),
    ).toEqual([])
  })
})
