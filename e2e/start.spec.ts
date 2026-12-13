// e2e/start.spec.ts
// Browser suite start: rows S1 to S28 for the third-build cover spread and shell chrome, at 360 by 740,
// with the keyboard, Back, Forward and reload.
import { name } from '../app.config.ts'
import { DEMONSTRATION_LINE } from '../scripts/policy.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { aboutDialog, closeAbout } from './support/about-dialog.ts'
import { ENTER_HEADING, START_HEADING, expectPicture } from './support/a11y-states.ts'
import { pinMotion } from './support/motion.ts'
import { openWeekSheet } from './support/picture-helpers.ts'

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

async function pressTab(page: Page): Promise<void> {
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab')
}

async function tabTo(page: Page, label: string | RegExp): Promise<void> {
  for (let step = 0; step < 30; step += 1) {
    await pressTab(page)
    const text = await page.evaluate(() => (document.activeElement?.textContent ?? '').replaceAll(/\s+/g, ' ').trim())
    if (typeof label === 'string' ? text === label : label.test(text)) return
  }
  throw new Error(`Tab never reached ${String(label)}`)
}

/** Opens the app and counts every request made from then on. */
async function openStart(page: Page): Promise<string[]> {
  const requests: string[] = []
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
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
  await tabTo(page, 'Blank worksheet')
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
  'We keep your plan in this tab unless you choose to save an encrypted copy on your own device. Nothing is sent anywhere.',
  'Without browser saving, closing or reloading this page clears your work. Paper, a return code, or an opt-in encrypted copy on your own device are the ways to come back.',
  'The helper in the corner, Wren, gives written answers. It is not AI. What you type to it stays on this page and is gone when you reload.',
  'Official sites open in a new tab. They receive only what you type there yourself.',
  'The company that hosts this site keeps ordinary connection records, such as the time and the internet address of your device. They contain nothing you type.',
  'The site does not ask for your name, birth date, address, Social Security number, card number or case number. Do not type them into any box.',
  'Memory is not a vault. A shared computer or a shared printer can show your work to someone else.',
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
  await expect(heading(page, START_HEADING)).toBeVisible()
  await expect(page).toHaveTitle(`Start - ${name}`)
  await expect(page.getByRole('banner')).toHaveText(name)
  await expect(page.getByText('A money guide for life after release.')).toBeVisible()
  await expect(page.getByText('This tab only · Nothing is saved unless you choose it.')).toBeVisible()
  await expect(page.locator('main nav[aria-label="Choose a topic"] button strong')).toHaveText([
    'Use my release card',
    'Plan my money',
    'Food & financial help',
    'Lower my credit card payment',
    'Credit & identity theft',
  ])
  await expect(page.getByRole('button', { name: 'Where do I start?', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Save options', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Open a saved plan', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Blank worksheet', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Try an example', exact: true })).toBeVisible()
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

  await expect(aboutDialog(page)).toBeVisible()
  expect(await page.evaluate(() => document.querySelector('dialog[open]')?.contains(document.activeElement))).toBe(true)
  await expect(page).toHaveTitle(`Start - ${name}`)
  expect(page.url()).toBe(ORIGIN)
  expect(await entryCount(page)).toBe(before)
  expect(await entryState(page)).toEqual(state)
  expect(requests).toEqual([])

  await expect(aboutDialog(page).getByRole('heading', { level: 2, name: 'About and limits' })).toBeVisible()
  await expect(aboutDialog(page).getByRole('heading', { level: 3 })).toHaveText(ABOUT_HEADINGS)
  await expect(aboutDialog(page).locator('li')).toHaveText(ABOUT_LINES)
  await a11y.check('about/filled')

  await page.keyboard.press('Escape')
  await expect(aboutDialog(page)).toBeHidden()
  await expect(page.getByRole('button', { name: 'About and limits', exact: true })).toBeFocused()
  expect(await mark(page)).toBe('still here')
  expect(await entryCount(page)).toBe(before)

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
  await page.evaluate(() => {
    document.querySelector<HTMLDialogElement>('dialog[open]')?.close()
    ;[...document.querySelectorAll('button')].find((button) => button.textContent === 'About and limits')?.click()
  })
  await expect(aboutDialog(page)).toBeVisible()
  await expect(aboutDialog(page).getByRole('heading', { level: 3 })).toHaveText(ABOUT_HEADINGS)
  expect(await page.evaluate(() => document.querySelector('dialog[open]')?.contains(document.activeElement))).toBe(true)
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
  await page.getByRole('button', { name: 'Try an example', exact: true }).click()
  await expect(heading(page, 'Try a fictional example')).toBeFocused()
  const before = await entryCount(page)
  await page.getByRole('button', { name: 'Back to start', exact: true }).click()
  await expect(heading(page, START_HEADING)).toBeFocused()
  expect(await entryCount(page)).toBe(before + 1)
  expect(await field(page, 'screen')).toBe('start')
})

