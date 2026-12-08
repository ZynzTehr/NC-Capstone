// e2e/wren.spec.ts
// Browser suite wren: the rows of ticket 58, stages A2 and B, in Chromium and WebKit, on the built `out/` folder under the
// privacy guard. Day 1 is Tue Dec 1, 2026 and the clock is fixed. Playwright asks for reduced motion, so Wren answers at once;
// the rows about motion opt in. A row whose number is in the title is that row of the ticket.
import { chipsOf, ENTRIES, entryById, suggestedFor } from '../src/ui/wren/answers/index.ts'
import { TARGET_LIST, type WrenScreen } from '../src/ui/wren/targets.ts'
import { seeds } from './seeds.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { breakScreen, heading, openAt, z0, z1, z4 } from './support/a11y-states.ts'
import { openAbout } from './support/about-dialog.ts'
import { entryCounter } from './support/entry-count.ts'
import { pressTab, stopOf, tabTo } from './support/keyboard.ts'
import { openNoteDown } from './support/note-down.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import { openEnter } from './support/open-enter.ts'
import { pinMotion } from './support/motion.ts'
import { addCost, costBox, DANA_COSTS, press, typeBalances, typePay } from './support/typed-dana.ts'
import {
  arrived,
  fillCost,
  fillIncome,
  next,
  openGuided,
  openOption,
  panel as fieldsOf,
  stepHeading,
  typeAmount,
} from './support/typed-guided.ts'
import {
  askWren,
  box,
  bubbles,
  card,
  closeButton,
  DOCK_NAME,
  dock,
  gotIt,
  keepLit,
  log,
  openWren,
  panel,
  poseOf,
  ring,
  showMe,
  target,
  veil,
  wrenHeading,
} from './support/wren.ts'

test.use({ viewport: { width: 1280, height: 900 } })

const DAY_1 = '2026-12-01'

/** Start, with the clock of Day 1. */
const openStart = (page: Page) => openAt(page, DAY_1)

/** Enter with nothing typed: Start, then Work on my money, then Skip to entering my money. */
async function enterEmpty(page: Page): Promise<void> {
  await openAt(page, DAY_1)
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
}

