// e2e/credit.spec.ts
// Browser suite credit: rows QS1 to QS6, RS1 to RS15, RD1 to RD4 and CE1 to CE12 of ticket 57 (stages 1 and 2), against the built
// out/ folder. Which routes are live depends on the owner's gate (src/packages/content/records/credit-gate.ts): a route that
// the register withdraws is not offered, so each row walks the routes the register holds live. The words are literal copies of
// the ticket's Strings table.
import { name } from '../app.config.ts'
import { register } from '../src/packages/content/index.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { firstStaleDay, lastCurrentDay } from '../src/packages/content/register-dates.ts'
import { heading, openAt } from './support/a11y-states.ts'
import { pressTab } from './support/keyboard.ts'
import { press } from './support/typed-dana.ts'

test.use({ viewport: { width: 1280, height: 900 } })

type Route = {
  id: string
  label: string
  line: string
  title: string
  steps: string[]
  doneWhat: string
  links: string[]
  /** The routes the done screen offers (C15), in order, before the withdrawn ones are left out. */
  related: string[]
}
const ROUTES: Route[] = [
  {
    id: 'credit-report',
    label: 'I want to see my credit report',
    line: 'Get your three free reports and learn to read them.',
    title: 'See my credit report',
    steps: ['Use the one official site', 'Ask for all three', 'Read it part by part', 'The words a report uses'],
    doneWhat: 'getting and reading your free reports',
    links: ['Go to AnnualCreditReport.com', 'Read the CFPB page'],
    related: ['credit-debt', 'credit-identity'],
  },
  {
    id: 'credit-debt',
    label: 'I see a debt I do not know',
    line: 'Find out what it is first.',
    title: 'A debt I do not know',
    steps: [
      'Find out first',
      'Write down what it says',
      'Ask the collector for proof',
      'Ask the credit bureau to look again',
    ],
    doneWhat: 'finding out what a debt is before you answer it',
    links: ['Read the CFPB page on time limits', 'Read about asking for proof', 'Read how to dispute a line'],
    related: ['credit-report', 'credit-identity'],
  },
  {
    id: 'credit-support',
    label: 'I have a question about child support',
    line: 'California. Ask the agency what it has on record.',
    title: 'Child support, California',
    steps: ['Start with the child support agency', 'Ask four plain questions', 'See if it shows on your credit report'],
    doneWhat: 'asking the agency about your case',
    links: ['Go to childsupport.ca.gov', 'Read what agencies can do', 'Read what a credit report holds'],
    related: ['credit-report', 'credit-debt'],
  },
  {
    id: 'credit-identity',
    label: 'I think someone used my name',
    line: 'Look first. Then use the official site.',
    title: 'Someone used my name',
    steps: [
      'Look at your reports first',
      'If you believe it, report it at IdentityTheft.gov',
      'Think about a free credit freeze',
      'Keep your own paper',
    ],
    doneWhat: 'looking into it, reporting it if you believe it, and freezing your credit',
    links: ['Go to IdentityTheft.gov', 'Read the FTC page'],
    related: ['credit-report', 'credit-protect'],
  },
  {
    id: 'credit-protect',
    label: 'I want to protect my name',
    line: 'A free freeze, and a look at your reports now and then.',
    title: 'Protect my name',
    steps: ['Look at your reports now and then', 'Think about a free credit freeze', 'Stay with the official routes'],
    doneWhat: 'watching your reports and, if you choose, freezing your credit',
    links: ['Read the FTC page'],
    related: ['credit-report', 'credit-identity'],
  },
]
const withdrawn = (id: string): boolean => register.some((record) => record.id === id && record.withdrawn)
const LIVE = ROUTES.filter((route) => !withdrawn(route.id))
const WITHDRAWN = ROUTES.filter((route) => withdrawn(route.id))
const routeOf = (id: string): Route => {
  const found = ROUTES.find((route) => route.id === id)
  if (found === undefined) throw new Error(id)
  return found
}
const addressesOf = (id: string): string[] =>
  register.flatMap((record) =>
    record.id === id && record.kind === 'creditRoute' ? record.links.map((link) => link.url) : [],
  )
const TODAY = '2026-12-07'
const FICTIONAL = '[data-fictional-tag]'
const FORM_CONTROLS = 'input, textarea, select, [contenteditable]'

