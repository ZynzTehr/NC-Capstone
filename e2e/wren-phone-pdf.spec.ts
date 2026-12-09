// e2e/wren-phone-pdf.spec.ts
// Browser suite wren-phone-pdf: the four answers the owner approved on 2026-12-08 (ticket 58, stage answers-2, ids W70 to W73), in
// Chromium and WebKit, on the built `out/` folder under the privacy guard. Each row asks Wren the question on the screen it is for,
// as a person types it, sees the owner's words in the log and, where the answer has a thing to point at, presses Show me and sees
// the ring around it. Day 1 is Tue Dec 1, 2026 and the clock is fixed. The words below are the owner's approval, written out here so
// a change to the data is seen.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { heading, z0, z1, z4 } from './support/a11y-states.ts'
import { press } from './support/typed-dana.ts'
import { askWren, boxOf, card, gotIt, log, openWren, panel, showMe, target } from './support/wren.ts'

test.use({ viewport: { width: 1280, height: 900 } })

const A =
  'On your phone, open this site and choose Continue my work, then Scan a code. Point it at the square on this screen or your sheet.'
const B =
  'Press Print this sheet, then choose Save as PDF as the printer. On a shared computer, delete the file when you are done.'
const C = 'At a library, ask a library worker to help you print. Or use Copy by hand to write the lines down.'
const D = 'Type the words from your sheet, or choose Scan a code to read its square.'

const toContinue = async (page: Page): Promise<void> => {
  await z0(page)
  await press(page, 'Continue my work')
  await expect(heading(page, 'Continue my work')).toBeFocused()
}
const toPicture = z1
const toWeekSheet = async (page: Page): Promise<void> => {
  await z1(page)
  await press(page, 'My week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()
}
const toBlankSheet = async (page: Page): Promise<void> => {
  await z0(page)
  await press(page, 'Print a blank week sheet')
  await expect(page.getByRole('button', { name: 'Print this sheet', exact: true })).toBeVisible()
}
const toCopy = async (page: Page): Promise<void> => {
  await toWeekSheet(page)
  await press(page, 'Copy by hand instead')
}
const toRequest = async (page: Page): Promise<void> => {
  await z4(page)
  await press(page, 'Prepare a request for Family contribution')
  await expect(heading(page, 'Prepare my request')).toBeFocused()
}

/** Opens Wren, types the question, and waits for the owner's words in the log. */
async function ask(page: Page, typed: string, words: string): Promise<void> {
  await openWren(page)
  await askWren(page, typed)
  await expect(log(page)).toContainText(words)
}

/** Presses Show me and checks the ring is around the target, the card says the line, and Escape brings the panel back. */
async function pointAt(page: Page, id: string, line: string): Promise<void> {
  await showMe(page).click()
  await expect(card(page)).toBeVisible()
  await expect(card(page)).toContainText(line)
  await expect(gotIt(page)).toBeFocused()
  await expect(target(page, id)).toHaveCount(1)
  await expect(target(page, id)).toBeInViewport()
  const box = await boxOf(page, `[data-help="${id}"]`)
  const around = await boxOf(page, '[data-wren="ring"]')
  expect(Math.abs(around.x - (box.x - 8))).toBeLessThanOrEqual(1)
  expect(Math.abs(around.y - (box.y - 8))).toBeLessThanOrEqual(1)
  expect(Math.abs(around.width - (box.width + 16))).toBeLessThanOrEqual(1)
  expect(Math.abs(around.height - (box.height + 16))).toBeLessThanOrEqual(1)
  await page.keyboard.press('Escape')
  await expect(card(page)).toHaveCount(0)
  await expect(panel(page)).toBeVisible()
}

const noButton = async (page: Page): Promise<void> => {
  expect(await showMe(page).count()).toBe(0)
  expect(
    await panel(page)
      .getByRole('button', { name: /^Take me to/ })
      .count(),
  ).toBe(0)
}

test.describe('PH1 moving work to a phone (W70)', () => {
  test('on Continue my work, Show me rings Scan a code, which is the label the answer names', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('PH1 reads the answer and the ring; AX1 of wren-screens checks Continue in each Wren state')
    await toContinue(page)
    // ST3 for W70: the labels it names are on Continue.
    await expect(heading(page, 'Continue my work')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Scan a code', exact: true })).toBeVisible()
    await ask(page, 'how do i get this on my phone', A)
    await expect(target(page, 'continue-scan')).toHaveText('Scan a code')
    await pointAt(page, 'continue-scan', 'Press this to scan a code.')
  })
  test('the chip asks the same question and gets the same answer', async ({ page, a11y }) => {
    a11y.notApplicable('PH1 reads the answer; AX1 of wren-screens checks Continue in each Wren state')
    await toContinue(page)
    await openWren(page)
    // The new questions are under More questions, which shows after a first answer.
    await panel(page).getByRole('button', { name: 'How do I use my sheet here?', exact: true }).click()
    await panel(page).getByRole('button', { name: 'More questions', exact: true }).click()
    await panel(page).getByRole('button', { name: 'How do I move my work to my phone?', exact: true }).click()
    await expect(log(page)).toContainText(A)
    await pointAt(page, 'continue-scan', 'Press this to scan a code.')
  })
  test('on the money picture the answer is there and has no Show me, because no approved line fits the code card', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('PH1 reads the answer; AX1 of wren checks the picture in each Wren state')
    await toPicture(page)
    await ask(page, 'how do i get this on my phone', A)
    await noButton(page)
  })
  test('from Start the answer offers to take the person to Continue my work and ring Scan a code', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('PH1 reads the hop; CX8 of wren-screens checks the hop on another screen')
    await z0(page)
    await ask(page, 'how do i move my work to my phone', A)
    await panel(page).getByRole('button', { name: 'Take me to Continue my work and show me', exact: true }).click()
    await expect(heading(page, 'Continue my work')).toBeVisible()
    await expect(card(page)).toContainText('Press this to scan a code.')
    await expect(target(page, 'continue-scan')).toBeInViewport()
  })
})

