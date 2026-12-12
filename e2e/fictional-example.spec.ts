// e2e/fictional-example.spec.ts
// Browser suite fictional-example: rows F1 to F16, at 360 by 740, with the keyboard-free clicks a person makes.
import { name } from '../app.config.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'

test.use({ viewport: { width: 360, height: 740 } })

const ORIGIN = 'http://127.0.0.1:4173/'
const AFTER_PRINT =
  'If nothing printed, choose Copy by hand instead and write the boxed lines on paper. Your work is still here.'
const NOT_INCLUDED = 'does not include: Food, not assigned to cash or card; Prepaid phone, not assigned to cash or card'
const DANA_END = 'Money left at the end of Day 14, Mon Dec 14'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
/** The tag over a fictional example's screen: the word FICTIONAL, a colon and the example's name. It is not in the header. */
const strip = (page: Page) => page.locator('[data-fictional-tag]')
const foot = (page: Page) => page.locator('footer')
const section = (page: Page, text: string) => page.getByRole('region', { name: text })
/** The row of a labelled figure: the label's parent holds the label and the amount. */
const rowOf = (page: Page, label: string) => page.getByText(label, { exact: true }).locator('..')
const dayRow = (page: Page, label: string) =>
  page.getByRole('row').filter({ has: page.getByRole('rowheader', { name: label, exact: true }) })
const markPage = (page: Page) =>
  page.evaluate(() => {
    Object.defineProperty(window, 'mark', { value: 'still here', configurable: true })
  })
const mark = (page: Page) => page.evaluate(() => Reflect.get(window, 'mark') as unknown)

