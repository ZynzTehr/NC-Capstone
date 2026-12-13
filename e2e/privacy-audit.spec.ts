// e2e/privacy-audit.spec.ts
// Browser suite privacy-audit: ticket 31. The seeded journey over every built screen with the model hosts blocked and
// counted, then the leave rules and the other rows of the audit. Run by `vp run check` against the built export, and by
// `vp run audit:live` against the live address, which is why a test here reads only the page.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { expect, test } from './accessibility-fixture.ts'
import { seedFormsIn, type Page } from './privacy-guard.ts'
import { seeds } from './seeds.ts'
import { SCREEN_IDS } from '../src/ui/shell/screen-ids.ts'
import { californiaRecord as california } from '../src/packages/content/records/california.ts'
import { register } from '../src/packages/content/register.ts'
import { watchAudit, type Audit } from './support/audit-watch.ts'
import { MODEL_HOSTS } from './support/model-hosts.ts'
import { seededJourney } from './support/seeded-journey.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import { ENTER_HEADING, expectPicture, START_HEADING } from './support/a11y-states.ts'
import { openEnter as openFromStart } from './support/open-enter.ts'
import { openCardBill } from './support/typed-card-bill.ts'
import { amountIn, ensureCheck, press } from './support/typed-dana.ts'

const FIXED_CLOCK = new Date('2026-12-01T12:00:00')
const RELOAD_LINE = 'We keep your plan in this tab unless you choose to save an encrypted copy on your own device.'
const CLEAR_REACH =
  'Printed copies, pages waiting in a printer queue, downloads, browser history and any encrypted copy you chose to save on your own device are separate from this tab. Clearing this tab does not remove them.'
const BEFORE_LINK = 'Before I open this link: print or copy my work. This page can lose it while I am away.'
const CA_APPLY = california.links.find((link) => link.id === 'benefitscal')?.url ?? ''
// The browser writes an address that is a bare origin with a closing slash, so a request to it is read as `href`.
const CA_APPLY_HREF = new URL(CA_APPLY).href
const CA_PLACE = 'California · CalFresh'
const CA_ZIP = '94401'
const target = process.env['PRIVACY_AUDIT_URL'] === undefined ? 'export' : 'live'

/** Screens of the closed list whose tickets are deferred: none left once ticket 20 builds card-guide and bank. */
const DEFERRED_SCREENS: string[] = []

type Field = ReturnType<Page['locator']>

test.beforeEach(async ({ page, a11y }) => {
  a11y.notApplicable('the accessibility suite and privacy-guard check these states')
  await page.clock.setFixedTime(FIXED_CLOCK)
  await page.addInitScript(() => {
    window.print = () => undefined
  })
})

const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name })
const foot = (page: Page) => page.locator('footer')

/** Every amount and text value this file types goes through here, so a value that is not a seed is named. */
async function typeSeed(field: Field, value: string): Promise<void> {
  expect(
    seeds.some((seed) => seed.typed === value),
    `${value} is not the typed form of a seed in e2e/seeds.ts`,
  ).toBe(true)
  await field.fill(value)
}

