// e2e/security-audit-batch-a.spec.ts
// Regression tests for Batch A of the 2026-12-09 security audit (PS-02, PS-03, PS-12, PS-13, PS-18).
import { expect, test } from './accessibility-fixture.ts'
import { heading, openAt, START_HEADING } from './support/a11y-states.ts'
import { openEnter } from './support/open-enter.ts'
import { pinMotion } from './support/motion.ts'
import { ensureCheck, press } from './support/typed-dana.ts'
import { askWren, log, openWren } from './support/wren.ts'

const DAY_1 = '2026-12-01'

test.describe('Batch A security audit regressions', () => {
  test('PS-02: Clear my work clears subject.sheet and rotates loadId so Back cannot reopen credit preview or county card', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('covered by existing credit, food, sheet and clear a11y rows')

    // 1. Credit route print preview -> Clear my work -> Back must not reopen route text.
    await openAt(page, DAY_1)
    await press(page, 'Try an example')
    await page.getByRole('button', { name: /Dana/i }).first().click()
    await press(page, 'All topics')
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(4).click()
    await press(page, 'Get my free credit reports')
    await expect(heading(page, 'See my credit report')).toBeVisible()
    const stops = page.locator('main ol button, aside ol button')
    const stopCount = await stops.count()
    if (stopCount > 0) await stops.nth(stopCount - 1).click()
    const nextBtn = page.locator('article button[class*="primary"]').first()
    if (await nextBtn.isVisible()) await nextBtn.click()
    await page
      .locator('main button', { hasText: /Print|copy/i })
      .first()
      .click()
    await expect(page.locator('main')).toContainText('AnnualCreditReport')

    await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
    await press(page, 'Clear my work now')
    await expect(heading(page, 'No work is held on this page')).toBeFocused()

    await page.goBack()
    await expect(heading(page, START_HEADING)).toBeVisible()
    await expect(page.locator('main')).not.toContainText('AnnualCreditReport')

    // 2. California county card (ZIP 94401) print preview -> Clear my work -> Back must not reopen county card.
    await press(page, 'Try an example')
    await page.getByRole('button', { name: /Dana/i }).first().click()
    await press(page, 'Food & financial help')
    await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
    await press(page, 'California · CalFresh')
    await page.locator('#zip-code').fill('94401')
    await page.locator('form button[type="submit"]').first().click()
    await expect(page.getByRole('heading', { name: /San Mateo County/i })).toBeVisible()
    await page.locator('[data-card-foot] button').first().click()
    await expect(page.locator('main')).toContainText('San Mateo County')

    await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
    await press(page, 'Clear my work now')
    await expect(heading(page, 'No work is held on this page')).toBeFocused()

    await page.goBack()
    await expect(heading(page, START_HEADING)).toBeVisible()
    await expect(page.locator('main')).not.toContainText('San Mateo')
  })

  test('PS-03: footer shows Clear my work while unsaved Cash draft persists across navigation', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('enter, food and clear screens are checked by their own rows')
    await openAt(page, DAY_1)
    await openEnter(page)
    await ensureCheck(page, 'chk-cash')
    await page.locator('#cash').fill('555.00')
    await press(page, 'All topics')
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
    const clearFoot = page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true })
    await expect(clearFoot).toBeVisible()
    await clearFoot.click()
    await press(page, 'Clear my work now')
    await expect(heading(page, 'No work is held on this page')).toBeFocused()
    await expect(clearFoot).toHaveCount(0)
  })

  test('PS-13 & PS-18: print media hides ZIP form, chip and notices on California Food, and live status omits literal ZIP', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('California food screen is checked by food-california.spec.ts')
    await openAt(page, DAY_1)
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
    await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
    await press(page, 'California · CalFresh')

    // Single county ZIP 94401: form & chip hidden in print media.
    await page.locator('#zip-code').fill('94401')
    await page.locator('form button[type="submit"]').first().click()
    await expect(page.getByRole('heading', { name: /San Mateo County/i })).toBeVisible()
    await page.emulateMedia({ media: 'print' })
    const printSingle = await page.evaluate(() => {
      const zip = document.querySelector('#zip-code')
      const chip = [...document.querySelectorAll('main p')].find((p) => (p.textContent ?? '').includes('94401')) ?? null
      return {
        formVisible: zip !== null && zip.getBoundingClientRect().height > 0 && getComputedStyle(zip).display !== 'none',
        chipVisible:
          chip !== null && chip.getBoundingClientRect().height > 0 && getComputedStyle(chip).display !== 'none',
      }
    })
    expect(printSingle).toEqual({ formVisible: false, chipVisible: false })
    await page.emulateMedia({ media: 'screen' })

    // Multi-county ZIP 96161: notice hidden in print media & live <output> omits literal ZIP.
    await page.locator('#zip-code').fill('96161')
    await expect(page.locator('main output')).toHaveText(
      'That ZIP code is in more than one county. Choose your county.',
    )
    await expect(page.locator('main output')).not.toContainText('96161')
    await page.emulateMedia({ media: 'print' })
    const severalVisible = await page.evaluate(() => {
      const node = [...document.querySelectorAll('main p')].find((p) => (p.textContent ?? '').includes('96161')) ?? null
      return node !== null && node.getBoundingClientRect().height > 0 && getComputedStyle(node).display !== 'none'
    })
    expect(severalVisible).toBe(false)
    await page.emulateMedia({ media: 'screen' })

    // Unknown ZIP 90000: notice hidden in print media & live <output> omits literal ZIP.
    await page.locator('#zip-code').fill('90000')
    await expect(page.locator('main output')).toHaveText('That ZIP code is not in the California list.')
    await expect(page.locator('main output')).not.toContainText('90000')
    await page.emulateMedia({ media: 'print' })
    const unknownVisible = await page.evaluate(() => {
      const node =
        [...document.querySelectorAll('main h2')].find((h) => (h.textContent ?? '').includes('90000')) ?? null
      return node !== null && node.getBoundingClientRect().height > 0 && getComputedStyle(node).display !== 'none'
    })
    expect(unknownVisible).toBe(false)
    await page.emulateMedia({ media: 'screen' })
  })

  test('PS-18: Wren keeps typed questions out of live announcements via aria-live="off"', async ({ page, a11y }) => {
    a11y.notApplicable('Wren panel is checked by wren.spec.ts')
    await openAt(page, DAY_1)
    await openWren(page)
    await askWren(page, 'what is day 1')
    const mine = log(page).locator('[data-turn] > div').first()
    await expect(mine).toContainText('what is day 1')
    await expect(mine).toHaveAttribute('aria-live', 'off')
    const reply = log(page).locator('[data-turn] > div').nth(1)
    expect(await reply.getAttribute('aria-live')).toBeNull()
  })
})

test.describe('PS-12 Wren Clear timer cancellation with motion on', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('PS-12: Clear my work cancels Wren pending 550 ms answer so it never reappears after Clear', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('Clear and Wren are checked by their own rows')
    await openAt(page, DAY_1)
    await pinMotion(page, 'full')
    await page.clock.install({ time: new Date(`${DAY_1}T12:00:00`) })
    await press(page, 'Try an example')
    await page.getByRole('button', { name: /Dana/i }).first().click()
    await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Clear my work now', exact: true })).toBeVisible()
    await openWren(page)
    await askWren(page, 'plan end question before clear')
    // Activate Clear via keyboard so Wren stays open while Clear cancels Wren's pending 550 ms timer.
    const clearNow = page.getByRole('button', { name: 'Clear my work now', exact: true })
    await clearNow.focus()
    await page.keyboard.press('Enter')
    await expect(heading(page, 'No work is held on this page')).toBeFocused()
    await page.clock.runFor(700)
    await openWren(page)
    await expect(log(page).locator('[data-turn]')).toHaveCount(0)
    await expect(log(page)).not.toContainText('plan end question before clear')
  })
})
