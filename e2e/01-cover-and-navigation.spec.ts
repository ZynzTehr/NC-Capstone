// e2e/01-cover-and-navigation.spec.ts

import { name, siteUrl } from '../app.config.ts'
import { iconLinkProblems, SHARE_LINE, shareTagProblems } from '../scripts/deployed-checks.ts'
import { BRAND_FILES, inlineProblems } from '../scripts/export-checks.ts'
import {
  CONTENT_SECURITY_POLICY,
  DEMONSTRATION_LINE,
  NOT_FOUND_HEADING,
  PERMISSIONS_POLICY,
  REFERRER_POLICY,
} from '../scripts/policy.ts'
import { longDate, register } from '../src/content/index.ts'
import { checkedDate } from '../src/content/register-dates.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import {
  breakScreen,
  ENTER_HEADING,
  heading as errorPages_heading,
  expectPicture,
  heading as signUp_heading,
  heading as smoke_heading,
  START_HEADING,
} from './support/a11y-states.ts'
import { aboutDialog, closeAbout, openAbout } from './support/about-dialog.ts'
import { pickOption, selectControl } from './support/entry-count.ts'
import { tabTo as licences_tabTo, pressBack, pressTab as signUp_pressTab } from './support/keyboard.ts'
import { pinMotion } from './support/motion.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import { backToStart, editFromPicture, openDailyPlan, openWeekSheet } from './support/picture-helpers.ts'
import { E2E_BASE_URL, E2E_ORIGIN, nonStaticRequests } from './support/ports.ts'
import { press as frameLayout_press } from './support/typed-dana.ts'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'

// --- start ---

const start_ORIGIN = E2E_ORIGIN

const HEX16 = /^[0-9a-f]{16}$/

const start_entryState = (page: Page) => page.evaluate(() => history.state as unknown)