test.describe('PH1b no hop to a Continue that holds no Scan a code (review round 2, finding 5)', () => {
  test('with work held, the answer on My week sheet is in words and offers no way to Continue my work', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('PH1b reads the answer and that no button is offered; AX1 of wren-screens checks the states')
    await toWeekSheet(page)
    await ask(page, 'how do i get this on my phone', A)
    await noButton(page)
  })
})

test.describe('PH2 saving a PDF (W71)', () => {
  test('on My week sheet, Show me rings Print this sheet', async ({ page, a11y }) => {
    a11y.notApplicable(
      'PH2 reads the answer and the ring; AX1 of wren-screens checks the week sheet in each Wren state',
    )
    await toWeekSheet(page)
    await ask(page, 'can i save a pdf', B)
    await expect(target(page, 'sheet-print')).toHaveText('Print this sheet')
    await pointAt(page, 'sheet-print', 'Press this to print.')
  })
  test('on the sheet preview, Show me rings Print this sheet', async ({ page, a11y }) => {
    a11y.notApplicable('PH2 reads the answer and the ring; AX1 of wren-screens checks the preview in each Wren state')
    await toBlankSheet(page)
    await ask(page, 'can i save a pdf', B)
    await pointAt(page, 'sheet-print', 'Press this to print.')
  })
})

test.describe('PH3 no printer (W72)', () => {
  test('on My week sheet and on the blank sheet preview, Show me rings Print this sheet', async ({ page, a11y }) => {
    a11y.notApplicable('PH3 reads the answer and the ring; AX1 of wren-screens checks these screens in each Wren state')
    await toWeekSheet(page)
    await ask(page, 'i have no printer', C)
    await pointAt(page, 'sheet-print', 'Press this to print.')
    await toBlankSheet(page)
    await ask(page, 'where can i print', C)
    await pointAt(page, 'sheet-print', 'Press this to print.')
  })
  test('on Copy by hand the answer is there, and there is no print button to ring', async ({ page, a11y }) => {
    a11y.notApplicable('PH3 reads the answer; AX1 of wren-screens checks Copy by hand in each Wren state')
    await toCopy(page)
    await ask(page, 'i have no printer', C)
    await noButton(page)
  })
  test('on the request, Show me rings the print button of the request', async ({ page, a11y }) => {
    a11y.notApplicable('PH3 reads the answer and the ring; AX1 of wren-screens checks the request in each Wren state')
    await toRequest(page)
    await ask(page, 'is there a library that can print this', C)
    await expect(target(page, 'request-print')).toHaveCount(1)
    await pointAt(page, 'request-print', 'Press this to print.')
  })
})

test.describe('PH4 the code on Continue (W73)', () => {
  test('the answer is there with no Show me, and the numbered values stay their own answer', async ({ page, a11y }) => {
    a11y.notApplicable('PH4 reads the answer; AX1 of wren-screens checks Continue in each Wren state')
    await toContinue(page)
    await ask(page, 'how do i use my code', D)
    await noButton(page)
    await askWren(page, 'numbered values')
    await expect(log(page)).toContainText(
      'You can also type the numbered values from the box "To continue on the website". Nothing is kept on this device.',
    )
  })
})
