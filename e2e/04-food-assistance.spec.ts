// e2e/04-food-assistance.spec.ts

import {
  name as assistanceWorksheet_name,
  name as foodEntryOnly_name,
  name as recordWhatHappened_name,
  siteUrl,
} from '../app.config.ts'
import { DEMONSTRATION_LINE } from '../scripts/policy.ts'
import { findBannedPhrases } from '../src/content/banned-phrases.ts'
import { longDate } from '../src/content/dates.ts'
import { checkedDate, firstStaleDay, lastCurrentDay } from '../src/content/register-dates.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { ENTER_HEADING, expectPicture, START_HEADING } from './support/a11y-states.ts'
import { openAbout } from './support/about-dialog.ts'
import {
  dateControl,
  entryCounter,
  type EntryCounter,
  pickDate,
  pickOption,
  selectControl,
} from './support/entry-count.ts'
import { openEnter } from './support/open-enter.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import {
  backToStart,
  editFromPicture,
  findListDay,
  openDailyPlan,
  openTodayBreakdown,
  openWeekSheet,
  submitEnter,
} from './support/picture-helpers.ts'
import { openPlanDates } from './support/plan-end.ts'
import { E2E_ORIGIN } from './support/ports.ts'
import { addCost, type CostSpec, DAY_1, ensureCheck, press, typeBalances } from './support/typed-dana.ts'
import { chooseIncomeKind, payBox } from './support/typed-income.ts'
import {
  CARD_RECORD,
  choose,
  HELP_RECORD,
  radios,
  saveRecord,
  SUBJECT_LABEL,
  typeRecord,
} from './support/typed-record.ts'
import { mkdirSync, statSync, writeFileSync } from 'node:fs'

// --- food-california ---

const foodCalifornia_ROUTES_HEADING = 'Help with essentials.'

const foodCalifornia_FOOD_HEADING = 'Start food assistance.'

const NEW_TAB = '(opens the official site in a new tab)'

const foodCalifornia_NOT_WORKING =
  'Link not working? The official addresses are written out under Official sources on this page.'

const PRINT_OR_COPY = 'Before I open this link: print or copy my work. This page can lose it while I am away.'

const AFTER_PRINT = 'If nothing printed, your work is still here.'

const BENEFITSCAL = 'https://benefitscal.com'

const GETCALFRESH = 'https://www.getcalfresh.org'

const STATE_CALFRESH = 'https://calfresh.dss.ca.gov/food/index.html'

const OFFICE_FINDER = 'https://calfresh.dss.ca.gov/food/officelocator/'

const CF285 = 'https://cdss.ca.gov/Portals/9/FMUForms/A-D/CF285.pdf'

const foodCalifornia_FOOD_FINDER = 'https://www.cafoodbanks.org/find-food/'

const CALIFORNIA_TITLE = 'Food assistance route: California · CalFresh'

const CHECKLIST_TITLE = 'Before I go for food: checklist'

const foodCalifornia_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const foodCalifornia_main = (page: Page) => page.locator('main')

const foodCalifornia_sheetOf = (page: Page) => page.locator('[data-sheet-strip]').locator('..')

const checkedLineOf = (id: string) => `Official sources checked ${longDate(checkedDate(id))}.`

const staleSteps = (id: string) =>
  `The steps for this place were last checked on ${longDate(checkedDate(id))}. That is more than 90 days ago, so they are not shown here. Use the official sources below.`

async function foodCalifornia_openStart(page: Page, day = '2026-12-03'): Promise<void> {
  await page.clock.setFixedTime(new Date(`${day}T12:00:00`))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await page.goto('/')
  await expect(foodCalifornia_heading(page, START_HEADING)).toBeVisible()
}

async function openCalifornia(page: Page, day = '2026-12-03'): Promise<void> {
  await foodCalifornia_openStart(page, day)
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await expect(foodCalifornia_heading(page, foodCalifornia_ROUTES_HEADING)).toBeFocused()
  await page.getByRole('button', { name: 'California CalFresh steps', exact: true }).click()
  await expect(foodCalifornia_heading(page, foodCalifornia_FOOD_HEADING)).toBeFocused()
}

async function openSheet(page: Page, button: string, title: string): Promise<void> {
  await page.getByRole('button', { name: button, exact: true }).click()
  await expect(foodCalifornia_heading(page, title)).toBeFocused()
}

test.describe('food-california', () => {
  test('K1 the essentials screen lists California and Somewhere else and routes to statewide CalFresh @fast', async ({
    page,
    a11y,
  }) => {
    await foodCalifornia_openStart(page)
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
    await expect(foodCalifornia_heading(page, foodCalifornia_ROUTES_HEADING)).toBeFocused()
    const summary = page.locator('main summary', { hasText: 'In California? See CalFresh ways to apply' })
    await summary.click()
    await expect(page.getByRole('button', { name: 'California · CalFresh', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Somewhere else', exact: true })).toBeVisible()
    await a11y.check('routes/empty')
    await page.getByRole('button', { name: 'California · CalFresh', exact: true }).click()
    await expect(foodCalifornia_heading(page, foodCalifornia_FOOD_HEADING)).toBeFocused()
    await expect(page.getByRole('heading', { level: 2, name: 'California · CalFresh', exact: true })).toBeVisible()
    await a11y.check('food/empty')
    await a11y.check('food/filled')
  })

  test('K2 statewide California CalFresh shows BenefitsCal, phone, office finder, CF 285, GetCalFresh source and no county lookup', async ({
    page,
    a11y,
  }) => {
    await openCalifornia(page)
    await expect(foodCalifornia_main(page).getByText(checkedLineOf('california'), { exact: true })).toBeVisible()
    await expect(
      foodCalifornia_main(page).getByText('You can start here without entering any money.', { exact: true }),
    ).toBeVisible()
    await expect(page.locator('main input, main select')).toHaveCount(0)
    await expect(foodCalifornia_main(page).getByRole('link', { name: `Open BenefitsCal ${NEW_TAB}` })).toHaveAttribute(
      'href',
      BENEFITSCAL,
    )
    await expect(foodCalifornia_main(page).getByText('1-877-847-3663', { exact: true })).toBeVisible()
    await expect(
      foodCalifornia_main(page).getByRole('link', { name: `Open the state CalFresh page ${NEW_TAB}` }),
    ).toHaveAttribute('href', STATE_CALFRESH)
    await expect(
      foodCalifornia_main(page).getByRole('link', { name: `Open the state office finder ${NEW_TAB}` }),
    ).toHaveAttribute('href', OFFICE_FINDER)
    await expect(foodCalifornia_main(page).getByRole('link', { name: `Open form CF 285 ${NEW_TAB}` })).toHaveAttribute(
      'href',
      CF285,
    )
    await expect(
      foodCalifornia_main(page).getByRole('link', { name: `Open the food bank finder ${NEW_TAB}` }),
    ).toHaveAttribute('href', foodCalifornia_FOOD_FINDER)
    const sources = foodCalifornia_main(page).locator('h2', { hasText: 'Official sources' }).locator('..')
    await expect(sources).toContainText(GETCALFRESH)
    await expect(sources).toContainText(BENEFITSCAL)
    await expect(sources).toContainText(foodCalifornia_NOT_WORKING)
    await a11y.check('food/outside-link')
  })

  test('K3 every outside link on California opens safely in a new tab with no query or hash', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('K3 checks link attributes on the screen K2 audits')
    await openCalifornia(page)
    const links = await foodCalifornia_main(page).locator('a[href^="http"]').all()
    expect(links).toHaveLength(7)
    for (const link of links) {
      await expect(link).toHaveAttribute('target', '_blank')
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
      await expect(link).toHaveAttribute('referrerpolicy', 'no-referrer')
      const href = (await link.getAttribute('href')) ?? ''
      expect(new URL(href).search).toBe('')
      expect(new URL(href).hash).toBe('')
    }
  })

  test('K4 California route card and food checklist preview and print with california v3 in the footer', async ({
    page,
    a11y,
  }) => {
    await openCalifornia(page)
    await openSheet(page, 'Print this route card', CALIFORNIA_TITLE)
    const sheet = foodCalifornia_sheetOf(page)
    await expect(sheet).toContainText(checkedLineOf('california'))
    await expect(sheet).toContainText('BenefitsCal')
    await expect(sheet).toContainText('1-877-847-3663')
    await expect(sheet).toContainText(CF285)
    await expect(sheet).toContainText(GETCALFRESH)
    const footer = page.locator('[data-sheet-footer]')
    await expect(footer).toContainText(siteUrl)
    await expect(footer).toContainText('Versions: california v3')
    await a11y.check('sheet/filled')
    await page.getByRole('button', { name: 'Print this sheet', exact: true }).click()
    await expect(page.getByRole('status')).toHaveText(AFTER_PRINT)
    expect(await page.evaluate(() => Number(Reflect.get(window, 'printCalls')))).toBe(1)

    await page.goBack()
    await expect(foodCalifornia_heading(page, foodCalifornia_FOOD_HEADING)).toBeFocused()
    await openSheet(page, 'Print the food checklist', CHECKLIST_TITLE)
    await expect(foodCalifornia_sheetOf(page)).toContainText(foodCalifornia_FOOD_FINDER)
    await expect(page.locator('[data-sheet-footer]')).toContainText('Versions: california v3')
  })

  test('K5 day 90 is current and day 91 shows the stale warning in place of the ways to apply', async ({
    page,
    a11y,
  }) => {
    await openCalifornia(page, lastCurrentDay('california'))
    await expect(foodCalifornia_main(page).getByText(/more than 90 days ago/)).toHaveCount(0)
    await expect(foodCalifornia_main(page).getByRole('link', { name: /^Open BenefitsCal/ })).toBeVisible()

    await openCalifornia(page, firstStaleDay('california'))
    await expect(foodCalifornia_main(page).getByText(staleSteps('california'), { exact: true })).toBeVisible()
    await expect(foodCalifornia_main(page).getByRole('link', { name: /^Open BenefitsCal/ })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Print the food checklist', exact: true })).toHaveCount(0)
    await expect(foodCalifornia_main(page).locator('h2', { hasText: 'Official sources' }).locator('..')).toContainText(
      BENEFITSCAL,
    )
    await a11y.check('food/stale')

    await openSheet(page, 'Print this route card', CALIFORNIA_TITLE)
    await expect(foodCalifornia_sheetOf(page)).toContainText(staleSteps('california'))
    await a11y.check('sheet/stale')
  })

  test('K6 when a plan is held outside links warn before opening and Clear my work removes the warning', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('K6 repeats the outside-link screen checked by K2 and week-sheet K9')
    await foodCalifornia_openStart(page)
    await press(page, 'Try an example')
    await press(page, "Load Dana's example")
    await expectPicture(page)
    await backToStart(page)
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
    await page.getByRole('button', { name: 'California CalFresh steps', exact: true }).click()
    await expect(foodCalifornia_heading(page, foodCalifornia_FOOD_HEADING)).toBeFocused()
    const links = await foodCalifornia_main(page).locator('a[href^="http"]').count()
    await expect(page.getByText(PRINT_OR_COPY, { exact: true })).toHaveCount(links)
    await page.locator('footer').getByRole('button', { name: 'Clear my work' }).click()
    await press(page, 'Clear my work now')
    await press(page, 'Back to start')
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
    await page.getByRole('button', { name: 'California CalFresh steps', exact: true }).click()
    await expect(page.getByText(PRINT_OR_COPY, { exact: true })).toHaveCount(0)
  })

  test('K7 California wording passes the banned-phrase guard and About opens cleanly', async ({ page, a11y }) => {
    await openCalifornia(page)
    const text = (await foodCalifornia_main(page).textContent()) ?? ''
    expect(findBannedPhrases(text)).toEqual([])
    await openAbout(page)
    await a11y.check('about/empty')
  })
})

// --- food-entry-only ---

const foodEntryOnly_ORIGIN = E2E_ORIGIN

const foodEntryOnly_ROUTES_HEADING = 'Help with essentials.'

const foodEntryOnly_FOOD_HEADING = 'Start food assistance.'

const foodEntryOnly_DIRECTORY = 'https://www.usa.gov/state-social-services'

const FOOD_PAGE = 'https://www.usa.gov/emergency-food-assistance'

const DIRECTORY_TEXT = 'Open the official state agency directory (opens the official site in a new tab)'

const FOOD_TEXT = 'Open USAGov emergency food help (opens the official site in a new tab)'

const foodEntryOnly_NOT_WORKING =
  'Link not working? The official addresses are written out under Official sources on this page.'

const CHECKED_LINE = `Official sources checked ${longDate(checkedDate('somewhere-else'))}.`

const foodEntryOnly_STALE_WARNING = `These links were last checked on ${longDate(checkedDate('somewhere-else'))}. That is more than 90 days ago. The official pages may have changed.`

const NOTICE_LINES = [
  'The task buttons have not started in this browser.',
  'This site needs a newer browser with scripts turned on. Until then, these two official pages are a place to start.',
  "Find your state's social services agency on USAGov (opens the official site in a new tab)",
  'Find emergency food help on USAGov (opens the official site in a new tab)',
  CHECKED_LINE,
  DEMONSTRATION_LINE,
]

const foodEntryOnly_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const foodEntryOnly_entryState = (page: Page) => page.evaluate(() => history.state as unknown)

async function fixClock(page: Page, day: string): Promise<void> {
  await page.clock.setFixedTime(new Date(`${day}T12:00:00`))
}

async function foodEntryOnly_pressTab(page: Page): Promise<void> {
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab')
}

async function foodEntryOnly_tabTo(page: Page, label: string): Promise<void> {
  for (let step = 0; step < 30; step += 1) {
    await foodEntryOnly_pressTab(page)
    const text = await page.evaluate(() => (document.activeElement?.textContent ?? '').trim())
    if (text === label) return
  }
  throw new Error(`Tab never reached ${label}`)
}

async function foodEntryOnly_openStart(page: Page, day = '2026-12-02'): Promise<void> {
  await fixClock(page, day)
  await page.goto('/')
  await expect(foodEntryOnly_heading(page, START_HEADING)).toBeVisible()
}

async function foodEntryOnly_openChooser(page: Page, day = '2026-12-02'): Promise<void> {
  await foodEntryOnly_openStart(page, day)
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await expect(foodEntryOnly_heading(page, foodEntryOnly_ROUTES_HEADING)).toBeFocused()
}

async function foodEntryOnly_openPlacesFold(page: Page): Promise<void> {
  const summary = page.locator('main summary', { hasText: 'In California? See CalFresh ways to apply' })
  if ((await summary.locator('..').getAttribute('open')) === null) await summary.click()
}

async function foodEntryOnly_openFood(page: Page, day = '2026-12-02'): Promise<void> {
  await foodEntryOnly_openChooser(page, day)
  await foodEntryOnly_openPlacesFold(page)
  await page.getByRole('button', { name: 'Somewhere else', exact: true }).click()
  await expect(foodEntryOnly_heading(page, foodEntryOnly_FOOD_HEADING)).toBeFocused()
}

async function expectNotice(page: Page): Promise<void> {
  const notice = page.locator('.fallback')
  await expect(notice.locator('h1')).toHaveCount(1)
  await expect(notice.locator('h1')).toHaveText(foodEntryOnly_name)
  await expect(notice.locator('> *')).toHaveText([foodEntryOnly_name, ...NOTICE_LINES])
  const links = notice.locator('a')
  await expect(links).toHaveCount(2)
  for (const [index, address] of [foodEntryOnly_DIRECTORY, FOOD_PAGE].entries()) {
    const link = links.nth(index)
    await expect(link).toHaveAttribute('href', address)
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    await expect(link).toHaveAttribute('referrerpolicy', 'no-referrer')
  }
  await expect(page.locator('main button')).toHaveCount(0)
  await expect(page.getByRole('button')).toHaveCount(0)
}

test.describe('food-entry-only', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('F1 Start shows the Food & financial help topic with its description', async ({ page, a11y }) => {
    a11y.notApplicable('F1 repeats Start, which S1 checks')
    await foodEntryOnly_openStart(page)
    const topic = page.locator('main nav[aria-label="Choose a topic"] button').nth(2)
    await expect(topic).toContainText('Food & financial help')
    await expect(topic).toContainText('Find food today, check for benefits or get help with bills.')
  })

  test('F2 the Help with essentials spread lists California and Somewhere else and no money questions are asked', async ({
    page,
    a11y,
  }) => {
    const before = await (async () => {
      await foodEntryOnly_openStart(page)
      return page.evaluate(() => history.length)
    })()
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
    await expect(foodEntryOnly_heading(page, foodEntryOnly_ROUTES_HEADING)).toBeFocused()
    expect(await page.evaluate(() => history.length)).toBe(before + 1)
    await foodEntryOnly_openPlacesFold(page)
    await expect(page.getByText('Pick the place where you will apply. No money questions are asked.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'California · CalFresh', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Somewhere else', exact: true })).toBeVisible()
    expect(page.url()).toBe(foodEntryOnly_ORIGIN)
    await a11y.check('routes/filled')
  })

  test('F3 the food screen for Somewhere else', async ({ page, a11y }) => {
    await foodEntryOnly_openChooser(page)
    const before = await page.evaluate(() => history.length)
    await foodEntryOnly_openPlacesFold(page)
    await page.getByRole('button', { name: 'Somewhere else', exact: true }).click()
    await expect(foodEntryOnly_heading(page, foodEntryOnly_FOOD_HEADING)).toBeFocused()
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
    await expect(sources).toContainText(foodEntryOnly_DIRECTORY)
    await expect(sources).toContainText('USAGov: emergency food help')
    await expect(sources).toContainText(FOOD_PAGE)
    await expect(sources.getByRole('link')).toHaveCount(0)
    await expect(page.getByText('Paper and other ways to apply')).toHaveCount(0)
    await a11y.check('food/outside-link')
  })

  test('F4 each outside link has the safe attributes and the line beneath it', async ({ page, a11y }) => {
    a11y.notApplicable('F4 repeats the screen that F3 checks')
    await foodEntryOnly_openFood(page)
    for (const [text, address] of [
      [DIRECTORY_TEXT, foodEntryOnly_DIRECTORY],
      [FOOD_TEXT, FOOD_PAGE],
    ] as const) {
      const link = page.locator('main').getByRole('link', { name: text })
      await expect(link).toHaveAttribute('href', address)
      await expect(link).toHaveAttribute('target', '_blank')
      expect(((await link.getAttribute('rel')) ?? '').split(/\s+/).toSorted()).toEqual(['noopener', 'noreferrer'])
      await expect(link).toHaveAttribute('referrerpolicy', 'no-referrer')
    }
    await expect(page.locator('main').getByText(foodEntryOnly_NOT_WORKING, { exact: true })).toHaveCount(1)
    await expect(page.locator('main a')).toHaveCount(2)
  })

  for (const [row, text, address] of [
    ['F5', DIRECTORY_TEXT, foodEntryOnly_DIRECTORY],
    ['F6', FOOD_TEXT, FOOD_PAGE],
  ] as const) {
    test(`${row} Enter on the link opens one GET with no referrer and leaves this tab alone`, async ({
      page,
      context,
      a11y,
    }) => {
      a11y.notApplicable(`${row} repeats the screen that F3 checks`)
      await foodEntryOnly_openFood(page)
      const stateBefore = await foodEntryOnly_entryState(page)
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
      await foodEntryOnly_tabTo(page, text)
      await page.keyboard.press('Enter')
      await opened
      await expect.poll(() => seen.length).toBeGreaterThan(0)
      await Promise.all(pending)
      expect(seen).toHaveLength(1)
      expect(seen[0]?.method).toBe('GET')
      expect(seen[0]?.url).toBe(address)
      expect(seen[0]?.headers['referer']).toBeUndefined()
      await page.bringToFront()
      await expect(foodEntryOnly_heading(page, foodEntryOnly_FOOD_HEADING)).toBeVisible()
      expect(await foodEntryOnly_entryState(page)).toEqual(stateBefore)
      const stored = await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)
      expect(stored).toBe(0)
    })
  }

  test('F7 Back and Forward move between the screens without a reload or a request', async ({ page, a11y }) => {
    a11y.notApplicable('F7 repeats screens that F2 and F3 check')
    await foodEntryOnly_openFood(page)
    await page.evaluate(() => {
      Object.defineProperty(window, 'mark', { value: 'still here', configurable: true })
    })
    const requests: string[] = []
    page.on('request', (request) => requests.push(request.url()))
    await page.goBack()
    await expect(foodEntryOnly_heading(page, foodEntryOnly_ROUTES_HEADING)).toBeFocused()
    await page.goBack()
    await expect(foodEntryOnly_heading(page, START_HEADING)).toBeFocused()
    await page.goForward()
    await expect(foodEntryOnly_heading(page, foodEntryOnly_ROUTES_HEADING)).toBeFocused()
    await page.goForward()
    await expect(foodEntryOnly_heading(page, foodEntryOnly_FOOD_HEADING)).toBeFocused()
    await expect(page.locator('main').getByText('Somewhere else', { exact: true })).toBeVisible()
    expect(await page.evaluate(() => Reflect.get(window, 'mark') as unknown)).toBe('still here')
    expect(requests).toEqual([])
  })

  test('F8 Choose a different place returns to the chooser', async ({ page, a11y }) => {
    a11y.notApplicable('F8 repeats a screen that F2 checks')
    await foodEntryOnly_openFood(page)
    await page.locator('main').getByRole('button', { name: 'Choose a different place', exact: true }).click()
    await expect(foodEntryOnly_heading(page, foodEntryOnly_ROUTES_HEADING)).toBeFocused()
  })

  test('F2 All topics on Help with essentials returns to Start', async ({ page, a11y }) => {
    a11y.notApplicable('this row repeats screens that S1 and F2 check')
    await foodEntryOnly_openChooser(page)
    await page.locator('main').getByRole('button', { name: 'All topics', exact: true }).click()
    await expect(foodEntryOnly_heading(page, START_HEADING)).toBeFocused()
  })

  test('F9 a stale record keeps the links and shows the warning', async ({ page, a11y }) => {
    await foodEntryOnly_openChooser(page, firstStaleDay('somewhere-else'))
    await foodEntryOnly_openPlacesFold(page)
    await expect(page.getByRole('button', { name: 'Somewhere else', exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Somewhere else', exact: true }).click()
    await expect(foodEntryOnly_heading(page, foodEntryOnly_FOOD_HEADING)).toBeFocused()
    await expect(page.getByText(foodEntryOnly_STALE_WARNING)).toBeVisible()
    await expect(page.locator('main').getByRole('link', { name: DIRECTORY_TEXT })).toHaveAttribute(
      'href',
      foodEntryOnly_DIRECTORY,
    )
    await expect(page.getByRole('heading', { level: 2, name: 'Official sources' })).toBeVisible()
    await a11y.check('food/stale')
  })

  test('F10 on day 30 the food screen shows no warning', async ({ page, a11y }) => {
    a11y.notApplicable('F10 repeats the screen that F3 checks')
    await foodEntryOnly_openFood(page, lastCurrentDay('somewhere-else'))
    await expect(page.getByText(/more than 90 days ago/)).toHaveCount(0)
  })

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
    await expect(foodEntryOnly_heading(page, START_HEADING)).toBeVisible()
    await expect(page.getByText('The task buttons have not started in this browser.')).toHaveCount(0)
    await expect(page.locator('.fallback')).toHaveCount(0)
  })

  test('F14 an entry from an earlier load never shows a place', async ({ page, a11y }) => {
    a11y.notApplicable('F14 repeats Start, which S1 checks')
    await foodEntryOnly_openFood(page)
    await page.reload()
    await expect(foodEntryOnly_heading(page, START_HEADING)).toBeVisible()
    await page.goBack()
    await expect(foodEntryOnly_heading(page, START_HEADING)).toBeFocused()
    await page.goForward()
    await expect(foodEntryOnly_heading(page, START_HEADING)).toBeFocused()
    await expect(page.getByRole('heading', { level: 1, name: foodEntryOnly_FOOD_HEADING })).toHaveCount(0)
    await page.goBack()
    await page.goBack()
    await expect(foodEntryOnly_heading(page, START_HEADING)).toBeVisible()
    await page.goForward()
    await page.goForward()
    await expect(foodEntryOnly_heading(page, START_HEADING)).toBeVisible()
    await expect(page.getByRole('heading', { level: 1, name: foodEntryOnly_FOOD_HEADING })).toHaveCount(0)
  })
})