async function openEnter(page: Page): Promise<void> {
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  await openFromStart(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
}

async function typeCashAndCard(page: Page): Promise<void> {
  await ensureCheck(page, 'chk-cash')
  await typeSeed(amountIn(page, 'Cash'), '731.19')
  await ensureCheck(page, 'chk-card')
  await typeSeed(amountIn(page, 'Money on my release card'), '268.43')
  await page.getByRole('radio', { name: 'Available', exact: true }).check()
}

async function review(page: Page): Promise<void> {
  await press(page, 'See my spending plan')
  await expectPicture(page)
}

/** The text a person or a screen reader meets: the text of the page, the `aria-label` and `title` of every element and the
 *  title of the document. With `boxes`, the value of every box too. With `skipCard`, the live tally aside is left out. */
async function pageText(page: Page, options: { boxes: boolean; skipCard: boolean }): Promise<string> {
  return page.evaluate((chosen) => {
    const root = document.body.cloneNode(true)
    if (!(root instanceof HTMLElement)) return ''
    if (chosen.skipCard) {
      root.querySelector('aside[aria-label="Live available money tally"]')?.remove()
    }
    const attributes = [...root.querySelectorAll('[aria-label], [title]')].flatMap((element) => [
      element.getAttribute('aria-label') ?? '',
      element.getAttribute('title') ?? '',
    ])
    const values = chosen.boxes
      ? [...document.querySelectorAll('input, textarea, select')].map((element) =>
          element instanceof HTMLInputElement ||
          element instanceof HTMLTextAreaElement ||
          element instanceof HTMLSelectElement
            ? element.value
            : '',
        )
      : []
    return [root.textContent ?? '', ...attributes, ...values, document.title].join('\n')
  }, options)
}

const seedsIn = (text: string): string[] => seeds.filter((seed) => text.includes(seed.typed)).map((seed) => seed.typed)

/** The typed value of each seed that the text of the page, its attributes, its boxes or its title holds, in file order. */
const seedsOnPage = async (page: Page): Promise<string[]> =>
  seedsIn(await pageText(page, { boxes: true, skipCard: false }))

/** The same, without the boxes, so a value typed into a box does not count. */
const seedsInText = async (page: Page, skipCard = false): Promise<string[]> =>
  seedsIn(await pageText(page, { boxes: false, skipCard }))

async function browserIdentity(page: Page): Promise<string> {
  return page.evaluate(() => {
    const brandsOf = JSON.stringify(Reflect.get(Object(Reflect.get(navigator, 'userAgentData')), 'brands') ?? [])
    return JSON.stringify({
      userAgent: navigator.userAgent,
      appVersion: navigator.appVersion,
      language: navigator.language,
      languages: navigator.languages,
      brands: brandsOf,
    })
  })
}

/** Presses an outside link and returns what the one request and the new tab showed. */
async function handoff(page: Page, address: string) {
  const context = page.context()
  const seen: { url: string; method: string; referer: string | undefined }[] = []
  const pending: Promise<void>[] = []
  context.on('request', (request) => {
    if (request.url().split('?')[0] !== new URL(address).href.split('?')[0]) return
    pending.push(
      request.allHeaders().then((headers) => {
        seen.push({ url: request.url(), method: request.method(), referer: headers['referer'] })
      }),
    )
  })
  const opened = context.waitForEvent('page')
  await page.locator('main').locator(`a[href="${address}"]`).first().click()
  const popup = await opened
  await expect.poll(() => seen.length).toBeGreaterThan(0)
  await Promise.all(pending)
  const opener = await popup.evaluate(() => window.opener as unknown)
  await popup.close()
  await page.bringToFront()
  return { seen, opener }
}

async function writeEvidence(page: Page, audit: Audit, browserName: string, origin: string): Promise<void> {
  mkdirSync('artifacts/privacy-audit', { recursive: true })
  const record = {
    target,
    browser: browserName,
    origin,
    buildCommit: await page.locator('meta[name="build-commit"]').getAttribute('content'),
    time: new Date().toISOString(),
    screens: audit.screens,
    typed: [...new Set(audit.typed)].toSorted(),
    requestCount: audit.requests.length,
    requests: audit.requests,
    modelHostAttempts: audit.attempts,
  }
  writeFileSync(`artifacts/privacy-audit/${target}-${browserName}.json`, JSON.stringify(record, null, 2))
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

/** The pagehide and the restoring pageshow of a page that is shown again from the browser's stored copy. */
const leaveAndReturn = (page: Page) =>
  page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })

/** Start, the food chooser, California, the ZIP box typed, and the card it shows. */
async function openCaliforniaWithZip(page: Page): Promise<void> {
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await expect(heading(page, 'Help with essentials.')).toBeFocused()
  await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
  await press(page, CA_PLACE)
  await expect(heading(page, 'Start food assistance.')).toBeFocused()
  await typeSeed(page.getByLabel('ZIP code', { exact: true }), CA_ZIP)
  await press(page, 'Show the ways to apply')
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County', exact: true })).toBeVisible()
}

/** Every place a typed ZIP could be, read from the page. Each value is text, so one search covers it. */
async function placesOfTheZip(page: Page): Promise<Record<string, string>> {
  return page.evaluate(async () => {
    let databases = '[]'
    if ('databases' in indexedDB) databases = JSON.stringify(await indexedDB.databases())
    return {
      href: location.href,
      state: JSON.stringify(history.state),
      title: document.title,
      cookie: document.cookie,
      local: JSON.stringify(Object.entries(localStorage)),
      session: JSON.stringify(Object.entries(sessionStorage)),
      databases,
    }
  })
}