const entryCount = (page: Page) => page.evaluate(() => history.length)
const tabs = (page: Page) => page.getByRole('navigation', { name: 'Screens' })
const tab = (page: Page, label: string) => tabs(page).getByRole('button', { name: label, exact: true })
const stepHeading = (page: Page, text: string) => page.getByRole('heading', { level: 2, name: text, exact: true })

async function openQuestion(page: Page, day = TODAY): Promise<void> {
  await openAt(page, day)
  await press(page, 'Check my credit and identity')
  await expect(heading(page, 'Credit and identity')).toBeFocused()
}
async function openRoute(page: Page, route: Route, day = TODAY): Promise<void> {
  await openQuestion(page, day)
  await press(page, route.label)
  await expect(stepHeading(page, route.steps[0] ?? '')).toBeFocused()
}
async function loadDana(page: Page, day = TODAY): Promise<void> {
  await openAt(page, day)
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await tab(page, 'Credit and ID').click()
  await expect(heading(page, 'Credit and identity')).toBeFocused()
}
const next = (page: Page) => page.getByRole('button', { name: /^(Next: |Finish this route)/ })

test('QS1 and QS2 the credit door and the tab open the question: its heading, its choices in order, its page title', async ({
  page,
  a11y,
}) => {
  await openQuestion(page)
  await expect(page).toHaveTitle(`Credit and identity - ${name}`)
  const labels = LIVE.map((route) => route.label)
  await expect(page.locator('main ul button')).toHaveText(labels)
  await expect(page.getByRole('heading', { level: 2, name: 'What brings you here?' })).toBeVisible()
  for (const route of LIVE) {
    const button = page.getByRole('button', { name: route.label, exact: true })
    const box = await button.boundingBox()
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
    await expect(page.getByText(route.line, { exact: true })).toBeVisible()
  }
  await expect(tab(page, 'Credit and ID')).toHaveAttribute('aria-current', 'page')
  await expect(page.getByText('California', { exact: true })).toHaveCount(withdrawn('credit-support') ? 0 : 1)
  await a11y.check('credit/empty')
  // Through the tab, from Start.
  await tab(page, 'Enter').click()
  await tab(page, 'Credit and ID').click()
  await expect(heading(page, 'Credit and identity')).toBeFocused()
})

test('QS3 "Start with my report" opens the report route at step 1', async ({ page, a11y }) => {
  await openQuestion(page)
  await press(page, 'Start with my report')
  await expect(stepHeading(page, 'Use the one official site')).toBeFocused()
  await expect(page.getByText('Step 1 of 4', { exact: true })).toBeVisible()
  a11y.notApplicable('proved by credit/empty and credit-route/empty')
})

test('QS4 a choice opens its route at step 1 of its total, with focus on the step heading and the route page title', async ({
  page,
  a11y,
}) => {
  for (const route of LIVE) {
    await openRoute(page, route)
    await expect(page.getByText(`Step 1 of ${route.steps.length}`, { exact: true })).toBeVisible()
    await expect(page).toHaveTitle(`Credit and identity route - ${name}`)
    await expect(heading(page, route.title)).toBeVisible()
  }
  await a11y.check('credit-route/empty')
})