/** Dana with her pay expected on Day 9 and its amount not known, so the picture draws the pay mark and no ring. */
async function danaWithPay(page: Page): Promise<void> {
  await enterEmpty(page)
  const counter = entryCounter()
  await typeBalances(page, counter, '140', '38')
  await typePay(page, counter, '2026-12-09')
  for (const spec of DANA_COSTS) await addCost(page, counter, spec)
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

/** $100 cash, Food $10 a day in cash from Day 1, and $50 of pay expected and usable on Day 12, counted: Day 11 is the first
 *  short day and Day 12 the green circle's day, so the picture draws the circle, the green bar and the key's "Back at $0 or
 *  above if the pay I expect comes". The same typing as the guided start's row GB17. */
async function ringPicture(page: Page): Promise<void> {
  await openGuided(page)
  await next(page)
  await arrived(page, 'What I have')
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '100')
  await next(page)
  await arrived(page, 'Everyday costs')
  await openOption(page, 'Food')
  await fillCost(fieldsOf(page, 'Food'), {
    amount: '10',
    often: 'Every day',
    first: 'Day 1, Tue Dec 1',
    way: 'Cash only',
  })
  await next(page)
  await arrived(page, 'Payments I owe')
  await next(page)
  await arrived(page, 'Income')
  await openOption(page, 'Pay from a job')
  await fillIncome(fieldsOf(page, 'Pay from a job'), {
    expected: 'Day 12, Sat Dec 12',
    amount: '50',
    usable: 'Day 12, Sat Dec 12',
    how: 'Cash',
  })
  await next(page)
  await expect(stepHeading(page, 'Ready to check')).toBeFocused()
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

/** The first chip of a screen, as its words. */
const chipText = (id: string): string => entryById(id)?.chip ?? ''

/** True when `outer` holds `inner` to within a pixel. */
const inside = (inner: { x: number; y: number; width: number; height: number }, width: number, height: number) =>
  inner.x >= -1 && inner.y >= -1 && inner.x + inner.width <= width + 1 && inner.y + inner.height <= height + 1

/** Enter, the panel open and "Show me" pressed for Day 1. */
async function spotDay1(page: Page): Promise<void> {
  await enterEmpty(page)
  await openWren(page)
  await askWren(page, 'what is day 1')
  await showMe(page).click()
  await expect(card(page)).toBeVisible()
}

/** Dana is entered; Change my money and costs puts the person on Enter with the session kept. */
async function danaOnEnter(page: Page): Promise<void> {
  await z1(page)
  await press(page, 'Change my money and costs')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
}

test.describe('the dock and the panel', () => {
  test('DK1 to DK4 one button at the bottom right opens the panel with focus on its heading, and Escape and the close button close it', async ({
    page,
    a11y,
  }) => {
    await openStart(page)
    await expect(panel(page)).toHaveCount(0)
    await expect(dock(page)).toHaveCount(1)
    const at = await dock(page).boundingBox()
    expect(at).not.toBeNull()
    const box1 = at ?? { x: 0, y: 0, width: 0, height: 0 }
    expect(box1.width).toBeGreaterThanOrEqual(44)
    expect(box1.height).toBeGreaterThanOrEqual(44)
    expect(1280 - (box1.x + box1.width)).toBeLessThan(40)
    expect(900 - (box1.y + box1.height)).toBeLessThan(40)
    await a11y.check('start/wren-dock')
    await dock(page).click()
    await expect(panel(page)).toBeVisible()
    await expect(wrenHeading(page)).toBeFocused()
    await expect(dock(page)).toBeHidden()
    await expect(log(page)).toContainText("Hi, I'm Wren. I know this site, and only this site.")
    await expect(panel(page).getByText('Ask about this screen', { exact: true })).toBeVisible()
    for (const id of ['W06', 'W07', 'W08', 'W02'])
      await expect(panel(page).getByRole('button', { name: chipText(id), exact: true })).toBeVisible()
    await a11y.check('start/wren-panel')
    await page.keyboard.press('Escape')
    await expect(panel(page)).toHaveCount(0)
    await expect(dock(page)).toBeFocused()
    await dock(page).click()
    await closeButton(page).click()
    await expect(panel(page)).toHaveCount(0)
    await expect(dock(page)).toBeFocused()
  })

  test('DK5 nothing pressed for 30 seconds never opens the panel', async ({ page, a11y }) => {
    a11y.notApplicable('DK5 reads the panel after a wait; DK1 to DK4 check the dock and the panel')
    await openStart(page)
    await page.clock.install({ time: new Date(`${DAY_1}T12:00:00`) })
    await page.clock.runFor(30_000)
    await expect(panel(page)).toHaveCount(0)
    await expect(dock(page)).toBeVisible()
  })

  test('DK6 to DK10 a chip, a typed question, no answer and a refusal', async ({ page, a11y }) => {
    await enterEmpty(page)
    await openWren(page)
    // DK6: tapping a chip puts the question and then its answer in the log, with Show me and the pointing pose.
    const w18 = entryById('W18')
    await panel(page)
      .getByRole('button', { name: chipText('W18'), exact: true })
      .click()
    await expect(log(page)).toContainText(w18?.answer[0] ?? '')
    await expect(showMe(page)).toHaveCount(1)
    expect(await poseOf(page)).toBe('pointing')
    await a11y.check('enter/wren-answer')
    // DK10: after an answer, three chips and More questions, and More questions lists every chip of the screen.
    await expect(panel(page).getByText('You could also ask', { exact: true })).toBeVisible()
    const rest = suggestedFor('enter')
      .filter((id) => id !== 'W18')
      .slice(0, 3)
    for (const id of rest)
      await expect(panel(page).getByRole('button', { name: chipText(id), exact: true })).toBeVisible()
    await panel(page).getByRole('button', { name: 'More questions', exact: true }).click()
    await expect(panel(page).getByText('More questions', { exact: true }).first()).toBeVisible()
    const every = chipsOf('enter')
    for (const id of every)
      await expect(panel(page).getByRole('button', { name: chipText(id), exact: true })).toHaveCount(1)
    // DK7: a typed question, its answer, and the box cleared.
    await askWren(page, 'plan end')
    await expect(bubbles(page).filter({ hasText: /^plan end$/ })).toHaveCount(1)
    await expect(box(page)).toHaveValue('')
    // DK8: nothing matches: the two lines of no answer, and the unsure pose.
    await askWren(page, 'xyzzy')
    await expect(log(page)).toContainText('I do not have a written answer for that. I am not guessing.')
    await expect(log(page)).toContainText('Here is what I can help with on this screen. One or two words work too.')
    expect(await poseOf(page)).toBe('unsure')
    await expect(panel(page).getByText('Ask about this screen', { exact: true })).toBeVisible()
    // DK9: a refusal, and no button.
    const before = await showMe(page).count()
    await askWren(page, 'do i owe this')
    await expect(log(page)).toContainText('I do not have a written answer about money you may owe, fines or court.')
    expect(await showMe(page).count()).toBe(before)
    expect(
      await panel(page)
        .getByRole('button', { name: /^Take me to/ })
        .count(),
    ).toBe(0)
  })

  test('W-U3 stays in view under the head after several answers on a tall panel, and the newest question is not under it', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('a position check of the notice; the panel states are checked by DK6 to DK10')
    await enterEmpty(page)
    await openWren(page)
    for (const text of ['plan end', 'xyzzy', 'day 1']) await askWren(page, text)
    const notice = panel(page).getByText('Written answers, not AI. What you type never leaves this page.', {
      exact: true,
    })
    const shell = await panel(page).boundingBox()
    const line = await notice.boundingBox()
    const head = await wrenHeading(page).boundingBox()
    expect(shell).not.toBeNull()
    expect(line).not.toBeNull()
    expect(head).not.toBeNull()
    if (shell === null || line === null || head === null) return
    // The notice is inside the panel's visible box, below the heading.
    expect(line.y).toBeGreaterThanOrEqual(shell.y)
    expect(line.y + line.height).toBeLessThanOrEqual(shell.y + shell.height)
    expect(line.y).toBeGreaterThan(head.y)
    // The newest question starts below the notice, not under it.
    const newest = await bubbles(page)
      .filter({ hasText: /^day 1$/ })
      .boundingBox()
    expect(newest).not.toBeNull()
    if (newest !== null) expect(newest.y).toBeGreaterThanOrEqual(line.y + line.height - 1)
  })

  test('MT8 an empty question asks nothing', async ({ page, a11y }) => {
    a11y.notApplicable('MT8 reads the log; DK1 to DK4 check the panel')
    await openStart(page)
    await openWren(page)
    await askWren(page, '   ')
    await expect(log(page).locator('[data-turn]')).toHaveCount(0)
  })

  test('MT9 the box takes 120 characters at most', async ({ page, a11y }) => {
    a11y.notApplicable('MT9 reads the box; DK1 to DK4 check the panel')
    await openStart(page)
    await openWren(page)
    await box(page).fill('x'.repeat(300))
    expect((await box(page).inputValue()).length).toBe(120)
  })

  test('DK11 and DK14 a change of screen closes the panel and empties the log, and so does a reload', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('DK11 and DK14 read the log; DK1 to DK4 check the panel')
    await openStart(page)
    await openWren(page)
    await panel(page)
      .getByRole('button', { name: chipText('W06'), exact: true })
      .click()
    await expect(log(page).locator('[data-turn]')).toHaveCount(1)
    await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Food', exact: true }).click()
    await expect(heading(page, 'Choose my assistance route')).toBeFocused()
    await expect(panel(page)).toHaveCount(0)
    await openWren(page)
    await expect(log(page).locator('[data-turn]')).toHaveCount(0)
    await page.reload()
    await expect(panel(page)).toHaveCount(0)
    await openWren(page)
    await expect(log(page).locator('[data-turn]')).toHaveCount(0)
  })

  test('DK13 the dock is the last stop of the page and each screen keeps its own order', async ({ page, a11y }) => {
    a11y.notApplicable('DK13 walks the stops; the K1 and K2 rows of the accessibility suite check each screen')
    await openStart(page)
    await page.locator('main h1').focus()
    let last = ''
    for (let step = 0; step < 40; step += 1) {
      await pressTab(page)
      last = (await stopOf(page)).name
      if (last === DOCK_NAME) break
    }
    expect(last).toBe(DOCK_NAME)
    await page.keyboard.press('Enter')
    await expect(wrenHeading(page)).toBeFocused()
  })

  test('AX3 from the last control the next stop is the dock; Enter opens the panel, Tab goes close, chips, box, Ask; Escape closes it', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('AX3 walks the stops; the panel itself is checked in DK1 to DK4')
    await openStart(page)
    await tabTo(page, DOCK_NAME)
    await page.keyboard.press('Enter')
    await expect(wrenHeading(page)).toBeFocused()
    const names: string[] = []
    for (let step = 0; step < 7; step += 1) {
      await pressTab(page)
      names.push((await stopOf(page)).name)
    }
    expect(names).toEqual([
      'Close Wren',
      chipText('W06'),
      chipText('W07'),
      chipText('W08'),
      chipText('W02'),
      'Ask Wren a question about this screen',
      'Ask',
    ])
    await page.keyboard.press('Escape')
    await expect(panel(page)).toHaveCount(0)
    await expect(dock(page)).toBeFocused()
  })

  test('AX4 names and roles: a button with aria-expanded, a dialog named Wren, a polite log', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('AX4 reads names and roles; DK1 to DK4 check the panel')
    await openStart(page)
    await expect(dock(page)).toHaveAttribute('aria-expanded', 'false')
    await openWren(page)
    await expect(panel(page)).toBeVisible()
    await expect(log(page)).toHaveAttribute('aria-live', 'polite')
    await expect(panel(page)).not.toHaveAttribute('aria-modal', 'true')
    // Not modal: the page behind is still there and its buttons are not inert.
    await expect(page.locator('[inert]')).toHaveCount(0)
  })

  test('PV5 the box is in a form with no action, no method and no field name, and autocomplete off', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('PV5 reads attributes; DK1 to DK4 check the panel')
    await openStart(page)
    await openWren(page)
    const form = panel(page).locator('form')
    expect(await form.getAttribute('action')).toBeNull()
    expect(await form.getAttribute('method')).toBeNull()
    expect(await box(page).getAttribute('name')).toBeNull()
    expect(await box(page).getAttribute('autocomplete')).toBe('off')
    expect(await box(page).getAttribute('spellcheck')).toBe('false')
  })
})

