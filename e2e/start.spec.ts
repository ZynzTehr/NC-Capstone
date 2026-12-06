// e2e/start.spec.ts
// Browser suite start: rows S1 to S18, at 360 by 740, with the keyboard, Back, Forward and reload only.
import { name } from '../app.config.ts'
import { DEMONSTRATION_LINE } from '../scripts/policy.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'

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

/** Presses Tab until the control with this label has focus. */
async function pressTab(page: Page): Promise<void> {
  // WebKit on macOS moves plain Tab between form fields only. Alt+Tab reaches buttons and links.
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab')
}

async function tabTo(page: Page, label: string): Promise<void> {
  for (let step = 0; step < 12; step += 1) {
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
  await tabTo(page, 'About and limits')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Something went wrong on this screen')).toBeFocused()
}

const ABOUT_HEADINGS = [
  'What this site does not do',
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
  'There is no account and no sign-in.',
  "What you type stays in this browser tab's memory. It is not saved and it is not sent anywhere.",
  'Closing or reloading this page loses your work. Paper is the way to keep it.',
  'Official sites open in a new tab. They receive only what you type there yourself.',
  'The company that hosts this site keeps ordinary connection records, such as the time and the internet address of your device. They contain nothing you type.',
  'The site does not ask for your name, birth date, address, Social Security number, card number or case number. Do not type them into any box.',
  'Memory is not a vault. A shared computer or a shared printer can show your work to someone else.',
  'A daily cost I entered through the plan end keeps going at the same amount each day. A daily cost with its own last day stops on that day. A cost with a date counts on that date. Pay I expect is not counted. The count stops at 180 days from Day 1. This is arithmetic on what I entered, not a prediction.',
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
      'Nothing you type is saved. Closing or reloading this page loses your work, so print or copy what you need before you leave.',
    ),
  ).toBeVisible()
  await expect(page.locator('main button')).toHaveText([
    'Work on my money',
    'Start food assistance',
    'Continue my work',
    'Try a fictional example',
    'Print a blank week sheet',
  ])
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

test('S3 to S6 About opens, then Back and Forward move between the screens without a reload', async ({
  page,
  a11y,
}) => {
  const requests = await openStart(page)
  await markPage(page)
  const before = await entryCount(page)
  await tabTo(page, 'About and limits')
  await page.keyboard.press('Enter')

  // S3
  await expect(heading(page, 'About and limits')).toBeFocused()
  await expect(page).toHaveTitle(`About and limits - ${name}`)
  expect(page.url()).toBe(ORIGIN)
  expect(await field(page, 'screen')).toBe('about')
  expect(await entryCount(page)).toBe(before + 1)
  expect(requests).toEqual([])

  // S4
  await expect(page.locator('main h2')).toHaveText(ABOUT_HEADINGS)
  await expect(page.locator('main li')).toHaveText(ABOUT_LINES)
  await a11y.check('about/filled')

  // S5
  await page.goBack()
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  await expect(page).toHaveTitle(`Start - ${name}`)
  expect(await mark(page)).toBe('still here')
  expect(requests).toEqual([])

  // S6
  await page.goForward()
  await expect(heading(page, 'About and limits')).toBeFocused()
  expect(await mark(page)).toBe('still here')
  expect(requests).toEqual([])
})

test('S7 About and limits on About adds no entry and moves focus to the heading', async ({ page, a11y }) => {
  a11y.notApplicable('S7 repeats a step that S4 checks')
  await page.goto('/')
  await tabTo(page, 'About and limits')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'About and limits')).toBeFocused()
  const before = await entryCount(page)
  await tabTo(page, 'About and limits')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'About and limits')).toBeFocused()
  expect(await entryCount(page)).toBe(before)
})

test('S8 Back to start adds an entry', async ({ page, a11y }) => {
  a11y.notApplicable('S8 repeats screens that S1 and S4 check')
  await page.goto('/')
  await tabTo(page, 'About and limits')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'About and limits')).toBeFocused()
  const before = await entryCount(page)
  await tabTo(page, 'Back to start')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  expect(await entryCount(page)).toBe(before + 1)
  expect(await field(page, 'screen')).toBe('start')
})

test('S9 a reload on About opens Start with a new load id', async ({ page, a11y }) => {
  a11y.notApplicable('S9 repeats Start, which S1 checks')
  await page.goto('/')
  await tabTo(page, 'About and limits')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'About and limits')).toBeFocused()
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
  await tabTo(page, 'About and limits')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'About and limits')).toBeFocused()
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
  await expect(page.getByRole('button')).toHaveText(['Go back to Start', 'Reload the page'])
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
    'Work on my money',
    'Start food assistance',
    'Continue my work',
    'Try a fictional example',
    'Print a blank week sheet',
    'Blank sheet to print',
    'About and limits',
  ])
  for (const [label, title] of [
    ['Work on my money', 'A few questions first'],
    ['Start food assistance', 'Choose my assistance route'],
    ['Continue my work', 'Continue my work'],
    ['Try a fictional example', 'Try a fictional example'],
    ['Print a blank week sheet', 'Blank week sheet'],
    ['Blank sheet to print', 'Blank week sheet'],
    ['About and limits', 'About and limits'],
  ] as const) {
    await page.goto('/')
    await expect(heading(page, 'What do you need today?')).toBeVisible()
    await tabTo(page, label)
    await page.keyboard.press('Enter')
    await expect(heading(page, title)).toBeFocused()
    await expect(page.getByText(DEMONSTRATION_LINE)).toBeVisible()
  }
  await expect(page.getByText(DEMONSTRATION_LINE)).toBeVisible()
  await expect(page.getByRole('button')).toHaveText(['Back to start', 'Blank sheet to print', 'About and limits'])
  await pressTab(page)
  await page.keyboard.press('Enter')
  await expect(heading(page, 'What do you need today?')).toBeFocused()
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
  await tabTo(page, 'About and limits')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'About and limits')).toBeFocused()
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
})
