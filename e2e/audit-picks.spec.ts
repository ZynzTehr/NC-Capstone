// e2e/audit-picks.spec.ts
// Browser suite audit-picks: the rows of ticket 61, stage 3b (the owner's picks of 2026-12-08: U1 C, U2 A, U3 A and U4 B), in
// Chromium and WebKit, on the built `out/` folder under the privacy guard. Day 1 is Tue Dec 1, 2026 and the clock is fixed.
// A row whose id is in the title is that row of the ticket's "Build rows, stage 3b" comment.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'

type Locator = ReturnType<Page['locator']>
import { openAt } from './support/a11y-states.ts'
import { pressTab } from './support/keyboard.ts'
import { press } from './support/typed-dana.ts'
import { openGuided, toStep } from './support/typed-guided.ts'

const DAY_1 = '2026-12-01'
const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const foot = (page: Page) => page.getByRole('contentinfo')
const FOOT_LINK = 'Blank sheet to print'
const PAY_BUTTON = 'Change or remove expected pay'
const LEAD = 'Pay I expect counts from the day I can use it, when both are true:'
const ITEMS = ['its amount and day are known', 'it is cash, or a direct deposit into a bank account I count']
const REMOVE_SCREEN = 'If it does not come, remove it or change its day.'
const OLD_REMOVE =
  'If it does not come, choose Change my money and costs, then under Pay I expect choose Remove expected pay or change its day.'
const OLD_RULE_HEAD = 'Pay I expect counts from the day I can use it when its amount and day are known'