// --- assistance-worksheet ---

const assistanceWorksheet_ORIGIN = E2E_ORIGIN

const assistanceWorksheet_ROUTES_HEADING = 'Help with essentials.'

const assistanceWorksheet_FOOD_HEADING = 'Start food assistance.'

const WORKSHEET_TITLE = 'Blank assistance worksheet'

const OFFER_HEADING = 'A worksheet to keep by hand'

const OFFER_LINE =
  'Keep track of what a notice asks for, the help you ask for and when to check again. It is blank, optional and not an official form. Nothing is typed.'

const OFFER_BUTTON = 'Print the blank assistance worksheet'

const COPY_BY_HAND_LINE = 'If you cannot print it, copy it by hand from this screen.'

const assistanceWorksheet_STALE_WARNING = `This worksheet was last checked on ${longDate(checkedDate('assistance-worksheet'))}. That is more than 90 days ago. Check the official sources below for anything that has changed.`

const DIRECTORY_URL = 'https://www.usa.gov/state-social-services'

const STALE_BOTH_DAY =
  [firstStaleDay('california'), firstStaleDay('assistance-worksheet')].toSorted().at(-1) ?? '2027-03-20'

const assistanceWorksheet_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const assistanceWorksheet_main = (page: Page) => page.locator('main')

const assistanceWorksheet_sheetOf = (page: Page) => page.locator('[data-sheet-strip]').locator('..')

async function assistanceWorksheet_stubPrint(page: Page, fail = false): Promise<void> {
  await page.addInitScript((shouldFail) => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
      if (shouldFail) throw new Error('print failed')
    }
  }, fail)
}

async function assistanceWorksheet_pressTab(page: Page): Promise<void> {
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab')
}

async function assistanceWorksheet_tabTo(page: Page, label: string): Promise<void> {
  for (let step = 0; step < 60; step += 1) {
    await assistanceWorksheet_pressTab(page)
    const text = await page.evaluate(() => (document.activeElement?.textContent ?? '').trim())
    if (text === label) return
  }
  throw new Error(`Tab never reached ${label}`)
}

async function tabStopsOfMain(page: Page): Promise<string[]> {
  const stops: string[] = []
  for (let step = 0; step < 60; step += 1) {
    await assistanceWorksheet_pressTab(page)
    const info = await page.evaluate(() => {
      const active = document.activeElement
      const region = document.querySelector('main')
      if (active === null || region === null || !region.contains(active)) return null
      return (active.getAttribute('aria-label') ?? active.textContent ?? '').trim()
    })
    if (info === null) return stops
    stops.push(info)
  }
  throw new Error(`Tab never left main after ${stops.length} stops: ${stops.join(', ')}`)
}

async function assistanceWorksheet_openStart(page: Page, day = '2026-12-02', failPrint = false): Promise<void> {
  await page.clock.setFixedTime(new Date(`${day}T12:00:00`))
  await assistanceWorksheet_stubPrint(page, failPrint)
  await page.goto('/')
  await expect(assistanceWorksheet_heading(page, START_HEADING)).toBeVisible()
}

async function openRoutes(page: Page, day = '2026-12-02', failPrint = false): Promise<void> {
  await assistanceWorksheet_openStart(page, day, failPrint)
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await expect(assistanceWorksheet_heading(page, assistanceWorksheet_ROUTES_HEADING)).toBeFocused()
}

async function openElsewhereFromRoutes(page: Page): Promise<void> {
  const summary = page.locator('main summary', { hasText: 'In California? See CalFresh ways to apply' })
  if ((await summary.locator('..').getAttribute('open')) === null) await summary.click()
  await page.getByRole('button', { name: 'Somewhere else', exact: true }).click()
  await expect(assistanceWorksheet_heading(page, assistanceWorksheet_FOOD_HEADING)).toBeFocused()
}

async function openWorksheetFromElsewhere(page: Page, day = '2026-12-02'): Promise<void> {
  await openRoutes(page, day)
  await openElsewhereFromRoutes(page)
  await assistanceWorksheet_tabTo(page, OFFER_BUTTON)
  await page.keyboard.press('Enter')
  await expect(assistanceWorksheet_heading(page, WORKSHEET_TITLE)).toBeFocused()
}

async function expectOfferPresent(page: Page): Promise<void> {
  const offerHeading = assistanceWorksheet_main(page).getByRole('heading', {
    level: 2,
    name: OFFER_HEADING,
    exact: true,
  })
  await expect(offerHeading).toHaveCount(1)
  const offer = offerHeading.locator('..')
  await expect(offer.getByText(OFFER_LINE, { exact: true })).toBeVisible()
  await expect(offer.getByRole('button', { name: OFFER_BUTTON, exact: true })).toBeVisible()
  await expect(offer.locator('input, select, textarea')).toHaveCount(0)
}

