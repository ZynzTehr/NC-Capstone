// e2e/privacy-guard.spec.ts
import { readdirSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { expect, missingCallFailures, test } from './accessibility-fixture.ts'
import { autoCheckFailures, seedFormsIn, stateTextForSeeds, type Page } from './privacy-guard.ts'
import { CONTENT_SECURITY_POLICY } from '../scripts/policy.ts'
import { seedForms, seeds, seedSearchForms } from './seeds.ts'

const has = (list: string[], code: string) => list.some((entry) => entry.startsWith(`${code}:`))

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

test('seeded journey', async ({ page, guard, a11y }) => {
  await guard.step('open the start page', async () => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })
  expect(await guard.problems()).toEqual([]) // G1
  expect(page.url()).toBe('http://127.0.0.1:4173/')
  const state = await page.evaluate(() => history.state as unknown)
  expect(state).toEqual({ app: true, screen: 'start', load: expect.stringMatching(/^[0-9a-f]{16}$/) })
  await a11y.check('start/empty')

  await guard.step('open the entry screen', async () => {
    await page.getByRole('button', { name: 'Work on my money', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Enter money and costs' })).toBeFocused()
  })
  await a11y.check('enter/empty')
  await guard.step('type the seeds', async () => {
    const amount = (legend: string) =>
      page.getByRole('group', { name: legend, exact: true }).getByLabel('Amount in dollars')
    await amount('Cash').fill('731.19')
    await amount('Money on my release card').fill('268.43')
    await page.getByRole('radio', { name: 'Available', exact: true }).check()
    await page.getByLabel('Time I counted it (optional)', { exact: true }).fill('SEED-TIME-R4')
    await page.getByRole('button', { name: 'Add a withdrawal', exact: true }).click()
    await page.getByLabel('Day I took the cash out', { exact: true }).selectOption({ index: 1 })
    await amount('Cash I received').fill('417.07')
    await amount('Fee').fill('3.61')
    await page.getByRole('radio', { name: 'Yes, already included', exact: true }).check()
    await page.getByRole('button', { name: 'Add pay I expect', exact: true }).click()
    await amount('Amount').fill('592.83')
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
  expect(page.url()).toBe('http://127.0.0.1:4173/')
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
    await page.getByRole('radio', { name: 'They agreed to part of it', exact: true }).check()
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
    await page.getByRole('button', { name: 'Preview and print', exact: true }).click()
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
    await page.getByRole('button', { name: 'Change what prints', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'My week sheet' })).toBeFocused()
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
    await page.getByRole('button', { name: 'Save this record', exact: true }).click()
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
    await page.getByRole('button', { name: 'Preview and print', exact: true }).click()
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
    page.getByRole('group', { name: legend, exact: true }).getByLabel('Amount in dollars', { exact: true })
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
    await amountIn('Amount').fill('781.56')
    await page.getByLabel('Day I expect it', { exact: true }).selectOption({ label: "I don't know" })
    await page.getByLabel('Day I can use it', { exact: true }).selectOption({ label: "I don't know" })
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
      .getByRole('radio', { name: '[PENDING] I asked and have no answer yet', exact: true })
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
    await page.getByRole('button', { name: 'Preview and print', exact: true }).click()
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
    await expect(page.getByRole('heading', { level: 1, name: 'My week sheet' })).toBeFocused()
    await page.goBack()
    await expect(page.getByRole('heading', { level: 1, name: 'Will my money last?' })).toBeFocused()
  })
  expect(page.url()).toBe('http://127.0.0.1:4173/')
})

test('reload keeps every storage surface empty', async ({ page, guard, a11y }) => {
  await page.goto('/')
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(await guard.problems()).toEqual([]) // G2
  await a11y.check('start/empty')
})

test.describe('self-tests', () => {
  test.use({ autoCheck: false })
  test.beforeEach(({ a11y }) => a11y.notApplicable('guard self-test'))

  const pageCases: [string, string, string][] = [
    ['G3', 'local', 'storage-local'],
    ['G4', 'session', 'storage-session'],
    ['G5', 'cookie', 'storage-cookie'],
    ['G6', 'indexeddb', 'storage-indexeddb'],
    ['G7', 'cache', 'storage-cache'],
    ['G8', 'name', 'storage-window-name'],
    ['G9', 'opfs', 'storage-opfs'],
    ['G11', 'extra-key', 'history-state'],
    ['G12', 'bad-screen', 'history-state'],
  ]
  for (const [id, action, expected] of pageCases) {
    test(`${id} ${expected}`, async ({ page, guard, browserName }) => {
      test.fail(browserName === 'webkit' && id === 'G9', 'WebKit refuses the storage API on a local address')
      await page.goto('/')
      await page.evaluate(async (what) => {
        if (what === 'local') localStorage.setItem('k', 'v')
        else if (what === 'session') sessionStorage.setItem('k', 'v')
        else if (what === 'cookie') document.cookie = 'k=v'
        else if (what === 'indexeddb') {
          await new Promise<void>((resolve) => {
            const request = indexedDB.open('k')
            request.addEventListener('success', () => resolve())
            request.addEventListener('error', () => resolve())
          })
        } else if (what === 'cache') await caches.open('k')
        else if (what === 'name') window.name = 'k'
        else if (what === 'opfs') {
          const root = await navigator.storage.getDirectory()
          await root.getFileHandle('k', { create: true })
        } else if (what === 'extra-key') {
          history.pushState({ app: true, screen: 'start', load: 'abcdefgh', cash: 1 }, '')
        } else history.pushState({ app: true, screen: 'Start Screen', load: 'abcdefgh' }, '')
      }, action)
      await expect.poll(async () => has(await guard.problems(), expected)).toBe(true)
    })
  }

  test('G10 an allowed history state is not a problem', async ({ page, guard }) => {
    await page.goto('/')
    await page.evaluate(() => history.pushState({ app: true, screen: 'start', load: 'abcdefgh' }, ''))
    expect(await guard.problems()).toEqual([])
  })

  test('G49 the page own load id is blanked, a planted one holding a seed form is not', async ({ page, guard }) => {
    await page.goto('/')
    const own = await page.evaluate(() => String(Reflect.get(Object(history.state), 'load')))
    await page.evaluate((load) => history.pushState({ app: true, screen: 'start', load }, ''), own)
    expect(await guard.problems()).toEqual([])
    await page.evaluate(() => history.pushState({ app: true, screen: 'start', load: 'a361000417070000' }, ''))
    expect(has(await guard.problems(), 'seed')).toBe(true)
  })

  for (const address of ['/a', '#a', '?a=1']) {
    test(`G13 pushState with ${address} is a url problem`, async ({ page, guard }) => {
      await page.goto('/')
      await page.evaluate((a) => history.pushState(null, '', a), address)
      expect(has(await guard.problems(), 'url')).toBe(true)
    })
  }

  test('G14 a query string is a request-query problem', async ({ page, guard }) => {
    await page.goto('/?x=1')
    expect(has(await guard.problems(), 'request-query')).toBe(true)
  })

  test('G15 a form post is blocked by the policy', async ({ page, guard }) => {
    await page.goto('/')
    await page.evaluate(() => {
      const form = document.createElement('form')
      form.method = 'post'
      form.action = '/'
      document.body.append(form)
      form.submit()
    })
    await expect.poll(async () => has(await guard.problems(), 'policy-violation')).toBe(true)
  })

  test('G16 fetch is blocked by the policy', async ({ page, guard }) => {
    await page.goto('/')
    await page.evaluate(() => fetch('/').catch(() => undefined))
    await expect.poll(async () => has(await guard.problems(), 'policy-violation')).toBe(true)
  })

  test('G17 an image from another host is blocked by the policy', async ({ page, guard }) => {
    await page.goto('/')
    await page.evaluate(() => {
      const img = document.createElement('img')
      img.src = 'https://other.invalid/p.png'
      document.body.append(img)
    })
    await expect.poll(async () => has(await guard.problems(), 'policy-violation')).toBe(true)
  })

  test('G18 navigating the app page to another host is a problem', async ({ page, guard }) => {
    await page.goto('/')
    await page.goto('https://other.invalid/').catch(() => undefined)
    expect(has(await guard.problems(), 'request-other-host')).toBe(true)
  })

  test('G19 a popup to another host is aborted and not a problem', async ({ page, guard, context, browserName }) => {
    test.fail(browserName === 'webkit', 'WebKit sends a Referer on a scripted popup navigation')
    await page.goto('/')
    const failed = context.waitForEvent('requestfailed', {
      predicate: (r) => r.url().startsWith('https://other.invalid/'),
    })
    await page.evaluate(() => {
      open('https://other.invalid/a', '_blank', 'noopener,noreferrer')
    })
    await failed
    const found = await guard.problems()
    expect(has(found, 'request-other-host')).toBe(false)
    expect(has(found, 'request-referer')).toBe(false)
    expect(has(found, 'request-path')).toBe(false)
  })

  test('G20 a missing path is a request-path and response-status problem', async ({ page, guard }) => {
    await page.goto('/no-such-page')
    const found = await guard.problems()
    expect(has(found, 'request-path')).toBe(true)
    expect(has(found, 'response-status')).toBe(true)
  })

  test.describe('with the path listed', () => {
    test.use({ extraPaths: ['/no-such-page'] })
    test('G21 a listed missing path is no problem', async ({ page, guard }) => {
      await page.goto('/no-such-page')
      expect(await guard.problems()).toEqual([])
    })
  })

  for (const method of ['error', 'warn'] as const) {
    test(`G22 console.${method} is a console problem`, async ({ page, guard }) => {
      await page.goto('/')
      await page.evaluate((m) => console[m]('x'), method)
      await expect.poll(async () => has(await guard.problems(), 'console')).toBe(true)
    })
  }

  test('G23 an uncaught error is a page-error problem', async ({ page, guard }) => {
    await page.goto('/')
    await page.evaluate(() => {
      setTimeout(() => {
        throw new Error('boom')
      }, 0)
    })
    await expect.poll(async () => has(await guard.problems(), 'page-error')).toBe(true)
  })

  test('G24 a seed in storage is a storage-session and seed problem', async ({ page, guard }) => {
    await page.goto('/')
    await page.evaluate(() => sessionStorage.setItem('k', 'SEED-LABEL-KQ7'))
    const found = await guard.problems()
    expect(has(found, 'storage-session')).toBe(true)
    expect(has(found, 'seed')).toBe(true)
  })

  test('G25 a base64 seed in history.state is a seed problem', async ({ page, guard }) => {
    await page.goto('/')
    await page.evaluate(() => history.pushState({ app: true, screen: 'start', load: 'NzMxLjE5' }, ''))
    expect(has(await guard.problems(), 'seed')).toBe(true)
  })

  test('G26 integer cents in the title is a seed problem', async ({ page, guard }) => {
    await page.goto('/')
    await page.evaluate(() => {
      document.title = 'Cost 73119'
    })
    expect(has(await guard.problems(), 'seed')).toBe(true)
  })

  test('G27 a seed in the query is a request-query and seed problem', async ({ page, guard }) => {
    await page.goto('/?q=SEED-LABEL-KQ7')
    const found = await guard.problems()
    expect(has(found, 'request-query')).toBe(true)
    expect(has(found, 'seed')).toBe(true)
  })

  test('G28 seedForms lists the forms', () => {
    expect(seeds.map((seed) => seedForms(seed))).toEqual([
      ['731.19', 'NzMxLjE5', '73119'],
      ['268.43', 'MjY4LjQz', '26843'],
      ['SEED-LABEL-KQ7', 'U0VFRC1MQUJFTC1LUTc='],
      ['SEED-TIME-R4', 'U0VFRC1USU1FLVI0'],
      ['417.07', 'NDE3LjA3', '41707'],
      ['3.61', 'My42MQ==', '361'],
      ['592.83', 'NTkyLjgz', '59283'],
      ['186.57', 'MTg2LjU3', '18657'],
      ['129.38', 'MTI5LjM4', '12938'],
      ['141.76', 'MTQxLjc2', '14176'],
      ['SEED-WORDS-V2', 'U0VFRC1XT1JEUy1WMg=='],
      ['SEED-NOTE-W9', 'U0VFRC1OT1RFLVc5'],
      ['905.31', 'OTA1LjMx', '90531'],
      ['614.28', 'NjE0LjI4', '61428'],
      ['473.19', 'NDczLjE5', '47319'],
      ['106.43', 'MTA2LjQz', '10643'],
      ['781.56', 'NzgxLjU2', '78156'],
      ['SEED-LABEL-ZM3', 'U0VFRC1MQUJFTC1aTTM='],
      ['429.74', 'NDI5Ljc0', '42974'],
      ['SEED-LABEL-ZN8', 'U0VFRC1MQUJFTC1aTjg='],
      ['345.67', 'MzQ1LjY3', '34567'],
      ['158.36', 'MTU4LjM2', '15836'],
      ['352.64', 'MzUyLjY0', '35264'],
      ['149.82', 'MTQ5Ljgy', '14982'],
      ['SEED-TIME-U9', 'U0VFRC1USU1FLVU5'],
    ])
  })
})

test('G47 a seed form glued to letters or digits is found', ({ a11y }) => {
  a11y.notApplicable('G47 reads text and opens no page')
  for (const text of ['a73119', 'id41707', '4170700', '%3A41707', 'x3.61y']) {
    expect(seedFormsIn(text).length, text).toBeGreaterThan(0)
  }
})

const state = (extra: object, load: string) => JSON.stringify({ app: true, screen: 'start', load, ...extra })

test('G48 only the page own load id is blanked from a history state before the scan', ({ a11y }) => {
  a11y.notApplicable('G48 reads text and opens no page')
  const own = new Set(['a361000417070000', '4170736100000000', '0123456789abcdef', 'a3610000000000bb'])
  expect(seedFormsIn(stateTextForSeeds(state({}, 'a361000417070000'), own))).toEqual([])
  expect(seedFormsIn(stateTextForSeeds(state({}, '4170736100000000'), own))).toEqual([])
  expect(seedFormsIn(stateTextForSeeds(state({ extra: '73119' }, '0123456789abcdef'), own)).length).toBeGreaterThan(0)
  expect(seedFormsIn(stateTextForSeeds(state({}, 'NzMxLjE5ZmZmZmZm'), own)).length).toBeGreaterThan(0)
  expect(seedFormsIn(stateTextForSeeds(state({}, 'a3610000000000bb'), own))).toEqual([])
  // A 16 hex value the page did not write is scanned as it is.
  expect(seedFormsIn(stateTextForSeeds(state({}, 'a361000417070000'), new Set())).length).toBeGreaterThan(0)
  expect(
    seedFormsIn(stateTextForSeeds(state({}, 'a361000417070000'), new Set(['0000000000000000']))).length,
  ).toBeGreaterThan(0)
})

test.describe('an automatic check', () => {
  test.describe.configure({ mode: 'serial' })
  test.beforeEach(({ a11y }) => a11y.notApplicable('guard self-test'))
  test('G29 fails the test in teardown when the body plants a violation', async ({ page }) => {
    test.fail()
    await page.goto('/')
    await page.evaluate(() => localStorage.setItem('k', 'v'))
  })
  test('G29 the failure came from the fixture teardown and names the surface', () => {
    const named = autoCheckFailures.filter(
      (message) => message.startsWith('privacy guard found') && message.includes('storage-local'),
    )
    expect(named).toHaveLength(1)
  })
})

test.describe('the accessibility fixture', () => {
  test.describe.configure({ mode: 'serial' })
  test('a test that calls neither check nor notApplicable fails in teardown', async ({ page }) => {
    test.fail()
    await page.goto('/')
  })
  test('the failure is the fixture message', ({ a11y }) => {
    a11y.notApplicable('reads the failures of the test before it')
    expect(missingCallFailures).toEqual(['this test called neither a11y.check nor a11y.notApplicable'])
  })
})

const OPEN_POLICY = 'default-src *; connect-src *'

/** Serves the start page with changed headers, so the planted request or response is not stopped by the policy. */
async function changeDocument(page: Page, change: (headers: Record<string, string>) => Record<string, string>) {
  await page.route('http://127.0.0.1:4173/', async (route) => {
    const response = await route.fetch()
    await route.fulfill({ response, headers: change(response.headers()) })
  })
}
const permissive = (headers: Record<string, string>) => ({ ...headers, 'content-security-policy': OPEN_POLICY })

test.describe('review fixes: every code can fail', () => {
  test.use({ autoCheck: false })
  test.beforeEach(({ a11y }) => a11y.notApplicable('guard self-test'))

  test('G31 request-referer and request-cookie', async ({ page, guard }) => {
    await page.setExtraHTTPHeaders({ referer: 'http://127.0.0.1:4173/earlier', cookie: 'a=b' })
    await page.goto('/')
    const found = await guard.problems()
    expect(has(found, 'request-referer')).toBe(true)
    expect(has(found, 'request-cookie')).toBe(true)
  })

  test('G32 request-method and request-body', async ({ page, guard }) => {
    await changeDocument(page, permissive)
    await page.goto('/')
    await page.evaluate(() => fetch('/', { method: 'POST', body: 'a' }).catch(() => undefined))
    await expect.poll(async () => has(await guard.problems(), 'request-body')).toBe(true)
    expect(has(await guard.problems(), 'request-method')).toBe(true)
  })

  test('G33 response-policy', async ({ page, guard }) => {
    await changeDocument(page, permissive)
    await page.goto('/')
    expect(has(await guard.problems(), 'response-policy')).toBe(true)
  })

  test('G34 response-referrer-policy', async ({ page, guard }) => {
    await changeDocument(page, (headers) =>
      Object.fromEntries(Object.entries(headers).filter(([key]) => key !== 'referrer-policy')),
    )
    await page.goto('/')
    expect(has(await guard.problems(), 'response-referrer-policy')).toBe(true)
  })

  test.describe('a host that sets a cookie', () => {
    test.use({ baseURL: 'http://127.0.0.1:4392' })
    let host: Server | undefined
    test.beforeAll(async () => {
      host = createServer((_request, response) => {
        response.writeHead(200, {
          'content-type': 'text/html',
          'content-security-policy': CONTENT_SECURITY_POLICY,
          'referrer-policy': 'no-referrer',
          'set-cookie': 'a=b',
        })
        response.end('<h1>x</h1>')
      })
      await new Promise<void>((done) => host?.listen(4392, '127.0.0.1', done))
    })
    test.afterAll(() => {
      host?.close()
    })
    test('G35 response-set-cookie', async ({ page, guard }) => {
      await page.goto('/')
      expect(has(await guard.problems(), 'response-set-cookie')).toBe(true)
    })
  })

  test('G36 websocket', async ({ page, guard }) => {
    await changeDocument(page, permissive)
    await page.goto('/')
    await page.evaluate(() => {
      const socket = new WebSocket('ws://127.0.0.1:4173/ws')
      socket.addEventListener('error', () => undefined)
    })
    await expect.poll(async () => has(await guard.problems(), 'websocket')).toBe(true)
  })

  test('G37 download', async ({ page, guard }) => {
    await page.goto('/')
    const asset = readdirSync('out/assets').find((name) => name.endsWith('.js')) ?? ''
    const started = page.waitForEvent('download')
    await page.evaluate((file) => {
      const link = document.createElement('a')
      link.href = `/assets/${file}`
      link.download = 'x.js'
      document.body.append(link)
      link.click()
    }, asset)
    await started
    expect(has(await guard.problems(), 'download')).toBe(true)
  })

  test('G38 storage-service-worker', async ({ page, guard, context }) => {
    await context.route('**/zz-sw.js', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'text/javascript',
        body: 'self.addEventListener("fetch", () => undefined)',
      }),
    )
    await page.goto('/')
    await page.evaluate(async () => {
      await navigator.serviceWorker.register('/zz-sw.js')
      await navigator.serviceWorker.ready
    })
    expect(has(await guard.problems(), 'storage-service-worker')).toBe(true)
  })

  test('G39 storage-cookie from the context alone', async ({ page, guard, context }) => {
    await page.goto('/')
    await context.addCookies([{ name: 'k', value: 'v', url: 'http://127.0.0.1:4173', httpOnly: true }])
    expect(await page.evaluate(() => document.cookie)).toBe('')
    expect(has(await guard.problems(), 'storage-cookie')).toBe(true)
  })

  test('G40 wrapped and URL-safe seed forms are found', async ({ page, guard }) => {
    await page.goto('/')
    const loads = ['amount', 'label', 'padded'] as const
    for (const kind of loads) {
      await page.evaluate((what) => {
        const text =
          what === 'amount'
            ? btoa(JSON.stringify({ amount: 731.19 })).replaceAll('=', '')
            : what === 'label'
              ? btoa('SEED-LABEL-KQ7').replaceAll('=', '').replaceAll('+', '-').replaceAll('/', '_')
              : btoa('xxSEED-LABEL-KQ7xx').replaceAll('=', '')
        history.pushState({ app: true, screen: 'start', load: text }, '')
      }, kind)
      expect(has(await guard.problems(), 'seed')).toBe(true)
    }
  })

  test('G41 seedSearchForms finds each wrapped form', () => {
    const wrapped = [
      Buffer.from('{"amount":731.19}').toString('base64').replace(/=+$/, ''),
      Buffer.from('SEED-LABEL-KQ7').toString('base64url'),
      Buffer.from('xSEED-LABEL-KQ7 x').toString('base64url'),
      Buffer.from('xxSEED-LABEL-KQ7xx').toString('base64'),
    ]
    for (const text of wrapped) {
      expect(seeds.some((seed) => seedSearchForms(seed).some((form) => text.includes(form)))).toBe(true)
    }
  })

  test('G42 a seeded address that is covered by a clean one is still reported', async ({ page, guard }) => {
    await page.goto('/')
    await page.evaluate(() => {
      history.pushState(null, '', '/?q=731.19')
      history.pushState(null, '', '/')
    })
    expect(page.url()).toBe('http://127.0.0.1:4173/')
    const found = await guard.problems()
    expect(has(found, 'url')).toBe(true)
    expect(has(found, 'seed')).toBe(true)
  })

  test('G43 a bad history state that is covered by a clean one is still reported', async ({ page, guard }) => {
    await page.goto('/')
    await page.evaluate(() => {
      history.pushState({ app: true, screen: 'start', load: 'abcdefgh', cash: 1 }, '')
      history.replaceState(null, '')
    })
    expect(await page.evaluate(() => history.state as unknown)).toBeNull()
    expect(has(await guard.problems(), 'history-state')).toBe(true)
  })

  test('G44 a window the app opens is watched too', async ({ page, guard }) => {
    await page.goto('/')
    const [popup] = await Promise.all([
      page.waitForEvent('popup'),
      page.evaluate(() => {
        open('/')
      }),
    ])
    await popup.waitForLoadState()
    await popup.evaluate(() => {
      window.name = 'k'
      console.error('x')
    })
    const found = await guard.problems()
    expect(has(found, 'storage-window-name')).toBe(true)
    expect(has(found, 'console')).toBe(true)
  })

  test('G45 a second page of the context is watched too', async ({ page, guard, context }) => {
    await page.goto('/')
    const second = await context.newPage()
    await second.goto('/')
    await second.evaluate(() => {
      console.warn('x')
      history.pushState({ app: true, screen: 'start', load: 'abcdefgh', cash: 1 }, '')
    })
    const found = await guard.problems()
    expect(has(found, 'console')).toBe(true)
    expect(has(found, 'history-state')).toBe(true)
  })

  test('G46 checks that need no headers still run when the window closes at once', async ({
    page,
    guard,
    browserName,
  }) => {
    test.fail(browserName === 'webkit', 'the window closes before the request is seen')
    await page.goto('/')
    await page.evaluate(() => {
      const opened = open('https://other.invalid/SEED-LABEL-KQ7')
      opened?.close()
    })
    await expect.poll(async () => has(await guard.problems(), 'seed')).toBe(true)
  })
})