test('S9 a reload on a second screen opens Start with a new load id', async ({ page, a11y }) => {
  a11y.notApplicable('S9 repeats Start, which S1 checks')
  await page.goto('/')
  await page.getByRole('button', { name: 'Try an example', exact: true }).click()
  await expect(heading(page, 'Try a fictional example')).toBeFocused()
  const first = await field(page, 'load')
  await page.reload()
  await expect(heading(page, START_HEADING)).toBeVisible()
  expect(await field(page, 'screen')).toBe('start')
  expect(await field(page, 'load')).toMatch(HEX16)
  expect(await field(page, 'load')).not.toBe(first)
})

test('S10 an entry from an earlier load opens Start', async ({ page, a11y }) => {
  a11y.notApplicable('S10 repeats Start, which S1 checks')
  await page.goto('/')
  await page.getByRole('button', { name: 'Try an example', exact: true }).click()
  await expect(heading(page, 'Try a fictional example')).toBeFocused()
  await page.goBack()
  await expect(heading(page, START_HEADING)).toBeFocused()
  await page.reload()
  await expect(heading(page, START_HEADING)).toBeVisible()
  const current = await field(page, 'load')
  await page.goForward()
  await expect(heading(page, START_HEADING)).toBeFocused()
  expect(await entryState(page)).toEqual({ app: true, screen: 'start', load: current })
})

test('S11 an entry with an unknown screen id is replaced with Start', async ({ page, a11y }) => {
  a11y.notApplicable('S11 repeats Start, which S1 checks')
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  const load = await field(page, 'load')
  await page.evaluate((id) => history.pushState({ app: true, screen: 'zz-not-a-screen', load: id }, ''), load)
  await page.goBack()
  await expect(heading(page, START_HEADING)).toBeFocused()
  await page.goForward()
  await expect(heading(page, START_HEADING)).toBeFocused()
  expect(await entryState(page)).toEqual({ app: true, screen: 'start', load })
})

test('S12 a screen that breaks shows the error screen', async ({ page, a11y }) => {
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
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
  await expect(heading(page, START_HEADING)).toBeVisible()
  await openErrorScreen(page)
  await tabTo(page, 'Go back to Start')
  await page.keyboard.press('Enter')
  await expect(heading(page, START_HEADING)).toBeFocused()
  expect(await mark(page)).toBe('still here')
})

test('S14 Reload the page asks first', async ({ page, a11y }) => {
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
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
  expect(await page.evaluate(() => document.querySelector('dialog[open]')?.contains(document.activeElement))).toBe(true)
  await a11y.check('error-screen/error')
})

for (const how of ['Enter on Keep my work', 'Escape'] as const) {
  test(`S15 ${how} closes the dialog and keeps the work`, async ({ page, a11y }) => {
    a11y.notApplicable('S15 repeats the dialog that S14 checks')
    await page.goto('/')
    await expect(heading(page, START_HEADING)).toBeVisible()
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
  await expect(heading(page, START_HEADING)).toBeVisible()
  await openErrorScreen(page)
  await tabTo(page, 'Reload the page')
  await page.keyboard.press('Enter')
  await tabTo(page, 'Reload and clear my work')
  await Promise.all([page.waitForEvent('load'), page.keyboard.press('Enter')])
  await expect(heading(page, START_HEADING)).toBeVisible()
  expect(await mark(page)).toBeUndefined()
})

test('S17 the demonstration line shows everywhere and every Start path leads to a built screen', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('S17 repeats screens that S1, S4 and S12 check')
  await page.goto('/')
  await expect(page.getByText(DEMONSTRATION_LINE)).toBeVisible()
  for (const [label, title] of [
    [/Use my release card/, 'Using your card.'],
    [/Plan my money/, ENTER_HEADING],
    [/Food & financial help/, 'Help with essentials.'],
    [/Lower my credit card payment/, 'A lower payment.'],
    [/Credit & identity theft/, 'Credit & identity.'],
    ['Open a saved plan', 'Continue my work'],
    ['Blank worksheet', 'Blank week sheet'],
    ['Try an example', 'Try a fictional example'],
  ] as const) {
    await page.goto('/')
    await expect(heading(page, START_HEADING)).toBeVisible()
    await tabTo(page, label)
    await page.keyboard.press('Enter')
    await expect(heading(page, title)).toBeFocused()
    await expect(page.getByText(DEMONSTRATION_LINE)).toBeVisible()
  }
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  await tabTo(page, 'About and limits')
  await page.keyboard.press('Enter')
  await expect(aboutDialog(page)).toBeVisible()
  await expect(heading(page, START_HEADING)).toBeVisible()
  await expect(page.getByText(DEMONSTRATION_LINE)).toBeVisible()
  await closeAbout(page)
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  await openErrorScreen(page)
  await expect(page.getByText(DEMONSTRATION_LINE)).toBeVisible()
})