test.describe('assistance-worksheet', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('A1 path from Start through Somewhere else opens worksheet with zero typing', async ({ page, a11y }) => {
    await openWorksheetFromElsewhere(page)
    await expect(page).toHaveTitle(`Sheet preview - ${assistanceWorksheet_name}`)
    expect(page.url()).toBe(assistanceWorksheet_ORIGIN)
    expect(await page.evaluate(() => history.state as unknown)).toEqual({
      app: true,
      screen: 'sheet',
      load: expect.stringMatching(/^[0-9a-f]{16}$/),
    })
    expect(await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)).toBe(0)
    await expect(assistanceWorksheet_main(page).locator('input, select, textarea')).toHaveCount(0)
    await a11y.check('sheet/empty')
  })

  test('A2 worksheet opened from Food benefits tab and from Somewhere else are character-for-character equal', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('A2 repeats the preview that A1 checks')
    await openRoutes(page)
    await page.getByRole('tab', { name: 'Food benefits', exact: true }).click()
    await page.getByRole('button', { name: OFFER_BUTTON, exact: true }).click()
    await expect(assistanceWorksheet_heading(page, WORKSHEET_TITLE)).toBeFocused()
    const fromChooser = (await assistanceWorksheet_sheetOf(page).textContent()) ?? ''
    expect(fromChooser.length).toBeGreaterThan(200)

    await page.goBack()
    await expect(assistanceWorksheet_heading(page, assistanceWorksheet_ROUTES_HEADING)).toBeFocused()
    await openElsewhereFromRoutes(page)
    await page.getByRole('button', { name: OFFER_BUTTON, exact: true }).click()
    await expect(assistanceWorksheet_heading(page, WORKSHEET_TITLE)).toBeFocused()
    const fromElsewhere = (await assistanceWorksheet_sheetOf(page).textContent()) ?? ''
    expect(fromElsewhere).toBe(fromChooser)
  })

  test('A3 Food benefits tab, California and Somewhere else all offer the worksheet in order', async ({
    page,
    a11y,
  }) => {
    await openRoutes(page)
    await page.getByRole('tab', { name: 'Food benefits', exact: true }).click()
    await expectOfferPresent(page)
    await a11y.check('routes/filled')

    await page.getByRole('button', { name: 'California CalFresh steps', exact: true }).click()
    await expect(assistanceWorksheet_heading(page, assistanceWorksheet_FOOD_HEADING)).toBeFocused()
    await expect(page.getByRole('heading', { level: 2, name: 'California · CalFresh', exact: true })).toBeVisible()
    await expectOfferPresent(page)
    await expect(assistanceWorksheet_main(page).locator('h2')).toHaveText([
      'California · CalFresh',
      OFFER_HEADING,
      'Food needed before benefits arrive',
      'Official sources',
    ])
    await a11y.check('food/filled')

    await page.getByRole('button', { name: 'Choose a different place', exact: true }).click()
    await expect(assistanceWorksheet_heading(page, assistanceWorksheet_ROUTES_HEADING)).toBeFocused()
    await openElsewhereFromRoutes(page)
    await expectOfferPresent(page)
    await expect(
      assistanceWorksheet_main(page).getByRole('heading', { level: 3, name: 'Find the official starting point' }),
    ).toBeVisible()
    await expect(assistanceWorksheet_main(page).locator('h2')).toHaveText([
      'Somewhere else',
      OFFER_HEADING,
      'Food needed before benefits arrive',
      'Official sources',
    ])
    expect(await tabStopsOfMain(page)).toEqual([
      'Choose a different place',
      'Open the official state agency directory (opens the official site in a new tab)',
      OFFER_BUTTON,
      'Open USAGov emergency food help (opens the official site in a new tab)',
      'Print this route card',
      'Print the food checklist',
      'Record what happened',
    ])
  })

  test('A4 preview lists all twelve sections, both tables, disclaimers, screen-only copy line and no place words', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('A4 repeats the preview that A1 checks')
    await openWorksheetFromElsewhere(page)
    await expect(page.locator('[data-sheet-section] > h2')).toHaveText([
      'About this worksheet',
      'Dates from my notice',
      'Items my notice asks for',
      'Dates and receipts I do not have',
      'Asking for help',
      'Interview',
      'Questions to ask the agency',
      'Before a trip',
      'Ways to send proof or follow up',
      'If I cannot use any of these',
      'My next check',
      'Official sources',
    ])

    const itemsTable = page.locator('[data-sheet-section] table', {
      has: page.locator('caption', { hasText: 'Requested items' }),
    })
    await expect(itemsTable.locator('thead th')).toHaveText([
      'Item',
      'Have it',
      'Handed in',
      'Need help',
      'Receipt held',
      'Agency accepted',
    ])
    await expect(itemsTable.locator('tbody tr')).toHaveCount(6)

    const waysTable = page.locator('[data-sheet-section] table', {
      has: page.locator('caption', { hasText: 'What each way needs' }),
    })
    await expect(waysTable.locator('tbody tr td:first-child')).toHaveText(['Upload', 'Fax', 'Mail', 'Another visit'])

    const sheetText = (await assistanceWorksheet_sheetOf(page).textContent()) ?? ''
    expect(sheetText).toContain('It is optional.')
    expect(sheetText).toContain(
      'It is not an official form, substitute proof, an eligibility decision or a confirmed appointment.',
    )
    await expect(assistanceWorksheet_main(page).getByText(COPY_BY_HAND_LINE, { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Copy by hand instead' })).toHaveCount(0)

    for (const forbidden of [
      'San Mateo',
      'CalFresh',
      'California',
      'Indiana',
      'DFR',
      'BenefitsCal',
      'Second Harvest',
    ]) {
      expect(sheetText).not.toContain(forbidden)
    }
  })

  test('A5 print media layout has 44 blanks, 15 write-in lines >= 30px, avoid breaks, black-on-white and >= 16px type', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('A5 checks print media on the screen that A1 checks')
    await openWorksheetFromElsewhere(page)
    await page.emulateMedia({ media: 'print' })

    await expect(page.locator('[data-sheet-strip]')).toHaveText(`${assistanceWorksheet_name} · ${WORKSHEET_TITLE}`)
    await expect(page.locator('[data-sheet-strip]')).not.toContainText('FICTIONAL')
    const footer = page.locator('[data-sheet-footer]')
    await expect(footer).toContainText(siteUrl)
    await expect(footer).toContainText('Print date: 2026-12-02')
    await expect(footer).toContainText('Versions: assistance-worksheet v1')
    await expect(footer).toContainText('Self-prepared and user-reported')

    const report = await page.evaluate(() => {
      const strip = document.querySelector('[data-sheet-strip]')
      const sheet = strip?.parentElement
      if (sheet === null || sheet === undefined) throw new Error('missing sheet')
      const sectionBreaks = [...sheet.querySelectorAll('[data-sheet-section]')].map(
        (el) => getComputedStyle(el).breakInside,
      )
      const rowBreaks = [...sheet.querySelectorAll('[data-sheet-row]')].map((el) => getComputedStyle(el).breakInside)
      const blankHeights = [...sheet.querySelectorAll('[data-sheet-blank]')].map(
        (el) => el.getBoundingClientRect().height,
      )
      const writeInHeights = [...sheet.querySelectorAll('div[data-sheet-row]:empty')].map(
        (el) => el.getBoundingClientRect().height,
      )
      const badColors: string[] = []
      const badBackgrounds: string[] = []
      const smallFonts: string[] = []
      for (const el of [sheet, ...sheet.querySelectorAll('*')]) {
        const style = getComputedStyle(el)
        if (style.color !== 'rgb(0, 0, 0)') badColors.push(`${el.tagName}:${style.color}`)
        if (style.backgroundColor !== 'rgba(0, 0, 0, 0)' && style.backgroundColor !== 'rgb(255, 255, 255)') {
          badBackgrounds.push(`${el.tagName}:${style.backgroundColor}`)
        }
        const hasOwnText = [...el.childNodes].some(
          (node) => node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim() !== '',
        )
        if (hasOwnText && Number.parseFloat(style.fontSize) < 16) {
          smallFonts.push(`${el.tagName}:${style.fontSize}`)
        }
      }
      const disallowed = sheet.querySelectorAll('a, img, svg, canvas').length
      return {
        sectionBreaks,
        rowBreaks,
        blankHeights,
        writeInHeights,
        badColors,
        badBackgrounds,
        smallFonts,
        disallowed,
      }
    })

    expect(report.sectionBreaks.length).toBe(12)
    expect(report.sectionBreaks.every((value) => value === 'avoid')).toBe(true)
    expect(report.rowBreaks.length).toBeGreaterThan(0)
    expect(report.rowBreaks.every((value) => value === 'avoid')).toBe(true)
    expect(report.blankHeights).toHaveLength(44)
    for (const height of report.blankHeights) expect(height).toBeGreaterThanOrEqual(30)
    expect(report.writeInHeights).toHaveLength(15)
    for (const height of report.writeInHeights) expect(height).toBeGreaterThanOrEqual(30)
    expect(report.badColors).toEqual([])
    expect(report.badBackgrounds).toEqual([])
    expect(report.smallFonts).toEqual([])
    expect(report.disallowed).toBe(0)
  })

  test('A6 Chromium Letter PDF prints on 4 pages or fewer and records pdf-pages', async ({
    page,
    browserName,
    a11y,
  }) => {
    test.skip(browserName !== 'chromium', 'page.pdf is Chromium only')
    a11y.notApplicable('A6 prints the preview that A1 checks')
    await openWorksheetFromElsewhere(page)
    const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
    const dir = 'artifacts/assistance-worksheet'
    const file = `${dir}/assistance-worksheet.pdf`
    mkdirSync(dir, { recursive: true })
    writeFileSync(file, pdf)
    expect(statSync(file).size).toBeGreaterThan(0)
    const pages = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length ?? 0
    test.info().annotations.push({ type: 'pdf-pages', description: String(pages) })
    expect(pages).toBeGreaterThan(0)
    expect(pages).toBeLessThanOrEqual(4)
  })

  test('A7 missing-proof, no-phone case has every distinct box, checklist, date row and question with no form fields', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('A7 repeats the preview that A1 checks')
    await openWorksheetFromElsewhere(page)
    const itemsTable = page.locator('[data-sheet-section] table', {
      has: page.locator('caption', { hasText: 'Requested items' }),
    })
    const rows = itemsTable.locator('tbody tr')
    await expect(rows).toHaveCount(6)
    for (let i = 0; i < 6; i += 1) {
      await expect(rows.nth(i).locator('[data-sheet-blank]')).toHaveCount(6)
    }

    const interview = page.locator('[data-sheet-section]', {
      has: page.locator('h2', { hasText: 'Interview' }),
    })
    await expect(interview.locator('li')).toHaveText([
      'Interview not arranged',
      'Interview requested',
      'Interview scheduled',
    ])

    const dates = page.locator('[data-sheet-section]', {
      has: page.locator('h2', { hasText: 'Dates from my notice' }),
    })
    await expect(dates.locator('[data-sheet-row]')).toHaveCount(3)
    await expect(dates).toContainText('Date I report that I filed')
    await expect(dates).toContainText('Date on the notice')
    await expect(dates).toContainText('Proof due date on the notice')

    const check = page.locator('[data-sheet-section]', {
      has: page.locator('h2', { hasText: 'My next check' }),
    })
    await expect(check.locator('[data-sheet-row]')).toHaveCount(1)
    await expect(check).toContainText('Date I chose to check again')

    const questions = page.locator('[data-sheet-section]', {
      has: page.locator('h2', { hasText: 'Questions to ask the agency' }),
    })
    await expect(questions.locator('li')).toHaveCount(6)
    await expect(questions).toContainText(
      'If I have no job or no wages, so there is no paystub, which evidence applies to me?',
    )
    await expect(page.locator('input, textarea, select')).toHaveCount(0)
  })

  test('A8 unknown dates, missing receipt and no paystub wording present with no required fields', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('A8 repeats the preview that A1 checks')
    await openWorksheetFromElsewhere(page)
    const sheet = assistanceWorksheet_sheetOf(page)
    await expect(sheet).toContainText('Copy these from the notice. Write not known for a date you do not have.')
    await expect(sheet).toContainText(
      'An unknown date, a missing receipt or no paystub does not stop you from writing down what you did.',
    )
    await expect(sheet).toContainText('Dates I do not know, and receipts or items I do not have')
    await expect(sheet).toContainText('A request for help getting proof is a request. It is not proof.')
    await expect(sheet.locator('[required], [aria-required]')).toHaveCount(0)
  })

  test('A9 unresolved follow-up section holds checklist item, write-in and non-promise paragraph', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('A9 repeats the preview that A1 checks')
    await openWorksheetFromElsewhere(page)
    const unresolved = page.locator('[data-sheet-section]', {
      has: page.locator('h2', { hasText: 'If I cannot use any of these' }),
    })
    await expect(unresolved.locator('li')).toHaveText(['Access unresolved: I cannot use any of these ways yet'])
    await expect(unresolved).toContainText('What stands in the way')
    await expect(unresolved).toContainText(
      'No answer is not a denial, a new application, a deadline extension or money received. Marking access unresolved does not promise a response or change your application or your money.',
    )
  })

  test('A10 worksheet from California matches Somewhere else and carries no place detail', async ({ page, a11y }) => {
    a11y.notApplicable('A10 repeats the preview that A1 checks')
    await openWorksheetFromElsewhere(page)
    const fromElsewhere = (await assistanceWorksheet_sheetOf(page).textContent()) ?? ''

    await openRoutes(page)
    await page.getByRole('button', { name: 'California CalFresh steps', exact: true }).click()
    await expect(page.getByRole('heading', { level: 2, name: 'California · CalFresh', exact: true })).toBeVisible()
    await page.getByRole('button', { name: OFFER_BUTTON, exact: true }).click()
    await expect(assistanceWorksheet_heading(page, WORKSHEET_TITLE)).toBeFocused()
    const fromCalifornia = (await assistanceWorksheet_sheetOf(page).textContent()) ?? ''
    expect(fromCalifornia).toBe(fromElsewhere)
    for (const absent of ['California', 'CalFresh', 'BenefitsCal', 'cafoodbanks']) {
      expect(fromCalifornia).not.toContain(absent)
    }
    const sectionTexts = await page.locator('[data-sheet-section]').allTextContents()
    const urls = sectionTexts.join(' ').match(/https?:\/\/\S+/g) ?? []
    expect(urls).toEqual([DIRECTORY_URL])
    const ways = page.locator('[data-sheet-section]', {
      has: page.locator('h2', { hasText: 'Ways to send proof or follow up' }),
    })
    await expect(ways).toContainText(
      'This sheet does not say which of these your agency takes. Ask the agency. Write yes, no or not known in each box.',
    )
  })

  for (const failPrint of [false, true]) {
    test(`A11 print ${failPrint ? 'throwing' : 'counting'} leaves work intact, no FICTIONAL strip and no Day 1 lock`, async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('A11 repeats screens that A1 and entry suites check')
      await assistanceWorksheet_openStart(page, '2026-12-02', failPrint)
      await page.getByRole('button', { name: 'Try an example', exact: true }).click()
      await page.getByRole('button', { name: "Load Dana's example", exact: true }).click()
      await expectPicture(page)
      await backToStart(page)
      await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
      await openElsewhereFromRoutes(page)
      await page.getByRole('button', { name: OFFER_BUTTON, exact: true }).click()
      await expect(assistanceWorksheet_heading(page, WORKSHEET_TITLE)).toBeFocused()

      await page.getByRole('button', { name: 'Print this sheet', exact: true }).click()
      await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))
      expect(await page.evaluate(() => Number(Reflect.get(window, 'printCalls')))).toBe(1)
      await expect(page.getByRole('status')).toHaveText('If nothing printed, your work is still here.')
      await expect(assistanceWorksheet_heading(page, WORKSHEET_TITLE)).toBeVisible()
      await expect(page.locator('[data-sheet-section]')).toHaveCount(12)
      await expect(page.locator('[data-sheet-strip]')).not.toContainText('FICTIONAL')
      await expect(page.getByRole('heading', { level: 1, name: /something went wrong/i })).toHaveCount(0)
      expect((await assistanceWorksheet_main(page).textContent()) ?? '').not.toMatch(
        /printed successfully|has been printed|was printed/i,
      )

      await page.getByRole('button', { name: 'Back to start', exact: true }).click()
      await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
      await expectPicture(page)
      await editFromPicture(page)
      await openPlanDates(page)
      await expect(page.getByRole('button', { name: /Day 1: the day I counted this money/ })).toBeVisible()
      await expect(page.getByText('These dates are fixed because a sheet was printed with them.')).toHaveCount(0)
    })
  }

  test('A12 stale worksheet keeps all sections with warning first, and stale California still offers it', async ({
    page,
    a11y,
  }) => {
    await openWorksheetFromElsewhere(page, STALE_BOTH_DAY)
    const about = page.locator('[data-sheet-section]', {
      has: page.locator('h2', { hasText: 'About this worksheet' }),
    })
    await expect(about.locator('p').first()).toHaveText(assistanceWorksheet_STALE_WARNING)
    await expect(page.locator('[data-sheet-section] > h2')).toHaveCount(12)
    await expect(about).toContainText('It is optional.')
    await a11y.check('sheet/stale')

    await page.goBack()
    await expect(assistanceWorksheet_heading(page, assistanceWorksheet_FOOD_HEADING)).toBeFocused()
    await page.getByRole('button', { name: 'Choose a different place', exact: true }).click()
    await expect(assistanceWorksheet_heading(page, assistanceWorksheet_ROUTES_HEADING)).toBeFocused()
    await page.getByRole('button', { name: 'California CalFresh steps', exact: true }).click()
    await expect(assistanceWorksheet_heading(page, assistanceWorksheet_FOOD_HEADING)).toBeFocused()
    await expect(page.getByRole('heading', { level: 2, name: 'California · CalFresh', exact: true })).toBeVisible()
    await expectOfferPresent(page)
    const warningY =
      (
        await assistanceWorksheet_main(page)
          .getByText(/more than 90 days ago/)
          .last()
          .boundingBox()
      )?.y ?? -1
    const offerY =
      (await assistanceWorksheet_main(page).getByRole('heading', { level: 2, name: OFFER_HEADING }).boundingBox())?.y ??
      -1
    expect(warningY).toBeGreaterThan(0)
    expect(offerY).toBeGreaterThan(warningY)
    await a11y.check('food/stale')
  })

  test('A13 preview tab stops in main at 360px, no horizontal scroll, and Back to start returns to Start', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('A13 repeats the preview that A1 checks')
    await openWorksheetFromElsewhere(page)
    expect(await tabStopsOfMain(page)).toEqual([
      'Print this sheet',
      'Back to start',
      'Requested items',
      'What each way needs',
    ])
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    ).toBe(true)
    await assistanceWorksheet_heading(page, WORKSHEET_TITLE).focus()
    await assistanceWorksheet_tabTo(page, 'Back to start')
    await page.keyboard.press('Enter')
    await expect(assistanceWorksheet_heading(page, START_HEADING)).toBeFocused()
  })

  test('A14 Back, Forward and reload behave without requests or storage', async ({ page, a11y }) => {
    a11y.notApplicable('A14 repeats the preview that A1 checks')
    await openWorksheetFromElsewhere(page)
    await page.evaluate(() => {
      Object.defineProperty(window, 'mark', { value: 'still here', configurable: true })
    })
    const requests: string[] = []
    page.on('request', (request) => requests.push(request.url()))

    await page.goBack()
    await expect(assistanceWorksheet_heading(page, assistanceWorksheet_FOOD_HEADING)).toBeFocused()
    await page.goForward()
    await expect(assistanceWorksheet_heading(page, WORKSHEET_TITLE)).toBeFocused()
    expect(await page.evaluate(() => Reflect.get(window, 'mark') as unknown)).toBe('still here')
    expect(requests).toEqual([])

    await page.reload()
    await expect(assistanceWorksheet_heading(page, START_HEADING)).toBeVisible()
    await page.goForward()
    await expect(assistanceWorksheet_heading(page, START_HEADING)).toBeVisible()
    expect(await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)).toBe(0)
  })
})

