// e2e/wren-marks-credit.spec.ts
// Browser suite wren-marks-credit: rows HM1 to HM7, AX2, AX8, PR1 (marks) of stage D, rows CR1, CR2, OG11, OO3 hop of
// stage F, and clear-button arrives with a drafted card bill (ticket 58). Runs in Chromium and WebKit on the built out/.
import { creditReader } from '../src/packages/content/index.ts'
import { firstStaleDay } from '../src/packages/content/register-dates.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { ENTER_HEADING, START_HEADING, heading, openAt, z0, z1 } from './support/a11y-states.ts'
import { openEnter } from './support/open-enter.ts'
import { fillBill, saveBillForm } from './support/typed-card-bill.ts'
import { press } from './support/typed-dana.ts'
import { openGuided } from './support/typed-guided.ts'
import { askWren, card, closeButton, log, openWren, panel, showMe, target, wrenHeading } from './support/wren.ts'

test.use({ viewport: { width: 1280, height: 900 } })

const DAY_1 = '2026-12-01'
const CREDIT_HEADING = 'Credit & identity.'
const CARD_BILL_HEADING = 'A lower payment.'
const marks = (page: Page) => page.locator('[data-help-mark]')

async function openEnterWithCost(page: Page): Promise<void> {
  await openAt(page, DAY_1)
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
  await page.locator('#chk-card').check({ force: true })
  await page.locator('#chk-bills').check({ force: true })
  await page.locator('main summary', { hasText: /^Plan dates/ }).click()
  await press(page, 'Add a cost')
}

async function openGlossary(page: Page, day = '2026-12-06'): Promise<void> {
  await openAt(page, day)
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(4).click()
  await expect(heading(page, CREDIT_HEADING)).toBeFocused()
  await press(page, 'Credit report words')
  await expect(page.getByRole('heading', { level: 2, name: 'The words a report uses' })).toBeVisible()
}