test('K1 the model hosts are the eight of the ticket, in order', () => {
  expect([...MODEL_HOSTS]).toEqual([
    'api.openai.com',
    'api.anthropic.com',
    'generativelanguage.googleapis.com',
    'api.mistral.ai',
    'api.cohere.com',
    'api.groq.com',
    'openrouter.ai',
    'api-inference.huggingface.co',
  ])
})

test('U1 a browser build number holds no seed form, and one that does would be seen', async ({ page }) => {
  await page.goto('/')
  expect(seedFormsIn(await browserIdentity(page))).toEqual([])
  expect(seedFormsIn('Chrome/147.0.11361.5').length).toBeGreaterThan(0)
})

test('W1 a typed value that is not a seed is named, and every seed is untyped', async ({ page }) => {
  const audit = await watchAudit(page)
  await openEnter(page)
  await ensureCheck(page, 'chk-cash')
  await amountIn(page, 'Cash').fill('12345')
  await expect.poll(() => audit.unknownTyped(), { timeout: 5_000 }).toEqual(['12345'])
  expect(audit.untypedSeeds()).toHaveLength(seeds.length)
})

test('W2 a run that opens only Enter names every other screen as missing', async ({ page }) => {
  const audit = await watchAudit(page)
  await openEnter(page)
  await expect
    .poll(() => audit.missingScreens(), { timeout: 5_000 })
    .toEqual(SCREEN_IDS.filter((id) => id !== 'start' && id !== 'enter'))
})

test('J7 a seed typed into a money box shows an error and no message holds it', async ({ page, guard }) => {
  const audit = await watchAudit(page)
  await openEnter(page)
  await ensureCheck(page, 'chk-cash')
  await typeSeed(amountIn(page, 'Cash'), 'SEED-LABEL-KQ7')
  await press(page, 'See my spending plan')
  await expect(page.getByText(/^\d+ things? to fix\. Nothing is kept yet\.$/)).toBeVisible()
  expect(await seedsInText(page, true)).toEqual([])
  expect(await guard.problems()).toEqual([])
  expect(audit.attempts).toEqual([])
})

const incomeAmount = (page: Page) =>
  page
    .getByRole('group', { name: 'Pay from a job', exact: true })
    .getByRole('group', { name: 'Amount', exact: true })
    .getByLabel('Amount in dollars')

/** Start, the guided start, and a seed typed into its income step, three steps from the first. */
async function typeGuidedIncome(page: Page): Promise<void> {
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  await press(page, 'Where do I start?')
  await press(page, 'Walk through step by step')
  await expect(heading(page, 'A few questions first')).toBeFocused()
  for (let step = 1; step < 5; step += 1) await press(page, 'Next')
  await expect(page.getByRole('button', { name: 'Pay from a job', exact: true })).toBeFocused()
  // The income step arrives with Pay from a job open.
  await expect(page.getByRole('button', { name: 'Pay from a job', exact: true })).toHaveAttribute(
    'aria-expanded',
    'true',
  )
  await typeSeed(incomeAmount(page), '412.77')
}
/** The guided start opened again, with the income step shown: its box is empty, and no seed is on the page. */
async function expectEmptyGuided(page: Page): Promise<void> {
  await press(page, 'Where do I start?')
  await press(page, 'Walk through step by step')
  await expect(heading(page, 'A few questions first')).toBeFocused()
  for (let step = 1; step < 5; step += 1) await press(page, 'Next')
  await expect(page.getByRole('button', { name: 'Pay from a job', exact: true })).toHaveAccessibleName('Pay from a job')
  // The income step arrives with Pay from a job open.
  await expect(page.getByRole('button', { name: 'Pay from a job', exact: true })).toHaveAttribute(
    'aria-expanded',
    'true',
  )
  await expect(incomeAmount(page)).toHaveValue('')
  expect(await seedsOnPage(page)).toEqual([])
}