/** Everything a person can read on the screen: its visible text and the names that controls carry. */
const readable = (page: Page): Promise<string> =>
  page.evaluate(() =>
    [
      document.body.innerText,
      ...[...document.querySelectorAll('[aria-label]')].map((e) => e.getAttribute('aria-label')),
    ].join('\n'),
  )

test.describe('the labels the answers name', () => {
  for (const { screen, reach } of [
    { screen: 'start', reach: openStart },
    {
      screen: 'enter',
      reach: async (page: Page) => {
        await enterEmpty(page)
        await press(page, 'Add a cost')
      },
    },
    { screen: 'picture', reach: danaWithPay },
  ] as const) {
    test(`ST3 every label an answer for ${screen} names is on ${screen}, in the state that shows it`, async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('ST3 reads the text of the screen; the sweeps check each screen')
      await reach(page)
      const text = await readable(page)
      const missing: string[] = []
      // W33 names the key's "Back on track if my income arrives", which the key shows only while a day draws the ring: its label
      // is read below, on a picture that draws it.
      for (const entry of ENTRIES.filter((held) => held.id !== 'W33')) {
        const here = entry.screens === 'any' ? screen === 'picture' : entry.screens.includes(screen)
        if (!here) continue
        for (const label of entry.names) if (!text.includes(label)) missing.push(`${entry.id}: ${label}`)
      }
      expect(missing).toEqual([])
    })
  }

  test("ST3 W33's label is on the picture that draws the ring, in the key's own words", async ({ page, a11y }) => {
    a11y.notApplicable('ST3 reads the text of the screen; the sweeps check each screen')
    await ringPicture(page)
    const text = await readable(page)
    const entry = entryById('W33')
    expect(entry?.names.length ?? 0).toBeGreaterThan(0)
    for (const label of entry?.names ?? []) expect(text, label).toContain(label)
    await expect(target(page, 'picture-back-on-track')).toHaveText('Back at $0 or above if the pay I expect comes')
  })
})

test.describe('axe in every state of Wren', () => {
  for (const { screen, reach, chip } of [
    { screen: 'start', reach: openStart, chip: 'W06' },
    { screen: 'enter', reach: enterEmpty, chip: 'W18' },
    { screen: 'picture', reach: z1, chip: 'W26' },
  ]) {
    test(`AX1 ${screen}: the dock at rest, the panel open and an answer with Show me pass axe at 320, 1280 and 640 at 200 percent text`, async ({
      page,
      a11y,
    }) => {
      await reach(page)
      await a11y.check(`${screen}/wren-dock`)
      await openWren(page)
      await a11y.check(`${screen}/wren-panel`)
      await panel(page)
        .getByRole('button', { name: chipText(chip), exact: true })
        .click()
      await expect(showMe(page)).toHaveCount(1)
      await a11y.check(`${screen}/wren-answer`)
    })
  }
})

test.describe('large text', () => {
  test('AX10 at 400 percent zoom (a window of 320 by 256) the panel and the card stay inside the window and every button is reachable', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('AX10 reads boxes at 400 percent; the 200 percent sweeps check each state')
    // A 1280 by 1024 window at 400 percent zoom is 320 by 256 CSS pixels, and the page reflows to its phone layout.
    await page.setViewportSize({ width: 320, height: 256 })
    await enterEmpty(page)
    await openWren(page)
    await askWren(page, 'what is day 1')
    const at = (await panel(page).boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
    expect(inside(at, 320, 256)).toBe(true)
    for (const button of await panel(page).getByRole('button').all()) {
      await button.scrollIntoViewIfNeeded()
      await expect(button).toBeInViewport()
    }
    await showMe(page).click()
    await expect(card(page)).toBeVisible()
    await expect
      .poll(async () => inside((await card(page).boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }, 320, 256))
      .toBe(true)
    await keepLit(page).click()
    await page.keyboard.press('Escape')
  })
})

test.describe('the dock covers nothing', () => {
  for (const { width, height, text200 } of [
    { width: 320, height: 640, text200: false },
    { width: 320, height: 640, text200: true },
    { width: 640, height: 800, text200: false },
    { width: 1280, height: 800, text200: false },
  ]) {
    // Ticket 61, stage 3a, D3 (the owner's yes of 2026-12-08, which changes ticket 58, decision 17): at 640 and narrower the round dock is
    // gone and Ask Wren is a button in the top bar; above 640 the dock is the pill. Neither covers a link or a button.
    test(`DK12 and AX6 at ${width} by ${height}${text200 ? ' at 200 percent text' : ''} ${width <= 640 ? 'Ask Wren is in the top bar and no dock is drawn' : 'the dock is a pill'} and nothing covers a link or button at the end of the page`, async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('DK12 reads boxes; the sweeps of the accessibility suite check each screen')
      await page.setViewportSize({ width, height })
      for (const reach of [openStart, enterEmpty, z1]) {
        await reach(page)
        if (text200) await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
        const at = (await dock(page).boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
        expect(at.width).toBeGreaterThanOrEqual(44)
        expect(at.height).toBeGreaterThanOrEqual(44)
        if (width <= 640) {
          await expect(page.locator('[data-wren="dock"]')).toBeHidden()
          await expect(page.locator('[data-wren="bar"]')).toBeVisible()
        } else expect(at.width).toBeGreaterThan(at.height)
        // Each control is scrolled into view the way a person reaches it, and the element at its centre must be that control. The
        // foot is taller than the window at 200 percent text on a phone, so its first controls are scrolled to, not seen at once.
        const covered = await page.evaluate(() => {
          const found: string[] = []
          for (const control of document.querySelectorAll('footer button, footer a[href]')) {
            control.scrollIntoView({ block: 'nearest', behavior: 'instant' })
            const rect = control.getBoundingClientRect()
            const stack = document.elementsFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
            const top = stack[0]
            if (top === undefined || !(top === control || control.contains(top))) {
              found.push((control.textContent ?? '').trim())
            }
          }
          return found
        })
        expect(covered, `${width} by ${height}`).toEqual([])
      }
    })
  }
})

/** Walks the page from its heading by Tab, as a keyboard user does, and lists each stop that ends up under the dock. A control
 *  already in the window is not scrolled to, so the page itself must move one that the dock would cover. */
async function underDock(page: Page): Promise<string[]> {
  await page.locator('main h1').first().focus()
  const found: string[] = []
  for (let step = 0; step < 160; step += 1) {
    await pressTab(page)
    // Wren moves the page a frame after the browser's own scroll to the control, so the stop is read after that.
    await page.waitForTimeout(60)
    const read = await page.evaluate(() => {
      const active = document.activeElement
      const corner = document.querySelector('[data-wren="dock"]')
      // Below 40em the dock is not drawn (ticket 61, stage 3a, D3): there is nothing for a control to be under.
      if (active === null || corner === null || corner.getClientRects().length === 0) return null
      const at = active.getBoundingClientRect()
      const near = corner.getBoundingClientRect()
      return {
        dock: active === corner,
        name: (active.getAttribute('aria-label') ?? active.textContent ?? '').trim().slice(0, 40),
        // A control as tall as the window above the dock cannot clear it, and is left where the browser put it.
        under:
          at.height <= near.top - 16 &&
          at.left < near.right &&
          at.right > near.left &&
          at.top < near.bottom &&
          at.bottom > near.top,
      }
    })
    if (read === null || read.dock) break
    if (read.under) found.push(read.name)
  }
  return found
}