test.describe('stage D "?" word marks and Words on this screen', () => {
  test('HM1 and AN6 exact "?" counts and accessible names on Enter, picture and guided start', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('HM1 counts marks; HM2 and AX1 run axe on the screens and open panel')
    await openEnterWithCost(page)
    const enterMarks = marks(page)
    await expect(enterMarks).toHaveCount(4)
    expect(await enterMarks.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label')))).toEqual([
      'What does card access mean?',
      'What does can be paid by mean?',
      'What does Day 1 mean?',
      'What does plan end mean?',
    ])

    await z1(page)
    // Third-build Spending Plan uses the (i) info button and Wren dock rather than inline "?" marks.
    await expect(marks(page)).toHaveCount(0)

    await openGuided(page)
    const guidedMarks = marks(page)
    await expect(guidedMarks).toHaveCount(1)
    await expect(guidedMarks.first()).toHaveAttribute('aria-label', 'What does Day 1 mean?')
  })

  test('HM2, HM3, HM4, HM5 and AX1 pressing a "?" opens Wren with Word tag, focuses heading, returns focus on close, clicking label focuses input, and second "?" adds to same panel', async ({
    page,
    a11y,
  }) => {
    await openEnterWithCost(page)

    // HM4: clicking the Day 1 label does NOT open Wren (CustomCalendarPicker uses button #start).
    await page.getByText('Day 1: the day I counted this money', { exact: true }).click()
    await expect(panel(page)).toHaveCount(0)

    // HM2: pressing the Day 1 "?" opens Wren on W13 under the Word tag with Show me and heading focus.
    const day1Mark = page.getByRole('button', { name: 'What does Day 1 mean?', exact: true })
    await day1Mark.click()
    await expect(panel(page)).toBeVisible()
    await expect(wrenHeading(page)).toBeFocused()
    await expect(log(page)).toContainText('What does Day 1 mean?')
    await expect(log(page)).toContainText('Word')
    await expect(log(page)).toContainText('Day 1 is the day you count this money. The calendar starts there.')
    await expect(showMe(page)).toHaveCount(1)
    await a11y.check('enter/wren-answer')

    // HM3: closing returns focus to that "?".
    await page.keyboard.press('Escape')
    await expect(panel(page)).toHaveCount(0)
    await expect(day1Mark).toBeFocused()

    // HM5: reopen Wren (still holding turn 1) and press plan end "?" while panel is already open -> second turn in the same panel.
    await openWren(page)
    await expect(panel(page)).toHaveCount(1)
    const planEndMark = page.getByRole('button', { name: 'What does plan end mean?', exact: true })
    await planEndMark.focus()
    await page.keyboard.press('Enter')
    await expect(panel(page)).toHaveCount(1)
    await expect(log(page).locator('[data-turn]')).toHaveCount(2)
    await expect(log(page)).toContainText('When does my plan end?')
    await expect(log(page)).toContainText('The plan end is the last day the calendar covers.')
    await closeButton(page).click()
    await expect(panel(page)).toHaveCount(0)
    await expect(planEndMark).toBeFocused()
  })

  test('HM6 and AX2 at 320 by 640 every "?" is at least 44 by 44 with zero horizontal scroll', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('HM6 checks 320x640 target sizes and overflow across all four screens with marks')
    await page.setViewportSize({ width: 320, height: 640 })

    for (const [label, reach, count] of [
      ['enter', openEnterWithCost, 4],
      ['guided', openGuided, 1],
      ['credit-route', openGlossary, 6],
    ] as const) {
      await reach(page)
      const list = marks(page)
      await expect(list, label).toHaveCount(count)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
        `${label} overflow`,
      ).toBe(0)
      for (let i = 0; i < count; i += 1) {
        const box = await list.nth(i).boundingBox()
        expect(box, `${label} mark ${i}`).not.toBeNull()
        expect(box?.width ?? 0, `${label} mark ${i} width`).toBeGreaterThanOrEqual(44)
        expect(box?.height ?? 0, `${label} mark ${i} height`).toBeGreaterThanOrEqual(44)
      }
    }
  })

  test('HM7 two open costs on Enter still have four "?" marks, one enter-permitted, and unchanged group names', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('HM7 checks repeated-word placement and group names')
    await openAt(page, DAY_1)
    await openEnter(page)
    await page.locator('#chk-card').check({ force: true })
    await page.locator('#chk-bills').check({ force: true })
    await page.locator('main summary', { hasText: /^Plan dates/ }).click()
    await press(page, 'Add a cost')
    await press(page, 'Add a cost')
    await press(page, 'See my spending plan')

    const groups = page.getByRole('radiogroup', { name: 'Can be paid by', exact: true })
    await expect(groups).toHaveCount(2)
    await expect(marks(page)).toHaveCount(4)
    await expect(page.getByRole('button', { name: 'What does can be paid by mean?', exact: true })).toHaveCount(1)
    await expect(target(page, 'enter-permitted')).toHaveCount(1)
    await expect(groups.first().locator('[data-help-mark="W22"]')).toHaveCount(1)
    await expect(groups.nth(1).locator('[data-help-mark]')).toHaveCount(0)
  })

  test('AX8 "?" opens with both Enter and Space, Words on this screen chips work, and print hides marks', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('AX8 checks keyboard activation and print media hiding')
    await openEnterWithCost(page)

    // Opening from dock with an empty log shows "Words on this screen" chips (terms) that answer with the Word tag.
    await openWren(page)
    await expect(panel(page).getByText('Words on this screen', { exact: true })).toBeVisible()
    for (const term of ['Day 1', 'plan end', 'card access', 'can be paid by']) {
      await expect(panel(page).getByRole('button', { name: term, exact: true })).toBeVisible()
    }
    await panel(page).getByRole('button', { name: 'card access', exact: true }).click()
    await expect(log(page)).toContainText('Word')
    await expect(log(page)).toContainText('Card access says whether you can use the money on the card today.')
    await page.keyboard.press('Escape')

    const day1Mark = page.getByRole('button', { name: 'What does Day 1 mean?', exact: true })
    await day1Mark.focus()
    await page.keyboard.press('Enter')
    await expect(panel(page)).toBeVisible()
    await expect(wrenHeading(page)).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(day1Mark).toBeFocused()

    await page.keyboard.press('Space')
    await expect(panel(page)).toBeVisible()
    await expect(wrenHeading(page)).toBeFocused()
    await page.keyboard.press('Escape')

    // PR1: every "?" mark computes display: none in print.
    await page.emulateMedia({ media: 'print' })
    const displays = await marks(page).evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).display))
    expect(displays).toEqual(['none', 'none', 'none', 'none'])
  })
})

