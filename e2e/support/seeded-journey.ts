// e2e/support/seeded-journey.ts
// The seeded journey: types seeds into every field the build has and walks the screens that hold them.
// `privacy-guard` runs it as its own test. `privacy-audit` runs it first and then goes on to the screens it leaves.
import { expect } from '../privacy-guard.ts'
import type { Guard, Page } from '../privacy-guard.ts'
import type { A11y } from '../accessibility-fixture.ts'
import { openNoteDown } from './note-down.ts'
import { chooseIncomeKind } from './typed-income.ts'

type JourneyArgs = [Page, Guard, Pick<A11y, 'check'>, string]

async function typeSeedCost(page: Page, label: string, amount: string, day: string, kind: string): Promise<void> {
  await page.getByRole('button', { name: 'Add a cost', exact: true }).click()
  const cost = page.getByRole('group', { name: 'Cost', exact: true })
  await cost.getByLabel('What it is', { exact: true }).fill(label)
  await cost.getByRole('group', { name: 'Amount', exact: true }).getByLabel('Amount in dollars').fill(amount)
  await cost.getByLabel('Day', { exact: true }).selectOption({ label: day })
  await cost.getByRole('radio', { name: 'Cash only', exact: true }).check()
  await cost.getByRole('radio', { name: kind, exact: true }).check()
  if (kind === 'Credit card minimum') {
    await cost.getByRole('radio', { name: "The card's issuer", exact: true }).check()
  }
}