test('RS1 to RS8 each live route is walked from step 1 to the done screen without a new history entry', async ({
  page,
  a11y,
}) => {
  for (const route of LIVE) {
    await openRoute(page, route)
    const total = route.steps.length
    const entries = await entryCount(page)
    // RS1: the bar is hidden from assistive technology, "Your route" lists every step, step 1 is current, C5 is the back button.
    await expect(page.getByRole('button', { name: 'Change my answer' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Back', exact: true })).toHaveCount(0)
    const list = page.getByRole('complementary', { name: 'Your route' })
    await expect(list.getByRole('listitem').getByRole('button')).toHaveText(
      route.steps.map((step, index) => `${index + 1}${step}`),
    )
    await expect(list.getByRole('button', { name: route.steps[0] ?? '' })).toHaveAttribute('aria-current', 'step')
    for (let index = 0; index < total; index += 1) {
      const heading2 = route.steps[index] ?? ''
      await expect(stepHeading(page, heading2)).toBeFocused()
      await expect(page.getByText(`Step ${index + 1} of ${total}`, { exact: true })).toBeVisible()
      expect(await entryCount(page)).toBe(entries)
      expect(page.url()).toBe('http://127.0.0.1:4173/')
      const label = index === total - 1 ? 'Finish this route' : `Next: ${route.steps[index + 1] ?? ''}`
      await expect(next(page)).toHaveText(new RegExp(`^${label.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&')}`))
      if (index > 0) await expect(page.getByRole('button', { name: /^.?\s?Back$/ })).toBeVisible()
      await next(page).click()
    }
    expect(await entryCount(page)).toBe(entries)
    // RS7: the done screen.
    await expect(stepHeading(page, 'That is the route.')).toBeFocused()
    await expect(
      page.getByText(
        `Those are the steps for ${route.doneWhat}. Nothing you did here was saved or sent. Come back when you have an answer.`,
        { exact: true },
      ),
    ).toBeVisible()
    await expect(stepHeading(page, 'The steps again')).toBeVisible()
    await expect(page.locator('article ol').getByRole('listitem')).toHaveText(route.steps)
    await expect(stepHeading(page, 'Something else on your mind?')).toBeVisible()
    await expect(page.getByRole('button', { name: /^Next: |^Finish this route/ })).toHaveCount(0)
    // The report's done screen gets axe at 320, 1280 and 640 with 200 percent text, as its steps do.
    if (route.id === 'credit-report') await a11y.check('credit-route/empty')
    // Decision 12: the done screen draws the route's official addresses too.
    await expect(stepHeading(page, 'Official sources')).toBeVisible()
    for (const address of addressesOf(route.id)) await expect(page.getByText(address, { exact: true })).toBeVisible()
    // C15: the related routes that are not withdrawn, in order, then the Back button of the footer and no other button.
    const related = route.related.filter((id) => !withdrawn(id)).map((id) => routeOf(id))
    await expect(page.locator('article').getByRole('button')).toHaveText([
      ...related.map((other) => other.label),
      /Back$/,
    ])
    for (const gone of WITHDRAWN)
      await expect(page.getByRole('button', { name: gone.label, exact: true })).toHaveCount(0)
    const first = related[0]
    if (first !== undefined) {
      await press(page, first.label)
      await expect(stepHeading(page, first.steps[0] ?? '')).toBeFocused()
    }
  }
  await a11y.check('credit-route/empty')
})

test('RS3 to RS5 Back moves one step back, "Change my answer" opens the question, and an entry of "Your route" opens its step', async ({
  page,
  a11y,
}) => {
  const route = routeOf('credit-report')
  await openRoute(page, route)
  const entries = await entryCount(page)
  await next(page).click()
  await expect(stepHeading(page, route.steps[1] ?? '')).toBeFocused()
  await page.getByRole('button', { name: /Back$/ }).click()
  await expect(stepHeading(page, route.steps[0] ?? '')).toBeFocused()
  expect(await entryCount(page)).toBe(entries)
  await page
    .getByRole('complementary', { name: 'Your route' })
    .getByRole('button', { name: route.steps[3] ?? '' })
    .click()
  await expect(stepHeading(page, route.steps[3] ?? '')).toBeFocused()
  await expect(page.getByRole('button', { name: 'Finish this route' })).toBeVisible()
  await page
    .getByRole('complementary', { name: 'Your route' })
    .getByRole('button', { name: route.steps[0] ?? '' })
    .click()
  await page.getByRole('button', { name: /Change my answer$/ }).click()
  await expect(heading(page, 'Credit and identity')).toBeFocused()
  await press(page, route.label)
  await page.getByRole('button', { name: 'Pick a different question' }).click()
  await expect(heading(page, 'Credit and identity')).toBeFocused()
  a11y.notApplicable('proved by credit/empty')
})

test('RS8 and CE3 a step with a link box shows the box, one outside link with the link attributes, and the official sources', async ({
  page,
  a11y,
}) => {
  const addresses = new Set(
    register.flatMap((record) =>
      record.kind === 'creditRoute' || record.kind === 'creditReader' ? record.links.map((link) => link.url) : [],
    ),
  )
  for (const route of LIVE) {
    await openRoute(page, route)
    const total = route.steps.length
    for (let index = 0; index < total; index += 1) {
      const links = page.locator('main a[href^="http"]')
      const count = await links.count()
      expect(count).toBeLessThanOrEqual(1)
      if (count === 1) {
        await expect(page.getByText('Official route', { exact: true })).toBeVisible()
        await expect(page.getByText('Opening a link does not file or change anything.', { exact: true })).toBeVisible()
        await expect(page.getByRole('heading', { level: 2, name: 'Official sources' })).toBeVisible()
        await expect(page.getByText('Link not working?', { exact: false })).toBeVisible()
        await expect(page.getByText('Before I open this link', { exact: false })).toHaveCount(0)
        const link = links.first()
        await expect(link).toHaveAttribute('target', '_blank')
        await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
        await expect(link).toHaveAttribute('referrerpolicy', 'no-referrer')
        const href = (await link.getAttribute('href')) ?? ''
        expect(addresses.has(href), href).toBe(true)
        expect(href).not.toMatch(/[?#]/)
        await expect(link).toContainText('(opens the official site in a new tab)')
      } else {
        await expect(page.getByRole('heading', { level: 2, name: 'Official sources' })).toHaveCount(0)
      }
      if (index < total - 1) await next(page).click()
    }
  }
  await openRoute(page, routeOf('credit-report'))
  await a11y.check('credit-route/outside-link')
})

test('RS8 with work held the "Before I open this link" warning is drawn', async ({ page, a11y }) => {
  await loadDana(page)
  await press(page, routeOf('credit-report').label)
  await expect(page.getByText('Before I open this link', { exact: false })).toBeVisible()
  a11y.notApplicable('proved by credit-route/outside-link')
})

test('RS9 a sideways button opens the route and step it names, with focus on that step heading', async ({
  page,
  a11y,
}) => {
  const report = routeOf('credit-report')
  await openRoute(page, report)
  await page
    .getByRole('complementary', { name: 'Your route' })
    .getByRole('button', { name: report.steps[3] ?? '' })
    .click()
  await expect(page.getByText('Found a line you do not know?', { exact: true })).toBeVisible()
  await press(page, 'I think someone used my name')
  await expect(stepHeading(page, routeOf('credit-identity').steps[0] ?? '')).toBeFocused()
  await expect(page.getByText('Step 1 of 4', { exact: true })).toBeVisible()
  await press(page, 'I need my reports')
  await expect(stepHeading(page, report.steps[0] ?? '')).toBeFocused()
  if (!withdrawn('credit-debt')) {
    await page
      .getByRole('complementary', { name: 'Your route' })
      .getByRole('button', { name: report.steps[3] ?? '' })
      .click()
    await press(page, 'I see a debt I do not know')
    await expect(stepHeading(page, 'Find out first')).toBeFocused()
    await next(page).click()
    await press(page, 'Show me a sample report')
    await expect(stepHeading(page, 'Read it part by part')).toBeFocused()
    await expect(page.getByText('Step 3 of 4', { exact: true })).toBeVisible()
  }
  a11y.notApplicable('proved by credit-route/empty')
})

test('RS14 a route that is withdrawn is offered nowhere', async ({ page, a11y }) => {
  await openQuestion(page)
  for (const route of WITHDRAWN)
    await expect(page.getByRole('button', { name: route.label, exact: true })).toHaveCount(0)
  await openRoute(page, routeOf('credit-report'))
  await page
    .getByRole('complementary', { name: 'Your route' })
    .getByRole('button', { name: 'The words a report uses' })
    .click()
  for (const route of WITHDRAWN)
    await expect(page.getByRole('button', { name: route.label, exact: true })).toHaveCount(0)
  await next(page).click()
  for (const route of WITHDRAWN)
    await expect(page.getByRole('button', { name: route.label, exact: true })).toHaveCount(0)
  // The Start door's pills never name a withdrawn route either: the first three live choices, in the picture's order.
  await openAt(page, TODAY)
  const order = ['credit-report', 'credit-debt', 'credit-identity', 'credit-support', 'credit-protect']
  const pills = order.filter((id) => !withdrawn(id)).slice(0, 3)
  for (const id of order) {
    await expect(page.getByText(routeOf(id).label, { exact: true })).toHaveCount(pills.includes(id) ? 1 : 0)
  }
  await expect(page.getByText('and more', { exact: true })).toHaveCount(LIVE.length > 3 ? 1 : 0)
  a11y.notApplicable('proved by credit/empty')
})

test('RS10 a stale route shows its heading, the warning and the official sources in place of its steps', async ({
  page,
  a11y,
}) => {
  const day = firstStaleDay('credit-report')
  await openQuestion(page, day)
  await press(page, routeOf('credit-report').label)
  await expect(heading(page, 'See my credit report')).toBeFocused()
  await expect(
    page.getByText(
      'The steps for this route were last checked on December 6 2026. That is more than 30 days ago, so they are not shown here. Use the official sources below.',
      { exact: true },
    ),
  ).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: 'Official sources' })).toBeVisible()
  await expect(page.getByText('https://www.annualcreditreport.com/')).toBeVisible()
  await expect(page.locator('main ol')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Next: |Back$|Change my answer/ })).toHaveCount(0)
  await a11y.check('credit-route/stale')
  await page.getByRole('button', { name: 'Pick a different question' }).click()
  await expect(heading(page, 'Credit and identity')).toBeFocused()
  // The day before it goes stale the steps still show.
  await openRoute(page, routeOf('credit-report'), lastCurrentDay('credit-report'))
})