async function load(page: Page, who: string): Promise<void> {
  await openAt(page, DAY_1)
  await press(page, 'Try a fictional example')
  await press(page, `Load ${who}'s example`)
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

const blankControls = (page: Page) =>
  page
    .locator('main, footer')
    .getByRole('button', { name: /^(Print a blank week sheet|Use a blank handwriting sheet|Blank sheet to print)$/ })
const note = (page: Page) => page.locator('[data-pay-note]').first()
const payHeading = (page: Page) => page.getByRole('heading', { level: 2, name: 'Pay I expect' })
const ruleOf = (scope: Locator) => scope.locator('ul').filter({ hasText: ITEMS[0] })

async function top(locator: Locator): Promise<number> {
  return locator.evaluate((element) => element.getBoundingClientRect().top + window.scrollY)
}

// ------------------------------------------------------------------------------------------------------------- U1 C

for (const size of [
  { width: 390, height: 844 },
  { width: 1280, height: 900 },
]) {
  test.describe(`U1 C at ${size.width}`, () => {
    test.use({ viewport: size })

    test('BD1-U1a My week sheet is one button, under the calendar and before the Assets, within 1.5 screens', async ({
      page,
      a11y,
    }) => {
      await load(page, 'John')
      const sheet = page.getByRole('button', { name: 'My week sheet', exact: true })
      await expect(sheet).toHaveCount(1)
      const calendar = page.getByRole('heading', { level: 2, name: 'Money left at the end of each day' })
      expect(await top(sheet)).toBeGreaterThan(await top(calendar))
      expect(await top(sheet)).toBeLessThanOrEqual(size.height * 1.5)
      // In page order, which is Tab order here, the button follows the calendar and comes before the Assets.
      const inOrder = await page.evaluate(() => {
        const button = [...document.querySelectorAll('main button')].find(
          (b) => b.textContent?.trim() === 'My week sheet',
        )
        const heads = [...document.querySelectorAll('main h2')]
        const calendarHead = heads.find((h) => h.textContent?.trim() === 'Money left at the end of each day')
        const assetsHead = heads.find((h) => h.textContent?.trim() === 'Assets')
        if (!button || !calendarHead || !assetsHead) return false
        const after = Node.DOCUMENT_POSITION_FOLLOWING
        return (
          (calendarHead.compareDocumentPosition(button) & after) !== 0 &&
          (button.compareDocumentPosition(assetsHead) & after) !== 0
        )
      })
      expect(inOrder).toBe(true)
      // From the heading the screen opens on, Tab reaches the button before it reaches Start food assistance.
      const names: string[] = []
      for (let tab = 0; tab < 12; tab += 1) {
        await pressTab(page)
        names.push(
          await page.evaluate(() =>
            (document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent ?? '').trim(),
          ),
        )
        if (names.at(-1) === 'My week sheet') break
      }
      expect(names.at(-1), names.join(' | ')).toBe('My week sheet')
      expect(names.length).toBeLessThanOrEqual(10)
      const box = await sheet.boundingBox()
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
      await a11y.check('picture/fictional')
    })

    test('BD1-U1b the Next step box holds Start food assistance alone, with its line unchanged', async ({
      page,
      a11y,
    }) => {
      await load(page, 'Dana')
      const next = page.locator('section[aria-labelledby="money-next"]')
      await expect(next.getByRole('button')).toHaveText(['Start food assistance'])
      await expect(next).toContainText(
        'See the official ways to apply for food assistance. This step asks no money questions.',
      )
      a11y.notApplicable('BD1-U1a checks the same picture')
    })

    test('BD1-U1c pressing My week sheet opens the week sheet', async ({ page, a11y }) => {
      await load(page, 'Dana')
      await press(page, 'My week sheet')
      await expect(heading(page, 'My week sheet')).toBeVisible()
      a11y.notApplicable('the week sheet is checked by its own suite')
    })
  })
}

test('BD1-U1d the ways at the foot of the picture are Start food assistance and the five links, in order', async ({
  page,
  a11y,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await load(page, 'Dana')
  await expect(page.locator('[data-picture-actions] button')).toHaveText([
    'Start food assistance',
    'Print a blank week sheet',
    'Update from today',
    'Record what happened',
    'Change my money and costs',
    'Back to start',
  ])
  a11y.notApplicable('BD1-U1a checks the same picture')
})

// ------------------------------------------------------------------------------------------------------------- U2 A

test.describe('U2 A the bottom blank-sheet link goes where the page has its own button', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  test('BD2-U2a Start, Enter, the picture and the week sheet: no foot link, one control that opens the blank sheet', async ({
    page,
    a11y,
  }) => {
    await openAt(page, DAY_1)
    await expect(foot(page).getByRole('button', { name: FOOT_LINK })).toHaveCount(0)
    await expect(blankControls(page)).toHaveText(['Print a blank week sheet'])

    await load(page, 'Dana')
    await expect(foot(page).getByRole('button', { name: FOOT_LINK })).toHaveCount(0)
    await expect(blankControls(page)).toHaveText(['Print a blank week sheet'])

    await press(page, 'Change my money and costs')
    await expect(heading(page, 'Enter money and costs')).toBeFocused()
    await expect(foot(page).getByRole('button', { name: FOOT_LINK })).toHaveCount(0)
    await expect(blankControls(page)).toHaveText(['Print a blank week sheet'])

    await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Week sheet' }).click()
    await expect(heading(page, 'My week sheet')).toBeVisible()
    await expect(foot(page).getByRole('button', { name: FOOT_LINK })).toHaveCount(0)
    await expect(blankControls(page)).toHaveText(['Use a blank handwriting sheet'])
    a11y.notApplicable('the four screens are checked by their own rows')
  })

  test('BD2-U2b the other screens that offer the blank sheet keep the foot link', async ({ page, a11y }) => {
    await openAt(page, DAY_1)
    await press(page, 'Try a fictional example')
    await expect(heading(page, 'Try a fictional example')).toBeFocused()
    await expect(foot(page).getByRole('button', { name: FOOT_LINK })).toHaveCount(1)
    await openGuided(page)
    await expect(foot(page).getByRole('button', { name: FOOT_LINK })).toHaveCount(1)
    await foot(page).getByRole('button', { name: FOOT_LINK }).click()
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Food' }).click()
    await expect(heading(page, 'Choose my assistance route')).toBeVisible()
    await expect(foot(page).getByRole('button', { name: FOOT_LINK })).toHaveCount(1)
    a11y.notApplicable('BD2-U2a checks the changed screens')
  })

  test("BD2-U2c Start's own row keeps Wren's pointer", async ({ page, a11y }) => {
    await openAt(page, DAY_1)
    await expect(page.locator('[data-help="start-blank-sheet"]')).toHaveCount(1)
    await expect(page.locator('[data-help="start-blank-sheet"]')).toContainText('Print a blank week sheet')
    a11y.notApplicable('BD2-U2a checks the same screen')
  })
})

// ------------------------------------------------------------------------------------------------------------- U3 A

test.describe('U3 A the button in the pay-did-not-come note', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('BD3-U3b Alma: the note holds the sentence and the button; Dana, whose pay is not counted, has no button', async ({
    page,
    a11y,
  }) => {
    await load(page, 'Alma')
    await expect(note(page).getByRole('button', { name: PAY_BUTTON })).toHaveCount(1)
    await expect(note(page)).toContainText(REMOVE_SCREEN)
    await expect(page.locator('main')).not.toContainText(OLD_REMOVE)
    await expect(page.getByRole('button', { name: PAY_BUTTON })).toHaveCount(1)
    // The button is by the note, not 3,500 px from it.
    const noteTop = await top(note(page))
    const buttonTop = await top(note(page).getByRole('button', { name: PAY_BUTTON }))
    expect(buttonTop - noteTop).toBeLessThan(400)
    const box = await note(page).getByRole('button', { name: PAY_BUTTON }).boundingBox()
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(44)
    await a11y.check('picture/fictional')

    await page.getByRole('button', { name: /^Day 10, Thu Dec 10/ }).click()
    await expect(page.getByRole('button', { name: PAY_BUTTON })).toHaveCount(2)
    const panelNote = page.locator('[data-day-panel] [data-pay-note]')
    await expect(panelNote).toContainText(`Counting the expected pay ($150 on Thu Dec 10). ${REMOVE_SCREEN}`)
    await expect(panelNote.getByRole('button', { name: PAY_BUTTON })).toHaveCount(1)
    await expect(page.locator('main')).not.toContainText(OLD_REMOVE)

    await load(page, 'Dana')
    await expect(page.getByRole('button', { name: PAY_BUTTON })).toHaveCount(0)
  })

  test('BD3-U3c the button opens Enter with Also add open and focus on Pay I expect, from the note and from the panel', async ({
    page,
    a11y,
  }) => {
    await load(page, 'Alma')
    await note(page).getByRole('button', { name: PAY_BUTTON }).click()
    await expect(heading(page, 'Enter money and costs')).toBeVisible()
    await expect(payHeading(page)).toBeFocused()
    await expect(payHeading(page)).toBeInViewport()
    await expect(page.getByRole('button', { name: 'Remove expected pay' }).first()).toBeVisible()
    await a11y.check('enter/fictional')

    await press(page, 'Review my money picture')
    await expect(heading(page, 'Will my money last?')).toBeFocused()
    await page.getByRole('button', { name: /^Day 10, Thu Dec 10/ }).click()
    await page.locator('[data-day-panel]').getByRole('button', { name: PAY_BUTTON }).click()
    await expect(payHeading(page)).toBeFocused()
  })

  test('BD3-U3d Change my money and costs still opens Enter as it did, on its own heading', async ({ page, a11y }) => {
    await load(page, 'Alma')
    await press(page, 'Change my money and costs')
    await expect(heading(page, 'Enter money and costs')).toBeFocused()
    a11y.notApplicable('BD3-U3c checks the Enter screen')
  })

  test('BD3-U3e at 320 the note and its button stay inside the screen', async ({ page, a11y }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await load(page, 'Alma')
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
    const button = note(page).getByRole('button', { name: PAY_BUTTON })
    const box = await button.boundingBox()
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(320)
    // The Day panel's button, with a pay day chosen, stays inside too.
    await page.getByRole('button', { name: /^Day 10, Thu Dec 10/ }).click()
    const panelButton = page.locator('[data-day-panel]').getByRole('button', { name: PAY_BUTTON })
    await expect(panelButton).toHaveCount(1)
    const panelBox = await panelButton.boundingBox()
    expect(panelBox?.x ?? -1).toBeGreaterThanOrEqual(0)
    expect((panelBox?.x ?? 0) + (panelBox?.width ?? 0)).toBeLessThanOrEqual(320)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    ).toBeLessThanOrEqual(0)
    a11y.notApplicable('BD3-U3b checks the picture')
  })
})

