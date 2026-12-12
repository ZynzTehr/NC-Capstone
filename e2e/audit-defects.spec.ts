// e2e/audit-defects.spec.ts
// Browser suite audit-defects: the rows of ticket 61, stage 3a (the five defects D1 to D5 the owner said yes to on 2026-12-08),
// in Chromium and WebKit, on the built `out/` folder under the privacy guard. Day 1 is Tue Dec 1, 2026 and the clock is fixed.
// A row whose id is in the title is that row of the ticket's "Build rows" comment.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { FOOD_DAY, heading, openAt } from './support/a11y-states.ts'
import { aboutDialog, openAbout } from './support/about-dialog.ts'
import { pressBack, pressTab } from './support/keyboard.ts'
import { entryCounter } from './support/entry-count.ts'
import { openEnter } from './support/open-enter.ts'
import { openNoteDown } from './support/note-down.ts'
import { chooseIncomeKind } from './support/typed-income.ts'
import { incomeItem, openOption, toStep } from './support/typed-guided.ts'
import { press, typeBalances, typeDana } from './support/typed-dana.ts'
import { DOCK_NAME, closeButton, dock, panel, wrenHeading } from './support/wren.ts'

test.use({ viewport: { width: 390, height: 844 } })

const JOHN =
  'bedroll moss oregano lodge bloom wildcat aviary juniper brush croquet banana goat briskly swallow drawer axle agate kernel bagel monocle kiln cookie arctic saddle local doorway sieve banana abalone elixir'
/** Dana's values with no fictional mark: a person's own numbers that equal Dana's. */
const OWN =
  'basalt acacia oregano lodge bloom bundle aviary juniper brush croquet banana curious barley oxbow bayou cradle marigold towpath'
const DAY_1 = '2026-12-01'

const linesOf = (text: string): string[] => {
  const each = text.split(' ')
  const lines: string[] = []
  for (let at = 0; at < each.length; at += 6) lines.push(each.slice(at, at + 6).join(' '))
  return lines
}
const tag = (page: Page) => page.locator('[data-fictional-tag]')
const wordBox = (page: Page) => page.getByLabel('Line 1, word 1', { exact: true })
const cardLines = (page: Page) => page.locator('[data-code-words]').locator('li')
const dockDrawn = (page: Page) => page.locator('[data-wren="dock"]')
const barControl = (page: Page) => page.locator('[data-wren="bar"]')

async function cardWords(page: Page): Promise<string[]> {
  return cardLines(page).evaluateAll((all) =>
    all.map((el) =>
      [...el.querySelectorAll('span')]
        .slice(1)
        .map((span) => span.textContent.trim())
        .join(' '),
    ),
  )
}

