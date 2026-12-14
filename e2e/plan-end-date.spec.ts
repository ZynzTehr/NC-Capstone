// e2e/plan-end-date.spec.ts
// Browser suite plan-end-date: rows EB1 to EB12 of ticket 47, a plan of any length from 1 to 180 days chosen by a date.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { ENTER_HEADING, START_HEADING } from './support/a11y-states.ts'
import { dateControl, entryCounter, pickDate, pickOption, selectControl } from './support/entry-count.ts'
import { openEnter } from './support/open-enter.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import {
  collectAllListDays,
  editFromPicture,
  openDailyPlan,
  openWeekSheet,
  submitEnter,
} from './support/picture-helpers.ts'
import { UNSURE_LABEL, endField, extendPlanTo, openPlanDates, setPlanEnd, unsureTick } from './support/plan-end.ts'
import { openContinue, typeReturn } from './support/typed-continue.ts'
import { DAY_1, addCost, press, typeBalances } from './support/typed-dana.ts'
import { count, pressUpdate, setDay } from './support/update-dana.ts'

test.use({ viewport: { width: 360, height: 740 } })

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

async function openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
}

async function typeFood(page: Page, cash: string, end: string | null, day1: string | null = null): Promise<void> {
  await openStart(page)
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
  if (day1 !== null) {
    await openPlanDates(page)
    await pickDate(dateControl(page, 'Day 1: the day I counted this money'), day1)
  }
  if (end !== null) await setPlanEnd(page, end)
  const counter = entryCounter()
  await typeBalances(page, counter, cash, null)
  await addCost(page, counter, {
    label: 'Food',
    amount: '10',
    when: 'Every day',
    first: day1 === null ? DAY_1 : 'Day 1, Sun Dec 20',
    permitted: 'Cash only',
  })
  await submitEnter(page)
}

test('EB1 a 10 day plan: the plan line, the end balance and 10 days drawn', async ({ page, a11y }) => {
  await typeFood(page, '100', '2026-12-10')
  await expect(page.locator('main aside')).toContainText('$0 left on Dec 10')
  await openDailyPlan(page, 'list')
  await expect(page.locator('#full-daily-plan')).toContainText('Plan ends Dec 10')
  expect(await collectAllListDays(page)).toHaveLength(10)
  await a11y.check('picture/filled')
})

test('EB2 a 30 day plan across a month end', async ({ page, a11y }) => {
  await typeFood(page, '300', '2027-01-18', '2026-12-20')
  await expect(page.locator('main aside')).toContainText('$0 left on Jan 18')
  await openDailyPlan(page, 'list')
  expect(await collectAllListDays(page)).toHaveLength(30)
  await a11y.check('picture/filled')
})

test('EB3 Day 180 is accepted, the day after it is refused, and all 180 days are tracked', async ({ page, a11y }) => {
  await openStart(page)
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
  const counter = entryCounter()
  await typeBalances(page, counter, '180', null)
  await addCost(page, counter, { label: 'Food', amount: '1', when: 'Every day', first: DAY_1, permitted: 'Cash only' })
  await openPlanDates(page)
  await endField(page).click()
  const dialog = page.locator('dialog[open]').last()
  await dialog.getByRole('button', { name: 'Type a date instead', exact: true }).click()
  await dialog.getByLabel('Date (YYYY-MM-DD)', { exact: true }).fill('2027-05-30')
  await dialog.getByRole('button', { name: 'Use date', exact: true }).click()
  await expect(dialog.getByText('Choose May 29, 2027 or earlier.', { exact: true })).toBeVisible()
  await a11y.check('enter/error')
  await dialog.getByLabel('Date (YYYY-MM-DD)', { exact: true }).fill('2027-05-29')
  await dialog.getByRole('button', { name: 'Use date', exact: true }).click()
  await expect(endField(page)).toContainText('May 29, 2027')
  await submitEnter(page)
  await expect(page.locator('main aside')).toContainText('$0 left on May 29')
  await openDailyPlan(page, 'list')
  expect(await collectAllListDays(page)).toHaveLength(180)
  await a11y.check('picture/filled')
})

