// e2e/02-release-card-and-bank.spec.ts

import { name as cardGuide_name } from '../app.config.ts'
import { longDate } from '../src/content/dates.ts'
import { checkedDate, firstStaleDay, lastCurrentDay } from '../src/content/register-dates.ts'
import { register } from '../src/content/register.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { ENTER_HEADING, expectPicture, START_HEADING } from './support/a11y-states.ts'
import { entryCounter, type EntryCounter } from './support/entry-count.ts'
import { tabTo } from './support/keyboard.ts'
import { openEnter } from './support/open-enter.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import { backToStart, openTodayBreakdown, openWeekSheet, submitEnter } from './support/picture-helpers.ts'
import { openPlanDates } from './support/plan-end.ts'
import { E2E_BASE_URL, E2E_ORIGIN } from './support/ports.ts'
import { registerAddresses } from './support/register-addresses.ts'
import { openContinue, returnLinesOf, type ReturnSpec, typeReturn } from './support/typed-continue.ts'
import { addCost, amountIn, DAY_1, ensureCheck, press, typeBalances } from './support/typed-dana.ts'
import { count as bankAccounts_count, openUpdate, pressUpdate } from './support/update-dana.ts'
import { mkdirSync, statSync, writeFileSync } from 'node:fs'

// --- card-guide ---

const ORIGIN = E2E_ORIGIN

const cardGuide_HEX16 = /^[0-9a-f]{16}$/

const GUIDE_HEADING = 'Using your card.'

const BANK_HEADING = 'Before you open one.'

const DEFAULT_QUESTION = 'How can I get my entire remaining balance without issuer fees?'

const CUSTOM_QUESTION = 'What can I get back, and how soon?'

const LINK_NOT_WORKING = 'Link not working? The official addresses are written out under Official sources on this page.'

const BEFORE_LINK = 'Before I open this link: print or copy my work. This page can lose it while I am away.'

const STALE_GUIDE = `The questions on this page were last checked on ${longDate(checkedDate('card-guide'))}. That is more than 90 days ago. The official pages may have changed.`

const STALE_EXAMPLE_JPY8 = `The terms in this example were last checked on ${longDate(checkedDate('jpy8'))}. That is more than 90 days ago, so they are not shown here. Use the official source below.`

const STALE_EXAMPLE_RP = `The terms in this example were last checked on ${longDate(checkedDate('release-pay'))}. That is more than 90 days ago, so they are not shown here. Use the official source below.`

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

const cardGuide_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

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

async function cardGuide_openStart(page: Page, day = '2026-12-02'): Promise<void> {
  await page.clock.setFixedTime(new Date(`${day}T12:00:00`))
  await stubPrint(page)
  await page.goto('/')
  await expect(cardGuide_heading(page, START_HEADING)).toBeVisible()
}

async function openGuideFromStart(page: Page): Promise<void> {
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(0).click()
  await expect(cardGuide_heading(page, GUIDE_HEADING)).toBeFocused()
}

async function openGuide(page: Page, day = '2026-12-02'): Promise<void> {
  await cardGuide_openStart(page, day)
  await openGuideFromStart(page)
}

async function openFold(page: Page, summaryText: string | RegExp): Promise<void> {
  const summary = page.locator('main summary', { hasText: summaryText }).first()
  const details = summary.locator('..')
  if ((await details.getAttribute('open')) === null) await summary.click()
  await expect(details).toHaveAttribute('open', '')
}

async function openQuestionFold(page: Page): Promise<void> {
  await openFold(page, /Questions to ask & printable sheet/)
}

async function openStep(page: Page, label: string): Promise<void> {
  await page.locator('nav[aria-label="Release card steps"] button', { hasText: label }).click()
}

