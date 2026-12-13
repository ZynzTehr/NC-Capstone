// scripts/third-build-capture.spec.ts
// Production candidate 290-frame capture runner on built out/ under the guarded privacy + accessibility fixtures.
// Navigates strictly via real visible controls after Skip; no seed URLs, no prototype imports, no copied expected PNGs.
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { name as appName } from '../app.config.ts'
import { expect, test } from '../e2e/accessibility-fixture.ts'
import type { Page } from '../e2e/privacy-guard.ts'

const VIEWPORTS: readonly (readonly [number, number])[] = [
  [375, 812],
  [1280, 720],
  [320, 740],
  [768, 1024],
  [1024, 768],
]

const clickBtn = async (root: Page | ReturnType<Page['getByRole']>, name: string | RegExp): Promise<void> => {
  await root
    .getByRole('button', { name, exact: typeof name === 'string' })
    .first()
    .click()
}

const askWren = async (page: Page, question: string): Promise<void> => {
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('textbox').first().fill(question)
  await dialog.getByRole('button', { name: /^Ask$/i }).click()
}

for (const [width, height] of VIEWPORTS) {
  test.describe(`${width}x${height}`, () => {
    test.use({ viewport: { width, height }, autoCheck: false })

    test.beforeEach(async ({ page, a11y }) => {
      a11y.notApplicable('visual parity capture runner; dedicated a11y suite covers WCAG checks')
      await page.clock.setFixedTime(new Date('2026-12-13T20:00:00Z'))
    })

    test.afterEach(async ({ guard, browserName }) => {
      const problems = await guard.problems()
      // Playwright WebKit injects an inline <style> tag when taking screenshots, which our strict CSP blocks.
      // Chromium must report zero problems; WebKit must report zero problems other than that Playwright screenshot artifact.
      const real =
        browserName === 'webkit'
          ? problems.filter(
              (entry) =>
                !entry.startsWith('policy-violation: style-src-elem inline') &&
                !entry.includes('Refused to apply a stylesheet because its hash'),
            )
          : problems
      expect(real).toEqual([])
    })

    const snap = async (page: Page, id: string): Promise<void> => {
      const project = test.info().project.name
      const dir = fileURLToPath(
        new URL(`../artifacts/third-build/candidate/${project}/${width}x${height}/`, import.meta.url),
      )
      mkdirSync(dir, { recursive: true })
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all(
          [...document.images].filter((img) => img.currentSrc !== '').map((img) => img.decode().catch(() => undefined)),
        )
        for (const anim of document.getAnimations()) anim.finish()
        await new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())))
      })
      await expect(page.getByRole('heading').first()).toBeVisible()
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      expect(overflow, `${id} horizontal overflow at ${width}x${height}`).toBeLessThanOrEqual(1)
      // Playwright's default caret:'hide' injects an inline <style> tag in WebKit, tripping strict CSP style-src 'self'.
      // Blur any focused text control before capturing with caret:'initial' so carets stay hidden under strict CSP.
      await page.evaluate(() => {
        const active = document.activeElement
        if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) active.blur()
      })
      await page.screenshot({ path: `${dir}${id}.png`, caret: 'initial', scale: 'css' })
    }

    test('01-07 cover, guided start, release card, fees, mail, bank', async ({ page }) => {
      await page.goto('/')
      await snap(page, '01-cover')
      await clickBtn(page, 'Where do I start?')
      await snap(page, '02-start')
      await clickBtn(page, /I have a card from release/)
      await snap(page, '03-card')
      await clickBtn(page, 'Turn the card over')
      await snap(page, '04-card-back')
      await clickBtn(page, /Check for fees/i)
      await clickBtn(page, 'Try a fee example')
      await clickBtn(page, '$3')
      await expect(page.getByText(/You paid \$5 in fees/)).toBeVisible()
      await snap(page, '05-fees')
      await clickBtn(page, /How to get my balance back/i)
      await clickBtn(page, 'Mailed')
      await snap(page, '06-mail')
      await clickBtn(page, 'Explore bank accounts')
      await snap(page, '07-bank')
    })

    test('08-17 spending plan, Wren clarify/answer, purchase, delay, receipt, days, bills', async ({ page }) => {
      await page.goto('/')
      await clickBtn(page, 'Try an example')
      await clickBtn(page, 'Load Payday comparison example')
      await expect(page.getByRole('heading', { name: '$11 short' })).toBeVisible()
      await snap(page, '08-payday')

      await clickBtn(page, /Ask Wren/i)
      await askWren(page, 'Can I spend $10 today?')
      await askWren(page, 'What about the $2 fee?')
      await expect(page.getByRole('dialog')).toContainText('Is the $2 fee extra?')
      await snap(page, '09-clarify')

      await clickBtn(page.getByRole('dialog'), /Yes, add it/i)
      await expect(page.getByRole('dialog')).toContainText('$54')
      await snap(page, '10-answer')

      const tryBtn = page.getByRole('dialog').getByRole('button', { name: /See what happens if I buy it|Try \$12/i })
      if ((await tryBtn.count()) > 0) {
        await tryBtn.first().click()
      } else {
        await clickBtn(page.getByRole('dialog'), /Close/i)
        await clickBtn(page, 'What if I buy it?')
        await page.getByRole('dialog').locator('#trial-price').fill('12')
      }
      await expect(page.getByRole('dialog')).toBeVisible()
      await snap(page, '11-purchase')
      await clickBtn(page.getByRole('dialog'), /Close/i)

      await clickBtn(page, /What if it.?s late\?/i)
      await expect(page.getByRole('dialog')).toBeVisible()
      await snap(page, '12-delay')
      await clickBtn(page.getByRole('dialog'), 'Back to my plan')

      await clickBtn(page, 'I got paid')
      await page.getByRole('dialog').locator('#receipt-amount').fill('40')
      await snap(page, '13-receipt')
      await clickBtn(page.getByRole('dialog'), 'Close')
      const discard = page.getByRole('button', { name: /Discard changes/i })
      if ((await discard.count()) > 0) await discard.click()

      await clickBtn(page, 'See daily plan & calendar')
      await snap(page, '14-days')
      await clickBtn(page, /^With pay/)
      await snap(page, '15-with-pay')
      await clickBtn(page, width <= 790 ? 'Calendar' : 'List')
      await snap(page, '16-other-view')
      await clickBtn(page, 'Hide daily plan')

      await clickBtn(page, 'Update my plan')
      await clickBtn(page.getByRole('dialog'), /^Review bills/)
      await snap(page, '17-bills')
    })

    test('18-20 entry, expected pay, income dates', async ({ page }) => {
      await page.goto('/')
      await clickBtn(page, /Plan my money/i)
      await snap(page, '18-entry')
      await page.locator('#chk-pay').check()
      await clickBtn(page, /Add expected pay/i)
      await snap(page, '19-income')
      const dialog = page.getByRole('dialog')
      await dialog.locator('#add-pay-amount').fill('120')
      await dialog.getByRole('button', { name: /Pay expected on/i }).click()
      const cal = page.locator('dialog[open]').last()
      await cal.locator('button[data-date="2026-12-16"]').click()
      await snap(page, '20-income-dates')
    })

    test('21-25 food, benefits check, hardship, script, pending', async ({ page }) => {
      await page.goto('/')
      await clickBtn(page, /Food & financial help/i)
      await snap(page, '21-food')
      await page.getByRole('tab', { name: 'Food benefits', exact: true }).click()
      await clickBtn(page, /Check food help/i)
      await snap(page, '22-benefits')
      await clickBtn(page.getByRole('dialog'), 'Close')
      await clickBtn(page, new RegExp(`All topics|${appName}`, 'i'))
      await clickBtn(page, /Lower my credit card payment/i)
      await snap(page, '23-hardship')
      await clickBtn(page, /Try \$0 for a pause/i)
      await clickBtn(page, 'Show me what to say')
      await snap(page, '24-call')
      await clickBtn(page, /I asked/i)
      await snap(page, '25-pending')
    })

    test('26-29 credit report, identity, child support, people who can help', async ({ page }) => {
      await page.goto('/')
      await clickBtn(page, /Credit & identity theft/i)
      await clickBtn(page, /Payment history/i)
      await snap(page, '26-report')
      await page.getByRole('tab', { name: 'Identity theft', exact: true }).click()
      await snap(page, '27-identity')
      await page.getByRole('tab', { name: 'Child support', exact: true }).click()
      await snap(page, '28-support')
      await clickBtn(page, /You.?re not alone/i)
      await snap(page, '29-people')
    })
  })
}