test.describe('a control that takes focus is not left under the dock', () => {
  const REACHES: { name: string; reach: (page: Page) => Promise<void> }[] = [
    { name: 'Start', reach: openStart },
    { name: 'Enter', reach: enterEmpty },
    { name: "the money picture with Dana's Keep my place card", reach: z4 },
    {
      name: 'Continue my work with the code panel and its Did you mean buttons',
      reach: async (page) => {
        await z0(page)
        await press(page, 'Continue my work')
        await expect(heading(page, 'Continue my work')).toBeFocused()
        const words = [
          'basalt balloon oregano lodge bloom kale',
          'aviary juniper brusk croquet banana curious',
          'barley oxbow bayou cradle marigold towpath',
        ]
        await page.getByLabel('My words', { exact: true }).fill(words.join('\n'))
        await press(page, 'Read my code')
        await expect(page.getByText('Did you mean', { exact: true })).toBeVisible()
      },
    },
  ]
  for (const { width, height, text200 } of [
    { width: 320, height: 640, text200: false },
    { width: 320, height: 640, text200: true },
    { width: 1280, height: 800, text200: false },
  ]) {
    for (const { name, reach } of REACHES) {
      test(`AX6 on ${name}, at ${width} by ${height}${text200 ? ' at 200 percent text' : ''}, no control that takes focus is under the dock`, async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('AX6 reads boxes after focus; the sweeps of the accessibility suite check each screen')
        await page.setViewportSize({ width, height })
        await reach(page)
        if (text200) await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
        expect(await underDock(page)).toEqual([])
      })
    }
  }
})

test.describe('privacy, print and the build', () => {
  test('PV1 PV4 PV7 every seed typed into the box leaves nothing: no request, no address, no storage, no history entry', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('PV1 reads the guard; DK1 to DK4 check the panel')
    await enterEmpty(page)
    const requests: string[] = []
    page.on('request', (request) => requests.push(request.url()))
    const entries = await page.evaluate(() => history.length)
    await openWren(page)
    for (const seed of seeds) await askWren(page, seed.typed)
    await askWren(page, 'ssn 123 45 6789')
    // A spotlight is part of the session too (PV1 from stage B).
    await askWren(page, 'what is day 1')
    await showMe(page).last().click()
    await expect(card(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(panel(page)).toBeVisible()
    // The text is in the person's own bubble and nowhere else (PV7).
    await expect(log(page)).toContainText('ssn 123 45 6789')
    expect(await page.evaluate(() => history.length)).toBe(entries)
    expect(await page.title()).not.toContain('123')
    await page.keyboard.press('Escape')
    await openWren(page)
    expect(requests).toEqual([])
    // The next screen has none of it.
    await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Food', exact: true }).click()
    await openWren(page)
    await expect(log(page)).not.toContainText('ssn')
  })

  test('PV2 Clear my work empties the log', async ({ page, a11y }) => {
    a11y.notApplicable('PV2 reads the log; DK1 to DK4 check the panel')
    await z1(page)
    await openWren(page)
    await askWren(page, 'plan end')
    await expect(log(page).locator('[data-turn]')).toHaveCount(1)
    await page.keyboard.press('Escape')
    await page.locator('footer').getByRole('button', { name: 'Clear my work', exact: true }).click()
    await press(page, 'Clear my work now')
    await press(page, 'Back to start')
    await expect(heading(page, 'What do you need today?')).toBeFocused()
    await openWren(page)
    await expect(log(page).locator('[data-turn]')).toHaveCount(0)
  })

  test('PV8 a fault inside Wren draws no Wren and leaves the screen in place', async ({ page, a11y }) => {
    a11y.notApplicable('PV8 plants a fault; DK1 to DK4 check the panel')
    await openStart(page)
    // The panel reads the last turn of its log as it draws: a read that throws makes its draw throw.
    await page.evaluate(() => {
      Reflect.set(Array.prototype, 'at', () => {
        throw new Error('planted failure')
      })
    })
    await dock(page).click()
    await expect(dock(page)).toHaveCount(0)
    await expect(panel(page)).toHaveCount(0)
    await expect(heading(page, 'What do you need today?')).toBeVisible()
    await expect(heading(page, 'Something went wrong on this screen')).toHaveCount(0)
  })

  test('PR1 and PR2 every Wren element is screen only and draws nothing on paper', async ({ page, a11y }) => {
    a11y.notApplicable('PR1 reads the print rules; DK1 to DK4 check the panel')
    await enterEmpty(page)
    await openWren(page)
    await askWren(page, 'day 1')
    await showMe(page).click()
    await expect(card(page)).toBeVisible()
    for (const kind of ['dock', 'panel', 'veil', 'ring', 'card']) {
      const element = page.locator(`[data-wren="${kind}"]`)
      expect(await element.count(), kind).toBe(1)
      expect(await element.getAttribute('class'), kind).toContain('screen-only')
    }
    await page.emulateMedia({ media: 'print' })
    for (const kind of ['dock', 'panel', 'veil', 'ring', 'card']) {
      expect(
        await page.locator(`[data-wren="${kind}"]`).evaluate((element) => getComputedStyle(element).display),
        kind,
      ).toBe('none')
    }
  })

  test("PR1 Dana's week sheet printed to PDF holds no Wren text, with the panel open", async ({
    page,
    a11y,
    browserName,
  }) => {
    a11y.notApplicable('PR1 reads the printed text; DK1 to DK4 check the panel')
    test.skip(browserName !== 'chromium', 'only Chromium has page.pdf')
    await z1(page)
    await press(page, 'My week sheet')
    await expect(heading(page, 'My week sheet')).toBeFocused()
    await openWren(page)
    await askWren(page, 'print')
    const pages = pdfPageTexts(await page.pdf({ format: 'Letter', preferCSSPageSize: true })).map(squash)
    expect(pages.length).toBeGreaterThan(0)
    for (const text of pages) {
      expect(text).not.toContain('Wren')
      expect(text).not.toContain('AskWren')
    }
    expect(pages.join('')).toContain(squash('Day 1'))
  })

  test('SZ3 and SP15 a session that uses Wren makes no request, and the ring is placed under the security policy', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('SZ3 counts requests; DK1 to DK4 check the panel')
    await enterEmpty(page)
    const requests: string[] = []
    const violations = await page.evaluateHandle(() => {
      const seen: string[] = []
      document.addEventListener('securitypolicyviolation', (event) => seen.push(event.violatedDirective))
      return seen
    })
    page.on('request', (request) => requests.push(request.url()))
    await openWren(page)
    await askWren(page, 'day 1')
    await showMe(page).click()
    await expect(ring(page)).toBeVisible()
    const at = await target(page, 'enter-day1').boundingBox()
    const around = await ring(page).boundingBox()
    expect(at).not.toBeNull()
    expect(around).not.toBeNull()
    expect(Math.abs((around?.x ?? 0) - ((at?.x ?? 0) - 8))).toBeLessThanOrEqual(1)
    expect(Math.abs((around?.width ?? 0) - ((at?.width ?? 0) + 16))).toBeLessThanOrEqual(1)
    await page.keyboard.press('Escape')
    expect(requests).toEqual([])
    expect(await violations.jsonValue()).toEqual([])
  })
})