async function openBankFromGuide(page: Page): Promise<void> {
  await openStep(page, 'Money back')
  await press(page, 'Explore bank accounts')
  await expect(cardGuide_heading(page, BANK_HEADING)).toBeFocused()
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

async function checkVisibleLinks(page: Page, expectedHrefs: string[]): Promise<void> {
  const allowed = new Set(registerAddresses())
  const links = await readLinks(page)
  expect(links.map((entry) => entry.href)).toEqual(expectedHrefs)
  for (const entry of links) {
    expect(allowed.has(entry.href ?? ''), entry.href ?? '').toBe(true)
    expect(entry.target).toBe('_blank')
    expect(entry.rel).toBe('noopener noreferrer')
    expect(entry.referrerPolicy).toBe('no-referrer')
    expect(entry.text.endsWith('(opens the official site in a new tab)'), entry.text).toBe(true)
  }
}

test.describe('card-guide', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('B1 Start shows Use my release card and opens the Release card guide @fast', async ({ page, a11y }) => {
    await cardGuide_openStart(page)
    const topics = page.locator('main nav[aria-label="Choose a topic"] button')
    await expect(topics).toHaveCount(5)
    await expect(topics.nth(0)).toContainText('Use my release card')
    await openGuideFromStart(page)
    await expect(page).toHaveTitle(`Get my remaining balance - ${cardGuide_name}`)
    expect(page.url()).toBe(ORIGIN)
    expect(await page.evaluate(() => history.state as unknown)).toEqual({
      app: true,
      screen: 'card-guide',
      load: expect.stringMatching(cardGuide_HEX16),
    })
    await a11y.check('card-guide/empty')
  })

  test('B2 key guidance, questions, examples, and pending-check rules appear across the guide steps @fast', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('B2 checks text across card-guide/empty, which B1 checks')
    await openGuide(page)
    await openFold(page, 'Where’s my fee list?')
    await openQuestionFold(page)
    const balanceText = await page.locator('main').innerText()
    expectInOrder(balanceText, [
      'Check your balance',
      'Your own agreement decides what applies',
      `Official sources checked ${longDate(checkedDate('card-guide'))}.`,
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
    ])

    await openStep(page, 'Fees')
    await openFold(page, 'Two examples, with their sources')
    const feesText = await page.locator('main').innerText()
    expectInOrder(feesText, [
      'Two examples, with their sources',
      'These are two examples only. They do not say which terms your card has.',
      'No place or brand name picks an example for you. Check your own agreement first.',
      'Example: JPY8',
      'Example: Release Pay',
    ])

    await openStep(page, 'Money back')
    await openFold(page, 'Can I move it to a bank?')
    const mailText = await page.locator('main').innerText()
    expectInOrder(mailText, [
      'A pending request, a transfer on its way or a check you cannot use yet adds no cash to what you can use today.',
      'A balance return is not income. Count the money only after it has really arrived and you have entered your balances again.',
      'After a card is frozen or closed, or after you ask for the balance back, check that the old card still works before you rely on it.',
    ])
  })

  test('B3 the question field attributes, default value, and 12-line cap', async ({ page, a11y }) => {
    a11y.notApplicable('B3 checks textarea attributes on card-guide/empty, which B1 checks')
    await openGuide(page)
    await openQuestionFold(page)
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
    await openFold(page, 'Where’s my fee list?')
    await checkVisibleLinks(page, [URL_AGREEMENTS])
    await openQuestionFold(page)
    const sources = page
      .locator('main section')
      .filter({ has: page.getByRole('heading', { name: 'Official sources' }) })
    await expect(sources).toContainText(URL_AGREEMENTS)
    await expect(sources).toContainText(URL_JPY8)
    await expect(sources).toContainText(URL_RELEASE_PAY)

    await openStep(page, 'Fees')
    await openFold(page, 'Two examples, with their sources')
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
    await checkVisibleLinks(page, [URL_JPY8, URL_RELEASE_PAY])
    await expect(page.getByText(LINK_NOT_WORKING, { exact: true })).toHaveCount(1)
    await a11y.check('card-guide/outside-link')
  })

  test('B5 Tab stops move through guide controls with visible focus rings and no sideways scroll', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('B5 checks keyboard stops on card-guide/empty, which B1 checks')
    for (const viewport of [
      { width: 360, height: 740 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(viewport)
      await openGuide(page)
      const seen: string[] = []
      for (let step = 0; step < 12; step += 1) {
        await pressTab(page)
        const info = await page.evaluate(() => {
          const active = document.activeElement
          if (!(active instanceof HTMLElement)) return { label: '', ring: false }
          const style = getComputedStyle(active)
          const label = (active.getAttribute('aria-label') ?? active.textContent ?? '').trim()
          return { label, ring: style.outlineStyle !== 'none' && Number.parseFloat(style.outlineWidth) >= 2 }
        })
        expect(info.ring, `focus ring on ${info.label}`).toBe(true)
        seen.push(info.label)
      }
      expect(seen.some((s) => s.includes('Balance'))).toBe(true)
      expect(seen.some((s) => s.includes('Fees'))).toBe(true)
      expect(seen.some((s) => s.includes('Money back'))).toBe(true)
      expect(seen.some((s) => s.includes('Check for fees'))).toBe(true)
    }
    await page.setViewportSize({ width: 320, height: 640 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(
      0,
    )
    await page.setViewportSize({ width: 640, height: 800 })
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%'
    })
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(
      0,
    )
  })

  test('B6 and B7 custom question prints on preview and survives Back and Forward', async ({ page, a11y }) => {
    await openGuide(page)
    await openQuestionFold(page)
    await questionField(page).fill(CUSTOM_QUESTION)
    await a11y.check('card-guide/filled')
    await press(page, 'Print these questions')
    await expect(cardGuide_heading(page, 'Get my remaining balance')).toBeFocused()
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
    await expect(cardGuide_heading(page, GUIDE_HEADING)).toBeFocused()
    await openQuestionFold(page)
    await expect(questionField(page)).toHaveValue(CUSTOM_QUESTION)
    await page.goForward()
    await expect(cardGuide_heading(page, 'Get my remaining balance')).toBeFocused()
    await expect(page.locator('main')).toContainText(CUSTOM_QUESTION)
  })

  test('B8 clearing the question prints a My question write-in with two ruled lines', async ({ page, a11y }) => {
    a11y.notApplicable('B8 prints the same sheet layout as B6')
    await openGuide(page)
    await openQuestionFold(page)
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
    await openQuestionFold(page)
    await press(page, 'Print these questions')
    await expect(page.locator('[data-sheet-section]').first()).toBeVisible()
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

  test('B10 bank screen text, quiz, links, Link not working lines and checklist', async ({ page, a11y }) => {
    await openGuide(page)
    await openBankFromGuide(page)
    await expect(page).toHaveTitle(`Do I want a bank account? - ${cardGuide_name}`)
    await a11y.check('bank/empty')

    await press(page, '$5 monthly')
    await expect(page.locator('main output')).toContainText('Right — $5 monthly costs less')
    await openFold(page, 'What might I need?')
    await openFold(page, 'What if they turned me down?')
    await openFold(page, `Official sources checked ${longDate(checkedDate('card-guide'))}.`)

    const text = await page.locator('main').innerText()
    expectInOrder(text, [
      'A bank account is optional. It is separate from this site, and you do not need one for the basic help here.',
      'Compare three paths: keep an account you have, open one, or use a nonbank route you have checked.',
      "A certified low-cost account may still charge for some uses. Approval is the institution's decision, and this page does not promise it.",
      'Show ID and address papers only to the institution. This site never asks for them.',
      'This page opens no account, closes no card and starts no transfer.',
    ])
    await checkVisibleLinks(page, [URL_CFPB, URL_BANK_ON])
    await expect(page.getByText(LINK_NOT_WORKING, { exact: true })).toHaveCount(1)
    await a11y.check('bank/outside-link')
  })

  test('B11 bank part prints as one section in at most 2 pages with both bank addresses and no JPY8', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('B11 inspects the bank sheet preview and PDF')
    await openGuide(page)
    await openBankFromGuide(page)
    await press(page, 'Print my checklist')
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
    await cardGuide_openStart(page)
    await openEnter(page)
    await ensureCheck(page, 'chk-cash')
    await amountIn(page, 'Cash').fill('0')
    await ensureCheck(page, 'chk-card')
    await amountIn(page, 'Money on my release card').fill('50')
    await page.getByRole('radio', { name: 'Not available', exact: true }).check()
    await submitEnter(page)
    await expect(page.locator('main')).toContainText('$0')

    await backToStart(page)
    await openGuideFromStart(page)
    await openQuestionFold(page)
    await press(page, 'Print these questions')
    await press(page, 'Print this sheet')
    await press(page, 'Back to start')
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
    await expectPicture(page)
    await press(page, 'Update my plan')
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /Balances, costs/ })
      .click()
    await expect(cardGuide_heading(page, ENTER_HEADING)).toBeFocused()
    await openPlanDates(page)
    await expect(page.getByRole('button', { name: /Day 1: the day I counted this money/ })).toBeVisible()
    await expect(page.getByText('These dates are fixed because a sheet was printed with them.')).toHaveCount(0)
    await expect(amountIn(page, 'Cash')).toHaveValue('0')
    await expect(amountIn(page, 'Money on my release card')).toHaveValue('50')

    await amountIn(page, 'Cash').fill('50')
    await amountIn(page, 'Money on my release card').fill('0')
    await page.getByRole('radio', { name: 'Available', exact: true }).check()
    await submitEnter(page)
    await expect(page.locator('main')).toContainText('$50')
  })

  test('B13 with Dana loaded both screens show print-or-copy warning before each link, and none with no session', async ({
    page,
    a11y,
  }) => {
    await openGuide(page)
    await openFold(page, 'Where’s my fee list?')
    await expect(page.getByText(BEFORE_LINK, { exact: true })).toHaveCount(0)
    await press(page, 'All topics')
    await press(page, 'Try an example')
    await press(page, "Load Dana's example")
    await expectPicture(page)
    await backToStart(page)
    await openGuideFromStart(page)
    await openFold(page, 'Where’s my fee list?')
    await expect(page.getByText(BEFORE_LINK, { exact: true })).toHaveCount(1)
    await expect(page.getByRole('button', { name: 'Print or copy my work first' })).toHaveCount(1)
    await openStep(page, 'Fees')
    await openFold(page, 'Two examples, with their sources')
    await expect(page.getByText(BEFORE_LINK, { exact: true })).toHaveCount(2)
    await expect(page.getByRole('button', { name: 'Print or copy my work first' })).toHaveCount(2)
    await a11y.check('card-guide/fictional')

    await openBankFromGuide(page)
    await openFold(page, 'What if they turned me down?')
    await expect(page.getByText(BEFORE_LINK, { exact: true })).toHaveCount(2)
    await expect(page.getByRole('button', { name: 'Print or copy my work first' })).toHaveCount(2)
    await a11y.check('bank/fictional')
  })

  test('B14 John week sheet shows both guide boxes unticked, prints both in order within 7 pages and locks Day 1', async ({
    page,
    a11y,
  }) => {
    await cardGuide_openStart(page)
    await press(page, 'Try an example')
    await press(page, "Load John's example")
    await expectPicture(page)
    await backToStart(page)
    await openGuideFromStart(page)
    await openQuestionFold(page)
    await questionField(page).fill(CUSTOM_QUESTION)
    await press(page, 'All topics')
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
    await expectPicture(page)
    await openWeekSheet(page)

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
    await openPlanDates(page)
    await expect(page.getByText('These dates are fixed because a sheet was printed with them.')).toBeVisible()
  })

  test('B15 reload returns to Start and resets the held question to default', async ({ page, a11y }) => {
    a11y.notApplicable('B15 checks reload behavior on card-guide/empty, which B1 checks')
    await openGuide(page)
    await openQuestionFold(page)
    await questionField(page).fill(CUSTOM_QUESTION)
    await page.reload()
    await expect(cardGuide_heading(page, START_HEADING)).toBeVisible()
    await openGuideFromStart(page)
    await openQuestionFold(page)
    await expect(questionField(page)).toHaveValue(DEFAULT_QUESTION)
  })

  test('B17 navigating between balance and bank screens preserves the question across Back and Forward', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('B17 checks Back and Forward between screens covered by B1 and B10')
    await openGuide(page)
    await openQuestionFold(page)
    await questionField(page).fill(CUSTOM_QUESTION)
    await openBankFromGuide(page)
    await page.goBack()
    await expect(cardGuide_heading(page, GUIDE_HEADING)).toBeFocused()
    await openQuestionFold(page)
    await expect(questionField(page)).toHaveValue(CUSTOM_QUESTION)
    await page.goForward()
    await expect(cardGuide_heading(page, BANK_HEADING)).toBeFocused()
  })

  test('B18 Clear my work resets the held question to default', async ({ page, a11y }) => {
    a11y.notApplicable('B18 checks Clear my work on card-guide, covered by B1 and clear tests')
    await cardGuide_openStart(page)
    await press(page, 'Try an example')
    await press(page, "Load John's example")
    await expectPicture(page)
    await backToStart(page)
    await openGuideFromStart(page)
    await openQuestionFold(page)
    await questionField(page).fill(CUSTOM_QUESTION)
    await page.locator('footer').getByRole('button', { name: 'Clear my work', exact: true }).click()
    await press(page, 'Clear my work now')
    await press(page, 'Back to start')
    await openGuideFromStart(page)
    await openQuestionFold(page)
    await expect(questionField(page)).toHaveValue(DEFAULT_QUESTION)
  })

  test('B19 day 90 is current and day 91 shows stale warnings and drops example terms on screen and PDF', async ({
    page,
    a11y,
  }) => {
    const currentDay =
      [lastCurrentDay('card-guide'), lastCurrentDay('jpy8'), lastCurrentDay('release-pay')].toSorted()[0] ??
      '2027-01-10'
    await openGuide(page, currentDay)
    await expect(page.getByText(STALE_GUIDE, { exact: true })).toHaveCount(0)
    await openStep(page, 'Fees')
    await openFold(page, 'Two examples, with their sources')
    await expect(page.getByText('Before first use: declining the agreement', { exact: true })).toBeVisible()
    await expect(page.getByText('How to ask for the balance', { exact: true })).toBeVisible()
    await openBankFromGuide(page)
    await expect(page.getByText(STALE_GUIDE, { exact: true })).toHaveCount(0)

    const staleDay =
      [firstStaleDay('card-guide'), firstStaleDay('jpy8'), firstStaleDay('release-pay')].toSorted().at(-1) ??
      '2027-01-11'
    await openGuide(page, staleDay)
    await expect(page.getByText(STALE_GUIDE, { exact: true })).toBeVisible()
    await openFold(page, 'Where’s my fee list?')
    await checkVisibleLinks(page, [URL_AGREEMENTS])
    await openStep(page, 'Fees')
    await openFold(page, 'Two examples, with their sources')
    if (STALE_EXAMPLE_JPY8 === STALE_EXAMPLE_RP) {
      await expect(page.getByText(STALE_EXAMPLE_JPY8, { exact: true })).toHaveCount(2)
    } else {
      await expect(page.getByText(STALE_EXAMPLE_JPY8, { exact: true })).toHaveCount(1)
      await expect(page.getByText(STALE_EXAMPLE_RP, { exact: true })).toHaveCount(1)
    }
    await expect(page.getByText('Before first use: declining the agreement')).toHaveCount(0)
    await expect(page.getByText('How to ask for the balance')).toHaveCount(0)
    await expect(page.getByText('Questions for this example')).toHaveCount(0)
    await checkVisibleLinks(page, [URL_JPY8, URL_RELEASE_PAY])
    await openQuestionFold(page)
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
    await openBankFromGuide(page)
    await expect(page.getByText(STALE_GUIDE, { exact: true })).toBeVisible()
    await a11y.check('bank/stale')
  })

  test('B20 typing 201 characters keeps 200 with no error and prints those 200', async ({ page, a11y }) => {
    a11y.notApplicable('B20 checks the 200-character cap on card-guide/filled, which B6 checks')
    await openGuide(page)
    await openQuestionFold(page)
    const field = questionField(page)
    await field.fill('')
    await field.pressSequentially('a'.repeat(201))
    await expect(field).toHaveValue('a'.repeat(200))
    await expect(page.locator('[aria-invalid="true"]')).toHaveCount(0)
    await press(page, 'Print these questions')
    await expect(page.locator('main')).toContainText('a'.repeat(200))
  })

  test('B21 card fee modal rejects blank fee amounts and resets form when removing the edited entry', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('card-guide/empty is checked by B1; this checks CardFeeDialog validation and edit-reset state')
    await cardGuide_openStart(page)
    await press(page, 'Try an example')
    await press(page, "Load Dana's example")
    await expectPicture(page)
    await backToStart(page)
    await openGuideFromStart(page)
    await openStep(page, 'Fees')
    await press(page, 'Edit my own fees')
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await dialog.locator('#card-fee-issuer').fill('')
    await dialog.getByRole('button', { name: 'Add to my plan', exact: true }).click()
    await expect(dialog).toContainText('Enter fee amounts (enter 0 if none), or check “I don’t know the fee yet.”')
    await expect(dialog).toBeVisible()

    // Edit existing entry, then Remove that exact entry -> editingId resets to Add to my plan.
    await dialog.getByRole('button', { name: 'Edit', exact: true }).first().click()
    await expect(dialog.getByRole('button', { name: 'Apply fee change', exact: true })).toBeVisible()
    await dialog.getByRole('button', { name: 'Remove', exact: true }).first().click()
    await expect(dialog.getByRole('button', { name: 'Add to my plan', exact: true })).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Apply fee change', exact: true })).toHaveCount(0)
  })
})

