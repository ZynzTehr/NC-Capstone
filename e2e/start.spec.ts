// e2e/start.spec.ts
// Browser suite start: rows S1 to S18, at 360 by 740, with the keyboard, Back, Forward and reload only.
import { name } from '../app.config.ts'
import { DEMONSTRATION_LINE } from '../scripts/policy.ts'
import { creditReadsConfirmed } from '../src/packages/content/records/credit-gate.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { aboutDialog, closeAbout } from './support/about-dialog.ts'
import { pinMotion } from './support/motion.ts'

test.use({ viewport: { width: 360, height: 740 } })

const ORIGIN = 'http://127.0.0.1:4173/'
const HEX16 = /^[0-9a-f]{16}$/

const entryState = (page: Page) => page.evaluate(() => history.state as unknown)
const field = async (page: Page, key: string): Promise<unknown> => {
  const state = await entryState(page)
  return state !== null && typeof state === 'object'
    ? Object.entries(state).find(([entryKey]) => entryKey === key)?.[1]
    : undefined
}
const entryCount = (page: Page) => page.evaluate(() => history.length)
const markPage = (page: Page) =>
  page.evaluate(() => {
    Object.defineProperty(window, 'mark', { value: 'still here', configurable: true })
  })
const mark = (page: Page) => page.evaluate(() => Reflect.get(window, 'mark') as unknown)
const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const tabs = (page: Page) => page.getByRole('navigation', { name: 'Screens' })
const tab = (page: Page, label: string) => tabs(page).getByRole('button', { name: label, exact: true })
const box = async (page: Page, selector: string) => {
  const found = await page.locator(selector).first().boundingBox()
  if (found === null) throw new Error(`${selector} has no box`)
  return found
}

/** Presses Tab until the control with this label has focus. */
async function pressTab(page: Page): Promise<void> {
  // WebKit on macOS moves plain Tab between form fields only. Alt+Tab reaches buttons and links.
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab')
}

async function tabTo(page: Page, label: string): Promise<void> {
  for (let step = 0; step < 18; step += 1) {
    await pressTab(page)
    const text = await page.evaluate(() => (document.activeElement?.textContent ?? '').trim())
    if (text === label) return
  }
  throw new Error(`Tab never reached ${label}`)
}

/** Opens the app and counts every request made from then on. */
async function openStart(page: Page): Promise<string[]> {
  const requests: string[] = []
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  page.on('request', (request) => requests.push(request.url()))
  return requests
}

/** The next write to document.title throws once. The title effect then throws inside the boundary. */
const armTitleThrow = (page: Page) =>
  page.evaluate(() => {
    const original = Object.getOwnPropertyDescriptor(Document.prototype, 'title')
    let armed = true
    Object.defineProperty(document, 'title', {
      configurable: true,
      get: () => String(original?.get?.call(document)),
      set: (value: string) => {
        if (armed) {
          armed = false
          throw new Error('planted title failure')
        }
        original?.set?.call(document, value)
      },
    })
  })

async function openErrorScreen(page: Page): Promise<void> {
  await markPage(page)
  await armTitleThrow(page)
  // About and limits is a dialog and changes no screen, so the blank sheet is the press that changes the title. Start's own row
  // is the control now: the foot leaves its link out where the page has its own button (ticket 61, stage 3b, U2 A).
  await tabTo(page, 'Print a blank week sheet')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Sorry, this screen hit a snag')).toBeFocused()
}