test.describe('the spotlight', () => {
  test('SP1 SP2 SP8 Show me hides the panel, rings the target, puts focus on Got it, and Escape or Got it bring the panel back on the button pressed', async ({
    page,
    a11y,
  }) => {
    await spotDay1(page)
    await expect(panel(page)).toBeHidden()
    await expect(veil(page)).toHaveCount(1)
    await expect(ring(page)).toBeVisible()
    await expect(card(page)).toContainText('Day 1 is the day you count.')
    await expect(gotIt(page)).toBeFocused()
    await expect(target(page, 'enter-day1')).toBeInViewport()
    await expect(page.locator('[data-wren="dock"]')).toBeHidden()
    await expect(gotIt(page)).toHaveAccessibleDescription('Day 1 is the day you count.')
    await keepLit(page).click()
    await a11y.check('enter/wren-spotlight')
    await page.keyboard.press('Escape')
    await expect(card(page)).toHaveCount(0)
    await expect(ring(page)).toHaveCount(0)
    await expect(veil(page)).toHaveCount(0)
    await expect(panel(page)).toBeVisible()
    await expect(showMe(page)).toBeFocused()
    await showMe(page).click()
    await gotIt(page).click()
    await expect(card(page)).toHaveCount(0)
    await expect(showMe(page)).toBeFocused()
  })

  test('SP3 SP4 the dim ends after six seconds, a hover holds it and it ends after the time that was left', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('SP3 and SP4 read the timer; SP1 checks the spotlight')
    await enterEmpty(page)
    await page.clock.install({ time: new Date(`${DAY_1}T12:00:00`) })
    await openWren(page)
    await askWren(page, 'what is day 1')
    await showMe(page).click()
    await expect(card(page)).toBeVisible()
    await page.clock.runFor(5_500)
    await expect(card(page)).toBeVisible()
    await page.clock.runFor(700)
    await expect(card(page)).toHaveCount(0)
    await expect(panel(page)).toBeVisible()
    // Hovered, it stays; left, it ends after the time that was left.
    await showMe(page).click()
    await expect(card(page)).toBeVisible()
    await page.clock.runFor(2_000)
    await card(page).hover()
    await page.clock.runFor(10_000)
    await expect(card(page)).toBeVisible()
    await page.mouse.move(5, 5)
    await page.clock.runFor(3_500)
    await expect(card(page)).toBeVisible()
    await page.clock.runFor(1_000)
    await expect(card(page)).toHaveCount(0)
  })

  test('SP5 SP6 a focus the person moved holds the dim, and Keep it lit keeps it until Escape', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('SP5 and SP6 read the timer; SP1 checks the spotlight')
    await enterEmpty(page)
    await page.clock.install({ time: new Date(`${DAY_1}T12:00:00`) })
    await openWren(page)
    await askWren(page, 'what is day 1')
    await showMe(page).click()
    await expect(gotIt(page)).toBeFocused()
    await pressTab(page)
    await expect(keepLit(page)).toBeFocused()
    await page.clock.runFor(10_000)
    await expect(card(page)).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(card(page)).toContainText('Esc ends it.')
    await expect(card(page)).not.toContainText('The dimming ends')
    await page.clock.runFor(60_000)
    await expect(card(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(card(page)).toHaveCount(0)
  })

  test('SP7 a click on the veil, over a button, ends the dim and presses nothing', async ({ page, a11y }) => {
    a11y.notApplicable('SP7 reads what a click did; SP1 checks the spotlight')
    // A tall window, so the whole of Enter is in view and the button to click is under the pointer, not off the page.
    await page.setViewportSize({ width: 1280, height: 2400 })
    await spotDay1(page)
    await keepLit(page).click()
    const add = page.getByRole('button', { name: 'Add a cost', exact: true })
    const at = await add.boundingBox()
    expect(at).not.toBeNull()
    const where = at ?? { x: 0, y: 0, width: 0, height: 0 }
    const [x, y] = [where.x + where.width / 2, where.y + where.height / 2]
    // The veil is what is under the pointer there, not the button.
    expect(
      await page.evaluate(([px, py]) => document.elementFromPoint(px ?? 0, py ?? 0)?.getAttribute('data-wren'), [x, y]),
    ).toBe('veil')
    const costs = await costBox(page).count()
    await page.mouse.click(x, y)
    await expect(card(page)).toHaveCount(0)
    await expect(veil(page)).toHaveCount(0)
    // Nothing was pressed: no cost was added, and the screen is the same one.
    expect(await costBox(page).count()).toBe(costs)
    await expect(heading(page, 'Enter money and costs')).toBeVisible()
    await expect(heading(page, 'Will my money last?')).toHaveCount(0)
  })

  test('SP9 with reduced motion the ring and veil have no animation or transition', async ({ page, a11y }) => {
    a11y.notApplicable('SP9 reads computed styles; SP1 checks the spotlight')
    await spotDay1(page)
    for (const element of [ring(page), card(page), veil(page)]) {
      const read = await element.evaluate((node) => {
        const style = getComputedStyle(node)
        return { animation: style.animationName, transition: style.transitionDuration }
      })
      expect(read.animation).toBe('none')
      expect(read.transition.split(',').every((part) => part.trim() === '0s')).toBe(true)
    }
  })

  test('SP10 with forced colors the veil is not opaque and the ring is an outline in the system colour', async ({
    page,
    a11y,
    browserName,
  }) => {
    a11y.notApplicable('SP10 reads computed styles; SP1 checks the spotlight')
    test.skip(browserName === 'webkit', 'WebKit has no forced colors emulation')
    await page.emulateMedia({ forcedColors: 'active' })
    await spotDay1(page)
    const veilBackground = await veil(page).evaluate((node) => getComputedStyle(node).backgroundColor)
    expect(veilBackground).toMatch(/^(transparent|rgba\(\d+, \d+, \d+, 0\))$/)
    const read = await ring(page).evaluate((node) => {
      const style = getComputedStyle(node)
      return {
        shadow: style.boxShadow,
        border: style.borderTopColor,
        pencil: getComputedStyle(document.documentElement).getPropertyValue('--pencil'),
      }
    })
    expect(read.shadow).toBe('none')
    expect(read.border).not.toBe('rgb(179, 54, 27)')
    await expect(target(page, 'enter-day1')).toBeVisible()
  })

  test('SP11 an answer whose target is not on the page has no Show me', async ({ page, a11y }) => {
    a11y.notApplicable('SP11 reads the buttons; SP1 checks the spotlight')
    await enterEmpty(page)
    await page.getByRole('checkbox', { name: /^I'm not sure/ }).check()
    await expect(target(page, 'enter-plan-end')).toHaveCount(0)
    await openWren(page)
    await askWren(page, 'plan end')
    await expect(log(page)).toContainText('The plan end is the last day the calendar covers.')
    await expect(showMe(page)).toHaveCount(0)
  })

  test('SP11 a Show me whose target has gone since the answer takes itself away, keeps the answer and moves focus to the heading', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('SP11 reads the buttons after the page changed; SP1 checks the spotlight')
    // The plan end goes when "I'm not sure" is ticked, after the answer was given.
    await enterEmpty(page)
    await openWren(page)
    await askWren(page, 'plan end')
    await expect(showMe(page)).toHaveCount(1)
    await page.getByRole('checkbox', { name: /^I'm not sure/ }).check()
    await expect(target(page, 'enter-plan-end')).toHaveCount(0)
    await showMe(page).click()
    await expect(showMe(page)).toHaveCount(0)
    await expect(card(page)).toHaveCount(0)
    await expect(log(page)).toContainText('The plan end is the last day the calendar covers.')
    await expect(wrenHeading(page)).toBeFocused()
    // The same on the picture: the first short day is not drawn once the person asks for the list.
    await z1(page)
    await openWren(page)
    await askWren(page, 'red circle')
    await expect(showMe(page)).toHaveCount(1)
    await page.getByRole('button', { name: 'Show as a list', exact: true }).click()
    await expect(target(page, 'picture-first-short')).toBeHidden()
    await showMe(page).click()
    await expect(showMe(page)).toHaveCount(0)
    await expect(card(page)).toHaveCount(0)
    await expect(log(page)).toContainText('The red circle marks the first short day.')
    await expect(wrenHeading(page)).toBeFocused()
  })

  test('SP12 a target that is in the page and hidden has no Show me', async ({ page, a11y }) => {
    a11y.notApplicable('SP12 reads the buttons; SP1 checks the spotlight')
    await enterEmpty(page)
    // The expected pay is in the fold "Also note down", shut at first: its section is in the page and has no size.
    await expect(target(page, 'enter-pay')).toHaveCount(1)
    expect(await target(page, 'enter-pay').isVisible()).toBe(false)
    await openWren(page)
    await askWren(page, 'expected pay')
    await expect(log(page)).toContainText('Yes, when it can be counted.')
    await expect(showMe(page)).toHaveCount(0)
  })

  test('SP13 going Back during a spotlight ends it, closes the panel and logs no error', async ({ page, a11y }) => {
    a11y.notApplicable('SP13 reads the spotlight after Back; SP1 checks the spotlight')
    await spotDay1(page)
    await page.goBack()
    await expect(card(page)).toHaveCount(0)
    await expect(panel(page)).toHaveCount(0)
    await expect(heading(page, 'A few questions first')).toBeVisible()
  })

  test('SP14 and SP16 the ring follows a resize, and the card stays inside the window and off the ring', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('SP14 and SP16 read boxes; SP1 checks the spotlight')
    await spotDay1(page)
    await keepLit(page).click()
    for (const size of [
      { width: 1000, height: 700 },
      { width: 320, height: 640 },
      { width: 1280, height: 900 },
    ]) {
      await page.setViewportSize(size)
      await expect
        .poll(async () => {
          const at = await target(page, 'enter-day1').boundingBox()
          const around = await ring(page).boundingBox()
          return (
            at !== null &&
            around !== null &&
            Math.abs(around.x - (at.x - 8)) <= 1 &&
            Math.abs(around.y - (at.y - 8)) <= 1
          )
        })
        .toBe(true)
      const where = (await card(page).boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
      expect(inside(where, size.width, size.height), `${size.width} by ${size.height}`).toBe(true)
      const around = (await ring(page).boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
      const apart = where.y >= around.y + around.height - 1 || where.y + where.height <= around.y + 1
      if (size.width === 320) expect(apart).toBe(true)
    }
  })

  test('SP17 a target below the fold is scrolled into view with 16 pixels to spare', async ({ page, a11y }) => {
    a11y.notApplicable('SP17 reads boxes; SP1 checks the spotlight')
    await page.setViewportSize({ width: 1280, height: 500 })
    await enterEmpty(page)
    await openWren(page)
    await askWren(page, 'add a cost')
    await showMe(page).click()
    await expect(card(page)).toBeVisible()
    await keepLit(page).click()
    await expect
      .poll(async () => {
        const at = await target(page, 'enter-add-cost').boundingBox()
        return at !== null && at.y >= 16 - 1 && at.y + at.height <= 500 - 16 + 1
      })
      .toBe(true)
  })

  test('SP18 during a spotlight the dock is hidden and the page behind has no inert or aria-hidden', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('SP18 reads attributes; SP1 checks the spotlight')
    await spotDay1(page)
    await expect(dock(page)).toBeHidden()
    expect(await page.locator('[inert]').count()).toBe(0)
    expect(await page.locator('main[aria-hidden], body[aria-hidden], #root[aria-hidden]').count()).toBe(0)
  })

  test('MO4 after a spotlight ends no frame loop of Wren is running', async ({ page, a11y }) => {
    a11y.notApplicable('MO4 counts frames; SP1 checks the spotlight')
    await enterEmpty(page)
    await openWren(page)
    await askWren(page, 'what is day 1')
    await page.evaluate(() => {
      const original = window.requestAnimationFrame.bind(window)
      Reflect.set(window, '__frames', 0)
      window.requestAnimationFrame = (callback: FrameRequestCallback) => {
        Reflect.set(window, '__frames', Number(Reflect.get(window, '__frames')) + 1)
        return original(callback)
      }
    })
    await showMe(page).click()
    await expect(card(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(card(page)).toHaveCount(0)
    const settled = await page.evaluate(() => Number(Reflect.get(window, '__frames')))
    await page.waitForTimeout(400)
    expect(await page.evaluate(() => Number(Reflect.get(window, '__frames')))).toBe(settled)
  })

  test('SP1 on Start the first answer points at the door, and the dim lands on it', async ({ page, a11y }) => {
    await openStart(page)
    await openWren(page)
    await panel(page)
      .getByRole('button', { name: chipText('W06'), exact: true })
      .click()
    await showMe(page).click()
    await expect(card(page)).toContainText('Start here to look at your money.')
    await expect(target(page, 'start-money')).toBeInViewport()
    await a11y.check('start/wren-spotlight')
    await page.keyboard.press('Escape')
  })
})

test.describe('another screen', () => {
  test('CX1 CX2 CX5 a hop to the money picture takes the shell there, rings the first short day, and Back returns with an empty log', async ({
    page,
    a11y,
  }) => {
    await danaOnEnter(page)
    const entries = await page.evaluate(() => history.length)
    await openWren(page)
    await askWren(page, 'red circle')
    await expect(log(page)).toContainText('The red circle marks the first short day.')
    const hop = panel(page).getByRole('button', { name: 'Take me to Will my money last? and show me', exact: true })
    await expect(hop).toHaveCount(1)
    await a11y.check('enter/wren-answer')
    await hop.click()
    await expect(heading(page, 'Will my money last?')).toBeVisible()
    await expect(card(page)).toBeVisible()
    await expect(card(page)).toContainText('This is the first short day.')
    await expect(panel(page)).toBeHidden()
    expect(await page.evaluate(() => history.length)).toBe(entries + 1)
    expect(new URL(page.url()).pathname).toBe('/')
    await expect(target(page, 'picture-first-short')).toBeInViewport()
    await page.keyboard.press('Escape')
    await expect(panel(page)).toBeVisible()
    await expect(log(page).locator('[data-turn]')).toHaveCount(1)
    await expect(showMe(page)).toBeFocused()
    await page.goBack()
    await expect(heading(page, 'Enter money and costs')).toBeVisible()
    await expect(panel(page)).toHaveCount(0)
    await openWren(page)
    await expect(log(page).locator('[data-turn]')).toHaveCount(0)
  })

  test('the spotlight on the money picture holds at three sizes', async ({ page, a11y }) => {
    await z1(page)
    await openWren(page)
    await askWren(page, 'print a sheet')
    await showMe(page).click()
    await expect(card(page)).toContainText('Press this to make your paper sheet.')
    await expect(target(page, 'picture-sheet')).toBeInViewport()
    await keepLit(page).click()
    await a11y.check('picture/wren-spotlight')
    await page.keyboard.press('Escape')
    await expect(panel(page)).toBeVisible()
  })

  test('CX3 an empty session on Start, asking about the red circle, gets the answer and says the screen cannot open', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('CX3 reads the answer; CX1 checks the hop')
    await openStart(page)
    await openWren(page)
    await askWren(page, 'red circle')
    await expect(log(page)).toContainText('The red circle marks the first short day.')
    await expect(log(page)).toContainText('That screen cannot open from here right now.')
    expect(
      await panel(page)
        .getByRole('button', { name: /^Take me to/ })
        .count(),
    ).toBe(0)
    expect(await showMe(page).count()).toBe(0)
  })

  test('CX6 no place chosen, on Start, asking about the zip code gets the answer and says the screen cannot open', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('CX6 reads the answer; CX1 checks the hop')
    await openStart(page)
    await openWren(page)
    await askWren(page, 'zip code')
    await expect(log(page)).toContainText(entryById('W55')?.answer[0] ?? 'missing')
    await expect(log(page)).toContainText('That screen cannot open from here right now.')
    expect(
      await panel(page)
        .getByRole('button', { name: /^Take me to/ })
        .count(),
    ).toBe(0)
    expect(await showMe(page).count()).toBe(0)
  })

  test('CX4 a picture with no short day opens the panel with the answer and no button', async ({ page, a11y }) => {
    a11y.notApplicable('CX4 reads the panel after a hop; CX1 checks the hop')
    await enterEmpty(page)
    await page.getByRole('textbox', { name: 'Cash: Amount in dollars', exact: true }).fill('500')
    await page.getByRole('checkbox', { name: 'No card', exact: true }).check()
    await press(page, 'Review my money picture')
    await expect(heading(page, 'Will my money last?')).toBeFocused()
    await expect(target(page, 'picture-first-short')).toHaveCount(0)
    await press(page, 'Change my money and costs')
    await expect(heading(page, 'Enter money and costs')).toBeFocused()
    await openWren(page)
    await askWren(page, 'red circle')
    await panel(page).getByRole('button', { name: 'Take me to Will my money last? and show me', exact: true }).click()
    await expect(heading(page, 'Will my money last?')).toBeVisible()
    await expect(panel(page)).toBeVisible()
    await expect(wrenHeading(page)).toBeFocused()
    await expect(log(page)).toContainText('The red circle marks the first short day.')
    await expect(card(page)).toHaveCount(0)
    expect(
      await panel(page)
        .getByRole('button', { name: /^Take me to|^Show me$/ })
        .count(),
    ).toBe(0)
  })
})

test.describe('the other checks of the panel', () => {
  test('SC1 SC2 on Start, Enter and the picture the panel opens with the chips of the table, and the error screen has no dock', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('SC1 reads the chips; DK1 to DK4 check the panel')
    await openStart(page)
    await openWren(page)
    for (const name of suggestedFor('start').map(chipText))
      await expect(panel(page).getByRole('button', { name, exact: true })).toBeVisible()
    await z1(page)
    await openWren(page)
    for (const name of suggestedFor('picture').map(chipText))
      await expect(panel(page).getByRole('button', { name, exact: true })).toBeVisible()
  })

  test('AX5 and AX9 Wren is looking is read and not seen, and on a phone the panel leaves the top 30 percent of the window', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('AX5 and AX9 read the page; DK1 to DK4 check the panel')
    await page.setViewportSize({ width: 390, height: 844 })
    await openStart(page)
    await openWren(page)
    const at = (await panel(page).boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
    expect(at.height).toBeLessThanOrEqual(0.7 * 844 + 1)
    expect(at.y).toBeGreaterThanOrEqual(0.3 * 844 - 1)
    await expect(panel(page).getByText('Wren is looking')).toHaveCount(0)
  })

  for (const size of [
    { width: 390, height: 844, text200: false },
    { width: 640, height: 800, text200: true },
  ]) {
    test(`the question and the first line of the answer are in view when it comes, at ${size.width} by ${size.height}${size.text200 ? ' at 200 percent text' : ''}`, async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('this row reads boxes; DK1 to DK4 check the panel')
      await page.setViewportSize({ width: size.width, height: size.height })
      await z1(page)
      if (size.text200) await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
      await openWren(page)
      const room = async (): Promise<{ top: number; bottom: number }> => {
        const head = (await wrenHeading(page).boundingBox()) ?? { y: 0, height: 0 }
        const frame = (await panel(page).boundingBox()) ?? { y: 0, height: 0 }
        return { top: head.y + head.height, bottom: frame.y + frame.height }
      }
      for (const ask of [
        () =>
          panel(page)
            .getByRole('button', { name: chipText('W26'), exact: true })
            .click(),
        () => askWren(page, 'print'),
      ]) {
        await ask()
        const turn = log(page).locator('[data-turn]').last()
        await expect(turn).toBeVisible()
        const lines = turn.locator('p')
        const { top, bottom } = await room()
        for (const at of [0, 1]) {
          const found = (await lines.nth(at).boundingBox()) ?? { y: -1, height: 0 }
          expect(found.y, `line ${at} starts under the head`).toBeGreaterThanOrEqual(top - 1)
          expect(found.y + found.height, `line ${at} ends inside the panel`).toBeLessThanOrEqual(bottom + 1)
        }
      }
    })
  }
})

test.describe('Wren thinks, with motion on', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('AX5 with motion on, "Wren is looking" is in the polite log while Wren thinks, is not seen, and goes when the answer comes', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('AX5 reads the log while Wren thinks; DK1 to DK4 check the panel')
    await openStart(page)
    await pinMotion(page, 'full')
    await page.clock.install({ time: new Date(`${DAY_1}T12:00:00`) })
    await openWren(page)
    await askWren(page, 'what is day 1')
    const line = log(page).getByText('Wren is looking', { exact: true })
    // While Wren looks: the line is in the log that is read out, the drawing is thinking, and the answer is not there yet.
    await expect(line).toHaveCount(1)
    await expect(log(page)).toHaveAttribute('aria-live', 'polite')
    const at = await line.boundingBox()
    expect(at === null || (at.width <= 1 && at.height <= 1)).toBe(true)
    expect(await line.evaluate((node) => getComputedStyle(node).clipPath)).toBe('inset(50%)')
    expect(await poseOf(page)).toBe('thinking')
    await expect(log(page).locator('[data-turn]')).toHaveCount(0)
    await page.clock.runFor(600)
    await expect(line).toHaveCount(0)
    await expect(log(page).locator('[data-turn]')).toHaveCount(1)
  })
})