/** The last argument is the origin followed by a slash, for example `http://127.0.0.1:4173/`. */
export async function seededJourney(...[page, guard, a11y, origin]: JourneyArgs): Promise<void> {
  await guard.step('open the start page', async () => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })
  expect(await guard.problems()).toEqual([]) // G1
  expect(page.url()).toBe(origin)
  const state = await page.evaluate(() => history.state as unknown)
  expect(state).toEqual({ app: true, screen: 'start', load: expect.stringMatching(/^[0-9a-f]{16}$/) })
  await a11y.check('start/empty')

  await guard.step('open the guided start, look at step 2, and skip to the entry screen', async () => {
    await page.getByRole('button', { name: 'Work on my money', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'A few questions first' })).toBeFocused()
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Release card', exact: true })).toBeFocused()
  })
  // Step 2 arrives with Release card open, so the check sees its fields.
  await expect(page.getByRole('button', { name: 'Release card', exact: true })).toHaveAttribute('aria-expanded', 'true')
  await a11y.check('guided/empty')
  await guard.step('type a seed into the income step, and go back to the first step', async () => {
    for (let step = 2; step < 5; step += 1) await page.getByRole('button', { name: 'Next', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Pay from a job', exact: true })).toBeFocused()
    // The income step arrives with Pay from a job open.
    await expect(page.getByRole('button', { name: 'Pay from a job', exact: true })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    await page
      .getByRole('group', { name: 'Pay from a job', exact: true })
      .getByRole('group', { name: 'Amount', exact: true })
      .getByLabel('Amount in dollars')
      .fill('412.77')
    for (let step = 5; step > 1; step -= 1) await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(page.getByRole('heading', { level: 2, name: 'Taking stock' })).toBeFocused()
  })
  await guard.step('open the entry screen', async () => {
    await page.getByRole('button', { name: 'Skip the questions and enter my money', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Enter money and costs' })).toBeFocused()
  })
  await a11y.check('enter/empty')
  await guard.step('type the seeds', async () => {
    const amount = (legend: string) =>
      page.getByRole('group', { name: legend, exact: true }).getByLabel('Amount in dollars')
    await amount('Cash').fill('731.19')
    await amount('Money on my release card').fill('268.43')
    await page.getByRole('radio', { name: 'Available', exact: true }).check()
    await openNoteDown(page)
    await page.getByLabel('Time I counted it (optional)', { exact: true }).fill('SEED-TIME-R4')
    await page.getByRole('button', { name: 'Add a withdrawal', exact: true }).click()
    await page.getByLabel('Day I took the cash out', { exact: true }).selectOption({ index: 1 })
    await amount('Cash I received').fill('417.07')
    await amount('Fee').fill('113.61')
    await page.getByRole('radio', { name: 'Yes, already included', exact: true }).check()
    await page.getByRole('button', { name: 'Add pay I expect', exact: true }).click()
    await chooseIncomeKind(page)
    await amount('Amount').fill('592.83')
    // A second income (ticket 54): its own kind, How often and seed.
    await page.getByRole('button', { name: 'Add pay I expect', exact: true }).click()
    const second = page.getByRole('group', { name: 'Pay I expect, 2 of 2', exact: true })
    await chooseIncomeKind(second, 'Unemployment', 'Every week')
    await second
      .getByRole('group', { name: 'Amount each payment', exact: true })
      .getByLabel('Amount in dollars')
      .fill('538.61')
    await page.getByRole('button', { name: 'Add a cost', exact: true }).click()
    const cost = page.getByRole('group', { name: 'Cost', exact: true })
    await cost.getByLabel('What it is', { exact: true }).fill('SEED-LABEL-KQ7')
    await cost.getByRole('group', { name: 'Amount', exact: true }).getByLabel('Amount in dollars').fill('186.57')
    await cost.getByLabel('Day', { exact: true }).selectOption({ index: 1 })
    await cost.getByRole('radio', { name: 'Cash only', exact: true }).check()
    await cost.getByRole('radio', { name: 'Household payment I choose to make', exact: true }).check()
  })
  await a11y.check('enter/filled')
  await guard.step('review the money picture', async () => {
    await page.getByRole('button', { name: 'Review my money picture', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Will my money last?' })).toBeFocused()
  })
  expect(page.url()).toBe(origin)
  expect(await guard.problems()).toEqual([])
  await a11y.check('picture/filled')

  await guard.step('prepare, save and print a request', async () => {
    await page.evaluate(() => {
      window.print = () => undefined
    })
    await page.getByRole('button', { name: 'Prepare a request for SEED-LABEL-KQ7', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Prepare my request' })).toBeFocused()
    await page.getByRole('radio', { name: 'A family member', exact: true }).check()
    await page.getByRole('radio', { name: 'Pay part now and the rest on a later day', exact: true }).check()
    await page
      .getByRole('group', { name: 'Part I can pay on the original day', exact: true })
      .getByLabel('Amount in dollars')
      .fill('129.38')
    await page.getByLabel('Day I can pay the rest', { exact: true }).selectOption({ index: 1 })
    await page.getByLabel('My request, in my own words', { exact: true }).fill('SEED-WORDS-V2')
    await page.getByRole('radio', { name: 'They agreed to something different', exact: true }).check()
    await page.getByRole('radio', { name: 'They agreed to part now and the rest on a later day', exact: true }).check()
    await page
      .getByRole('group', { name: 'Part they agreed to on the original day', exact: true })
      .getByLabel('Amount in dollars')
      .fill('141.76')
    await page.getByLabel('Day they agreed to for the rest', { exact: true }).selectOption({ index: 1 })
    await page.getByRole('button', { name: 'Save without printing', exact: true }).click()
    await expect(page.locator('main output')).toHaveText('Saved.')
    await a11y.check('request/filled')
    await page.getByRole('button', { name: 'Print my request', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'My request' })).toBeFocused()
    await page.getByRole('button', { name: 'Print this sheet', exact: true }).click()
    await page.getByRole('button', { name: 'Back to my request', exact: true }).click()
    await page.getByRole('button', { name: 'Back to my money picture', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Will my money last?' })).toBeFocused()
  })

  await guard.step('update from today', async () => {
    const amount = (legend: string) =>
      page.getByRole('group', { name: legend, exact: true }).getByLabel('Amount in dollars')
    await page.getByRole('button', { name: 'Update from today', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Update from today' })).toBeFocused()
    // The journey runs on the device clock and today is Day 1 of the seeded plan, so this count has the same day.
    await page.getByRole('checkbox', { name: /^Replace my count from/ }).check()
    await amount('Cash').fill('352.64')
    await amount('Money on my release card').fill('149.82')
    await page.getByRole('radio', { name: 'Available', exact: true }).check()
    await page.getByLabel('Time I counted it (optional)', { exact: true }).fill('SEED-TIME-U9')
    const withdrawals = page.locator('section[aria-labelledby="update-withdrawals"]')
    for (const included of await withdrawals.getByRole('radio', { name: 'Yes, already included', exact: true }).all())
      await included.check()
    const paid = page.getByRole('group', { name: "Which of today's costs are paid?", exact: true })
    for (const box of await paid.getByRole('checkbox').all()) await box.check()
    await page.getByRole('button', { name: 'Update my money picture', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Will my money last?' })).toBeFocused()
  })

  await guard.step('open my week sheet', async () => {
    await page.getByRole('button', { name: 'My week sheet', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'My week sheet' })).toBeFocused()
  })
  await guard.step('tick every section', async () => {
    const boxes = page.getByRole('group', { name: 'What prints on my sheet' }).getByRole('checkbox')
    const total = await boxes.count()
    for (let index = 0; index < total; index += 1) await boxes.nth(index).check()
  })
  await guard.step('open the preview and print it', async () => {
    await page.evaluate(() => {
      window.print = () => undefined
    })
    await expect(page.getByRole('button', { name: 'Print this sheet', exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Print this sheet', exact: true }).click()
  })
  await guard.step('copy by hand', async () => {
    await page.getByRole('button', { name: 'Copy by hand instead', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Copy by hand' })).toBeVisible()
  })
  await guard.step('go back', async () => {
    await page.goBack()
    await expect(page.getByRole('button', { name: 'Print this sheet', exact: true })).toBeVisible()
  })

  await guard.step('record a note', async () => {
    await page.getByRole('button', { name: 'Record what happened', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Record what happened' })).toBeFocused()
    const choose = (legend: string, label: string) =>
      page
        .getByRole('radiogroup', { name: legend, exact: true })
        .getByRole('radio', { name: label, exact: true })
        .check()
    await choose('What is this about?', 'Applying for help from an agency')
    await choose('Which place?', 'Somewhere else')
    await choose('How did I do it?', "Find my state's agency")
    await page.getByLabel('Note (optional)', { exact: true }).fill('SEED-NOTE-W9')
    await page.getByRole('button', { name: 'Write this record down', exact: true }).click()
    await expect(page.locator('main output')).toHaveText('Record 1 saved.')
  })
  await a11y.check('record/filled')
  await guard.step('choose the record and its note', async () => {
    await page.getByRole('button', { name: 'Choose records to print on My week sheet', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'My week sheet' })).toBeFocused()
    const boxes = page.getByRole('group', { name: 'What prints on my sheet' }).getByRole('checkbox')
    const total = await boxes.count()
    for (let index = 0; index < total; index += 1) await boxes.nth(index).check()
    await page
      .getByRole('group', { name: 'Which records print', exact: true })
      .getByRole('checkbox', { name: "Record 1: Somewhere else, Find my state's agency", exact: true })
      .check()
    await page
      .getByRole('group', { name: 'Which notes print', exact: true })
      .getByRole('checkbox', { name: 'Note for record 1', exact: true })
      .check()
    await expect(page.getByRole('button', { name: 'Print this sheet', exact: true })).toBeVisible()
    await expect(page.getByText('SEED-NOTE-W9', { exact: true })).toBeVisible()
  })
  await guard.step('print and copy the record', async () => {
    await page.getByRole('button', { name: 'Print this sheet', exact: true }).click()
    await page.getByRole('button', { name: 'Copy by hand instead', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Copy by hand' })).toBeVisible()
    await expect(page.locator('main')).not.toContainText('SEED-NOTE-W9')
  })
  await guard.step('clear my work and open Continue my work', async () => {
    await page.getByRole('button', { name: 'Clear my work', exact: true }).click()
    await page.getByRole('button', { name: 'Clear my work now', exact: true }).click()
    await page.getByRole('button', { name: 'Back to start', exact: true }).click()
    await page.getByRole('button', { name: 'Continue my work', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Continue my work' })).toBeFocused()
  })
  const amountIn = (legend: string) =>
    page.getByRole('group', { name: legend, exact: true }).getByLabel('Amount in dollars')
  await guard.step('type the balances', async () => {
    await page.getByLabel('Line 1: Plan start, Day 1', { exact: true }).fill('2026-12-01')
    await page.getByLabel('Line 3: Balances counted on', { exact: true }).selectOption({ label: 'Day 1, Tue Dec 1' })
    await amountIn('Line 4: Cash').fill('905.31')
    await amountIn('Line 5: Card').fill('614.28')
    await page
      .getByRole('radiogroup', { name: 'Line 6: Card access', exact: true })
      .getByRole('radio', { name: 'Available', exact: true })
      .check()
    await page.getByRole('button', { name: 'Add a withdrawal', exact: true }).click()
    const row = page.getByRole('group', { name: 'Withdrawal', exact: true })
    await row.getByLabel('Day of the withdrawal', { exact: true }).selectOption({ index: 1 })
    await amountIn('Cash I received').fill('473.19')
    await amountIn('Fee').fill('106.43')
    await page.getByRole('button', { name: 'Add pay I expect', exact: true }).click()
    await chooseIncomeKind(page)
    await amountIn('Amount').fill('781.56')
    await page.getByLabel('Day I expect it', { exact: true }).selectOption({ label: "I don't know" })
    await page.getByLabel('Day I can use it', { exact: true }).selectOption({ label: "I don't know" })
    // The second line 8 (ticket 54), typed from its own box.
    await page.getByRole('button', { name: 'Add pay I expect', exact: true }).click()
    const second = page.getByRole('group', { name: 'Pay I expect, 2 of 2', exact: true })
    await chooseIncomeKind(second, 'Other income', 'Every month')
    await second
      .getByRole('group', { name: 'Amount each payment', exact: true })
      .getByLabel('Amount in dollars')
      .fill('538.61')
    await second.getByLabel('Day I expect it', { exact: true }).selectOption({ label: "I don't know" })
    await second.getByLabel('Day I can use it', { exact: true }).selectOption({ label: "I don't know" })
  })
  await guard.step('type the costs', async () => {
    await typeSeedCost(page, 'SEED-LABEL-ZM3', '429.74', 'Day 1, Tue Dec 1', 'Household payment I choose to make')
    await typeSeedCost(page, 'SEED-LABEL-ZN8', '345.67', 'Day 3, Thu Dec 3', 'Credit card minimum')
  })
  await guard.step('type the requests', async () => {
    await page.getByRole('button', { name: 'Add a request to move a payment', exact: true }).click()
    const block = page.getByRole('group', { name: 'Request to move a payment', exact: true })
    await block
      .getByRole('radiogroup', { name: 'Which cost line is it for?', exact: true })
      .getByRole('radio', { name: 'Line 9: SEED-LABEL-ZM3', exact: true })
      .check()
    await block
      .getByRole('radiogroup', { name: 'Status on my sheet', exact: true })
      .getByRole('radio', { name: '[WAITING FOR AN ANSWER] I asked and have no answer yet', exact: true })
      .check()
    await block
      .getByRole('radiogroup', { name: 'How was it proposed?', exact: true })
      .getByRole('radio', { name: 'Part on the original day, the rest later', exact: true })
      .check()
    await amountIn('Amount paid on the original day').fill('158.36')
    await block.getByLabel('Later day', { exact: true }).selectOption({ label: 'Day 2, Wed Dec 2' })
  })
  await guard.step('rebuild', async () => {
    await page.getByRole('button', { name: 'Rebuild my figures', exact: true }).click()
    await expect(page.getByRole('heading', { level: 2, name: 'What my sheet rebuilds to' })).toBeFocused()
  })
  await a11y.check('continue/filled')
  await guard.step('show the money picture and the sheet', async () => {
    await page.getByRole('button', { name: 'Show my money picture', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Will my money last?' })).toBeFocused()
    await page.getByRole('button', { name: 'My week sheet', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'My week sheet' })).toBeFocused()
    const boxes = page.getByRole('group', { name: 'What prints on my sheet' }).getByRole('checkbox')
    const total = await boxes.count()
    for (let index = 0; index < total; index += 1) await boxes.nth(index).check()
    await expect(page.getByRole('button', { name: 'Print this sheet', exact: true })).toBeVisible()
    const text = await page.locator('main').innerText()
    for (const printed of [
      '$905.31',
      '$614.28',
      '$473.19',
      '$106.43',
      '$781.56',
      'SEED-LABEL-ZM3',
      '$429.74',
      'SEED-LABEL-ZN8',
      '$345.67',
      '$158.36',
    ]) {
      expect(text, printed).toContain(printed)
    }
    await page.goBack()
    await expect(page.getByRole('heading', { level: 1, name: 'Will my money last?' })).toBeFocused()
  })
  await guard.step('open Ask about my card bill', async () => {
    await page.getByRole('button', { name: 'Back to start', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'What do you need today?' })).toBeFocused()
    await page.getByRole('button', { name: 'Ask about a card bill', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Ask about my card bill' })).toBeFocused()
  })
  await a11y.check('card-bill/empty')
  await guard.step('type the bill', async () => {
    await page.getByRole('radio', { name: 'Credit card minimum', exact: true }).check()
    await page.getByRole('radio', { name: "The card's issuer", exact: true }).check()
    await amountIn('Minimum payment due').fill('318.24')
    await page.getByLabel('Day it is due', { exact: true }).selectOption({ index: 2 })
    await page.getByRole('radio', { name: 'Cash only', exact: true }).check()
    await page.getByRole('button', { name: 'Keep this bill', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Ask about my card bill' })).toBeFocused()
  })
  await guard.step('type the answers', async () => {
    await amountIn('Payment I will ask for').fill('142.65')
    await page.getByLabel('What I will say or write', { exact: true }).fill('SEED-BILL-V6')
    await page
      .getByRole('radio', { name: '[CONFIRMED] The issuer confirmed the payment and its dates.', exact: true })
      .check()
    await amountIn('Confirmed payment').fill('227.18')
    await page.getByLabel('Starting on', { exact: true }).selectOption({ index: 2 })
    await page.getByLabel('Through', { exact: true }).selectOption({ label: 'End date not known' })
    await page.getByRole('button', { name: 'Add a fee or catch-up amount', exact: true }).click()
    const extra = page.getByRole('group', { name: 'Fee or catch-up amount', exact: true })
    await extra.getByRole('group', { name: 'Amount', exact: true }).getByLabel('Amount in dollars').fill('605.37')
    await extra.getByLabel('Day it is due', { exact: true }).selectOption({ label: 'Date not known' })
    await page.getByRole('button', { name: 'Keep my answers', exact: true }).click()
    await expect(page.locator('main output').last()).toHaveText('Saved.')
  })
  await a11y.check('card-bill/filled')
  await guard.step('print the request', async () => {
    await page.evaluate(() => {
      window.print = () => undefined
    })
    await page.getByRole('button', { name: 'Print questions and terms', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'My card bill request' })).toBeFocused()
    await expect(page.locator('main')).toContainText('SEED-BILL-V6')
    await a11y.check('sheet/filled')
    await page.getByRole('button', { name: 'Print this sheet', exact: true }).click()
    await page.goBack()
    await expect(page.getByRole('heading', { level: 1, name: 'Ask about my card bill' })).toBeFocused()
    await expect(page.getByLabel('What I will say or write', { exact: true })).toHaveValue('SEED-BILL-V6')
  })
  await guard.step('B16 open release-card guide, type question, print and visit bank screen', async () => {
    await page.getByRole('button', { name: 'Back to start', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'What do you need today?' })).toBeFocused()
    await page.getByRole('button', { name: 'Check release-card terms', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Get my remaining balance' })).toBeFocused()
    await page.getByLabel('My question for my card company', { exact: true }).fill('SEED-ASK-M9')
    await page.getByRole('button', { name: 'Print these questions', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Get my remaining balance' })).toBeFocused()
    await expect(page.locator('main')).toContainText('SEED-ASK-M9')
    await page.getByRole('button', { name: 'Print this sheet', exact: true }).click()
    await page.goBack()
    await expect(page.getByRole('heading', { level: 1, name: 'Get my remaining balance' })).toBeFocused()
    await expect(page.getByLabel('My question for my card company', { exact: true })).toHaveValue('SEED-ASK-M9')
    await page.getByRole('button', { name: 'Do I want a bank account?', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Do I want a bank account?' })).toBeFocused()
    await a11y.check('bank/filled')
  })
  expect(page.url()).toBe(origin)
}
