// e2e/food-entry-only.spec.ts
// Browser suite food-entry-only: rows F1 to F14, migrated to third-build Help with essentials & Somewhere else screens.
import { name } from '../app.config.ts'
import { longDate } from '../src/packages/content/dates.ts'
import { checkedDate, firstStaleDay, lastCurrentDay } from '../src/packages/content/register-dates.ts'
import { DEMONSTRATION_LINE } from '../scripts/policy.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { START_HEADING } from './support/a11y-states.ts'
import { E2E_ORIGIN } from './support/ports.ts'

test.use({ viewport: { width: 360, height: 740 } })

const ORIGIN = E2E_ORIGIN
const ROUTES_HEADING = 'Help with essentials.'
const FOOD_HEADING = 'Start food assistance.'
const DIRECTORY = 'https://www.usa.gov/state-social-services'
const FOOD_PAGE = 'https://www.usa.gov/emergency-food-assistance'
const DIRECTORY_TEXT = 'Open the official state agency directory (opens the official site in a new tab)'
const FOOD_TEXT = 'Open USAGov emergency food help (opens the official site in a new tab)'
const NOT_WORKING = 'Link not working? The official addresses are written out under Official sources on this page.'
const CHECKED_LINE = `Official sources checked ${longDate(checkedDate('somewhere-else'))}.`
const STALE_WARNING = `These links were last checked on ${longDate(checkedDate('somewhere-else'))}. That is more than 30 days ago. The official pages may have changed.`
const NOTICE_LINES = [
  'The task buttons have not started in this browser.',
  'This site needs a newer browser with scripts turned on. Until then, these two official pages are a place to start.',
  "Find your state's social services agency on USAGov (opens the official site in a new tab)",
  'Find emergency food help on USAGov (opens the official site in a new tab)',
  CHECKED_LINE,
  DEMONSTRATION_LINE,
]

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const entryState = (page: Page) => page.evaluate(() => history.state as unknown)

async function fixClock(page: Page, day: string): Promise<void> {
  await page.clock.setFixedTime(new Date(`${day}T12:00:00`))
}

async function pressTab(page: Page): Promise<void> {
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab')
}

async function tabTo(page: Page, label: string): Promise<void> {
  for (let step = 0; step < 30; step += 1) {
    await pressTab(page)
    const text = await page.evaluate(() => (document.activeElement?.textContent ?? '').trim())
    if (text === label) return
  }
  throw new Error(`Tab never reached ${label}`)
}

async function openStart(page: Page, day = '2026-12-02'): Promise<void> {
  await fixClock(page, day)
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
}

async function openChooser(page: Page, day = '2026-12-02'): Promise<void> {
  await openStart(page, day)
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await expect(heading(page, ROUTES_HEADING)).toBeFocused()
}

async function openPlacesFold(page: Page): Promise<void> {
  const summary = page.locator('main summary', { hasText: 'In California? Search by ZIP or county' })
  if ((await summary.locator('..').getAttribute('open')) === null) await summary.click()
}

async function openFood(page: Page, day = '2026-12-02'): Promise<void> {
  await openChooser(page, day)
  await openPlacesFold(page)
  await page.getByRole('button', { name: 'Somewhere else', exact: true }).click()
  await expect(heading(page, FOOD_HEADING)).toBeFocused()
}

test('F1 Start shows the Food & financial help topic with its description', async ({ page, a11y }) => {
  a11y.notApplicable('F1 repeats Start, which S1 checks')
  await openStart(page)
  const topic = page.locator('main nav[aria-label="Choose a topic"] button').nth(2)
  await expect(topic).toContainText('Food & financial help')
  await expect(topic).toContainText('Find food today, check for benefits or get help with bills.')
})

test('F2 the Help with essentials spread lists California and Somewhere else and no money questions are asked', async ({
  page,
  a11y,
}) => {
  const before = await (async () => {
    await openStart(page)
    return page.evaluate(() => history.length)
  })()
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await expect(heading(page, ROUTES_HEADING)).toBeFocused()
  expect(await page.evaluate(() => history.length)).toBe(before + 1)
  await openPlacesFold(page)
  await expect(page.getByText('Pick the place where you will apply. No money questions are asked.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'California · CalFresh', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Somewhere else', exact: true })).toBeVisible()
  expect(page.url()).toBe(ORIGIN)
  await a11y.check('routes/filled')
})

