// e2e/food-maintained.spec.ts
// Browser suite food-maintained: rows M1 to M16, at 360 by 740, with the clock fixed at 2026-12-02 unless a row says otherwise.
// Rows EU19 to EU21 of ticket 38 are the last tests: a route sheet's preview leads back to the food page it was built for.
import { mkdirSync, statSync, writeFileSync } from 'node:fs'
import { name, siteUrl } from '../app.config.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'

test.use({ viewport: { width: 360, height: 740 } })

const NEW_TAB = '(opens the official site in a new tab)'
const NOT_WORKING = 'Link not working? The official addresses are written out under Official sources on this page.'
const AFTER_PRINT = 'If nothing printed, your work is still here.'
const AGENCY = 'The agency decides eligibility and timing. This site does not.'
const SM_PLACE = 'San Mateo County, California · CalFresh'
const IN_PLACE = 'Indiana · SNAP'
const SM_TITLE = `Food assistance route: ${SM_PLACE}`

const SM_APPLY = 'https://www.smcgov.org/hsa/apply-calfresh'
const SM_VERIFY = 'https://www.smcgov.org/hsa/submit-verifications'
const SM_OFFICES = 'https://www.smcgov.org/hsa/medi-cal-hsa-regional-offices'
const SECOND_HARVEST = 'https://www.shfb.org/get-food/'
const IN_SNAP = 'https://www.in.gov/fssa/dfr/snap-food-assistance/'
const IN_FORMS = 'https://www.in.gov/fssa/dfr/forms-documents-and-tools/forms'
const EMERGENCY = 'https://www.usa.gov/emergency-food-assistance'
const DIRECTORY = 'https://www.usa.gov/state-social-services'

const APPLY_TEXT = `Apply on the official website ${NEW_TAB}`
const FORMS_TEXT = `Open the official forms index ${NEW_TAB}`

const HANDOFF = [
  'Each link opens the official site in a new tab. Nothing you typed here is sent with it.',
  'Opening a link is not filing. You review, answer and submit on the official site yourself.',
  'The official site may ask for an account, contact details or identity questions. Those are its own rules.',
]
const STALE_WARNING =
  'The steps for this place were last checked on November 25 2026. That is more than 30 days ago, so they are not shown here. Use the official sources below.'
const LIMITS =
  'This card is not an official form. Submitted does not mean accepted. The agency decides eligibility and timing.'
const CHECK_ROWS = [
  'The location, and how I will get there',
  'The days and hours it is open, and any holiday closures',
  'Who can use it, and how to get in',
  'What I need to bring or show, if anything',
]
const CHECK_LIMITS =
  'Public food services are separate from this site. No stock, appointment, delivery or acceptance is guaranteed.'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const entryState = (page: Page) => page.evaluate(() => history.state as unknown)
const sheetOf = (page: Page) => page.locator('[data-sheet-strip]').locator('..')

async function stubPrint(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
}

async function pressTab(page: Page): Promise<void> {
  // WebKit on macOS moves plain Tab between form fields only. Alt+Tab reaches buttons and links.
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab')
}