test('RS15 and CE6 Back from a route shows the question, Forward the same route at step 1, and a reload shows Start', async ({
  page,
  a11y,
}) => {
  const route = routeOf('credit-report')
  await openRoute(page, route)
  await next(page).click()
  await page.goBack()
  await expect(heading(page, 'Credit and identity')).toBeVisible()
  await page.goForward()
  await expect(heading(page, route.title)).toBeVisible()
  await expect(page.getByText(`Step 1 of ${route.steps.length}`, { exact: true })).toBeVisible()
  await page.reload()
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  a11y.notApplicable('proved by credit-route/empty')
})

test('RS12 the whole route, from the question to the done screen, is reachable with Tab and Enter, with a visible focus ring', async ({
  page,
  a11y,
}) => {
  const route = routeOf('credit-report')
  await openQuestion(page)
  const ring = () =>
    page.evaluate(() => {
      const active = document.activeElement
      if (active === null) return false
      const style = getComputedStyle(active)
      return style.outlineStyle === 'solid' && style.outlineWidth === '3px'
    })
  const tabTo = async (label: RegExp): Promise<void> => {
    for (let step = 0; step < 40; step += 1) {
      await pressTab(page)
      const text = await page.evaluate(() => (document.activeElement?.textContent ?? '').trim())
      if (label.test(text)) {
        expect(await ring(), text).toBe(true)
        return
      }
    }
    throw new Error(`Tab never reached ${String(label)}`)
  }
  await tabTo(new RegExp(`^${route.label}$`))
  await page.keyboard.press('Enter')
  await expect(stepHeading(page, route.steps[0] ?? '')).toBeFocused()
  for (let index = 0; index < route.steps.length; index += 1) {
    await tabTo(index === route.steps.length - 1 ? /Finish this route/ : /Next: /)
    await page.keyboard.press('Enter')
  }
  await expect(stepHeading(page, 'That is the route.')).toBeFocused()
  a11y.notApplicable('proved by credit-route/empty')
})

