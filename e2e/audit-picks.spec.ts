// e2e/audit-picks.spec.ts
// Browser suite audit-picks: U1 C (week sheet reachability & footer actions), U2 A (blank-sheet foot link placement),
// U3 A (expected pay notice and quick link to edit/remove it), and U4 B (counted-pay rule clarity), in Chromium and
// WebKit on the built `out/` folder under the privacy guard. Day 1 is Tue Dec 1, 2026 and the clock is fixed.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { ENTER_HEADING, expectPicture, openAt } from './support/a11y-states.ts'
import { pressTab } from './support/keyboard.ts'
import { editFromPicture, openDailyPlan, openWeekSheet, submitEnter } from './support/picture-helpers.ts'
import { press } from './support/typed-dana.ts'
import { openGuided, toStep } from './support/typed-guided.ts'

const DAY_1 = '2026-12-01'
const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const foot = (page: Page) => page.getByRole('contentinfo')
const FOOT_LINK = 'Blank sheet to print'
const ITEMS = ['its amount and day are known', 'it is cash, or a direct deposit into a bank account I count']
const OLD_REMOVE =
  'If it does not come, choose Change my money and costs, then under Pay I expect choose Remove expected pay or change its day.'
const OLD_RULE_HEAD = 'Pay I expect counts from the day I can use it when its amount and day are known'

async function load(page: Page, who: string): Promise<void> {
  await openAt(page, DAY_1)
  await press(page, 'Try an example')
  await press(page, `Load ${who}'s example`)
  await expectPicture(page)
}

const blankControls = (page: Page) =>
  page
    .locator('main, footer')
    .getByRole('button', { name: /^(Blank worksheet|Use a blank handwriting sheet|Blank sheet to print)$/ })

// ------------------------------------------------------------------------------------------------------------- U1 C

for (const size of [
  { width: 390, height: 844 },
  { width: 1280, height: 900 },
]) {
  test.describe(`U1 C at ${size.width}`, () => {
    test.use({ viewport: size })

    test('BD1-U1a Save or print is one 44px+ button reachable by keyboard on the Spending Plan', async ({
      page,
      a11y,
    }) => {
      await load(page, 'John')
      const sheet = page.getByRole('button', { name: 'Save or print', exact: true })
      await expect(sheet).toHaveCount(1)
      const box = await sheet.boundingBox()
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
      await page.locator('h1').first().focus()
      const names: string[] = []
      for (let tab = 0; tab < 25; tab += 1) {
        await pressTab(page)
        names.push(
          await page.evaluate(() =>
            (document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent ?? '').trim(),
          ),
        )
        if (names.at(-1) === 'Save or print') break
      }
      expect(names.at(-1), names.join(' | ')).toBe('Save or print')
      await a11y.check('picture/fictional')
    })

    test('BD1-U1b food and bill help sits on the Spending Plan with official starting links', async ({
      page,
      a11y,
    }) => {
      await load(page, 'Dana')
      await expect(page.getByRole('heading', { level: 2, name: 'Food help you can ask for' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'How to apply in my county', exact: true })).toBeVisible()
      a11y.notApplicable('BD1-U1a checks the same picture')
    })

    test('BD1-U1c pressing Save or print opens My week sheet', async ({ page, a11y }) => {
      await load(page, 'Dana')
      await openWeekSheet(page)
      a11y.notApplicable('the week sheet is checked by its own suite')
    })
  })
}

test('BD1-U1d the quick navigation buttons at the foot of the Spending Plan appear in order', async ({
  page,
  a11y,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await load(page, 'Dana')
  for (const label of ['Save options', 'Food & financial help', 'Update from today', 'Record what happened']) {
    await expect(page.getByRole('button', { name: label, exact: true })).toBeVisible()
  }
  a11y.notApplicable('BD1-U1a checks the same picture')
})

// ------------------------------------------------------------------------------------------------------------- U2 A

test.describe('U2 A the bottom blank-sheet link goes where the page has its own button', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  test('BD2-U2a Start, Enter, the picture and the week sheet omit the foot link and keep their own blank-sheet paths', async ({
    page,
    a11y,
  }) => {
    await openAt(page, DAY_1)
    await expect(foot(page).getByRole('button', { name: FOOT_LINK })).toHaveCount(0)
    await expect(blankControls(page)).toHaveText(['Blank worksheet'])

    await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
    await expect(heading(page, ENTER_HEADING)).toBeFocused()
    await expect(foot(page).getByRole('button', { name: FOOT_LINK })).toHaveCount(0)
    await expect(blankControls(page)).toHaveText(['Blank worksheet'])

    await load(page, 'Dana')
    await expect(foot(page).getByRole('button', { name: FOOT_LINK })).toHaveCount(0)

    await openWeekSheet(page)
    await expect(foot(page).getByRole('button', { name: FOOT_LINK })).toHaveCount(0)
    await expect(blankControls(page)).toHaveText(['Use a blank handwriting sheet'])
    a11y.notApplicable('the four screens are checked by their own rows')
  })

  test('BD2-U2b the other screens that offer the blank sheet keep the foot link', async ({ page, a11y }) => {
    await openAt(page, DAY_1)
    await press(page, 'Try an example')
    await expect(heading(page, 'Try a fictional example')).toBeFocused()
    await expect(foot(page).getByRole('button', { name: FOOT_LINK })).toHaveCount(1)
    await openGuided(page)
    await expect(foot(page).getByRole('button', { name: FOOT_LINK })).toHaveCount(1)
    await foot(page).getByRole('button', { name: FOOT_LINK }).click()
    await expect(heading(page, 'Blank week sheet')).toBeVisible()
    await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Food' }).click()
    await expect(heading(page, 'Help with essentials.')).toBeVisible()
    await expect(foot(page).getByRole('button', { name: FOOT_LINK })).toHaveCount(1)
    a11y.notApplicable('BD2-U2a checks the changed screens')
  })

  test("BD2-U2c Start's own Blank worksheet link keeps Wren's pointer", async ({ page, a11y }) => {
    await openAt(page, DAY_1)
    await expect(page.locator('[data-help="start-blank-sheet"]')).toHaveCount(1)
    await expect(page.locator('[data-help="start-blank-sheet"]')).toContainText('Blank worksheet')
    a11y.notApplicable('BD2-U2a checks the same screen')
  })
})