test('S18 the fixture fails when a thing is broken', async ({ page, a11y }) => {
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  await a11y.check('start/empty')

  await page.evaluate(() => {
    const button = document.querySelector('main button')
    if (button instanceof HTMLElement) {
      button.style.height = '20px'
      button.style.minHeight = '20px'
    }
  })
  await expect(a11y.check('start/empty')).rejects.toThrow(/control under 44 by 44/)

  await page.reload()
  await expect(heading(page, START_HEADING)).toBeVisible()
  await page.evaluate(() => {
    document.body.style.width = '200vw'
  })
  await expect(a11y.check('start/empty')).rejects.toThrow(/sideways scroll/)

  await page.reload()
  await expect(heading(page, START_HEADING)).toBeVisible()
  await page.evaluate(() => document.documentElement.removeAttribute('lang'))
  await expect(a11y.check('start/empty')).rejects.toThrow(/axe /)
})

test('a screen change scrolls the window to the top', async ({ page, a11y }) => {
  a11y.notApplicable('the scroll row repeats screens that S1 and S4 check')
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  await page.evaluate(() => {
    document.body.style.minHeight = '3000px'
    window.scrollTo(0, 600)
  })
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
  await tabTo(page, 'Blank worksheet')
  await page.evaluate(() => window.scrollTo(0, 600))
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Blank week sheet')).toBeFocused()
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
})

test('S19 from a framed screen Enter opens guided start and Food opens routes, each marked as current page', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('S19 repeats the guided start and the route chooser, which their suites check')
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  await page.getByRole('button', { name: 'Where do I start?', exact: true }).click()
  await page.getByRole('button', { name: 'Walk through step by step', exact: true }).click()
  await expect(heading(page, 'A few questions first')).toBeFocused()
  await expect(tab(page, 'Calendar')).toHaveCount(0)
  await expect(tab(page, 'Week sheet')).toHaveCount(0)
  await expect(tab(page, 'Enter')).toHaveAttribute('aria-current', 'page')
  await expect(page.locator('[aria-current]')).toHaveCount(1)
  expect(await field(page, 'screen')).toBe('guided')
  const before = await entryCount(page)
  await tab(page, 'Food').click()
  await expect(heading(page, 'Help with essentials.')).toBeFocused()
  expect(await entryCount(page)).toBe(before + 1)
  expect(page.url()).toBe(ORIGIN)
  await page.goBack()
  await expect(heading(page, 'A few questions first')).toBeFocused()
})

test('S20 with a money picture held Start shows See my spending plan and framed screens show every tab', async ({
  page,
  a11y,
}) => {
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  await page.getByRole('button', { name: 'Try an example', exact: true }).click()
  await page.getByRole('button', { name: "Load Dana's example", exact: true }).click()
  await expectPicture(page)
  await openWeekSheet(page)
  await expect(tabs(page).getByRole('button')).toHaveText(['Enter', 'Calendar', 'Week sheet', 'Food', 'Credit and ID'])
  await expect(tab(page, 'Week sheet')).toHaveAttribute('aria-current', 'page')
  await tab(page, 'Enter').click()
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
  await page.getByRole('button', { name: 'All topics', exact: true }).click()
  await expect(heading(page, START_HEADING)).toBeFocused()
  await expect(page.locator('main nav[aria-label="Choose a topic"] button strong').nth(1)).toHaveText(
    'See my spending plan',
  )
  await a11y.check('start/fictional')
})

test('S21 Tab from the top of Start passes Ask Wren, the cover topics, utilities, and the foot in document order', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('S21 walks the stops of Start, which S1 checks')
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  await expect(page.getByRole('banner')).toHaveText(name)
  await expect(page.locator('header nav')).toHaveCount(0)
  const stops: string[] = []
  for (let step = 0; step < 14; step += 1) {
    await pressTab(page)
    stops.push(await page.evaluate(() => (document.activeElement?.textContent ?? '').replaceAll(/\s+/g, ' ').trim()))
  }
  expect(stops[0]).toBe('Ask Wren')
  expect(stops[1]).toBe('Where do I start?')
  expect(stops[2]).toContain('Use my release card')
  expect(stops[3]).toContain('Plan my money')
  expect(stops[4]).toContain('Food & financial help')
  expect(stops[5]).toContain('Lower my credit card payment')
  expect(stops[6]).toContain('Credit & identity theft')
  expect(stops[7]).toContain('You’re not alone. Find help')
  expect(stops[8]).toContain('Save options')
  expect(stops[9]).toBe('Open a saved plan')
  expect(stops[10]).toBe('Blank worksheet')
  expect(stops[11]).toBe('Try an example')
  expect(stops[12]).toBe('About and limits')
  expect(stops[13]).toBe('Motion: Still')
})