const ABOUT_HEADINGS = [
  'What this site does not do',
  'The opening page',
  'Keep my place',
  'What happens to what you type',
  'What to keep off this site',
  'How days are counted',
  'ZIP codes',
]
const ABOUT_LINES = [
  'It does not move money or make payments.',
  'It does not file, sign or submit an application for you.',
  'It does not negotiate with anyone for you.',
  'It does not decide whether you are eligible for anything, and it does not promise help.',
  'It does not rank legal obligations or interpret court orders.',
  'It uses no AI.',
  'The pictures and short films on the opening page were made with an AI tool. The site itself uses no AI.',
  'Squares are drawn with qrcode and dijkstrajs (MIT licence) and read with jsQR (Apache 2.0 licence).',
  'The licences of the code and the type this site uses (opens in a new tab)',
  'There is no account and no sign-in.',
  "What you type stays in this browser tab's memory. It is not kept and it is not sent anywhere.",
  'Closing or reloading this page loses your work. Paper is the way to keep it.',
  'The helper in the corner, Wren, gives written answers. It is not AI. What you type to it stays on this page and is gone when you reload.',
  'Official sites open in a new tab. They receive only what you type there yourself.',
  'The company that hosts this site keeps ordinary connection records, such as the time and the internet address of your device. They contain nothing you type.',
  'The site does not ask for your name, birth date, address, Social Security number, card number or case number. Do not type them into any box.',
  'Memory is not a vault. A shared computer or a shared printer can show your work to someone else.',
  // The counted-pay rule is the lead line and two items of the money picture (ticket 61, stage 3e). The text of an item that holds a
  // list is its own words and the list's, with nothing between them.
  'A daily cost I entered through the plan end keeps going at the same amount each day. A daily cost with its own last day stops on that day. A cost with a date counts on that date.',
  'Pay I expect counts from the day I can use it, when both are true:its amount and day are knownit is cash, or a direct deposit into a bank account I count',
  'its amount and day are known',
  'it is cash, or a direct deposit into a bank account I count',
  'Other pay is listed, not counted, with its reason.',
  'The count stops at 180 days from Day 1. This is arithmetic on what I entered, not a prediction.',
  'The ZIP list comes from US Census areas. It leaves out ZIP codes that are only P.O. boxes, and a ZIP can cross a county line. If yours is missing or looks wrong, choose your county from the list.',
  "The list is built from the US Census Bureau's 2020 ZCTA to County Relationship File. A ZIP code is not an address. The one you type stays on this device.",
]

test('S1 the site opens on Start', async ({ page, a11y }) => {
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await expect(page).toHaveTitle(`Start - ${name}`)
  await expect(page.getByRole('banner')).toHaveText(name)
  await expect(page.getByText('No account, personal phone or AI needed.')).toBeVisible()
  await expect(
    page.getByText(
      'Nothing you type is kept. Closing or reloading this page loses your work, so print or copy what you need before you leave.',
    ),
  ).toBeVisible()
  await expect(page.locator('main button')).toHaveText([
    'Work on my money',
    'Check my credit and identity',
    'Start food assistance',
    'Ask about a card bill',
    'Continue my work',
    'Check release-card terms',
    'Try a fictional example',
    'Print a blank week sheet',
    // Ticket 61, stage 3e: Sign up, the last of the quiet row.
    'Sign up',
  ])
  await expect(tabs(page).getByRole('button')).toHaveText(['Enter', 'Food', 'Credit and ID'])
  await expect(page.locator('[aria-current]')).toHaveCount(0)
  expect(page.url()).toBe(ORIGIN)
  expect(await entryState(page)).toEqual({ app: true, screen: 'start', load: expect.stringMatching(HEX16) })
  await expect(page.locator('body')).toBeFocused()
  await a11y.check('start/empty')
})

test('S2 the About button shows the focus ring', async ({ page, a11y }) => {
  a11y.notApplicable('S2 reads the focus ring; S1 checks Start')
  await page.goto('/')
  await tabTo(page, 'About and limits')
  const button = page.getByRole('button', { name: 'About and limits' })
  await expect(button).toBeFocused()
  const ring = await button.evaluate((element) => {
    const style = getComputedStyle(element)
    return { width: style.outlineWidth, style: style.outlineStyle, color: style.outlineColor, shadow: style.boxShadow }
  })
  expect(ring.width).toBe('3px')
  expect(ring.style).toBe('solid')
  expect(ring.color).toBe('rgb(29, 78, 216)')
  expect(ring.shadow).toContain('rgb(255, 255, 255)')
})