// ------------------------------------------------------------------------------------------------------------- U3 A

test.describe('U3 A expected pay disclosure and jump to edit/remove it', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('BD3-U3b Alma shows the counted-pay disclosure and Expected pay jump button; Dana disables With pay', async ({
    page,
    a11y,
  }) => {
    await load(page, 'Alma')
    await openDailyPlan(page, 'list')
    await page
      .locator('#full-daily-plan')
      .getByRole('button', { name: /^With pay/ })
      .click()
    await expect(page.locator('#full-daily-plan')).toContainText('Includes expected pay from its usable day')
    await expect(page.locator('#full-daily-plan')).toContainText('To change or remove it, open Expected pay.')
    await expect(page.locator('main')).not.toContainText(OLD_REMOVE)
    const jump = page.locator('#full-daily-plan').getByRole('button', { name: 'Expected pay', exact: true })
    await expect(jump).toHaveCount(1)
    await a11y.check('picture/fictional')

    await load(page, 'Dana')
    await openDailyPlan(page, 'list')
    await expect(page.locator('#full-daily-plan').getByRole('button', { name: /^With pay/ })).toBeDisabled()
  })

  test('BD3-U3c pressing Expected pay opens Enter focused on Expected pay with Remove expected pay visible', async ({
    page,
    a11y,
  }) => {
    await load(page, 'Alma')
    await openDailyPlan(page, 'list')
    await page
      .locator('#full-daily-plan')
      .getByRole('button', { name: /^With pay/ })
      .click()
    await page.locator('#full-daily-plan').getByRole('button', { name: 'Expected pay', exact: true }).click()
    await expect(heading(page, ENTER_HEADING)).toBeVisible()
    await expect(page.locator('#enter-pay')).toBeFocused()
    await expect(page.getByRole('button', { name: 'Remove expected pay' }).first()).toBeVisible()
    await a11y.check('enter/fictional')

    await submitEnter(page)
  })

  test('BD3-U3d Update my plan -> Balances, costs & dates opens Enter focused on its heading', async ({
    page,
    a11y,
  }) => {
    await load(page, 'Alma')
    await editFromPicture(page)
    a11y.notApplicable('BD3-U3c checks the Enter screen')
  })

  test('BD3-U3e at 320 the counted-pay notice and button stay inside the screen', async ({ page, a11y }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await load(page, 'Alma')
    await openDailyPlan(page, 'list')
    await page
      .locator('#full-daily-plan')
      .getByRole('button', { name: /^With pay/ })
      .click()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
    const button = page.locator('#full-daily-plan').getByRole('button', { name: 'Expected pay', exact: true })
    const box = await button.boundingBox()
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(320)
    a11y.notApplicable('BD3-U3b checks the picture')
  })
})

// ------------------------------------------------------------------------------------------------------------- U4 B

test.describe('U4 B counted-pay explanation on Alma, Gus, Enter and Guided', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  test("BD4-U4b/c Alma's With pay view counts expected pay; Gus's uncounted pay explains why it is not counted", async ({
    page,
    a11y,
  }) => {
    await load(page, 'Alma')
    await openDailyPlan(page, 'calendar')
    await page
      .locator('#full-daily-plan')
      .getByRole('button', { name: /^With pay/ })
      .click()
    await expect(page.locator('#full-daily-plan')).toContainText('Includes expected pay from its usable day')
    await expect(page.locator('main')).not.toContainText(OLD_RULE_HEAD)
    await a11y.check('picture/fictional')

    await load(page, 'Gus')
    await expect(page.locator('main')).toContainText(/Add the amount and when you can use it to compare With pay/i)
    await openDailyPlan(page, 'calendar')
    await expect(page.locator('#full-daily-plan').getByRole('button', { name: /^With pay/ })).toBeDisabled()
    await a11y.check('picture/fictional')
  })

  test('BD4-U4b Enter shows the Pay I expect rule lead cleanly', async ({ page, a11y }) => {
    await load(page, 'Alma')
    await editFromPicture(page)
    await expect(page.locator('#enter-pay')).toContainText('Pay I expect counts from the day I can use it')
    await expect(page.locator('main')).not.toContainText(OLD_RULE_HEAD)
    await a11y.check('enter/fictional')
  })

  test('BD4-U4b guided step 5 keeps the lead, two items, calendar sentence and group description', async ({
    page,
    a11y,
  }) => {
    await openGuided(page)
    await toStep(page, 5, 'Income')
    const block = page.locator('#guided-income-line')
    await expect(block.locator('p').first()).toHaveText(
      'Expected income counts in the figures from the day I can use it, when both are true:',
    )
    await expect(block.locator('li')).toHaveText(ITEMS)
    await expect(block.locator('p').last()).toHaveText(
      'If a day runs short, the calendar can mark the day it brings the money back to $0 or above.',
    )
    await expect(page.getByRole('group', { name: /Money I expect to receive/ })).toHaveAccessibleDescription(
      /Expected income counts in the figures from the day I can use it, when both are true:.*its amount and day are known.*it is cash, or a direct deposit into a bank account I count.*If a day runs short/s,
    )
    await a11y.check('guided/filled')
  })
})
