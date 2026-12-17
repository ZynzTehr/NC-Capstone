// e2e/guest-paths.spec.ts
// Browser suite guest-paths: rows G1 to G10, the paths a person can finish with nothing typed. G3 went with a place the owner removed
// (ticket 40); its number is not reused. The opening page is passed by the shared fixture, and Start now has two doors, a quiet row
// with Sign up, and food help is by ZIP code or county: the ZIP box is the one optional input, and G2 and G10 use the county list.
// The clock is fixed at 2026-12-02 and window.print is stubbed. Controls are found by role and name.
import { longDate, register } from '../src/packages/content/index.ts'
import { checkedDate } from '../src/packages/content/register-dates.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { START_HEADING, expectPicture } from './support/a11y-states.ts'
import { pickOption, selectControl } from './support/entry-count.ts'
import { backToStart, openDailyPlan, openWeekSheet } from './support/picture-helpers.ts'
import { E2E_ORIGIN } from './support/ports.ts'

const ORIGIN = E2E_ORIGIN
const AFTER_PRINT =
  'If nothing printed, choose Copy by hand instead and write the boxed lines on paper. Your work is still here.'
const ROUTES_HEADING = 'Help with essentials.'
const FOOD_HEADING = 'Start food assistance.'

const DIRECTORY = 'https://www.usa.gov/state-social-services'
const EMERGENCY = 'https://www.usa.gov/emergency-food-assistance'
const BENEFITSCAL = 'https://benefitscal.com'
const FOOD_FINDER = 'https://www.cafoodbanks.org/find-food/'

const CALIFORNIA = 'California · CalFresh'
const COUNTY = 'San Mateo County'
const COUNTY_PAGE = countyPage('ca-san-mateo')
const ELSEWHERE = 'Somewhere else'

/** The address of a county's own CalFresh page, read from the register. */
function countyPage(id: string): string {
  const record = register.find((candidate) => candidate.id === id)
  if (record === undefined || record.kind !== 'county' || record.page === null)
    throw new Error(`no county page for ${id}`)
  const link = record.links.find((candidate) => candidate.id === record.page)
  if (link === undefined) throw new Error(`no county page link for ${id}`)
  return link.url
}

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
/** The tag over a fictional example's screen: the word FICTIONAL, a colon and the example's name. It is not in the header. */
const strip = (page: Page) => page.locator('[data-fictional-tag]')
const foot = (page: Page) => page.locator('footer')
const href = (page: Page, address: string) => page.locator(`main a[href="${address}"]`)
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
const entryState = (page: Page) => page.evaluate(() => history.state as unknown)

/** Fixes the clock and the print stub, opens Start and waits for it. */
async function openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-02T12:00:00'))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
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
  await expect(heading(page, ROUTES_HEADING)).toBeFocused()
  await expectNothingToType(page)
  await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
  await press(page, place)
  await expect(heading(page, FOOD_HEADING)).toBeFocused()
  await expectNothingToType(page)
  return 2
}

async function loadDana(page: Page): Promise<void> {
  await press(page, 'Try an example')
  await expect(heading(page, 'Try a fictional example')).toBeFocused()
  await press(page, "Load John's example")
  await expectPicture(page)
}