test('S3 to S6 About opens as a dialog over Start, adds no entry and leaves the page where it was', async ({
  page,
  a11y,
}) => {
  const requests = await openStart(page)
  await markPage(page)
  const before = await entryCount(page)
  const state = await entryState(page)
  await tabTo(page, 'About and limits')
  await page.keyboard.press('Enter')

  // S3: a modal dialog, named, with focus inside it; the address, the history, the title and the screen behind stay.
  await expect(aboutDialog(page)).toBeVisible()
  expect(await page.evaluate(() => document.querySelector('dialog')?.contains(document.activeElement))).toBe(true)
  await expect(page).toHaveTitle(`Start - ${name}`)
  expect(page.url()).toBe(ORIGIN)
  expect(await entryCount(page)).toBe(before)
  expect(await entryState(page)).toEqual(state)
  expect(requests).toEqual([])

  // S4
  await expect(aboutDialog(page).getByRole('heading', { level: 2, name: 'About and limits' })).toBeVisible()
  await expect(aboutDialog(page).getByRole('heading', { level: 3 })).toHaveText(ABOUT_HEADINGS)
  await expect(aboutDialog(page).locator('li')).toHaveText(ABOUT_LINES)
  await a11y.check('about/filled')

  // S5: Escape closes it and focus is back on the control that opened it.
  await page.keyboard.press('Escape')
  await expect(aboutDialog(page)).toBeHidden()
  await expect(page.getByRole('button', { name: 'About and limits', exact: true })).toBeFocused()
  expect(await mark(page)).toBe('still here')
  expect(await entryCount(page)).toBe(before)

  // S6: Close does the same.
  await page.keyboard.press('Enter')
  await expect(aboutDialog(page)).toBeVisible()
  await closeAbout(page)
  await expect(page.getByRole('button', { name: 'About and limits', exact: true })).toBeFocused()
  expect(await mark(page)).toBe('still here')
  expect(requests).toEqual([])
})

test('S6b a press on About right after the dialog closes opens it again with its text', async ({ page, a11y }) => {
  a11y.notApplicable('S6b repeats a state that S4 checks')
  await page.goto('/')
  await tabTo(page, 'About and limits')
  await page.keyboard.press('Enter')
  await expect(aboutDialog(page)).toBeVisible()
  // The browser closes the dialog at once and reports "close" a moment later: close it and press the button in the same turn.
  await page.evaluate(() => {
    document.querySelector('dialog')?.close()
    ;[...document.querySelectorAll('button')].find((button) => button.textContent === 'About and limits')?.click()
  })
  await expect(aboutDialog(page)).toBeVisible()
  await expect(aboutDialog(page).getByRole('heading', { level: 3 })).toHaveText(ABOUT_HEADINGS)
  expect(await page.evaluate(() => document.querySelector('dialog')?.contains(document.activeElement))).toBe(true)
  await page.keyboard.press('Escape')
  await expect(aboutDialog(page)).toBeHidden()
  await expect(page.getByRole('button', { name: 'About and limits', exact: true })).toBeFocused()
})

test('S7 the dialog holds focus: Tab never reaches the screen behind it', async ({ page, a11y }) => {
  a11y.notApplicable('S7 repeats a step that S4 checks')
  await page.goto('/')
  await tabTo(page, 'About and limits')
  await page.keyboard.press('Enter')
  await expect(aboutDialog(page)).toBeVisible()
  // The browser keeps focus out of the screen behind: it is in the dialog or has gone up to the browser's own controls.
  const inside = () =>
    page.evaluate(
      () =>
        document.activeElement === document.body ||
        document.querySelector('dialog[open]')?.contains(document.activeElement) === true,
    )
  for (let step = 0; step < 6; step += 1) {
    await pressTab(page)
    expect(await inside()).toBe(true)
  }
})