test.describe('the leave rules and the draft slot', () => {
  test('D1 unreviewed typing survives Back and Forward', async ({ page }) => {
    await openEnter(page)
    await typeCashAndCard(page)
    await page.goBack()
    await expect(heading(page, START_HEADING)).toBeVisible()
    await page.goForward()
    await expect(heading(page, ENTER_HEADING)).toBeVisible()
    await expect(amountIn(page, 'Cash')).toHaveValue('731.19')
    await expect(amountIn(page, 'Money on my release card')).toHaveValue('268.43')
    await expect(page.getByRole('radio', { name: 'Available', exact: true })).toBeChecked()
  })

  test('D2 a reload does not ask about an unreviewed draft and does ask about reviewed work', async ({ page }) => {
    const dialogs: string[] = []
    page.on('dialog', (dialog) => {
      dialogs.push(dialog.type())
      void dialog.accept()
    })
    await openEnter(page)
    await typeCashAndCard(page)
    await page.reload()
    await expect(heading(page, START_HEADING)).toBeVisible()
    expect(dialogs).toEqual([])
    await openFromStart(page)
    await expect(heading(page, ENTER_HEADING)).toBeFocused()
    await ensureCheck(page, 'chk-cash')
    await expect(amountIn(page, 'Cash')).toHaveValue('')
    await typeCashAndCard(page)
    await review(page)
    await page.reload()
    await expect(heading(page, START_HEADING)).toBeVisible()
    expect(dialogs).toEqual(['beforeunload'])
  })

  test('D3 pagehide and a restoring pageshow drop the session and the draft', async ({ page }) => {
    await openEnter(page)
    await typeCashAndCard(page)
    await review(page)
    await press(page, 'Update my plan')
    await page.getByRole('button', { name: /^Balances, costs & dates/ }).click()
    await expect(heading(page, ENTER_HEADING)).toBeFocused()
    await ensureCheck(page, 'chk-cash')
    await typeSeed(amountIn(page, 'Cash'), '417.07')
    await leaveAndReturn(page)
    await expect(heading(page, START_HEADING)).toBeFocused()
    await expect(page.getByRole('button', { name: /^See my spending plan/ })).toHaveCount(0)
    expect(await seedsOnPage(page)).toEqual([])
    await openFromStart(page)
    await expect(heading(page, ENTER_HEADING)).toBeFocused()
    await ensureCheck(page, 'chk-cash')
    await ensureCheck(page, 'chk-card')
    await expect(amountIn(page, 'Cash')).toHaveValue('')
    await expect(amountIn(page, 'Money on my release card')).toHaveValue('')
  })

  test('D7 an accepted Clear my work drops the guided answers', async ({ page }) => {
    await typeGuidedIncome(page)
    // The answers are held while the person skips to Enter and builds a session there, so Clear my work has them to drop.
    for (let step = 5; step > 1; step -= 1) await press(page, 'Back')
    await press(page, 'Skip the questions and enter my money')
    await expect(heading(page, ENTER_HEADING)).toBeFocused()
    await ensureCheck(page, 'chk-cash')
    await typeSeed(amountIn(page, 'Cash'), '731.19')
    await review(page)
    await foot(page).getByRole('button', { name: 'Clear my work', exact: true }).click()
    await press(page, 'Clear my work now')
    await expect(heading(page, 'No work is held on this page')).toBeFocused()
    expect(await seedsOnPage(page)).toEqual([])
    await press(page, 'Back to start')
    await expectEmptyGuided(page)
  })

  test('D8 pagehide and a restoring pageshow drop the guided answers', async ({ page }) => {
    await typeGuidedIncome(page)
    await leaveAndReturn(page)
    await expect(heading(page, START_HEADING)).toBeFocused()
    expect(await seedsOnPage(page)).toEqual([])
    await expectEmptyGuided(page)
  })

  test('D4 an accepted Clear my work drops the draft', async ({ page }) => {
    await openEnter(page)
    await typeCashAndCard(page)
    await review(page)
    await press(page, 'Update my plan')
    await page.getByRole('button', { name: /^Balances, costs & dates/ }).click()
    await ensureCheck(page, 'chk-cash')
    await typeSeed(amountIn(page, 'Cash'), '417.07')
    await foot(page).getByRole('button', { name: 'Clear my work', exact: true }).click()
    await press(page, 'Clear my work now')
    await expect(heading(page, 'No work is held on this page')).toBeFocused()
    expect(await seedsOnPage(page)).toEqual([])
    await press(page, 'Back to start')
    await openFromStart(page)
    await expect(heading(page, ENTER_HEADING)).toBeFocused()
    await ensureCheck(page, 'chk-cash')
    await ensureCheck(page, 'chk-card')
    await expect(amountIn(page, 'Cash')).toHaveValue('')
    await expect(amountIn(page, 'Money on my release card')).toHaveValue('')
  })

  // D5 is deferred with ticket 20: the screen `Check release-card terms` and its field `My question for my card company`
  // do not exist. D5b proves the same leave rule for the one other holder of typed lines that is built, Continue my work.
  test('D5b typed lines on Continue my work are dropped by the same leave rule', async ({ page }) => {
    await page.goto('/')
    await expect(heading(page, START_HEADING)).toBeVisible()
    await press(page, 'Open a saved plan')
    await expect(heading(page, 'Continue my work')).toBeFocused()
    await typeSeed(amountIn(page, 'Line 4: Cash'), '905.31')
    await leaveAndReturn(page)
    await expect(heading(page, START_HEADING)).toBeFocused()
    expect(await seedsOnPage(page)).toEqual([])
    await press(page, 'Open a saved plan')
    await expect(heading(page, 'Continue my work')).toBeFocused()
    await expect(amountIn(page, 'Line 4: Cash')).toHaveValue('')
  })
})