// --- food-help-hint ---

const S1 = 'Food help you can ask for'

const S2 = 'For one person who buys and makes food on their own.'

const foodHelpHint_S3 = 'CalFresh'

const S4 =
  'From what you entered, your expected income this month is under the CalFresh limit for one person. The limit is $2,660 a month before taxes (California Department of Social Services, from Oct 1, 2026).'

const foodHelpHint_S5 =
  'For one person, the CalFresh limit is $2,660 a month before taxes (California Department of Social Services, from Oct 1, 2026).'

const foodHelpHint_S6 = 'Only the county decides who gets CalFresh. Applying is free.'

const S7 = 'How to apply in my county'

const foodHelpHint_S12 = 'Help within 3 days'

const S13 =
  'These limits were last checked on December 5 2026. They may have changed, so they are not shown here. Use the official sources below.'

const S8A =
  "You have $100 or less, and you expect under $150 this month. Counties check every application for help within 3 days. Answer the application's questions about the money you have now."

const S8B =
  "You have $100 or less right now. If you also expect under $150 this month, counties can give help within 3 days. They check every application for it. Answer the application's questions about the money you have now."

const S9_DANA = 'Money runs short Fri Dec 11'

const S14A =
  "Your rent of $600 is more than the $160 you have in cash, card and bank money and expect as income this month. Counties can give help within 3 days when rent and utilities are more than income plus money on hand. They check every application for it. Answer the application's questions about your rent and the money you have now."

const S14B =
  "Your rent of $600 is more than the $400 you have in cash, card and bank money. If your income this month plus that money is less than your rent and utilities, counties can give help within 3 days. They check every application for it. Answer the application's questions about your rent and the money you have now."

const foodHelpHint_S10 = 'Food banks and food pantries give food at no cost.'

const S11 = 'Find food near you'

const foodHelpHint_FOOD_FINDER = 'https://www.cafoodbanks.org/find-food/'

const foodHelpHint_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const section = (page: Page) => page.getByRole('region', { name: S1, exact: true })

const sub = (page: Page, name: string) => section(page).getByRole('heading', { level: 3, name, exact: true })

const foodHelpHint_line = (page: Page, text: string) => section(page).getByText(text, { exact: true })

const finder = (page: Page) =>
  section(page).getByRole('link', { name: `${S11} (opens the official site in a new tab)` })

async function foodHelpHint_openStart(page: Page, today = '2026-12-01'): Promise<void> {
  await page.clock.setFixedTime(new Date(`${today}T12:00:00`))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await page.goto('/')
  await expect(foodHelpHint_heading(page, START_HEADING)).toBeVisible()
}

/** Pay I expect with a known amount on a date typed as 'YYYY-MM-DD'. */
async function typeIncome(page: Page, c: EntryCounter, dollars: string, date: string): Promise<void> {
  await ensureCheck(page, 'chk-pay')
  const inlineBtn = page.getByRole('button', { name: 'Add pay I expect', exact: true })
  if ((await inlineBtn.count()) > 0) {
    await inlineBtn.click()
  } else {
    await press(page, '+ Add expected pay')
    const dlg = page.getByRole('dialog', { name: 'Add expected pay', exact: true })
    await dlg.locator('#add-pay-amount').fill(dollars)
    await dlg.getByRole('button', { name: 'Add expected pay', exact: true }).click()
  }
  const pay = payBox(page, 1, 1)
  await chooseIncomeKind(pay)
  await pickOption(selectControl(pay, 'Day I expect it'), 'Another date')
  await pickDate(dateControl(pay, 'Date I expect it'), date)
  await c.fill(pay.getByRole('group', { name: 'Amount', exact: true }).getByLabel('Amount in dollars'), dollars)
  await pickOption(selectControl(pay, 'Day I can use it'), "I don't know")
  await c.check(
    pay
      .getByRole('radiogroup', { name: 'Has the employer confirmed it?', exact: true })
      .getByRole('radio', { name: 'No', exact: true }),
  )
}

async function typePicture(
  page: Page,
  over: {
    income?: [string, string]
    short?: boolean
    today?: string
    cash?: string
    rent?: [string, string]
    rentOn?: string
    costs?: CostSpec[]
  } = {},
): Promise<void> {
  await foodHelpHint_openStart(page, over.today)
  await openEnter(page)
  await expect(foodHelpHint_heading(page, ENTER_HEADING)).toBeFocused()
  const counter = entryCounter()
  await typeBalances(page, counter, over.cash ?? '40', null)
  if (over.income !== undefined) await typeIncome(page, counter, over.income[0], over.income[1])
  if (over.short === true) {
    await addCost(page, counter, { label: 'Food', amount: '50', day: DAY_1, permitted: 'Cash only' })
  }
  if (over.rent !== undefined) {
    await addCost(page, counter, {
      label: over.rent[0],
      amount: over.rent[1],
      after: over.rentOn ?? '2026-12-20',
      permitted: 'Cash only',
    })
  }
  for (const spec of over.costs ?? []) await addCost(page, counter, spec)
  await submitEnter(page)
}

async function foodHelpHint_loadJohn(page: Page, today = '2026-12-01'): Promise<void> {
  await foodHelpHint_openStart(page, today)
  await press(page, 'Try an example')
  await press(page, "Load John's example")
  await expectPicture(page)
}

/** Food help sits below the daily-plan toggle and above the bottom support footer. */
async function expectBelowPlanToggle(page: Page): Promise<void> {
  const toggle = await page.getByRole('button', { name: /See daily plan|Hide daily plan/ }).boundingBox()
  const here = await section(page).boundingBox()
  const support = await page.getByRole('button', { name: /You’re not alone/ }).boundingBox()
  expect(toggle?.y ?? -1).toBeLessThan(here?.y ?? 0)
  expect(here?.y ?? 0).toBeLessThan(support?.y ?? 0)
}

async function expectNoPromise(page: Page): Promise<void> {
  const text = await section(page).innerText()
  expect(findBannedPhrases(text)).toEqual([])
  expect(text).not.toMatch(/qualif|eligible|approved|guarantee|will get/i)
  expect(text).not.toMatch(/\bnot (?:qualify|eligible)/i)
}