/** Each button above the sheet sits on a line of its own, below the one before it, in a narrow and a wide window. */
async function expectOwnLines(page: Page): Promise<void> {
  const size = page.viewportSize()
  for (const viewport of [
    { width: 320, height: 640 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(viewport)
    const boxes = await page
      .locator('main')
      .getByRole('button')
      .evaluateAll((elements) =>
        elements.map((element) => {
          const { top, bottom } = element.getBoundingClientRect()
          return { top, bottom }
        }),
      )
    expect(boxes.length).toBeGreaterThanOrEqual(3)
    for (const [index, box] of boxes.entries()) {
      const next = boxes[index + 1]
      if (next !== undefined) expect(next.top).toBeGreaterThanOrEqual(box.bottom)
    }
  }
  if (size !== null) await page.setViewportSize(size)
}

async function tabTo(page: Page, label: string): Promise<void> {
  for (let step = 0; step < 60; step += 1) {
    await pressTab(page)
    const text = await page.evaluate(() => (document.activeElement?.textContent ?? '').trim())
    if (text === label) return
  }
  throw new Error(`Tab never reached ${label}`)
}

async function openStart(page: Page, day = '2026-12-02'): Promise<void> {
  await page.clock.setFixedTime(new Date(`${day}T12:00:00`))
  await stubPrint(page)
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

async function openChooser(page: Page, day = '2026-12-02'): Promise<void> {
  await openStart(page, day)
  await tabTo(page, 'Start food assistance')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
}

async function openFood(page: Page, place: string, day = '2026-12-02'): Promise<void> {
  await openChooser(page, day)
  await tabTo(page, place)
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
}

/** Every outside link in main, as text, href and the line that follows it. */
async function checkLinks(page: Page, expected: [string, string][]): Promise<void> {
  const links = page.locator('main a')
  await expect(links).toHaveCount(expected.length)
  for (const [index, [text, address]] of expected.entries()) {
    const link = links.nth(index)
    await expect(link).toHaveText(text)
    await expect(link).toHaveAttribute('href', address)
    await expect(link).toHaveAttribute('target', '_blank')
    expect(((await link.getAttribute('rel')) ?? '').split(/\s+/).toSorted()).toEqual(['noopener', 'noreferrer'])
    await expect(link).toHaveAttribute('referrerpolicy', 'no-referrer')
    await expect(link.locator('xpath=following-sibling::*[1]')).toHaveText(NOT_WORKING)
  }
}

async function expectSourceIndex(page: Page, entries: [string, string][]): Promise<void> {
  const sources = page.locator('main').locator('h2', { hasText: 'Official sources' }).locator('..')
  await expect(sources.locator('li')).toHaveCount(entries.length)
  for (const [label, address] of entries) {
    await expect(sources).toContainText(label)
    await expect(sources).toContainText(address)
  }
  await expect(sources.getByRole('link')).toHaveCount(0)
}

const SM_SOURCES: [string, string][] = [
  ['San Mateo County: ways to apply for CalFresh', SM_APPLY],
  ['San Mateo County: ways to send verifications', SM_VERIFY],
  ['San Mateo County: regional offices', SM_OFFICES],
  ['Second Harvest: get food', SECOND_HARVEST],
]

async function seeHandoff(page: Page, address: string, text: string): Promise<void> {
  const stateBefore = await entryState(page)
  const seen: { url: string; method: string; headers: Record<string, string> }[] = []
  const pending: Promise<void>[] = []
  page.context().on('request', (request) => {
    if (request.url() !== address) return
    pending.push(
      request.allHeaders().then((headers) => {
        seen.push({ url: request.url(), method: request.method(), headers })
      }),
    )
  })
  const opened = page.context().waitForEvent('page')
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
  await expect(heading(page, 'Start food assistance')).toBeVisible()
  expect(await entryState(page)).toEqual(stateBefore)
  const stored = await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)
  expect(stored).toBe(0)
}

test('M1 the chooser lists three places', async ({ page, a11y }) => {
  await openChooser(page)
  await expect(page.locator('main button')).toHaveText([SM_PLACE, IN_PLACE, 'Somewhere else', 'Back to start'])
  await expect(page.getByText('Reviewed application navigation')).toHaveCount(2)
  await expect(
    page.getByText(
      'Official online, paper and other verified channels. Eligibility and follow-up remain with the agency.',
    ),
  ).toBeVisible()
  await expect(
    page.getByText('Official portal, printable form and local DFR office route. Check the agency for your next step.'),
  ).toBeVisible()
  await a11y.check('routes/filled')
})

test('M2 the San Mateo screen', async ({ page, a11y }) => {
  await openChooser(page)
  const before = await page.evaluate(() => history.length)
  await tabTo(page, SM_PLACE)
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  expect(await page.evaluate(() => history.length)).toBe(before + 1)
  const main = page.locator('main')
  await expect(main.getByText(SM_PLACE, { exact: true })).toBeVisible()
  await expect(main.getByText('Reviewed application navigation', { exact: true })).toBeVisible()
  await expect(main.getByText('Official sources checked November 25 2026.')).toBeVisible()
  await expect(main.getByText('You can start here without entering any money.')).toBeVisible()
  for (const line of [
    'San Mateo County lists these ways to apply for CalFresh: online, by mail, by phone, by fax and in person.',
    "The county's page has the current details for each one. This site does not copy phone numbers, addresses or hours.",
    'These steps are for San Mateo County only. Do not use them for another county.',
    ...HANDOFF,
    "The county's page links to BenefitsCal, the official website for applying online.",
    'No answer is not a denial, a new application, a later deadline or money received.',
    'Bring copies and keep your originals.',
    'Second Harvest runs a public locator for groceries or prepared meals.',
    AGENCY,
  ]) {
    await expect(main.getByText(line, { exact: true })).toBeVisible()
  }
  await expect(main.locator('h2')).toHaveText([
    'Apply on the official website',
    'Paper and other ways to apply',
    'If the county asks for proof',
    'Before a trip',
    'Food needed before benefits arrive',
    'Official sources',
  ])
  await expect(main.locator('li > p:first-child')).toHaveText(['By mail', 'By phone', 'By fax', 'In person'])
  const proof = main.locator('h2', { hasText: 'If the county asks for proof' }).locator('..')
  await expect(proof.locator('p').filter({ hasNotText: NOT_WORKING })).toHaveCount(7)
  await expect(proof.getByRole('link')).toHaveCount(2)
  const trip = main.locator('h2', { hasText: 'Before a trip' }).locator('..')
  await expect(trip.locator('li')).toHaveCount(3)
  await expect(main.getByRole('link', { name: APPLY_TEXT })).toBeVisible()
  await expect(main.getByRole('link', { name: `Open the Second Harvest food locator ${NEW_TAB}` })).toBeVisible()
  await expect(main.locator('button')).toHaveText([
    'Print this route card',
    'Print the food checklist',
    'Choose a different place',
  ])
  await expectSourceIndex(page, SM_SOURCES)
  await a11y.check('food/outside-link')
})

test('M3 every San Mateo outside link is safe and has the line beneath it', async ({ page, a11y }) => {
  a11y.notApplicable('M3 repeats the screen that M2 checks')
  await openFood(page, SM_PLACE)
  await checkLinks(page, [
    [APPLY_TEXT, SM_APPLY],
    [`Open the county page for applying by mail ${NEW_TAB}`, SM_APPLY],
    [`Open the county page for applying by phone ${NEW_TAB}`, SM_APPLY],
    [`Open the county page for applying by fax ${NEW_TAB}`, SM_APPLY],
    [`Open the county page for applying in person ${NEW_TAB}`, SM_APPLY],
    [`San Mateo County: ways to send verifications ${NEW_TAB}`, SM_VERIFY],
    [`San Mateo County: regional offices ${NEW_TAB}`, SM_OFFICES],
    [`Open the Second Harvest food locator ${NEW_TAB}`, SECOND_HARVEST],
  ])
})

test('M4 Enter on the apply link opens one GET with no referrer', async ({ page, a11y }) => {
  a11y.notApplicable('M4 repeats the screen that M2 checks')
  await openFood(page, SM_PLACE)
  await seeHandoff(page, SM_APPLY, APPLY_TEXT)
})

test('M5 the Indiana screen', async ({ page, a11y }) => {
  await openFood(page, IN_PLACE)
  const main = page.locator('main')
  await expect(main.getByText(IN_PLACE, { exact: true })).toBeVisible()
  await expect(
    main.getByText("Indiana's official SNAP page links to its Benefits Portal and to local DFR offices.", {
      exact: false,
    }),
  ).toBeVisible()
  await expect(
    main.getByText('This site has not reviewed how Indiana takes proof back. Ask the agency about that.'),
  ).toBeVisible()
  await expect(main.locator('h2')).toHaveText([
    'Apply on the official website',
    'Paper and other ways to apply',
    'Before a trip',
    'Food needed before benefits arrive',
    'Official sources',
  ])
  await expect(main.locator('li > p:first-child')).toHaveText(['Printable application', 'A local DFR office'])
  await checkLinks(page, [
    [APPLY_TEXT, IN_SNAP],
    [FORMS_TEXT, IN_FORMS],
    [`Open Indiana's SNAP page for local offices ${NEW_TAB}`, IN_SNAP],
    [`Open USAGov emergency food help ${NEW_TAB}`, EMERGENCY],
  ])
  await expectSourceIndex(page, [
    ['Indiana: SNAP food assistance, official page', IN_SNAP],
    ['Indiana: official forms index', IN_FORMS],
    ['USAGov: emergency food help', EMERGENCY],
  ])
  await a11y.check('food/outside-link')
})

test('M6 the Indiana screen has no proof block and nothing of San Mateo', async ({ page, a11y }) => {
  a11y.notApplicable('M6 repeats the screen that M5 checks')
  await openFood(page, IN_PLACE)
  await expect(page.getByRole('heading', { level: 2, name: 'If the county asks for proof' })).toHaveCount(0)
  const text = (await page.locator('main').textContent()) ?? ''
  for (const absent of ['San Mateo', 'CalFresh', 'BenefitsCal', 'Second Harvest', 'envelope', 'fax']) {
    expect(text).not.toContain(absent)
  }
})

test('M7 Somewhere else has the print buttons and nothing of San Mateo', async ({ page, a11y }) => {
  await openFood(page, 'Somewhere else')
  const main = page.locator('main')
  await expect(main.locator('button')).toHaveText([
    'Print this route card',
    'Print the food checklist',
    'Choose a different place',
  ])
  await expect(main.getByRole('link', { name: `Open the official state agency directory ${NEW_TAB}` })).toHaveAttribute(
    'href',
    DIRECTORY,
  )
  const text = (await main.textContent()) ?? ''
  for (const absent of ['San Mateo', 'CalFresh', 'BenefitsCal', 'Second Harvest']) expect(text).not.toContain(absent)
  await a11y.check('food/outside-link')
})

test('M8 Enter on the Indiana forms link opens one GET with no referrer', async ({ page, a11y }) => {
  a11y.notApplicable('M8 repeats the screen that M5 checks')
  await openFood(page, IN_PLACE)
  await seeHandoff(page, IN_FORMS, FORMS_TEXT)
})

async function openSheet(page: Page, place: string, button: string, title: string): Promise<void> {
  await openFood(page, place)
  await tabTo(page, button)
  await page.keyboard.press('Enter')
  await expect(heading(page, title)).toBeFocused()
}

async function writePdf(page: Page, browserName: string, file: string): Promise<void> {
  if (browserName !== 'chromium') return
  const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
  mkdirSync('artifacts/pdf', { recursive: true })
  writeFileSync(`artifacts/pdf/${file}`, pdf)
  expect(statSync(`artifacts/pdf/${file}`).size).toBeGreaterThan(0)
  const pages = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length ?? 0
  test.info().annotations.push({ type: 'pdf-pages', description: `${file}: ${pages}` })
}

async function expectSheetText(page: Page, parts: string[]): Promise<void> {
  const text = ((await sheetOf(page).textContent()) ?? '').replaceAll(/\s+/g, ' ')
  let from = 0
  for (const part of parts) {
    const at = text.indexOf(part, from)
    expect(at, `"${part}" should follow the earlier parts`).toBeGreaterThanOrEqual(0)
    from = at + part.length
  }
}

const SM_CARD = [
  SM_TITLE,
  'Reviewed application navigation',
  'Official sources checked November 25 2026.',
  'Ways to apply',
  'Online',
  'By mail',
  'By phone',
  'By fax',
  'In person',
  'If the county asks for proof',
  'Before a trip',
  'Food needed before benefits arrive',
  'Official sources',
  SM_APPLY,
  'My notes',
  'The way I chose:',
  'What I did, and when:',
  LIMITS,
]

test('M9 the San Mateo route card previews and prints', async ({ page, browserName, a11y }) => {
  await openSheet(page, SM_PLACE, 'Print this route card', SM_TITLE)
  expect(page.url()).toBe('http://127.0.0.1:4173/')
  await expectSheetText(page, SM_CARD)
  for (const address of [SM_APPLY, SM_VERIFY, SM_OFFICES, SECOND_HARVEST]) {
    await expect(sheetOf(page)).toContainText(address)
  }
  const footer = page.locator('[data-sheet-footer]')
  await expect(footer).toContainText(siteUrl)
  await expect(footer).toContainText('Print date: 2026-12-02')
  await expect(footer).toContainText('Versions: san-mateo v1')
  await expect(footer).toContainText('Self-prepared and user-reported')
  await expect(page.getByRole('button', { name: 'Copy by hand instead' })).toHaveCount(0)
  await page.emulateMedia({ media: 'print' })
  await expectSheetText(page, SM_CARD)
  await page.emulateMedia({ media: 'screen' })
  await writePdf(page, browserName, 'route-card-san-mateo.pdf')
  await a11y.check('sheet/filled')
})

test('M10 Print calls print once and Back returns to the food screen', async ({ page, a11y }) => {
  a11y.notApplicable('M10 repeats the preview that M9 checks')
  await openSheet(page, SM_PLACE, 'Print this route card', SM_TITLE)
  await expect(page.getByRole('status')).toHaveText('')
  await page.getByRole('button', { name: 'Print this sheet' }).click()
  expect(await page.evaluate(() => Number(Reflect.get(window, 'printCalls')))).toBe(1)
  await expect(page.getByRole('status')).toHaveText(AFTER_PRINT)
  await page.goBack()
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await expect(page.locator('main').getByText(SM_PLACE, { exact: true })).toBeVisible()
})

test('M11 the Indiana and Somewhere else route cards', async ({ page, browserName, a11y }) => {
  a11y.notApplicable('M11 repeats the preview that M9 checks')
  await openSheet(page, IN_PLACE, 'Print this route card', 'Food assistance route: Indiana · SNAP')
  await expectSheetText(page, [
    'Food assistance route: Indiana · SNAP',
    'Online',
    IN_SNAP,
    'Printable application',
    IN_FORMS,
    'A local DFR office',
    'Before a trip',
    'Food needed before benefits arrive',
    'Official sources',
    'My notes',
  ])
  const indiana = (await sheetOf(page).textContent()) ?? ''
  for (const absent of ['If the county asks for proof', 'envelope', 'fax', 'San Mateo'])
    expect(indiana).not.toContain(absent)
  await writePdf(page, browserName, 'route-card-indiana.pdf')
  await openSheet(page, 'Somewhere else', 'Print this route card', 'Food assistance route: Somewhere else')
  await expectSheetText(page, [
    'Official starting point only',
    "Find my state's agency",
    DIRECTORY,
    'Food needed before benefits arrive',
    EMERGENCY,
    'My notes',
  ])
  expect((await sheetOf(page).textContent()) ?? '').not.toContain('Before a trip')
  await writePdf(page, browserName, 'route-card-somewhere-else.pdf')
})

test('M12 the food checklist for San Mateo and for Indiana', async ({ page, browserName, a11y }) => {
  a11y.notApplicable('M12 repeats the preview that M9 checks')
  for (const [place, address, file] of [
    [SM_PLACE, SECOND_HARVEST, 'food-checklist-san-mateo.pdf'],
    [IN_PLACE, EMERGENCY, 'food-checklist-indiana.pdf'],
    ['Somewhere else', EMERGENCY, 'food-checklist-somewhere-else.pdf'],
  ] as const) {
    await openSheet(page, place, 'Print the food checklist', 'Before I go for food: checklist')
    await expectSheetText(page, [
      'Before I go for food: checklist',
      place.split(' · ')[0] ?? '',
      'Official sources checked November 25 2026.',
      address,
      'Check each of these before you travel. Write what you find.',
      ...CHECK_ROWS,
      'What I found',
      CHECK_LIMITS,
    ])
    await expect(sheetOf(page).locator('li')).toHaveCount(4)
    expect(((await sheetOf(page).textContent()) ?? '').includes('Second Harvest')).toBe(place === SM_PLACE)
    await writePdf(page, browserName, file)
  }
})

test('M13 a stale San Mateo screen keeps only the sources and the route card', async ({ page, a11y }) => {
  await openChooser(page, '2026-12-26')
  await expect(page.getByRole('button', { name: SM_PLACE })).toBeVisible()
  await tabTo(page, SM_PLACE)
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  const main = page.locator('main')
  await expect(main.getByText(STALE_WARNING)).toBeVisible()
  await expect(main.locator('h2')).toHaveText(['Official sources'])
  await expectSourceIndex(page, SM_SOURCES)
  await expect(main.locator('a')).toHaveCount(0)
  await expect(main.getByRole('button', { name: 'Print the food checklist' })).toHaveCount(0)
  await expect(main.getByRole('button', { name: 'Print this route card' })).toBeVisible()
  await a11y.check('food/stale')
  await tabTo(page, 'Print this route card')
  await page.keyboard.press('Enter')
  await expect(heading(page, SM_TITLE)).toBeFocused()
  await expectSheetText(page, [
    SM_TITLE,
    STALE_WARNING,
    'Official sources',
    SM_APPLY,
    SM_VERIFY,
    SM_OFFICES,
    SECOND_HARVEST,
    'My notes',
  ])
  const text = (await sheetOf(page).textContent()) ?? ''
  for (const absent of ['Ways to apply', 'By mail', 'By fax']) expect(text).not.toContain(absent)
})

test('M14 on day 30 the San Mateo screen shows no warning', async ({ page, a11y }) => {
  a11y.notApplicable('M14 repeats the screen that M2 checks')
  await openFood(page, SM_PLACE, '2026-12-25')
  await expect(page.getByText(/more than 30 days ago/)).toHaveCount(0)
  await expect(page.locator('main').getByRole('link', { name: APPLY_TEXT })).toBeVisible()
})

test('M15 no food screen offers a worksheet', async ({ page, a11y }) => {
  a11y.notApplicable('M15 repeats screens that M2, M5 and M7 check')
  for (const place of [SM_PLACE, IN_PLACE, 'Somewhere else']) {
    await openFood(page, place)
    await expect(page.locator('main').getByText(/worksheet/i)).toHaveCount(0)
    await expect(page.locator('main').getByRole('button', { name: /worksheet/i })).toHaveCount(0)
  }
})

test('M16 Back after choosing another place shows the place the holder has', async ({ page, a11y }) => {
  a11y.notApplicable('M16 repeats screens that M1 and M5 check')
  await openFood(page, SM_PLACE)
  await tabTo(page, 'Choose a different place')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await tabTo(page, IN_PLACE)
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await expect(page.locator('main').getByText(IN_PLACE, { exact: true })).toBeVisible()
  await page.goBack()
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await page.goBack()
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await expect(page.locator('main').getByText(IN_PLACE, { exact: true })).toBeVisible()
  await expect(page.locator('main').getByText(SM_PLACE, { exact: true })).toHaveCount(0)
})

test('M17 a checklist button pressed after the route went stale lands on Start', async ({ page, a11y }) => {
  a11y.notApplicable('M17 repeats screens that M2 and M13 check')
  await openFood(page, SM_PLACE, '2026-12-25')
  await page.clock.setFixedTime(new Date('2026-12-26T12:00:00'))
  await tabTo(page, 'Print the food checklist')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  await expect(page.getByRole('heading', { level: 1, name: /something went wrong/i })).toHaveCount(0)
})

test('M18 Back to a copy entry whose sheet has nothing to copy lands on Start', async ({ page, a11y }) => {
  a11y.notApplicable('M18 repeats screens that P8 and M9 check')
  await openStart(page)
  await page.getByRole('button', { name: 'Print a blank week sheet' }).click()
  await expect(heading(page, 'Blank week sheet')).toBeFocused()
  await page.getByRole('button', { name: 'Copy by hand instead' }).click()
  await expect(heading(page, 'Copy by hand')).toBeFocused()
  await page.getByRole('button', { name: 'Back to the sheet' }).click()
  await page.getByRole('button', { name: 'Back to start' }).click()
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  await tabTo(page, 'Start food assistance')
  await page.keyboard.press('Enter')
  await tabTo(page, SM_PLACE)
  await page.keyboard.press('Enter')
  await tabTo(page, 'Print this route card')
  await page.keyboard.press('Enter')
  await expect(heading(page, SM_TITLE)).toBeFocused()
  for (let step = 0; step < 5; step += 1) await page.goBack()
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  await expect(page.getByRole('heading', { level: 1, name: /something went wrong/i })).toHaveCount(0)
})

test('M19 neighbouring foot actions do not touch', async ({ page, a11y }) => {
  a11y.notApplicable('M19 repeats Start, which S1 checks')
  await openStart(page)
  const boxes = await page.locator('footer button').evaluateAll((elements) =>
    elements.map((element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect()
      return { left, right, top, bottom }
    }),
  )
  expect(boxes.length).toBeGreaterThanOrEqual(2)
  for (const [index, box] of boxes.entries()) {
    const next = boxes[index + 1]
    if (next === undefined) continue
    const apart = next.left - box.right >= 8 || box.left - next.right >= 8
    const otherLine = next.top >= box.bottom || box.top >= next.bottom
    expect(apart || otherLine).toBe(true)
  }
})

test('EU19 a route card preview leads back to its own food page', async ({ page, a11y }) => {
  await openSheet(page, SM_PLACE, 'Print this route card', SM_TITLE)
  await expect(page.locator('main').getByRole('button')).toHaveText([
    'Print this sheet',
    'Back to food assistance',
    'Back to start',
  ])
  await expectOwnLines(page)
  await a11y.check('sheet/filled')
  await page.getByRole('button', { name: 'Print this sheet', exact: true }).focus()
  for (const label of ['Back to food assistance', 'Back to start']) {
    await pressTab(page)
    await expect(page.getByRole('button', { name: label, exact: true })).toBeFocused()
  }
  await page.getByRole('button', { name: 'Back to food assistance', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await expect(page).toHaveTitle(`Start food assistance - ${name}`)
  await expect(page.locator('main').getByText(SM_PLACE, { exact: true })).toBeVisible()
  await page.goBack()
  await expect(heading(page, SM_TITLE)).toBeFocused()
  await expect(page.getByRole('button', { name: 'Back to food assistance', exact: true })).toBeVisible()
})

test('EU20 a food checklist preview leads back to its own food page', async ({ page, a11y }) => {
  a11y.notApplicable('EU20 repeats the preview that EU19 checks')
  await openSheet(page, IN_PLACE, 'Print the food checklist', 'Before I go for food: checklist')
  await expect(page.locator('main').getByRole('button')).toHaveText([
    'Print this sheet',
    'Back to food assistance',
    'Back to start',
  ])
  await page.getByRole('button', { name: 'Back to food assistance', exact: true }).click()
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await expect(page.locator('main').getByText(IN_PLACE, { exact: true })).toBeVisible()
})

test('EU21 the way back opens the place the sheet was built for, not a place opened after it', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('EU21 repeats the preview that EU19 checks')
  await openSheet(page, SM_PLACE, 'Print this route card', SM_TITLE)
  await page.getByRole('button', { name: 'Back to start', exact: true }).click()
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  await tabTo(page, 'Start food assistance')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await tabTo(page, IN_PLACE)
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await expect(page.locator('main').getByText(IN_PLACE, { exact: true })).toBeVisible()
  await page.goBack()
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await page.goBack()
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  await page.goBack()
  await expect(heading(page, SM_TITLE)).toBeFocused()
  await page.getByRole('button', { name: 'Back to food assistance', exact: true }).click()
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await expect(page.locator('main').getByText(SM_PLACE, { exact: true })).toBeVisible()
  await expect(page.locator('main').getByText(IN_PLACE, { exact: true })).toHaveCount(0)
})