test('S8 Back to start adds an entry from a screen that is not Start', async ({ page, a11y }) => {
  a11y.notApplicable('S8 repeats screens that S1 and S4 check')
  await page.goto('/')
  await page.getByRole('button', { name: 'Try a fictional example', exact: true }).click()
  await expect(heading(page, 'Try a fictional example')).toBeFocused()
  const before = await entryCount(page)
  await page.getByRole('button', { name: 'Back to start', exact: true }).click()
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  expect(await entryCount(page)).toBe(before + 1)
  expect(await field(page, 'screen')).toBe('start')
})

test('S9 a reload on a second screen opens Start with a new load id', async ({ page, a11y }) => {
  a11y.notApplicable('S9 repeats Start, which S1 checks')
  await page.goto('/')
  await page.getByRole('button', { name: 'Try a fictional example', exact: true }).click()
  await expect(heading(page, 'Try a fictional example')).toBeFocused()
  const first = await field(page, 'load')
  await page.reload()
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  expect(await field(page, 'screen')).toBe('start')
  expect(await field(page, 'load')).toMatch(HEX16)
  expect(await field(page, 'load')).not.toBe(first)
})

test('S10 an entry from an earlier load opens Start', async ({ page, a11y }) => {
  a11y.notApplicable('S10 repeats Start, which S1 checks')
  await page.goto('/')
  await page.getByRole('button', { name: 'Try a fictional example', exact: true }).click()
  await expect(heading(page, 'Try a fictional example')).toBeFocused()
  await page.goBack()
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  await page.reload()
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  const current = await field(page, 'load')
  await page.goForward()
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  expect(await entryState(page)).toEqual({ app: true, screen: 'start', load: current })
})

test('S11 an entry with an unknown screen id is replaced with Start', async ({ page, a11y }) => {
  a11y.notApplicable('S11 repeats Start, which S1 checks')
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  const load = await field(page, 'load')
  await page.evaluate((id) => history.pushState({ app: true, screen: 'zz-not-a-screen', load: id }, ''), load)
  await page.goBack()
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  await page.goForward()
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  expect(await entryState(page)).toEqual({ app: true, screen: 'start', load })
})

test('S12 a screen that breaks shows the error screen', async ({ page, a11y }) => {
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  const messages: string[] = []
  page.on('console', (message) => messages.push(`${message.type()}: ${message.text()}`))
  await openErrorScreen(page)
  await expect(page.getByText('Your work is still in this tab.')).toBeVisible()
  await expect(page.getByRole('button')).toHaveText([
    'Go back to Start',
    'Reload the page',
    'About and limits',
    'Motion: Still',
  ])
  await expect(page.getByText(DEMONSTRATION_LINE)).toBeVisible()
  expect(messages).toEqual([])
  await a11y.check('error-screen/error')
})

test('S13 Go back to Start keeps the work in the tab', async ({ page, a11y }) => {
  a11y.notApplicable('S13 repeats Start, which S1 checks')
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await openErrorScreen(page)
  await tabTo(page, 'Go back to Start')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  expect(await mark(page)).toBe('still here')
})

test('S14 Reload the page asks first', async ({ page, a11y }) => {
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await openErrorScreen(page)
  await tabTo(page, 'Reload the page')
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Reload and clear my work?' })
  await expect(dialog).toBeVisible()
  await expect(
    dialog.getByText(
      'Reloading clears the work in this tab. It cannot reach printed copies, pages waiting in a printer queue, downloads or browser history.',
    ),
  ).toBeVisible()
  expect(await page.evaluate(() => document.querySelector('dialog')?.contains(document.activeElement))).toBe(true)
  await a11y.check('error-screen/error')
})

for (const how of ['Enter on Keep my work', 'Escape'] as const) {
  test(`S15 ${how} closes the dialog and keeps the work`, async ({ page, a11y }) => {
    a11y.notApplicable('S15 repeats the dialog that S14 checks')
    await page.goto('/')
    await expect(heading(page, 'What do you need today?')).toBeVisible()
    await openErrorScreen(page)
    await tabTo(page, 'Reload the page')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog')).toBeVisible()
    if (how === 'Escape') await page.keyboard.press('Escape')
    else {
      await tabTo(page, 'Keep my work')
      await page.keyboard.press('Enter')
    }
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(page.getByRole('button', { name: 'Reload the page' })).toBeFocused()
    expect(await mark(page)).toBe('still here')
  })
}