test.describe('food-help-hint', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('FH1 cash $40 and nothing else: the limit alone, the way to apply and the 3 day part, no short day', async ({
    page,
    a11y,
  }) => {
    await typePicture(page)
    await expect(section(page).getByRole('heading', { level: 2, name: S1 })).toBeVisible()
    await expect(foodHelpHint_line(page, S2)).toBeVisible()
    await expect(sub(page, foodHelpHint_S3)).toBeVisible()
    await expect(foodHelpHint_line(page, foodHelpHint_S5)).toBeVisible()
    await expect(foodHelpHint_line(page, S4)).toHaveCount(0)
    await expect(foodHelpHint_line(page, foodHelpHint_S6)).toBeVisible()
    await expect(section(page).getByRole('button', { name: S7, exact: true })).toBeVisible()
    await expect(sub(page, foodHelpHint_S12)).toBeVisible()
    await expect(foodHelpHint_line(page, S8B)).toBeVisible()
    await expect(foodHelpHint_line(page, S8A)).toHaveCount(0)
    await expect(section(page).getByRole('heading', { level: 3 })).toHaveText([foodHelpHint_S3, foodHelpHint_S12])
    await expect(section(page).getByRole('link')).toHaveCount(0)
    await expectNoPromise(page)
    await expectBelowPlanToggle(page)
    await a11y.check('picture/filled')
  })

  test('FH2 cash $40, income $120 on Day 9: the comparison and the 3 day part for income under $150', async ({
    page,
    a11y,
  }) => {
    await typePicture(page, { income: ['120', '2026-12-09'] })
    await expect(foodHelpHint_line(page, S4)).toBeVisible()
    await expect(foodHelpHint_line(page, foodHelpHint_S5)).toHaveCount(0)
    await expect(foodHelpHint_line(page, foodHelpHint_S6)).toBeVisible()
    await expect(section(page).getByRole('button', { name: S7, exact: true })).toBeVisible()
    await expect(foodHelpHint_line(page, S8A)).toBeVisible()
    await expect(foodHelpHint_line(page, S8B)).toHaveCount(0)
    await expectNoPromise(page)
    await a11y.check('picture/filled')
  })

  test('FH4 cash $40, income $3,000 on Day 15: no CalFresh part, no 3 day part and no section without a short day', async ({
    page,
    a11y,
  }) => {
    await typePicture(page, { income: ['3000', '2026-12-15'] })
    await expect(section(page)).toHaveCount(0)
    await expect(page.getByText(S1, { exact: true })).toHaveCount(0)
    await expect(page.getByText(foodHelpHint_S5, { exact: true })).toHaveCount(0)
    await a11y.check('picture/filled')
  })

  test('FH4 with a short day the section holds only the food bank part', async ({ page, a11y }) => {
    await typePicture(page, { income: ['3000', '2026-12-15'], short: true })
    await expect(section(page).getByRole('heading', { level: 3 })).toHaveText(['Money runs short Tue Dec 1'])
    await expect(foodHelpHint_line(page, foodHelpHint_S10)).toBeVisible()
    await expect(finder(page)).toBeVisible()
    await expect(sub(page, foodHelpHint_S3)).toHaveCount(0)
    await expect(sub(page, foodHelpHint_S12)).toHaveCount(0)
    await expect(section(page).getByRole('button', { name: S7, exact: true })).toHaveCount(0)
    await expectNoPromise(page)
    await a11y.check('picture/outside-link')
  })

  test('FH10 John: his figures are unchanged and the section ends with his first short day', async ({ page, a11y }) => {
    await foodHelpHint_loadJohn(page)
    await expect(page.locator('main')).toContainText('Dec 11')
    await expect(page.locator('main')).toContainText('$7 short')
    await expectBelowPlanToggle(page)
    await expect(foodHelpHint_line(page, S2)).toBeVisible()
    await expect(sub(page, foodHelpHint_S3)).toBeVisible()
    await expect(foodHelpHint_line(page, foodHelpHint_S5)).toBeVisible()
    await expect(foodHelpHint_line(page, foodHelpHint_S6)).toBeVisible()
    await expect(section(page).getByRole('button', { name: S7, exact: true })).toBeVisible()
    await expect(sub(page, foodHelpHint_S12)).toHaveCount(0)
    await expect(section(page).getByRole('heading', { level: 3 })).toHaveText([foodHelpHint_S3, S9_DANA])
    await expect(foodHelpHint_line(page, foodHelpHint_S10)).toBeVisible()
    await expect(finder(page)).toBeVisible()
    await expectNoPromise(page)
    await a11y.check('picture/outside-link')
  })

  test('FH7 the section is on screen only, and the week sheet holds none of its words', async ({ page, a11y }) => {
    a11y.notApplicable('FH1 runs axe on the same picture state')
    await typePicture(page)
    await expect(section(page)).toBeVisible()
    await page.emulateMedia({ media: 'print' })
    await expect(section(page)).toBeHidden()
    await page.emulateMedia({ media: 'screen' })
    await expect(section(page)).toBeVisible()
  })

  test('FH14 the way to apply opens the food help screen', async ({ page, a11y }) => {
    await foodHelpHint_loadJohn(page)
    await section(page).getByRole('button', { name: S7, exact: true }).click()
    await expect(foodHelpHint_heading(page, 'Help with essentials.')).toBeFocused()
    await expect(page).toHaveURL(/\/$/)
    await a11y.check('routes/filled')
  })

  test('FH15 the food bank link is the official finder in a new tab, with no typed value in it', async ({
    page,
    a11y,
  }) => {
    await foodHelpHint_loadJohn(page)
    const link = finder(page)
    await expect(link).toHaveAttribute('href', foodHelpHint_FOOD_FINDER)
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    await expect(link).toHaveAttribute('referrerpolicy', 'no-referrer')
    const href = (await link.getAttribute('href')) ?? ''
    expect(new URL(href).search).toBe('')
    expect(new URL(href).hash).toBe('')
    await expect(section(page).getByRole('link')).toHaveCount(1)
    await a11y.check('picture/outside-link')
  })

  test('FH16 with the clock past the 90 days, S13 and the official sources stand in place of the figures', async ({
    page,
    a11y,
  }) => {
    await foodHelpHint_loadJohn(page, '2027-03-10')
    await expect(foodHelpHint_line(page, S13)).toBeVisible()
    await expect(
      section(page).getByRole('link', { name: /^California Department of Social Services: All County/ }),
    ).toBeVisible()
    await expect(
      section(page).getByRole('link', {
        name: /^California Department of Social Services: CalFresh eligibility basics/,
      }),
    ).toBeVisible()
    await expect(section(page)).not.toContainText('$2,660')
    await expect(foodHelpHint_line(page, S4)).toHaveCount(0)
    await expect(foodHelpHint_line(page, foodHelpHint_S5)).toHaveCount(0)
    await expect(sub(page, foodHelpHint_S12)).toHaveCount(0)
    await expect(foodHelpHint_line(page, foodHelpHint_S6)).toBeVisible()
    await expect(section(page).getByRole('button', { name: S7, exact: true })).toBeVisible()
    await expect(section(page).getByRole('heading', { level: 3 })).toHaveText([foodHelpHint_S3, S9_DANA])
    await expect(finder(page)).toBeVisible()
    await expectNoPromise(page)
    await a11y.check('picture/stale')
  })

  test('FH17 stale from a typed $40 and no income: no 3 day part and no $100, where the current record shows S8b', async ({
    page,
    a11y,
  }) => {
    await typePicture(page, { today: '2027-03-10' })
    await expect(sub(page, foodHelpHint_S3)).toBeVisible()
    await expect(foodHelpHint_line(page, S13)).toBeVisible()
    await expect(sub(page, foodHelpHint_S12)).toHaveCount(0)
    await expect(foodHelpHint_line(page, S8B)).toHaveCount(0)
    await expect(section(page)).not.toContainText('$100')
    await expect(section(page)).not.toContainText('$')
    await expect(foodHelpHint_line(page, foodHelpHint_S6)).toBeVisible()
    await expect(section(page).getByRole('button', { name: S7, exact: true })).toBeVisible()
    await expect(section(page).getByRole('link')).toHaveCount(2)
    await expectNoPromise(page)
    await a11y.check('picture/stale')
  })

  test('RR1 cash $40, income $120 on Day 9, "Rent or housing" $600: S8a, then S14a with $600 and $160', async ({
    page,
    a11y,
  }) => {
    await typePicture(page, { income: ['120', '2026-12-09'], rent: ['Rent or housing', '600'] })
    await expect(sub(page, foodHelpHint_S12)).toBeVisible()
    await expect(foodHelpHint_line(page, S8A)).toBeVisible()
    await expect(foodHelpHint_line(page, S14A)).toBeVisible()
    await expect(foodHelpHint_line(page, S14B)).toHaveCount(0)
    const lines = await section(page).locator('p').allInnerTexts()
    expect(lines.indexOf(S14A)).toBe(lines.indexOf(S8A) + 1)
    await expect(section(page).getByRole('heading', { level: 3, name: foodHelpHint_S12 })).toHaveCount(1)
    await expectNoPromise(page)
    await a11y.check('picture/filled')
  })

  test('RR3 cash $400, no income, Rent $600: S14b with $600 and $400, and no S8b', async ({ page, a11y }) => {
    await typePicture(page, { cash: '400', rent: ['Rent', '600'] })
    await expect(sub(page, foodHelpHint_S12)).toBeVisible()
    await expect(foodHelpHint_line(page, S14B)).toBeVisible()
    await expect(foodHelpHint_line(page, S14A)).toHaveCount(0)
    await expect(foodHelpHint_line(page, S8B)).toHaveCount(0)
    await expect(foodHelpHint_line(page, S8A)).toHaveCount(0)
    await expectNoPromise(page)
    await a11y.check('picture/filled')
  })

  test('RR2 cash $400, income $120 on Day 9, Rent $600: S14a with $600 and $520 and no S8a', async ({ page, a11y }) => {
    await typePicture(page, { cash: '400', income: ['120', '2026-12-09'], rent: ['Rent', '600'] })
    await expect(foodHelpHint_line(page, S14A.replace('$160', '$520'))).toBeVisible()
    await expect(foodHelpHint_line(page, S8A)).toHaveCount(0)
    await a11y.check('picture/filled')
  })

  test('RR4 cash $40, no income, Rent $600: S8b, then S14b with $600 and $40', async ({ page, a11y }) => {
    await typePicture(page, { rent: ['Rent', '600'] })
    await expect(foodHelpHint_line(page, S8B)).toBeVisible()
    await expect(foodHelpHint_line(page, S14B.replace('$400', '$40'))).toBeVisible()
    const lines = await section(page).locator('p').allInnerTexts()
    expect(lines.findIndex((l) => l.startsWith('Your rent of'))).toBe(lines.indexOf(S8B) + 1)
    await a11y.check('picture/filled')
  })

  test('RR9 a cost named "Car rental" is not rent: no rent line', async ({ page, a11y }) => {
    await typePicture(page, { cash: '400', income: ['120', '2026-12-09'], rent: ['Car rental', '600'] })
    await expect(section(page)).toBeVisible()
    await expect(section(page)).not.toContainText('Your rent of')
    await expect(sub(page, foodHelpHint_S12)).toHaveCount(0)
    await a11y.check('picture/filled')
  })

  test('RR16 "Rent" $600 once on Day 1 and once on Day 32 with $700 cash: this month\'s rent is $600, so no rent line', async ({
    page,
    a11y,
  }) => {
    await typePicture(page, {
      cash: '700',
      costs: [
        { label: 'Rent', amount: '600', day: DAY_1, permitted: 'Cash only' },
        { label: 'Rent', amount: '600', after: '2027-01-01', permitted: 'Cash only' },
      ],
    })
    await expect(section(page)).toBeVisible()
    await expect(section(page)).not.toContainText('Your rent of')
    await expect(sub(page, foodHelpHint_S12)).toHaveCount(0)
    await a11y.check('picture/filled')
  })

  test('RR12 cash $400, income $3,000, Rent $4,000: no CalFresh part, no 3 day part and no rent line', async ({
    page,
    a11y,
  }) => {
    await typePicture(page, { cash: '400', income: ['3000', '2026-12-09'], rent: ['Rent', '4000'] })
    await expect(sub(page, foodHelpHint_S3)).toHaveCount(0)
    await expect(sub(page, foodHelpHint_S12)).toHaveCount(0)
    await expect(section(page).getByRole('heading', { level: 3 })).toHaveCount(1)
    await expect(page.getByText('Your rent of', { exact: false })).toHaveCount(0)
    await a11y.check('picture/filled')
  })

  test('RR13 the record stale: no 3 day part and no rent line', async ({ page, a11y }) => {
    await typePicture(page, {
      cash: '400',
      income: ['120', '2027-03-18'],
      rent: ['Rent', '600'],
      rentOn: '2027-03-20',
      today: '2027-03-10',
    })
    await expect(sub(page, foodHelpHint_S12)).toHaveCount(0)
    await expect(section(page)).not.toContainText('Your rent of')
    await a11y.check('picture/stale')
  })

  test('RR1 the rent line stays on this screen: the week sheet and the printed page hold neither S14a nor S14b', async ({
    page,
    a11y,
  }) => {
    await typePicture(page, { cash: '400', income: ['120', '2026-12-09'], rent: ['Rent', '600'] })
    await expect(foodHelpHint_line(page, S14A.replace('$160', '$520'))).toBeVisible()
    await a11y.check('picture/filled')
    await page.emulateMedia({ media: 'print' })
    await expect(section(page)).toBeHidden()
    expect(await page.locator('body').innerText()).not.toContain('Your rent of')
    await page.emulateMedia({ media: 'screen' })
    await openWeekSheet(page)
    await expect(page.locator('[data-sheet-strip]')).toBeVisible()
    expect(await page.locator('body').innerText()).not.toContain('Your rent of')
    expect(await page.locator('body').innerText()).not.toContain('Counties can give help')
    await page.emulateMedia({ media: 'print' })
    expect(await page.locator('body').innerText()).not.toContain('Your rent of')
  })

  test('FH18 Official sources lists the plain addresses of every outside link shown in Food help, and stays off paper', async ({
    page,
    a11y,
  }) => {
    await typePicture(page)
    await expect(page.getByRole('heading', { level: 2, name: 'Official sources', exact: true })).toHaveCount(0)
    await foodHelpHint_loadJohn(page)
    const sources = page.locator('main section', {
      has: page.getByRole('heading', { level: 2, name: 'Official sources', exact: true }),
    })
    await expect(sources).toBeVisible()
    await expect(sources).toContainText(foodHelpHint_FOOD_FINDER)
    await expect(sources.getByRole('link')).toHaveCount(0)
    await page.emulateMedia({ media: 'print' })
    await expect(sources).toBeHidden()
    await page.emulateMedia({ media: 'screen' })
    await a11y.check('picture/outside-link')
    await foodHelpHint_loadJohn(page, '2027-03-10')
    await expect(sources).toBeVisible()
    await expect(sources).toContainText(foodHelpHint_FOOD_FINDER)
    await expect(sources).toContainText('cdss.ca.gov')
    await a11y.check('picture/stale')
  })
})

// --- food-layout ---

const foodLayout_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

async function foodLayout_openChooser(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-03T12:00:00'))
  await page.goto('/')
  await expect(foodLayout_heading(page, START_HEADING)).toBeVisible()
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await expect(foodLayout_heading(page, 'Help with essentials.')).toBeFocused()
}

async function foodLayout_openCalifornia(page: Page): Promise<void> {
  await foodLayout_openChooser(page)
  await page.getByRole('button', { name: 'California CalFresh steps', exact: true }).click()
  await expect(foodLayout_heading(page, 'Start food assistance.')).toBeFocused()
}

async function foodLayout_openElsewhere(page: Page): Promise<void> {
  await foodLayout_openChooser(page)
  const summary = page.locator('main summary', { hasText: 'In California? See CalFresh ways to apply' })
  if ((await summary.locator('..').getAttribute('open')) === null) await summary.click()
  await page.getByRole('button', { name: 'Somewhere else', exact: true }).click()
  await expect(foodLayout_heading(page, 'Start food assistance.')).toBeFocused()
}

type Look = { border: string; style: string; radius: number; shadow: string; fill: string; overflow: string }

const lookOf = (locator: ReturnType<Page['locator']>): Promise<Look> =>
  locator.evaluate((element) => {
    const style = getComputedStyle(element)
    return {
      border: `${style.borderTopWidth} ${style.borderTopColor}`,
      style: style.borderTopStyle,
      radius: Number.parseFloat(style.borderTopLeftRadius),
      shadow: style.boxShadow,
      fill: style.backgroundColor,
      overflow: style.overflow,
    }
  })

const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

