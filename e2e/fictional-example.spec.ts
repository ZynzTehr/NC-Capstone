// e2e/fictional-example.spec.ts
// Browser suite fictional-example: rows F1 to F16, at 360 by 740, covering the 9 fictional examples,
// John and Renee figures, Clear my work, reload/pagehide, error boundary, FICTIONAL print mark, and a11y.
import { name } from '../app.config.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { START_HEADING, expectPicture } from './support/a11y-states.ts'
import {
  backToStart,
  collectAllListDays,
  findListDay,
  openDailyPlan,
  openTodayBreakdown,
} from './support/picture-helpers.ts'
import { E2E_ORIGIN } from './support/ports.ts'

test.use({ viewport: { width: 360, height: 740 } })

const ORIGIN = E2E_ORIGIN
const AFTER_PRINT =
  'If nothing printed, choose Copy by hand instead and write the boxed lines on paper. Your work is still here.'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const strip = (page: Page) => page.locator('[data-fictional-tag]')
const foot = (page: Page) => page.locator('footer')
const section = (page: Page, text: string) => page.getByRole('region', { name: text })
const markPage = (page: Page) =>
  page.evaluate(() => {
    Object.defineProperty(window, 'mark', { value: 'still here', configurable: true })
  })
const mark = (page: Page) => page.evaluate(() => Reflect.get(window, 'mark') as unknown)

async function openStart(page: Page): Promise<void> {
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
}

async function openChooser(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Try an example', exact: true }).click()
  await expect(heading(page, 'Try a fictional example')).toBeFocused()
}

async function load(page: Page, who: 'Dana' | 'John' | 'Renee'): Promise<void> {
  await openChooser(page)
  await page.getByRole('button', { name: `Load ${who}'s example`, exact: true }).click()
  await expectPicture(page)
}

async function openJohn(page: Page): Promise<void> {
  await openStart(page)
  await load(page, 'John')
}