test('S16 Reload and clear my work reloads the page', async ({ page, a11y }) => {
  a11y.notApplicable('S16 repeats Start, which S1 checks')
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await openErrorScreen(page)
  await tabTo(page, 'Reload the page')
  await page.keyboard.press('Enter')
  await tabTo(page, 'Reload and clear my work')
  await Promise.all([page.waitForEvent('load'), page.keyboard.press('Enter')])
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  expect(await mark(page)).toBeUndefined()
  await expect(heading(page, 'What do you need today?')).toBeVisible()
})

test('S17 the demonstration line shows everywhere and every button leads to a built screen', async ({ page, a11y }) => {
  a11y.notApplicable('S17 repeats screens that S1, S4 and S12 check')
  await page.goto('/')
  await expect(page.getByText(DEMONSTRATION_LINE)).toBeVisible()
  await expect(page.getByRole('button')).toHaveText([
    'Enter',
    'Food',
    'Credit and ID',
    // Ticket 61, stage 3a, D3: below 40em Ask Wren is in the top bar after the tabs, and the dock is not drawn.
    'Ask Wren',
    'Work on my money',
    'Check my credit and identity',
    'Start food assistance',
    'Ask about a card bill',
    'Continue my work',
    'Check release-card terms',
    'Try a fictional example',
    'Print a blank week sheet',
    'Sign up',
    'About and limits',
    'Motion: Still',
  ])
  for (const [label, title] of [
    ['Enter', 'A few questions first'],
    ['Food', 'Choose my assistance route'],
    ['Credit and ID', 'Credit and identity'],
    ['Work on my money', 'A few questions first'],
    ['Check my credit and identity', 'Credit and identity'],
    ['Start food assistance', 'Choose my assistance route'],
    ['Ask about a card bill', 'Ask about my card bill'],
    ['Continue my work', 'Continue my work'],
    ['Check release-card terms', 'Get my remaining balance'],
    ['Try a fictional example', 'Try a fictional example'],
    ['Print a blank week sheet', 'Blank week sheet'],
  ] as const) {
    await page.goto('/')
    await expect(heading(page, 'What do you need today?')).toBeVisible()
    await tabTo(page, label)
    await page.keyboard.press('Enter')
    await expect(heading(page, title)).toBeFocused()
    await expect(page.getByText(DEMONSTRATION_LINE)).toBeVisible()
  }
  // About and limits opens a dialog over the screen, so the demonstration line stays in view behind it.
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await tabTo(page, 'About and limits')
  await page.keyboard.press('Enter')
  await expect(aboutDialog(page)).toBeVisible()
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await expect(page.getByText(DEMONSTRATION_LINE)).toBeVisible()
  await closeAbout(page)
  // Focus is back on the foot's About button, which comes after Start's own blank-sheet button, so the walk starts again from the top
  // (ticket 61, stage 3b, U2 A: the foot's blank-sheet link, which followed About, is gone from Start).
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await openErrorScreen(page)
  await expect(page.getByText(DEMONSTRATION_LINE)).toBeVisible()
})

test('S18 the fixture fails when a thing is broken', async ({ page, a11y }) => {
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await a11y.check('start/empty')

  await page.evaluate(() => {
    const button = document.querySelector('button')
    if (button !== null) {
      button.style.height = '20px'
      button.style.minHeight = '20px'
    }
  })
  await expect(a11y.check('start/empty')).rejects.toThrow(/control under 44 by 44/)

  await page.reload()
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await page.evaluate(() => {
    document.body.style.width = '200vw'
  })
  await expect(a11y.check('start/empty')).rejects.toThrow(/sideways scroll/)

  await page.reload()
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await page.evaluate(() => document.documentElement.removeAttribute('lang'))
  await expect(a11y.check('start/empty')).rejects.toThrow(/axe /)
})