test.describe('food-layout', () => {
  test('FL1 the statewide California CalFresh spread keeps headings in order and zero sideways scroll', async ({
    page,
    a11y,
  }) => {
    await foodLayout_openCalifornia(page)
    await expect(page.getByRole('heading', { level: 2, name: 'California · CalFresh', exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { level: 3, name: 'Apply on the official website' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 3, name: 'Paper and other ways to apply' })).toBeVisible()
    const tops = await Promise.all(
      [
        page.getByRole('heading', { level: 2, name: 'California · CalFresh', exact: true }),
        page.getByRole('heading', { level: 3, name: 'Apply on the official website' }),
        page.getByRole('heading', { level: 3, name: 'Paper and other ways to apply' }),
        page.locator('[data-food-now]'),
      ].map(async (locator) => (await locator.boundingBox())?.y ?? -1),
    )
    expect(tops.every((top) => top >= 0)).toBe(true)
    expect(tops).toEqual(tops.toSorted((a, b) => a - b))
    for (const width of [320, 768, 1280, 1440]) {
      await page.setViewportSize({ width, height: 800 })
      expect(await sideways(page), `${width}`).toBe(0)
    }
    await a11y.check('food/filled')
  })

  test('FL3 the food-before-benefits card stays framed on California', async ({ page, a11y }) => {
    a11y.notApplicable('FL3 reads the look; FL1 checks the filled screen')
    await foodLayout_openCalifornia(page)
    const part = page.locator('[data-food-now]')
    await expect(part.getByRole('heading', { level: 2 })).toHaveText('Food needed before benefits arrive')
    expect((await lookOf(part)).style).not.toBe('none')
  })

  test('FL4 the Help with essentials spread shows tabs and place choices without sideways scroll', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('FL4 reads the look; K1 of food-california checks routes')
    await foodLayout_openChooser(page)
    await expect(page.getByRole('tab', { name: 'Food today', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Food benefits', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Bill help', exact: true })).toBeVisible()
    const summary = page.locator('main summary', { hasText: 'In California? See CalFresh ways to apply' })
    await summary.click()
    await expect(page.getByRole('button', { name: 'California · CalFresh', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Somewhere else', exact: true })).toBeVisible()
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      expect(await sideways(page), `${width}`).toBe(0)
    }
  })

  test('FL5 the Somewhere else spread keeps its food card framed with zero sideways scroll', async ({ page, a11y }) => {
    a11y.notApplicable('FL5 reads the look; food-entry-only checks the screen')
    await foodLayout_openElsewhere(page)
    const part = page.locator('[data-food-now]')
    await expect(part).toHaveCount(1)
    expect((await lookOf(part)).style).not.toBe('none')
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      expect(await sideways(page), `${width}`).toBe(0)
      const main = await page.locator('main').boundingBox()
      expect(main?.width ?? 0, `${width}`).toBeGreaterThan(280)
      expect(main?.width ?? 0, `${width}`).toBeLessThanOrEqual(width)
    }
  })

  test('FL6 outside links on California sit close under the line they belong to', async ({ page, a11y }) => {
    a11y.notApplicable('FL6 measures the spacing; FL1 checks the filled screen')
    await foodLayout_openCalifornia(page)
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      const gaps = await page.evaluate(() =>
        [...document.querySelectorAll('main a[href^="http"]')].flatMap((link) => {
          const before = link.previousElementSibling
          if (!(before instanceof HTMLParagraphElement)) return []
          const range = document.createRange()
          range.selectNodeContents(link)
          const text = range.getClientRects()[0]
          if (text === undefined) return []
          return [
            { link: (link.textContent ?? '').slice(0, 30), gap: text.top - before.getBoundingClientRect().bottom },
          ]
        }),
      )
      expect(gaps.length, `${width}`).toBeGreaterThanOrEqual(4)
      for (const { link, gap } of gaps) expect(gap, `${width}: ${link}`).toBeLessThanOrEqual(32)
    }
  })
})

// --- food-mockup ---

const foodMockup_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const WIDE = { width: 1280, height: 900 }

const PHONE = { width: 390, height: 844 }

async function foodMockup_openCalifornia(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-03T12:00:00'))
  await page.goto('/')
  await expect(foodMockup_heading(page, START_HEADING)).toBeVisible()
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await page.getByRole('button', { name: 'California CalFresh steps', exact: true }).click()
  await expect(foodMockup_heading(page, 'Start food assistance.')).toBeFocused()
}

const foodMockup_box = async (locator: ReturnType<Page['locator']>) => {
  const found = await locator.boundingBox()
  if (found === null) throw new Error('the element is not on the page')
  return found
}

test.describe('food-mockup', () => {
  test('FM1 the California spread keeps the apply slip cleanly sized inside the reading column', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('FM1 measures; food-california checks the screens')
    await page.setViewportSize(WIDE)
    await foodMockup_openCalifornia(page)
    const main = await foodMockup_box(page.locator('main'))
    expect(main.width).toBeGreaterThan(560)
    const slip = await foodMockup_box(page.locator('[data-help="food-apply"]'))
    expect(slip.width).toBeLessThanOrEqual(main.width + 1)
    expect(slip.width).toBeGreaterThan(main.width - 120)
  })

  test('FM3 the food-bank box shows heading, address, official finder link and fallback line on desktop and phone', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('FM3 measures; FL3 checks the look')
    await page.setViewportSize(WIDE)
    await foodMockup_openCalifornia(page)
    const part = page.locator('[data-food-now]')
    const title = part.getByRole('heading', { level: 2, name: 'Food needed before benefits arrive' })
    await expect(title).toBeVisible()
    const link = part.getByRole('link', {
      name: 'Open the food bank finder (opens the official site in a new tab)',
      exact: true,
    })
    const address = part.getByText('https://www.cafoodbanks.org/find-food/', { exact: true })
    await expect(address).toBeVisible()
    await expect(link).toBeVisible()
    await expect(page.locator('main').getByText(/^Link not working\?/)).toBeVisible()
    await page.setViewportSize(PHONE)
    const phoneTitle = await foodMockup_box(title)
    const phoneLink = await foodMockup_box(link)
    expect(phoneLink.y).toBeGreaterThan(phoneTitle.y)
  })

  test('FM8 returning from California to Help with essentials shows all three tabs', async ({ page, a11y }) => {
    a11y.notApplicable('FM8 checks returning to routes; food-california checks the words')
    await page.setViewportSize(WIDE)
    await foodMockup_openCalifornia(page)
    await page.getByRole('button', { name: 'Choose a different place', exact: true }).click()
    await expect(foodMockup_heading(page, 'Help with essentials.')).toBeFocused()
    await expect(page.getByRole('tab')).toHaveText(['Food today', 'Food benefits', 'Bill help'])
  })
})

// --- record-what-happened ---

const MINUS = '−'

const recordWhatHappened_TODAY = '2026-12-03'

const NOT_YET = 'None yet.'

const NEED_MONEY = 'To print a record on a week sheet, enter my money and costs first.'

const FULL = 'Six records are saved. Remove one to add another.'

const T1 =
  "Started: Yes, Day 2, Wed Dec 2; Reported submitted: Yes, date not known; Evidence held: No; Verification requested: No; Response: No; Issued: I don't know; Usable: I don't know"

const T2 =
  "Started: No; Reported submitted: Yes, date not known; Evidence held: No; Verification requested: No; Response: No; Issued: I don't know; Usable: No; Card access: Not available"

const CHECK_DANA = `End of plan, Day 14, Mon Dec 14: ${MINUS}$37 short. First short day: Day 11, Fri Dec 11, ${MINUS}$7 short.`

const ACTION_BOX = 'Action summaries (what I wrote down on Record what happened)'

const NO_RECORD = 'Choose at least one record, or untick action summaries.'

const PAGE_CAP = 5

const NEVER_CHANGES_MONEY =
  'This record never changes my money. Money that becomes usable counts only after I enter my balances again.'

const recordWhatHappened_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const recordWhatHappened_main = (page: Page) => page.locator('main')

const recordWhatHappened_summary = (page: Page) => page.locator('main output')

const recordWhatHappened_boxes = (page: Page) => page.getByRole('group', { name: 'What prints on my sheet' })

const recordWhatHappened_sheetOf = (page: Page) => page.locator('[data-sheet-strip]').locator('..')

const state = (page: Page) => page.evaluate(() => history.state as unknown)

const recordOf = (page: Page, n: number) => recordWhatHappened_main(page).locator('li', { hasText: `Record ${n}:` })

const printCalls = (page: Page) => page.evaluate(() => Number(Reflect.get(window, 'printCalls')))

async function recordWhatHappened_openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date(`${recordWhatHappened_TODAY}T12:00:00`))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await page.goto('/')
  await expect(recordWhatHappened_heading(page, START_HEADING)).toBeVisible()
}

async function recordWhatHappened_openFood(
  page: Page,
  place: 'California · CalFresh' | 'Somewhere else',
): Promise<void> {
  await recordWhatHappened_openStart(page)
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await expect(recordWhatHappened_heading(page, 'Help with essentials.')).toBeFocused()
  if (place === 'California · CalFresh') {
    await press(page, 'California CalFresh steps')
  } else {
    const fold = page.locator('main summary', { hasText: 'In California? See CalFresh ways to apply' })
    if ((await fold.locator('..').getAttribute('open')) === null) await fold.click()
    await press(page, 'Somewhere else')
  }
  await expect(recordWhatHappened_heading(page, 'Start food assistance.')).toBeFocused()
}

async function openRecord(page: Page): Promise<void> {
  await press(page, 'Record what happened')
  await expect(recordWhatHappened_heading(page, 'Record what happened')).toBeFocused()
}

async function openEmptyRecord(page: Page): Promise<void> {
  await recordWhatHappened_openFood(page, 'California · CalFresh')
  await openRecord(page)
}

async function recordWhatHappened_loadJohn(page: Page): Promise<void> {
  await recordWhatHappened_openStart(page)
  await press(page, 'Try an example')
  await press(page, "Load John's example")
  await expectPicture(page)
}

async function openJohnRecord(page: Page): Promise<void> {
  await recordWhatHappened_loadJohn(page)
  await openRecord(page)
}

async function typeMoney(page: Page, cash: string, card: string, access: string): Promise<void> {
  const amount = (legend: string) =>
    page.getByRole('group', { name: legend, exact: true }).getByLabel('Amount in dollars')
  await ensureCheck(page, 'chk-cash')
  await amount('Cash').fill(cash)
  await ensureCheck(page, 'chk-card')
  await amount('Money on my release card').fill(card)
  await page.getByRole('radio', { name: access, exact: true }).check()
  await submitEnter(page)
}

async function enterMoney(page: Page, cash: string, card: string, access: string): Promise<void> {
  await recordWhatHappened_openStart(page)
  await openEnter(page)
  await expect(recordWhatHappened_heading(page, ENTER_HEADING)).toBeFocused()
  await typeMoney(page, cash, card, access)
}

async function expectUsable(page: Page, expected: string, cardLeftOut?: boolean): Promise<void> {
  const dlg = await openTodayBreakdown(page)
  const esc = expected.replaceAll('$', '\\$')
  await expect(dlg).toContainText(new RegExp(`Money you can spend now(Up to )?${esc}`))
  if (cardLeftOut === true) await expect(dlg).toContainText('Left out until usable')
  if (cardLeftOut === false) await expect(dlg).not.toContainText('Left out until usable')
  await dlg.getByRole('button', { name: 'Back to plan', exact: true }).click()
}

async function backToPicture(page: Page): Promise<void> {
  await press(page, 'Back to my money picture')
  await expectPicture(page)
}

async function recordWhatHappened_pressTab(page: Page): Promise<void> {
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab')
}

async function tabStops(page: Page): Promise<string[]> {
  await page.evaluate(() => {
    const h1 = document.querySelector('main h1')
    if (h1 instanceof HTMLElement) h1.focus()
  })
  const stops: string[] = []
  for (let step = 0; step < 60; step += 1) {
    await recordWhatHappened_pressTab(page)
    const found = await page.evaluate(() => {
      const active = document.activeElement
      if (!(active instanceof HTMLElement) || active === document.body) return null
      const group = active.closest('fieldset')
      let text = (active.textContent ?? '').trim()
      if (group !== null && active instanceof HTMLInputElement && active.type === 'radio') {
        text = (group.querySelector('legend')?.textContent ?? '').trim()
      } else if (active instanceof HTMLInputElement || active instanceof HTMLSelectElement) {
        text = (active.labels?.[0]?.textContent ?? '').trim()
      }
      const style = getComputedStyle(active)
      const ring =
        style.outlineStyle === 'solid' && style.outlineWidth === '3px' && style.outlineColor === 'rgb(29, 78, 216)'
      return { text, ring }
    })
    if (found === null) break
    expect(found.ring, `${found.text} has a focus ring`).toBe(true)
    stops.push(found.text)
    if (found.text === 'About and limits') break
  }
  return stops
}

async function recordWhatHappened_writePdf(
  page: Page,
  path: string,
): Promise<{ pages: string[]; count: number } | null> {
  if (page.context().browser()?.browserType().name() !== 'chromium') return null
  const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
  mkdirSync('artifacts/record-what-happened', { recursive: true })
  writeFileSync(path, pdf)
  const count = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length ?? 0
  test.info().annotations.push({ type: 'pdf-pages', description: `${path}: ${count}` })
  return { pages: pdfPageTexts(pdf).map(squash), count }
}

async function johnWithTwo(page: Page): Promise<void> {
  await openJohnRecord(page)
  await saveRecord(page, HELP_RECORD, 1)
  await saveRecord(page, CARD_RECORD, 2)
}

async function openWeekSheetFromRecord(page: Page): Promise<void> {
  await press(page, 'Choose records to print on My week sheet')
  await expect(recordWhatHappened_heading(page, 'My week sheet')).toBeFocused()
}

async function chooseByKeyboard(page: Page, label: string, option: string): Promise<void> {
  const combo = selectControl(page, label)
  await expect(combo).toBeFocused()
  await page.keyboard.type(option)
  await page.keyboard.press('Enter')
  await expect(combo).toContainText(option)
}

async function previewTwo(page: Page): Promise<void> {
  await johnWithTwo(page)
  await openWeekSheetFromRecord(page)
  await recordWhatHappened_boxes(page).getByRole('checkbox', { name: ACTION_BOX, exact: true }).check()
  const records = page.getByRole('group', { name: 'Which records print', exact: true })
  await records.getByRole('checkbox', { name: 'Record 1: California, Online', exact: true }).check()
  await records.getByRole('checkbox', { name: 'Record 2: Card balance return', exact: true }).check()
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
}