test.describe('more holders of typed text', () => {
  test('D6 a typed note on Record what happened is dropped by the same leave rule', async ({ page }) => {
    await openEnter(page)
    await typeCashAndCard(page)
    await review(page)
    await press(page, 'Record what happened')
    await expect(heading(page, 'Record what happened')).toBeFocused()
    const choose = (legend: string, label: string) =>
      page
        .getByRole('radiogroup', { name: legend, exact: true })
        .getByRole('radio', { name: label, exact: true })
        .check()
    await choose('What is this about?', 'Applying for help from an agency')
    await choose('Which place?', 'Somewhere else')
    await choose('How did I do it?', "Find my state's agency")
    await typeSeed(page.getByLabel('Note (optional)', { exact: true }), 'SEED-NOTE-W9')
    expect(await seedsOnPage(page)).toEqual(['SEED-NOTE-W9'])
    await leaveAndReturn(page)
    await expect(heading(page, START_HEADING)).toBeFocused()
    expect(await seedsOnPage(page)).toEqual([])
  })

  test('D7 a typed ZIP code is dropped by the same leave rule', async ({ page }) => {
    await page.goto('/')
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
    await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
    await press(page, CA_PLACE)
    await expect(heading(page, 'Start food assistance.')).toBeFocused()
    await typeSeed(page.getByLabel('ZIP code', { exact: true }), CA_ZIP)
    expect(await seedsOnPage(page)).toEqual([CA_ZIP])
    await leaveAndReturn(page)
    await expect(heading(page, START_HEADING)).toBeFocused()
    expect(await seedsOnPage(page)).toEqual([])
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
    await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
    await press(page, CA_PLACE)
    await expect(page.getByLabel('ZIP code', { exact: true })).toHaveValue('')
  })
})

test('W3 a write that is undone within one tick is still seen', async ({ page }) => {
  const audit = await watchAudit(page)
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  await page.evaluate(async () => {
    const kept = document.title
    document.title = '731.19'
    document.title = kept
    sessionStorage.setItem('k', '731.19')
    sessionStorage.removeItem('k')
    localStorage.setItem('k', '731.19')
    localStorage.removeItem('k')
    document.cookie = 'k=731.19'
    document.cookie = 'k=; Max-Age=0'
    window.name = '731.19'
    window.name = ''
    await new Promise<void>((done) => {
      const request = indexedDB.open('731.19')
      request.addEventListener('success', () => {
        request.result.close()
        indexedDB.deleteDatabase('731.19').addEventListener('success', () => done())
      })
      request.addEventListener('error', () => done())
    })
    await caches.open('731.19')
    await caches.delete('731.19')
  })
  for (const surface of ['title', 'storage', 'cookie', 'window.name', 'indexedDB', 'cache']) {
    await expect
      .poll(() => audit.writes.some((write) => write.startsWith(`${surface}: `) && write.includes('731.19')), {
        message: `${surface} write seen`,
        timeout: 5_000,
      })
      .toBe(true)
  }
  expect(seedFormsIn(audit.writes.join('\n')).length).toBeGreaterThan(0)
})

