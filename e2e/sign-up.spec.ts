// e2e/sign-up.spec.ts
// Third-build cover save-options boundary (replacing the retired second-build "Sign up / Coming soon" notice):
// No account creation form exists anywhere on Start. Instead, a quiet "Save options" control sits below the topics,
// announces that this tab holds nothing on disk unless explicitly chosen, opens the Save options dialog with zero network,
// storage, or history side effects, and meets all touch-target, keyboard, and WCAG 2.2 AA requirements.
import { name } from '../app.config.ts'
import { DEMONSTRATION_LINE } from '../scripts/policy.ts'
import { expect, test } from './accessibility-fixture.ts'
import { heading, START_HEADING } from './support/a11y-states.ts'
import { pressBack, pressTab } from './support/keyboard.ts'
import { nonStaticRequests } from './support/ports.ts'

const SIZES = [
  { width: 390, height: 844 },
  { width: 1280, height: 900 },
] as const

for (const size of SIZES) {
  test.describe(`Start at ${size.width} wide`, () => {
    test.use({ viewport: size })

    test('SU1 Save options sits quietly under the topic list with the this-tab-only notice and zero account forms', async ({
      page,
      a11y,
    }) => {
      await page.goto('/')
      await expect(heading(page, START_HEADING)).toBeVisible()
      const button = page.getByRole('button', { name: 'Save options', exact: true })
      await expect(button).toBeVisible()
      await expect(page.getByText(/This tab only/)).toBeVisible()
      await expect(page.getByRole('button', { name: 'Sign up', exact: true })).toHaveCount(0)
      const placed = await page.evaluate(() => {
        const saveBtn = [...document.querySelectorAll('main button')].find((item) =>
          (item.textContent ?? '').includes('Save options'),
        )
        const nav = document.querySelector('main nav[aria-label="Choose a topic"]')
        return {
          afterTopics:
            nav !== null &&
            saveBtn !== undefined &&
            (nav.compareDocumentPosition(saveBtn) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
          below: (saveBtn?.getBoundingClientRect().top ?? 0) > (nav?.getBoundingClientRect().bottom ?? 1e9) - 1,
          forms: document.querySelectorAll('form, input, textarea, select').length,
        }
      })
      expect(placed.afterTopics).toBe(true)
      expect(placed.below).toBe(true)
      expect(placed.forms).toBe(0)
      await a11y.check('start/empty')
    })

    test('SU2 Save options is a quiet button at least 44 by 44 with a visible focus ring', async ({ page, a11y }) => {
      a11y.notApplicable('SU2 reads the style of the button of SU1')
      await page.goto('/')
      const button = page.getByRole('button', { name: 'Save options', exact: true })
      const look = await button.evaluate((element) => {
        const box = element.getBoundingClientRect()
        const style = getComputedStyle(element)
        return { width: box.width, height: box.height, background: style.backgroundColor }
      })
      expect(look.width).toBeGreaterThanOrEqual(44)
      expect(look.height).toBeGreaterThanOrEqual(44)
      expect(look.background).not.toBe('rgb(36, 59, 107)')
      await button.focus()
      await pressBack(page)
      await pressTab(page)
      await expect(button).toBeFocused()
      const ring = await button.evaluate((element) => {
        const style = getComputedStyle(element)
        return { width: style.outlineWidth, style: style.outlineStyle }
      })
      expect(ring.style).not.toBe('none')
      expect(Number.parseFloat(ring.width)).toBeGreaterThanOrEqual(2)
    })

    test('SU3 opening Save options explains privacy and storage honestly with zero network, storage, or history side effects', async ({
      page,
      a11y,
      guard,
    }) => {
      await page.goto('/')
      await expect(heading(page, START_HEADING)).toBeVisible()
      const before = await page.evaluate(() => ({
        title: document.title,
        href: location.href,
        state: JSON.stringify(history.state),
        length: history.length,
      }))
      const requests: string[] = []
      page.on('request', (request) => requests.push(request.url()))
      const button = page.getByRole('button', { name: 'Save options', exact: true })
      await button.click()
      const dialog = page.getByRole('dialog', { name: 'Whose device is this?', exact: true })
      await expect(dialog).toBeVisible()
      await expect(dialog).toContainText(/encrypted|paper|this tab/i)
      const storageCount = await page.evaluate(() => localStorage.length + sessionStorage.length)
      expect(storageCount).toBe(0)
      const after = await page.evaluate(() => ({
        title: document.title,
        href: location.href,
        state: JSON.stringify(history.state),
        length: history.length,
      }))
      expect(after).toEqual(before)
      expect(nonStaticRequests(requests)).toEqual([])
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await a11y.check('start/empty')
      await guard.check()
    })

    test('SU4 Save options opens via Enter and Space and closes via Escape without breaking the demonstration line', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('SU4 repeats the button of SU3')
      await page.goto('/')
      const button = page.getByRole('button', { name: 'Save options', exact: true })
      const dialog = page.getByRole('dialog', { name: 'Whose device is this?', exact: true })
      await button.focus()
      await page.keyboard.press('Enter')
      await expect(dialog).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await button.focus()
      await page.keyboard.press('Space')
      await expect(dialog).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await expect(page.getByText(DEMONSTRATION_LINE, { exact: true })).toBeVisible()
    })

    test('SU5 the top header holds only the site brand and Save options stays inside main', async ({ page, a11y }) => {
      a11y.notApplicable('SU5 repeats Start, which S1 checks')
      await page.goto('/')
      await expect(heading(page, START_HEADING)).toBeVisible()
      await expect(page.getByRole('banner')).toHaveText(name)
      await expect(page.locator('[data-guide-header]').getByText('Save options')).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'Save options', exact: true })).toHaveCount(1)
    })
  })
}

for (const size of [{ width: 320, height: 640 }, ...SIZES]) {
  test.describe(`the Save options row at ${size.width} wide`, () => {
    test.use({ viewport: size })

    test('SU9 the this-tab notice never touches the Save options button and causes zero sideways scroll', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('SU9 reads the layout of Start, which S1 checks')
      await page.goto('/')
      await expect(heading(page, START_HEADING)).toBeVisible()
      const gap = await page.evaluate(() => {
        const btn = [...document.querySelectorAll('main button')].find((item) =>
          (item.textContent ?? '').includes('Save options'),
        )
        const notice = [...document.querySelectorAll('main span')].find((item) =>
          (item.textContent ?? '').includes('This tab only'),
        )
        if (btn === undefined || notice === undefined) return null
        const b = btn.getBoundingClientRect()
        const n = notice.getBoundingClientRect()
        return {
          sideGap: n.left - b.right,
          below: n.top - b.bottom,
          sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        }
      })
      expect(gap).not.toBeNull()
      if (gap === null) return
      expect(gap.sideGap >= 4 || gap.below >= 0).toBe(true)
      expect(gap.sideways).toBe(0)
    })
  })
}