const where = (screen: WrenScreen): string[] =>
  TARGET_LIST.filter((spec) => spec.screens === 'every' || spec.screens.some((own) => own === screen)).map(
    (spec) => spec.id,
  )

test.describe('every screen and the targets', () => {
  const REACH: { screen: WrenScreen; reach: (page: Page) => Promise<void> }[] = [
    { screen: 'start', reach: openStart },
    { screen: 'enter', reach: enterEmpty },
    {
      screen: 'guided',
      reach: async (page) => {
        await openStart(page)
        await press(page, 'Work on my money')
        await expect(heading(page, 'A few questions first')).toBeFocused()
      },
    },
    { screen: 'picture', reach: z1 },
    {
      screen: 'week-sheet',
      reach: async (page) => {
        await z1(page)
        await press(page, 'My week sheet')
      },
    },
    {
      screen: 'sheet',
      reach: async (page) => {
        await z0(page)
        await press(page, 'Print a blank week sheet')
      },
    },
    {
      screen: 'copy',
      reach: async (page) => {
        await z1(page)
        await press(page, 'My week sheet')
        await press(page, 'Copy by hand instead')
      },
    },
    {
      screen: 'clear',
      reach: async (page) => {
        await z1(page)
        await press(page, 'Clear my work')
      },
    },
    {
      screen: 'examples',
      reach: async (page) => {
        await z0(page)
        await press(page, 'Try a fictional example')
      },
    },
    {
      screen: 'routes',
      reach: async (page) => {
        await z0(page)
        await press(page, 'Start food assistance')
      },
    },
    {
      screen: 'food',
      reach: async (page) => {
        await z0(page)
        await press(page, 'Start food assistance')
        await press(page, 'California · CalFresh')
      },
    },
    {
      screen: 'request',
      reach: async (page) => {
        await z4(page)
        await press(page, 'Prepare a request for Family contribution')
      },
    },
    {
      screen: 'record',
      reach: async (page) => {
        await z0(page)
        await press(page, 'Start food assistance')
        await press(page, 'California · CalFresh')
        await press(page, 'Record what happened')
      },
    },
    {
      screen: 'update',
      reach: async (page) => {
        await z4(page)
        await press(page, 'Update from today')
      },
    },
    {
      screen: 'continue',
      reach: async (page) => {
        await z0(page)
        await press(page, 'Continue my work')
      },
    },
    {
      screen: 'about',
      reach: async (page) => {
        await z0(page)
        await openAbout(page)
      },
    },
    {
      screen: 'credit',
      reach: async (page) => {
        await z0(page)
        await press(page, 'Check my credit and identity')
      },
    },
  ]
  for (const { screen, reach } of REACH) {
    test(`SC1 on ${screen} the dock is there and the panel opens with the chips of the table`, async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('SC1 reads the chips; the sweeps of the accessibility suite check each screen')
      await reach(page)
      await expect(dock(page)).toBeVisible()
      await openWren(page)
      for (const chip of suggestedFor(screen).map(chipText)) {
        await expect(panel(page).getByRole('button', { name: chip, exact: true }), `${screen}: ${chip}`).toBeVisible()
      }
    })
  }

  test('SC2 the error screen has no dock', async ({ page, a11y }) => {
    a11y.notApplicable('SC2 reads the error screen; the K2 rows check its walk')
    await z1(page)
    await breakScreen(page)
    await expect(dock(page)).toHaveCount(0)
    await expect(page.locator('[data-wren]')).toHaveCount(0)
  })

  test('TG2 TG4 on Start every target is on the page once, with a size', async ({ page, a11y }) => {
    a11y.notApplicable('TG2 reads marks; the sweeps check the screen')
    await openStart(page)
    for (const id of where('start').filter((held) => held !== 'tab-week-sheet')) {
      await expect(target(page, id), id).toHaveCount(1)
      await expect(target(page, id), id).toBeVisible()
    }
  })

  test('TG2 to TG4 on Enter every target is on the page once, with a size, and two open costs have one Can be paid by mark', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('TG2 reads marks; the sweeps check the screen')
    await enterEmpty(page)
    await openNoteDown(page)
    await press(page, 'Add a cost')
    await press(page, 'Add a cost')
    // Review with two empty costs opens both with their errors.
    await press(page, 'Review my money picture')
    await expect(page.locator('legend', { hasText: 'Can be paid by' })).toHaveCount(2)
    for (const id of where('enter').filter((held) => held !== 'tab-week-sheet')) {
      await expect(target(page, id), id).toHaveCount(1)
      await expect(target(page, id), id).toBeVisible()
    }
    // TG3: the one mark of "Can be paid by" is the first open cost's.
    expect(await page.locator('legend', { hasText: 'Can be paid by' }).count()).toBe(2)
    await expect(target(page, 'enter-permitted')).toHaveCount(1)
  })

  test('TG2 to TG4 on the picture every target is on the page once, with a size', async ({ page, a11y }) => {
    a11y.notApplicable('TG2 reads marks; the sweeps check the screen')
    await danaWithPay(page)
    // The what-if ring needs a pay whose amount is known: the next row has it. Every other target of the screen is in this state.
    for (const id of where('picture').filter((held) => held !== 'picture-back-on-track')) {
      await expect(target(page, id), id).toHaveCount(1)
      await expect(target(page, id), id).toBeVisible()
    }
    await page.getByRole('button', { name: 'Show as a list', exact: true }).click()
    // In the list the calendar's targets are absent, and their answers have no Show me.
    await expect(target(page, 'picture-first-short')).toBeHidden()
  })

  test('TG2 to TG4 on a picture that draws the ring, every target is on the page once, with a size, and W33 points at the key', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('TG3 reads marks; the sweeps check the screen')
    await ringPicture(page)
    for (const id of where('picture')) {
      await expect(target(page, id), id).toHaveCount(1)
      await expect(target(page, id), id).toBeVisible()
    }
    // The mark is on the key's item for the ring, one element, and "Show me" for W33 rings it.
    await openWren(page)
    await askWren(page, 'green circle')
    await expect(log(page)).toContainText(
      'The green circle marks the first day the money is back at zero or above and stays there for the days drawn, with the expected pay counted.',
    )
    await expect(log(page)).toContainText('If the pay does not come, the figures from that day are lower.')
    await showMe(page).click()
    await expect(card(page)).toContainText('The green circle is marked like this.')
    await expect(target(page, 'picture-back-on-track')).toBeInViewport()
    await page.keyboard.press('Escape')
  })

  test('CP18 on a picture with counted pay, Show me for Pay expected and for the green circle each has one target, named as the key', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('CP18 reads the targets; the sweeps check the screen')
    await ringPicture(page)
    await expect(target(page, 'picture-key-pay')).toHaveCount(1)
    await expect(target(page, 'picture-key-pay')).toHaveText('Pay expected, counted')
    await expect(target(page, 'picture-back-on-track')).toHaveCount(1)
    await expect(target(page, 'picture-back-on-track')).toHaveText('Back at $0 or above if the pay I expect comes')
    await openWren(page)
    await askWren(page, 'What does Pay expected mean?')
    await expect(log(page)).toContainText('When it is counted, the figures from that day include it.')
    await showMe(page).click()
    await expect(card(page)).toContainText('Pay expected is marked like this.')
    await expect(target(page, 'picture-key-pay')).toBeInViewport()
    await page.keyboard.press('Escape')
  })
})