test('RD1 to RD3 the reader: the tag, the five parts with their lines, the mark, the fictional line, and the six words', async ({
  page,
  a11y,
}) => {
  await openRoute(page, routeOf('credit-report'))
  await page
    .getByRole('complementary', { name: 'Your route' })
    .getByRole('button', { name: 'Read it part by part' })
    .click()
  await expect(stepHeading(page, 'Read it part by part')).toBeFocused()
  await expect(page.getByText('FICTIONAL: DANA', { exact: true })).toHaveCount(1)
  await expect(page.locator(FICTIONAL)).toHaveCount(1)
  await expect(page.getByRole('heading', { level: 2, name: 'Sample report' })).toBeVisible()
  await expect(page.getByText('Made-up names and amounts. Yours will look different.', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { level: 3 })).toHaveText([
    'Your details',
    'Accounts',
    'Collections',
    'Public records',
    'Who looked',
  ])
  await expect(page.getByText('This report is fictional. Nothing on it is yours.', { exact: true })).toBeVisible()
  await expect(page.getByText('Name: Dana Sample', { exact: true })).toBeVisible()
  await expect(page.getByText('Look for', { exact: true })).toHaveCount(5)
  const marked = page
    .getByRole('listitem')
    .filter({ hasText: 'Placeholder Phone Co., opened 2018, open, balance $212' })
  await expect(marked).toContainText('?')
  await expect(
    page.getByText(
      'Dana does not know the last line, so she marks it with a ? in pencil. That makes it a question to look into, not an answer.',
      {
        exact: true,
      },
    ),
  ).toBeVisible()
  await a11y.check('credit-route/empty')
  await next(page).click()
  await expect(stepHeading(page, 'The words a report uses')).toBeFocused()
  await expect(page.locator('main dt')).toHaveText([
    'Credit bureau',
    'Collection',
    'Inquiry',
    'Dispute',
    'Freeze',
    'Fraud alert',
  ])
  await expect(
    page.getByText(
      'The CFPB and the FTC explain these words. This list does not say what any line on your report is.',
      {
        exact: true,
      },
    ),
  ).toBeVisible()
  await expect(page.getByText('Found a line you do not know?', { exact: true })).toBeVisible()
  await expect(page.locator(FICTIONAL)).toHaveCount(0)
  // Step 4 gets the same check as step 3: axe at 320, 1280 and, with the root size doubled, 640.
  await a11y.check('credit-route/empty')
  // The held lines stay out until the owner's reads confirm them.
  const held = page.getByText('overdue child support', { exact: false })
  await page
    .getByRole('complementary', { name: 'Your route' })
    .getByRole('button', { name: 'Read it part by part' })
    .click()
  await expect(held).toHaveCount(withdrawn('credit-debt') ? 0 : 1)
})