test('a screen change scrolls the window to the top', async ({ page, a11y }) => {
  a11y.notApplicable('the scroll row repeats screens that S1 and S4 check')
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await page.evaluate(() => {
    document.body.style.minHeight = '3000px'
    window.scrollTo(0, 600)
  })
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
  await tabTo(page, 'Print a blank week sheet')
  // Focusing the button may have moved the window up to it; put the window back down before the key, so the 0 below is the screen change's.
  await page.evaluate(() => window.scrollTo(0, 600))
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Blank week sheet')).toBeFocused()
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
})

test('S19 with nothing held Enter opens the guided start and Food the route chooser, each marked as the current page', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('S19 repeats the guided start and the route chooser, which their suites check')
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await expect(tab(page, 'Calendar')).toHaveCount(0)
  await expect(tab(page, 'Week sheet')).toHaveCount(0)
  const before = await entryCount(page)
  await tab(page, 'Enter').click()
  await expect(heading(page, 'A few questions first')).toBeFocused()
  await expect(tab(page, 'Enter')).toHaveAttribute('aria-current', 'page')
  await expect(page.locator('[aria-current]')).toHaveCount(1)
  expect(await entryCount(page)).toBe(before + 1)
  expect(await field(page, 'screen')).toBe('guided')
  await tab(page, 'Food').click()
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await expect(tab(page, 'Food')).toHaveAttribute('aria-current', 'page')
  await expect(page.locator('[aria-current]')).toHaveCount(1)
  expect(page.url()).toBe(ORIGIN)
  await page.goBack()
  await expect(heading(page, 'A few questions first')).toBeFocused()
})