test.describe('stage F credit integration and card-bill clear-button arrives', () => {
  test('CR1 on credit-route step 4 with ready reader, all six "?" marks open exact creditReader meanings and Show me rings each word', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('CR1 tests credit word definitions and marks; AX1 in wren-screens checks credit-route')
    const ready = creditReader('2026-12-06')
    if (ready === null || !('words' in ready)) throw new Error('expected ready creditReader')

    await openGlossary(page, '2026-12-06')
    await expect(marks(page)).toHaveCount(6)

    for (const { word, meaning } of ready.words) {
      const btn = page.getByRole('button', { name: `What does ${word} mean?`, exact: true })
      await btn.click()
      await expect(panel(page)).toBeVisible()
      await expect(log(page)).toContainText('Word')
      await expect(log(page)).toContainText(meaning)
      await showMe(page).last().click()
      await expect(card(page)).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(panel(page)).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(btn).toBeFocused()
    }
  })

  test('CR2 when creditReader is stale, W61 to W66 return W-U21 with no "?" marks and no Show me', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('CR2 tests stale fallback behaviour of credit words')
    const staleDay = firstStaleDay('credit-reader')
    await openAt(page, staleDay)
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(4).click()
    await expect(heading(page, CREDIT_HEADING)).toBeFocused()
    await expect(marks(page)).toHaveCount(0)

    await openWren(page)
    for (const chip of ['What is a credit bureau?', 'What is a freeze?', 'What is a fraud alert?']) {
      await panel(page).getByRole('button', { name: chip, exact: true }).click()
      await expect(log(page)).toContainText(
        "I cannot show this word's meaning right now. The credit section lists official sources for it.",
      )
      await expect(showMe(page)).toHaveCount(0)
    }
    await page.keyboard.press('Escape')

    await page.getByRole('button', { name: 'Get my free credit reports' }).click()
    await expect(heading(page, 'See my credit report')).toBeFocused()
    await expect(marks(page)).toHaveCount(0)
    await openWren(page)
    await expect(panel(page).getByText('Words on this screen', { exact: true })).toHaveCount(0)
  })

  test('OO3 refusal hops to Credit and identity and rings What brings you here?, and OG11 maps Fraud alert on credit only', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('OO3 and OG11 check refusal hop and site label mapping')
    await z0(page)
    await openWren(page)
    await askWren(page, 'fraud alert')
    await expect(log(page)).toContainText(
      'I do not have a written answer about fraud or scams. The credit section lists the official places to report identity theft.',
    )
    const hop = panel(page).getByRole('button', { name: 'Take me to Credit and identity and show me', exact: true })
    await expect(hop).toHaveCount(1)
    await hop.click()
    await expect(heading(page, CREDIT_HEADING)).toBeVisible()
    await expect(card(page)).toBeVisible()
    await expect(target(page, 'credit-questions')).toBeInViewport()
    await page.keyboard.press('Escape')
    await expect(panel(page)).toBeVisible()

    // OG11: exact "fraud alert" on credit maps to W66 (not OO3).
    await askWren(page, 'fraud alert')
    await expect(log(page)).toContainText('A note on your file that makes creditors take steps to verify who you are.')
  })

  test('drafted card bill alone counts as held work so Wren offers Clear my work hop from Start', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('checks Clear my work hop arrival rule for cardBill draft')
    await z0(page)
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(3).click()
    await expect(heading(page, CARD_BILL_HEADING)).toBeFocused()
    await fillBill(page, {
      kind: 'Credit card minimum',
      issuer: "The card's issuer",
      amount: '40',
      dueDate: '2026-12-09',
      permitted: 'Cash only',
    })
    await saveBillForm(page)
    await page.locator('[data-guide-header] header button').click()
    await expect(heading(page, START_HEADING)).toBeFocused()
    await openWren(page)
    await askWren(page, 'clear my work')
    await expect(
      panel(page).getByRole('button', { name: 'Take me to Clear my work and show me', exact: true }),
    ).toHaveCount(1)
  })
})
