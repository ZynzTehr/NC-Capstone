// e2e/card-guide.spec.ts
// Browser suite card-guide: rows B1 to B15 and B17 to B20 of ticket 20.
import { mkdirSync, statSync, writeFileSync } from 'node:fs'
import { name } from '../app.config.ts'
import { longDate } from '../src/packages/content/dates.ts'
import { register } from '../src/packages/content/register.ts'
import { checkedDate, firstStaleDay, lastCurrentDay } from '../src/packages/content/register-dates.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { openEnter } from './support/open-enter.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import { registerAddresses } from './support/register-addresses.ts'
import { amountIn, press } from './support/typed-dana.ts'

test.use({ viewport: { width: 360, height: 740 } })

const ORIGIN = 'http://127.0.0.1:4173/'
const HEX16 = /^[0-9a-f]{16}$/
const DEFAULT_QUESTION = 'How can I get my entire remaining balance without issuer fees?'
const CUSTOM_QUESTION = 'What can I get back, and how soon?'
const LINK_NOT_WORKING = 'Link not working? The official addresses are written out under Official sources on this page.'
const BEFORE_LINK = 'Before I open this link: print or copy my work. This page can lose it while I am away.'
const STALE_GUIDE = `The questions on this page were last checked on ${longDate(checkedDate('card-guide'))}. That is more than 30 days ago. The official pages may have changed.`
const STALE_EXAMPLE_JPY8 = `The terms in this example were last checked on ${longDate(checkedDate('jpy8'))}. That is more than 30 days ago, so they are not shown here. Use the official source below.`
const STALE_EXAMPLE_RP = `The terms in this example were last checked on ${longDate(checkedDate('release-pay'))}. That is more than 30 days ago, so they are not shown here. Use the official source below.`

const urlOf = (recordId: string, linkId: string): string => {
  const rec = register.find((candidate) => candidate.id === recordId)
  if (rec === undefined || !('links' in rec)) throw new Error(`missing record ${recordId}`)
  const found = rec.links.find((link) => link.id === linkId)
  if (found === undefined) throw new Error(`missing link ${recordId}/${linkId}`)
  return found.url
}

const URL_AGREEMENTS = urlOf('card-guide', 'agreements')
const URL_CFPB = urlOf('card-guide', 'cfpb-checklist')
const URL_BANK_ON = urlOf('card-guide', 'bank-on')
const URL_JPY8 = urlOf('jpy8', 'jpy8-agreement')
const URL_RELEASE_PAY = urlOf('release-pay', 'release-pay-site')

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const questionField = (page: Page) => page.getByLabel('My question for my card company', { exact: true })

async function stubPrint(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
}

const printCalls = (page: Page) => page.evaluate(() => Number(Reflect.get(window, 'printCalls')))