test('F1 Start offers examples and the chooser shows nine named people plus the payday example', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('F1 repeats the chooser, which F16 checks')
  await openStart(page)
  await expect(page.getByRole('button', { name: 'Try an example', exact: true })).toBeVisible()
  await expect(strip(page)).toHaveCount(0)
  await expect(foot(page).getByRole('button', { name: 'Clear my work' })).toHaveCount(0)
  await openChooser(page)
  await expect(page.getByRole('button', { name: 'Load Payday comparison example', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: "Load Dana's example", exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: "Load John's example", exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: "Load Renee's example", exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Load .+'s example$/ })).toHaveCount(9)
  await expect(
    page.getByText(
      'Dana has $0 cash and $4,000 on a release card. A deposit, monthly rent, an $8.99 monthly card fee, a prepaid phone, state ID, work clothes, food and transit have to last 45 days.',
    ),
  ).toBeVisible()
  await expect(
    page.getByText(
      'John has $140 cash and $38 on a release card. Food, bus, a prepaid phone and a family contribution have to last 14 days.',
    ),
  ).toBeVisible()
  await expect(strip(page)).toHaveCount(0)
  await expect(foot(page).getByRole('button', { name: 'Clear my work' })).toHaveCount(0)
})

test("F2 John's 14-day example shows the spending plan figures and daily list", async ({ page, a11y }) => {
  a11y.notApplicable('F2 repeats the picture, which F16 checks')
  await openJohn(page)
  await expect(strip(page)).toHaveText('FICTIONAL: JOHN')
  await expect(page).toHaveTitle(`Will my money last? - ${name}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('$178')
  const ticket = page.locator('main aside').first()
  await expect(ticket).toContainText('Dec 11 · Without new pay')
  await expect(ticket).toContainText('$7 short')

  const breakdown = await openTodayBreakdown(page)
  await expect(breakdown).toContainText('Cash')
  await expect(breakdown).toContainText('$140')
  await expect(breakdown).toContainText('Release card')
  await expect(breakdown).toContainText('$38')
  await breakdown.getByRole('button', { name: 'Close', exact: true }).click()

  await openDailyPlan(page, 'list')
  const allDays = await collectAllListDays(page)
  expect(allDays).toHaveLength(14)
  await expect(await findListDay(page, 'Mon Dec 7')).toContainText('$33 left')
  await expect(await findListDay(page, 'Fri Dec 11')).toContainText('$7 short')
  await expect(await findListDay(page, 'Mon Dec 14')).toContainText('$37 short')
  expect(page.url()).toBe(ORIGIN)
})

test('F3 the payment methods left open are named and no pocket runs short first', async ({ page, a11y }) => {
  a11y.notApplicable('F3 repeats the picture, which F16 checks')
  await openJohn(page)
  const unresolved = section(page, 'Payment method unresolved')
  await expect(unresolved.getByRole('listitem')).toHaveText([
    'Food: not assigned to cash or card.',
    'Prepaid phone: not assigned to cash or card.',
  ])
  await expect(page.locator('main')).not.toContainText('runs short first')
})

test('F4 expected pay that cannot be counted is listed with its reason and the screen has no form fields', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('F4 repeats the picture, which F16 checks')
  await openJohn(page)
  const comingUp = section(page, 'Coming up')
  await expect(comingUp).toContainText('Pay expected')
  await expect(comingUp).toContainText('Dec 15')
  await expect(comingUp).toContainText('Unknown')
  await expect(comingUp).toContainText('Stays out until you choose cash or a counted bank account.')
  await openDailyPlan(page)
  await expect(page.locator('#full-daily-plan')).toContainText('Covers listed costs only.')
  await expect(page.locator('#full-daily-plan').getByRole('button', { name: /With pay/ })).toBeDisabled()
  await expect(page.locator('main input, main textarea, main select')).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Owed later' })).toHaveCount(0)
})

test("F5 Renee's example shows the cash running short on Dec 12 and -$30 on Dec 14", async ({ page, a11y }) => {
  a11y.notApplicable('F5 repeats the picture, which F16 checks')
  await openStart(page)
  await load(page, 'Renee')
  await expect(strip(page)).toContainText('FICTIONAL')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('$150')
  const ticket = page.locator('main aside').first()
  await expect(ticket).toContainText('Dec 12 · Without new pay')
  await expect(ticket).toContainText('$10 short')

  const breakdown = await openTodayBreakdown(page)
  await expect(breakdown).toContainText('Cash')
  await expect(breakdown).toContainText('$150')
  await expect(breakdown).not.toContainText('Release card')
  await breakdown.getByRole('button', { name: 'Close', exact: true }).click()

  await openDailyPlan(page, 'list')
  await expect(await findListDay(page, 'Wed Dec 9')).toContainText('$20 left')
  await expect(await findListDay(page, 'Fri Dec 11')).toContainText('$0 left')
  await expect(await findListDay(page, 'Sat Dec 12')).toContainText('$10 short')
  await expect(await findListDay(page, 'Sun Dec 13')).toContainText('$20 short')
  await expect(await findListDay(page, 'Mon Dec 14')).toContainText('$30 short')
  await expect(page.getByRole('region', { name: 'Payment method unresolved' })).toHaveCount(0)
})

test('F6 Clear my work asks first and names what it cannot reach', async ({ page, a11y }) => {
  a11y.notApplicable('F6 repeats the clear screen, which F16 checks')
  await openJohn(page)
  await foot(page).getByRole('button', { name: 'Clear my work' }).click()
  await expect(heading(page, 'Clear my work')).toBeFocused()
  await expect(page.getByText('This clears the work held in this tab. It cannot be undone.')).toBeVisible()
  await expect(page.getByText('Clearing this tab cannot reach:')).toBeVisible()
  await expect(page.getByRole('list').getByRole('listitem')).toHaveText([
    'printed copies',
    'pages waiting in a printer queue',
    'downloads',
    'browser history',
    'an encrypted copy saved on your own device (delete it separately in Save options)',
  ])
  await expect(strip(page)).toContainText('FICTIONAL')
})

test('F7 Keep my work goes back to the picture with the work intact', async ({ page, a11y }) => {
  a11y.notApplicable('F7 repeats the picture, which F16 checks')
  await openJohn(page)
  await foot(page).getByRole('button', { name: 'Clear my work' }).click()
  await page.getByRole('button', { name: 'Keep my work' }).click()
  await expectPicture(page)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('$178')
  await expect(strip(page)).toContainText('FICTIONAL')
  await page.goBack()
  await expect(heading(page, 'Try a fictional example')).toBeVisible()
})

test('F8 Clear my work now ends the session and writes nothing', async ({ page, guard, a11y }) => {
  a11y.notApplicable('F8 repeats the clear screen, which F16 checks')
  await openJohn(page)
  await foot(page).getByRole('button', { name: 'Clear my work' }).click()
  await page.getByRole('button', { name: 'Clear my work now' }).click()
  await expect(heading(page, 'No work is held on this page')).toBeFocused()
  await expect(page).toHaveTitle(`No work is held on this page - ${name}`)
  await expect(strip(page)).toHaveCount(0)
  await expect(foot(page).getByRole('button', { name: 'Clear my work' })).toHaveCount(0)
  await guard.check()
  await page.getByRole('button', { name: 'Back to start' }).click()
  await expect(heading(page, START_HEADING)).toBeFocused()
  await expect(page.getByRole('button', { name: /See my spending plan/ })).toHaveCount(0)
})

test('F9 Back to the picture after a clear shows Start in its place', async ({ page, a11y }) => {
  a11y.notApplicable('F9 repeats Start, which S1 checks')
  await openJohn(page)
  await foot(page).getByRole('button', { name: 'Clear my work' }).click()
  await page.getByRole('button', { name: 'Clear my work now' }).click()
  await expect(heading(page, 'No work is held on this page')).toBeFocused()
  await markPage(page)
  await page.goBack()
  await expect(heading(page, START_HEADING)).toBeVisible()
  expect(await mark(page)).toBe('still here')
  await expect(page.getByRole('button', { name: /See my spending plan/ })).toHaveCount(0)
})

test('F10 a reload with work asks first and loses the work, and an empty one does not ask', async ({ page, a11y }) => {
  a11y.notApplicable('F10 repeats Start, which S1 checks')
  const dialogs: string[] = []
  page.on('dialog', (dialog) => {
    dialogs.push(dialog.type())
    void dialog.accept()
  })
  await openJohn(page)
  await page.reload()
  await expect(heading(page, START_HEADING)).toBeVisible()
  expect(dialogs).toEqual(['beforeunload'])
  await expect(strip(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: /See my spending plan/ })).toHaveCount(0)
  await page.reload()
  await expect(heading(page, START_HEADING)).toBeVisible()
  expect(dialogs).toEqual(['beforeunload'])
})

test('F10b a reload after the work was cleared asks nothing', async ({ page, a11y }) => {
  a11y.notApplicable('F10b repeats Start, which S1 checks')
  const dialogs: string[] = []
  page.on('dialog', (dialog) => {
    dialogs.push(dialog.type())
    void dialog.accept()
  })
  await openJohn(page)
  await foot(page).getByRole('button', { name: 'Clear my work' }).click()
  await page.getByRole('button', { name: 'Clear my work now' }).click()
  await expect(heading(page, 'No work is held on this page')).toBeFocused()
  await page.reload()
  await expect(heading(page, START_HEADING)).toBeVisible()
  expect(dialogs).toEqual([])
})

test('F11 a screen that throws keeps the session intact', async ({ page, a11y }) => {
  a11y.notApplicable('F11 repeats the error screen, which E1 checks')
  await openJohn(page)
  await backToStart(page)
  await expect(page.getByRole('button', { name: /See my spending plan/ })).toBeVisible()
  await page.evaluate(() => {
    const dates: object = Object.getPrototypeOf(new Date())
    Reflect.set(window, 'savedGetter', Object.getOwnPropertyDescriptor(dates, 'getFullYear'))
    Object.defineProperty(dates, 'getFullYear', {
      configurable: true,
      value: () => {
        throw new Error('planted by test')
      },
    })
  })
  await page.getByRole('button', { name: 'Blank worksheet', exact: true }).click()
  await expect(heading(page, 'Sorry, this screen hit a snag')).toBeFocused()
  await expect(page.getByRole('heading', { level: 2, name: 'My return values' })).toBeVisible()
  await page.evaluate(() => {
    const saved: PropertyDescriptor | undefined = Reflect.get(window, 'savedGetter')
    const dates: object = Object.getPrototypeOf(new Date())
    if (saved !== undefined) Object.defineProperty(dates, 'getFullYear', saved)
  })
  await page.getByRole('button', { name: 'Go back to Start' }).click()
  await expect(heading(page, START_HEADING)).toBeVisible()
  await expect(strip(page)).toContainText('FICTIONAL')
  await page.getByRole('button', { name: /See my spending plan/ }).click()
  await expectPicture(page)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('$178')
})

test('F2b the picture prints with the word FICTIONAL, and the blank sheet does not mark it fictional', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('F2b repeats the picture, which F16 checks')
  await openJohn(page)
  await page.emulateMedia({ media: 'print' })
  const line = page.locator('.print-only')
  await expect(line).toBeVisible()
  await expect(line).toHaveText('FICTIONAL')
  await page.emulateMedia({ media: 'screen' })
  await expect(line).toBeHidden()
  await backToStart(page)
  await page.getByRole('button', { name: 'Blank worksheet', exact: true }).click()
  await expect(heading(page, 'Blank week sheet')).toBeFocused()
  await expect(page.locator('.print-only')).toHaveCount(0)
})

test('F12 a second example replaces the first with no question', async ({ page, a11y }) => {
  a11y.notApplicable('F12 repeats the picture, which F16 checks')
  const dialogs: string[] = []
  page.on('dialog', (dialog) => {
    dialogs.push(dialog.type())
    void dialog.dismiss()
  })
  await openJohn(page)
  await backToStart(page)
  await load(page, 'Renee')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('$150')
  await expect(page.locator('main aside').first()).toContainText('$10 short')
  await expect(section(page, 'Coming up')).not.toContainText('Family contribution')
  expect(dialogs).toEqual([])
})

test('F13 Back and Forward keep the example with no page load and no request', async ({ page, a11y }) => {
  a11y.notApplicable('F13 repeats screens F16 checks')
  await openJohn(page)
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  await markPage(page)
  await page.goBack()
  await expect(heading(page, 'Try a fictional example')).toBeVisible()
  await expect(strip(page)).toContainText('FICTIONAL')
  await page.goBack()
  await expect(heading(page, START_HEADING)).toBeVisible()
  await expect(page.getByRole('button', { name: /See my spending plan/ })).toBeVisible()
  await expect(strip(page)).toContainText('FICTIONAL')
  await page.goForward()
  await expect(heading(page, 'Try a fictional example')).toBeVisible()
  await expect(strip(page)).toContainText('FICTIONAL')
  await page.goForward()
  await expectPicture(page)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('$178')
  await expect(strip(page)).toContainText('FICTIONAL')
  expect(await mark(page)).toBe('still here')
  expect(requests).toEqual([])
})

test('F14 hiding the page and showing a stored copy ends the session', async ({ page, a11y }) => {
  a11y.notApplicable('F14 repeats Start, which S1 checks')
  await openJohn(page)
  await page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })
  await expect(heading(page, START_HEADING)).toBeFocused()
  await expect(strip(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: /See my spending plan/ })).toHaveCount(0)
})

test('F15 the blank sheet holds no example data and Back returns to Start with session intact', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('F15 repeats the preview, which P10 checks')
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await openJohn(page)
  await backToStart(page)
  await page.getByRole('button', { name: 'Blank worksheet', exact: true }).click()
  await expect(heading(page, 'Blank week sheet')).toBeFocused()
  await page.getByRole('button', { name: 'Print this sheet' }).click()
  await expect(page.getByText(AFTER_PRINT)).toBeVisible()
  expect(await page.evaluate(() => Number(Reflect.get(window, 'printCalls')))).toBe(1)
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('[data-sheet-strip]')).not.toContainText('FICTIONAL')
  await page.emulateMedia({ media: 'screen' })
  await page.goBack()
  await expect(heading(page, START_HEADING)).toBeVisible()
  await page.getByRole('button', { name: /See my spending plan/ }).click()
  await expectPicture(page)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('$178')
})

test('F16 the chooser, both pictures and both clear screens pass the accessibility checks', async ({ page, a11y }) => {
  await openStart(page)
  await openChooser(page)
  await a11y.check('examples/empty')
  await page.getByRole('button', { name: "Load John's example", exact: true }).click()
  await expectPicture(page)
  await a11y.check('picture/unresolved')
  await foot(page).getByRole('button', { name: 'Clear my work' }).click()
  await expect(heading(page, 'Clear my work')).toBeFocused()
  await a11y.check('clear/fictional')
  await page.getByRole('button', { name: 'Clear my work now' }).click()
  await expect(heading(page, 'No work is held on this page')).toBeFocused()
  await a11y.check('clear/empty')
  await page.getByRole('button', { name: 'Back to start' }).click()
  await load(page, 'Renee')
  await a11y.check('picture/fictional')
})