// --- bank-accounts ---

const COUNT = 'Count this money toward my plan'

const FIXED_CLOCK = new Date('2026-12-01T12:00:00')

const COST_NOTE = 'Bank money is not counted, so it cannot pay this yet.'

const UNRESOLVED_FOOD = 'Food: set to bank, and no bank money is counted.'

const bankAccounts_HEX16 = /^[0-9a-f]{16}$/

const bankAccounts_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const tick = (page: Page, account: 'checking' | 'savings') =>
  page.getByRole('checkbox', { name: `${COUNT}, ${account}`, exact: true })

const enterTick = (page: Page, account: 'checking' | 'savings') =>
  page.getByRole('checkbox', { name: `Count this ${account} balance toward my plan`, exact: true })

const unresolvedHeading = (page: Page) => page.getByRole('heading', { name: 'Payment method unresolved' })

async function bankAccounts_openStart(page: Page): Promise<void> {
  await page.goto('/')
  await expect(bankAccounts_heading(page, START_HEADING)).toBeVisible()
}

type Account = { amount: string; counted: boolean }

/** Types the two accounts on third-build Enter (using #chk-checking / #chk-savings). */
async function typeBank(page: Page, c: EntryCounter, bank: { checking?: Account; savings?: Account }): Promise<void> {
  for (const account of ['checking', 'savings'] as const) {
    const typed = bank[account]
    if (typed === undefined) continue
    await ensureCheck(page, account === 'checking' ? 'chk-checking' : 'chk-savings')
    const legend = account === 'checking' ? 'Checking account' : 'Savings account'
    if (typed.amount === 'unknown') {
      await c.check(
        page.getByRole('group', { name: legend, exact: true }).getByRole('checkbox', { name: "I don't know" }),
      )
    } else await c.fill(amountIn(page, legend), typed.amount)
    if (typed.counted) await c.check(enterTick(page, account))
  }
}

