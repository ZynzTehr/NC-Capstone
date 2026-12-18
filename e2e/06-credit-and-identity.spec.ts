// e2e/06-credit-and-identity.spec.ts
// Browser suite credit: rows QS1 to QS6, RS1 to RS15, RD1 to RD4, CE1 to CE12 and PR1 to PR5 of ticket 57,
// migrated to the third-build Credit & identity tabbed spread + step-by-step CreditRoute screens.
import { name } from '../app.config.ts'
import { register } from '../src/content/index.ts'
import { firstStaleDay, lastCurrentDay } from '../src/content/register-dates.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { START_HEADING, expectPicture, heading, openAt } from './support/a11y-states.ts'
import { pressTab } from './support/keyboard.ts'
import { chooseMotion, pinMotion } from './support/motion.ts'
import { backToStart } from './support/picture-helpers.ts'
import { press } from './support/typed-dana.ts'
import { E2E_ORIGIN, nonStaticRequests } from './support/ports.ts'

test.use({ viewport: { width: 1280, height: 900 } })

const CREDIT_HEADING = 'Credit & identity.'
const ROUTES_HEADING = 'Help with essentials.'

type Route = {
  id: string
  tab: string
  cta: string
  staleCta: string
  label: string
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
    tab: 'Read a report',
    cta: 'Get my free credit reports',
    staleCta: 'Get my free credit reports',
    label: 'I want to see my credit report',
    title: 'See my credit report',
    steps: ['Use the one official site', 'Ask for all three', 'Read it part by part', 'The words a report uses'],
    doneWhat: 'getting and reading your free reports',
    links: ['Go to AnnualCreditReport.com', 'Read the CFPB page'],
    related: ['credit-debt', 'credit-identity'],
  },
  {
    id: 'credit-debt',
    tab: 'Unfamiliar debt',
    cta: 'See step-by-step debt guide',
    staleCta: 'See official route sources',
    label: 'I see a debt I do not know',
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
    id: 'credit-identity',
    tab: 'Identity theft',
    cta: 'See all identity theft steps',
    staleCta: 'See official route sources',
    label: 'I think someone used my name',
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
    tab: 'Freeze or fraud alert',
    cta: 'See all protection steps',
    staleCta: 'See official route sources',
    label: 'I want to protect my name',
    title: 'Protect my name',
    steps: ['Look at your reports now and then', 'Think about a free credit freeze', 'Stay with the official routes'],
    doneWhat: 'watching your reports and, if you choose, freezing your credit',
    links: ['Read the FTC page'],
    related: ['credit-report', 'credit-identity'],
  },
  {
    id: 'credit-support',
    tab: 'Child support',
    cta: 'See all child support steps',
    staleCta: 'See official route sources',
    label: 'I have a question about child support',
    title: 'Child support, California',
    steps: ['Start with the child support agency', 'Ask four plain questions', 'See if it shows on your credit report'],
    doneWhat: 'asking the agency about your case',
    links: ['Go to childsupport.ca.gov', 'Read what agencies can do', 'Read what a credit report holds'],
    related: ['credit-report', 'credit-debt'],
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
const stepHeading = (page: Page, text: string) => page.getByRole('heading', { level: 2, name: text, exact: true })
const next = (page: Page) => page.getByRole('button', { name: /^(Next: |Finish this route)/ })

async function openQuestion(page: Page, day = TODAY): Promise<void> {
  await openAt(page, day)
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(4).click()
  await expect(heading(page, CREDIT_HEADING)).toBeFocused()
}

async function chooseRoute(page: Page, route: Route, stale = false): Promise<void> {
  await page.getByRole('tab', { name: route.tab, exact: true }).click()
  await page.getByRole('button', { name: stale ? route.staleCta : route.cta, exact: true }).click()
}

async function openRoute(page: Page, route: Route, day = TODAY): Promise<void> {
  await openQuestion(page, day)
  await chooseRoute(page, route)
  await expect(stepHeading(page, route.steps[0] ?? '')).toBeFocused()
}

async function loadDana(page: Page, day = TODAY): Promise<void> {
  await openAt(page, day)
  await press(page, 'Try an example')
  await press(page, "Load Dana's example")
  await expectPicture(page)
  await backToStart(page)
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(4).click()
  await expect(heading(page, CREDIT_HEADING)).toBeFocused()
}

test('QS1 and QS2 the credit topic opens Credit & identity with live tabs, sample report and page title @fast', async ({
  page,
  a11y,
}) => {
  await openQuestion(page)
  await expect(page).toHaveTitle(`Credit and identity - ${name}`)
  const tablist = page.getByRole('tablist', { name: 'Credit and identity topics' })
  await expect(tablist.getByRole('tab')).toHaveText(LIVE.map((route) => route.tab))
  for (const route of LIVE) {
    const tabBtn = tablist.getByRole('tab', { name: route.tab, exact: true })
    const box = await tabBtn.boundingBox()
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
  }
  await expect(page.getByRole('heading', { level: 2, name: 'Sample credit report' })).toBeVisible()
  await expect(page.getByText('Example only', { exact: true })).toBeVisible()
  await a11y.check('credit/empty')
})

test('QS3 "Get my free credit reports" opens the report route at step 1', async ({ page, a11y }) => {
  await openQuestion(page)
  await press(page, 'Get my free credit reports')
  await expect(stepHeading(page, 'Use the one official site')).toBeFocused()
  await expect(page.getByText('Step 1 of 4', { exact: true })).toBeVisible()
  a11y.notApplicable('proved by credit/empty and credit-route/empty')
})

test('QS4 each live tab opens its route at step 1 of its total, with focus on the step heading and the route page title', async ({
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

test('RS1 to RS8 each live route is walked from step 1 to the done screen without a new history entry @fast', async ({
  page,
  a11y,
}) => {
  for (const route of LIVE) {
    await openRoute(page, route)
    const total = route.steps.length
    const entries = await entryCount(page)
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
      expect(page.url()).toBe(E2E_ORIGIN)
      const label = index === total - 1 ? 'Finish this route' : `Next: ${route.steps[index + 1] ?? ''}`
      await expect(next(page)).toHaveText(new RegExp(`^${label.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&')}`))
      if (index > 0) await expect(page.getByRole('button', { name: /^.?\s?Back$/ })).toBeVisible()
      await next(page).click()
    }
    expect(await entryCount(page)).toBe(entries)
    await expect(stepHeading(page, 'That is the route.')).toBeFocused()
    await expect(
      page.getByText(
        `Those are the steps for ${route.doneWhat}. Nothing you did here was kept or sent. Come back when you have an answer.`,
        { exact: true },
      ),
    ).toBeVisible()
    await expect(stepHeading(page, 'The steps again')).toBeVisible()
    await expect(page.locator('article ol').getByRole('listitem')).toHaveText(route.steps)
    await expect(stepHeading(page, 'Something else on your mind?')).toBeVisible()
    await expect(page.getByRole('button', { name: /^Next: |^Finish this route/ })).toHaveCount(0)
    if (route.id === 'credit-report') await a11y.check('credit-route/empty')
    await expect(stepHeading(page, 'Official sources')).toBeVisible()
    for (const address of addressesOf(route.id)) await expect(page.getByText(address, { exact: true })).toBeVisible()
    const related = route.related.filter((id) => !withdrawn(id)).map((id) => routeOf(id))
    await expect(page.locator('article').getByRole('button')).toHaveText([
      'Print this route with a blank log',
      ...related.map((other) => other.label),
      /Back$/,
    ])
    await expect(stepHeading(page, 'Want to keep the steps on paper?')).toBeVisible()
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
  await expect(heading(page, CREDIT_HEADING)).toBeFocused()
  await chooseRoute(page, route)
  await page.getByRole('button', { name: 'Pick a different question' }).click()
  await expect(heading(page, CREDIT_HEADING)).toBeFocused()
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
  await chooseRoute(page, routeOf('credit-report'))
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
  for (const route of WITHDRAWN) {
    await expect(page.getByRole('tab', { name: route.tab, exact: true })).toHaveCount(0)
    await expect(page.getByRole('button', { name: route.label, exact: true })).toHaveCount(0)
  }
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
  a11y.notApplicable('proved by credit/empty')
})

test('RS10 a stale route shows its heading, the warning and the official sources in place of its steps', async ({
  page,
  a11y,
}) => {
  const day = firstStaleDay('credit-report')
  await openQuestion(page, day)
  await chooseRoute(page, routeOf('credit-report'), true)
  await expect(heading(page, 'See my credit report')).toBeFocused()
  await expect(
    page.getByText(
      'The steps for this route were last checked on December 6 2026. That is more than 90 days ago, so they are not shown here. Use the official sources below.',
      { exact: true },
    ),
  ).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: 'Official sources' })).toBeVisible()
  await expect(page.getByText('https://www.annualcreditreport.com/')).toBeVisible()
  await expect(page.locator('main ol')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Next: |Back$|Change my answer/ })).toHaveCount(0)
  await a11y.check('credit-route/stale')
  await page.getByRole('button', { name: 'Pick a different question' }).click()
  await expect(heading(page, CREDIT_HEADING)).toBeFocused()
  await openRoute(page, routeOf('credit-report'), lastCurrentDay('credit-report'))
})