test('F3 the food screen for Somewhere else', async ({ page, a11y }) => {
  await openChooser(page)
  const before = await page.evaluate(() => history.length)
  await openPlacesFold(page)
  await page.getByRole('button', { name: 'Somewhere else', exact: true }).click()
  await expect(heading(page, FOOD_HEADING)).toBeFocused()
  expect(await page.evaluate(() => history.length)).toBe(before + 1)
  const main = page.locator('main')
  await expect(main.getByText('Somewhere else', { exact: true })).toBeVisible()
  await expect(main.getByText('Official starting point only', { exact: true })).toBeVisible()
  await expect(main.getByText(CHECKED_LINE)).toBeVisible()
  await expect(main.getByText('You can start here without entering any money.')).toBeVisible()
  for (const line of [
    "This site has no reviewed local steps for your place. It does not borrow another county's or another state's instructions.",
    'The official USAGov directory lists the social services agency for each state. Start there to find where food assistance is handled where you live.',
    'Each link opens the official site in a new tab. Nothing you typed here is sent with it.',
    'Opening a link is not filing. You review, answer and submit on the official site yourself.',
    'The official site may ask for an account, contact details or identity questions. Those are its own rules.',
    "USAGov's emergency food page is an official starting point. It links to lookups for food near you.",
    'This site does not know current pickup conditions. No stock, appointment, delivery or acceptance is guaranteed.',
    'The agency decides eligibility and timing. This site does not.',
  ]) {
    await expect(main.getByText(line)).toBeVisible()
  }
  await expect(main.getByRole('heading', { level: 3, name: 'Find the official starting point' })).toBeVisible()
  await expect(main.getByRole('heading', { level: 2, name: 'A worksheet to keep by hand' })).toBeVisible()
  await expect(main.getByRole('heading', { level: 2, name: 'Food needed before benefits arrive' })).toBeVisible()
  await expect(main.getByRole('heading', { level: 2, name: 'Official sources' })).toBeVisible()
  await expect(main.getByRole('link', { name: DIRECTORY_TEXT })).toBeVisible()
  await expect(main.getByRole('link', { name: FOOD_TEXT })).toBeVisible()
  const primary = await main.getByRole('link', { name: DIRECTORY_TEXT }).evaluate((element) => {
    const style = getComputedStyle(element)
    return style.backgroundColor
  })
  const plain = await main
    .getByRole('link', { name: FOOD_TEXT })
    .evaluate((element) => getComputedStyle(element).backgroundColor)
  expect(primary).not.toBe(plain)
  const sources = main.locator('h2', { hasText: 'Official sources' }).locator('..')
  await expect(sources).toContainText('USAGov: state social services agencies')
  await expect(sources).toContainText(DIRECTORY)
  await expect(sources).toContainText('USAGov: emergency food help')
  await expect(sources).toContainText(FOOD_PAGE)
  await expect(sources.getByRole('link')).toHaveCount(0)
  await expect(page.getByText('Paper and other ways to apply')).toHaveCount(0)
  await a11y.check('food/outside-link')
})

test('F4 each outside link has the safe attributes and the line beneath it', async ({ page, a11y }) => {
  a11y.notApplicable('F4 repeats the screen that F3 checks')
  await openFood(page)
  for (const [text, address] of [
    [DIRECTORY_TEXT, DIRECTORY],
    [FOOD_TEXT, FOOD_PAGE],
  ] as const) {
    const link = page.locator('main').getByRole('link', { name: text })
    await expect(link).toHaveAttribute('href', address)
    await expect(link).toHaveAttribute('target', '_blank')
    expect(((await link.getAttribute('rel')) ?? '').split(/\s+/).toSorted()).toEqual(['noopener', 'noreferrer'])
    await expect(link).toHaveAttribute('referrerpolicy', 'no-referrer')
  }
  await expect(page.locator('main').getByText(NOT_WORKING, { exact: true })).toHaveCount(1)
  await expect(page.locator('main a')).toHaveCount(2)
})

for (const [row, text, address] of [
  ['F5', DIRECTORY_TEXT, DIRECTORY],
  ['F6', FOOD_TEXT, FOOD_PAGE],
] as const) {
  test(`${row} Enter on the link opens one GET with no referrer and leaves this tab alone`, async ({
    page,
    context,
    a11y,
  }) => {
    a11y.notApplicable(`${row} repeats the screen that F3 checks`)
    await openFood(page)
    const stateBefore = await entryState(page)
    const seen: { url: string; method: string; headers: Record<string, string> }[] = []
    const pending: Promise<void>[] = []
    context.on('request', (request) => {
      if (request.url() !== address) return
      pending.push(
        request.allHeaders().then((headers) => {
          seen.push({ url: request.url(), method: request.method(), headers })
        }),
      )
    })
    const opened = context.waitForEvent('page')
    await tabTo(page, text)
    await page.keyboard.press('Enter')
    await opened
    await expect.poll(() => seen.length).toBeGreaterThan(0)
    await Promise.all(pending)
    expect(seen).toHaveLength(1)
    expect(seen[0]?.method).toBe('GET')
    expect(seen[0]?.url).toBe(address)
    expect(seen[0]?.headers['referer']).toBeUndefined()
    await page.bringToFront()
    await expect(heading(page, FOOD_HEADING)).toBeVisible()
    expect(await entryState(page)).toEqual(stateBefore)
    const stored = await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)
    expect(stored).toBe(0)
  })
}