async function openStart(page: Page, day = '2026-12-02'): Promise<void> {
  await page.clock.setFixedTime(new Date(`${day}T12:00:00`))
  await stubPrint(page)
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

async function openGuide(page: Page, day = '2026-12-02'): Promise<void> {
  await openStart(page, day)
  await press(page, 'Check release-card terms')
  await expect(heading(page, 'Get my remaining balance')).toBeFocused()
}

async function pressTab(page: Page): Promise<void> {
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab')
}

async function writePdf(page: Page, path: string): Promise<{ count: number; texts: string[] } | null> {
  if (page.context().browser()?.browserType().name() !== 'chromium') return null
  const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
  mkdirSync('artifacts/card-guide', { recursive: true })
  writeFileSync(path, pdf)
  expect(statSync(path).size).toBeGreaterThan(0)
  const count = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length ?? 0
  test.info().annotations.push({ type: 'pdf-pages', description: `${path}: ${count}` })
  return { count, texts: pdfPageTexts(pdf).map(squash) }
}

function expectInOrder(text: string, fragments: readonly string[]): void {
  let cursor = 0
  for (const fragment of fragments) {
    const found = text.indexOf(fragment, cursor)
    expect(found, `expected fragment in order: ${fragment}`).toBeGreaterThanOrEqual(cursor)
    cursor = found + fragment.length
  }
}

async function readLinks(page: Page) {
  return page.locator('main a').evaluateAll((anchors) =>
    anchors.map((anchor) => ({
      href: anchor.getAttribute('href'),
      target: anchor.getAttribute('target'),
      rel: anchor.getAttribute('rel'),
      referrerPolicy: anchor.getAttribute('referrerpolicy'),
      text: (anchor.textContent ?? '').trim(),
      nextText: (anchor.nextElementSibling?.textContent ?? '').trim(),
    })),
  )
}

async function tabStopsFromHeading(page: Page, count: number): Promise<string[]> {
  const stops: string[] = []
  for (let index = 0; index < count; index += 1) {
    await pressTab(page)
    const info = await page.evaluate(() => {
      const active = document.activeElement
      if (!(active instanceof HTMLElement)) return { label: '', outline: '' }
      const style = getComputedStyle(active)
      const label =
        active instanceof HTMLTextAreaElement
          ? (document.querySelector(`label[for="${active.id}"]`)?.textContent ?? '').trim()
          : (active.getAttribute('aria-label') ?? active.textContent ?? '').trim()
      return { label, outline: `${style.outlineWidth} ${style.outlineStyle}` }
    })
    expect(info.outline, `focus ring on ${info.label}`).toBe('3px solid')
    stops.push(info.label)
  }
  return stops
}

test('B1 Start shows Check release-card terms and opens Get my remaining balance', async ({ page, a11y }) => {
  await openStart(page)
  await expect(page.locator('main button')).toHaveText([
    'Work on my money',
    'Check my credit and identity',
    'Start food assistance',
    'Ask about a card bill',
    'Continue my work',
    'Check release-card terms',
    'Try a fictional example',
    'Print a blank week sheet',
    'Sign up',
  ])
  await press(page, 'Check release-card terms')
  await expect(heading(page, 'Get my remaining balance')).toBeFocused()
  await expect(page).toHaveTitle(`Get my remaining balance - ${name}`)
  expect(page.url()).toBe(ORIGIN)
  expect(await page.evaluate(() => history.state as unknown)).toEqual({
    app: true,
    screen: 'card-guide',
    load: expect.stringMatching(HEX16),
  })
  await a11y.check('card-guide/empty')
})

test('B2 the text of main on the balance screen appears in order', async ({ page, a11y }) => {
  a11y.notApplicable('B2 checks text order on card-guide/empty, which B1 checks')
  await openGuide(page)
  const text = await page.locator('main').innerText()
  expectInOrder(text, [
    `Official sources checked ${longDate(checkedDate('card-guide'))}.`,
    'Use this page to ask your card company how to get the money left on a release card.',
    'It opens no account, closes no card and starts no transfer.',
    'Your own agreement decides what applies. A state or brand name does not.',
    'Find my terms',
    'My question for my card company',
    'You can change the wording. It prints as you write it. Do not type your name, a card number or an ID number.',
    'Ask which of these apply',
    'Which online, phone, mail, check, transfer or cash options apply to my card?',
    'What conditions apply before I use the card?',
    'What ID or address do they need from me?',
    'When does the money become usable?',
    'What third-party, travel or check-cashing costs could I face?',
    'Before you travel for a teller withdrawal, confirm that the branch accepts it, what it charges and what limits it sets.',
    'The name of the bank that issued a card does not show that you can walk in and get cash.',
    'To read an agreement for yourself, start with this directory.',
    'Two examples, with their sources',
    'These are two examples only. They do not say which terms your card has.',
    'No place or brand name picks an example for you. Check your own agreement first.',
    'Example: JPY8',
    'Example: Release Pay',
    'A pending check is not money I can use',
    'A pending request, a transfer on its way or a check you cannot use yet adds no cash to what you can use today.',
    'A balance return is not income. Count the money only after it has really arrived and you have entered your balances again.',
    'After a card is frozen or closed, or after you ask for the balance back, check that the old card still works before you rely on it.',
    'This page does not recommend one order for taking money out. It does not promise a fee waiver.',
  ])
})

test('B3 the question field attributes, default value, and 12-line cap', async ({ page, a11y }) => {
  a11y.notApplicable('B3 checks textarea attributes on card-guide/empty, which B1 checks')
  await openGuide(page)
  const field = questionField(page)
  await expect(page.locator('main').getByRole('textbox')).toHaveCount(1)
  await expect(field).toHaveValue(DEFAULT_QUESTION)
  await expect(field).toHaveAttribute('maxlength', '200')
  await expect(field).toHaveAttribute('autocomplete', 'off')
  await expect(field).toHaveAttribute('spellcheck', 'false')
  await expect(field).not.toHaveAttribute('required', /.*/)
  await expect(field).toHaveAccessibleDescription(
    'You can change the wording. It prints as you write it. Do not type your name, a card number or an ID number.',
  )
  const thirteenLines = Array.from({ length: 13 }, (_, index) => `L${index + 1}`).join('\n')
  await field.fill(thirteenLines)
  const expectedTwelve = Array.from({ length: 12 }, (_, index) => `L${index + 1}`).join('\n')
  await expect(field).toHaveValue(expectedTwelve)
})

test('B4 the two examples, outside links, Link not working lines, and source index', async ({ page, a11y }) => {
  await openGuide(page)
  const allowed = new Set(registerAddresses())
  const text = await page.locator('main').innerText()
  for (const snippet of [
    'Issuer named in the source: JPay',
    'Scope: A California-labeled card agreement.',
    'Agreement: JPY8. Version and date not recorded here.',
    `Checked: ${longDate(checkedDate('jpy8'))}`,
    'Before first use: declining the agreement',
    'After cancellation: the remaining balance',
    'Teller withdrawals',
    'Is this the agreement that came with my card?',
    'Issuer named in the source: Release Pay',
    'Scope: The Release Pay public website. This site has not matched it to any facility or state.',
    'Agreement: Not named in the source this site uses.',
    'How to ask for the balance',
    'How long is it from my request until the money is usable?',
  ]) {
    expect(text).toContain(snippet)
  }
  const links = await readLinks(page)
  expect(links.map((entry) => entry.href)).toEqual([URL_AGREEMENTS, URL_JPY8, URL_RELEASE_PAY])
  for (const entry of links) {
    expect(allowed.has(entry.href ?? ''), entry.href ?? '').toBe(true)
    expect(entry.target).toBe('_blank')
    expect(entry.rel).toBe('noopener noreferrer')
    expect(entry.referrerPolicy).toBe('no-referrer')
    expect(entry.text.endsWith('(opens the official site in a new tab)'), entry.text).toBe(true)
    expect(entry.nextText).toBe(LINK_NOT_WORKING)
  }
  await expect(page.getByText(LINK_NOT_WORKING, { exact: true })).toHaveCount(3)
  const sources = page.locator('main section').filter({ has: page.getByRole('heading', { name: 'Official sources' }) })
  await expect(sources).toContainText(URL_AGREEMENTS)
  await expect(sources).toContainText(URL_JPY8)
  await expect(sources).toContainText(URL_RELEASE_PAY)
  await a11y.check('card-guide/outside-link')
})

test('B5 Tab stops from heading at 360 and 1280 with focus rings and no sideways scroll', async ({ page, a11y }) => {
  a11y.notApplicable('B5 checks keyboard stops on card-guide/empty, which B1 checks')
  const expectedMainAndFoot = [
    'My question for my card company',
    'Release-card agreement directory (opens the official site in a new tab)',
    'California-labeled card agreement, PDF (opens the official site in a new tab)',
    'Release Pay: official site (opens the official site in a new tab)',
    'Print these questions',
    'Do I want a bank account?',
    'Back to start',
    'About and limits',
    'Blank sheet to print',
    'Motion: Still',
  ]
  for (const viewport of [
    { width: 360, height: 740 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(viewport)
    await openGuide(page)
    expect(await tabStopsFromHeading(page, expectedMainAndFoot.length)).toEqual(expectedMainAndFoot)
  }
  await page.setViewportSize({ width: 320, height: 640 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
  await page.setViewportSize({ width: 640, height: 800 })
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%'
  })
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
})

test('B6 and B7 custom question prints on preview and survives Back and Forward', async ({ page, a11y }) => {
  await openGuide(page)
  await questionField(page).fill(CUSTOM_QUESTION)
  await a11y.check('card-guide/filled')
  await press(page, 'Print these questions')
  await expect(heading(page, 'Get my remaining balance')).toBeFocused()
  await expect(page.locator('[data-sheet-section] > h2')).toHaveText([
    'About this guide',
    'Questions about getting my card balance back',
    'Example: JPY8',
    'Example: Release Pay',
    'A pending check is not money I can use',
  ])
  await expect(page.locator('main')).toContainText(CUSTOM_QUESTION)
  await expect(page.getByRole('button', { name: 'Copy by hand instead', exact: true })).toHaveCount(0)
  await a11y.check('sheet/filled')
  await press(page, 'Print this sheet')
  expect(await printCalls(page)).toBe(1)
  await expect(page.getByText('If nothing printed, your work is still here.', { exact: true })).toBeVisible()
  await a11y.check('sheet/after-print')

  // B7
  await page.goBack()
  await expect(heading(page, 'Get my remaining balance')).toBeFocused()
  await expect(questionField(page)).toHaveValue(CUSTOM_QUESTION)
  await page.goForward()
  await expect(heading(page, 'Get my remaining balance')).toBeFocused()
  await expect(page.locator('main')).toContainText(CUSTOM_QUESTION)
})

test('B8 clearing the question prints a My question write-in with two ruled lines', async ({ page, a11y }) => {
  a11y.notApplicable('B8 prints the same sheet layout as B6')
  await openGuide(page)
  await questionField(page).fill('')
  await press(page, 'Print these questions')
  await expect(page.locator('main')).not.toContainText(DEFAULT_QUESTION)
  const balance = page.locator('section[aria-labelledby="sheet-balanceReturnQuestions"]')
  await expect(balance).toContainText('My question')
  await expect(balance.locator('p:text-is("My question") + div')).toHaveCount(1)
  const writeIns = balance.locator('div').filter({ has: page.locator('> p:text-is("My question")') })
  await expect(writeIns.first().locator('[data-sheet-row]')).toHaveCount(2)
})

test('B9 balance part PDF prints in at most 4 pages with expected headings, provisions and footer', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('B9 inspects the PDF of the balance sheet checked in B6')
  await openGuide(page)
  await press(page, 'Print these questions')
  const pdf = await writePdf(page, 'artifacts/card-guide/balance-part.pdf')
  if (pdf === null) return
  expect(pdf.count).toBeLessThanOrEqual(4)
  const joined = pdf.texts.join('')
  expectInOrder(
    joined,
    [
      'About this guide',
      'Questions about getting my card balance back',
      'Example: JPY8',
      'Example: Release Pay',
      'A pending check is not money I can use',
    ].map(squash),
  )
  expect(joined).toContain(squash('Section one'))
  expect(joined).toContain(squash('Section twenty-five'))
  expect(joined).toContain(squash('zero dollars'))
  expect(joined).toContain(squash(URL_AGREEMENTS))
  expect(joined).toContain(squash(URL_JPY8))
  expect(joined).toContain(squash(URL_RELEASE_PAY))
  expect(joined).toContain(squash('Versions: card-guide v1, jpy8 v1, release-pay v1'))
  expect(joined).not.toContain(squash('Questions about bank accounts'))
})

test('B10 bank screen text, links, Link not working lines and Tab stops', async ({ page, a11y }) => {
  await openGuide(page)
  await press(page, 'Do I want a bank account?')
  await expect(heading(page, 'Do I want a bank account?')).toBeFocused()
  await a11y.check('bank/empty')
  const text = await page.locator('main').innerText()
  expectInOrder(text, [
    `Official sources checked ${longDate(checkedDate('card-guide'))}.`,
    'A bank account is optional. It is separate from this site, and you do not need one for the basic help here.',
    'Compare three paths: keep an account you have, open one, or use a nonbank route you have checked.',
    'Questions to ask about an account',
    'What is the monthly fee, and what would waive it?',
    'Is there an opening deposit or a minimum balance?',
    'What are the ATM charges?',
    'What are the overdraft and not-enough-funds (NSF) fees?',
    'How can I get cash and checks, and are there holds on deposits?',
    'Which ID and proof of address do they accept?',
    'Is it open to me at a branch, online or without a phone?',
    'Does federal deposit insurance apply to the account?',
    "A certified low-cost account may still charge for some uses. Approval is the institution's decision, and this page does not promise it.",
    'Show ID and address papers only to the institution. This site never asks for them.',
    'This page opens no account, closes no card and starts no transfer.',
  ])
  const allowed = new Set(registerAddresses())
  const links = await readLinks(page)
  expect(links.map((entry) => entry.href)).toEqual([URL_CFPB, URL_BANK_ON])
  for (const entry of links) {
    expect(allowed.has(entry.href ?? ''), entry.href ?? '').toBe(true)
    expect(entry.target).toBe('_blank')
    expect(entry.rel).toBe('noopener noreferrer')
    expect(entry.referrerPolicy).toBe('no-referrer')
    expect(entry.text.endsWith('(opens the official site in a new tab)'), entry.text).toBe(true)
    expect(entry.nextText).toBe(LINK_NOT_WORKING)
  }
  await a11y.check('bank/outside-link')
  const stops = await tabStopsFromHeading(page, 8)
  expect(stops).toEqual([
    'CFPB printable account checklist (opens the official site in a new tab)',
    'Bank On directory of accounts (opens the official site in a new tab)',
    'Print these questions',
    'Get my remaining balance',
    'Back to start',
    'About and limits',
    'Blank sheet to print',
    'Motion: Still',
  ])
})

test('B11 bank part prints as one section in at most 2 pages with both bank addresses and no JPY8', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('B11 inspects the bank sheet preview and PDF')
  await openGuide(page)
  await press(page, 'Do I want a bank account?')
  await press(page, 'Print these questions')
  await expect(page.locator('[data-sheet-section] > h2')).toHaveText(['Questions about bank accounts'])
  const pdf = await writePdf(page, 'artifacts/card-guide/bank-part.pdf')
  if (pdf === null) return
  expect(pdf.count).toBeLessThanOrEqual(2)
  const joined = pdf.texts.join('')
  expect(joined).toContain(squash(URL_CFPB))
  expect(joined).toContain(squash(URL_BANK_ON))
  expect(joined).not.toContain('JPY8')
})

test('B12 AC11 unavailable card $50, guide print does not lock Day 1, and new count $50 counts once', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('B12 checks the money picture and guide print lock rule')
  await openStart(page)
  await openEnter(page)
  await amountIn(page, 'Cash').fill('0')
  await amountIn(page, 'Money on my release card').fill('50')
  await page.getByRole('radio', { name: 'Not available', exact: true }).check()
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  const usable = page.getByText('Usable total', { exact: true }).locator('..')
  await expect(usable).toContainText('$0')
  await expect(usable).not.toContainText('does not include')

  await press(page, 'Back to start')
  await press(page, 'Check release-card terms')
  await press(page, 'Print these questions')
  await press(page, 'Print this sheet')
  await press(page, 'Back to start')
  await press(page, 'Work on my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await expect(page.getByLabel('Day 1: the day I counted this money', { exact: true })).toBeVisible()
  await expect(page.getByText('These dates are fixed because a sheet was printed with them.')).toHaveCount(0)
  await expect(amountIn(page, 'Cash')).toHaveValue('0')
  await expect(amountIn(page, 'Money on my release card')).toHaveValue('50')

  await amountIn(page, 'Cash').fill('50')
  await amountIn(page, 'Money on my release card').fill('0')
  await page.getByRole('radio', { name: 'Available', exact: true }).check()
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(page.getByText('Usable total', { exact: true }).locator('..')).toContainText('$50')
})

test('B13 with Dana loaded both screens show print-or-copy warning before each link, and none with no session', async ({
  page,
  a11y,
}) => {
  await openGuide(page)
  await expect(page.getByText(BEFORE_LINK, { exact: true })).toHaveCount(0)
  await press(page, 'Back to start')
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await press(page, 'Back to start')
  await press(page, 'Check release-card terms')
  await expect(page.getByText(BEFORE_LINK, { exact: true })).toHaveCount(3)
  await expect(page.getByRole('button', { name: 'Print or copy my work first' })).toHaveCount(3)
  await a11y.check('card-guide/fictional')
  await press(page, 'Do I want a bank account?')
  await expect(page.getByText(BEFORE_LINK, { exact: true })).toHaveCount(2)
  await expect(page.getByRole('button', { name: 'Print or copy my work first' })).toHaveCount(2)
  await a11y.check('bank/fictional')
})

test('B14 Dana week sheet shows both guide boxes unticked, prints both in order within 7 pages and locks Day 1', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await press(page, 'Back to start')
  await press(page, 'Check release-card terms')
  await questionField(page).fill(CUSTOM_QUESTION)
  await press(page, 'Back to start')
  await press(page, 'Back to my money picture')
  await press(page, 'My week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()

  const group = page.getByRole('group', { name: 'What prints on my sheet' })
  const checkboxes = group.getByRole('checkbox')
  await expect(checkboxes).toHaveCount(9)
  const checked = await checkboxes.evaluateAll((all) =>
    all.map((box) => box instanceof HTMLInputElement && box.checked),
  )
  // First 6 (including Code to continue later) start ticked; Facts + both guide boxes start unticked.
  expect(checked).toEqual([true, true, true, true, true, true, false, false, false])

  await group.getByRole('checkbox', { name: 'Questions about getting my card balance back', exact: true }).check()
  await group.getByRole('checkbox', { name: 'Questions about bank accounts', exact: true }).check()

  const headings = await page.locator('[data-sheet-section] > h2').allTextContents()
  expect(headings).toEqual([
    'My week sheet',
    'Assets',
    'Costs and calendar',
    'First gap and payment limits',
    'Questions about getting my card balance back',
    'Questions about bank accounts',
    'To continue on the website',
    'My code to continue later',
    'Notes by hand',
  ])
  await expect(page.locator('[data-sheet-section]').nth(4)).toContainText(CUSTOM_QUESTION)
  await expect(page.locator('[data-sheet-footer]')).toContainText('Versions: card-guide v1')
  await a11y.check('week-sheet/filled')

  const pdf = await writePdf(page, 'artifacts/card-guide/week-sheet-with-guide.pdf')
  if (pdf !== null) expect(pdf.count).toBeLessThanOrEqual(7)

  await press(page, 'Print this sheet')
  await press(page, 'Change my money and costs')
  await expect(page.getByText('These dates are fixed because a sheet was printed with them.')).toBeVisible()
})

test('B15 reload returns to Start and resets the held question to default', async ({ page, a11y }) => {
  a11y.notApplicable('B15 checks reload behavior on card-guide/empty, which B1 checks')
  await openGuide(page)
  await questionField(page).fill(CUSTOM_QUESTION)
  await page.reload()
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await press(page, 'Check release-card terms')
  await expect(questionField(page)).toHaveValue(DEFAULT_QUESTION)
})

test('B17 navigating between balance and bank screens preserves the question across Back and Forward', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('B17 checks Back and Forward between screens covered by B1 and B10')
  await openGuide(page)
  await questionField(page).fill(CUSTOM_QUESTION)
  await press(page, 'Do I want a bank account?')
  await expect(heading(page, 'Do I want a bank account?')).toBeFocused()
  await page.goBack()
  await expect(heading(page, 'Get my remaining balance')).toBeFocused()
  await expect(questionField(page)).toHaveValue(CUSTOM_QUESTION)
  await page.goForward()
  await expect(heading(page, 'Do I want a bank account?')).toBeFocused()
})

