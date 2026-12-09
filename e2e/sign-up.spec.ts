// e2e/sign-up.spec.ts
// Rows SU1 to SU8 of ticket 61, stage 3e (the owner's answers of 2026-12-08, ticket 35): a Sign up button on Start that shows the
// site has plans for accounts after the demonstration. It sits in the quiet row under the two doors, never competes with them, and
// collects nothing: no form, no field, no request, no storage, no change of the address or the title.
import { name } from '../app.config.ts'
import { DEMONSTRATION_LINE } from '../scripts/policy.ts'
import { expect, test } from './accessibility-fixture.ts'
import { heading } from './support/a11y-states.ts'
import { pressBack, pressTab } from './support/keyboard.ts'

const NOTE = "Accounts are coming after the demonstration. You don't need one now: this site keeps nothing you type."
const SIZES = [
  { width: 390, height: 844 },
  { width: 1280, height: 900 },
] as const

for (const size of SIZES) {
  test.describe(`Start at ${size.width} wide`, () => {
    test.use({ viewport: size })

    test('SU1 Sign up is a plain button with the tag Coming soon in the quiet row under the doors, and the note is not shown', async ({
      page,
      a11y,
    }) => {
      await page.goto('/')
      await expect(heading(page, 'What do you need today?')).toBeVisible()
      const button = page.getByRole('button', { name: 'Sign up', exact: true })
      await expect(button).toBeVisible()
      await expect(button).toHaveAttribute('aria-expanded', 'false')
      await expect(page.getByText('Coming soon', { exact: true })).toBeVisible()
      await expect(page.getByText(NOTE)).toHaveCount(0)
      const placed = await page.evaluate(() => {
        const sign = [...document.querySelectorAll('main button')].find((item) => item.textContent === 'Sign up')
        const row = sign?.closest('ul')
        const doors = document.querySelectorAll('main ul > li:has(h2)')
        const lastDoor = doors.item(doors.length - 1)
        return {
          inQuietRow: row !== null && row !== undefined && row.querySelector('h2') === null,
          afterDoors:
            lastDoor !== null &&
            sign !== undefined &&
            (lastDoor.compareDocumentPosition(sign) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
          below: (sign?.getBoundingClientRect().top ?? 0) > (lastDoor?.getBoundingClientRect().bottom ?? 1e9) - 1,
          forms: document.querySelectorAll('form, input, textarea, select').length,
          controls: sign?.getAttribute('aria-controls') ?? '',
        }
      })
      expect(placed.inQuietRow).toBe(true)
      expect(placed.afterDoors).toBe(true)
      expect(placed.below).toBe(true)
      expect(placed.forms).toBe(0)
      expect(placed.controls).not.toBe('')
      await a11y.check('start/empty')
    })

    test('SU2 it is a quiet button: not drawn as the primary button, at least 44 by 44, with a visible focus ring', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('SU2 reads the style of the button of SU1')
      await page.goto('/')
      const button = page.getByRole('button', { name: 'Sign up', exact: true })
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

    test('SU3 pressing it shows the note in place, announced, with aria-expanded and aria-controls, and nothing is sent, kept or changed', async ({
      page,
      a11y,
      guard,
    }) => {
      await page.goto('/')
      await expect(heading(page, 'What do you need today?')).toBeVisible()
      const before = await page.evaluate(() => ({
        title: document.title,
        href: location.href,
        state: JSON.stringify(history.state),
        length: history.length,
      }))
      const requests: string[] = []
      page.on('request', (request) => requests.push(request.url()))
      const button = page.getByRole('button', { name: 'Sign up', exact: true })
      await button.click()
      await expect(button).toHaveAttribute('aria-expanded', 'true')
      const region = page.locator(`[id="${await button.getAttribute('aria-controls')}"]`)
      await expect(region).toHaveCount(1)
      await expect(region).toHaveRole('status')
      await expect(region).toContainText(NOTE)
      await expect(page.getByText(NOTE, { exact: true })).toBeVisible()
      // In place: the note is within a screen of the button, and no field or form appeared.
      const near = await page.evaluate(
        (id) => {
          const sign = [...document.querySelectorAll('main button')].find((item) => item.textContent === 'Sign up')
          const note = document.getElementById(id)
          return {
            gap: Math.abs((note?.getBoundingClientRect().top ?? 1e9) - (sign?.getBoundingClientRect().bottom ?? 0)),
            fields: document.querySelectorAll('form, input, textarea, select').length,
            storage: localStorage.length + sessionStorage.length,
          }
        },
        (await button.getAttribute('aria-controls')) ?? '',
      )
      expect(near.gap).toBeLessThan(200)
      expect(near.fields).toBe(0)
      expect(near.storage).toBe(0)
      const after = await page.evaluate(() => ({
        title: document.title,
        href: location.href,
        state: JSON.stringify(history.state),
        length: history.length,
      }))
      expect(after).toEqual(before)
      expect(requests).toEqual([])
      await a11y.check('start/empty')
      await guard.check()
    })

    test('SU4 pressing it again hides the note, and the Enter key and the space key both work', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('SU4 repeats the button of SU3')
      await page.goto('/')
      const button = page.getByRole('button', { name: 'Sign up', exact: true })
      await button.focus()
      await page.keyboard.press('Enter')
      await expect(page.getByText(NOTE, { exact: true })).toBeVisible()
      await page.keyboard.press('Space')
      await expect(page.getByText(NOTE)).toHaveCount(0)
      await expect(button).toHaveAttribute('aria-expanded', 'false')
      await page.keyboard.press('Space')
      await expect(button).toHaveAttribute('aria-expanded', 'true')
      await expect(page.getByText(DEMONSTRATION_LINE, { exact: true })).toBeVisible()
    })

    test('SU5 the top bar is as it was: Sign up is not in the banner or the tabs, and the page has one Sign up', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('SU5 repeats Start, which S1 checks')
      await page.goto('/')
      await expect(heading(page, 'What do you need today?')).toBeVisible()
      await expect(page.getByRole('banner')).toHaveText(name)
      await expect(page.getByRole('navigation', { name: 'Screens' }).getByText('Sign up')).toHaveCount(0)
      await expect(page.locator('.screen-only').first().getByText('Sign up')).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'Sign up', exact: true })).toHaveCount(1)
    })
  })
}

for (const size of [{ width: 320, height: 640 }, ...SIZES]) {
  test.describe(`the Coming soon tag at ${size.width} wide`, () => {
    test.use({ viewport: size })

    test('SU9 the tag never touches the Sign up text: it has clear space to its left or sits below it', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('SU9 reads the layout of Start, which S1 checks')
      await page.goto('/')
      await expect(heading(page, 'What do you need today?')).toBeVisible()
      const gap = await page.evaluate(() => {
        const sign = [...document.querySelectorAll('main button')].find((item) => item.textContent === 'Sign up')
        const tag = [...document.querySelectorAll('main span')].find((item) => item.textContent === 'Coming soon')
        if (sign === undefined || tag === undefined) return null
        const word = document.createRange()
        word.selectNodeContents(sign)
        const text = word.getBoundingClientRect()
        const chip = tag.getBoundingClientRect()
        return {
          sideGap: chip.left - text.right,
          below: chip.top - text.bottom,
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
