// e2e/record-what-happened.spec.ts
// Browser suite record-what-happened: rows K1 to K19 and Y1 to Y7 of ticket 22, at 360 by 740 unless a row sets its own
// size, with the clock fixed at 2026-12-03 noon and window.print stubbed.
import { mkdirSync, writeFileSync } from 'node:fs'
import { name } from '../app.config.ts'
import { longDate } from '../src/packages/content/dates.ts'
import { checkedDate } from '../src/packages/content/register-dates.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import { press } from './support/typed-dana.ts'
import {
  CARD_RECORD,
  HELP_RECORD,
  SUBJECT_LABEL,
  choose,
  radios,
  saveRecord,
  typeRecord,
} from './support/typed-record.ts'
import { openEnter } from './support/open-enter.ts'

test.use({ viewport: { width: 360, height: 740 } })

const MINUS = '−'
const TODAY = '2026-12-03'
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

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const main = (page: Page) => page.locator('main')
const summary = (page: Page) => page.locator('main output')
const boxes = (page: Page) => page.getByRole('group', { name: 'What prints on my sheet' })
const sheetOf = (page: Page) => page.locator('[data-sheet-strip]').locator('..')
const state = (page: Page) => page.evaluate(() => history.state as unknown)
const recordOf = (page: Page, n: number) => main(page).locator('li', { hasText: `Record ${n}:` })
const printCalls = (page: Page) => page.evaluate(() => Number(Reflect.get(window, 'printCalls')))

async function openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date(`${TODAY}T12:00:00`))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

/** Start, Start food assistance, Somewhere else or California, and the food screen. */
async function openFood(page: Page, place: 'California · CalFresh' | 'Somewhere else'): Promise<void> {
  await openStart(page)
  await press(page, 'Start food assistance')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await press(page, place)
  await expect(heading(page, 'Start food assistance')).toBeFocused()
}

async function openRecord(page: Page): Promise<void> {
  await press(page, 'Record what happened')
  await expect(heading(page, 'Record what happened')).toBeFocused()
}

/** An empty session, on the Record what happened screen. */
async function openEmptyRecord(page: Page): Promise<void> {
  await openFood(page, 'California · CalFresh')
  await openRecord(page)
}