test('B18 Clear my work resets the held question to default', async ({ page, a11y }) => {
  a11y.notApplicable('B18 checks Clear my work on card-guide, covered by B1 and clear tests')
  await openStart(page)
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await press(page, 'Back to start')
  await press(page, 'Check release-card terms')
  await questionField(page).fill(CUSTOM_QUESTION)
  await page.locator('footer').getByRole('button', { name: 'Clear my work', exact: true }).click()
  await press(page, 'Clear my work now')
  await press(page, 'Back to start')
  await press(page, 'Check release-card terms')
  await expect(questionField(page)).toHaveValue(DEFAULT_QUESTION)
})

test('B19 day 30 is current and day 31 shows stale warnings and drops example terms on screen and PDF', async ({
  page,
  a11y,
}) => {
  const currentDay =
    [lastCurrentDay('card-guide'), lastCurrentDay('jpy8'), lastCurrentDay('release-pay')].toSorted()[0] ?? '2027-01-10'
  await openGuide(page, currentDay)
  await expect(page.getByText(STALE_GUIDE, { exact: true })).toHaveCount(0)
  await expect(page.getByText('Before first use: declining the agreement', { exact: true })).toBeVisible()
  await expect(page.getByText('How to ask for the balance', { exact: true })).toBeVisible()
  await press(page, 'Do I want a bank account?')
  await expect(page.getByText(STALE_GUIDE, { exact: true })).toHaveCount(0)

  const staleDay =
    [firstStaleDay('card-guide'), firstStaleDay('jpy8'), firstStaleDay('release-pay')].toSorted().at(-1) ?? '2027-01-11'
  await openGuide(page, staleDay)
  await expect(page.getByText(STALE_GUIDE, { exact: true })).toBeVisible()
  if (STALE_EXAMPLE_JPY8 === STALE_EXAMPLE_RP) {
    await expect(page.getByText(STALE_EXAMPLE_JPY8, { exact: true })).toHaveCount(2)
  } else {
    await expect(page.getByText(STALE_EXAMPLE_JPY8, { exact: true })).toHaveCount(1)
    await expect(page.getByText(STALE_EXAMPLE_RP, { exact: true })).toHaveCount(1)
  }
  await expect(page.getByText('Before first use: declining the agreement')).toHaveCount(0)
  await expect(page.getByText('How to ask for the balance')).toHaveCount(0)
  await expect(page.getByText('Questions for this example')).toHaveCount(0)
  expect((await readLinks(page)).map((entry) => entry.href)).toEqual([URL_AGREEMENTS, URL_JPY8, URL_RELEASE_PAY])
  await expect(questionField(page)).toBeVisible()
  await expect(page.getByText('Ask which of these apply', { exact: true })).toBeVisible()
  await a11y.check('card-guide/stale')

  await press(page, 'Print these questions')
  await expect(page.locator('main')).toContainText(STALE_GUIDE)
  await expect(page.locator('main')).toContainText(STALE_EXAMPLE_JPY8)
  await expect(page.locator('main')).toContainText(STALE_EXAMPLE_RP)
  await expect(page.locator('main')).not.toContainText('Section one')
  const pdf = await writePdf(page, 'artifacts/card-guide/balance-part-stale.pdf')
  if (pdf !== null) {
    const joined = pdf.texts.join('')
    expect(joined).toContain(squash(STALE_GUIDE))
    expect(joined).toContain(squash(STALE_EXAMPLE_JPY8))
    expect(joined).toContain(squash(STALE_EXAMPLE_RP))
    expect(joined).not.toContain(squash('Section one'))
  }

  await page.goBack()
  await press(page, 'Do I want a bank account?')
  await expect(page.getByText(STALE_GUIDE, { exact: true })).toBeVisible()
  await a11y.check('bank/stale')
})

test('B20 typing 201 characters keeps 200 with no error and prints those 200', async ({ page, a11y }) => {
  a11y.notApplicable('B20 checks the 200-character cap on card-guide/filled, which B6 checks')
  await openGuide(page)
  const field = questionField(page)
  await field.fill('')
  await field.pressSequentially('a'.repeat(201))
  await expect(field).toHaveValue('a'.repeat(200))
  await expect(page.locator('[aria-invalid="true"]')).toHaveCount(0)
  await press(page, 'Print these questions')
  await expect(page.locator('main')).toContainText('a'.repeat(200))
})