test('RD4 once the reader goes stale the route shows its warning and its sources (the mixed case is in reader-fallback.test.ts)', async ({
  page,
  a11y,
}) => {
  // Every credit record carries one checked date, so the reader and the route go stale on the same day and this walk reaches E1
  // only. A stale reader inside a ready route (E2 and its sources on steps 3 and 4) is drawn by src/ui/screens/credit/reader-fallback.test.ts.
  await openQuestion(page, firstStaleDay('credit-reader'))
  await press(page, routeOf('credit-report').label)
  await expect(
    page.getByText('The steps for this route were last checked on December 6 2026.', { exact: false }),
  ).toBeVisible()
  a11y.notApplicable('proved by credit-route/stale')
})

test('CE1 and CE2 no field, no request, no storage, no address change on any credit screen, with and without work held', async ({
  page,
  a11y,
}) => {
  const requests: string[] = []
  await openQuestion(page)
  page.on('request', (request) => requests.push(request.url()))
  for (const route of LIVE) {
    await page.getByRole('button', { name: route.label, exact: true }).click()
    for (let index = 0; index < route.steps.length; index += 1) {
      await expect(page.locator(FORM_CONTROLS)).toHaveCount(0)
      expect(page.url()).toBe('http://127.0.0.1:4173/')
      expect(await page.title()).toBe(`Credit and identity route - ${name}`)
      await next(page).click()
    }
    await expect(page.locator(FORM_CONTROLS)).toHaveCount(0)
    await page.getByRole('button', { name: 'Pick a different question' }).click()
    await expect(page.locator(FORM_CONTROLS)).toHaveCount(0)
  }
  expect(requests).toEqual([])
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0])
  a11y.notApplicable('proved by credit/empty')
})

test('CE4 the question with a fictional example held draws no fictional tag over its heading', async ({
  page,
  a11y,
}) => {
  await loadDana(page)
  await expect(page.locator(FICTIONAL)).toHaveCount(0)
  await expect(page.getByText('FICTIONAL: DANA', { exact: true })).toHaveCount(0)
  await a11y.check('credit/fictional')
})

test('CE12 with Dana loaded the fictional tag is drawn once, over the sample on step 3, and nowhere else in the section', async ({
  page,
  a11y,
}) => {
  await loadDana(page)
  const route = routeOf('credit-report')
  await press(page, route.label)
  for (let index = 0; index < route.steps.length; index += 1) {
    await expect(page.getByText('FICTIONAL: DANA', { exact: true })).toHaveCount(index === 2 ? 1 : 0)
    if (index === 2) await a11y.check('credit-route/fictional')
    await next(page).click()
  }
  await expect(page.getByText('FICTIONAL: DANA', { exact: true })).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 2, name: 'That is the route.' })).toBeFocused()
})