test('EB4b on Enter the tick has its second line muted and on its own line, and its name is unchanged', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('EB4 checks Enter with the tick on and off')
  await openStart(page)
  await openEnter(page)
  await openPlanDates(page)
  await expect(unsureTick(page)).toHaveAccessibleName("I'm not sure. Show me how long my money will last")
  const first = page.getByText("I'm not sure.", { exact: true })
  const muted = page.getByText('Show me how long my money will last', { exact: true })
  const [firstBox, mutedBox] = [await first.boundingBox(), await muted.boundingBox()]
  expect((mutedBox?.y ?? 0) > (firstBox?.y ?? 0) + (firstBox?.height ?? 0) - 1).toBe(true)
  expect(await muted.evaluate((element) => getComputedStyle(element).color)).toBe('rgb(72, 81, 100)')
  expect(await first.evaluate((element) => getComputedStyle(element).color)).toBe('rgb(16, 42, 69)')
})

test('EB4 the tick hides the field and keeps the 14 day behavior', async ({ page, a11y }) => {
  await openStart(page)
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
  await setPlanEnd(page, '2026-12-20')
  await unsureTick(page).check()
  await expect(endField(page)).toHaveCount(0)
  await expect(page.getByText('Set to 14 days. The picture shows how long it lasts.', { exact: true })).toBeVisible()
  await expect(page.getByText('Plan end: Day 14, Mon Dec 14', { exact: true })).toBeVisible()
  await unsureTick(page).uncheck()
  await expect(endField(page)).toContainText('Dec 20, 2026')
  await expect(page.getByText('Plan end: Day 20, Sun Dec 20', { exact: true })).toBeVisible()
  await a11y.check('enter/filled')
})

async function sheetPages(page: Page, cash: string, end: string, day1: string | null): Promise<string[] | null> {
  await typeFood(page, cash, end, day1)
  await openWeekSheet(page)
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
  if (page.context().browser()?.browserType().name() !== 'chromium') return null
  const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
  return pdfPageTexts(pdf).map(squash)
}

test('EB5 the week sheet of a 180 day plan: the notice, and the pages it prints', async ({ page, a11y }) => {
  a11y.notApplicable('EB1 to EB3 check the money picture and the entry screen')
  await typeFood(page, '1800', '2027-05-29')
  await openWeekSheet(page)
  await expect(
    page.getByText(
      'This plan is 180 days, so the calendar prints 26 weeks. To print fewer pages, untick Costs and the calendar.',
      { exact: true },
    ),
  ).toBeVisible()
  const sheets = {
    days10: await sheetPages(page, '100', '2026-12-10', null),
    days30: await sheetPages(page, '300', '2027-01-18', '2026-12-20'),
    days180: await sheetPages(page, '1800', '2027-05-29', null),
  }
  const counts = {
    days10: sheets.days10?.length ?? null,
    days30: sheets.days30?.length ?? null,
    days180: sheets.days180?.length ?? null,
  }
  test.info().annotations.push({ type: 'pdf-pages', description: JSON.stringify(counts) })
  const pages = sheets.days180
  if (pages === null) return
  for (const [index, text] of pages.entries())
    expect(text, `footer on page ${index + 1}`).toContain(squash('Print date:'))
  let cells = 0
  for (const text of pages.slice(0, -1)) {
    cells += text.split('Actual:').length - 1
    expect(cells === 0 || cells % 7 === 5, `a week row is split after ${cells} days`).toBe(true)
  }
  cells += (pages.at(-1) ?? '').split('Actual:').length - 1
  expect(cells).toBe(180)
})

test('EB6 line 2 typed as 10 gives a 10 day plan and its Check line', async ({ page, a11y }) => {
  a11y.notApplicable('EB1 checks the picture and paper-return.spec.ts checks Continue my work')
  await openStart(page)
  await openContinue(page)
  await typeReturn(page, entryCounter(), {
    start: '2026-12-01',
    length: '10',
    countedOn: 'Day 1, Tue Dec 1',
    cash: '100',
    card: 'none',
    costs: [{ label: 'Food', amount: '10', when: 'Every day', first: DAY_1, permitted: 'Cash only' }],
  })
  await expect(page.getByText('Plan end: Day 10, Thu Dec 10', { exact: true })).toBeVisible()
  await press(page, 'Rebuild my figures')
  await expect(page.getByRole('heading', { level: 2, name: 'What my sheet rebuilds to' })).toBeFocused()
  await expect(page.getByText('End of plan, Day 10, Thu Dec 10', { exact: true })).toBeVisible()
})