const FOOD_BANK = { label: 'Food', amount: '10', when: 'Every day', first: DAY_1, permitted: 'Bank only' } as const

/** Enter with cash $40, no card, the accounts given and Food $10 every day set to Bank only, reviewed. */
async function reviewed(page: Page, bank: { checking?: Account; savings?: Account }): Promise<void> {
  await bankAccounts_openStart(page)
  await openEnter(page)
  const c = entryCounter()
  await typeBalances(page, c, '40', null)
  await typeBank(page, c, bank)
  await addCost(page, c, FOOD_BANK)
  await submitEnter(page)
}

const CHECKING_SEED = '731.19'

const SAVINGS_SEED = '268.43'

async function seedsOnPage(page: Page): Promise<string[]> {
  return page.evaluate(
    ([a, b]) => {
      const values = [...document.querySelectorAll('input, textarea, select')].map((element) =>
        element instanceof HTMLInputElement ||
        element instanceof HTMLTextAreaElement ||
        element instanceof HTMLSelectElement
          ? element.value
          : '',
      )
      const text = [document.body.innerText, document.title, ...values].join('\n')
      return [a, b].filter((seed): seed is string => seed !== undefined && text.includes(seed))
    },
    [CHECKING_SEED, SAVINGS_SEED],
  )
}