test('S20 with a money picture held every tab shows and opens its screen, and the current one is marked', async ({
  page,
  a11y,
}) => {
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await page.getByRole('button', { name: 'Try a fictional example', exact: true }).click()
  await page.getByRole('button', { name: "Load Dana's example", exact: true }).click()
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(tabs(page).getByRole('button')).toHaveText(['Enter', 'Calendar', 'Week sheet', 'Food', 'Credit and ID'])
  await expect(tab(page, 'Calendar')).toHaveAttribute('aria-current', 'page')
  await tab(page, 'Week sheet').click()
  await expect(heading(page, 'My week sheet')).toBeFocused()
  await expect(tab(page, 'Week sheet')).toHaveAttribute('aria-current', 'page')
  await tab(page, 'Enter').click()
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await expect(tab(page, 'Enter')).toHaveAttribute('aria-current', 'page')
  await tab(page, 'Calendar').click()
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await page.getByRole('button', { name: 'Back to start', exact: true }).click()
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  await expect(page.locator('[aria-current]')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Back to my money picture', exact: true })).toBeVisible()
  await a11y.check('start/fictional')
})

test('S21 the tabs sit outside the banner and before main, and Tab from the top passes them, then the screen, then the foot', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('S21 walks the stops of Start, which S1 checks')
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await expect(page.getByRole('banner')).toHaveText(name)
  await expect(page.locator('header nav')).toHaveCount(0)
  expect(
    await page.evaluate(() => {
      const nav = document.querySelector('nav')
      const main = document.querySelector('main')
      return (
        nav !== null && main !== null && (nav.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
      )
    }),
  ).toBe(true)
  const stops: string[] = []
  for (let step = 0; step < 15; step += 1) {
    await pressTab(page)
    stops.push(await page.evaluate(() => (document.activeElement?.textContent ?? '').trim()))
  }
  expect(stops).toEqual([
    'Enter',
    'Food',
    'Credit and ID',
    // Ticket 61, stage 3a, D3: Ask Wren is the next stop after the tabs below 40em, in the top bar.
    'Ask Wren',
    'Work on my money',
    'Check my credit and identity',
    'Start food assistance',
    'Ask about a card bill',
    'Continue my work',
    'Check release-card terms',
    'Try a fictional example',
    'Print a blank week sheet',
    'Sign up',
    'About and limits',
    'Motion: Still',
  ])
})

test('S22 at 320 wide the tabs wrap under the name, each 44 high, with no sideways scroll', async ({ page, a11y }) => {
  a11y.notApplicable('S22 measures the bar itself; S1 checks Start at 320')
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Try a fictional example', exact: true }).click()
  await page.getByRole('button', { name: "Load Dana's example", exact: true }).click()
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  const brand = await box(page, 'header')
  for (const label of ['Enter', 'Calendar', 'Week sheet', 'Food']) {
    const found = await tab(page, label).boundingBox()
    expect(found?.height, label).toBeGreaterThanOrEqual(44)
    expect(found?.width, label).toBeGreaterThanOrEqual(44)
    expect(found?.y ?? 0, `${label} is under the name`).toBeGreaterThanOrEqual(brand.y + brand.height - 1)
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
})

test('S23 Start is one column below 64em, and from 64em the frame is wide and the two doors sit side by side', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('S23 measures the layout; S1 checks Start at 320 and 1280')
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  const doors = page.locator('main li').filter({ has: page.getByRole('heading', { level: 2 }) })
  await expect(doors.getByRole('button')).toHaveText(['Work on my money', 'Check my credit and identity'])
  for (const width of [360, 1023]) {
    await page.setViewportSize({ width, height: 800 })
    const main = await box(page, 'main')
    expect(main.width, `${width} wide`).toBeLessThanOrEqual(36 * 16)
    const [first, second] = [await doors.nth(0).boundingBox(), await doors.nth(1).boundingBox()]
    expect(second?.y ?? 0, `${width} wide: the doors are stacked`).toBeGreaterThan(
      (first?.y ?? 0) + (first?.height ?? 0),
    )
  }
  for (const width of [1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    const main = await box(page, 'main')
    // The column is up to 75rem with 2rem of padding on each side, the mockup's 1200 pixel wrap and its gutter.
    expect(Math.abs(main.width - (Math.min(width, 75 * 16) - 64)), `${width} wide`).toBeLessThanOrEqual(1)
    expect(main.x, `${width} wide: the gutter`).toBeGreaterThanOrEqual(32 - 1)
    const brand = await box(page, 'header')
    expect(Math.abs(brand.x - main.x), `${width} wide: the name starts where the screen starts`).toBeLessThanOrEqual(1)
    const [first, second] = [await doors.nth(0).boundingBox(), await doors.nth(1).boundingBox()]
    expect(Math.abs((second?.y ?? 0) - (first?.y ?? 0)), `${width} wide: the doors share a row`).toBeLessThanOrEqual(1)
    expect(second?.x ?? 0).toBeGreaterThan((first?.x ?? 0) + (first?.width ?? 0))
  }
  // The whole door opens its entry: a click on its picture, away from the label, opens the guided start.
  const art = await box(page, 'main li [aria-hidden="true"]')
  await page.mouse.click(art.x + art.width / 2, art.y + art.height / 2)
  await expect(heading(page, 'A few questions first')).toBeFocused()
  // The route chooser takes the wide frame (ticket 56, stage D): its two cards sit side by side at 1280.
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  const onStart = await box(page, 'header')
  await tab(page, 'Food').click()
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  expect((await box(page, 'main')).width).toBeGreaterThan(1100)
  // The top bar is the wide bar on every screen from 64em: the name does not move when the screen changes, and the name
  // and the tabs share one row.
  const banner = await box(page, 'header')
  expect(Math.abs(banner.x - onStart.x), 'the name stays where it is on Start').toBeLessThanOrEqual(1)
  const firstTab = await tab(page, 'Enter').boundingBox()
  expect(firstTab?.y ?? 0, 'the tabs sit beside the name, not under it').toBeLessThan(banner.y + banner.height)
})

test('S28 after skipping the questions, the Enter tab keeps the person on Enter', async ({ page, a11y }) => {
  a11y.notApplicable('S28 follows the tabs; S1 checks Start')
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await tab(page, 'Enter').click()
  await expect(heading(page, 'A few questions first')).toBeFocused()
  await page.getByRole('button', { name: 'Skip the questions and enter my money', exact: true }).click()
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await expect(tab(page, 'Enter')).toHaveAttribute('aria-current', 'page')
  await tab(page, 'Enter').click()
  await expect(heading(page, 'Enter money and costs')).toBeVisible()
  await expect(heading(page, 'A few questions first')).toHaveCount(0)
})

test('S24 each Start description stays visible and tied to its button', async ({ page, a11y }) => {
  a11y.notApplicable('S24 reads the descriptions of Start, which S1 checks')
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  for (const [label, note] of [
    ['Work on my money', 'See what can be used and what needs to last.'],
    [
      'Check my credit and identity',
      creditReadsConfirmed
        ? 'Get my free reports, look into a debt, and protect my name.'
        : 'Get my free reports and protect my name.',
    ],
    ['Start food assistance', 'Choose an official online or paper route. No money questions are asked.'],
    ['Ask about a card bill', 'Prepare a hardship request. No account link needed.'],
    ['Continue my work', 'Re-enter from my paper sheet.'],
    ['Check release-card terms', 'Balance-return options and bank-account questions.'],
    ['Try a fictional example', 'Made-up people.'],
    ['Print a blank week sheet', 'Fill it in by hand.'],
  ] as const) {
    await expect(page.getByText(note, { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: label, exact: true })).toHaveAccessibleDescription(note)
  }
})

test.describe('with motion allowed', () => {
  test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 900 } })
  test('S25 a door lifts under the pointer when motion is allowed', async ({ page, a11y }) => {
    a11y.notApplicable('S25 reads a hover style; S1 checks Start')
    await page.goto('/')
    await pinMotion(page, 'full')
    const door = page
      .locator('main li')
      .filter({ has: page.getByRole('heading', { level: 2 }) })
      .first()
    await door.hover()
    await expect
      .poll(() => door.evaluate((element) => getComputedStyle(element).transform))
      .toBe('matrix(1, 0, 0, 1, -2, -2)')
  })
})