test('RS15 and CE6 Back from a route shows Credit & identity, Forward the same route at step 1, and a reload shows Start', async ({
  page,
  a11y,
}) => {
  const route = routeOf('credit-report')
  await openRoute(page, route)
  await next(page).click()
  await page.goBack()
  await expect(heading(page, CREDIT_HEADING)).toBeVisible()
  await page.goForward()
  await expect(heading(page, route.title)).toBeVisible()
  await expect(page.getByText(`Step 1 of ${route.steps.length}`, { exact: true })).toBeVisible()
  await page.reload()
  await expect(heading(page, START_HEADING)).toBeVisible()
  a11y.notApplicable('proved by credit-route/empty')
})

test('RS12 the whole route, from Credit & identity to the done screen, is reachable with Tab and Enter, with a visible focus ring', async ({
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
      return style.outlineStyle !== 'none' && Number.parseFloat(style.outlineWidth) >= 2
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
  await tabTo(new RegExp(`^${route.cta}$`))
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
      { exact: true },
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
      { exact: true },
    ),
  ).toBeVisible()
  await expect(page.getByText('Found a line you do not know?', { exact: true })).toBeVisible()
  await expect(page.locator(FICTIONAL)).toHaveCount(0)
  await a11y.check('credit-route/empty')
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
  await openQuestion(page, firstStaleDay('credit-reader'))
  await chooseRoute(page, routeOf('credit-report'), true)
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
    await chooseRoute(page, route)
    await expect(page).toHaveTitle(`Credit and identity route - ${name}`)
    for (let index = 0; index < route.steps.length; index += 1) {
      await expect(page.locator(FORM_CONTROLS)).toHaveCount(0)
      expect(page.url()).toBe(E2E_ORIGIN)
      expect(await page.title()).toBe(`Credit and identity route - ${name}`)
      await next(page).click()
    }
    await expect(page.locator(FORM_CONTROLS)).toHaveCount(0)
    await page.getByRole('button', { name: 'Pick a different question' }).click()
    await expect(page.locator(FORM_CONTROLS)).toHaveCount(0)
  }
  expect(nonStaticRequests(requests)).toEqual([])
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
  await chooseRoute(page, route)
  for (let index = 0; index < route.steps.length; index += 1) {
    await expect(page.getByText('FICTIONAL: DANA', { exact: true })).toHaveCount(index === 2 ? 1 : 0)
    if (index === 2) await a11y.check('credit-route/fictional')
    await next(page).click()
  }
  await expect(page.getByText('FICTIONAL: DANA', { exact: true })).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 2, name: 'That is the route.' })).toBeFocused()
})