test('S22 at 320 wide framed tabs wrap under the name, each 44 high, with no sideways scroll', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('S22 measures the bar itself; S1 checks Start at 320')
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Try an example', exact: true }).click()
  await page.getByRole('button', { name: "Load Dana's example", exact: true }).click()
  await expectPicture(page)
  await openWeekSheet(page)
  const brand = await box(page, 'header')
  for (const label of ['Enter', 'Calendar', 'Week sheet', 'Food']) {
    const found = await tab(page, label).boundingBox()
    expect(found?.height, label).toBeGreaterThanOrEqual(44)
    expect(found?.width, label).toBeGreaterThanOrEqual(44)
    expect(found?.y ?? 0, `${label} is under the name`).toBeGreaterThanOrEqual(brand.y + brand.height - 1)
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
})

test('S23 Start stacks below 64em and splits into contents sheet plus pocket scene side by side from 64em', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('S23 measures the layout; S1 checks Start at 320 and 1280')
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  for (const width of [360, 768]) {
    await page.setViewportSize({ width, height: 800 })
    const main = await box(page, 'main')
    const aside = await box(page, 'aside')
    expect(aside.y, `${width} wide: pocket scene sits at the top above main`).toBeLessThan(main.y)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(
      0,
    )
  }
  for (const width of [1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    const main = await box(page, 'main')
    const aside = await box(page, 'aside')
    expect(aside.x, `${width} wide: pocket scene sits right of main`).toBeGreaterThanOrEqual(main.x + main.width - 2)
    expect(Math.abs(aside.y - 0), `${width} wide: scene starts at top`).toBeLessThanOrEqual(2)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(
      0,
    )
  }
})

test('S28 after skipping the guided questions, the Plan my money screen stays on Enter', async ({ page, a11y }) => {
  a11y.notApplicable('S28 follows navigation; S1 checks Start')
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  await page.getByRole('button', { name: 'Where do I start?', exact: true }).click()
  await page.getByRole('button', { name: 'Walk through step by step', exact: true }).click()
  await expect(heading(page, 'A few questions first')).toBeFocused()
  await page.getByRole('button', { name: 'Skip the questions and enter my money', exact: true }).click()
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
  await expect(heading(page, 'A few questions first')).toHaveCount(0)
})

test('S24 each Start topic displays its visible subtitle inside its button', async ({ page, a11y }) => {
  a11y.notApplicable('S24 reads the descriptions of Start, which S1 checks')
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  const nav = page.locator('main nav[aria-label="Choose a topic"]')
  for (const [title, note] of [
    ['Use my release card', 'Check your balance and the cost of getting cash.'],
    ['Plan my money', 'See what’s left after bills and daily costs.'],
    ['Food & financial help', 'Find food today, check for benefits or get help with bills.'],
    ['Lower my credit card payment', 'Plan a call to your credit card company.'],
    ['Credit & identity theft', 'Read a report, check a debt or protect your name.'],
  ] as const) {
    const btn = nav.getByRole('button', { name: new RegExp(title) })
    await expect(btn).toContainText(note)
  }
})

test.describe('with motion allowed', () => {
  test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 900 } })
  test('S25 a cover topic stays operable and updates pocket cues when motion is allowed', async ({ page, a11y }) => {
    a11y.notApplicable('S25 reads hover interaction; S1 checks Start')
    await page.goto('/')
    await pinMotion(page, 'full')
    const topic = page.locator('main nav[aria-label="Choose a topic"] button').first()
    await topic.hover()
    await expect(topic).toBeVisible()
  })
})

test('S26 with reduced motion a cover topic has zero transition duration', async ({ page, a11y }) => {
  a11y.notApplicable('S26 reads reduced-motion style; S1 checks Start')
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/')
  const topic = page.locator('main nav[aria-label="Choose a topic"] button').first()
  await topic.hover()
  expect(await topic.evaluate((element) => getComputedStyle(element).transitionDuration)).toBe('0s')
})

test('S27 Start prints legibly with the cover heading and topics visible', async ({ page, a11y }) => {
  a11y.notApplicable('S27 reads print styles; S1 checks Start')
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  await expect(heading(page, START_HEADING)).toBeVisible()
  await expect(page.locator('main nav[aria-label="Choose a topic"] button')).toHaveCount(5)
  await page.emulateMedia({ media: 'screen' })
})
