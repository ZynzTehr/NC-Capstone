// e2e/wren-landing.spec.ts
// Browser suite wren-landing: Wren and the opening page (ticket 58, decision 15; the shell reads ticket 59's `useLandingOpen()`).
// `landing: true` stops the fixture from passing the opening page, so this test meets it.
import { expect, test } from './accessibility-fixture.ts'
import { dock, openWren, panel } from './support/wren.ts'

test.use({ landing: true })

test('while the opening page is open there is no Wren in the page, and after it ends the dock is there and can be pressed', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('the opening page has its own sweeps in the landing suite; Wren is checked in wren.spec.ts')
  await page.goto('/')
  await expect(page.locator('[data-landing-open]')).toBeVisible()
  await expect(page.locator('[data-wren]')).toHaveCount(0)
  await page.locator('[data-landing-open] > [data-landing-chrome] button').first().click()
  await expect(page.locator('[data-landing-open]')).toHaveCount(0)
  await expect(dock(page)).toBeVisible()
  // The dock is not inside a layer the gate scales, and it can be pressed.
  expect(await dock(page).evaluate((element) => element.closest('[data-app-layer]') === null)).toBe(true)
  await openWren(page)
  await expect(panel(page)).toBeVisible()
})