test('CE7 the top bar at 390 wide holds five tabs with Dana loaded, each at least 44 tall, with no sideways scroll', async ({
  page,
  a11y,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await loadDana(page)
  await expect(tabs(page).getByRole('button')).toHaveText(['Enter', 'Calendar', 'Week sheet', 'Food', 'Credit and ID'])
  for (const button of await tabs(page).getByRole('button').all()) {
    expect((await button.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44)
  }
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
  a11y.notApplicable('proved by credit/empty at 320')
})

test('CE8 Clear my work leaves no credit route reachable by the browser Back', async ({ page, a11y }) => {
  await loadDana(page)
  await press(page, routeOf('credit-report').label)
  await expect(heading(page, 'See my credit report')).toBeVisible()
  await page.getByRole('button', { name: 'Clear my work', exact: true }).click()
  await press(page, 'Clear my work now')
  await expect(heading(page, 'No work is held on this page')).toBeFocused()
  await page.goBack()
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'See my credit report' })).toHaveCount(0)
  a11y.notApplicable('proved by start/empty')
})

test('CE8 a person with no work gets no leave prompt for having opened the section', async ({ page, a11y }) => {
  let prompted = false
  page.on('dialog', () => {
    prompted = true
  })
  await openRoute(page, routeOf('credit-report'))
  await page.reload()
  expect(prompted).toBe(false)
  a11y.notApplicable('proved by start/empty')
})

test('CE9 and CE10 Start: two doors side by side from 64em, food the first quiet entry, and food opens the route chooser', async ({
  page,
  a11y,
}) => {
  await openAt(page, TODAY)
  const doors = page.locator('main li').filter({ has: page.getByRole('heading', { level: 2 }) })
  await expect(doors.getByRole('button')).toHaveText(['Work on my money', 'Check my credit and identity'])
  const [first, second] = [await doors.nth(0).boundingBox(), await doors.nth(1).boundingBox()]
  expect(Math.abs((second?.y ?? 0) - (first?.y ?? 0))).toBeLessThanOrEqual(1)
  await expect(page.locator('main ul').last().getByRole('button').first()).toHaveText('Start food assistance')
  const food = page.getByRole('button', { name: 'Start food assistance', exact: true })
  expect((await food.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44)
  await expect(page.getByText('Choose an official online or paper route. No money questions are asked.')).toBeVisible()
  await expect(page.getByText('See the ways to apply')).toHaveCount(0)
  await expect(page.getByText('SAMPLE', { exact: true })).toHaveCount(1)
  await expect(page.getByText('What brings you here?')).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  const [top, below] = [await doors.nth(0).boundingBox(), await doors.nth(1).boundingBox()]
  expect(below?.y ?? 0).toBeGreaterThan((top?.y ?? 0) + (top?.height ?? 0) - 1)
  await a11y.check('start/empty')
  await food.click()
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await expect(tab(page, 'Food')).toHaveAttribute('aria-current', 'page')
})

test('QS5 and QS6 at 320 wide, and at 640 wide with 200 percent text, nothing scrolls sideways and every control is 44 by 44', async ({
  page,
  a11y,
}) => {
  const route = routeOf('credit-report')
  const measure = () =>
    page.evaluate(() => {
      const small = [...document.querySelectorAll('main a, main button, summary')]
        .filter((element) => element.getClientRects().length > 0)
        .filter((element) => {
          const box = element.getBoundingClientRect()
          return box.width < 44 || box.height < 44
        })
        .map((element) => (element.textContent ?? '').trim().slice(0, 30))
      return { overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, small }
    })
  // The question, every step of the report route (the sample on step 3 and the words on step 4 included) and its done screen.
  // The same two conditions as the accessibility fixture: 320 by 640 at normal size, and 640 by 800 with the root size doubled
  // (a 320 wide window with the root doubled is not a condition the app, Start included, is built for).
  for (const [width, height, percent] of [
    [320, 640, 100],
    [640, 800, 200],
  ] as const) {
    await page.setViewportSize({ width, height })
    await openQuestion(page)
    await page.evaluate((size) => {
      document.documentElement.style.fontSize = `${size}%`
    }, percent)
    expect(await measure(), `question at ${width} wide, ${percent} percent`).toEqual({ overflow: 0, small: [] })
    await press(page, route.label)
    for (let index = 0; index <= route.steps.length; index += 1) {
      expect(await measure(), `step ${index + 1} at ${width} wide, ${percent} percent`).toEqual({
        overflow: 0,
        small: [],
      })
      if (index < route.steps.length) await next(page).click()
    }
  }
  a11y.notApplicable('proved by credit/empty and credit-route/empty at 640 wide and 200 percent')
})