async function loadDana(page: Page): Promise<void> {
  await openStart(page)
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

async function openDanaRecord(page: Page): Promise<void> {
  await loadDana(page)
  await openRecord(page)
}

/** Types cash, card and card access on the entry screen and presses Review. The plan starts today. */
async function typeMoney(page: Page, cash: string, card: string, access: string): Promise<void> {
  const amount = (legend: string) =>
    page.getByRole('group', { name: legend, exact: true }).getByLabel('Amount in dollars')
  await amount('Cash').fill(cash)
  await amount('Money on my release card').fill(card)
  await page.getByRole('radio', { name: access, exact: true }).check()
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

async function enterMoney(page: Page, cash: string, card: string, access: string): Promise<void> {
  await openStart(page)
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await typeMoney(page, cash, card, access)
}

const tray = (page: Page) => page.locator('section[aria-labelledby="money-assets"]')
const usableRow = (page: Page) => tray(page).getByText('Usable total', { exact: true }).locator('..')

async function backToPicture(page: Page): Promise<void> {
  await press(page, 'Back to my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

async function pressTab(page: Page): Promise<void> {
  // WebKit on macOS moves plain Tab between form fields only. Alt+Tab reaches buttons and links.
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab')
}

/** The stops of Tab from the heading to About and limits. A radio group is one stop, named by its legend. */
async function tabStops(page: Page): Promise<string[]> {
  await page.evaluate(() => {
    const h1 = document.querySelector('main h1')
    if (h1 instanceof HTMLElement) h1.focus()
  })
  const stops: string[] = []
  for (let step = 0; step < 60; step += 1) {
    await pressTab(page)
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
      // The ring is the focus outline itself: a shadow alone never counts, since a primary button carries one at rest.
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

/** Writes the Letter PDF of the open page in Chromium, the only browser with page.pdf. Null elsewhere. */
async function writePdf(page: Page, path: string): Promise<{ pages: string[]; count: number } | null> {
  if (page.context().browser()?.browserType().name() !== 'chromium') return null
  const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
  mkdirSync('artifacts/record-what-happened', { recursive: true })
  writeFileSync(path, pdf)
  const count = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length ?? 0
  test.info().annotations.push({ type: 'pdf-pages', description: `${path}: ${count}` })
  return { pages: pdfPageTexts(pdf).map(squash), count }
}

/** Dana with the help record and the card record saved, standing on the record screen. */
async function danaWithTwo(page: Page): Promise<void> {
  await openDanaRecord(page)
  await saveRecord(page, HELP_RECORD, 1)
  await saveRecord(page, CARD_RECORD, 2)
}

async function openWeekSheetFromRecord(page: Page): Promise<void> {
  await press(page, 'Choose records to print on My week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()
}

test('K1 the record screen opens from the California food screen, empty', async ({ page, a11y }) => {
  await openEmptyRecord(page)
  await expect(page).toHaveTitle(`Record what happened - ${name}`)
  await expect(main(page).getByText(NOT_YET, { exact: true })).toBeVisible()
  await expect(main(page).locator('input[type="file"]')).toHaveCount(0)
  await a11y.check('record/empty')
})

test('K2 a help record is saved, listed in words, and the form starts again', async ({ page, a11y }) => {
  await openDanaRecord(page)
  await saveRecord(page, HELP_RECORD, 1)
  const item = recordOf(page, 1)
  await expect(item).toContainText('Record 1: California, Online')
  await expect(item).toContainText(T1)
  await expect(page.getByRole('button', { name: 'Change record 1', exact: true })).toBeFocused()
  await expect(radios(page, 'What is this about?').getByRole('radio', { checked: true })).toHaveCount(0)
  // The line is shown only once a subject is chosen, and sits after Can I use it now? and before the card access.
  await expect(main(page).getByText(NEVER_CHANGES_MONEY, { exact: true })).toHaveCount(0)
  await choose(page, 'What is this about?', SUBJECT_LABEL.card)
  const line = main(page).getByText(NEVER_CHANGES_MONEY, { exact: true })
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
    for (const text of texts) await expect(main(page).getByText(text, { exact: true }), text).toBeVisible()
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
  await openFood(page, 'California · CalFresh')
  await page.getByLabel('ZIP code', { exact: true }).pressSequentially('94401')
  const link = main(page).getByRole('link', { name: /^Open BenefitsCal/ })
  await expect(link).toBeVisible()
  const opened = page.context().waitForEvent('page')
  await link.click()
  const tab = await opened
  await tab.close()
  await page.bringToFront()
  await openRecord(page)
  await expect(main(page).getByText(NOT_YET, { exact: true })).toBeVisible()
  await expect(main(page).getByText('Yes', { exact: false })).toHaveCount(0)
})

test('K4 a card record changes no balance, and only a new count adds the money', async ({ page, a11y }) => {
  a11y.notApplicable('K4 repeats the screens that K1 and K2 check')
  await enterMoney(page, '0', '50', 'Not available')
  await expect(usableRow(page)).toContainText('$0')
  await openRecord(page)
  await saveRecord(page, { ...CARD_RECORD, issued: "I don't know" }, 1)
  await backToPicture(page)
  await expect(usableRow(page)).toContainText('$0')
  await openRecord(page)
  await page.getByRole('button', { name: 'Change record 1', exact: true }).click()
  await choose(page, 'Has a check or transfer been issued?', 'Yes')
  await page.getByRole('button', { name: 'Write this record down', exact: true }).click()
  await expect(summary(page)).toHaveText('Record 1 saved.')
  await backToPicture(page)
  await expect(usableRow(page)).toContainText('$0')
  await openRecord(page)
  await press(page, 'Confirm card access again')
  await expect(heading(page, 'Update from today')).toBeFocused()
  await page.getByRole('checkbox', { name: /^Replace my count from/ }).check()
  const amount = (legend: string) =>
    page.getByRole('group', { name: legend, exact: true }).getByLabel('Amount in dollars')
  await amount('Cash').fill('50')
  await amount('Money on my release card').fill('0')
  await page.getByRole('radio', { name: 'Available', exact: true }).check()
  await press(page, 'Update my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(usableRow(page)).toContainText('$50')
  await expect(tray(page)).not.toContainText('does not include')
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
  await expect(usableRow(page)).toContainText('$0')
  await expect(tray(page)).toContainText('does not include: card money, access not confirmed')
})

test('K6 an approved, issued and usable answer changes no figure on Dana', async ({ page, a11y }) => {
  a11y.notApplicable('K6 repeats the screens that K1 and K2 check')
  await openDanaRecord(page)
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
  await expect(main(page)).toContainText(`${MINUS}$37 short`)
  await expect(main(page)).toContainText('Day 11, Fri Dec 11')
  await expect(main(page)).toContainText(`${MINUS}$7 short`)
  await press(page, 'Change my money and costs')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await expect(main(page)).toContainText('$6; Every day')
})

test('K7 each missing answer shows beside its field and moves focus there', async ({ page, a11y }) => {
  await openEmptyRecord(page)
  const save = page.getByRole('button', { name: 'Write this record down', exact: true })
  await save.click()
  await expect(summary(page)).toHaveText('1 thing to fix. Nothing is kept yet.')
  await expect(radios(page, 'What is this about?').getByRole('radio').first()).toBeFocused()
  await expect(page.getByText('Choose what this is about.', { exact: true })).toBeVisible()
  await expect(radios(page, 'What is this about?')).toHaveAttribute('aria-invalid', 'true')
  await a11y.check('record/error')
  await choose(page, 'What is this about?', SUBJECT_LABEL.assistance)
  await expect(page.getByText('Choose what this is about.', { exact: true })).toHaveCount(0)
  await save.click()
  await expect(summary(page)).toHaveText('1 thing to fix. Nothing is kept yet.')
  await expect(page.getByText('Choose the place.', { exact: true })).toBeVisible()
  await expect(radios(page, 'Which place?')).toHaveAttribute('aria-invalid', 'true')
  await expect(radios(page, 'Which place?').getByRole('radio').first()).toBeFocused()
  await choose(page, 'Which place?', 'California')
  await save.click()
  await expect(summary(page)).toHaveText('1 thing to fix. Nothing is kept yet.')
  await expect(page.getByText('Choose how, or choose Not sure.', { exact: true })).toBeVisible()
  await expect(radios(page, 'How did I do it?')).toHaveAttribute('aria-invalid', 'true')
  await expect(radios(page, 'How did I do it?').getByRole('radio').first()).toBeFocused()
})

test('K8 a date outside the plan is typed in a native date box', async ({ page, a11y }) => {
  a11y.notApplicable('K8 repeats the screens that K1 and K2 check')
  await openDanaRecord(page)
  await saveRecord(
    page,
    { subject: 'assistance', place: 'California', channel: 'Not sure', started: { typed: '2026-11-28' } },
    1,
  )
  await expect(recordOf(page, 1)).toContainText('Started: Yes, Sat Nov 28, 2026')
  await expect(recordOf(page, 1)).toContainText('Record 1: California')
  await page.getByRole('button', { name: 'Change record 1', exact: true }).click()
  await expect(page.getByLabel('Date I started', { exact: true })).toHaveAttribute('type', 'date')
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
  await expect(main(page).getByText(NEED_MONEY, { exact: true })).toBeVisible()
  await expect(main(page).getByRole('button', { name: 'Enter my money and costs', exact: true })).toBeVisible()
})

test('K10 a record is changed one fact at a time and removed at once', async ({ page, a11y }) => {
  a11y.notApplicable('K10 repeats the screens that K1 and K2 check')
  await openDanaRecord(page)
  await saveRecord(page, HELP_RECORD, 1)
  await page.getByRole('button', { name: 'Change record 1', exact: true }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'Change record 1', exact: true })).toBeVisible()
  await expect(radios(page, 'What is this about?').getByRole('radio').first()).toBeFocused()
  await choose(page, 'Did I start it?', 'No')
  await page.getByRole('button', { name: 'Write this record down', exact: true }).click()
  await expect(summary(page)).toHaveText('Record 1 saved.')
  await expect(recordOf(page, 1)).toContainText('Started: No; Reported submitted: Yes, date not known')
  await page.getByRole('button', { name: 'Remove record 1', exact: true }).click()
  await expect(main(page).getByText(NOT_YET, { exact: true })).toBeVisible()
  await expect(summary(page)).toHaveText('Record removed.')
  await expect(page.locator('#rec-list-heading')).toBeFocused()
})

test('K11 Confirm card access again opens Update from today with a count and Enter money and costs without one, and keeps the record', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('K11 repeats the screens that K1 and K2 check')
  // With a record saved and no count, the button opens Enter money and costs.
  await openEmptyRecord(page)
  await saveRecord(page, CARD_RECORD, 1)
  await press(page, 'Confirm card access again')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await page.goBack()
  await expect(heading(page, 'Record what happened')).toBeVisible()
  await expect(recordOf(page, 1)).toContainText('Record 1: Card balance return')
  // With a plan and a count in the session, it opens Update from today.
  await enterMoney(page, '0', '50', 'Not available')
  await openRecord(page)
  await saveRecord(page, CARD_RECORD, 1)
  await press(page, 'Confirm card access again')
  await expect(heading(page, 'Update from today')).toBeFocused()
  await page.goBack()
  await expect(heading(page, 'Record what happened')).toBeVisible()
  await expect(recordOf(page, 1)).toContainText('Record 1: Card balance return')
})

test('K12 Clear my work drops the record', async ({ page, a11y }) => {
  a11y.notApplicable('K12 repeats the screens that K1 and K2 check')
  await openEmptyRecord(page)
  await saveRecord(page, CARD_RECORD, 1)
  await press(page, 'Clear my work')
  await expect(heading(page, 'Clear my work')).toBeFocused()
  await press(page, 'Clear my work now')
  await expect(heading(page, 'No work is held on this page')).toBeFocused()
  await press(page, 'Back to start')
  await press(page, 'Start food assistance')
  await press(page, 'California · CalFresh')
  await openRecord(page)
  await expect(main(page).getByText(NOT_YET, { exact: true })).toBeVisible()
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
  await openDanaRecord(page)
  await a11y.check('record/empty')
  await saveRecord(page, HELP_RECORD, 1)
  await a11y.check('record/filled')
  await page.getByRole('button', { name: 'Write this record down', exact: true }).click()
  await expect(summary(page)).toHaveText('1 thing to fix. Nothing is kept yet.')
  await a11y.check('record/error')
})

test('K15 the tag over the heading reads FICTIONAL: DANA on the record screen, and the header does not', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('K15 repeats the empty screen that K14 checks')
  await openDanaRecord(page)
  await expect(page.locator('[data-fictional-tag]')).toHaveText('FICTIONAL: DANA')
  await expect(page.locator('header')).not.toContainText('FICTIONAL')
})

test('K16 Back from My week sheet shows the saved record and drops what was not saved', async ({ page, a11y }) => {
  a11y.notApplicable('K16 repeats the screens that K1 and K2 check')
  await openDanaRecord(page)
  await saveRecord(page, HELP_RECORD, 1)
  await typeRecord(page, { subject: 'assistance', note: 'not saved' })
  await openWeekSheetFromRecord(page)
  await page.goBack()
  await expect(heading(page, 'Record what happened')).toBeVisible()
  await expect(recordOf(page, 1)).toContainText('Record 1: California, Online')
  await expect(page.getByLabel('Note (optional)', { exact: true })).toHaveCount(0)
})

test('K17 six records fill the form away, and a saved record can still change', async ({ page, a11y }) => {
  a11y.notApplicable('K17 repeats the screens that K1 and K2 check')
  await openDanaRecord(page)
  for (let n = 1; n <= 6; n += 1) await saveRecord(page, { subject: 'card' }, n)
  await expect(main(page).getByText(FULL, { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Write this record down', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Change record 1', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Write this record down', exact: true })).toBeVisible()
})

/** With the focus on a day list, chooses the option by keyboard alone and asserts the chosen text. ArrowDown opens the
 *  native list in both browsers on macOS and Space inside a search opens it too, so the first letter of the option is
 *  pressed again and again: each press moves to the next option that starts with it. */
async function chooseByKeyboard(page: Page, label: string, option: string): Promise<void> {
  const list = page.getByLabel(label, { exact: true })
  await expect(list).toBeFocused()
  const selected = () =>
    list.evaluate((el) => (el instanceof HTMLSelectElement ? (el.selectedOptions[0]?.text ?? '') : ''))
  for (let step = 0; step < 20 && (await selected()) !== option; step += 1) {
    await page.keyboard.press(option.slice(0, 1))
  }
  await expect(list.locator('option:checked')).toHaveText(option)
}

test('K19 K2 with the keyboard alone at 360 wide', async ({ page, a11y }) => {
  await openDanaRecord(page)
  const focused = (label: string) =>
    page.evaluate((text) => {
      const active = document.activeElement
      if (!(active instanceof HTMLElement)) return false
      const group = active.closest('fieldset')?.querySelector('legend')?.textContent ?? ''
      const labelText =
        active instanceof HTMLInputElement || active instanceof HTMLSelectElement
          ? (active.labels?.[0]?.textContent ?? '')
          : ''
      return (active.textContent ?? '').trim() === text || group.trim() === text || labelText.trim() === text
    }, label)
  const reach = async (label: string): Promise<void> => {
    for (let step = 0; step < 60; step += 1) {
      await pressTab(page)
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
  await expect(summary(page)).toHaveText('Record 1 saved.')
  await expect(recordOf(page, 1)).toContainText(T1)
  await a11y.check('record/filled')
})

test('Y1 the action summaries box is last and unticked, and asks for a record', async ({ page, a11y }) => {
  a11y.notApplicable('Y1 repeats the week sheet screen that the week-sheet suite checks')
  await danaWithTwo(page)
  await openWeekSheetFromRecord(page)
  const last = boxes(page).getByRole('checkbox').last()
  await expect(last).toHaveAccessibleName(ACTION_BOX)
  await expect(last).not.toBeChecked()
  await expect(page.getByRole('group', { name: 'Which records print', exact: true })).toHaveCount(0)
  await last.check()
  const records = page.getByRole('group', { name: 'Which records print', exact: true })
  await expect(records.getByRole('checkbox')).toHaveCount(2)
  await expect(records.getByRole('checkbox').first()).toHaveAccessibleName('Record 1: California, Online')
  await press(page, 'Print this sheet')
  await expect(heading(page, 'My week sheet')).toBeVisible()
  await expect(page.locator('#actionRecords-error')).toHaveText(NO_RECORD)
  await expect(records.getByRole('checkbox').first()).toBeFocused()
  // A second press with nothing changed moves focus again.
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
  await danaWithTwo(page)
  await openWeekSheetFromRecord(page)
  for (const box of await boxes(page).getByRole('checkbox').all()) await box.uncheck()
  await expect(page.getByText('Choose at least one part to print.', { exact: true })).toBeVisible()
  await boxes(page).getByRole('checkbox', { name: ACTION_BOX, exact: true }).check()
  await expect(page.getByText(NO_RECORD, { exact: true }).locator('visible=true')).toHaveCount(1)
  await expect(page.getByText('Choose at least one part to print.', { exact: true })).toHaveCount(0)
})

async function previewTwo(page: Page): Promise<void> {
  await danaWithTwo(page)
  await openWeekSheetFromRecord(page)
  await boxes(page).getByRole('checkbox', { name: ACTION_BOX, exact: true }).check()
  const records = page.getByRole('group', { name: 'Which records print', exact: true })
  await records.getByRole('checkbox', { name: 'Record 1: California, Online', exact: true }).check()
  await records.getByRole('checkbox', { name: 'Record 2: Card balance return', exact: true }).check()
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
}

test('Y2 the preview holds the action lines, and the sheet prints on at most 5 pages', async ({ page, a11y }) => {
  a11y.notApplicable('Y2 repeats the preview that the week-sheet suite checks')
  await previewTwo(page)
  const sheet = sheetOf(page)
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
  await expect(page.locator('[data-sheet-footer]')).toContainText('Versions: california v2')
  // Ticket 60: a session with a record starts with the code box unticked, so the cap holds for the sheet as it starts. The pages
  // with the code ticked by hand are noted afterwards.
  await expect(boxes(page).getByRole('checkbox', { name: 'Code to continue later', exact: true })).not.toBeChecked()
  const pdf = await writePdf(page, 'artifacts/record-what-happened/y2-dana-records.pdf')
  if (pdf !== null) {
    expect(pdf.count).toBeLessThanOrEqual(PAGE_CAP)
    for (const text of pdf.pages) {
      expect(text).toContain(squash('Versions: california v2'))
      expect(text).toContain('FICTIONAL')
    }
  }
  await boxes(page).getByRole('checkbox', { name: 'Code to continue later', exact: true }).check()
  const withCode = await writePdf(page, 'artifacts/record-what-happened/y2-dana-records-with-code.pdf')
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
  await openDanaRecord(page)
  await saveRecord(page, { ...HELP_RECORD, note: 'Ask about the paper form' }, 1)
  await openWeekSheetFromRecord(page)
  await boxes(page).getByRole('checkbox', { name: ACTION_BOX, exact: true }).check()
  const records = page.getByRole('group', { name: 'Which records print', exact: true })
  await expect(page.getByRole('group', { name: 'Which notes print', exact: true })).toHaveCount(0)
  await records.getByRole('checkbox', { name: 'Record 1: California, Online', exact: true }).check()
  const notes = page.getByRole('group', { name: 'Which notes print', exact: true })
  await expect(notes.getByRole('checkbox', { name: 'Note for record 1', exact: true })).not.toBeChecked()
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
  await expect(sheetOf(page)).not.toContainText('Ask about the paper form')
  await notes.getByRole('checkbox', { name: 'Note for record 1', exact: true }).check()
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
  await expect(sheetOf(page)).toContainText('Ask about the paper form')
  const returned = page.locator('section[aria-labelledby="sheet-returnBlock"]')
  await expect(returned).not.toContainText('Ask about the paper form')
  await press(page, 'Copy by hand instead')
  await expect(heading(page, 'Copy by hand')).toBeVisible()
  await expect(main(page)).not.toContainText('Ask about the paper form')
})

test('Y4 Back from the preview shows the ticks as they were, and drops a removed record', async ({ page, a11y }) => {
  a11y.notApplicable('Y4 repeats the screens that the other rows check')
  await previewTwo(page)
  await press(page, 'Record what happened')
  await expect(heading(page, 'Record what happened')).toBeFocused()
  await press(page, 'Choose records to print on My week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()
  await expect(boxes(page).getByRole('checkbox', { name: ACTION_BOX, exact: true })).toBeChecked()
  const records = page.getByRole('group', { name: 'Which records print', exact: true })
  await expect(records.getByRole('checkbox', { checked: true })).toHaveCount(2)
  await press(page, 'Record what happened')
  await page.getByRole('button', { name: 'Remove record 2', exact: true }).click()
  await press(page, 'Choose records to print on My week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()
  await expect(records.getByRole('checkbox')).toHaveCount(1)
  await expect(records.getByRole('checkbox', { checked: true })).toHaveCount(1)
})

test('Y5 Dana with no record has the earlier boxes and the code box, a Record what happened button and a 5 page sheet, 4 without the code', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('Y5 repeats the week sheet screen that the week-sheet suite checks')
  await loadDana(page)
  await press(page, 'My week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()
  await expect(boxes(page).getByRole('checkbox')).toHaveCount(9)
  await expect(boxes(page).getByRole('checkbox', { name: ACTION_BOX, exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Record what happened', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
  // Ticket 60: the code box is ticked as the sheet starts, and Dana's sheet prints 5 pages with it and 4 without. It was 4 with it
  // after the shorter code of 2026-12-07 and is 5 again since stage D (the printed how-to names the square and the camera, and the
  // square is drawn): reported to the owner, week-sheet.spec.ts RZ7 and ticket 60 Question 8.
  const pdf = await writePdf(page, 'artifacts/record-what-happened/y5-dana-default.pdf')
  if (pdf !== null) expect(pdf.count).toBe(5)
  await boxes(page).getByRole('checkbox', { name: 'Code to continue later', exact: true }).uncheck()
  const without = await writePdf(page, 'artifacts/record-what-happened/y5-dana-default-no-code.pdf')
  if (without !== null) {
    expect(without.count).toBe(4)
    for (const text of without.pages) expect(text).toContain(squash('Self-prepared and user-reported'))
  }
})

test('Y6 the copy-by-hand view holds the action lines and not the section', async ({ page, a11y }) => {
  a11y.notApplicable('Y6 repeats the copy screen that the week-sheet suite checks')
  await previewTwo(page)
  await press(page, 'Copy by hand instead')
  await expect(heading(page, 'Copy by hand')).toBeVisible()
  const text = ((await main(page).textContent()) ?? '').replaceAll(/\s+/g, ' ')
  expect(text).toContain(`13. California, Online: ${T1}`)
  expect(text).toContain(`14. Card balance return: ${T2}`)
  expect(text).not.toContain('Action summaries')
})

test('Y7 the money picture prints on at most 3 pages and not the new button', async ({ page, a11y }) => {
  a11y.notApplicable('Y7 repeats the money picture that the money-calendar suite checks')
  await loadDana(page)
  await expect(page.getByRole('button', { name: 'Record what happened', exact: true })).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  const pdf = await writePdf(page, 'artifacts/record-what-happened/y7-dana-picture.pdf')
  await page.emulateMedia({ media: 'screen' })
  if (pdf !== null) {
    expect(pdf.count).toBeLessThanOrEqual(3)
    for (const text of pdf.pages) expect(text).not.toContain(squash('Record what happened'))
  }
})

test('the record screen leaves no typed value in the address or the history state', async ({ page, a11y }) => {
  a11y.notApplicable('the guard rows of the privacy-guard suite check this screen too')
  await openDanaRecord(page)
  await saveRecord(page, { ...HELP_RECORD, note: 'Ask about the paper form' }, 1)
  expect(page.url()).toBe('http://127.0.0.1:4173/')
  expect(JSON.stringify(await state(page))).not.toContain('paper form')
  expect(await printCalls(page)).toBe(0)
})

test('the record screen opens from the Somewhere else food screen and names its channel', async ({ page, a11y }) => {
  a11y.notApplicable('K1 checks the empty record screen')
  await openFood(page, 'Somewhere else')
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