test('S26 with reduced motion a door does not move under the pointer', async ({ page, a11y }) => {
  a11y.notApplicable('S26 reads a hover style; S1 checks Start')
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/')
  const door = page
    .locator('main li')
    .filter({ has: page.getByRole('heading', { level: 2 }) })
    .first()
  await door.hover()
  expect(await door.evaluate((element) => getComputedStyle(element).transform)).toBe('none')
  expect(await door.evaluate((element) => getComputedStyle(element).transitionDuration)).toBe('0s')
})

test('S27 Start prints dark on white in the paper sizes of before ticket 55, without the door pictures', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('S27 reads print styles; S1 checks Start')
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  const look = (selector: string, index = 0) =>
    page
      .locator(selector)
      .nth(index)
      .evaluate((element) => {
        const style = getComputedStyle(element)
        return { size: style.fontSize, color: style.color, fill: style.backgroundColor, display: style.display }
      })
  expect((await look('main h1')).size).toBe('28px')
  const body = (await look('body')).size
  expect((await look('main p', 0)).size, 'the first line under the heading').toBe(body)
  for (const index of [0, 1]) {
    const door = 'main li:has(h2)'
    const { color, fill } = await look(door, index)
    expect(fill, `door ${index + 1} has no fill on paper`).toBe('rgb(255, 255, 255)')
    expect(color, `door ${index + 1} prints in the ink of the heading`).toBe((await look('main h1')).color)
    expect((await look(`${door} h2`, index)).size, `door ${index + 1} heading`).toBe('20px')
    expect((await look(`${door} p`, index)).size, `door ${index + 1} description`).toBe(body)
    expect((await look(`${door} > div[aria-hidden="true"]`, index)).display, `door ${index + 1} picture`).toBe('none')
  }
  expect((await look('main li:not(:has(h2)) button')).size, 'a quiet line').toBe(body)
  await page.emulateMedia({ media: 'screen' })
})