async function expectQuiet(page: Page, watch: { problems(): Promise<string[]> }, origin: string): Promise<void> {
  expect(await watch.problems()).toEqual([])
  expect(page.url()).toBe(origin)
  const state = await page.evaluate(() => history.state as unknown)
  expect(state).toEqual({ app: true, screen: expect.any(String), load: expect.stringMatching(bankAccounts_HEX16) })
}

test.describe('bank-accounts', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(FIXED_CLOCK)
    await page.addInitScript(() => {
      window.print = () => undefined
    })
  })

  test('KB3 a cost set to Bank only is paid from counted checking', async ({ page, a11y }) => {
    a11y.notApplicable('KB8 checks Enter with a bank account')
    await reviewed(page, { checking: { amount: '200', counted: true } })
    await expect(page.locator('main h1')).toHaveText('$240')
    await expect(page.locator('main aside')).toContainText('$100 left on Dec 14')
    await expect(unresolvedHeading(page)).toHaveCount(0)
    await openWeekSheet(page)
    await expect(page.locator('section[aria-labelledby="sheet-balances"]')).toContainText('Checking')
    await expect(page.locator('section[aria-labelledby="sheet-balances"]')).toContainText('$200, counted')
  })

  test('KB4 with the tick off the cost stays unresolved and the usable total is cash only', async ({ page, a11y }) => {
    a11y.notApplicable('KB8 checks Enter with a bank account')
    await bankAccounts_openStart(page)
    await openEnter(page)
    const c = entryCounter()
    await typeBalances(page, c, '40', null)
    await typeBank(page, c, { checking: { amount: '200', counted: false } })
    await expect(enterTick(page, 'checking')).not.toBeChecked()
    await addCost(page, c, FOOD_BANK)
    await expect(page.getByText(COST_NOTE, { exact: true })).toBeVisible()
    await submitEnter(page)
    await expect(page.locator('main h1')).toHaveText('$40')
    await expect(page.locator('main h1')).not.toContainText('$240')
    await expect(unresolvedHeading(page)).toBeVisible()
    await expect(page.getByText(UNRESOLVED_FOOD, { exact: true })).toBeVisible()
    const dlg = await openTodayBreakdown(page)
    await expect(dlg).toContainText('$200 · Not counted')
  })

  test('KB5 a counted account marked I do not know leaves the total partial and says so', async ({ page, a11y }) => {
    a11y.notApplicable('KB8 checks Enter with a bank account')
    await reviewed(page, { checking: { amount: 'unknown', counted: true } })
    await expect(page.locator('main')).toContainText('does not include: the checking amount')
    const dlg = await openTodayBreakdown(page)
    await expect(dlg).toContainText('Checking account')
    await expect(dlg).toContainText("I don't know")
  })

  test('KB6 the printed lines of a bank session continue to the same figures and the same Check line', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('KB8 and the paper suites check these screens')
    page.on('dialog', (dialog) => {
      void dialog.accept()
    })
    await reviewed(page, {
      checking: { amount: '200', counted: true },
      savings: { amount: '500', counted: false },
    })
    const openPreview = async (): Promise<void> => {
      await openWeekSheet(page)
      await expect(page.locator('[data-sheet-strip]')).toBeVisible()
    }
    const checkLine = () =>
      page.locator('[data-sheet-section]').getByText(/^End of plan, Day \d+, .*First short day: .*\.$/)
    await openPreview()
    const printed = await returnLinesOf(page)
    expect(printed.slice(8).map((line) => `${line.number} ${line.label}`)).toEqual([
      '9 Food',
      '10 Checking',
      '11 Savings',
    ])
    expect(printed[9]?.value).toBe('$200, counted')
    expect(printed[10]?.value).toBe('$500, not counted')
    expect(printed[8]?.value).toContain('Can be paid by: Bank only')
    expect(printed[8]?.value).toContain('Paid from: Bank')
    const checkBefore = await checkLine().innerText()
    await page.goto('/')
    await expect(bankAccounts_heading(page, START_HEADING)).toBeVisible()
    await openContinue(page)
    const spec: ReturnSpec = {
      start: '2026-12-01',
      countedOn: DAY_1,
      cash: '40',
      card: 'none',
      bank: { checking: { amount: '200', counted: true }, savings: { amount: '500', counted: false } },
      costs: [{ label: 'Food', amount: '10', when: 'Every day', first: DAY_1, permitted: 'Bank only' }],
    }
    await typeReturn(page, entryCounter(), spec)
    await press(page, 'Rebuild my figures')
    await expect(page.getByRole('heading', { level: 2, name: 'What my sheet rebuilds to' })).toBeFocused()
    await press(page, 'Show my money picture')
    await expectPicture(page)
    await expect(page.locator('main aside')).toContainText('$100 left on Dec 14')
    await openPreview()
    expect(await returnLinesOf(page)).toEqual(printed)
    expect(await checkLine().innerText()).toBe(checkBefore)
  })

  test('KB7 the bank amounts and the choice live in memory only, through Enter, Update and Continue', async ({
    page,
    a11y,
    guard,
    baseURL,
  }) => {
    a11y.notApplicable('KB8 checks these screens')
    const origin = `${new URL(baseURL ?? E2E_BASE_URL).origin}/`
    await bankAccounts_openStart(page)
    await openEnter(page)
    await expect(bankAccounts_heading(page, ENTER_HEADING)).toBeFocused()
    const c = entryCounter()
    await typeBalances(page, c, '40', null)
    await typeBank(page, c, {
      checking: { amount: CHECKING_SEED, counted: true },
      savings: { amount: SAVINGS_SEED, counted: false },
    })
    await expectQuiet(page, guard, origin)
    expect(await seedsOnPage(page)).toEqual([CHECKING_SEED, SAVINGS_SEED])
    await submitEnter(page)
    const dlg = await openTodayBreakdown(page)
    await expect(dlg).toContainText(`$${CHECKING_SEED}`)
    await page.keyboard.press('Escape')
    await expectQuiet(page, guard, origin)
    await openUpdate(page, '2026-12-03')
    await bankAccounts_count(page, { cash: '40', card: null, access: null })
    await amountIn(page, 'Checking').fill(CHECKING_SEED)
    await amountIn(page, 'Savings').fill(SAVINGS_SEED)
    await expectQuiet(page, guard, origin)
    await pressUpdate(page)
    await expectQuiet(page, guard, origin)
    await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
    await press(page, 'Clear my work now')
    await expect(bankAccounts_heading(page, 'No work is held on this page')).toBeFocused()
    expect(await seedsOnPage(page)).toEqual([])
    await press(page, 'Back to start')
    await openEnter(page)
    await ensureCheck(page, 'chk-checking')
    await ensureCheck(page, 'chk-savings')
    await expect(amountIn(page, 'Checking account')).toHaveValue('')
    await expect(amountIn(page, 'Savings account')).toHaveValue('')
    await expect(enterTick(page, 'checking')).not.toBeChecked()
    expect(await seedsOnPage(page)).toEqual([])
    await expectQuiet(page, guard, origin)
    await page.goto('/')
    await openContinue(page)
    await typeReturn(page, entryCounter(), {
      start: '2026-12-01',
      countedOn: DAY_1,
      cash: '40',
      card: 'none',
      bank: { checking: { amount: CHECKING_SEED, counted: true }, savings: { amount: SAVINGS_SEED, counted: false } },
      costs: [],
    })
    await expectQuiet(page, guard, origin)
    await press(page, 'Rebuild my figures')
    await expect(page.getByRole('heading', { level: 2, name: 'What my sheet rebuilds to' })).toBeFocused()
    await expectQuiet(page, guard, origin)
  })

  test('KB8 axe finds nothing on Enter and Update with a bank account', async ({ page, a11y }) => {
    page.on('dialog', (dialog) => {
      void dialog.accept()
    })
    await bankAccounts_openStart(page)
    await openEnter(page)
    const c = entryCounter()
    await typeBalances(page, c, '40', null)
    await typeBank(page, c, { checking: { amount: '200', counted: true }, savings: { amount: '500', counted: false } })
    await addCost(page, c, FOOD_BANK)
    await a11y.check('enter/filled')
    await submitEnter(page)
    await openUpdate(page, '2026-12-03')
    await bankAccounts_count(page, { cash: '40', card: null, access: null })
    await expect(page.getByText('Leave this blank if I have no checking account.')).toHaveCount(0)
    await amountIn(page, 'Checking').fill('150')
    await tick(page, 'checking').check()
    await a11y.check('update/filled')
  })

  test('KB9 the keyboard reaches both amounts and both ticks in page order, each ring visible, no sideways scroll', async ({
    page,
    a11y,
  }) => {
    await bankAccounts_openStart(page)
    await openEnter(page)
    await ensureCheck(page, 'chk-checking')
    await ensureCheck(page, 'chk-savings')
    await amountIn(page, 'Checking account').focus()
    const order = [
      ['Amount in dollars', 'Checking account'],
      ["I don't know", 'Checking account'],
      ['Count this checking balance toward my plan', undefined],
      ['Amount in dollars', 'Savings account'],
      ["I don't know", 'Savings account'],
      ['Count this savings balance toward my plan', undefined],
    ] as const
    for (const [name, group] of order.slice(1)) {
      const stops = await tabTo(page, name, group === undefined ? {} : { group })
      expect(stops.at(-1)?.ring).toBe(true)
    }
    await page.keyboard.press('Space')
    await expect(enterTick(page, 'savings')).toBeChecked()
    await page.keyboard.press('Space')
    await expect(enterTick(page, 'savings')).not.toBeChecked()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(
      0,
    )
    await a11y.check('enter/filled')
  })

  test('KB10 the fictional examples show no bank account', async ({ page, a11y }) => {
    a11y.notApplicable('the accessibility suite checks the examples')
    for (const who of ["Dana's example", "Renee's example"]) {
      await bankAccounts_openStart(page)
      await press(page, 'Try an example')
      await press(page, `Load ${who}`)
      await expectPicture(page)
      const dlg = await openTodayBreakdown(page)
      await expect(dlg.getByText('Checking', { exact: false })).toHaveCount(0)
      await expect(dlg.getByText('Savings', { exact: false })).toHaveCount(0)
    }
  })

  test('KB11 invalid bank input on Enter displays inline error, focuses the field, and clears on edit', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('enter/error is covered in the accessibility suite; this checks bank field error binding')
    await bankAccounts_openStart(page)
    await openEnter(page)
    await ensureCheck(page, 'chk-checking')
    const checkingInput = amountIn(page, 'Checking account')
    await checkingInput.fill('abc')
    await press(page, 'See my spending plan')
    const errText = page.getByText('Enter an amount in dollars, such as 12 or 12.50.', { exact: true })
    await expect(errText).toBeVisible()
    await expect(checkingInput).toBeFocused()
    await checkingInput.fill('100')
    await expect(errText).toHaveCount(0)
  })
})