// ------------------------------------------------------------------------------------------------------------- U4 B

test.describe('U4 B the counted-pay rule as a lead line and two items', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  test("BD4-U4b/c Alma's picture: lead, two items, then the other-pay line; the note under the calendar has no not-counted sentence", async ({
    page,
    a11y,
  }) => {
    await load(page, 'Alma')
    const section = page.locator('section[aria-labelledby="money-pay"]')
    await expect(section.getByText(LEAD, { exact: true })).toHaveCount(1)
    await expect(ruleOf(section).locator('li')).toHaveText(ITEMS)
    await expect(section.getByText('Other pay is listed, not counted, with its reason.', { exact: true })).toHaveCount(
      1,
    )
    await expect(page.locator('main')).not.toContainText(OLD_RULE_HEAD)
    await expect(page.locator('main')).not.toContainText('Other pay is listed and not counted.')
    // BD4-U4d: Alma's other explanations stay.
    await expect(page.locator('main')).toContainText(
      'Fictional example. The made-up job pay is expected, and the figures from its day count it. The green circle marks the day it brings the money back to $0 or above. Real pay can come late, or be a different amount, or not come.',
    )
    await expect(page.locator('main')).toContainText('Green bar: figure counts the expected pay')
    await expect(page.locator('main')).toContainText(
      'The green bar under a day means its figure counts the expected pay ($150 on Thu Dec 10), from Thu Dec 10.',
    )
    await expect(page.locator('[data-pay-note]').first()).not.toContainText('listed and not counted')
    await a11y.check('picture/fictional')
  })

  test("BD4-U4c Gus's picture: the note under the calendar points to the reasons, and the other-pay line is not drawn", async ({
    page,
    a11y,
  }) => {
    await load(page, 'Gus')
    await expect(page.locator('[data-pay-note]').first()).toHaveText(
      'Pay I expect that is not counted is listed under Expected pay, with its reason.',
    )
    const section = page.locator('section[aria-labelledby="money-pay"]')
    await expect(section.getByText(LEAD, { exact: true })).toHaveCount(1)
    await expect(ruleOf(section).locator('li')).toHaveText(ITEMS)
    await expect(section.getByText('Other pay is listed, not counted, with its reason.')).toHaveCount(0)
    await expect(section).toContainText('In the figures: not counted, the amount is not known')
    await expect(page.locator('main')).not.toContainText('Pay I expect is listed and not counted when')
    await a11y.check('picture/fictional')
  })

  test('BD4-U4b Enter: the Pay I expect hint is the lead and two items, then the received-money sentence', async ({
    page,
    a11y,
  }) => {
    await load(page, 'Alma')
    await press(page, 'Change my money and costs')
    await expect(heading(page, 'Enter money and costs')).toBeFocused()
    const pay = page.locator('section[aria-labelledby="enter-pay"]')
    await expect(pay.getByText(LEAD, { exact: true })).toBeVisible()
    await expect(ruleOf(pay).locator('li')).toHaveText(ITEMS)
    await expect(pay.getByText('The money I have now counts only what I have received.', { exact: true })).toBeVisible()
    await expect(page.locator('main')).not.toContainText(OLD_RULE_HEAD)
    await a11y.check('enter/fictional')
  })

  test('BD4-U4b guided step 5: the lead and two items, then the calendar sentence on its own, and the group is described by all of it', async ({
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