test('EB7 Update from today extends the plan to a date, then again to a later one', async ({ page, a11y }) => {
  await openStart(page)
  await openEnter(page)
  const counter = entryCounter()
  await typeBalances(page, counter, '100', null)
  await submitEnter(page)
  await setDay(page, '2026-12-17')
  await press(page, 'Update from today')
  await expect(heading(page, 'Update from today')).toBeFocused()
  await pickOption(selectControl(page, 'Day I counted this money'), 'Another date')
  await pickDate(dateControl(page, 'Date I counted this money'), '2026-12-17')
  await count(page, { cash: '50', card: null, access: null })
  await extendPlanTo(page, '2026-12-21')
  await expect(
    page.getByText('This adds 7 days, Day 15, Tue Dec 15 to Day 21, Mon Dec 21.', { exact: true }),
  ).toBeVisible()
  await a11y.check('update/filled')
  await pressUpdate(page)
  await expect(page.locator('main aside')).toContainText('$50 left on Dec 21')
  await setDay(page, '2026-12-22')
  await press(page, 'Update from today')
  await expect(heading(page, 'Update from today')).toBeFocused()
  await pickOption(selectControl(page, 'Day I counted this money'), 'Another date')
  await pickDate(dateControl(page, 'Date I counted this money'), '2026-12-22')
  await count(page, { cash: '40', card: null, access: null })
  await extendPlanTo(page, '2027-01-15')
  await pressUpdate(page)
  await expect(page.locator('main aside')).toContainText('$40 left on Jan 15')
})

test('EB8 nothing typed reaches the address, the history state or storage', async ({ page, a11y }) => {
  a11y.notApplicable('EB9 checks the screens')
  await openStart(page)
  await openEnter(page)
  const before = page.url()
  await setPlanEnd(page, '2026-12-10')
  await setPlanEnd(page, '2027-05-29')
  expect(page.url()).toBe(before)
  const state = await page.evaluate(() => history.state)
  expect(Object.keys(state).toSorted()).toEqual(['app', 'load', 'screen'])
  expect(state.app).toBe(true)
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie])).toEqual([0, 0, ''])
  await page.goto('/')
  await openContinue(page)
  await page.getByLabel('Line 2: Plan length', { exact: true }).fill('181')
  await press(page, 'Rebuild my figures')
  expect(page.url()).toBe(before)
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie])).toEqual([0, 0, ''])
})

test('EB10 the plan question by keyboard alone, in order, with named controls of 44 pixels', async ({
  page,
  a11y,
  browserName,
}) => {
  a11y.notApplicable('EB1 and EB4 check the entry screen')
  await openStart(page)
  await openEnter(page)
  await openPlanDates(page)
  await dateControl(page, 'Day 1: the day I counted this money').focus()
  const seen: string[] = []
  for (let step = 0; step < 10 && seen.length < 6; step += 1) {
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
    const name = await page.evaluate(() => {
      const el = document.activeElement
      if (!(el instanceof HTMLElement)) return ''
      const labelled = el.getAttribute('aria-labelledby')
      if (labelled !== null) {
        return labelled
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent ?? '')
          .join(' ')
          .trim()
      }
      return (
        el.getAttribute('aria-label') ??
        el.closest('label')?.textContent ??
        document.querySelector(`label[for="${el.id}"]`)?.textContent ??
        ''
      ).trim()
    })
    if (name !== '' && seen.at(-1) !== name) seen.push(name)
  }
  const endAt = seen.findIndex((item) => item.startsWith('When does this plan end?'))
  expect(endAt).toBeGreaterThanOrEqual(0)
  expect(seen[endAt + 1]).toBe("I'm not sure. Show me how long my money will last")
  for (const box of [endField(page), page.getByText(UNSURE_LABEL, { exact: true })]) {
    const size = await box.boundingBox()
    expect(size?.height ?? 0).toBeGreaterThanOrEqual(44)
  }
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
})

test('EB12 with the tick on, a cost after Day 14 is reported beside the tick', async ({ page, a11y }) => {
  await openStart(page)
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
  await setPlanEnd(page, '2026-12-21')
  const counter = entryCounter()
  await typeBalances(page, counter, '100', null)
  await addCost(page, counter, {
    label: 'Fare',
    amount: '5',
    when: 'Every day',
    first: DAY_1,
    last: 'Day 18, Fri Dec 18',
    permitted: 'Cash only',
  })
  await submitEnter(page)
  await editFromPicture(page)
  await openPlanDates(page)
  await unsureTick(page).check()
  await press(page, 'See my spending plan')
  const message =
    "I'm not sure sets the plan to 14 days, and a count or cost is dated after that. Change or remove it, or untick I'm not sure and choose an end date."
  await expect(page.getByText(message, { exact: true })).toBeVisible()
  await expect(unsureTick(page)).toBeFocused()
  await expect(unsureTick(page)).toHaveAccessibleDescription(
    `Set to 14 days. The picture shows how long it lasts. ${message}`,
  )
  await a11y.check('enter/error')
})