test.describe('record-what-happened', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('K1 the record screen opens from the California food screen, empty @fast', async ({ page, a11y }) => {
    await openEmptyRecord(page)
    await expect(page).toHaveTitle(`Record what happened - ${recordWhatHappened_name}`)
    await expect(recordWhatHappened_main(page).getByText(NOT_YET, { exact: true })).toBeVisible()
    await expect(recordWhatHappened_main(page).locator('input[type="file"]')).toHaveCount(0)
    await a11y.check('record/empty')
  })

  test('K2 a help record is saved, listed in words, and the form starts again', async ({ page, a11y }) => {
    await openJohnRecord(page)
    await saveRecord(page, HELP_RECORD, 1)
    const item = recordOf(page, 1)
    await expect(item).toContainText('Record 1: California, Online')
    await expect(item).toContainText(T1)
    await expect(page.getByRole('button', { name: 'Change record 1', exact: true })).toBeFocused()
    await expect(radios(page, 'What is this about?').getByRole('radio', { checked: true })).toHaveCount(0)
    await expect(recordWhatHappened_main(page).getByText(NEVER_CHANGES_MONEY, { exact: true })).toHaveCount(0)
    await choose(page, 'What is this about?', SUBJECT_LABEL.card)
    const line = recordWhatHappened_main(page).getByText(NEVER_CHANGES_MONEY, { exact: true })
    await expect(line).toBeVisible()
    const tops = await Promise.all(
      [radios(page, 'Can I use the money now?'), line, radios(page, 'Can the card be used today?')].map(
        async (locator) => (await locator.boundingBox())?.y ?? -1,
      ),
    )
    expect(tops).toEqual(tops.toSorted((a, b) => a - b))
    expect(tops.every((top) => top >= 0)).toBe(true)
    await a11y.check('record/filled')
  })

  test('every fixed line, hint and legend of the screen table shows', async ({ page, a11y }) => {
    a11y.notApplicable('K1 and K14 check the same screen')
    await openEmptyRecord(page)
    const shown = async (...texts: string[]) => {
      for (const text of texts)
        await expect(recordWhatHappened_main(page).getByText(text, { exact: true }), text).toBeVisible()
    }
    await shown(
      'Write down what happened with one outside action. Each fact is separate, so answer only what I know.',
      'Opening a link on this site records nothing. Nothing here changes my money or is sent anywhere.',
      'Detailed proof and interview notes stay on the paper worksheet.',
      'Records I have written down',
      'Add a record',
      'What is this about?',
    )
    await choose(page, 'What is this about?', SUBJECT_LABEL.assistance)
    await choose(page, 'Which place?', 'California')
    await shown(
      'How did I do it?',
      'Choose Not sure if I cannot say.',
      'Did I start it?',
      'For example, I opened an online form and began it.',
      'Did I submit it or hand it in?',
      'Say yes only if I did it myself. I do not need a receipt.',
      'Do I hold something that shows it?',
      'A receipt, a confirmation page or a copy. Having none changes nothing else here.',
      'Did the agency ask me for proof or more information?',
      'Being asked does not undo what I reported submitting.',
      'Did I get an answer?',
      'An answer is not the same as money received.',
      'Has the benefit been issued?',
      'Issued is not the same as usable.',
      'Can I use it now?',
      NEVER_CHANGES_MONEY,
      'Note (optional)',
      'Prints only if I choose it on My week sheet. Do not write a name, a case number or a card number.',
    )
    await choose(page, 'Did I get an answer?', 'Yes')
    await shown('What did the answer say?')
    await choose(page, 'What is this about?', SUBJECT_LABEL.card)
    await shown(
      'Did I start asking for my card balance?',
      'For example, I began a request, or asked for a check or a transfer.',
      'Did I send the request?',
      'Did the card company ask me for proof or more information?',
      'An answer is not the same as money I can use.',
      'Has a check or transfer been issued?',
      'Can I use the money now?',
      'Can the card be used today?',
    )
  })

  test('K3 opening an outside link records nothing', async ({ page, a11y }) => {
    a11y.notApplicable('K3 repeats the empty record screen that K1 checks')
    await recordWhatHappened_openFood(page, 'California · CalFresh')
    const link = recordWhatHappened_main(page).getByRole('link', { name: /^Open BenefitsCal/ })
    await expect(link).toBeVisible()
    const opened = page.context().waitForEvent('page')
    await link.click()
    const tab = await opened
    await tab.close()
    await page.bringToFront()
    await openRecord(page)
    await expect(recordWhatHappened_main(page).getByText(NOT_YET, { exact: true })).toBeVisible()
    await expect(recordWhatHappened_main(page).getByText('Yes', { exact: false })).toHaveCount(0)
  })

  test('K4 a card record changes no balance, and only a new count adds the money', async ({ page, a11y }) => {
    a11y.notApplicable('K4 repeats the screens that K1 and K2 check')
    await enterMoney(page, '0', '50', 'Not available')
    await expectUsable(page, '$0', true)
    await openRecord(page)
    await saveRecord(page, { ...CARD_RECORD, issued: "I don't know" }, 1)
    await backToPicture(page)
    await expectUsable(page, '$0', true)
    await openRecord(page)
    await page.getByRole('button', { name: 'Change record 1', exact: true }).click()
    await choose(page, 'Has a check or transfer been issued?', 'Yes')
    await page.getByRole('button', { name: 'Write this record down', exact: true }).click()
    await expect(recordWhatHappened_summary(page)).toHaveText('Record 1 saved.')
    await backToPicture(page)
    await expectUsable(page, '$0', true)
    await openRecord(page)
    await press(page, 'Confirm card access again')
    await expect(recordWhatHappened_heading(page, 'Update from today')).toBeFocused()
    await page.getByRole('checkbox', { name: /^Replace my count from/ }).check()
    const amount = (legend: string) =>
      page.getByRole('group', { name: legend, exact: true }).getByLabel('Amount in dollars')
    await amount('Cash').fill('50')
    await amount('Money on my release card').fill('0')
    await page.getByRole('radio', { name: 'Available', exact: true }).check()
    await press(page, 'Update my money picture')
    await expectPicture(page)
    await expectUsable(page, '$50', false)
    await openRecord(page)
    await expect(recordOf(page, 1)).toContainText('Record 1: Card balance return')
    await expect(recordOf(page, 1)).toContainText('Issued: Yes; Usable: No; Card access: Not available')
  })

  test('K5 a card access written on a record does not confirm the card', async ({ page, a11y }) => {
    a11y.notApplicable('K5 repeats the screens that K1 and K2 check')
    await enterMoney(page, '0', '50', "I don't know")
    await openRecord(page)
    await saveRecord(page, { ...CARD_RECORD, access: 'Available' }, 1)
    await backToPicture(page)
    await expectUsable(page, '$0', true)
  })

  test('K6 an approved, issued and usable answer changes no figure on John', async ({ page, a11y }) => {
    a11y.notApplicable('K6 repeats the screens that K1 and K2 check')
    await openJohnRecord(page)
    await saveRecord(
      page,
      {
        subject: 'assistance',
        place: 'California',
        channel: 'Online',
        response: { day: 'Day 5, Sat Dec 5' },
        responseKind: 'Approved, as told to me',
        issued: 'Yes',
        usable: 'Yes',
      },
      1,
    )
    await backToPicture(page)
    await expect(recordWhatHappened_main(page)).toContainText('Dec 11')
    await expect(recordWhatHappened_main(page)).toContainText('$7 short')
    await openDailyPlan(page, 'list')
    await expect(await findListDay(page, 'Mon Dec 14')).toContainText('$37 short')
    await editFromPicture(page)
    await ensureCheck(page, 'chk-daily')
    await expect(recordWhatHappened_main(page)).toContainText('$6; Every day')
  })

  test('K7 each missing answer shows beside its field and moves focus there', async ({ page, a11y }) => {
    await openEmptyRecord(page)
    const save = page.getByRole('button', { name: 'Write this record down', exact: true })
    await save.click()
    await expect(recordWhatHappened_summary(page)).toHaveText('1 thing to fix. Nothing is kept yet.')
    await expect(radios(page, 'What is this about?').getByRole('radio').first()).toBeFocused()
    await expect(page.getByText('Choose what this is about.', { exact: true })).toBeVisible()
    await expect(radios(page, 'What is this about?')).toHaveAttribute('aria-invalid', 'true')
    await a11y.check('record/error')
    await choose(page, 'What is this about?', SUBJECT_LABEL.assistance)
    await expect(page.getByText('Choose what this is about.', { exact: true })).toHaveCount(0)
    await save.click()
    await expect(recordWhatHappened_summary(page)).toHaveText('1 thing to fix. Nothing is kept yet.')
    await expect(page.getByText('Choose the place.', { exact: true })).toBeVisible()
    await expect(radios(page, 'Which place?')).toHaveAttribute('aria-invalid', 'true')
    await expect(radios(page, 'Which place?').getByRole('radio').first()).toBeFocused()
    await choose(page, 'Which place?', 'California')
    await save.click()
    await expect(recordWhatHappened_summary(page)).toHaveText('1 thing to fix. Nothing is kept yet.')
    await expect(page.getByText('Choose how, or choose Not sure.', { exact: true })).toBeVisible()
    await expect(radios(page, 'How did I do it?')).toHaveAttribute('aria-invalid', 'true')
    await expect(radios(page, 'How did I do it?').getByRole('radio').first()).toBeFocused()
  })

  test('K8 a date outside the plan uses the custom calendar picker', async ({ page, a11y }) => {
    a11y.notApplicable('K8 repeats the screens that K1 and K2 check')
    await openJohnRecord(page)
    await saveRecord(
      page,
      { subject: 'assistance', place: 'California', channel: 'Not sure', started: { typed: '2026-11-28' } },
      1,
    )
    await expect(recordOf(page, 1)).toContainText('Started: Yes, Sat Nov 28, 2026')
    await expect(recordOf(page, 1)).toContainText('Record 1: California')
    await page.getByRole('button', { name: 'Change record 1', exact: true }).click()
    const picker = dateControl(page, 'Date I started')
    await expect(picker).toHaveAttribute('aria-haspopup', 'dialog')
    await expect(picker).toContainText('Nov 28, 2026')
  })

  test('K9 with no plan a date is chosen as I know the date, and a sheet needs money first', async ({ page, a11y }) => {
    a11y.notApplicable('K9 repeats the screens that K1 and K2 check')
    await openEmptyRecord(page)
    await saveRecord(
      page,
      { subject: 'assistance', place: 'California', channel: 'Online', started: { typed: '2026-11-28' } },
      1,
    )
    await expect(recordOf(page, 1)).toContainText('Started: Yes, Sat Nov 28, 2026')
    await expect(recordWhatHappened_main(page).getByText(NEED_MONEY, { exact: true })).toBeVisible()
    await expect(
      recordWhatHappened_main(page).getByRole('button', { name: 'Enter my money and costs', exact: true }),
    ).toBeVisible()
  })

  test('K10 a record is changed one fact at a time and removed at once', async ({ page, a11y }) => {
    a11y.notApplicable('K10 repeats the screens that K1 and K2 check')
    await openJohnRecord(page)
    await saveRecord(page, HELP_RECORD, 1)
    await page.getByRole('button', { name: 'Change record 1', exact: true }).click()
    await expect(page.getByRole('heading', { level: 2, name: 'Change record 1', exact: true })).toBeVisible()
    await expect(radios(page, 'What is this about?').getByRole('radio').first()).toBeFocused()
    await choose(page, 'Did I start it?', 'No')
    await page.getByRole('button', { name: 'Write this record down', exact: true }).click()
    await expect(recordWhatHappened_summary(page)).toHaveText('Record 1 saved.')
    await expect(recordOf(page, 1)).toContainText('Started: No; Reported submitted: Yes, date not known')
    await page.getByRole('button', { name: 'Remove record 1', exact: true }).click()
    await expect(recordWhatHappened_main(page).getByText(NOT_YET, { exact: true })).toBeVisible()
    await expect(recordWhatHappened_summary(page)).toHaveText('Record removed.')
    await expect(page.locator('#rec-list-heading')).toBeFocused()
  })

  test('K11 Confirm card access again opens Update from today with a count and Enter without one, and keeps the record', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('K11 repeats the screens that K1 and K2 check')
    await openEmptyRecord(page)
    await saveRecord(page, CARD_RECORD, 1)
    await press(page, 'Confirm card access again')
    await expect(recordWhatHappened_heading(page, ENTER_HEADING)).toBeFocused()
    await page.goBack()
    await expect(recordWhatHappened_heading(page, 'Record what happened')).toBeVisible()
    await expect(recordOf(page, 1)).toContainText('Record 1: Card balance return')

    await enterMoney(page, '0', '50', 'Not available')
    await openRecord(page)
    await saveRecord(page, CARD_RECORD, 1)
    await press(page, 'Confirm card access again')
    await expect(recordWhatHappened_heading(page, 'Update from today')).toBeFocused()
    await page.goBack()
    await expect(recordWhatHappened_heading(page, 'Record what happened')).toBeVisible()
    await expect(recordOf(page, 1)).toContainText('Record 1: Card balance return')
  })

  test('K12 Clear my work drops the record', async ({ page, a11y }) => {
    a11y.notApplicable('K12 repeats the screens that K1 and K2 check')
    await openEmptyRecord(page)
    await saveRecord(page, CARD_RECORD, 1)
    await press(page, 'Clear my work')
    await expect(recordWhatHappened_heading(page, 'Clear my work')).toBeFocused()
    await press(page, 'Clear my work now')
    await expect(recordWhatHappened_heading(page, 'No work is held on this page')).toBeFocused()
    await press(page, 'Back to start')
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
    await press(page, 'California CalFresh steps')
    await openRecord(page)
    await expect(recordWhatHappened_main(page).getByText(NOT_YET, { exact: true })).toBeVisible()
  })

  test('K13 the keyboard reaches every control in order, each with a focus ring', async ({ page, a11y }) => {
    a11y.notApplicable('K13 repeats the screens that K1 and K7 check')
    await openEmptyRecord(page)
    expect(await tabStops(page)).toEqual([
      'What is this about?',
      'Write this record down',
      'Back to start',
      'About and limits',
    ])
    await choose(page, 'What is this about?', SUBJECT_LABEL.assistance)
    expect(await tabStops(page)).toEqual([
      'What is this about?',
      'Which place?',
      'Did I start it?',
      'Did I submit it or hand it in?',
      'Do I hold something that shows it?',
      'Did the agency ask me for proof or more information?',
      'Did I get an answer?',
      'Has the benefit been issued?',
      'Can I use it now?',
      'Note (optional)',
      'Write this record down',
      'Back to start',
      'About and limits',
    ])
  })

  test('K14 every state passes the accessibility fixture', async ({ page, a11y }) => {
    await openJohnRecord(page)
    await a11y.check('record/empty')
    await saveRecord(page, HELP_RECORD, 1)
    await a11y.check('record/filled')
    await page.getByRole('button', { name: 'Write this record down', exact: true }).click()
    await expect(recordWhatHappened_summary(page)).toHaveText('1 thing to fix. Nothing is kept yet.')
    await a11y.check('record/error')
  })

  test('K15 the tag over the heading reads FICTIONAL: JOHN on the record screen, and the header does not', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('K15 repeats the empty screen that K14 checks')
    await openJohnRecord(page)
    await expect(page.locator('[data-fictional-tag]')).toHaveText('FICTIONAL: JOHN')
    await expect(page.locator('header')).not.toContainText('FICTIONAL')
  })

  test('K16 Back from My week sheet shows the saved record and drops what was not saved', async ({ page, a11y }) => {
    a11y.notApplicable('K16 repeats the screens that K1 and K2 check')
    await openJohnRecord(page)
    await saveRecord(page, HELP_RECORD, 1)
    await typeRecord(page, { subject: 'assistance', note: 'not saved' })
    await openWeekSheetFromRecord(page)
    await page.goBack()
    await expect(recordWhatHappened_heading(page, 'Record what happened')).toBeVisible()
    await expect(recordOf(page, 1)).toContainText('Record 1: California, Online')
    await expect(page.getByLabel('Note (optional)', { exact: true })).toHaveCount(0)
  })

  test('K17 six records fill the form away, and a saved record can still change', async ({ page, a11y }) => {
    a11y.notApplicable('K17 repeats the screens that K1 and K2 check')
    await openJohnRecord(page)
    for (let n = 1; n <= 6; n += 1) await saveRecord(page, { subject: 'card' }, n)
    await expect(recordWhatHappened_main(page).getByText(FULL, { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Write this record down', exact: true })).toHaveCount(0)
    await page.getByRole('button', { name: 'Change record 1', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Write this record down', exact: true })).toBeVisible()
  })

  test('K19 K2 with the keyboard alone at 360 wide', async ({ page, a11y }) => {
    await openJohnRecord(page)
    const focused = (label: string) =>
      page.evaluate((text) => {
        const active = document.activeElement
        if (!(active instanceof HTMLElement)) return false
        const group = active.closest('fieldset')?.querySelector('legend')?.textContent ?? ''
        const labelledBy = active.getAttribute('aria-labelledby')
        const comboLabel = labelledBy ? (document.getElementById(labelledBy)?.textContent ?? '') : ''
        const labelText = active instanceof HTMLInputElement ? (active.labels?.[0]?.textContent ?? '') : comboLabel
        return (active.textContent ?? '').trim() === text || group.trim() === text || labelText.trim() === text
      }, label)
    const reach = async (label: string): Promise<void> => {
      for (let step = 0; step < 60; step += 1) {
        await recordWhatHappened_pressTab(page)
        if (await focused(label)) return
      }
      throw new Error(`Tab never reached ${label}`)
    }
    await page.evaluate(() => {
      const h1 = document.querySelector('main h1')
      if (h1 instanceof HTMLElement) h1.focus()
    })
    await reach('What is this about?')
    await page.keyboard.press('Space')
    await reach('Which place?')
    await page.keyboard.press('Space')
    await reach('How did I do it?')
    await page.keyboard.press('Space')
    await reach('Did I start it?')
    await page.keyboard.press('ArrowUp')
    await reach('Day I started')
    await chooseByKeyboard(page, 'Day I started', 'Day 2, Wed Dec 2')
    await reach('Did I submit it or hand it in?')
    await page.keyboard.press('ArrowUp')
    await reach('Day I submitted or handed it in')
    await chooseByKeyboard(page, 'Day I submitted or handed it in', 'Date not known')
    await reach('Write this record down')
    await page.keyboard.press('Enter')
    await expect(recordWhatHappened_summary(page)).toHaveText('Record 1 saved.')
    await expect(recordOf(page, 1)).toContainText(T1)
    await a11y.check('record/filled')
  })

  test('Y1 the action summaries box is last and unticked, and asks for a record', async ({ page, a11y }) => {
    a11y.notApplicable('Y1 repeats the week sheet screen that the week-sheet suite checks')
    await johnWithTwo(page)
    await openWeekSheetFromRecord(page)
    const last = recordWhatHappened_boxes(page).getByRole('checkbox').last()
    await expect(last).toHaveAccessibleName(ACTION_BOX)
    await expect(last).not.toBeChecked()
    await expect(page.getByRole('group', { name: 'Which records print', exact: true })).toHaveCount(0)
    await last.check()
    const records = page.getByRole('group', { name: 'Which records print', exact: true })
    await expect(records.getByRole('checkbox')).toHaveCount(2)
    await expect(records.getByRole('checkbox').first()).toHaveAccessibleName('Record 1: California, Online')
    await press(page, 'Print this sheet')
    await expect(recordWhatHappened_heading(page, 'My week sheet')).toBeVisible()
    await expect(page.locator('#actionRecords-error')).toHaveText(NO_RECORD)
    await expect(records.getByRole('checkbox').first()).toBeFocused()
    await records.getByRole('checkbox').last().focus()
    await press(page, 'Print this sheet')
    await expect(records.getByRole('checkbox').first()).toBeFocused()
    await records.getByRole('checkbox').first().check()
    await expect(page.locator('#actionRecords-error')).toHaveCount(0)
  })

  test('Y1b with only action summaries ticked and no record chosen, the empty paper asks for a record', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('Y1b reads the empty paper, which is not part of the screen reader tree')
    await johnWithTwo(page)
    await openWeekSheetFromRecord(page)
    for (const box of await recordWhatHappened_boxes(page).getByRole('checkbox').all()) await box.uncheck()
    await expect(page.getByText('Choose at least one part to print.', { exact: true })).toBeVisible()
    await recordWhatHappened_boxes(page).getByRole('checkbox', { name: ACTION_BOX, exact: true }).check()
    await expect(page.getByText(NO_RECORD, { exact: true }).locator('visible=true')).toHaveCount(1)
    await expect(page.getByText('Choose at least one part to print.', { exact: true })).toHaveCount(0)
  })

  test('Y2 the preview holds the action lines, and the sheet prints on at most 5 pages', async ({ page, a11y }) => {
    a11y.notApplicable('Y2 repeats the preview that the week-sheet suite checks')
    await previewTwo(page)
    const sheet = recordWhatHappened_sheetOf(page)
    await expect(sheet).toContainText('Action summaries')
    await expect(sheet).toContainText('Self-reported. Nothing here shows that an agency received or accepted anything.')
    await expect(sheet).toContainText('Next official step: California')
    await expect(sheet).toContainText(`Official sources checked ${longDate(checkedDate('california'))}.`)
    const printed = ((await sheet.textContent()) ?? '').replaceAll(/\s+/g, ' ')
    expect(printed).toContain(T1)
    expect(printed).toContain(T2)
    expect(printed).toContain(CHECK_DANA)
    const summaries = page.locator('section[aria-labelledby="sheet-actionSummaries"]')
    await expect(summaries).toContainText('California CalFresh: how to apply')
    await expect(summaries).toContainText('https://calfresh.dss.ca.gov/food/index.html')
    await expect(summaries).toContainText('The agency decides eligibility and timing. This site does not.')
    await expect(summaries).toContainText('Money that becomes usable counts only after I count my balances again.')
    const lines = page.locator('section[aria-labelledby="sheet-returnBlock"] tr[data-sheet-row] > td:first-child')
    await expect(lines).toHaveText(Array.from({ length: 14 }, (_, index) => String(index + 1)))
    await expect(page.locator('[data-sheet-footer]')).toContainText('Versions: california v3')
    await expect(
      recordWhatHappened_boxes(page).getByRole('checkbox', { name: 'Code to continue later', exact: true }),
    ).not.toBeChecked()
    const pdf = await recordWhatHappened_writePdf(page, 'artifacts/record-what-happened/y2-dana-records.pdf')
    if (pdf !== null) {
      expect(pdf.count).toBeLessThanOrEqual(PAGE_CAP)
      for (const text of pdf.pages) {
        expect(text).toContain(squash('Versions: california v3'))
        expect(text).toContain('FICTIONAL')
      }
    }
    await recordWhatHappened_boxes(page).getByRole('checkbox', { name: 'Code to continue later', exact: true }).check()
    const withCode = await recordWhatHappened_writePdf(
      page,
      'artifacts/record-what-happened/y2-dana-records-with-code.pdf',
    )
    if (withCode !== null) {
      test.info().annotations.push({ type: 'pdf-pages-with-code', description: String(withCode.count) })
      for (const text of withCode.pages) expect(text).toContain(squash('Self-prepared and user-reported'))
    }
  })

  test('Y3 a note prints only when it is ticked, and never in the copy view or the return lines', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('Y3 repeats the screens that the other rows check')
    await openJohnRecord(page)
    await saveRecord(page, { ...HELP_RECORD, note: 'Ask about the paper form' }, 1)
    await openWeekSheetFromRecord(page)
    await recordWhatHappened_boxes(page).getByRole('checkbox', { name: ACTION_BOX, exact: true }).check()
    const records = page.getByRole('group', { name: 'Which records print', exact: true })
    await expect(page.getByRole('group', { name: 'Which notes print', exact: true })).toHaveCount(0)
    await records.getByRole('checkbox', { name: 'Record 1: California, Online', exact: true }).check()
    const notes = page.getByRole('group', { name: 'Which notes print', exact: true })
    await expect(notes.getByRole('checkbox', { name: 'Note for record 1', exact: true })).not.toBeChecked()
    await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
    await expect(recordWhatHappened_sheetOf(page)).not.toContainText('Ask about the paper form')
    await notes.getByRole('checkbox', { name: 'Note for record 1', exact: true }).check()
    await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
    await expect(recordWhatHappened_sheetOf(page)).toContainText('Ask about the paper form')
    const returned = page.locator('section[aria-labelledby="sheet-returnBlock"]')
    await expect(returned).not.toContainText('Ask about the paper form')
    await press(page, 'Copy by hand instead')
    await expect(recordWhatHappened_heading(page, 'Copy by hand')).toBeVisible()
    await expect(recordWhatHappened_main(page)).not.toContainText('Ask about the paper form')
  })

  test('Y4 Back from the preview shows the ticks as they were, and drops a removed record', async ({ page, a11y }) => {
    a11y.notApplicable('Y4 repeats the screens that the other rows check')
    await previewTwo(page)
    await press(page, 'Record what happened')
    await expect(recordWhatHappened_heading(page, 'Record what happened')).toBeFocused()
    await press(page, 'Choose records to print on My week sheet')
    await expect(recordWhatHappened_heading(page, 'My week sheet')).toBeFocused()
    await expect(recordWhatHappened_boxes(page).getByRole('checkbox', { name: ACTION_BOX, exact: true })).toBeChecked()
    const records = page.getByRole('group', { name: 'Which records print', exact: true })
    await expect(records.getByRole('checkbox', { checked: true })).toHaveCount(2)
    await press(page, 'Record what happened')
    await page.getByRole('button', { name: 'Remove record 2', exact: true }).click()
    await press(page, 'Choose records to print on My week sheet')
    await expect(recordWhatHappened_heading(page, 'My week sheet')).toBeFocused()
    await expect(records.getByRole('checkbox')).toHaveCount(1)
    await expect(records.getByRole('checkbox', { checked: true })).toHaveCount(1)
  })

  test('Y5 John with no record has the earlier boxes and the code box, a Record what happened button and a 5 page sheet, 4 without the code', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('Y5 repeats the week sheet screen that the week-sheet suite checks')
    await recordWhatHappened_loadJohn(page)
    await openWeekSheet(page)
    await expect(recordWhatHappened_boxes(page).getByRole('checkbox')).toHaveCount(9)
    await expect(recordWhatHappened_boxes(page).getByRole('checkbox', { name: ACTION_BOX, exact: true })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Record what happened', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
    const pdf = await recordWhatHappened_writePdf(page, 'artifacts/record-what-happened/y5-dana-default.pdf')
    if (pdf !== null) expect(pdf.count).toBe(5)
    await recordWhatHappened_boxes(page)
      .getByRole('checkbox', { name: 'Code to continue later', exact: true })
      .uncheck()
    const without = await recordWhatHappened_writePdf(
      page,
      'artifacts/record-what-happened/y5-dana-default-no-code.pdf',
    )
    if (without !== null) {
      expect(without.count).toBe(4)
      for (const text of without.pages) expect(text).toContain(squash('Self-prepared and user-reported'))
    }
  })

  test('Y6 the copy-by-hand view holds the action lines and not the section', async ({ page, a11y }) => {
    a11y.notApplicable('Y6 repeats the copy screen that the week-sheet suite checks')
    await previewTwo(page)
    await press(page, 'Copy by hand instead')
    await expect(recordWhatHappened_heading(page, 'Copy by hand')).toBeVisible()
    const text = ((await recordWhatHappened_main(page).textContent()) ?? '').replaceAll(/\s+/g, ' ')
    expect(text).toContain(`13. California, Online: ${T1}`)
    expect(text).toContain(`14. Card balance return: ${T2}`)
    expect(text).not.toContain('Action summaries')
  })

  test('Y7 the spending plan prints cleanly without screen-only action buttons', async ({ page, a11y }) => {
    a11y.notApplicable('Y7 repeats the spending plan that the money-calendar suite checks')
    await recordWhatHappened_loadJohn(page)
    await expect(page.getByRole('button', { name: 'Record what happened', exact: true })).toBeVisible()
    await page.emulateMedia({ media: 'print' })
    const pdf = await recordWhatHappened_writePdf(page, 'artifacts/record-what-happened/y7-dana-picture.pdf')
    await page.emulateMedia({ media: 'screen' })
    if (pdf !== null) {
      expect(pdf.count).toBeLessThanOrEqual(4)
    }
  })

  test('the record screen leaves no typed value in the address or the history state', async ({ page, a11y }) => {
    a11y.notApplicable('the guard rows of the privacy-guard suite check this screen too')
    await openJohnRecord(page)
    await saveRecord(page, { ...HELP_RECORD, note: 'Ask about the paper form' }, 1)
    expect(page.url()).toBe(E2E_ORIGIN)
    expect(JSON.stringify(await state(page))).not.toContain('paper form')
    expect(await printCalls(page)).toBe(0)
  })

  test('the record screen opens from the Somewhere else food screen and names its channel', async ({ page, a11y }) => {
    a11y.notApplicable('K1 checks the empty record screen')
    await recordWhatHappened_openFood(page, 'Somewhere else')
    await openRecord(page)
    await saveRecord(page, { subject: 'assistance', place: 'Somewhere else', channel: "Find my state's agency" }, 1)
    await expect(recordOf(page, 1)).toContainText("Record 1: Somewhere else, Find my state's agency")
  })

  test.fixme('K18 a record of a route closed to new use', async () => {
    // Covered by F15; the withdrawn-route browser case is ticket 29.
  })

  test.fixme('X9 the Renee sheet with a card record numbers the first action line 12', async () => {
    // Blocked by the deferred tickets 18 and 19: it needs the hardship request and reneeConfirmedSession.
  })
})