async function openStart(page: Page): Promise<void> {
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

async function openChooser(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Try a fictional example' }).click()
  await expect(heading(page, 'Try a fictional example')).toBeFocused()
}

async function load(page: Page, who: 'Dana' | 'John' | 'Renee'): Promise<void> {
  await openChooser(page)
  await page.getByRole('button', { name: `Load ${who}'s example` }).click()
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

async function openDana(page: Page): Promise<void> {
  await openStart(page)
  await load(page, 'John')
}

test('F1 Start offers the example and the chooser shows nine load buttons', async ({ page, a11y }) => {
  a11y.notApplicable('F1 repeats the chooser, which F16 checks')
  await openStart(page)
  await expect(page.getByRole('button', { name: 'Try a fictional example' })).toBeVisible()
  await expect(page.getByText('Made-up people.')).toBeVisible()
  await expect(strip(page)).toHaveCount(0)
  await expect(foot(page).getByRole('button', { name: 'Clear my work' })).toHaveCount(0)
  await openChooser(page)
  await expect(page.getByRole('button', { name: "Load Dana's example" })).toBeVisible()
  await expect(page.getByRole('button', { name: "Load John's example" })).toBeVisible()
  await expect(page.getByRole('button', { name: "Load Renee's example" })).toBeVisible()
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

test("F2 John's 14-day example shows the money picture", async ({ page, a11y }) => {
  a11y.notApplicable('F2 repeats the picture, which F16 checks')
  await openDana(page)
  await expect(strip(page)).toHaveText('FICTIONAL: JOHN')
  await expect(page).toHaveTitle(`Will my money last? - ${name}`)
  const counted = section(page, 'Assets')
  await expect(counted).toContainText('Counted on Day 1, Tue Dec 1')
  await expect(rowOf(page, 'Cash')).toContainText('$140')
  await expect(rowOf(page, 'Card')).toContainText('$38')
  await expect(counted).toContainText('Card access: Available')
  await expect(rowOf(page, 'Usable total')).toContainText('$178')
  await expect(rowOf(page, DANA_END)).toContainText('−$37 short')
  await expect(page.locator('[data-lead]')).toContainText('Fri Dec 11')
  await expect(page.locator('[data-lead]')).toContainText('Day 11, −$7 short')
  await page.getByRole('button', { name: 'Show as a list' }).click()
  await expect(dayRow(page, 'Day 7, Mon Dec 7')).toContainText('$33')
  await expect(dayRow(page, 'Day 11, Fri Dec 11')).toContainText('−$7 short')
  await expect(dayRow(page, 'Day 14, Mon Dec 14')).toContainText('−$37 short')
  await expect(page.getByRole('row')).toHaveCount(15)
  await expect(page.getByText('Plan: Day 1, Tue Dec 1 to Day 14, Mon Dec 14.', { exact: true })).toBeVisible()
  expect(page.url()).toBe(ORIGIN)
})

test('F3 the payment methods left open are named and no pocket runs short', async ({ page, a11y }) => {
  a11y.notApplicable('F3 repeats the picture, which F16 checks')
  await openDana(page)
  const unresolved = section(page, 'Payment method unresolved')
  await expect(unresolved.getByRole('listitem')).toHaveText([
    'Food: not assigned to cash or card.',
    'Prepaid phone: not assigned to cash or card.',
  ])
  await expect(unresolved).toContainText(
    'These costs are counted in the figures above. No pocket is shown to pay them yet.',
  )
  await expect(page.locator('main')).not.toContainText('runs short first')
  const pockets = section(page, 'Cash and card').locator('[data-projected]')
  await expect(pockets).toHaveCount(2)
  await expect(pockets.nth(0)).toContainText(NOT_INCLUDED)
  await expect(pockets.nth(1)).toContainText(NOT_INCLUDED)
  await page.getByText('Total costs (4)', { exact: true }).click()
  // Each cost is a name and a short amount on the screen, and its whole sentence for a screen reader.
  const costs = page.locator('details').getByRole('listitem')
  await expect(costs).toHaveCount(4)
  const whole = [
    'Food: $6 each day, Day 1, Tue Dec 1 to Day 14, Mon Dec 14 (through plan end). Can be paid by: Cash or card. Paid from: Not decided.',
    'Bus: $4 each day, Day 1, Tue Dec 1 to Day 14, Mon Dec 14 (through plan end). Can be paid by: Cash only.',
    'Prepaid phone: $15 on Day 1, Tue Dec 1. Can be paid by: Cash or card. Paid from: Not decided.',
    'Family contribution: $60 on Day 5, Sat Dec 5. Can be paid by: Cash only.',
  ]
  const short = ['$6 each day', '$4 each day', '$15 on Tue Dec 1', '$60 on Sat Dec 5']
  for (const [index, sentence] of whole.entries()) {
    await expect(costs.nth(index).getByText(sentence, { exact: true })).toHaveCount(1)
    await expect(costs.nth(index).locator('[aria-hidden="true"]').last()).toHaveText(short[index] ?? '')
  }
})

test('F4 expected pay that cannot be counted is listed with its reason and the screen has no field', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('F4 repeats the picture, which F16 checks')
  await openDana(page)
  const pay = section(page, 'Expected pay')
  await expect(pay.getByRole('list').first().getByRole('listitem')).toHaveText([
    'Expected on: Tue Dec 15, 2026',
    "Amount: I don't know",
    "Usable on: I don't know",
    "How it is paid: I don't know",
    'Confirmed: No',
    'In the figures: not counted, the amount is not known',
  ])
  // Ticket 61, stage 3b (U4 B): the rule is a lead line and two items, then the other-pay line.
  await expect(pay).toContainText('Pay I expect counts from the day I can use it, when both are true:')
  await expect(pay.locator('li').filter({ hasText: 'its amount and day are known' })).toHaveCount(1)
  await expect(
    pay.locator('li').filter({ hasText: 'it is cash, or a direct deposit into a bank account I count' }),
  ).toHaveCount(1)
  await expect(pay).toContainText('Other pay is listed, not counted, with its reason.')
  await expect(page.getByText('Covers the costs you listed only.')).toBeVisible()
  await expect(page.getByText('Not an all-clear.')).toBeVisible()
  await expect(page.locator('main input, main textarea, main select')).toHaveCount(0)
  await expect(page.getByText('Owed later', { exact: true })).toHaveCount(0)
  await expect(page.getByText('No date yet', { exact: true })).toHaveCount(0)
})

test("F5 Renee's example shows the cash running short", async ({ page, a11y }) => {
  a11y.notApplicable('F5 repeats the picture, which F16 checks')
  await openStart(page)
  await load(page, 'Renee')
  await expect(strip(page)).toContainText('FICTIONAL')
  await expect(rowOf(page, 'Cash')).toContainText('$150')
  await expect(rowOf(page, 'Card')).toContainText('No card')
  await expect(page.getByText('Card access')).toHaveCount(0)
  await expect(rowOf(page, DANA_END)).toContainText('−$30 short')
  await expect(page.locator('[data-lead]')).toContainText('Sat Dec 12')
  await expect(page.locator('[data-lead]')).toContainText('Day 12, −$10 short')
  await expect(rowOf(page, 'Cash runs short first: Day 12, Sat Dec 12')).toContainText('−$10 short')
  await page.getByRole('button', { name: 'Show as a list' }).click()
  await expect(dayRow(page, 'Day 9, Wed Dec 9')).toContainText('$20')
  await expect(dayRow(page, 'Day 11, Fri Dec 11')).toContainText('$0')
  await expect(dayRow(page, 'Day 13, Sun Dec 13')).toContainText('−$20 short')
  await expect(dayRow(page, 'Day 14, Mon Dec 14')).toContainText('−$30 short')
  await expect(page.getByText('No expected pay is recorded.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Payment method unresolved' })).toHaveCount(0)
})

test('F6 Clear my work asks first and names what it cannot reach', async ({ page, a11y }) => {
  a11y.notApplicable('F6 repeats the clear screen, which F16 checks')
  await openDana(page)
  await foot(page).getByRole('button', { name: 'Clear my work' }).click()
  await expect(heading(page, 'Clear my work')).toBeFocused()
  await expect(page.getByText('This clears the work held on this page. It cannot be undone.')).toBeVisible()
  await expect(page.getByText('Clearing cannot reach:')).toBeVisible()
  await expect(page.getByRole('list').getByRole('listitem')).toHaveText([
    'printed copies',
    'pages waiting in a printer queue',
    'downloads',
    'browser history',
  ])
  await expect(strip(page)).toContainText('FICTIONAL')
})

test('F7 Keep my work goes back to the picture with the work intact', async ({ page, a11y }) => {
  a11y.notApplicable('F7 repeats the picture, which F16 checks')
  await openDana(page)
  await foot(page).getByRole('button', { name: 'Clear my work' }).click()
  await page.getByRole('button', { name: 'Keep my work' }).click()
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(rowOf(page, DANA_END)).toContainText('−$37 short')
  await expect(strip(page)).toContainText('FICTIONAL')
  // The step went back one entry, so one more Back reaches the screen before the picture, not the clear screen.
  await page.goBack()
  await expect(heading(page, 'Try a fictional example')).toBeVisible()
})

test('F8 Clear my work now ends the session and writes nothing', async ({ page, guard, a11y }) => {
  a11y.notApplicable('F8 repeats the clear screen, which F16 checks')
  await openDana(page)
  await foot(page).getByRole('button', { name: 'Clear my work' }).click()
  await page.getByRole('button', { name: 'Clear my work now' }).click()
  await expect(heading(page, 'No work is held on this page')).toBeFocused()
  await expect(page).toHaveTitle(`No work is held on this page - ${name}`)
  await expect(strip(page)).toHaveCount(0)
  await expect(foot(page).getByRole('button', { name: 'Clear my work' })).toHaveCount(0)
  await guard.check()
  await page.getByRole('button', { name: 'Back to start' }).click()
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  await expect(page.getByRole('button', { name: 'Back to my money picture' })).toHaveCount(0)
})

test('F9 Back to the picture after a clear shows Start in its place', async ({ page, a11y }) => {
  a11y.notApplicable('F9 repeats Start, which S1 checks')
  await openDana(page)
  await foot(page).getByRole('button', { name: 'Clear my work' }).click()
  await page.getByRole('button', { name: 'Clear my work now' }).click()
  await expect(heading(page, 'No work is held on this page')).toBeFocused()
  await markPage(page)
  await page.goBack()
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  expect(await mark(page)).toBe('still here')
  await expect(page.getByRole('button', { name: 'Back to my money picture' })).toHaveCount(0)
})

test('F10 a reload with work asks first and loses the work, and an empty one does not ask', async ({ page, a11y }) => {
  a11y.notApplicable('F10 repeats Start, which S1 checks')
  const dialogs: string[] = []
  page.on('dialog', (dialog) => {
    dialogs.push(dialog.type())
    void dialog.accept()
  })
  await openDana(page)
  await page.reload()
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  expect(dialogs).toEqual(['beforeunload'])
  await expect(strip(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Back to my money picture' })).toHaveCount(0)
  await page.reload()
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  expect(dialogs).toEqual(['beforeunload'])
})

test('F10b a reload after the work was cleared asks nothing', async ({ page, a11y }) => {
  a11y.notApplicable('F10b repeats Start, which S1 checks')
  const dialogs: string[] = []
  page.on('dialog', (dialog) => {
    dialogs.push(dialog.type())
    void dialog.accept()
  })
  await openDana(page)
  await foot(page).getByRole('button', { name: 'Clear my work' }).click()
  await page.getByRole('button', { name: 'Clear my work now' }).click()
  await expect(heading(page, 'No work is held on this page')).toBeFocused()
  await page.reload()
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  expect(dialogs).toEqual([])
})

test('F11 a screen that throws keeps the session', async ({ page, a11y }) => {
  a11y.notApplicable('F11 repeats the error screen, which E1 checks')
  await openDana(page)
  await page.getByRole('button', { name: 'Back to start' }).click()
  await expect(page.getByRole('button', { name: 'Back to my money picture' })).toBeVisible()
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
  await page.getByRole('button', { name: 'Back to my money picture' }).click()
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  // With no readable date the food help section holds no figure: its CalFresh heading and the official sources show.
  const food = page.getByRole('region', { name: 'Food help you can ask for', exact: true })
  await expect(food.getByRole('heading', { level: 3, name: 'CalFresh', exact: true })).toBeVisible()
  await expect(food.getByRole('link', { name: /^California Department of Social Services: All County/ })).toBeVisible()
  await expect(
    food.getByRole('link', { name: /^California Department of Social Services: CalFresh eligibility basics/ }),
  ).toBeVisible()
  await expect(food).not.toContainText('$2,660')
  await page.getByRole('button', { name: 'Print a blank week sheet' }).click()
  await expect(heading(page, 'Sorry, this screen hit a snag')).toBeFocused()
  await page.evaluate(() => {
    const saved: PropertyDescriptor | undefined = Reflect.get(window, 'savedGetter')
    const dates: object = Object.getPrototypeOf(new Date())
    if (saved !== undefined) Object.defineProperty(dates, 'getFullYear', saved)
  })
  await page.getByRole('button', { name: 'Go back to Start' }).click()
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await expect(strip(page)).toContainText('FICTIONAL')
  await page.getByRole('button', { name: 'Back to my money picture' }).click()
  await expect(rowOf(page, DANA_END)).toContainText('−$37 short')
})

test('F2b the picture prints with the word FICTIONAL, and the sheet preview does not double it', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('F2b repeats the picture, which F16 checks')
  await openDana(page)
  await page.emulateMedia({ media: 'print' })
  const line = page.locator('.print-only')
  await expect(line).toBeVisible()
  await expect(line).toHaveText('FICTIONAL')
  await page.emulateMedia({ media: 'screen' })
  await expect(line).toBeHidden()
  await page.getByRole('button', { name: 'Print a blank week sheet' }).click()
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
  await openDana(page)
  await page.getByRole('button', { name: 'Back to start' }).click()
  await load(page, 'Renee')
  await expect(rowOf(page, 'Cash')).toContainText('$150')
  await expect(rowOf(page, DANA_END)).toContainText('−$30 short')
  // Dana's Food cost is gone. The food help section's own lines (Food help, Food banks) are not that cost, and nor is
  // the top bar's Food tab, so the screen is read.
  await expect(page.locator('main').getByText(/^Food(?!\s(?:help|banks))/)).toHaveCount(0)
  expect(dialogs).toEqual([])
})

test('F13 Back and Forward keep the example with no page load and no request', async ({ page, a11y }) => {
  a11y.notApplicable('F13 repeats screens F16 checks')
  await openDana(page)
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  await markPage(page)
  await page.goBack()
  await expect(heading(page, 'Try a fictional example')).toBeVisible()
  await expect(strip(page)).toContainText('FICTIONAL')
  await page.goBack()
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Back to my money picture' })).toBeVisible()
  await expect(strip(page)).toContainText('FICTIONAL')
  await page.goForward()
  await expect(heading(page, 'Try a fictional example')).toBeVisible()
  await expect(strip(page)).toContainText('FICTIONAL')
  await page.goForward()
  await expect(heading(page, 'Will my money last?')).toBeVisible()
  await expect(rowOf(page, DANA_END)).toContainText('−$37 short')
  await expect(strip(page)).toContainText('FICTIONAL')
  expect(await mark(page)).toBe('still here')
  expect(requests).toEqual([])
})

test('F14 hiding the page and showing a stored copy ends the session', async ({ page, a11y }) => {
  a11y.notApplicable('F14 repeats Start, which S1 checks')
  await openDana(page)
  await page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  await expect(strip(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Back to my money picture' })).toHaveCount(0)
})

test('F15 the blank sheet holds no example data and Back returns to the picture', async ({ page, a11y }) => {
  a11y.notApplicable('F15 repeats the preview, which P10 checks')
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await openDana(page)
  await page.getByRole('button', { name: 'Print a blank week sheet' }).click()
  await expect(heading(page, 'Blank week sheet')).toBeFocused()
  await page.getByRole('button', { name: 'Print this sheet' }).click()
  await expect(page.getByText(AFTER_PRINT)).toBeVisible()
  expect(await page.evaluate(() => Number(Reflect.get(window, 'printCalls')))).toBe(1)
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('[data-sheet-strip]')).not.toContainText('FICTIONAL')
  await page.emulateMedia({ media: 'screen' })
  await page.goBack()
  await expect(heading(page, 'Will my money last?')).toBeVisible()
  await expect(rowOf(page, DANA_END)).toContainText('−$37 short')
})

test('F16 the chooser, both pictures and both clear screens pass the accessibility checks', async ({ page, a11y }) => {
  await openStart(page)
  await openChooser(page)
  await a11y.check('examples/empty')
  await page.getByRole('button', { name: "Load John's example" }).click()
  await expect(heading(page, 'Will my money last?')).toBeFocused()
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