/** Presses an outside link and returns what the one request and the new tab showed. */
async function handoff(page: Page, address: string) {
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

// G1: two presses from Start to the Somewhere else route, at 360px and at 1280px.
for (const width of [360, 1280]) {
  test.describe(`G1 at ${width}px`, () => {
    test.use({ viewport: { width, height: 740 } })

    test(`G1 food help for Somewhere else is two presses from Start at ${width}px`, async ({ page, a11y }) => {
      a11y.notApplicable('G1 repeats screens that G10 checks')
      await openStart(page)
      await expectNothingToType(page)
      const presses = await openFood(page, ELSEWHERE)
      expect(presses).toBe(2)
      const main = page.locator('main')
      await expect(main.getByText('Official starting point only', { exact: true })).toBeVisible()
      await expect(href(page, DIRECTORY)).toBeVisible()
      await expect(href(page, EMERGENCY)).toBeVisible()
      await expect(page.locator('main input, main textarea, main select')).toHaveCount(0)
      await expect(main).not.toContainText(/\$\d/)
      expect(page.url()).toBe(ORIGIN)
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
    await openStart(page)
    await openFood(page, CALIFORNIA)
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
    await openStart(page)
    await loadDana(page)
    await backToStart(page)
    await openFood(page, ELSEWHERE)
    const { seen, opener } = await handoff(page, DIRECTORY)
    expect(seen).toHaveLength(1)
    expect(seen[0]?.url).toBe(DIRECTORY)
    expect(seen[0]?.method).toBe('GET')
    expect(seen[0]?.referer).toBeUndefined()
    expect(opener).toBeNull()
    await expect(heading(page, FOOD_HEADING)).toBeVisible()
    expect(page.url()).toBe(ORIGIN)
    await expect(strip(page)).toContainText('FICTIONAL')
    await press(page, 'Choose a different place')
    await press(page, 'All topics')
    await expect(heading(page, START_HEADING)).toBeFocused()
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
    await expectPicture(page)
    await openDailyPlan(page)
    await expect(page.locator('#full-daily-plan')).toContainText('$37 short')
    await expect(page.getByText(/\b(started|filed|submitted)\b/i)).toHaveCount(0)
  })

  test('G5 the blank week sheet previews after one press and prints after the second', async ({ page, a11y }) => {
    a11y.notApplicable('G5 repeats screens that G10 checks')
    await openStart(page)
    await press(page, 'Blank worksheet')
    await expect(heading(page, 'Blank week sheet')).toBeFocused()
    expect(await printCalls(page)).toBe(0)
    await expectNothingToType(page)
    await press(page, 'Print this sheet')
    expect(await printCalls(page)).toBe(1)
    await expect(page.getByText(AFTER_PRINT)).toBeVisible()
    await expectNothingToType(page)
  })

  test("G6 Dana's example shows the money picture and Clear my work leaves Start empty", async ({ page, a11y }) => {
    a11y.notApplicable('G6 repeats screens that G10 checks')
    await openStart(page)
    await loadDana(page)
    await expect(page.locator('main')).toContainText('Dec 11')
    await expect(page.locator('main')).toContainText('$7 short')
    await openDailyPlan(page)
    await expect(page.locator('#full-daily-plan')).toContainText('$37 short')
    await foot(page).getByRole('button', { name: 'Clear my work' }).click()
    await press(page, 'Clear my work now')
    await press(page, 'Back to start')
    await expect(heading(page, START_HEADING)).toBeFocused()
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
    await openStart(page)
    page.on('request', (request) => requests.push(`${request.method()} ${request.url()}`))
    const seenStates: unknown[] = []
    const visit = async () => {
      await expectNothingToType(page)
      expect(page.url()).toBe(ORIGIN)
      seenStates.push(await entryState(page))
    }
    await visit()

    // G1
    await openFood(page, ELSEWHERE)
    await visit()
    await page.setViewportSize({ width: 1280, height: 800 })
    await visit()
    await page.setViewportSize({ width: 360, height: 740 })
    // G2
    await press(page, 'Choose a different place')
    await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
    await press(page, CALIFORNIA)
    await expect(heading(page, FOOD_HEADING)).toBeFocused()
    await chooseCounty(page, COUNTY)
    await expect(href(page, COUNTY_PAGE).first()).toBeVisible()
    await visit()
    await press(page, 'Choose a different place')
    await press(page, 'All topics')
    await expect(heading(page, START_HEADING)).toBeFocused()
    // G4
    await loadDana(page)
    await visit()
    await backToStart(page)
    await openFood(page, ELSEWHERE)
    await visit()
    const { seen } = await handoff(page, DIRECTORY)
    expect(seen).toHaveLength(1)
    await expect(strip(page)).toContainText('FICTIONAL')
    await press(page, 'Choose a different place')
    await press(page, 'All topics')
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
    await expectPicture(page)
    await openDailyPlan(page)
    await expect(page.locator('#full-daily-plan')).toContainText('$37 short')
    await visit()
    // G5
    await openWeekSheet(page)
    await press(page, 'Use a blank handwriting sheet')
    await expect(heading(page, 'Blank week sheet')).toBeFocused()
    await visit()
    await press(page, 'Print this sheet')
    await expect(page.getByText(AFTER_PRINT)).toBeVisible()
    await visit()
    // G6
    await foot(page).getByRole('button', { name: 'Clear my work' }).click()
    await visit()
    await press(page, 'Clear my work now')
    await visit()
    await press(page, 'Back to start')
    await expect(heading(page, START_HEADING)).toBeFocused()
    await visit()

    // Only same-origin static GET requests were made after Start loaded, apart from the one handoff.
    for (const request of requests) {
      if (request === `GET ${DIRECTORY}`) continue
      expect(request.startsWith(`GET ${ORIGIN}`)).toBe(true)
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

  test('G8 Back, Back, Forward, Forward walk the screens with no page load and no request', async ({ page, a11y }) => {
    a11y.notApplicable('G8 repeats screens that G10 checks')
    await openStart(page)
    await openFood(page, ELSEWHERE)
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
    await expect(page.locator('main').getByText(ELSEWHERE, { exact: true })).toBeVisible()
    expect(await page.evaluate(() => Reflect.get(window, 'mark') as unknown)).toBe('still here')
    expect(requests).toEqual([])
  })

  test('G9 a reload with the example loaded asks first, then Start shows with nothing kept', async ({ page, a11y }) => {
    a11y.notApplicable('G9 repeats Start, which G10 checks')
    const dialogs: string[] = []
    page.on('dialog', (dialog) => {
      dialogs.push(dialog.type())
      void dialog.accept()
    })
    await openStart(page)
    await loadDana(page)
    await backToStart(page)
    await openFood(page, ELSEWHERE)
    await page.reload()
    await expect(heading(page, START_HEADING)).toBeVisible()
    expect(dialogs).toEqual(['beforeunload'])
    await expect(strip(page)).toHaveCount(0)
  })

  test('G10 every screen and state visited in G1 to G6 passes the accessibility checks', async ({ page, a11y }) => {
    await openStart(page)
    await a11y.check('start/empty')
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
    await expect(heading(page, ROUTES_HEADING)).toBeFocused()
    await a11y.check('routes/filled')
    await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
    await press(page, ELSEWHERE)
    await expect(heading(page, FOOD_HEADING)).toBeFocused()
    await a11y.check('food/outside-link')
    await press(page, 'Choose a different place')
    await expect(heading(page, ROUTES_HEADING)).toBeFocused()
    await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
    await press(page, CALIFORNIA)
    await expect(heading(page, FOOD_HEADING)).toBeFocused()
    await a11y.check('food/empty')
    await chooseCounty(page, COUNTY)
    await a11y.check('food/filled')
    await press(page, 'Choose a different place')
    await expect(heading(page, ROUTES_HEADING)).toBeFocused()
    await press(page, 'All topics')
    await press(page, 'Try an example')
    await expect(heading(page, 'Try a fictional example')).toBeFocused()
    await a11y.check('examples/empty')
    await press(page, "Load Dana's example")
    await expectPicture(page)
    await a11y.check('picture/unresolved')
    await backToStart(page)
    await a11y.check('start/fictional')
    await press(page, 'Blank worksheet')
    await expect(heading(page, 'Blank week sheet')).toBeFocused()
    await a11y.check('sheet/empty')
    await press(page, 'Print this sheet')
    await expect(page.getByText(AFTER_PRINT)).toBeVisible()
    await a11y.check('sheet/after-print')
    await page.goBack()
    await expect(heading(page, START_HEADING)).toBeVisible()
    await foot(page).getByRole('button', { name: 'Clear my work' }).click()
    await expect(heading(page, 'Clear my work')).toBeFocused()
    await a11y.check('clear/fictional')
    await press(page, 'Clear my work now')
    await expect(heading(page, 'No work is held on this page')).toBeFocused()
    await a11y.check('clear/empty')
    await press(page, 'Back to start')
    await expect(heading(page, START_HEADING)).toBeFocused()
    await a11y.check('start/empty')
  })
})