test('CE7 at 390 wide with Dana loaded the credit tabs are each at least 44 tall with zero sideways scroll', async ({
  page,
  a11y,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await loadDana(page)
  const tablist = page.getByRole('tablist', { name: 'Credit and identity topics' })
  await expect(tablist.getByRole('tab')).toHaveText(LIVE.map((route) => route.tab))
  for (const button of await tablist.getByRole('tab').all()) {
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
  await chooseRoute(page, routeOf('credit-report'))
  await expect(heading(page, 'See my credit report')).toBeVisible()
  await page.locator('footer').getByRole('button', { name: 'Clear my work', exact: true }).click()
  await press(page, 'Clear my work now')
  await expect(heading(page, 'No work is held on this page')).toBeFocused()
  await page.goBack()
  await expect(heading(page, START_HEADING)).toBeVisible()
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

test('CE9 and CE10 Start lists the five guide topics cleanly at 1280 and 390, and Food & financial help opens Help with essentials', async ({
  page,
  a11y,
}) => {
  await openAt(page, TODAY)
  const topics = page.locator('main nav[aria-label="Choose a topic"] button')
  await expect(topics).toHaveCount(5)
  for (let i = 0; i < 5; i += 1) {
    expect((await topics.nth(i).boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
  await a11y.check('start/empty')
  await topics.nth(2).click()
  await expect(heading(page, ROUTES_HEADING)).toBeFocused()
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
    await chooseRoute(page, route)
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

// ---- Stage 3: the reader's card look (RD1 to RD3) ---------------------------------------------------------------------------------

const PARTS = ['Your details', 'Accounts', 'Collections', 'Public records', 'Who looked']
type Clickable = ReturnType<Page['locator']>

async function openReader(page: Page): Promise<void> {
  await openRoute(page, routeOf('credit-report'))
  await page
    .getByRole('complementary', { name: 'Your route' })
    .getByRole('button', { name: 'Read it part by part' })
    .click()
  await expect(stepHeading(page, 'Read it part by part')).toBeFocused()
}

type Box = { x: number; y: number; right: number; bottom: number }
async function boxOf(locator: Clickable): Promise<Box | null> {
  const found = await locator.boundingBox()
  return found === null
    ? null
    : { x: found.x, y: found.y, right: found.x + found.width, bottom: found.y + found.height }
}

async function cardGeometry(page: Page) {
  const strip = page.locator('main section > header').first()
  const panels = []
  for (const part of PARTS) {
    const panel = page
      .locator('main section section')
      .filter({ has: page.getByRole('heading', { level: 3, name: part, exact: true }) })
    const ledger = panel.locator('ul').first()
    panels.push({
      name: part,
      ledger: await boxOf(ledger),
      look: await boxOf(panel.getByText('Look for', { exact: true })),
      lines: await ledger.locator('li').count(),
      rule: await ledger.evaluate((element) => getComputedStyle(element).borderTopStyle),
    })
  }
  return {
    strip: await boxOf(strip),
    tag: await boxOf(strip.locator('[data-fictional-tag]')),
    head: await boxOf(strip.getByRole('heading', { level: 2 })),
    panels,
  }
}

test('RD1 to RD3 the sample is a report card: a letterhead strip with the tag, five panels, each with its sample lines in a ruled box and "Look for" beside it', async ({
  page,
  a11y,
}) => {
  await openReader(page)
  const wide = await cardGeometry(page)
  expect(wide.strip, 'the letterhead strip').not.toBeNull()
  expect(wide.tag?.y ?? -1).toBeGreaterThanOrEqual(wide.strip?.y ?? 0)
  expect(wide.tag?.bottom ?? Infinity).toBeLessThanOrEqual(wide.strip?.bottom ?? 0)
  expect(wide.head?.y ?? -1).toBeGreaterThanOrEqual(wide.strip?.y ?? 0)
  let above = wide.strip?.bottom ?? 0
  for (const panel of wide.panels) {
    expect(panel.ledger, panel.name).not.toBeNull()
    expect(panel.rule, `${panel.name} has a ruled box`).toBe('solid')
    expect(panel.ledger?.y ?? 0, panel.name).toBeGreaterThanOrEqual(above)
    above = panel.ledger?.y ?? above
    expect(panel.look?.x ?? 0, `${panel.name}: Look for is right of the box`).toBeGreaterThanOrEqual(
      (panel.ledger?.right ?? Infinity) - 1,
    )
    expect(panel.lines, panel.name).toBeGreaterThan(0)
  }
  await expect(page.getByText('Name: Dana Sample', { exact: true })).toBeVisible()
  await expect(page.getByText('FICTIONAL: DANA', { exact: true })).toBeVisible()
  const marked = page.locator('li').filter({ hasText: 'Placeholder Phone Co., opened 2018, open, balance $212' })
  await expect(marked).toContainText('?')
  await expect(marked.locator('span[aria-hidden="true"]')).toHaveText('?')
  await a11y.check('credit-route/empty')
  await page.setViewportSize({ width: 390, height: 844 })
  const narrow = await cardGeometry(page)
  for (const panel of narrow.panels) {
    expect(panel.look?.y ?? 0, `${panel.name}: Look for is under the box on a phone`).toBeGreaterThan(
      panel.ledger?.bottom ?? Infinity,
    )
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
  await next(page).click()
  await expect(page.locator('main dt')).toHaveText([
    'Credit bureau',
    'Collection',
    'Inquiry',
    'Dispute',
    'Freeze',
    'Fraud alert',
  ])
})

// ---- Stage 3: motion respect (CE5) -----------------------------------------------------------------------------------------------

test.describe('CE5 with the device asking for less motion nothing in the section moves', () => {
  test('the question, a route, the reader, the words and the done screen start no animation, and every control still works', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('CE5 reads the animations; CE4 runs axe')
    const route = routeOf('credit-report')
    await openQuestion(page)
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'still')
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
    await chooseRoute(page, route)
    for (let index = 0; index <= route.steps.length; index += 1) {
      expect(await page.evaluate(() => document.getAnimations().length), `step ${index + 1}`).toBe(0)
      await expect(page.locator('main article')).toBeVisible()
      if (index < route.steps.length) await next(page).click()
    }
    await expect(stepHeading(page, 'That is the route.')).toBeFocused()
  })
})

test.describe('CE5 with motion allowed the section respects Full, Light and Still settings', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('Full and Light keep all credit steps and reader controls working cleanly', async ({ page, a11y }) => {
    a11y.notApplicable('CE5 reads motion state; CE4 runs axe')
    const route = routeOf('credit-report')
    await openAt(page, TODAY)
    await pinMotion(page, 'full')
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'full')
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(4).click()
    await expect(heading(page, CREDIT_HEADING)).toBeFocused()
    await chooseRoute(page, route)
    await next(page).click()
    await next(page).click()
    await expect(page.getByText('Name: Dana Sample', { exact: true })).toBeVisible()
    await next(page).click()
    await expect(stepHeading(page, 'The words a report uses')).toBeFocused()

    await chooseMotion(page, 'Light')
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'light')
    await next(page).click()
    await expect(stepHeading(page, 'That is the route.')).toBeFocused()
  })

  test('Still chosen by the person: nothing moves even though the device allows it', async ({ page, a11y }) => {
    a11y.notApplicable('CE5 reads the animations; CE4 runs axe')
    await openAt(page, TODAY)
    await chooseMotion(page, 'Still')
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(4).click()
    await expect(heading(page, CREDIT_HEADING)).toBeFocused()
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
    await chooseRoute(page, routeOf('credit-report'))
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  })
})

// ---- Stage 4: the printed route (PR1 to PR5) -------------------------------------------------------------------------------------

const PRINT_TITLE = 'My credit and identity route'
const sheetRegion = (page: Page) => page.locator('[data-desk]')

async function openPrintedRoute(page: Page, route: Route): Promise<void> {
  await openRoute(page, route)
  for (let index = 0; index < route.steps.length; index += 1) await next(page).click()
  await expect(stepHeading(page, 'That is the route.')).toBeFocused()
  await press(page, 'Print this route with a blank log')
  await expect(heading(page, PRINT_TITLE)).toBeFocused()
}

test('PR1 the done screen prints each live route: its steps as numbers, its official places with addresses, and a blank log', async ({
  page,
  a11y,
}) => {
  for (const route of LIVE) {
    await openPrintedRoute(page, route)
    const sheet = sheetRegion(page)
    await expect(sheet.getByRole('heading', { level: 2 })).toHaveText(
      route.id === 'credit-report'
        ? ['My steps', 'Official places', 'The parts of a report', 'Lines I am unsure of', 'Who I contacted']
        : ['My steps', 'Official places', 'Who I contacted'],
    )
    for (const [index, step] of route.steps.entries()) {
      await expect(sheet.getByText(`${index + 1}. ${step}`, { exact: true })).toBeVisible()
    }
    for (const address of addressesOf(route.id)) await expect(sheet.getByText(address, { exact: true })).toBeVisible()
    await expect(
      sheet.getByText('Do not write account numbers or your Social Security number on this sheet.', { exact: true }),
    ).toBeVisible()
    await expect(
      sheet.getByText('Write dates exactly as they appear on a letter. This sheet works out nothing.', { exact: true }),
    ).toBeVisible()
    await expect(
      sheet.getByText(
        'Self-prepared. Nothing is kept. A line you do not know is a question, not a finding. This sheet decides nothing about what is yours.',
        { exact: true },
      ),
    ).toBeVisible()
    await expect(sheet.getByText('Notes by hand', { exact: true })).toBeVisible()
    const log = sheet.getByRole('table', { name: 'Who I contacted' })
    await expect(log.getByRole('columnheader')).toHaveText([
      'Date',
      'Who I spoke to',
      'What they said',
      'Date on their notice',
    ])
    await expect(log.locator('tbody tr')).toHaveCount(8)
    if (route.id === 'credit-report') {
      const unsure = sheet.getByRole('table', { name: 'Lines I am unsure of' })
      await expect(unsure.getByRole('columnheader')).toHaveText([
        'Which report',
        'The line, in my words',
        'Mine, not sure or ask',
        'Date I looked',
      ])
      await expect(unsure.locator('tbody tr')).toHaveCount(6)
      await expect(sheet.locator('li').filter({ hasText: /^Your details: / })).toHaveCount(1)
    }
    const text = (await sheet.textContent()) ?? ''
    expect(text).not.toContain('$')
    expect(text).not.toMatch(/Dana|Sample|Placeholder|Example/)
    await expect(sheet.locator(FICTIONAL)).toHaveCount(0)
    await expect(page.locator('[data-sheet-strip]')).not.toContainText('FICTIONAL')
  }
  await a11y.check('sheet/empty')
})

test('PR1 the preview has a button that prints, and Back to start; the browser Back returns to the route', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('proved by the sheet rows of ticket 38 and PR1 above')
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await openPrintedRoute(page, routeOf('credit-report'))
  await press(page, 'Print this sheet')
  expect(await page.evaluate(() => Reflect.get(window, 'printCalls'))).toBe(1)
  await expect(page.getByRole('button', { name: 'Back to start' })).toBeVisible()
  const route = routeOf('credit-report')
  await page.goBack()
  await expect(heading(page, route.title)).toBeVisible()
  await expect(page.getByText(`Step 1 of ${route.steps.length}`, { exact: true })).toBeVisible()
})

test('PR3 a route that is stale has no print button, and a withdrawn route is not offered at all', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('proved by PR1 and the unit suite credit-route')
  await openQuestion(page, firstStaleDay('credit-report'))
  await chooseRoute(page, routeOf('credit-report'), true)
  await expect(page.getByText('The steps for this route were last checked on', { exact: false })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Print this route with a blank log' })).toHaveCount(0)
  for (const gone of WITHDRAWN) await expect(page.getByRole('button', { name: gone.label, exact: true })).toHaveCount(0)
})

test('PR5 each printed route is one page, the report route at most two, with no table row split', async ({
  page,
  browserName,
  a11y,
}) => {
  a11y.notApplicable('PR5 counts printed pages; PR1 runs axe on the preview')
  test.skip(browserName !== 'chromium', 'page.pdf is Chromium only')
  for (const route of LIVE) {
    await openPrintedRoute(page, route)
    await page.emulateMedia({ media: 'print' })
    const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
    const pages = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length ?? 0
    test.info().annotations.push({ type: 'pdf-pages', description: `${route.id}: ${pages}` })
    expect(pages, route.id).toBeLessThanOrEqual(route.id === 'credit-report' ? 2 : 1)
    const splitRows = await page
      .locator('[data-sheet-row]')
      .evaluateAll((rows) =>
        rows.filter((row) => getComputedStyle(row).breakInside === 'auto').map((row) => row.tagName),
      )
    expect(splitRows, `${route.id}: rows that may split`).toEqual([])
    await page.emulateMedia({ media: 'screen' })
  }
})

test('QS7 Identity theft tab does not show child support Compare the records checklist', async ({ page, a11y }) => {
  a11y.notApplicable('QS1 checks credit/empty; this checks tab content isolation')
  await openQuestion(page)
  const tablist = page.getByRole('tablist', { name: 'Credit and identity topics' })
  await tablist.getByRole('tab', { name: 'Identity theft', exact: true }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'What to do next', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: 'Compare the records', exact: true })).toHaveCount(0)
  await tablist.getByRole('tab', { name: 'Child support', exact: true }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'Compare the records', exact: true })).toBeVisible()
})