test.describe('a typed ZIP code', () => {
  test('ZS1 is in no address, state, title, cookie, storage, message or request', async ({ page, guard }) => {
    const audit = await watchAudit(page)
    const messages: string[] = []
    page.on('console', (message) => messages.push(message.text()))
    await page.goto('/')
    await expect(heading(page, START_HEADING)).toBeVisible()
    await openCaliforniaWithZip(page)
    const places = await placesOfTheZip(page)
    expect(places['href']).toBe(new URL(page.url()).origin + '/')
    for (const [name, value] of Object.entries(places)) expect(value, name).not.toContain(CA_ZIP)
    expect(places['local']).toBe('[]')
    expect(places['session']).toBe('[]')
    expect(messages.join('\n')).not.toContain(CA_ZIP)
    for (const request of audit.requests) {
      expect(request.url, request.url).not.toContain(CA_ZIP)
      expect(new URL(request.url).search, request.url).toBe('')
    }
    expect(await guard.problems()).toEqual([])
  })

  test('ZS2 is on no sheet, no copy text and no PDF of the county card', async ({ page, browserName }) => {
    await page.goto('/')
    await openCaliforniaWithZip(page)
    await press(page, 'Print this route card')
    await expect(heading(page, 'Food assistance route: San Mateo County, California · CalFresh')).toBeFocused()
    expect((await page.locator('main').textContent()) ?? '').not.toContain(CA_ZIP)
    expect((await page.locator('[data-sheet-strip]').locator('..').textContent()) ?? '').not.toContain(CA_ZIP)
    // The county card has no copy-by-hand text: a route sheet has no section that is copied by hand.
    await expect(page.getByRole('button', { name: 'Copy by hand instead', exact: true })).toHaveCount(0)
    if (browserName === 'chromium') {
      const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
      const text = squash(pdfPageTexts(pdf).join(' '))
      expect(text.length).toBeGreaterThan(0)
      expect(text).not.toContain(CA_ZIP)
    }
  })

  test('ZS3 is gone after Clear my work, and it arms no leave-page prompt', async ({ page, guard }) => {
    const dialogs: string[] = []
    page.on('dialog', (dialog) => {
      dialogs.push(dialog.type())
      void dialog.accept()
    })
    await page.goto('/')
    await expect(heading(page, START_HEADING)).toBeVisible()
    await openCaliforniaWithZip(page)
    await page.reload()
    await expect(heading(page, START_HEADING)).toBeVisible()
    expect(dialogs).toEqual([])
    await openFromStart(page)
    await typeCashAndCard(page)
    await review(page)
    await press(page, 'All topics')
    await openCaliforniaWithZip(page)
    await foot(page).getByRole('button', { name: 'Clear my work', exact: true }).click()
    await press(page, 'Clear my work now')
    await expect(heading(page, 'No work is held on this page')).toBeFocused()
    await press(page, 'Back to start')
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
    await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
    await press(page, CA_PLACE)
    await expect(page.getByLabel('ZIP code', { exact: true })).toHaveValue('')
    const places = await placesOfTheZip(page)
    for (const [name, value] of Object.entries(places)) expect(value, name).not.toContain(CA_ZIP)
    expect(await guard.problems()).toEqual([])
  })

  test('ZS4 is in no record of the register', () => {
    // The page body is not searched for the ZIP, because a county's own text may hold five digits that equal it.
    // No record holds it, so a hit anywhere else is the typed ZIP.
    expect(JSON.stringify(register).includes(CA_ZIP)).toBe(false)
    expect(JSON.stringify(california).includes(CA_ZIP)).toBe(false)
  })
})