test('F7 Back and Forward move between the screens without a reload or a request', async ({ page, a11y }) => {
  a11y.notApplicable('F7 repeats screens that F2 and F3 check')
  await openFood(page)
  await page.evaluate(() => {
    Object.defineProperty(window, 'mark', { value: 'still here', configurable: true })
  })
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  await page.goBack()
  await expect(heading(page, ROUTES_HEADING)).toBeFocused()
  await page.goBack()
  await expect(heading(page, START_HEADING)).toBeFocused()
  await page.goForward()
  await expect(heading(page, ROUTES_HEADING)).toBeFocused()
  await page.goForward()
  await expect(heading(page, FOOD_HEADING)).toBeFocused()
  await expect(page.locator('main').getByText('Somewhere else', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => Reflect.get(window, 'mark') as unknown)).toBe('still here')
  expect(requests).toEqual([])
})

test('F8 Choose a different place returns to the chooser', async ({ page, a11y }) => {
  a11y.notApplicable('F8 repeats a screen that F2 checks')
  await openFood(page)
  await page.locator('main').getByRole('button', { name: 'Choose a different place', exact: true }).click()
  await expect(heading(page, ROUTES_HEADING)).toBeFocused()
})

test('F2 All topics on Help with essentials returns to Start', async ({ page, a11y }) => {
  a11y.notApplicable('this row repeats screens that S1 and F2 check')
  await openChooser(page)
  await page.locator('main').getByRole('button', { name: 'All topics', exact: true }).click()
  await expect(heading(page, START_HEADING)).toBeFocused()
})

test('F9 a stale record keeps the links and shows the warning', async ({ page, a11y }) => {
  await openChooser(page, firstStaleDay('somewhere-else'))
  await openPlacesFold(page)
  await expect(page.getByRole('button', { name: 'Somewhere else', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Somewhere else', exact: true }).click()
  await expect(heading(page, FOOD_HEADING)).toBeFocused()
  await expect(page.getByText(STALE_WARNING)).toBeVisible()
  await expect(page.locator('main').getByRole('link', { name: DIRECTORY_TEXT })).toHaveAttribute('href', DIRECTORY)
  await expect(page.getByRole('heading', { level: 2, name: 'Official sources' })).toBeVisible()
  await a11y.check('food/stale')
})

test('F10 on day 30 the food screen shows no warning', async ({ page, a11y }) => {
  a11y.notApplicable('F10 repeats the screen that F3 checks')
  await openFood(page, lastCurrentDay('somewhere-else'))
  await expect(page.getByText(/more than 30 days ago/)).toHaveCount(0)
})

async function expectNotice(page: Page): Promise<void> {
  const notice = page.locator('.fallback')
  await expect(notice.locator('h1')).toHaveCount(1)
  await expect(notice.locator('h1')).toHaveText(name)
  await expect(notice.locator('> *')).toHaveText([name, ...NOTICE_LINES])
  const links = notice.locator('a')
  await expect(links).toHaveCount(2)
  for (const [index, address] of [DIRECTORY, FOOD_PAGE].entries()) {
    const link = links.nth(index)
    await expect(link).toHaveAttribute('href', address)
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    await expect(link).toHaveAttribute('referrerpolicy', 'no-referrer')
  }
  await expect(page.locator('main button')).toHaveCount(0)
  await expect(page.getByRole('button')).toHaveCount(0)
}

test.describe('with scripts turned off', () => {
  test.use({ javaScriptEnabled: false })
  test('F11 the notice shows and no task button does', async ({ page, a11y }) => {
    a11y.notApplicable('scripts are disabled')
    await page.goto('/')
    await expectNotice(page)
  })
})

test('F12 an app script that does nothing leaves the notice showing', async ({ page, a11y }) => {
  await page.route(
    (url) => url.pathname.endsWith('.js'),
    async (route) => {
      const response = await route.fetch()
      await route.fulfill({ response, body: '' })
    },
  )
  await page.goto('/')
  await expectNotice(page)
  await expect(page.locator('h1')).toHaveCount(1)
  await a11y.check('fallback/outside-link')
})

test('F13 the notice is gone when the app starts', async ({ page, a11y }) => {
  a11y.notApplicable('F13 repeats Start, which S1 checks')
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  await expect(page.getByText('The task buttons have not started in this browser.')).toHaveCount(0)
  await expect(page.locator('.fallback')).toHaveCount(0)
})

test('F14 an entry from an earlier load never shows a place', async ({ page, a11y }) => {
  a11y.notApplicable('F14 repeats Start, which S1 checks')
  await openFood(page)
  await page.reload()
  await expect(heading(page, START_HEADING)).toBeVisible()
  await page.goBack()
  await expect(heading(page, START_HEADING)).toBeFocused()
  await page.goForward()
  await expect(heading(page, START_HEADING)).toBeFocused()
  await expect(page.getByRole('heading', { level: 1, name: FOOD_HEADING })).toHaveCount(0)
  await page.goBack()
  await page.goBack()
  await expect(heading(page, START_HEADING)).toBeVisible()
  await page.goForward()
  await page.goForward()
  await expect(heading(page, START_HEADING)).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name: FOOD_HEADING })).toHaveCount(0)
})