/** Start, then Continue my work, the words typed and read, and the picture shown: a person rebuilt from a code. */
async function rebuiltFromCode(page: Page, words: string): Promise<void> {
  await openAt(page, DAY_1)
  await press(page, 'Continue my work')
  await expect(heading(page, 'Continue my work')).toBeFocused()
  await wordBox(page).fill(linesOf(words).join('\n'))
  await press(page, 'Read my code')
  await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toBeFocused()
  await press(page, 'Show my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

async function loadDana(page: Page): Promise<void> {
  await openAt(page, DAY_1)
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

const screensNav = (page: Page) => page.getByRole('navigation', { name: 'Screens' })

// ----------------------------------------------------------------------------------------------------------------- D1

test.describe('D1 the mark of an example carried by its code', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  test("BD1-D1c a person rebuilt from John's code has John's eyebrow tag, the example note and the PRD figures", async ({
    page,
    a11y,
  }) => {
    await rebuiltFromCode(page, JOHN)
    await expect(tag(page)).toHaveCount(1)
    await expect(tag(page)).toHaveText('FICTIONAL: JOHN')
    await expect(
      page.getByText(
        'Fictional example, counted after a made-up $100 cash withdrawal with a $2 fee. This is not a fee schedule. Real fees depend on the actual card agreement.',
        { exact: true },
      ),
    ).toBeVisible()
    await expect(page.getByText('Usable total', { exact: true }).locator('..')).toContainText('$178')
    await a11y.check('picture/fictional')
  })

  test("BD1-D1d the same person's week sheet carries the stamp, and the card's words are still John's", async ({
    page,
    a11y,
  }) => {
    await rebuiltFromCode(page, JOHN)
    expect(await cardWords(page)).toEqual(linesOf(JOHN))
    await press(page, 'My week sheet')
    await expect(heading(page, 'My week sheet')).toBeVisible()
    await expect(page.getByText('FICTIONAL: JOHN', { exact: true }).first()).toBeVisible()
    a11y.notApplicable('the week sheet of an example is checked by the resume-code suite')
  })

  test('BD1-D1f a code with no mark gives no tag and no note', async ({ page, a11y }) => {
    await rebuiltFromCode(page, OWN)
    await expect(tag(page)).toHaveCount(0)
    await expect(page.getByText(/^Fictional example, counted after/)).toHaveCount(0)
    a11y.notApplicable('the picture of a person with their own figures is checked by the accessibility suite')
  })
})

// ----------------------------------------------------------------------------------------------------------------- D2

test.describe('D2 the ZIP error takes focus to the ZIP box', () => {
  test('BD2-D2b four digits and Show the ways to apply: the box has focus, is invalid and describes the error', async ({
    page,
    a11y,
  }) => {
    await openAt(page, FOOD_DAY)
    await press(page, 'Start food assistance')
    await press(page, 'California · CalFresh')
    await expect(heading(page, 'Start food assistance')).toBeVisible()
    const zip = page.getByLabel('ZIP code', { exact: true })
    await zip.pressSequentially('9440')
    await press(page, 'Show the ways to apply')
    await expect(zip).toBeFocused()
    await expect(zip).toHaveAttribute('aria-invalid', 'true')
    await expect(zip).toHaveAccessibleDescription(/Enter the 5 digits of your ZIP code\./)
    await a11y.check('food/error')
  })
})

// ----------------------------------------------------------------------------------------------------------------- D3

test.describe('D3 Ask Wren in the top bar on a phone', () => {
  test('BD3-D3a below 40em one Ask Wren button sits in the top bar after the screen tabs and no dock is drawn', async ({
    page,
    a11y,
  }) => {
    await openAt(page, DAY_1)
    const control = dock(page)
    await expect(control).toHaveCount(1)
    await expect(control).toBeVisible()
    await expect(control).toContainText('Ask Wren')
    await expect(dockDrawn(page)).toBeHidden()
    const at = (await control.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
    expect(at.width).toBeGreaterThanOrEqual(44)
    expect(at.height).toBeGreaterThanOrEqual(44)
    const h1 = (await page.locator('main h1').first().boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
    expect(at.y + at.height, 'in the top bar, above the screen').toBeLessThanOrEqual(h1.y)
    // The page order is the Tab order: the tabs, then this button, then the screen.
    const order = await page.evaluate(() => {
      const nav = document.querySelector('nav[aria-label="Screens"]')
      const button = document.querySelector('[data-wren="bar"]')
      const main = document.querySelector('main')
      if (nav === null || button === null || main === null) return null
      return {
        afterTabs: Boolean(nav.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING),
        beforeMain: Boolean(button.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING),
      }
    })
    expect(order).toEqual({ afterTabs: true, beforeMain: true })
    await a11y.check('start/wren-dock')
  })

  test('BD3-D3b it opens the panel with focus on its heading, and Escape puts focus back on it', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('BD3-D3a checks the control; the panel is checked by the wren suite')
    await openAt(page, DAY_1)
    await dock(page).click()
    await expect(panel(page)).toBeVisible()
    await expect(wrenHeading(page)).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(panel(page)).toBeHidden()
    await expect(dock(page)).toBeFocused()
  })

  test("BD3-D3c Dana's calendar at the first view: the centre of Day 5 and of Day 12 is that day's button", async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('the picture is checked by the example-people suite')
    await loadDana(page)
    await page.evaluate(() => scrollTo(0, 0))
    for (const label of ['Day 5', 'Day 12']) {
      const day = page.getByRole('button', { name: new RegExp(`^${label}`) })
      await day.scrollIntoViewIfNeeded()
      const hit = await day.evaluate((el) => {
        const box = el.getBoundingClientRect()
        const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
        return top === el || el.contains(top)
      })
      expect(hit, label).toBe(true)
    }
    // And at the top of the page, where Wren's old place was: nothing fixed is drawn over the page's corner.
    await page.evaluate(() => scrollTo(0, 0))
    const corner = await page.evaluate(() => {
      const at = document.elementFromPoint(innerWidth - 40, innerHeight - 44)
      return at?.closest('[data-wren]')?.getAttribute('data-wren') ?? null
    })
    expect(corner).toBeNull()
  })

  test("BD3-D3d at 640 by 800 at 200 percent text the centre of every day drawn is that day's button, and no 112 pixel dock exists", async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('BD3-D3a checks the control; the picture is checked by the example-people suite')
    await page.setViewportSize({ width: 640, height: 800 })
    await loadDana(page)
    await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
    await page.waitForTimeout(150)
    await expect(dockDrawn(page)).toBeHidden()
    await expect(dock(page)).toBeVisible()
    const bar = (await dock(page).boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
    expect(bar.y + bar.height, 'the control is in the top bar').toBeLessThan(400)
    await page.evaluate(() => scrollTo(0, 0))
    // At this size the picture draws its days one step further on, so the days are hit-tested wherever one is drawn, and nothing of
    // Wren is drawn over the page's corner, where the 112 pixel dock was.
    const days = page.getByRole('button', { name: /^Day \d+,/ })
    for (let each = 0; each < (await days.count()); each += 1) {
      const day = days.nth(each)
      await day.scrollIntoViewIfNeeded()
      const hit = await day.evaluate((el) => {
        const box = el.getBoundingClientRect()
        const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
        return top === el || el.contains(top)
      })
      expect(hit, `day ${each + 1}`).toBe(true)
    }
    await page.evaluate(() => scrollTo(0, 0))
    const corner = await page.evaluate(() => {
      const at = document.elementFromPoint(innerWidth - 40, innerHeight - 44)
      return at?.closest('[data-wren]')?.getAttribute('data-wren') ?? null
    })
    expect(corner).toBeNull()
  })

  test('BD3-D3e at 1280 the dock is the pill, the bar control is not drawn, and the end of Start stays clear of it', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('BD3-D3a checks the control; the wren suite checks the dock')
    await page.setViewportSize({ width: 1280, height: 800 })
    await openAt(page, DAY_1)
    await expect(dockDrawn(page)).toBeVisible()
    await expect(barControl(page)).toBeHidden()
    const pill = (await dockDrawn(page).boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
    expect(pill.width).toBeGreaterThan(pill.height)
    const print = page.getByRole('button', { name: 'Print a blank week sheet', exact: true })
    const note = page.getByText('Fill it in by hand.', { exact: true })
    // At the first view, before any scrolling, nothing of the row is under the dock either: the row stops short of it.
    await page.evaluate(() => scrollTo(0, 0))
    for (const part of [print, note]) {
      const box = (await part.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
      const near = (await dockDrawn(page).boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
      const overlap =
        box.x < near.x + near.width &&
        box.x + box.width > near.x &&
        box.y < near.y + near.height &&
        box.y + box.height > near.y
      expect(overlap, 'the last row is clear of the dock in the first view').toBe(false)
      // Clear sideways, not only by where the row happens to fall: the row's right edge is left of the dock's left edge, so the dock
      // is never over it at any scroll position, in a window of any height.
      expect(box.x + box.width, 'the row ends left of the dock').toBeLessThanOrEqual(near.x)
    }
    // At the end of the page, where a person reads the last row, nothing of it is under the dock.
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    await page.waitForTimeout(100)
    for (const part of [print, note]) {
      const box = (await part.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
      const near = (await dockDrawn(page).boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
      const overlap =
        box.x < near.x + near.width &&
        box.x + box.width > near.x &&
        box.y < near.y + near.height &&
        box.y + box.height > near.y
      expect(overlap, 'the last row is clear of the dock at the end of the page').toBe(false)
    }
    // Reached by the keyboard, the button is moved clear of the dock too.
    await print.focus()
    await pressBack(page)
    await pressTab(page)
    await expect(print).toBeFocused()
    await page.waitForTimeout(200)
    const box = (await print.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
    const near = (await dockDrawn(page).boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
    expect(
      box.x < near.x + near.width &&
        box.x + box.width > near.x &&
        box.y < near.y + near.height &&
        box.y + box.height > near.y,
    ).toBe(false)
  })

  test('BD3-D3g closing Wren with the pointer leaves the page where Wren left it, and with the keyboard shows the control', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('BD3-D3b checks the control and the panel is checked by the wren suite')
    await loadDana(page)
    await page.evaluate(() => scrollTo(0, 0))
    await dock(page).click()
    await expect(wrenHeading(page)).toBeFocused()
    // What Show me does: the page is scrolled to what Wren points at, a long way from the top bar, while the panel is open.
    await page.evaluate(() => scrollTo(0, 1500))
    const placed = await page.evaluate(() => scrollY)
    expect(placed, 'the page is scrolled well down').toBeGreaterThan(800)
    await closeButton(page).click()
    await expect(panel(page)).toBeHidden()
    await expect(dock(page)).toBeFocused()
    expect(await page.evaluate(() => scrollY), 'a pointer close keeps the page where it was').toBe(placed)
    // With the keyboard the focus is shown: the control is in view.
    await page.evaluate(() => scrollTo(0, 0))
    await dock(page).focus()
    await page.keyboard.press('Enter')
    await expect(wrenHeading(page)).toBeFocused()
    await page.evaluate(() => scrollTo(0, 1500))
    await page.keyboard.press('Escape')
    await expect(panel(page)).toBeHidden()
    await expect(dock(page)).toBeFocused()
    const at = (await dock(page).boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
    expect(at.y, 'a keyboard close brings the control into view').toBeGreaterThanOrEqual(0)
    expect(at.y + at.height).toBeLessThanOrEqual(844)
  })

  test('BD3-D3f with About open on a phone, Wren is inside the dialog and works', async ({ page, a11y }) => {
    a11y.notApplicable('ticket 58 rows AB1 to AB5 check About with Wren')
    await openAt(page, DAY_1)
    await openAbout(page)
    const inside = aboutDialog(page).getByRole('button', { name: DOCK_NAME, exact: true })
    await expect(inside).toBeVisible()
    await inside.click()
    await expect(aboutDialog(page).getByRole('dialog', { name: 'Wren', exact: true })).toBeVisible()
  })
})

// ----------------------------------------------------------------------------------------------------------------- D4

test.describe('D4 the keyboard stays clear of the open panel', () => {
  test('BD4-D4 with the panel open, Shift+Tab from its heading lands on a control that is not under the panel', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('the panel is checked by the wren suite')
    await openAt(page, DAY_1)
    await dock(page).click()
    await expect(wrenHeading(page)).toBeFocused()
    for (let back = 0; back < 3; back += 1) {
      await pressBack(page)
      await page.waitForTimeout(350)
      const read = await page.evaluate(() => {
        const active = document.activeElement
        if (active === null) return null
        const box = active.getBoundingClientRect()
        const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
        return {
          name: (active.getAttribute('aria-label') ?? active.textContent ?? '').trim().slice(0, 40),
          clear: top === active || active.contains(top),
          fits: box.height <= innerHeight * 0.3 - 16,
        }
      })
      expect(read, 'a control has focus').not.toBeNull()
      if (read !== null && read.fits) expect(read.clear, `${read.name} is not under the panel`).toBe(true)
    }
  })
})

// ----------------------------------------------------------------------------------------------------------------- D5

/** The sideways scroll in pixels: how far the page is wider than its window. */
const sideways = (page: Page): Promise<number> =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

/** The words of the screen that wrap inside the word, as a list: a word whose letters do not stay on one line. A hyphen, a
 *  slash or a middle dot is a place a browser may break at, so the word is read between them. */
async function brokenWords(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = []
    const root = document.querySelector('main')
    if (root === null) return found
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      const parent = node.parentElement
      if (parent === null || parent.getClientRects().length === 0) continue
      const text = node.textContent ?? ''
      // A web address has no place to break and breaks inside itself: it is not a word.
      if (/(?:https?:|www\.|\.(?:com|gov|org|net)\b)/.test(text)) continue
      for (const match of text.matchAll(/[^\s\-–—/·]+/g)) {
        const range = document.createRange()
        range.setStart(node, match.index)
        range.setEnd(node, match.index + match[0].length)
        // The boxes of one word are on one line unless their centres are more than half a line apart.
        const boxes = [...range.getClientRects()].filter((r) => r.width > 0)
        const first = boxes[0]
        if (
          first !== undefined &&
          boxes.some((r) => Math.abs((r.top + r.bottom) / 2 - (first.top + first.bottom) / 2) > 0.6 * first.height)
        )
          found.push(match[0])
      }
    }
    return found
  })
}

async function narrowAndLarge(page: Page): Promise<void> {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
  await page.waitForTimeout(150)
}

async function noSidewaysNoBrokenWords(page: Page, where: string): Promise<void> {
  await narrowAndLarge(page)
  expect(await sideways(page), `${where}: sideways scroll`).toBeLessThanOrEqual(0)
  expect(await brokenWords(page), `${where}: words that break inside the word`).toEqual([])
}

test.describe('D5 320 wide with 200 percent text', () => {
  test('BD5-D5a Start and Start with work held', async ({ page, a11y }) => {
    a11y.notApplicable('BD5-D5a reads boxes; the accessibility suite checks the same states at its three conditions')
    await openAt(page, DAY_1)
    await noSidewaysNoBrokenWords(page, 'Start')
    await press(page, 'Try a fictional example')
    await press(page, "Load Dana's example")
    await expect(heading(page, 'Will my money last?')).toBeFocused()
    await press(page, 'Back to start')
    await expect(heading(page, 'What do you need today?')).toBeVisible()
    await noSidewaysNoBrokenWords(page, 'Start with work held')
  })

  test('BD5-D5a the route chooser, the credit question and the credit route', async ({ page, a11y }) => {
    a11y.notApplicable('BD5-D5a reads boxes; the accessibility suite checks the same states at its three conditions')
    await openAt(page, FOOD_DAY)
    await press(page, 'Start food assistance')
    await expect(heading(page, 'Choose my assistance route')).toBeVisible()
    await noSidewaysNoBrokenWords(page, 'the route chooser')
    await openAt(page, FOOD_DAY)
    await press(page, 'Check my credit and identity')
    await noSidewaysNoBrokenWords(page, 'the credit question')
    await page.getByRole('button', { name: /^I want to see my credit report/ }).click()
    await noSidewaysNoBrokenWords(page, "the credit route's first step")
  })

  test("BD5-D5a Enter with Dana loaded, the week sheet, Alma's week sheet and the week sheet with every box ticked", async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('BD5-D5a reads boxes; the accessibility suite checks the same states at its three conditions')
    await loadDana(page)
    await screensNav(page).getByRole('button', { name: 'Enter', exact: true }).click()
    await expect(heading(page, 'Enter money and costs')).toBeVisible()
    await noSidewaysNoBrokenWords(page, 'Enter with Dana')
    await screensNav(page).getByRole('button', { name: 'Week sheet', exact: true }).click()
    await expect(heading(page, 'My week sheet')).toBeVisible()
    await noSidewaysNoBrokenWords(page, 'the week sheet')
    await page.setViewportSize({ width: 390, height: 844 })
    const ticks = page.getByRole('group', { name: 'What prints on my sheet' }).getByRole('checkbox')
    const count = await ticks.count()
    for (let at = 0; at < count; at += 1) if (!(await ticks.nth(at).isChecked())) await ticks.nth(at).check()
    await noSidewaysNoBrokenWords(page, 'the week sheet with every box ticked')
    await openAt(page, DAY_1)
    await press(page, 'Try a fictional example')
    await press(page, "Load Alma's example")
    await expect(heading(page, 'Will my money last?')).toBeFocused()
    await press(page, 'My week sheet')
    await expect(heading(page, 'My week sheet')).toBeFocused()
    await noSidewaysNoBrokenWords(page, "Alma's week sheet")
  })

  test('BD5-D5a Enter with Dana typed by hand and Enter with two incomes', async ({ page, a11y }) => {
    a11y.notApplicable('BD5-D5a reads boxes; the accessibility suite checks the same states at its three conditions')
    await openAt(page, DAY_1)
    await openEnter(page)
    await expect(heading(page, 'Enter money and costs')).toBeFocused()
    await typeDana(page, entryCounter())
    await noSidewaysNoBrokenWords(page, 'Enter with Dana typed by hand')
    await page.setViewportSize({ width: 390, height: 844 })
    await openAt(page, DAY_1)
    await openEnter(page)
    const c = entryCounter()
    await typeBalances(page, c, '550', null)
    await openNoteDown(page)
    await press(page, 'Add pay I expect')
    await press(page, 'Add pay I expect')
    const first = page.getByRole('group', { name: 'Pay I expect, 1 of 2', exact: true })
    const second = page.getByRole('group', { name: 'Pay I expect, 2 of 2', exact: true })
    await chooseIncomeKind(first, 'Pay from a job', 'Just once')
    await chooseIncomeKind(second, 'Unemployment', 'Every week')
    await noSidewaysNoBrokenWords(page, 'Enter with two incomes')
  })

  test("BD5-D5a the guided start's step 5 with two incomes", async ({ page, a11y }) => {
    a11y.notApplicable('BD5-D5a reads boxes; the accessibility suite checks the same states at its three conditions')
    await openAt(page, DAY_1)
    await press(page, 'Work on my money')
    await expect(heading(page, 'A few questions first')).toBeFocused()
    await toStep(page, 5, 'Income')
    await openOption(page, 'Pay from a job')
    await openOption(page, 'Add another income')
    await expect(incomeItem(page)).toBeVisible()
    await noSidewaysNoBrokenWords(page, 'guided step 5 with two incomes')
  })
})

test.describe('D5 headings grow with the text size', () => {
  test('BD5-D5d at 390 by 844 every heading is larger at 200 percent text than at 100, and larger than the text under it', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('BD5-D5d reads computed sizes; the accessibility suite checks the same states')
    const read = (): Promise<{ sizes: number[]; body: number; names: string[] }> =>
      page.evaluate(() => {
        const found = [...document.querySelectorAll('main h1, main h2, main h3')].filter(
          (el) => el.getClientRects().length > 0,
        )
        return {
          sizes: found.map((el) => parseFloat(getComputedStyle(el).fontSize)),
          body: parseFloat(getComputedStyle(document.body).fontSize),
          names: found.map((el) => (el.textContent ?? '').trim().slice(0, 30)),
        }
      })
    const states: Array<[string, () => Promise<void>]> = [
      ['Start', async () => {}],
      [
        'the route chooser',
        async () => {
          await openAt(page, FOOD_DAY)
          await press(page, 'Start food assistance')
          await expect(heading(page, 'Choose my assistance route')).toBeVisible()
        },
      ],
      [
        'the credit question',
        async () => {
          await openAt(page, FOOD_DAY)
          await press(page, 'Check my credit and identity')
        },
      ],
      [
        'Enter with Dana',
        async () => {
          await loadDana(page)
          await screensNav(page).getByRole('button', { name: 'Enter', exact: true }).click()
          await expect(heading(page, 'Enter money and costs')).toBeVisible()
        },
      ],
    ]
    for (const [where, go] of states) {
      await openAt(page, DAY_1)
      await go()
      await page.evaluate(() => (document.documentElement.style.fontSize = '100%'))
      const small = await read()
      await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
      await page.waitForTimeout(100)
      const large = await read()
      expect(large.sizes.length, `${where}: the same headings`).toBe(small.sizes.length)
      large.sizes.forEach((size, at) => {
        expect(size, `${where}: "${large.names[at]}" is larger at 200 percent text`).toBeGreaterThan(
          small.sizes[at] ?? 0,
        )
        // A field group's heading is set in the body's own size by design: only a heading that is larger than the text at 100 percent.
        if ((small.sizes[at] ?? 0) > small.body)
          expect(size, `${where}: "${large.names[at]}" is larger than the text under it`).toBeGreaterThan(large.body)
      })
    }
  })
})

test.describe('D5 About and limits at a phone width', () => {
  for (const width of [320, 360, 390]) {
    test(`D5f About's Close keeps its one word on one line beside the heading, at ${width} wide`, async ({
      page,
      a11y,
    }) => {
      await page.setViewportSize({ width, height: 844 })
      await openAt(page, DAY_1)
      await openAbout(page)
      const close = aboutDialog(page).getByRole('button', { name: 'Close', exact: true })
      const lines = await close.evaluate((button) => {
        const range = document.createRange()
        range.selectNodeContents(button)
        const tops = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top)))
        return tops.size
      })
      expect(lines).toBe(1)
      const box = await close.boundingBox()
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(44)
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width)
      a11y.notApplicable('About is checked by the accessibility suite; this row measures one button')
    })
  }
})