test('J1 the seeded journey over every built screen, then the steps that leave and reload', async ({
  page,
  guard,
  baseURL,
  browserName,
}) => {
  test.setTimeout(180_000)
  const audit = await watchAudit(page)
  const dialogs: string[] = []
  page.on('dialog', (dialog) => {
    dialogs.push(dialog.type())
    void dialog.accept()
  })
  const origin = `${new URL(baseURL ?? 'http://127.0.0.1:4173').origin}/`

  await seededJourney(page, guard, { check: async () => undefined }, origin)

  await guard.step('the journey left work in memory', async () => {
    await expect(foot(page).getByRole('button', { name: 'Clear my work', exact: true })).toBeVisible()
  })

  await guard.step('clear the work', async () => {
    await foot(page).getByRole('button', { name: 'Clear my work', exact: true }).click()
    await expect(heading(page, 'Clear my work')).toBeFocused()
    await press(page, 'Clear my work now')
    await expect(heading(page, 'No work is held on this page')).toBeFocused()
    await expect(page.getByText(CLEAR_REACH)).toBeVisible()
    expect(await seedsOnPage(page)).toEqual([])
    await expect(foot(page).getByRole('button', { name: 'Clear my work', exact: true })).toHaveCount(0)
    await press(page, 'Back to start')
    await expect(heading(page, START_HEADING)).toBeFocused()
    // Visit examples cleanly while empty so the screen is audited and holds no seeds.
    await press(page, 'Try an example')
    await expect(heading(page, 'Try a fictional example')).toBeFocused()
    expect(await seedsOnPage(page)).toEqual([])
    await press(page, 'Back to start')
    await expect(heading(page, START_HEADING)).toBeFocused()
    // Card bill, release-card guide, and Continue open empty after Clear.
    await openCardBill(page)
    expect(await seedsOnPage(page)).toEqual([])
    await press(page, 'All topics')
    await expect(heading(page, START_HEADING)).toBeFocused()
    await page.locator('main nav[aria-label="Choose a topic"] button').first().click()
    expect(await seedsOnPage(page)).toEqual([])
    await page.locator('main summary', { hasText: 'Questions to ask & printable sheet' }).click()
    await expect(page.getByLabel('My question for my card company', { exact: true })).toHaveValue(
      'How can I get my entire remaining balance without issuer fees?',
    )
    await press(page, 'All topics')
    await expect(heading(page, START_HEADING)).toBeFocused()
    await press(page, 'Open a saved plan')
    await expect(heading(page, 'Continue my work')).toBeFocused()
    expect(await seedsOnPage(page)).toEqual([])
    await press(page, 'Back to start')
    await expect(heading(page, START_HEADING)).toBeFocused()
  })

  await guard.step('open About and limits', async () => {
    await foot(page).getByRole('button', { name: 'About and limits', exact: true }).click()
    await expect(page.getByRole('dialog', { name: 'About and limits', exact: true })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog', { name: 'About and limits', exact: true })).toBeHidden()
    await expect(heading(page, START_HEADING)).toBeVisible()
  })

  await guard.step('type seeded work again', async () => {
    await openEnter(page)
    await typeCashAndCard(page)
    await review(page)
  })

  await guard.step('an unexpected error keeps the session', async () => {
    await armTitleThrow(page)
    await press(page, 'Update from today')
    await expect(heading(page, 'Sorry, this screen hit a snag')).toBeFocused()
    await expect(page.getByText('Your work is still in this tab.')).toBeVisible()
    expect(seedFormsIn(await page.title())).toEqual([])
    await press(page, 'Go back to Start')
    await expect(heading(page, START_HEADING)).toBeFocused()
    await expect(page.getByRole('button', { name: /^See my spending plan/ })).toBeVisible()
  })

  await guard.step('Try an example blocks replacement while work is held', async () => {
    await press(page, 'Try an example')
    await expect(heading(page, 'Try a fictional example')).toBeFocused()
    await expect(
      page.getByText('Loading an example replaces the work on this page. Clear my work first.'),
    ).toBeVisible()
    expect(await seedsOnPage(page)).toEqual([])
    await press(page, 'Back to start')
    await expect(heading(page, START_HEADING)).toBeFocused()
  })

  await guard.step('the credit section, with work held, holds and sends nothing', async () => {
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(4).click()
    await expect(heading(page, 'Credit & identity.')).toBeFocused()
    await press(page, 'Get my free credit reports')
    await expect(page.getByRole('heading', { level: 2, name: 'Use the one official site', exact: true })).toBeFocused()
    expect(await seedsOnPage(page)).toEqual([])
    expect(page.url()).toBe(origin)
    await page.getByRole('button', { name: /Change my answer$/ }).click()
    await expect(heading(page, 'Credit & identity.')).toBeFocused()
    await press(page, 'All topics')
    await expect(heading(page, START_HEADING)).toBeFocused()
  })

  let handed: Awaited<ReturnType<typeof handoff>> | undefined
  await guard.step('open an outside link from seeded work', async () => {
    await openCaliforniaWithZip(page)
    const link = page.locator('main').locator(`a[href="${CA_APPLY}"]`).first()
    await expect(link.locator('xpath=preceding-sibling::p[1]')).toHaveText(BEFORE_LINK)
    await expect(link.locator('xpath=preceding-sibling::button[1]')).toHaveText('Print or copy my work first')
    await expect(link).toHaveAttribute('target', '_blank')
    expect(((await link.getAttribute('rel')) ?? '').split(/\s+/).toSorted()).toEqual(['noopener', 'noreferrer'])
    handed = await handoff(page, CA_APPLY)
    await expect(heading(page, 'Start food assistance.')).toBeVisible()
  })
  expect(handed?.seen).toHaveLength(1)
  expect(handed?.seen[0]?.url).toBe(CA_APPLY_HREF)
  expect(handed?.seen[0]?.method).toBe('GET')
  expect(handed?.seen[0]?.referer).toBeUndefined()
  expect(handed?.opener).toBeNull()

  await guard.step('no record was made', async () => {
    await press(page, 'Record what happened')
    await expect(heading(page, 'Record what happened')).toBeFocused()
    await expect(page.getByText('None yet.', { exact: true })).toBeVisible()
  })

  const before = dialogs.length
  await guard.step('reload with work in memory', async () => {
    await page.reload()
    await expect(heading(page, START_HEADING)).toBeVisible()
    await expect(page.getByText(RELOAD_LINE)).toBeVisible()
    await expect(page.getByRole('button', { name: /^See my spending plan/ })).toHaveCount(0)
    expect(page.url()).toBe(origin)
    const state = await page.evaluate(() => history.state as unknown)
    expect(state).toEqual({ app: true, screen: 'start', load: expect.stringMatching(/^[0-9a-f]{16}$/) })
    await openFromStart(page)
    await expect(heading(page, ENTER_HEADING)).toBeFocused()
    await ensureCheck(page, 'chk-cash')
    await expect(amountIn(page, 'Cash')).toHaveValue('')
    expect(await seedsOnPage(page)).toEqual([])
  })
  expect(dialogs.slice(before)).toEqual(['beforeunload'])

  expect(await guard.problems()).toEqual([])
  expect(audit.attempts, 'a model host was reached').toEqual([])
  expect(
    audit.missingScreens(),
    'a screen of the closed list was never visited. Only the deferred ones may be missing',
  ).toEqual(DEFERRED_SCREENS)
  expect(seedFormsIn(audit.writes.join('\n')), 'a seed in a write to a title, storage, cookie or name').toEqual([])
  expect(audit.unknownTyped(), 'a typed value that is not a seed').toEqual([])
  expect(audit.untypedSeeds(), 'a seed that was never typed').toEqual([])
  for (const request of audit.requests) {
    expect(request.method, request.url).toBe('GET')
    const address = new URL(request.url)
    if (address.origin === new URL(origin).origin) expect(address.search, request.url).toBe('')
  }
  expect(
    audit.requests.filter((request) => new URL(request.url).origin !== new URL(origin).origin),
    'J4: the only request outside the site',
  ).toEqual([{ method: 'GET', url: CA_APPLY_HREF }])

  await writeEvidence(page, audit, browserName, origin)
  const written: unknown = JSON.parse(readFileSync(`artifacts/privacy-audit/${target}-${browserName}.json`, 'utf8'))
  expect(Object.keys(Object(written))).toEqual([
    'target',
    'browser',
    'origin',
    'buildCommit',
    'time',
    'screens',
    'typed',
    'requestCount',
    'requests',
    'modelHostAttempts',
  ])
  expect(Reflect.get(Object(written), 'screens')).toEqual(audit.screens)
  expect(audit.screens).toHaveLength(SCREEN_IDS.length - DEFERRED_SCREENS.length)
  expect(Reflect.get(Object(written), 'modelHostAttempts')).toEqual([])
  const listed: unknown = Reflect.get(Object(written), 'requests')
  expect(Reflect.get(Object(written), 'requestCount')).toBe(Array.isArray(listed) ? listed.length : -1)
})

test.describe('the opening page in privacy-audit and audit:live (PS-06)', () => {
  test.use({ landing: true, reducedMotion: 'no-preference' })

  test('L1 the opening page loads cleanly under the privacy guard with zero off-origin requests, then enters Start', async ({
    page,
    guard,
    baseURL,
  }) => {
    const audit = await watchAudit(page)
    const siteOrigin = new URL(baseURL ?? 'http://127.0.0.1:4173').origin
    await page.goto('/')
    await expect(page.locator('[data-landing-open]')).toBeVisible()
    await expect(page.locator('[data-act="1"]')).toBeVisible()
    await expect(page.locator('[data-landing-open] > [data-landing-chrome] button').first()).toBeVisible()
    expect(audit.attempts).toEqual([])
    expect(audit.requests.filter((req) => new URL(req.url).origin !== siteOrigin)).toEqual([])
    await page.locator('[data-landing-open] > [data-landing-chrome] button').first().click()
    await expect(heading(page, START_HEADING)).toBeVisible()
    expect(await guard.problems()).toEqual([])
  })
})