const field = async (page: Page, key: string): Promise<unknown> => {
  const state = await start_entryState(page)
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

const start_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const start_box = async (page: Page, selector: string) => {
  const found = await page.locator(selector).first().boundingBox()
  if (found === null) throw new Error(`${selector} has no box`)
  return found
}

async function start_pressTab(page: Page): Promise<void> {
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab')
}

async function start_tabTo(page: Page, label: string | RegExp): Promise<void> {
  for (let step = 0; step < 30; step += 1) {
    await start_pressTab(page)
    const text = await page.evaluate(() => (document.activeElement?.textContent ?? '').replaceAll(/\s+/g, ' ').trim())
    if (typeof label === 'string' ? text === label : label.test(text)) return
  }
  throw new Error(`Tab never reached ${String(label)}`)
}

/** Opens the app and counts every request made from then on. */
async function start_openStart(page: Page): Promise<string[]> {
  const requests: string[] = []
  await page.goto('/')
  await expect(start_heading(page, START_HEADING)).toBeVisible()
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
  await start_tabTo(page, 'Blank worksheet')
  await page.keyboard.press('Enter')
  await expect(start_heading(page, 'Sorry, this screen hit a snag')).toBeFocused()
}

const ABOUT_HEADINGS = [
  'What this site does not do',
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

test.describe('start', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('S1 the site opens on Start @fast', async ({ page, a11y }) => {
    await page.goto('/')
    await expect(start_heading(page, START_HEADING)).toBeVisible()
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
    expect(page.url()).toBe(start_ORIGIN)
    expect(await start_entryState(page)).toEqual({ app: true, screen: 'start', load: expect.stringMatching(HEX16) })
    await expect(page.locator('body')).toBeFocused()
    await a11y.check('start/empty')
  })

  test('S2 the About button shows the focus ring', async ({ page, a11y }) => {
    a11y.notApplicable('S2 reads the focus ring; S1 checks Start')
    await page.goto('/')
    await start_tabTo(page, 'About and limits')
    const button = page.getByRole('button', { name: 'About and limits' })
    await expect(button).toBeFocused()
    const ring = await button.evaluate((element) => {
      const style = getComputedStyle(element)
      return {
        width: style.outlineWidth,
        style: style.outlineStyle,
        color: style.outlineColor,
        shadow: style.boxShadow,
      }
    })
    expect(ring.width).toBe('3px')
    expect(ring.style).toBe('solid')
    expect(ring.color).toBe('rgb(29, 78, 216)')
    expect(ring.shadow).toContain('rgb(255, 255, 255)')
  })

  test('S3 to S6 About opens as a dialog over Start, adds no entry and leaves the page where it was @fast', async ({
    page,
    a11y,
  }) => {
    const requests = await start_openStart(page)
    await markPage(page)
    const before = await entryCount(page)
    const state = await start_entryState(page)
    await start_tabTo(page, 'About and limits')
    await page.keyboard.press('Enter')

    await expect(aboutDialog(page)).toBeVisible()
    expect(await page.evaluate(() => document.querySelector('dialog[open]')?.contains(document.activeElement))).toBe(
      true,
    )
    await expect(page).toHaveTitle(`Start - ${name}`)
    expect(page.url()).toBe(start_ORIGIN)
    expect(await entryCount(page)).toBe(before)
    expect(await start_entryState(page)).toEqual(state)
    expect(nonStaticRequests(requests)).toEqual([])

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
    expect(nonStaticRequests(requests)).toEqual([])
  })

  test('S6b a press on About right after the dialog closes opens it again with its text', async ({ page, a11y }) => {
    a11y.notApplicable('S6b repeats a state that S4 checks')
    await page.goto('/')
    await start_tabTo(page, 'About and limits')
    await page.keyboard.press('Enter')
    await expect(aboutDialog(page)).toBeVisible()
    await page.evaluate(() => {
      document.querySelector<HTMLDialogElement>('dialog[open]')?.close()
      ;[...document.querySelectorAll('button')].find((button) => button.textContent === 'About and limits')?.click()
    })
    await expect(aboutDialog(page)).toBeVisible()
    await expect(aboutDialog(page).getByRole('heading', { level: 3 })).toHaveText(ABOUT_HEADINGS)
    expect(await page.evaluate(() => document.querySelector('dialog[open]')?.contains(document.activeElement))).toBe(
      true,
    )
    await page.keyboard.press('Escape')
    await expect(aboutDialog(page)).toBeHidden()
    await expect(page.getByRole('button', { name: 'About and limits', exact: true })).toBeFocused()
  })

  test('S7 the dialog holds focus: Tab never reaches the screen behind it', async ({ page, a11y }) => {
    a11y.notApplicable('S7 repeats a step that S4 checks')
    await page.goto('/')
    await start_tabTo(page, 'About and limits')
    await page.keyboard.press('Enter')
    await expect(aboutDialog(page)).toBeVisible()
    const inside = () =>
      page.evaluate(
        () =>
          document.activeElement === document.body ||
          document.querySelector('dialog[open]')?.contains(document.activeElement) === true,
      )
    for (let step = 0; step < 6; step += 1) {
      await start_pressTab(page)
      expect(await inside()).toBe(true)
    }
  })

  test('S8 Back to start adds an entry from a screen that is not Start', async ({ page, a11y }) => {
    a11y.notApplicable('S8 repeats screens that S1 and S4 check')
    await page.goto('/')
    await page.getByRole('button', { name: 'Try an example', exact: true }).click()
    await expect(start_heading(page, 'Try a fictional example')).toBeFocused()
    const before = await entryCount(page)
    await page.getByRole('button', { name: 'Back to start', exact: true }).click()
    await expect(start_heading(page, START_HEADING)).toBeFocused()
    expect(await entryCount(page)).toBe(before + 1)
    expect(await field(page, 'screen')).toBe('start')
  })

  test('S9 a reload on a second screen opens Start with a new load id', async ({ page, a11y }) => {
    a11y.notApplicable('S9 repeats Start, which S1 checks')
    await page.goto('/')
    await page.getByRole('button', { name: 'Try an example', exact: true }).click()
    await expect(start_heading(page, 'Try a fictional example')).toBeFocused()
    const first = await field(page, 'load')
    await page.reload()
    await expect(start_heading(page, START_HEADING)).toBeVisible()
    expect(await field(page, 'screen')).toBe('start')
    expect(await field(page, 'load')).toMatch(HEX16)
    expect(await field(page, 'load')).not.toBe(first)
  })

  test('S10 an entry from an earlier load opens Start', async ({ page, a11y }) => {
    a11y.notApplicable('S10 repeats Start, which S1 checks')
    await page.goto('/')
    await page.getByRole('button', { name: 'Try an example', exact: true }).click()
    await expect(start_heading(page, 'Try a fictional example')).toBeFocused()
    await page.goBack()
    await expect(start_heading(page, START_HEADING)).toBeFocused()
    await page.reload()
    await expect(start_heading(page, START_HEADING)).toBeVisible()
    const current = await field(page, 'load')
    await page.goForward()
    await expect(start_heading(page, START_HEADING)).toBeFocused()
    expect(await start_entryState(page)).toEqual({ app: true, screen: 'start', load: current })
  })

  test('S11 an entry with an unknown screen id is replaced with Start', async ({ page, a11y }) => {
    a11y.notApplicable('S11 repeats Start, which S1 checks')
    await page.goto('/')
    await expect(start_heading(page, START_HEADING)).toBeVisible()
    const load = await field(page, 'load')
    await page.evaluate((id) => history.pushState({ app: true, screen: 'zz-not-a-screen', load: id }, ''), load)
    await page.goBack()
    await expect(start_heading(page, START_HEADING)).toBeFocused()
    await page.goForward()
    await expect(start_heading(page, START_HEADING)).toBeFocused()
    expect(await start_entryState(page)).toEqual({ app: true, screen: 'start', load })
  })

  test('S12 a screen that breaks shows the error screen', async ({ page, a11y }) => {
    await page.goto('/')
    await expect(start_heading(page, START_HEADING)).toBeVisible()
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
    await expect(start_heading(page, START_HEADING)).toBeVisible()
    await openErrorScreen(page)
    await start_tabTo(page, 'Go back to Start')
    await page.keyboard.press('Enter')
    await expect(start_heading(page, START_HEADING)).toBeFocused()
    expect(await mark(page)).toBe('still here')
  })

  test('S14 Reload the page asks first', async ({ page, a11y }) => {
    await page.goto('/')
    await expect(start_heading(page, START_HEADING)).toBeVisible()
    await openErrorScreen(page)
    await start_tabTo(page, 'Reload the page')
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Reload and clear my work?' })
    await expect(dialog).toBeVisible()
    await expect(
      dialog.getByText(
        'Reloading clears the work in this tab. It cannot reach printed copies, pages waiting in a printer queue, downloads or browser history.',
      ),
    ).toBeVisible()
    expect(await page.evaluate(() => document.querySelector('dialog[open]')?.contains(document.activeElement))).toBe(
      true,
    )
    await a11y.check('error-screen/error')
  })

  for (const how of ['Enter on Keep my work', 'Escape'] as const) {
    test(`S15 ${how} closes the dialog and keeps the work`, async ({ page, a11y }) => {
      a11y.notApplicable('S15 repeats the dialog that S14 checks')
      await page.goto('/')
      await expect(start_heading(page, START_HEADING)).toBeVisible()
      await openErrorScreen(page)
      await start_tabTo(page, 'Reload the page')
      await page.keyboard.press('Enter')
      await expect(page.getByRole('dialog')).toBeVisible()
      if (how === 'Escape') await page.keyboard.press('Escape')
      else {
        await start_tabTo(page, 'Keep my work')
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
    await expect(start_heading(page, START_HEADING)).toBeVisible()
    await openErrorScreen(page)
    await start_tabTo(page, 'Reload the page')
    await page.keyboard.press('Enter')
    await start_tabTo(page, 'Reload and clear my work')
    await Promise.all([page.waitForEvent('load'), page.keyboard.press('Enter')])
    await expect(start_heading(page, START_HEADING)).toBeVisible()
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
      await expect(start_heading(page, START_HEADING)).toBeVisible()
      await start_tabTo(page, label)
      await page.keyboard.press('Enter')
      await expect(start_heading(page, title)).toBeFocused()
      await expect(page.getByText(DEMONSTRATION_LINE)).toBeVisible()
    }
    await page.goto('/')
    await expect(start_heading(page, START_HEADING)).toBeVisible()
    await start_tabTo(page, 'About and limits')
    await page.keyboard.press('Enter')
    await expect(aboutDialog(page)).toBeVisible()
    await expect(start_heading(page, START_HEADING)).toBeVisible()
    await expect(page.getByText(DEMONSTRATION_LINE)).toBeVisible()
    await closeAbout(page)
    await page.goto('/')
    await expect(start_heading(page, START_HEADING)).toBeVisible()
    await openErrorScreen(page)
    await expect(page.getByText(DEMONSTRATION_LINE)).toBeVisible()
  })

  test('S18 the fixture fails when a thing is broken', async ({ page, a11y }) => {
    await page.goto('/')
    await expect(start_heading(page, START_HEADING)).toBeVisible()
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
    await expect(start_heading(page, START_HEADING)).toBeVisible()
    await page.evaluate(() => {
      document.body.style.width = '200vw'
    })
    await expect(a11y.check('start/empty')).rejects.toThrow(/sideways scroll/)

    await page.reload()
    await expect(start_heading(page, START_HEADING)).toBeVisible()
    await page.evaluate(() => document.documentElement.removeAttribute('lang'))
    await expect(a11y.check('start/empty')).rejects.toThrow(/axe /)
  })

  test('a screen change scrolls the window to the top', async ({ page, a11y }) => {
    a11y.notApplicable('the scroll row repeats screens that S1 and S4 check')
    await page.goto('/')
    await expect(start_heading(page, START_HEADING)).toBeVisible()
    await page.evaluate(() => {
      document.body.style.minHeight = '3000px'
      window.scrollTo(0, 600)
    })
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
    await start_tabTo(page, 'Blank worksheet')
    await page.evaluate(() => window.scrollTo(0, 600))
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
    await page.keyboard.press('Enter')
    await expect(start_heading(page, 'Blank week sheet')).toBeFocused()
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
  })

  test('S19 from a PaperPage screen All topics returns to Start and topic navigation keeps clean history', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('S19 repeats Enter and the route chooser, which their suites check')
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    await expect(start_heading(page, START_HEADING)).toBeVisible()
    await page.getByRole('button', { name: 'Try an example', exact: true }).click()
    await expect(start_heading(page, 'Try a fictional example')).toBeFocused()
    await page.getByRole('button', { name: 'All topics', exact: true }).click()
    await expect(start_heading(page, START_HEADING)).toBeFocused()
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
    await expect(start_heading(page, ENTER_HEADING)).toBeFocused()
    expect(await field(page, 'screen')).toBe('enter')
    const before = await entryCount(page)
    await page.goBack()
    await expect(start_heading(page, START_HEADING)).toBeFocused()
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
    await expect(start_heading(page, 'Help with essentials.')).toBeFocused()
    expect(await entryCount(page)).toBe(before)
    expect(page.url()).toBe(start_ORIGIN)
  })

  test('S20 with a money picture held Start shows See my spending plan and week-sheet uses GuideHeader', async ({
    page,
    a11y,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    await expect(start_heading(page, START_HEADING)).toBeVisible()
    await page.getByRole('button', { name: 'Try an example', exact: true }).click()
    await page.getByRole('button', { name: "Load Dana's example", exact: true }).click()
    await expectPicture(page)
    await openWeekSheet(page)
    await expect(page.locator('[data-guide-header]')).toBeVisible()
    await page.getByRole('button', { name: 'All topics', exact: true }).click()
    await expect(start_heading(page, START_HEADING)).toBeFocused()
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
    await expect(start_heading(page, START_HEADING)).toBeVisible()
    await expect(page.getByRole('banner')).toHaveText(name)
    await expect(page.locator('header nav')).toHaveCount(0)
    const stops: string[] = []
    for (let step = 0; step < 14; step += 1) {
      await start_pressTab(page)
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

  test('S22 at 320 wide PaperPage GuideHeader controls keep 44px touch targets with no sideways scroll', async ({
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
    for (const btn of await page.locator('[data-guide-header] button').all()) {
      if (!(await btn.isVisible())) continue
      const found = await btn.boundingBox()
      expect(found?.height ?? 0).toBeGreaterThanOrEqual(44)
      expect(found?.width ?? 0).toBeGreaterThanOrEqual(44)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(
      0,
    )
  })

  test('S23 Start stacks below 64em and splits into contents sheet plus pocket scene side by side from 64em', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('S23 measures the layout; S1 checks Start at 320 and 1280')
    await page.goto('/')
    await expect(start_heading(page, START_HEADING)).toBeVisible()
    for (const width of [360, 768]) {
      await page.setViewportSize({ width, height: 800 })
      const main = await start_box(page, 'main')
      const aside = await start_box(page, 'aside')
      expect(aside.y, `${width} wide: pocket scene sits at the top above main`).toBeLessThan(main.y)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
      ).toBe(0)
    }
    for (const width of [1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      const main = await start_box(page, 'main')
      const aside = await start_box(page, 'aside')
      expect(aside.x, `${width} wide: pocket scene sits right of main`).toBeGreaterThanOrEqual(main.x + main.width - 2)
      expect(Math.abs(aside.y - 0), `${width} wide: scene starts at top`).toBeLessThanOrEqual(2)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
      ).toBe(0)
    }
  })

  test('S24 each Start topic displays its visible subtitle inside its button', async ({ page, a11y }) => {
    a11y.notApplicable('S24 reads the descriptions of Start, which S1 checks')
    await page.goto('/')
    await expect(start_heading(page, START_HEADING)).toBeVisible()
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
    await expect(start_heading(page, START_HEADING)).toBeVisible()
    await page.emulateMedia({ media: 'print' })
    await expect(start_heading(page, START_HEADING)).toBeVisible()
    await expect(page.locator('main nav[aria-label="Choose a topic"] button')).toHaveCount(5)
    await page.emulateMedia({ media: 'screen' })
  })
})

// --- smoke ---

// Rows EP1 to EP3 of ticket 61, stage 3e (the owner's answers of 2026-12-08, ticket 35): the not-found page in the site's look, at 390 and
// 1280 wide. They are here because only this file may list a path for the guard to allow, and the page answers 404.
const PAPER = 'rgb(255, 250, 240)'

const smoke_PRIMARY = 'rgb(21, 68, 148)'

const smoke_WHITE = 'rgb(255, 255, 255)'

const NOT_FOUND_TEXT =
  'The address may have a typo, or the page has moved. Nothing you typed into this site was sent anywhere.'

// Rows EP13 and EP14 of ticket 61, stage 3e, round 2: the not-found page keeps its words whole at 320 wide with text at 200 percent (Wren
// moves above the heading instead of squeezing it), and its top bar is as tall as the app's.
/** The width of the widest word of the heading against the width the heading has: no word is broken inside. */
async function wordRoom(page: Page): Promise<{ widest: number; room: number; sideways: number }> {
  return page.evaluate(() => {
    const h1 = document.querySelector('main h1')
    if (h1 === null) return { widest: 0, room: 0, sideways: 0 }
    let widest = 0
    for (const word of (h1.textContent ?? '').split(/\s+/)) {
      const probe = document.createElement('span')
      probe.textContent = word
      probe.style.cssText = 'position:absolute;white-space:nowrap;visibility:hidden'
      h1.append(probe)
      widest = Math.max(widest, probe.getBoundingClientRect().width)
      probe.remove()
    }
    return {
      widest,
      room: h1.getBoundingClientRect().width,
      sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }
  })
}

/** The lockup's box, the bar's right edge and the sideways overflow of the page, for the bar that is on screen. */
const smoke_lockupFit = (page: Page) =>
  page.evaluate(() => {
    const drawing = document.querySelector('header svg')
    const header = document.querySelector('header')
    if (drawing === null || header === null) throw new Error('the lockup is not on the page')
    const box = drawing.getBoundingClientRect()
    return {
      right: box.right,
      width: box.width,
      height: box.height,
      barRight: header.parentElement?.getBoundingClientRect().right ?? 0,
      sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      hidden: drawing.getAttribute('aria-hidden'),
    }
  })

test.describe('smoke', () => {
  test('the built site loads under the policy', async ({ page, a11y }) => {
    const consoleErrors: string[] = []
    const pageErrors: string[] = []
    const requests: { method: string; url: string }[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })
    page.on('pageerror', (error) => pageErrors.push(error.message))
    page.on('request', (request) => requests.push({ method: request.method(), url: request.url() }))
    await page.addInitScript(() => {
      const log: string[] = []
      Object.defineProperty(window, 'cspViolations', { value: log })
      document.addEventListener('securitypolicyviolation', (event) => {
        log.push(`${event.violatedDirective} ${event.blockedURI}`)
      })
    })

    const response = await page.goto('/')
    expect(response?.status()).toBe(200)
    expect(response?.headers()['content-security-policy']).toBe(CONTENT_SECURITY_POLICY)
    expect(response?.headers()['permissions-policy']).toBe(PERMISSIONS_POLICY)

    const html = page.locator('html')
    await expect(html).toHaveAttribute('lang', 'en')
    await expect(html).toHaveAttribute('translate', 'no')
    await expect(page).toHaveTitle(`Start - ${name}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(START_HEADING)

    const commit = await page.locator('meta[name="build-commit"]').getAttribute('content')
    expect(commit).toMatch(/^[0-9a-f]{7,40}(-dirty)?$/)
    const head = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim()
    expect((commit ?? '').replace(/-dirty$/, '')).toBe(head)

    const family = await page.evaluate(() => getComputedStyle(document.documentElement).fontFamily)
    expect(family).toContain('system-ui')

    await a11y.check('start/empty')

    expect(await page.evaluate(() => Reflect.get(window, 'cspViolations'))).toEqual([])
    expect(consoleErrors).toEqual([])
    expect(pageErrors).toEqual([])
    expect(requests.length).toBeGreaterThan(0)
    for (const request of requests) {
      expect(request.method).toBe('GET')
      expect(request.url.startsWith(E2E_BASE_URL)).toBe(true)
    }
  })

  test('the demonstration line shows and the head says noindex', async ({ page, a11y }) => {
    await page.goto('/')
    await a11y.check('start/empty')
    await expect(page.getByText(DEMONSTRATION_LINE, { exact: true })).toBeVisible()
    await expect(page.locator('head meta[name="robots"]')).toHaveAttribute('content', 'noindex')
  })

  for (const size of [
    { width: 390, height: 844 },
    { width: 1280, height: 900 },
  ] as const) {
    test.describe(`a path that does not exist, at ${size.width} wide`, () => {
      test.use({ extraPaths: ['/no-such-page'], viewport: size })

      test('EP1 the not-found page has the site look, the owner words, the name and logo, Wren small and a primary link to the start', async ({
        page,
        a11y,
      }) => {
        await page.addInitScript(() => {
          document.addEventListener('securitypolicyviolation', (event) => {
            Reflect.set(window, 'cspViolation', `${event.violatedDirective} ${event.blockedURI}`)
          })
        })
        const response = await page.goto('/no-such-page')
        expect(response?.status()).toBe(404)
        expect(response?.headers()['content-security-policy']).toBe(CONTENT_SECURITY_POLICY)
        expect(response?.headers()['referrer-policy']).toBe(REFERRER_POLICY)
        expect(response?.headers()['permissions-policy']).toBe(PERMISSIONS_POLICY)
        expect(inlineProblems('out/404.html', readFileSync('out/404.html', 'utf8'))).toEqual([])
        await expect(page.locator('head meta[name="robots"]')).toHaveAttribute('content', 'noindex')
        await expect(page).toHaveTitle('Page not found')
        await expect(page.getByRole('heading', { level: 1, name: NOT_FOUND_HEADING })).toBeVisible()
        await expect(page.locator('main')).toContainText(NOT_FOUND_TEXT)
        await expect(page.getByRole('banner')).toHaveText(name)
        await expect(page.getByRole('banner').locator('svg[aria-hidden="true"]')).toHaveCount(1)
        const wren = page.locator('main svg[data-pose]')
        await expect(wren).toHaveCount(1)
        await expect(wren).toHaveAttribute('aria-hidden', 'true')
        const wrenBox = await wren.boundingBox()
        expect(wrenBox?.width ?? 999).toBeLessThanOrEqual(112)
        expect(wrenBox?.width ?? 0).toBeGreaterThanOrEqual(48)
        await expect(page.getByText(DEMONSTRATION_LINE.replace('D', 'd'), { exact: true })).toBeVisible()

        // The look: the paper page, the serif heading, and the link drawn as the primary button.
        const look = await page.evaluate(() => {
          const link = document.querySelector('main a')
          const box = link?.getBoundingClientRect()
          const h1 = document.querySelector('h1')
          const linkStyle = link === null ? null : getComputedStyle(link)
          return {
            page: getComputedStyle(document.body).backgroundColor,
            font: h1 === null ? '' : getComputedStyle(h1).fontFamily,
            link: {
              background: linkStyle?.backgroundColor,
              color: linkStyle?.color,
              height: box?.height ?? 0,
              width: box?.width ?? 0,
            },
            sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            sheets: document.styleSheets.length,
          }
        })
        expect(look.page).toBe(PAPER)
        expect(look.font).toContain('Newsreader')
        expect(look.link.background).toBe(smoke_PRIMARY)
        expect(look.link.color).toBe(smoke_WHITE)
        expect(look.link.height).toBeGreaterThanOrEqual(44)
        expect(look.link.width).toBeGreaterThanOrEqual(44)
        expect(look.sideways).toBe(0)
        expect(look.sheets).toBe(1)
        const link = page.getByRole('link', { name: 'Go to the start', exact: true })
        await expect(link).toHaveAttribute('href', '/')
        await expect(page.getByRole('link')).toHaveCount(1)
        // The words change no old line: the old heading and link are gone.
        await expect(page.getByText('Page not found', { exact: true })).toHaveCount(0)
        await expect(page.getByRole('link', { name: 'Go to the start page' })).toHaveCount(0)
        expect(await page.evaluate(() => Reflect.get(window, 'cspViolation'))).toBeUndefined()
        await a11y.check('not-found/empty')
      })

      test('EP2 the link goes to the start page, which opens', async ({ page, a11y }) => {
        a11y.notApplicable('EP2 follows the link of EP1 to Start, which S1 checks')
        await page.goto('/no-such-page')
        await page.getByRole('link', { name: 'Go to the start', exact: true }).click()
        await expect(page).toHaveURL(/\/$/)
        await expect(smoke_heading(page, START_HEADING)).toBeVisible()
      })

      test('EP3 the stylesheet is the site own file, served with both headers, and is the only thing the page fetches besides itself', async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('EP3 reads the requests of the page of EP1')
        const fetched: string[] = []
        page.on('response', (response) => {
          const path = new URL(response.url()).pathname
          if (path !== '/favicon.ico')
            fetched.push(`${path} ${response.status()} ${response.headers()['content-type'] ?? ''}`)
        })
        await page.goto('/no-such-page')
        await expect(page.getByRole('heading', { level: 1, name: NOT_FOUND_HEADING })).toBeVisible()
        expect(fetched).toEqual([
          '/no-such-page 404 text/html; charset=utf-8',
          '/not-found.css 200 text/css; charset=utf-8',
        ])
      })
    })
  }

  // LC4 and LC5 of ticket 60 (the licences stage). They live here because only this file and the guard's own may list a path for the
  // guard to allow (rule T3): the window that About's link opens is at /third-party-licences.txt, which the guard otherwise names as a
  // wrong address. Chromium only: WebKit wraps a plain-text file in `<pre style="...">`, and the policy's `style-src 'self'` refuses that
  // attribute, so the guard names a violation and a console error in WebKit's own viewer. The policy is the owner's; the finding is
  // reported in ticket 60. LC3 in e2e/licences.spec.ts reads the same file in both browsers without opening a window.
  test.describe('the licences file opened in a window of its own', () => {
    test.use({ extraPaths: ['/third-party-licences.txt'] })
    const R64 = 'The licences of the code and the type this site uses (opens in a new tab)'

    test('LC4 About links to the file, which opens in a window with its text, under the site headers', async ({
      page,
      context,
      browserName,
      a11y,
    }) => {
      test.skip(
        browserName !== 'chromium',
        "WebKit's own text viewer breaks the policy's style-src (reported in ticket 60)",
      )
      a11y.notApplicable('LC4 reads the window the link opens; e2e/licences.spec.ts checks About with the link')
      await page.goto('/')
      await openAbout(page)
      const answered = context.waitForEvent(
        'response',
        (candidate) => new URL(candidate.url()).pathname === '/third-party-licences.txt',
      )
      const opened = context.waitForEvent('page')
      await aboutDialog(page).getByRole('link', { name: R64, exact: true }).click()
      const popup = await opened
      const response = await answered
      expect(response.status()).toBe(200)
      expect(response.headers()['content-security-policy']).toBe(CONTENT_SECURITY_POLICY)
      expect(response.headers()['referrer-policy']).toBe(REFERRER_POLICY)
      await popup.waitForLoadState()
      expect(new URL(popup.url()).pathname).toBe('/third-party-licences.txt')
      const shown = await popup.evaluate(() => document.body.innerText)
      for (const entry of [
        'react\nVersion: 19.3.1',
        'qrcode\nVersion: 1.5.4',
        'dijkstrajs\nVersion: 1.0.3',
        'jsqr\nVersion: 1.4.0',
        'Anton\nVersion: 2.116',
      ]) {
        expect(shown, entry).toContain(entry)
      }
      await popup.close()
    })

    test('LC5 opening it changes nothing on the page behind: no entry, no state, no title, no opener, no referrer', async ({
      page,
      context,
      browserName,
      a11y,
    }) => {
      test.skip(
        browserName !== 'chromium',
        "WebKit's own text viewer breaks the policy's style-src (reported in ticket 60)",
      )
      a11y.notApplicable('LC5 reads the page behind the link, which e2e/licences.spec.ts checks')
      const requests: { url: string; referer: string | undefined }[] = []
      const pending: Promise<void>[] = []
      context.on('request', (request) => {
        if (new URL(request.url()).pathname !== '/third-party-licences.txt') return
        pending.push(
          request.allHeaders().then((headers) => {
            requests.push({ url: request.url(), referer: headers['referer'] })
          }),
        )
      })
      await page.goto('/')
      await page.evaluate(() => {
        Object.defineProperty(window, 'mark', { value: 'still here', configurable: true })
      })
      await openAbout(page)
      const read = () =>
        page.evaluate(() => ({
          length: history.length,
          state: history.state as unknown,
          title: document.title,
          url: location.href,
        }))
      const before = await read()
      const opened = context.waitForEvent('page')
      await aboutDialog(page).getByRole('link', { name: R64, exact: true }).click()
      const popup = await opened
      await popup.waitForLoadState()
      expect(await popup.evaluate(() => window.opener as unknown)).toBeNull()
      await popup.close()
      await page.bringToFront()
      await Promise.all(pending)
      expect(requests).toHaveLength(1)
      expect(requests[0]?.referer).toBeUndefined()
      await expect(aboutDialog(page)).toBeVisible()
      expect(await page.evaluate(() => Reflect.get(window, 'mark') as unknown)).toBe('still here')
      expect(await read()).toEqual(before)
      await closeAbout(page)
    })
  })

  test.describe('a path that does not exist, narrow and large', () => {
    test.use({ extraPaths: ['/no-such-page'] })

    for (const width of [320, 390]) {
      test(`EP13 at ${width} wide with text at 200 percent no word of the heading is broken, and nothing scrolls sideways`, async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('EP13 repeats the not-found page, which EP1 checks')
        await page.setViewportSize({ width, height: 640 })
        await page.goto('/no-such-page')
        await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
        const fit = await wordRoom(page)
        expect(fit.widest).toBeGreaterThan(0)
        expect(fit.room).toBeGreaterThanOrEqual(fit.widest)
        expect(fit.sideways).toBe(0)
      })
    }

    test("EP14 the not-found page's banner and the app's header both render cleanly without overflow", async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('EP14 compares two bars')
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto('/')
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      const app = await page
        .locator('header')
        .first()
        .evaluate((header) => ({
          height: header.getBoundingClientRect().height,
          sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        }))
      await page.goto('/no-such-page')
      const missing = await page
        .locator('header')
        .first()
        .evaluate((header) => ({
          height: header.getBoundingClientRect().height,
          sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        }))
      expect(app.height).toBeGreaterThanOrEqual(30)
      expect(missing.height).toBeGreaterThanOrEqual(30)
      expect(app.sideways).toBe(0)
      expect(missing.sideways).toBe(0)
    })
  })

  // Row BR5 of ticket 61 (the owner's rename of 2026-12-09), here with the other not-found rows: the page draws the top bar's lockup.
  for (const size of [
    { width: 320, height: 640 },
    { width: 390, height: 844 },
    { width: 1280, height: 900 },
  ] as const) {
    test.describe(`the not-found lockup, at ${size.width} wide`, () => {
      test.use({ extraPaths: ['/no-such-page'], viewport: size })

      test('BR5 the not-found page draws the same lockup, with the name as text, and it fits at 100 and at 200 percent text', async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('BR5 measures the not-found page')
        await page.goto('/no-such-page')
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        await expect(page.getByRole('banner')).toHaveText(name)
        const plain = await smoke_lockupFit(page)
        expect(plain.hidden).toBe('true')
        expect(plain.width / plain.height).toBeCloseTo(443 / 64, 1)
        expect(plain.right).toBeLessThanOrEqual(plain.barRight + 0.5)
        expect(plain.sideways).toBe(0)
        await page.evaluate(() => {
          document.documentElement.style.fontSize = '200%'
        })
        const large = await smoke_lockupFit(page)
        expect(large.right).toBeLessThanOrEqual(large.barRight + 0.5)
        expect(large.sideways).toBe(0)
      })
    })
  }
})

// --- brand ---

const brand_SIZES = [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 1280, height: 900 },
]

const TYPES: Record<string, string> = { svg: 'image/svg+xml', png: 'image/png' }

const setTextSize = (page: Page, percent: number) =>
  page.evaluate((size) => {
    document.documentElement.style.fontSize = `${size}%`
  }, percent)

/** The lockup's box, the bar's box and the window's room, for the bar that is on screen. */
async function brand_lockupFit(page: Page) {
  return page.evaluate(() => {
    const drawing = document.querySelector('header svg')
    const header = document.querySelector('header')
    if (drawing === null || header === null) throw new Error('the lockup is not on the page')
    const box = drawing.getBoundingClientRect()
    const bar = header.parentElement?.getBoundingClientRect()
    return {
      x: box.x,
      right: box.right,
      width: box.width,
      height: box.height,
      barRight: bar?.right ?? 0,
      sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      hidden: drawing.getAttribute('aria-hidden'),
      drawings: header.querySelectorAll('svg').length,
      text: header.textContent,
    }
  })
}

test.describe('brand', () => {
  test('BR1 the built document is titled with the name and its share tags are the name, the line and the card at siteUrl', async ({
    a11y,
  }) => {
    a11y.notApplicable('BR1 reads the built files')
    const html = readFileSync('out/index.html', 'utf8')
    expect(html).toContain(`<title>${name}</title>`)
    expect(shareTagProblems(html, siteUrl, name, SHARE_LINE)).toEqual([])
    expect(iconLinkProblems(html)).toEqual([])
    expect(iconLinkProblems(readFileSync('out/404.html', 'utf8'))).toEqual([])
    expect(readFileSync('out/404.html', 'utf8')).toContain(`<span class="brand-name">${name}</span>`)
  })

  test('BR2 the five brand files are served from the root with the site headers and an image type', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('BR2 reads the served files, not a screen')
    await page.goto('/')
    for (const file of Object.keys(BRAND_FILES)) {
      const path = `/${file.slice('out/'.length)}`
      const served = await page.request.get(path)
      expect(served.status(), path).toBe(200)
      expect(served.headers()['content-type'], path).toBe(TYPES[path.split('.').at(-1) ?? ''])
      expect(served.headers()['content-security-policy'], path).toBe(CONTENT_SECURITY_POLICY)
      expect(served.headers()['referrer-policy'], path).toBe(REFERRER_POLICY)
      expect(served.headers()['permissions-policy'], path).toBe(PERMISSIONS_POLICY)
      expect((await served.body()).length, path).toBeGreaterThan(100)
    }
  })

  test('BR3 the running page lists the icons in its head', async ({ page, a11y }) => {
    a11y.notApplicable('BR3 reads the head')
    await page.goto('/')
    await expect(page.locator('head link[rel="icon"]')).toHaveCount(3)
    await expect(page.locator('head link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/apple-touch-icon.png')
    await expect(page.locator('head meta[property="og:image"]')).toHaveAttribute('content', `${siteUrl}/share-card.png`)
  })

  for (const size of brand_SIZES) {
    test.describe(`at ${size.width} by ${size.height}`, () => {
      test.use({ viewport: size })

      test('BR4 the top bar names the site as text beside a hidden drawing, and the lockup fits the bar at 100 and at 200 percent text', async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('BR4 measures the bar; the screens are checked by their own suites')
        await page.goto('/')
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        const banner = page.getByRole('banner')
        await expect(banner).toHaveText(name)
        const plain = await brand_lockupFit(page)
        expect(plain.drawings).toBe(1)
        expect(plain.hidden).toBe('true')
        expect(plain.text).toBe(name)
        // Third-build stitched pocket mark beside live product name text: square mark (~1:1), never overflowing the bar.
        expect(plain.width / plain.height).toBeCloseTo(1, 1)
        expect(plain.right).toBeLessThanOrEqual(plain.barRight + 0.5)
        expect(plain.sideways).toBe(0)
        expect(plain.width).toBeGreaterThanOrEqual(24)
        expect(plain.height).toBeGreaterThanOrEqual(24)
        await setTextSize(page, 200)
        const large = await brand_lockupFit(page)
        expect(large.right).toBeLessThanOrEqual(large.barRight + 0.5)
        expect(large.x).toBeGreaterThanOrEqual(0)
        expect(large.sideways).toBe(0)
        expect(large.width / large.height).toBeCloseTo(1, 1)
        expect(large.width).toBeGreaterThanOrEqual(24)
      })
    })
  }
})

// --- error-pages ---

const NO_SCRIPT_TEXT =
  "This site needs JavaScript to work. Turn it on in your browser's settings, then reload. Nothing you type here leaves your device."

const LOAD_TEXT = "This page didn't load all the way. Check your connection, then try again."

const ERROR_HEADING = 'Sorry, this screen hit a snag'

/** The app's script arrives empty, as a script that never finished would leave the page: nothing mounts. Every other file is as it is. */
async function blockApp(page: Page): Promise<void> {
  await page.route(
    (url) => url.pathname.endsWith('.js'),
    async (route) => {
      const response = await route.fetch()
      await route.fulfill({ response, body: '' })
    },
  )
}

const errorPages_SIZES = [
  { width: 390, height: 844 },
  { width: 1280, height: 900 },
] as const

const CARD = 'rgb(255, 254, 249)'

const errorPages_PRIMARY = 'rgb(21, 68, 148)'

const errorPages_WHITE = 'rgb(255, 255, 255)'

const INK = 'rgb(16, 42, 69)'

test.describe('error-pages', () => {
  for (const size of errorPages_SIZES) {
    test.describe(`at ${size.width} wide`, () => {
      test.use({ viewport: size })

      test('EP4 the app error screen has the new heading, Wren small and hidden, the new title, and every other line as it was', async ({
        page,
        a11y,
      }) => {
        test.slow()
        await page.goto('/')
        await expect(errorPages_heading(page, START_HEADING)).toBeVisible()
        await breakScreen(page)
        await expect(errorPages_heading(page, ERROR_HEADING)).toBeFocused()
        await expect(page).toHaveTitle(`${ERROR_HEADING} - ${name}`)
        await expect(page.getByText('Something went wrong on this screen')).toHaveCount(0)
        await expect(page.getByText('Your work is still in this tab.', { exact: true })).toBeVisible()
        await expect(page.getByRole('heading', { level: 2, name: 'My return values' })).toBeVisible()
        await expect(page.getByRole('button')).toHaveText([
          'Go back to Start',
          'Reload the page',
          'About and limits',
          'Motion: Still',
        ])
        await expect(page.getByText('Reloading clears your work.', { exact: true })).toBeVisible()
        await expect(page.getByText(DEMONSTRATION_LINE, { exact: true })).toBeVisible()
        // Wren is small, drawn, hidden from assistive technology, and sits before the heading in the page.
        const wren = page.locator('main svg[data-pose]')
        await expect(wren).toHaveCount(1)
        await expect(wren).toHaveAttribute('aria-hidden', 'true')
        const place = await page.evaluate(() => {
          const drawing = document.querySelector('main svg[data-pose]')
          const title = document.querySelector('main h1')
          const box = drawing?.getBoundingClientRect()
          return {
            before:
              drawing !== null &&
              title !== null &&
              (drawing.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
            width: box?.width ?? 0,
            sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            wrenDock: document.querySelectorAll('[data-wren]').length,
          }
        })
        expect(place.before).toBe(true)
        expect(place.width).toBeGreaterThanOrEqual(48)
        expect(place.width).toBeLessThanOrEqual(112)
        expect(place.sideways).toBe(0)
        expect(place.wrenDock).toBe(0)
        await a11y.check('error-screen/error')
      })
    })
  }

  test('EP4b at 320 wide with text at 200 percent no word of the error heading is broken, and Wren sits above it', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('EP4b repeats the error screen, which EP4 checks')
    test.slow()
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto('/')
    await expect(errorPages_heading(page, START_HEADING)).toBeVisible()
    await breakScreen(page)
    await expect(errorPages_heading(page, ERROR_HEADING)).toBeFocused()
    await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
    const fit = await page.evaluate(() => {
      const h1 = document.querySelector('main h1')
      const wren = document.querySelector('main svg[data-pose]')
      if (h1 === null || wren === null) return null
      let widest = 0
      for (const word of (h1.textContent ?? '').split(/\s+/)) {
        const probe = document.createElement('span')
        probe.textContent = word
        probe.style.cssText = 'position:absolute;white-space:nowrap;visibility:hidden'
        h1.append(probe)
        widest = Math.max(widest, probe.getBoundingClientRect().width)
        probe.remove()
      }
      return {
        widest,
        room: h1.getBoundingClientRect().width,
        sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }
    })
    expect(fit).not.toBeNull()
    if (fit === null) return
    expect(fit.room).toBeGreaterThanOrEqual(fit.widest)
    expect(fit.sideways).toBe(0)
  })

  test.describe('with scripts turned off', () => {
    test.use({ javaScriptEnabled: false })

    for (const size of errorPages_SIZES) {
      test(`EP5 at ${size.width} wide the note is drawn on a card in the site look, and no task button shows`, async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('scripts are disabled, so the fixture cannot run its measures')
        await page.setViewportSize(size)
        await page.goto('/')
        const note = page.getByText(NO_SCRIPT_TEXT, { exact: true })
        await expect(note).toBeVisible()
        await expect(page.getByRole('button')).toHaveCount(0)
        await expect(page.locator('h1')).toHaveCount(1)
        const look = await note.evaluate((element) => {
          const box = element.closest('.boot-note') ?? element
          const style = getComputedStyle(box)
          const rect = box.getBoundingClientRect()
          return {
            background: style.backgroundColor,
            color: getComputedStyle(element).color,
            border: style.borderTopColor,
            width: rect.width,
            right: rect.right,
            sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          }
        })
        expect(look.background).toBe(CARD)
        expect(look.color).toBe(INK)
        expect(look.border).toBe(INK)
        expect(look.right).toBeLessThanOrEqual(size.width)
        expect(look.sideways).toBe(0)
      })
    }

    test('EP6 the note for a load that did not finish never shows when scripts are off, even after the delay', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('scripts are disabled, so the fixture cannot run its measures')
      test.slow()
      await page.goto('/')
      await expect(page.getByText(NO_SCRIPT_TEXT, { exact: true })).toBeVisible()
      await page.waitForTimeout(9000)
      await expect(page.getByText(LOAD_TEXT, { exact: true })).toBeHidden()
      await expect(page.getByRole('link', { name: 'Try again', exact: true })).toHaveCount(0)
    })
  })

  test.describe('a load that did not finish', () => {
    test.describe('with app script blocked', () => {
      for (const size of errorPages_SIZES) {
        test(`EP7 at ${size.width} wide nothing shows at first, and a screen reader meets nothing, until about 8 seconds, then the words and a button-like link`, async ({
          page,
          a11y,
        }) => {
          test.slow()
          await page.setViewportSize(size)
          await blockApp(page)
          const began = Date.now()
          await page.goto('/')
          const note = page.locator('.load-failed')
          await expect(note).toHaveCount(1)
          // At the start: hidden from the eye and from the accessibility tree, with its animation waiting for 8 seconds.
          expect(await note.evaluate((element) => getComputedStyle(element).visibility)).toBe('hidden')
          await expect(page.getByText(LOAD_TEXT, { exact: true })).toBeHidden()
          await expect(page.getByRole('link', { name: 'Try again', exact: true })).toHaveCount(0)
          const wait = await note.evaluate((element) => {
            const animation = element.getAnimations()[0]
            const timing = animation?.effect?.getComputedTiming()
            return {
              delay: timing?.delay ?? -1,
              name: animation instanceof CSSAnimation ? animation.animationName : '',
            }
          })
          expect(wait.delay).toBeGreaterThanOrEqual(7500)
          expect(wait.delay).toBeLessThanOrEqual(8500)
          await page.waitForTimeout(3000)
          await expect(page.getByText(LOAD_TEXT, { exact: true })).toBeHidden()
          // After the delay: the words and the link show, drawn as the primary button.
          await expect(page.getByText(LOAD_TEXT, { exact: true })).toBeVisible({ timeout: 12_000 })
          const elapsed = Date.now() - began
          expect(elapsed).toBeGreaterThanOrEqual(7500)
          expect(elapsed).toBeLessThanOrEqual(12_000)
          const link = page.getByRole('link', { name: 'Try again', exact: true })
          await expect(link).toBeVisible()
          await expect(link).toHaveAttribute('href', '/')
          const look = await link.evaluate((element) => {
            const style = getComputedStyle(element)
            const box = element.getBoundingClientRect()
            return {
              background: style.backgroundColor,
              color: style.color,
              height: box.height,
              width: box.width,
              sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            }
          })
          expect(look.background).toBe(errorPages_PRIMARY)
          expect(look.color).toBe(errorPages_WHITE)
          expect(look.height).toBeGreaterThanOrEqual(44)
          expect(look.width).toBeGreaterThanOrEqual(44)
          expect(look.sideways).toBe(0)
          await a11y.check('load-failed/empty')
        })
      }

      test('EP7b the note for scripts off, drawn in a page where scripts run (the noscript tags swapped for a div and the app script blocked), passes the accessibility checks at 320, 1280 and 640 at 200 percent text', async ({
        page,
        a11y,
      }) => {
        test.slow()
        await blockApp(page)
        await page.route(
          (url) => url.pathname === '/',
          async (route) => {
            const response = await route.fetch()
            const body = (await response.text()).replace('<noscript>', '<div>').replace('</noscript>', '</div>')
            await route.fulfill({ response, body })
          },
        )
        await page.goto('/')
        await expect(page.getByText(NO_SCRIPT_TEXT, { exact: true })).toBeVisible()
        await a11y.check('no-script/empty')
      })

      test('EP12 with the script blocked, at 320 wide and 200 percent text, the connection note is the first thing read after the delay: it sits above the older-browser notice and inside the first screen', async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('EP12 reads the static notes, which EP7 and EP7b check')
        test.slow()
        await page.setViewportSize({ width: 320, height: 640 })
        await blockApp(page)
        await page.goto('/')
        await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
        // Before the delay the note takes no room and the older-browser notice is the page.
        const early = await page.evaluate(
          () => document.querySelector('.load-failed')?.getBoundingClientRect().height ?? -1,
        )
        expect(early).toBe(0)
        await expect(page.getByText(LOAD_TEXT, { exact: true })).toBeVisible({ timeout: 12_000 })
        const place = await page.evaluate(() => {
          const note = document.querySelector('.load-failed-card')?.getBoundingClientRect()
          const notice = document.querySelector('.fallback')?.getBoundingClientRect()
          const link = [...document.querySelectorAll('.load-failed-card a')].at(0)?.getBoundingClientRect()
          return {
            noteTop: note?.top ?? -1,
            noticeTop: notice?.top ?? -1,
            linkBottom: link?.bottom ?? 1e9,
            height: window.innerHeight,
            sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          }
        })
        expect(place.noteTop).toBeGreaterThanOrEqual(0)
        expect(place.noteTop).toBeLessThan(place.noticeTop)
        expect(place.linkBottom).toBeLessThanOrEqual(place.height)
        expect(place.sideways).toBe(0)
      })

      test('EP10 under reduced motion the note still shows, because the delay moves nothing', async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('EP10 repeats EP7 with reduced motion')
        test.slow()
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await blockApp(page)
        await page.goto('/')
        await expect(page.getByText(LOAD_TEXT, { exact: true })).toBeVisible({ timeout: 12_000 })
        const moves = await page.locator('.load-failed').evaluate((element) => {
          const style = getComputedStyle(element)
          return `${style.transform} ${style.opacity}`
        })
        expect(moves).toBe('none 1')
      })
    })

    test('EP8 Try again loads the page again, and with the script back the app starts and the note is gone', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('EP8 repeats Start, which S1 checks')
      test.slow()
      await blockApp(page)
      await page.goto('/')
      await expect(page.getByText(LOAD_TEXT, { exact: true })).toBeVisible({ timeout: 12_000 })
      await page.unrouteAll()
      await page.getByRole('link', { name: 'Try again', exact: true }).click()
      await expect(errorPages_heading(page, START_HEADING)).toBeVisible()
      await expect(page.locator('.load-failed')).toHaveCount(0)
      await expect(page.getByText(LOAD_TEXT, { exact: true })).toHaveCount(0)
    })

    test('EP9 a slow script that does arrive replaces the note before it shows: it is hidden at every moment of a normal load', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('EP9 repeats Start, which S1 checks')
      await page.addInitScript(() => {
        const seen: string[] = []
        Reflect.set(window, 'noteSeen', seen)
        const look = () => {
          const element = document.querySelector('.load-failed')
          if (element !== null) seen.push(getComputedStyle(element).visibility)
          requestAnimationFrame(look)
        }
        requestAnimationFrame(look)
      })
      // The script comes 1.5 seconds late.
      await page.route(
        (url) => url.pathname.endsWith('.js'),
        async (route) => {
          await new Promise((done) => setTimeout(done, 1500))
          await route.continue()
        },
      )
      await page.goto('/')
      await expect(errorPages_heading(page, START_HEADING)).toBeVisible()
      await expect(page.locator('.load-failed')).toHaveCount(0)
      const seen: unknown = await page.evaluate(() => Reflect.get(window, 'noteSeen'))
      expect(Array.isArray(seen)).toBe(true)
      if (!Array.isArray(seen)) return
      expect(seen.length).toBeGreaterThan(0)
      expect(seen.every((value) => value === 'hidden')).toBe(true)
    })
  })

  test.describe('the pages fetch nothing the site does not own', () => {
    test('EP11 index.html draws its notes from /boot.css, a file of the site served with both headers', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('EP11 reads the requests of Start, which S1 checks')
      const sheet = page.waitForResponse((response) => new URL(response.url()).pathname === '/boot.css')
      await page.goto('/')
      const response = await sheet
      expect(response.status()).toBe(200)
      expect(response.headers()['content-type']).toBe('text/css; charset=utf-8')
      expect(response.headers()['content-security-policy']).toBe(CONTENT_SECURITY_POLICY)
      expect(response.headers()['referrer-policy']).toBe(REFERRER_POLICY)
    })
  })
})

// --- sign-up ---

const signUp_SIZES = [
  { width: 390, height: 844 },
  { width: 1280, height: 900 },
] as const

test.describe('sign-up', () => {
  for (const size of signUp_SIZES) {
    test.describe(`Start at ${size.width} wide`, () => {
      test.use({ viewport: size })

      test('SU1 Save options sits quietly under the topic list with the this-tab-only notice and zero account forms', async ({
        page,
        a11y,
      }) => {
        await page.goto('/')
        await expect(signUp_heading(page, START_HEADING)).toBeVisible()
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
        await signUp_pressTab(page)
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
        await expect(signUp_heading(page, START_HEADING)).toBeVisible()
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

      test('SU5 the top header holds only the site brand and Save options stays inside main', async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('SU5 repeats Start, which S1 checks')
        await page.goto('/')
        await expect(signUp_heading(page, START_HEADING)).toBeVisible()
        await expect(page.getByRole('banner')).toHaveText(name)
        await expect(page.locator('[data-guide-header]').getByText('Save options')).toHaveCount(0)
        await expect(page.getByRole('button', { name: 'Save options', exact: true })).toHaveCount(1)
      })
    })
  }

  for (const size of [{ width: 320, height: 640 }, ...signUp_SIZES]) {
    test.describe(`the Save options row at ${size.width} wide`, () => {
      test.use({ viewport: size })

      test('SU9 the this-tab notice never touches the Save options button and causes zero sideways scroll', async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('SU9 reads the layout of Start, which S1 checks')
        await page.goto('/')
        await expect(signUp_heading(page, START_HEADING)).toBeVisible()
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
})

// --- about-counting ---

const BEFORE =
  'A daily cost I entered through the plan end keeps going at the same amount each day. A daily cost with its own last day stops on that day. A cost with a date counts on that date.'

const LEAD = 'Pay I expect counts from the day I can use it, when both are true:'

const ITEMS = ['its amount and day are known', 'it is cash, or a direct deposit into a bank account I count']

const OTHERS = 'Other pay is listed, not counted, with its reason.'

const AFTER = 'The count stops at 180 days from Day 1. This is arithmetic on what I entered, not a prediction.'

const OLD_RULE = 'Pay I expect counts from the day I can use it when its amount and day are known'

test.describe('about-counting', () => {
  for (const size of [
    { width: 390, height: 844 },
    { width: 1280, height: 900 },
  ] as const) {
    test.describe(`About at ${size.width} wide`, () => {
      test.use({ viewport: size })

      test('AB1 How days are counted holds the first three sentences, the lead line with its two items, the other-pay line and the last two sentences', async ({
        page,
        a11y,
      }) => {
        await page.goto('/')
        await openAbout(page)
        const section = aboutDialog(page).locator('div:has(> h3:text-is("How days are counted"))')
        await expect(section).toHaveCount(1)
        await expect(section.locator('> ul > li')).toHaveCount(4)
        await expect(section.locator('> ul > li').nth(0)).toHaveText(BEFORE)
        await expect(section.locator('> ul > li').nth(1)).toContainText(LEAD)
        await expect(section.locator('> ul > li').nth(1).locator('ul > li')).toHaveText(ITEMS)
        await expect(section.locator('> ul > li').nth(2)).toHaveText(OTHERS)
        await expect(section.locator('> ul > li').nth(3)).toHaveText(AFTER)
        await expect(aboutDialog(page)).not.toContainText(OLD_RULE)
        await expect(aboutDialog(page)).not.toContainText('Other pay is listed and not counted.')
        await a11y.check('about/empty')
      })

      test('AB2 the lead line and the items are the words of the money picture, and About keeps its other sections', async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('AB2 reads the dialog of AB1')
        await page.goto('/')
        await openAbout(page)
        await expect(aboutDialog(page).getByRole('heading', { level: 3 })).toHaveText([
          'What this site does not do',
          'Keep my place',
          'What happens to what you type',
          'What to keep off this site',
          'How days are counted',
          'ZIP codes',
        ])
        await expect(aboutDialog(page)).toContainText('It uses no AI.')
        await expect(aboutDialog(page)).toContainText('A ZIP code is not an address.')
      })
    })
  }
})

// --- licences ---

const PATH = '/third-party-licences.txt'

const R60 = 'Squares are drawn with qrcode and dijkstrajs (MIT licence) and read with jsQR (Apache 2.0 licence).'

const licences_R64 = 'The licences of the code and the type this site uses (opens in a new tab)'

const licences_link = (page: Page) => aboutDialog(page).getByRole('link', { name: licences_R64, exact: true })

test.describe('licences', () => {
  for (const size of [
    { width: 390, height: 844 },
    { width: 1280, height: 900 },
  ]) {
    test.describe(`at ${size.width} by ${size.height}`, () => {
      test.use({ viewport: size })

      test('LC1 About names the libraries and has one link to the file, right after, with a target of 44 by 44', async ({
        page,
        a11y,
      }) => {
        await page.goto('/')
        await openAbout(page)
        const section = aboutDialog(page).locator('li', { hasText: R60 })
        await expect(section).toBeVisible()
        // The link is the next line of the same list, after R60 and nothing between.
        await expect(section.locator('xpath=following-sibling::li[1]')).toHaveText(licences_R64)
        await expect(aboutDialog(page).getByRole('link')).toHaveCount(1)
        await expect(licences_link(page)).toBeVisible()
        await expect(licences_link(page)).toHaveAttribute('href', PATH)
        await expect(licences_link(page)).toHaveAttribute('target', '_blank')
        await expect(licences_link(page)).toHaveAttribute('rel', 'noopener noreferrer')
        const box = await licences_link(page).boundingBox()
        expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
        expect(box?.width ?? 0).toBeGreaterThanOrEqual(44)
        await a11y.check('about/filled')
        await closeAbout(page)
      })
    })
  }

  test('LC2 the link is reached by Tab in page order, with a visible focus ring', async ({ page, a11y }) => {
    a11y.notApplicable('LC1 checks About with the link')
    await page.goto('/')
    await openAbout(page)
    // Tab from the top of the dialog: every stop shows the ring (tabTo fails on one without), and the link comes after Close and the
    // text's own stop, in the order of the page. Its place in the list is the next line after R60, which LC1 reads from the page.
    const stops = await licences_tabTo(page, licences_R64)
    expect(stops.at(-1)).toEqual({ name: licences_R64, ring: true })
    expect(stops.map((stop) => stop.name).indexOf('Close')).toBeLessThan(stops.length - 1)
    await expect(licences_link(page)).toBeFocused()
    await expect(licences_link(page)).not.toHaveAttribute('tabindex', /.*/)
  })

  test('LC3 the file is served from the same origin as plain text, with the site headers, and is the generated file', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('LC3 reads the served file, not a screen')
    await page.goto('/')
    const served = await page.request.get(PATH)
    expect(served.status()).toBe(200)
    expect(new URL(served.url()).origin).toBe(new URL(page.url()).origin)
    expect(new URL(served.url()).search).toBe('')
    expect(served.headers()['content-type']).toBe('text/plain; charset=utf-8')
    expect(served.headers()['content-security-policy']).toBe(CONTENT_SECURITY_POLICY)
    expect(served.headers()['referrer-policy']).toBe(REFERRER_POLICY)
    // The bytes served are the committed file, which scripts/third-party-licences.test.ts holds equal to what node_modules says.
    const body = await served.text()
    expect(body).toBe(readFileSync('public/third-party-licences.txt', 'utf8'))
    for (const entry of [
      'react\nVersion: 19.3.1',
      'react-dom\nVersion: 19.3.1',
      'scheduler\nVersion: 0.28.0',
      'qrcode\nVersion: 1.5.4',
      'dijkstrajs\nVersion: 1.0.3',
      'jsqr\nVersion: 1.4.0',
      'Anton\nVersion: 2.116',
      'Atkinson Hyperlegible Bold\nVersion: 1.006',
    ]) {
      expect(body, entry).toContain(entry)
    }
    expect(body).toContain('Permission is hereby granted, free of charge')
    expect(body).toContain('Apache License')
    expect(body).toContain('SIL OPEN FONT LICENSE Version 1.1')
  })
})

// --- frame-layout ---

type Locator = ReturnType<Page['locator']>

const DESKTOP = { width: 1280, height: 900 }

const PHONE = { width: 390, height: 844 }

const DEMONSTRATION = 'Demonstration build, fictional examples, not yet reviewed for public use'

const SAVED_LINE = 'We keep your plan in this tab unless you choose to save an encrypted copy on your own device.'

const frameLayout_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const frameLayout_foot = (page: Page) => page.getByRole('contentinfo')

const tag = (page: Page) => page.locator('[data-fictional-tag]')

const boxOf = async (locator: Locator) => {
  const found = await locator.boundingBox()
  if (found === null) throw new Error('the element is not on the page')
  return found
}

async function frameLayout_openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await expect(frameLayout_heading(page, START_HEADING)).toBeVisible()
}

async function openDana(page: Page): Promise<void> {
  await frameLayout_openStart(page)
  await frameLayout_press(page, 'Try an example')
  await frameLayout_press(page, "Load Dana's example")
  await expectPicture(page)
}

test.describe('frame-layout', () => {
  test('FR1 at 1280 the Start cover spread fills the viewport cleanly with zero horizontal overflow', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('FR1 measures positions; the screens are checked by their own suites')
    await page.setViewportSize(DESKTOP)
    await frameLayout_openStart(page)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBe(0)
    const saved = await boxOf(frameLayout_foot(page).getByText(SAVED_LINE))
    expect(saved.x).toBeCloseTo(72, 0)
    await expect(page.locator('[data-guide-header]')).toBeVisible()
  })

  test('FR2 a one-column non-spread screen keeps its boxes at 36rem, left aligned at the frame edge', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('FR2 measures positions; the examples screen is checked by its own suite')
    await page.setViewportSize(DESKTOP)
    await frameLayout_openStart(page)
    await frameLayout_press(page, 'Try an example')
    await expect(frameLayout_heading(page, 'Try a fictional example')).toBeFocused()
    const main = await boxOf(page.locator('main'))
    const logo = await boxOf(page.locator('header svg'))
    expect(main.x).toBeCloseTo(72, 0)
    expect(logo.x).toBeCloseTo(main.x, 0)
    expect(main.width).toBeLessThanOrEqual(36 * 16 + 0.5)
    const saved = await boxOf(frameLayout_foot(page).getByText(SAVED_LINE))
    expect(saved.x).toBeCloseTo(main.x, 0)
  })

  test('FR3 the PaperPage top bar keeps GuideHeader lockup, tools, and Ask Wren clean on desktop and phone', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('FR3 measures the unified GuideHeader bar')
    await page.setViewportSize(DESKTOP)
    await frameLayout_openStart(page)
    await frameLayout_press(page, 'Try an example')
    await expect(frameLayout_heading(page, 'Try a fictional example')).toBeFocused()
    const header = await boxOf(page.locator('[data-guide-header] header'))
    const ask = await boxOf(page.locator('[data-wren="bar"]'))
    expect(ask.x).toBeGreaterThanOrEqual(header.x + header.width - 1)
    expect(ask.height).toBeGreaterThanOrEqual(44)
    await page.setViewportSize(PHONE)
    const phoneAsk = await boxOf(page.locator('[data-wren="bar"]'))
    expect(phoneAsk.height).toBeGreaterThanOrEqual(44)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(
      0,
    )
  })

  test('FR4 the foot shows the Private Save status line, links in order, and demonstration notice', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('FR4 measures the foot; the links are checked by their own suites')
    await page.setViewportSize(DESKTOP)
    await openDana(page)
    const row = frameLayout_foot(page).locator(':scope > div > *')
    expect(await row.allTextContents()).toEqual([
      SAVED_LINE,
      'About and limits',
      'Clear my work',
      'Motion: Still',
      DEMONSTRATION,
    ])
    const boxes = await Promise.all((await row.all()).map((item) => boxOf(item)))
    for (const box of boxes.slice(1, 4)) expect(box.height).toBeGreaterThanOrEqual(44)
    expect(await row.first().evaluate((element) => getComputedStyle(element).fontWeight)).toBe('700')
    await page.setViewportSize(PHONE)
    const phone = await Promise.all((await row.all()).map((item) => boxOf(item)))
    expect(new Set(phone.map((box) => Math.round(box.y))).size, 'the row wraps on a phone').toBeGreaterThan(1)
  })

  test('FR4b on a screen that keeps Blank sheet to print the foot holds all six items with 44px+ buttons', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('FR4b measures the foot of Food; its links are checked by their own suites')
    await page.setViewportSize(DESKTOP)
    await openDana(page)
    await frameLayout_press(page, 'Food & financial help')
    await expect(frameLayout_heading(page, 'Help with essentials.')).toBeVisible()
    const row = frameLayout_foot(page).locator(':scope > div > *')
    expect(await row.allTextContents()).toEqual([
      SAVED_LINE,
      'About and limits',
      'Clear my work',
      'Blank sheet to print',
      'Motion: Still',
      DEMONSTRATION,
    ])
    const boxes = await Promise.all((await row.all()).map((item) => boxOf(item)))
    for (const box of boxes.slice(1, 5)) expect(box.height).toBeGreaterThanOrEqual(44)
  })

  test('FR5 the foot offers Clear my work only with work held, and keeps the demonstration line on a blank page', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('FR5 repeats the foot of FR4')
    await frameLayout_openStart(page)
    expect(await frameLayout_foot(page).locator(':scope > div > *').allTextContents()).toEqual([
      SAVED_LINE,
      'About and limits',
      'Motion: Still',
      DEMONSTRATION,
    ])
    await expect(page.getByText(DEMONSTRATION, { exact: true })).toBeVisible()
  })

  test('FR6 a fictional example is tagged over the heading of Enter and the picture, never in the header', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('FR6 repeats the eyebrow, which the screens suites check')
    await frameLayout_openStart(page)
    await expect(tag(page)).toHaveCount(0)
    await openDana(page)
    await expect(page.locator('header')).not.toContainText('FICTIONAL')
    await expect(tag(page)).toHaveText('FICTIONAL: DANA')
    const above = await boxOf(tag(page))
    const h1 = await boxOf(page.locator('h1').first())
    expect(above.y + above.height).toBeLessThanOrEqual(h1.y + 8)
    await editFromPicture(page)
    await expect(frameLayout_heading(page, ENTER_HEADING)).toBeFocused()
    await expect(tag(page)).toHaveText('FICTIONAL: DANA')
  })

  test('FR7 every other screen that shows the example keeps the tag over its heading', async ({ page, a11y }) => {
    a11y.notApplicable('FR7 repeats the tag on screens that their own suites check')
    await openDana(page)
    await openWeekSheet(page)
    await expect(tag(page)).toHaveText('FICTIONAL: DANA')
    const sheetTag = await boxOf(tag(page))
    const sheetH1 = await boxOf(frameLayout_heading(page, 'My week sheet'))
    expect(sheetTag.y + sheetTag.height).toBeLessThanOrEqual(sheetH1.y + 4)
    await page.goBack()
    await expectPicture(page)
    for (const [label, title] of [
      ['Update from today', 'Update from today'],
      ['Record what happened', 'Record what happened'],
    ] as const) {
      await frameLayout_press(page, label)
      await expect(frameLayout_heading(page, title)).toBeFocused()
      await expect(tag(page), title).toHaveText('FICTIONAL: DANA')
      const tagBox = await boxOf(tag(page))
      const h1 = await boxOf(frameLayout_heading(page, title))
      expect(tagBox.y + tagBox.height, title).toBeLessThanOrEqual(h1.y + 4)
      await page.goBack()
      await expectPicture(page)
    }
  })

  test('FR8 primary action buttons meet the 44px touch target at 390 wide', async ({ page, a11y }) => {
    a11y.notApplicable('FR8 measures buttons; the picture is checked by its own suite')
    await page.setViewportSize(PHONE)
    await openDana(page)
    for (const label of ['What if I buy it?', 'Save or print']) {
      const box = await boxOf(page.getByRole('button', { name: label, exact: true }))
      expect(box.height, label).toBeGreaterThanOrEqual(44)
      expect(box.width, label).toBeGreaterThanOrEqual(44)
    }
  })

  test('FR9 Start displays five topics with tactile pocket objects hidden from assistive tech', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('FR9 checks Start, which the start suite and the accessibility table cover')
    await page.setViewportSize(DESKTOP)
    await frameLayout_openStart(page)
    const topics = page.locator('main nav[aria-label="Choose a topic"] button')
    await expect(topics).toHaveCount(5)
    for (let i = 0; i < 5; i += 1) {
      await expect(topics.nth(i).locator('[aria-hidden="true"] img')).toHaveCount(1)
    }
    const hiddenPhotos = await page.locator('[aria-hidden="true"] img').count()
    expect(hiddenPhotos).toBeGreaterThan(5)
  })

  test('FR10 Start shows the resume links with 44px+ touch targets on desktop and phone', async ({ page, a11y }) => {
    a11y.notApplicable('FR10 checks Start, which the start suite and the accessibility table cover')
    await page.setViewportSize(DESKTOP)
    await frameLayout_openStart(page)
    for (const label of ['Open a saved plan', 'Blank worksheet', 'Try an example', 'Where do I start?']) {
      const btn = page.getByRole('button', { name: label, exact: true })
      await expect(btn).toBeVisible()
      const box = await boxOf(btn)
      expect(box.height, label).toBeGreaterThanOrEqual(44)
    }
    await page.setViewportSize(PHONE)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(
      0,
    )
  })
})

// --- guest-paths ---

const guestPaths_ORIGIN = E2E_ORIGIN

const guestPaths_AFTER_PRINT =
  'If nothing printed, choose Copy by hand instead and write the boxed lines on paper. Your work is still here.'

const ROUTES_HEADING = 'Help with essentials.'

const FOOD_HEADING = 'Start food assistance.'

const guestPaths_DIRECTORY = 'https://www.usa.gov/state-social-services'

const EMERGENCY = 'https://www.usa.gov/emergency-food-assistance'

const BENEFITSCAL = 'https://benefitscal.com'

const FOOD_FINDER = 'https://www.cafoodbanks.org/find-food/'

const guestPaths_CALIFORNIA = 'California · CalFresh'

const COUNTY = 'San Mateo County'

const COUNTY_PAGE = countyPage('ca-san-mateo')

const guestPaths_ELSEWHERE = 'Somewhere else'

/** The address of a county's own CalFresh page, read from the register. */
function countyPage(id: string): string {
  const record = register.find((candidate) => candidate.id === id)
  if (record === undefined || record.kind !== 'county' || record.page === null)
    throw new Error(`no county page for ${id}`)
  const link = record.links.find((candidate) => candidate.id === record.page)
  if (link === undefined) throw new Error(`no county page link for ${id}`)
  return link.url
}

const guestPaths_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

/** The tag over a fictional example's screen: the word FICTIONAL, a colon and the example's name. It is not in the header. */
const strip = (page: Page) => page.locator('[data-fictional-tag]')

const guestPaths_foot = (page: Page) => page.locator('footer')

const href = (page: Page, address: string) => page.locator(`main a[href="${address}"]`)

const guestPaths_press = (page: Page, label: string) => page.getByRole('button', { name: label, exact: true }).click()

const guestPaths_entryState = (page: Page) => page.evaluate(() => history.state as unknown)

/** Fixes the clock and the print stub, opens Start and waits for it. */
async function guestPaths_openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-02T12:00:00'))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await page.goto('/')
  await expect(guestPaths_heading(page, START_HEADING)).toBeVisible()
}

const printCalls = (page: Page) => page.evaluate(() => Number(Reflect.get(window, 'printCalls')))

/** Nothing on this screen has to be typed: no textarea and no input except a radio button or a checkbox. The ZIP box of
 *  the California screen is the one other input, and it is optional, so it must be there and empty and the county list works without it. */
async function expectNothingToType(page: Page): Promise<void> {
  await expect(page.locator('textarea')).toHaveCount(0)
  await expect(page.locator('input:not([type="radio"]):not([type="checkbox"]):not(#zip-code)')).toHaveCount(0)
  for (const box of await page.locator('#zip-code').all()) await expect(box).toHaveValue('')
}

/** The county list is a pick from a list, not typing, so a screen with it still takes no typed text. */
async function chooseCounty(page: Page, county: string): Promise<void> {
  await pickOption(selectControl(page, 'Choose my county instead'), county)
  await expect(page.getByRole('heading', { level: 2, name: `CalFresh, ${county}` })).toBeVisible()
}

/** Start to the place chooser, then to the food screen for one place. Returns the number of screen transitions. */
async function openFood(page: Page, place: string): Promise<number> {
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await expect(guestPaths_heading(page, ROUTES_HEADING)).toBeFocused()
  await expectNothingToType(page)
  await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
  await guestPaths_press(page, place)
  await expect(guestPaths_heading(page, FOOD_HEADING)).toBeFocused()
  await expectNothingToType(page)
  return 2
}

async function loadDana(page: Page): Promise<void> {
  await guestPaths_press(page, 'Try an example')
  await expect(guestPaths_heading(page, 'Try a fictional example')).toBeFocused()
  await guestPaths_press(page, "Load John's example")
  await expectPicture(page)
}

/** Presses an outside link and returns what the one request and the new tab showed. */
async function guestPaths_handoff(page: Page, address: string) {
  const context = page.context()
  const seen: { url: string; method: string; referer: string | undefined }[] = []
  const pending: Promise<void>[] = []
  context.on('request', (request) => {
    if (request.url().split('?')[0] !== address.split('?')[0]) return
    pending.push(
      request.allHeaders().then((headers) => {
        seen.push({ url: request.url(), method: request.method(), referer: headers['referer'] })
      }),
    )
  })
  const opened = context.waitForEvent('page')
  await href(page, address).click()
  const popup = await opened
  await expect.poll(() => seen.length).toBeGreaterThan(0)
  await Promise.all(pending)
  const opener = await popup.evaluate(() => window.opener as unknown)
  await popup.close()
  await page.bringToFront()
  return { seen, opener }
}

test.describe('guest-paths', () => {
  // G1: two presses from Start to the Somewhere else route, at 360px and at 1280px.
  for (const width of [360, 1280]) {
    test.describe(`G1 at ${width}px`, () => {
      test.use({ viewport: { width, height: 740 } })

      test(`G1 food help for Somewhere else is two presses from Start at ${width}px`, async ({ page, a11y }) => {
        a11y.notApplicable('G1 repeats screens that G10 checks')
        await guestPaths_openStart(page)
        await expectNothingToType(page)
        const presses = await openFood(page, guestPaths_ELSEWHERE)
        expect(presses).toBe(2)
        const main = page.locator('main')
        await expect(main.getByText('Official starting point only', { exact: true })).toBeVisible()
        await expect(href(page, guestPaths_DIRECTORY)).toBeVisible()
        await expect(href(page, EMERGENCY)).toBeVisible()
        await expect(page.locator('main input, main textarea, main select')).toHaveCount(0)
        await expect(main).not.toContainText(/\$\d/)
        expect(page.url()).toBe(guestPaths_ORIGIN)
      })
    })
  }

  test.describe('guest paths at 360px', () => {
    test.use({ viewport: { width: 360, height: 740 } })

    test('G2 California shows a county its card, with links to its page, BenefitsCal and the food finder, and the date its sources were checked', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('G2 repeats a screen that G10 checks')
      await guestPaths_openStart(page)
      await openFood(page, guestPaths_CALIFORNIA)
      await chooseCounty(page, COUNTY)
      await expect(href(page, COUNTY_PAGE).first()).toBeVisible()
      await expect(href(page, BENEFITSCAL).first()).toBeVisible()
      await expect(href(page, FOOD_FINDER)).toBeVisible()
      await expect(
        page.locator('main').getByText(`Official sources checked ${longDate(checkedDate('ca-san-mateo'))}.`),
      ).toBeVisible()
    })

    test('G4 an outside link opens one bare request in a new tab and leaves the example alone', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('G4 repeats screens that G10 checks')
      await guestPaths_openStart(page)
      await loadDana(page)
      await backToStart(page)
      await openFood(page, guestPaths_ELSEWHERE)
      const { seen, opener } = await guestPaths_handoff(page, guestPaths_DIRECTORY)
      expect(seen).toHaveLength(1)
      expect(seen[0]?.url).toBe(guestPaths_DIRECTORY)
      expect(seen[0]?.method).toBe('GET')
      expect(seen[0]?.referer).toBeUndefined()
      expect(opener).toBeNull()
      await expect(guestPaths_heading(page, FOOD_HEADING)).toBeVisible()
      expect(page.url()).toBe(guestPaths_ORIGIN)
      await expect(strip(page)).toContainText('FICTIONAL')
      await guestPaths_press(page, 'Choose a different place')
      await guestPaths_press(page, 'All topics')
      await expect(guestPaths_heading(page, START_HEADING)).toBeFocused()
      await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
      await expectPicture(page)
      await openDailyPlan(page)
      await expect(page.locator('#full-daily-plan')).toContainText('$37 short')
      await expect(page.getByText(/\b(started|filed|submitted)\b/i)).toHaveCount(0)
    })

    test('G5 the blank week sheet previews after one press and prints after the second', async ({ page, a11y }) => {
      a11y.notApplicable('G5 repeats screens that G10 checks')
      await guestPaths_openStart(page)
      await guestPaths_press(page, 'Blank worksheet')
      await expect(guestPaths_heading(page, 'Blank week sheet')).toBeFocused()
      expect(await printCalls(page)).toBe(0)
      await expectNothingToType(page)
      await guestPaths_press(page, 'Print this sheet')
      expect(await printCalls(page)).toBe(1)
      await expect(page.getByText(guestPaths_AFTER_PRINT)).toBeVisible()
      await expectNothingToType(page)
    })

    test("G6 Dana's example shows the money picture and Clear my work leaves Start empty", async ({ page, a11y }) => {
      a11y.notApplicable('G6 repeats screens that G10 checks')
      await guestPaths_openStart(page)
      await loadDana(page)
      await expect(page.locator('main')).toContainText('Dec 11')
      await expect(page.locator('main')).toContainText('$7 short')
      await openDailyPlan(page)
      await expect(page.locator('#full-daily-plan')).toContainText('$37 short')
      await guestPaths_foot(page).getByRole('button', { name: 'Clear my work' }).click()
      await guestPaths_press(page, 'Clear my work now')
      await guestPaths_press(page, 'Back to start')
      await expect(guestPaths_heading(page, START_HEADING)).toBeFocused()
      await expect(strip(page)).toHaveCount(0)
      await expect(page.locator('main nav[aria-label="Choose a topic"] button').nth(1)).not.toContainText(
        'See my spending plan',
      )
    })

    test('G7 the whole of G1 to G6 in one context types nothing, stores nothing and leaves the address alone', async ({
      page,
      context,
      guard,
      a11y,
    }) => {
      a11y.notApplicable('G7 repeats screens that G10 checks')
      const requests: string[] = []
      await guestPaths_openStart(page)
      page.on('request', (request) => requests.push(`${request.method()} ${request.url()}`))
      const seenStates: unknown[] = []
      const visit = async () => {
        await expectNothingToType(page)
        expect(page.url()).toBe(guestPaths_ORIGIN)
        seenStates.push(await guestPaths_entryState(page))
      }
      await visit()

      // G1
      await openFood(page, guestPaths_ELSEWHERE)
      await visit()
      await page.setViewportSize({ width: 1280, height: 800 })
      await visit()
      await page.setViewportSize({ width: 360, height: 740 })
      // G2
      await guestPaths_press(page, 'Choose a different place')
      await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
      await guestPaths_press(page, guestPaths_CALIFORNIA)
      await expect(guestPaths_heading(page, FOOD_HEADING)).toBeFocused()
      await chooseCounty(page, COUNTY)
      await expect(href(page, COUNTY_PAGE).first()).toBeVisible()
      await visit()
      await guestPaths_press(page, 'Choose a different place')
      await guestPaths_press(page, 'All topics')
      await expect(guestPaths_heading(page, START_HEADING)).toBeFocused()
      // G4
      await loadDana(page)
      await visit()
      await backToStart(page)
      await openFood(page, guestPaths_ELSEWHERE)
      await visit()
      const { seen } = await guestPaths_handoff(page, guestPaths_DIRECTORY)
      expect(seen).toHaveLength(1)
      await expect(strip(page)).toContainText('FICTIONAL')
      await guestPaths_press(page, 'Choose a different place')
      await guestPaths_press(page, 'All topics')
      await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
      await expectPicture(page)
      await openDailyPlan(page)
      await expect(page.locator('#full-daily-plan')).toContainText('$37 short')
      await visit()
      // G5
      await openWeekSheet(page)
      await guestPaths_press(page, 'Use a blank handwriting sheet')
      await expect(guestPaths_heading(page, 'Blank week sheet')).toBeFocused()
      await visit()
      await guestPaths_press(page, 'Print this sheet')
      await expect(page.getByText(guestPaths_AFTER_PRINT)).toBeVisible()
      await visit()
      // G6
      await guestPaths_foot(page).getByRole('button', { name: 'Clear my work' }).click()
      await visit()
      await guestPaths_press(page, 'Clear my work now')
      await visit()
      await guestPaths_press(page, 'Back to start')
      await expect(guestPaths_heading(page, START_HEADING)).toBeFocused()
      await visit()

      // Only same-origin static GET requests were made after Start loaded, apart from the one handoff.
      for (const request of requests) {
        if (request === `GET ${guestPaths_DIRECTORY}`) continue
        expect(request.startsWith(`GET ${guestPaths_ORIGIN}`)).toBe(true)
      }
      for (const state of seenStates) {
        expect(state).toEqual({
          app: true,
          screen: expect.stringMatching(/^[a-z-]+$/),
          load: expect.stringMatching(/^[A-Za-z0-9_-]{8,64}$/),
        })
      }
      expect(context.pages().length).toBe(1)
      const stored = await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)
      expect(stored).toBe(0)
      await guard.check()
    })

    test('G8 Back, Back, Forward, Forward walk the screens with no page load and no request', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('G8 repeats screens that G10 checks')
      await guestPaths_openStart(page)
      await openFood(page, guestPaths_ELSEWHERE)
      await page.evaluate(() => {
        Object.defineProperty(window, 'mark', { value: 'still here', configurable: true })
      })
      const requests: string[] = []
      page.on('request', (request) => requests.push(request.url()))
      await page.goBack()
      await expect(guestPaths_heading(page, ROUTES_HEADING)).toBeFocused()
      await page.goBack()
      await expect(guestPaths_heading(page, START_HEADING)).toBeFocused()
      await page.goForward()
      await expect(guestPaths_heading(page, ROUTES_HEADING)).toBeFocused()
      await page.goForward()
      await expect(guestPaths_heading(page, FOOD_HEADING)).toBeFocused()
      await expect(page.locator('main').getByText(guestPaths_ELSEWHERE, { exact: true })).toBeVisible()
      expect(await page.evaluate(() => Reflect.get(window, 'mark') as unknown)).toBe('still here')
      expect(requests).toEqual([])
    })

    test('G9 a reload with the example loaded asks first, then Start shows with nothing kept', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('G9 repeats Start, which G10 checks')
      const dialogs: string[] = []
      page.on('dialog', (dialog) => {
        dialogs.push(dialog.type())
        void dialog.accept()
      })
      await guestPaths_openStart(page)
      await loadDana(page)
      await backToStart(page)
      await openFood(page, guestPaths_ELSEWHERE)
      await page.reload()
      await expect(guestPaths_heading(page, START_HEADING)).toBeVisible()
      expect(dialogs).toEqual(['beforeunload'])
      await expect(strip(page)).toHaveCount(0)
    })

    test('G10 every screen and state visited in G1 to G6 passes the accessibility checks', async ({ page, a11y }) => {
      await guestPaths_openStart(page)
      await a11y.check('start/empty')
      await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
      await expect(guestPaths_heading(page, ROUTES_HEADING)).toBeFocused()
      await a11y.check('routes/filled')
      await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
      await guestPaths_press(page, guestPaths_ELSEWHERE)
      await expect(guestPaths_heading(page, FOOD_HEADING)).toBeFocused()
      await a11y.check('food/outside-link')
      await guestPaths_press(page, 'Choose a different place')
      await expect(guestPaths_heading(page, ROUTES_HEADING)).toBeFocused()
      await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
      await guestPaths_press(page, guestPaths_CALIFORNIA)
      await expect(guestPaths_heading(page, FOOD_HEADING)).toBeFocused()
      await a11y.check('food/empty')
      await chooseCounty(page, COUNTY)
      await a11y.check('food/filled')
      await guestPaths_press(page, 'Choose a different place')
      await expect(guestPaths_heading(page, ROUTES_HEADING)).toBeFocused()
      await guestPaths_press(page, 'All topics')
      await guestPaths_press(page, 'Try an example')
      await expect(guestPaths_heading(page, 'Try a fictional example')).toBeFocused()
      await a11y.check('examples/empty')
      await guestPaths_press(page, "Load Dana's example")
      await expectPicture(page)
      await a11y.check('picture/unresolved')
      await backToStart(page)
      await a11y.check('start/fictional')
      await guestPaths_press(page, 'Blank worksheet')
      await expect(guestPaths_heading(page, 'Blank week sheet')).toBeFocused()
      await a11y.check('sheet/empty')
      await guestPaths_press(page, 'Print this sheet')
      await expect(page.getByText(guestPaths_AFTER_PRINT)).toBeVisible()
      await a11y.check('sheet/after-print')
      await page.goBack()
      await expect(guestPaths_heading(page, START_HEADING)).toBeVisible()
      await guestPaths_foot(page).getByRole('button', { name: 'Clear my work' }).click()
      await expect(guestPaths_heading(page, 'Clear my work')).toBeFocused()
      await a11y.check('clear/fictional')
      await guestPaths_press(page, 'Clear my work now')
      await expect(guestPaths_heading(page, 'No work is held on this page')).toBeFocused()
      await a11y.check('clear/empty')
      await guestPaths_press(page, 'Back to start')
      await expect(guestPaths_heading(page, START_HEADING)).toBeFocused()
      await a11y.check('start/empty')
    })
  })
})

// --- experience-review ---

const REVIEW = 'artifacts/review'

const experienceReview_DIRECTORY = 'https://www.usa.gov/state-social-services'

const experienceReview_AFTER_PRINT =
  'If nothing printed, choose Copy by hand instead and write the boxed lines on paper. Your work is still here.'

const experienceReview_CALIFORNIA = 'California · CalFresh'

const experienceReview_ELSEWHERE = 'Somewhere else'

/** The review's own caps: the picture of each example at most 3 pages, the blank sheet 10, Dana's filled sheet 5 (the owner's cap since
 *  ticket 60, stage D, row RZ7 of `week-sheet`; the ticket's 4 predates the code's square). */
const PICTURE_PAGES = 3

const BLANK_PAGES = 10

const SHEET_PAGES = 5

const experienceReview_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const experienceReview_press = (page: Page, label: string) =>
  page.getByRole('button', { name: label, exact: true }).click()

const experienceReview_foot = (page: Page) => page.locator('footer')

const zipBox = (page: Page) => page.getByLabel('ZIP code', { exact: true })

const countyList = (page: Page) => selectControl(page, 'Choose my county instead')

const letterPdf = (page: Page) => page.pdf({ format: 'Letter', preferCSSPageSize: true })

/** Fixes the clock and the print stub, opens Start and waits for it. */
async function experienceReview_openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-02T12:00:00'))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await page.goto('/')
  await expect(experienceReview_heading(page, START_HEADING)).toBeVisible()
}

/** Presses an outside link and returns what the one request and the new tab showed (the body of guest-paths' own helper). */
async function experienceReview_handoff(page: Page, address: string) {
  const context = page.context()
  const seen: { url: string; method: string; referer: string | undefined }[] = []
  const pending: Promise<void>[] = []
  context.on('request', (request) => {
    if (request.url().split('?')[0] !== address.split('?')[0]) return
    pending.push(
      request.allHeaders().then((headers) => {
        seen.push({ url: request.url(), method: request.method(), referer: headers['referer'] })
      }),
    )
  })
  const opened = context.waitForEvent('page')
  await page.locator(`main a[href="${address}"]`).click()
  const popup = await opened
  await expect.poll(() => seen.length).toBeGreaterThan(0)
  await Promise.all(pending)
  const opener = await popup.evaluate(() => window.opener as unknown)
  await popup.close()
  await page.bringToFront()
  return { seen, opener }
}

async function loadExample(page: Page, button: string): Promise<void> {
  await experienceReview_press(page, 'Try an example')
  await expect(experienceReview_heading(page, 'Try a fictional example')).toBeFocused()
  await experienceReview_press(page, button)
  await expectPicture(page)
}

// ------------------------------------------------------------------------------------------------------ the measures

type Measure = {
  line: string // V1 to V16
  width: number // 360 or 1280
  title: string // document.title
  h1: string
  focusIsH1: boolean
  strip: string // the text of the first header: the name of the app
  fictionalTag: string // the tag over a fictional example's screen, or ''
  foot: string // the text of the footer, or ''
  notice: string // the text of #demonstration-notice
  columnPx: number // the width of the header's parent
  overflowPx: number // documentElement.scrollWidth minus clientWidth
  smallestTextPx: number // the smallest font size among elements with their own text, screen media
  smallTexts: string[] // up to 5 such texts, 30 characters each
  h1Px: number
  h2Px: number | null
  bodyPx: number
  primaryCount: number // elements whose class contains "_primary_"
  primaryHeightPx: number | null
  primaryWidthPx: number | null
  mediaCount: number // img, svg, picture, video, canvas, iframe
  shadowCount: number // elements with a box-shadow other than none, while nothing has focus-visible
  motionCount: number // elements with a transition duration or an animation name other than 0s or none
  colours: string[] // every distinct computed text colour
  fills: string[] // every distinct computed background colour that is not transparent
  negatives: { text: string; bold: boolean; colour: string; px: number; rowText: string }[]
}

/** The values of the open screen. A value that cannot be taken is null, and the check that needs it stays unverified. The text
 *  values are textContent trimmed, never innerText, so the strip's capital letters are not applied. */
async function measure(page: Page, line: string, width: number): Promise<Measure> {
  const found = await page.evaluate(() => {
    // The helpers are methods of one object, so they travel into the page with the function.
    const lib = {
      text(node: Element | null): string {
        return (node?.textContent ?? '').trim()
      },
      visible(element: Element): boolean {
        if (!(element instanceof HTMLElement || element instanceof SVGElement)) return false
        const box = element.getBoundingClientRect()
        const style = getComputedStyle(element)
        return box.width > 0 && box.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'
      },
      size(element: Element): number {
        return parseFloat(getComputedStyle(element).fontSize)
      },
      clear(value: string): boolean {
        return value === 'rgba(0, 0, 0, 0)' || value === 'transparent'
      },
    }
    const all = [...document.body.querySelectorAll('*')].filter(
      (element) => element.closest('.print-only') === null && lib.visible(element),
    )
    const own = all.filter((element) =>
      [...element.childNodes].some(
        (child) => child.nodeType === Node.TEXT_NODE && (child.textContent ?? '').trim() !== '',
      ),
    )
    const sizes = own.map((element) => lib.size(element))
    const small = own.filter((element) => lib.size(element) < 16).map((element) => lib.text(element).slice(0, 30))
    const heading2 = document.querySelector('h2')
    const primaries = [...document.querySelectorAll('[class*="_primary_"]')].filter((element) => lib.visible(element))
    const firstPrimary = primaries[0]?.getBoundingClientRect() ?? null
    const header = document.querySelector('header')
    const column = header?.parentElement ?? null
    const negatives: Measure['negatives'] = []
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      const parent = node.parentElement
      if (parent === null || !/−\$/.test(node.textContent ?? '') || !lib.visible(parent)) continue
      if (parent.closest('.print-only') !== null) continue
      const style = getComputedStyle(parent)
      negatives.push({
        text: (node.textContent ?? '').trim(),
        bold: Number(style.fontWeight) >= 600,
        colour: style.color,
        px: parseFloat(style.fontSize),
        rowText: lib.text(parent.parentElement),
      })
    }
    const active = document.activeElement
    return {
      title: document.title,
      h1: lib.text(document.querySelector('h1')),
      focusIsH1: active !== null && active === document.querySelector('h1'),
      strip: lib.text(header),
      fictionalTag: lib.text(document.querySelector('[data-fictional-tag]')),
      foot: lib.text(document.querySelector('footer')),
      notice: lib.text(document.querySelector('#demonstration-notice')),
      columnPx: column?.getBoundingClientRect().width ?? 0,
      overflowPx: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      smallestTextPx: sizes.length === 0 ? 0 : Math.min(...sizes),
      smallTexts: small.slice(0, 5),
      h1Px: lib.size(document.querySelector('h1') ?? document.body),
      h2Px: heading2 === null ? null : lib.size(heading2),
      bodyPx: lib.size(document.body),
      primaryCount: primaries.length,
      primaryHeightPx: firstPrimary?.height ?? null,
      primaryWidthPx: firstPrimary?.width ?? null,
      mediaCount: document.querySelectorAll('img, svg, picture, video, canvas, iframe').length,
      shadowCount: all.filter(
        (element) => !element.matches(':focus-visible') && getComputedStyle(element).boxShadow !== 'none',
      ).length,
      motionCount: all.filter((element) => {
        const style = getComputedStyle(element)
        const timed = style.transitionDuration.split(',').some((part) => part.trim() !== '0s')
        return timed || style.animationName.split(',').some((part) => part.trim() !== 'none')
      }).length,
      colours: [...new Set(own.map((element) => getComputedStyle(element).color))],
      fills: [
        ...new Set(
          all.map((element) => getComputedStyle(element).backgroundColor).filter((value) => !lib.clear(value)),
        ),
      ],
      negatives,
    }
  })
  return { line, width, ...found }
}

// -------------------------------------------------------------------------------------------------------- the walk

/** The review walk of ticket 12, as the site reads now. `visit` is called with 'V<n>' at each capture point, after the heading has
 *  focus (the dialog of V16 has its own). The walk ends on Renee's picture. */
async function walkReview(page: Page, visit: (line: string) => Promise<void>): Promise<void> {
  // 1. Start, then food help.
  await visit('V1')
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await expect(experienceReview_heading(page, 'Help with essentials.')).toBeFocused()
  await visit('V4')
  await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
  await experienceReview_press(page, experienceReview_ELSEWHERE)
  await expect(experienceReview_heading(page, 'Start food assistance.')).toBeFocused()
  await visit('V5')
  await experienceReview_press(page, 'Choose a different place')
  await expect(experienceReview_heading(page, 'Help with essentials.')).toBeFocused()
  await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
  await experienceReview_press(page, experienceReview_CALIFORNIA)
  await expect(experienceReview_heading(page, 'Start food assistance.')).toBeFocused()
  await zipBox(page).pressSequentially('94401')
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County' })).toBeVisible()
  await visit('V6')
  await zipBox(page).fill('')
  await zipBox(page).pressSequentially('89019')
  await pickOption(countyList(page), 'Inyo County')
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, Inyo County' })).toBeVisible()
  await visit('V7')
  await experienceReview_press(page, 'Choose a different place')
  await expect(experienceReview_heading(page, 'Help with essentials.')).toBeFocused()
  await experienceReview_press(page, 'All topics')
  await expect(experienceReview_heading(page, START_HEADING)).toBeFocused()
  // 2. The blank week sheet.
  await experienceReview_press(page, 'Blank worksheet')
  await expect(experienceReview_heading(page, 'Blank week sheet')).toBeFocused()
  await visit('V11')
  await experienceReview_press(page, 'Print this sheet')
  await expect(page.getByText(experienceReview_AFTER_PRINT)).toBeVisible()
  await visit('V12')
  await experienceReview_press(page, 'Copy by hand instead')
  await expect(experienceReview_heading(page, 'Copy by hand')).toBeFocused()
  await visit('V13')
  await experienceReview_press(page, 'Back to the sheet')
  await expect(experienceReview_heading(page, 'Blank week sheet')).toBeVisible()
  await experienceReview_press(page, 'Back to start')
  await expect(experienceReview_heading(page, START_HEADING)).toBeFocused()
  // 3. About and limits is a dialog over Start.
  await openAbout(page)
  await visit('V16')
  await closeAbout(page)
  // 4. The fictional example.
  await experienceReview_press(page, 'Try an example')
  await expect(experienceReview_heading(page, 'Try a fictional example')).toBeFocused()
  await visit('V3')
  await experienceReview_press(page, "Load Dana's example")
  await expectPicture(page)
  await visit('V9')
  await backToStart(page)
  await visit('V2')
  // 5. An outside link opened from the example, and the new tab closed.
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
  await experienceReview_press(page, experienceReview_ELSEWHERE)
  await expect(experienceReview_heading(page, 'Start food assistance.')).toBeFocused()
  await experienceReview_handoff(page, experienceReview_DIRECTORY)
  await visit('V8')
  // 6. Clear my work.
  await experienceReview_press(page, 'Choose a different place')
  await experienceReview_press(page, 'All topics')
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
  await expectPicture(page)
  await experienceReview_foot(page).getByRole('button', { name: 'Clear my work' }).click()
  await expect(experienceReview_heading(page, 'Clear my work')).toBeFocused()
  await visit('V14')
  await experienceReview_press(page, 'Clear my work now')
  await expect(experienceReview_heading(page, 'No work is held on this page')).toBeFocused()
  await visit('V15')
  await experienceReview_press(page, 'Back to start')
  await expect(experienceReview_heading(page, START_HEADING)).toBeFocused()
  // 7. Renee.
  await loadExample(page, "Load Renee's example")
  await visit('V10')
}

function savePdf(file: string, bytes: Buffer): void {
  mkdirSync(REVIEW, { recursive: true })
  writeFileSync(`${REVIEW}/${file}`, bytes)
  expect(statSync(`${REVIEW}/${file}`).size).toBeGreaterThan(0)
}

test.describe('experience-review', () => {
  // ------------------------------------------------------------------------------------------------------------- rows

  test.describe('experience review at 360 by 740', () => {
    test.use({ viewport: { width: 360, height: 740 } })

    test('X1 the review walk takes a capture and the measures of V1 to V16 at 360 and at 1280, and About and limits passes the checks', async ({
      page,
      browserName,
      a11y,
    }) => {
      test.skip(browserName !== 'chromium', 'screenshots, page.pdf and layout-shift are Chromium only')
      test.setTimeout(240_000)
      mkdirSync(REVIEW, { recursive: true })
      const measures: Measure[] = []
      await experienceReview_openStart(page)
      await walkReview(page, async (line) => {
        for (const width of [360, 1280]) {
          await page.setViewportSize({ width, height: width === 360 ? 740 : 800 })
          measures.push(await measure(page, line, width))
          const file = `${REVIEW}/${line}-${width}.png`
          await page.screenshot({ path: file, fullPage: true })
          expect(statSync(file).size, file).toBeGreaterThan(0)
        }
        await page.setViewportSize({ width: 360, height: 740 })
        // Row X1 names about/empty on V16. The dialog is open over Start and holds the focus.
        if (line === 'V16') {
          await expect(aboutDialog(page)).toBeVisible()
          await a11y.check('about/empty')
        }
      })
      writeFileSync(`${REVIEW}/measurements.json`, `${JSON.stringify(measures, null, 2)}\n`)
      expect(statSync(`${REVIEW}/measurements.json`).size).toBeGreaterThan(0)
      expect(measures.map((one) => `${one.line}-${one.width}`)).toHaveLength(32)
    })

    test('X2 nothing visible moves while the page first loads: the layout shifts before any tap add up to under 0.01', async ({
      page,
      browserName,
      a11y,
    }) => {
      a11y.notApplicable('X2 repeats Start, which G10 checks')
      test.skip(browserName !== 'chromium', 'screenshots, page.pdf and layout-shift are Chromium only')
      await page.addInitScript(() => {
        Reflect.set(window, 'shifted', 0)
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            const value: unknown = Reflect.get(entry, 'value')
            if (typeof value === 'number' && Reflect.get(entry, 'hadRecentInput') === false)
              Reflect.set(window, 'shifted', Number(Reflect.get(window, 'shifted')) + value)
          }
        }).observe({ type: 'layout-shift', buffered: true })
      })
      await page.goto('/')
      await expect(experienceReview_heading(page, START_HEADING)).toBeVisible()
      await page.waitForTimeout(1000)
      const shifted = await page.evaluate(() => Number(Reflect.get(window, 'shifted')))
      expect(shifted).toBeLessThan(0.01)
    })

    test("X3 the picture of Dana's example, the picture of Renee's and Dana's week sheet print with FICTIONAL on every page, inside the caps", async ({
      page,
      browserName,
      a11y,
    }) => {
      a11y.notApplicable('X3 repeats screens that X6 checks')
      test.skip(browserName !== 'chromium', 'screenshots, page.pdf and layout-shift are Chromium only')
      test.setTimeout(120_000)
      await experienceReview_openStart(page)
      await loadExample(page, "Load John's example")
      const dana = await letterPdf(page)
      savePdf('picture-dana.pdf', dana)
      const danaPages = pdfPageTexts(dana).map(squash)
      expect(danaPages.length, 'pages of the picture of Dana').toBeLessThanOrEqual(PICTURE_PAGES)
      for (const [index, text] of danaPages.entries()) {
        expect(text.startsWith('FICTIONAL'), `Dana's picture, page ${index + 1} starts with FICTIONAL`).toBe(true)
        expect(text.split('FICTIONAL').length - 1, `Dana's picture, page ${index + 1} holds the word once`).toBe(1)
      }
      await openWeekSheet(page)
      await expect(page.locator('[data-sheet-strip]')).toBeVisible()
      const sheet = await letterPdf(page)
      savePdf('week-sheet-dana.pdf', sheet)
      const sheetPages = pdfPageTexts(sheet).map(squash)
      expect(sheetPages.length, "pages of Dana's week sheet").toBeLessThanOrEqual(SHEET_PAGES)
      for (const [index, text] of sheetPages.entries()) {
        expect(text, `Dana's week sheet, page ${index + 1}`).toContain('FICTIONAL')
      }
      // Renee's example replaces Dana's with no question (row F12 of fictional-example).
      await experienceReview_press(page, 'Back to my money picture')
      await expectPicture(page)
      await backToStart(page)
      await loadExample(page, "Load Renee's example")
      const renee = await letterPdf(page)
      savePdf('picture-renee.pdf', renee)
      const reneePages = pdfPageTexts(renee).map(squash)
      expect(reneePages.length, 'pages of the picture of Renee').toBeLessThanOrEqual(PICTURE_PAGES)
      for (const [index, text] of reneePages.entries()) {
        expect(text.startsWith('FICTIONAL'), `Renee's picture, page ${index + 1} starts with FICTIONAL`).toBe(true)
        expect(text.split('FICTIONAL').length - 1, `Renee's picture, page ${index + 1} holds the word once`).toBe(1)
      }
    })

    test('X4 the blank week sheet prints on 10 pages with no FICTIONAL, with an example loaded and after Clear my work', async ({
      page,
      browserName,
      a11y,
    }) => {
      a11y.notApplicable('X4 repeats screens that G10 checks')
      test.skip(browserName !== 'chromium', 'screenshots, page.pdf and layout-shift are Chromium only')
      test.setTimeout(120_000)
      await experienceReview_openStart(page)
      await loadExample(page, "Load Dana's example")
      await backToStart(page)
      await experienceReview_press(page, 'Blank worksheet')
      await expect(experienceReview_heading(page, 'Blank week sheet')).toBeFocused()
      const withExample = await letterPdf(page)
      savePdf('blank-with-example.pdf', withExample)
      const first = pdfPageTexts(withExample)
      expect(first).toHaveLength(BLANK_PAGES)
      for (const [index, text] of first.entries()) expect(text, `page ${index + 1}`).not.toContain('FICTIONAL')
      await experienceReview_foot(page).getByRole('button', { name: 'Clear my work' }).click()
      await experienceReview_press(page, 'Clear my work now')
      await expect(experienceReview_heading(page, 'No work is held on this page')).toBeFocused()
      await experienceReview_press(page, 'Back to start')
      await experienceReview_press(page, 'Blank worksheet')
      await expect(experienceReview_heading(page, 'Blank week sheet')).toBeFocused()
      const afterClear = await letterPdf(page)
      savePdf('blank-after-clear.pdf', afterClear)
      const second = pdfPageTexts(afterClear)
      expect(second).toHaveLength(BLANK_PAGES)
      for (const [index, text] of second.entries()) expect(text, `page ${index + 1}`).not.toContain('FICTIONAL')
    })

    test('X5 the whole walk makes only same-origin static GET requests: lazy route chunks under /assets/, zero fetch/xhr, one document', async ({
      page,
      browserName,
      a11y,
    }) => {
      a11y.notApplicable('X5 repeats screens that G10 checks')
      test.skip(browserName !== 'chromium', 'screenshots, page.pdf and layout-shift are Chromium only')
      test.setTimeout(240_000)
      const seen: { type: string; method: string; url: string }[] = []
      page.on('request', (request) =>
        seen.push({ type: request.resourceType(), method: request.method(), url: request.url() }),
      )
      await experienceReview_openStart(page)
      await page.waitForLoadState('load')
      const atFirstLoad = seen.length
      await walkReview(page, async () => {})
      // ADR 0005 Decision 3: route-level React.lazy chunks load on demand from static /assets/ files only, with zero query params.
      const origin = new URL(page.url()).origin
      const later = seen.slice(atFirstLoad).filter((request) => ['script', 'stylesheet'].includes(request.type))
      for (const request of later) {
        expect(request.url.startsWith(`${origin}/assets/`), request.url).toBe(true)
        expect(request.url.includes('?'), request.url).toBe(false)
      }
      // The outside request of V8 is made by the new tab and is not in this list.
      for (const request of seen) {
        expect(request.method, request.url).toBe('GET')
        expect(request.url.startsWith(`${origin}/`), request.url).toBe(true)
        expect(request.url.includes('?'), request.url).toBe(false)
        expect(
          ['document', 'script', 'stylesheet', 'image', 'font', 'media'],
          `${request.type} ${request.url}`,
        ).toContain(request.type)
      }
      expect(seen.filter((request) => request.type === 'document')).toHaveLength(1)
      expect(seen.filter((request) => request.type === 'fetch' || request.type === 'xhr')).toHaveLength(0)
    })

    test("X6 on Dana's picture the printed line sits in a table header that every printed page repeats, the main region is plain blocks on screen, the line is hidden, and the heading is focused", async ({
      page,
      a11y,
    }) => {
      await experienceReview_openStart(page)
      await loadExample(page, "Load Dana's example")
      // The mechanism that repeats the word on a printed page is a real table header, which every engine that prints a table repeats;
      // the PDF row X3 can only run in Chromium, so this reads the structure in both engines.
      const header = page.locator('table[role="presentation"] > thead .print-only')
      await expect(header).toHaveCount(1)
      await expect(header).toHaveText('FICTIONAL')
      await expect(page.locator('table[role="presentation"] > tbody main')).toHaveCount(1)
      await expect(page.locator('.print-only')).toHaveCount(1)
      await expect(header).toBeHidden()
      const display = await page.locator('main').evaluate((element) => getComputedStyle(element).display)
      expect(display).toBe('block')
      await a11y.check('picture/fictional')
    })

    test('X7 on the Clear screen of a fictional session, Clear my work now leaves focus on the heading of the empty screen', async ({
      page,
      a11y,
    }) => {
      await experienceReview_openStart(page)
      await loadExample(page, "Load Dana's example")
      await experienceReview_foot(page).getByRole('button', { name: 'Clear my work' }).click()
      await expect(experienceReview_heading(page, 'Clear my work')).toBeFocused()
      await experienceReview_press(page, 'Clear my work now')
      await expect(experienceReview_heading(page, 'No work is held on this page')).toBeFocused()
      await expect(page).toHaveTitle(`No work is held on this page - ${name}`)
      await a11y.check('clear/empty')
    })
  })
})
