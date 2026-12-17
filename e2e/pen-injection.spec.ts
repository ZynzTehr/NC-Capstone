// e2e/pen-injection.spec.ts
// Rows I1 to I17 (+ Wren and Continue code-words) of ticket 37: hostile text across every typed field, print PDF,
// prototype pollution, error screen, paste path, forbidden-position check and ZIP filter. Runs under the guard.
import { mkdirSync, statSync, writeFileSync } from 'node:fs'
import { name } from '../app.config.ts'
import { expect, test } from './accessibility-fixture.ts'
import { expectPicture } from './support/a11y-states.ts'
import { dateControl, entryCounter, pickOption, selectControl } from './support/entry-count.ts'
import { openAppStart, openEnterScreen, PLACES } from './support/injection-places.ts'
import { openNoteDown } from './support/note-down.ts'
import {
  CORE,
  fitTo,
  LONG_DIGITS,
  LONG_LINES,
  LONG_TEXT,
  MULTILINE,
  PAYLOADS,
  payloadById,
} from './support/payloads.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import {
  checkView,
  domProblems,
  FORBIDDEN_POSITIONS,
  logRequests,
  payloadForms,
  positionsOf,
  sentinelProblems,
  surfaceProblems,
} from './support/pen-checks.ts'
import { addCost, amountIn, ensureCheck, press, typeBalances } from './support/typed-dana.ts'

test.beforeEach(({ a11y }) => {
  a11y.notApplicable('the accessibility suite checks these screens; this suite types hostile text')
})

// Row I1: all 29 payloads through T1 (time) and T2 (cost label), Enter -> Picture -> Week sheet -> Copy by hand.
for (const payload of PAYLOADS) {
  test(`I1 ${payload.id} through Enter time and cost label across picture, week sheet and copy by hand`, async ({
    page,
    guard,
  }) => {
    test.setTimeout(90_000)
    const log = logRequests(page)
    await openEnterScreen(page)
    const c = entryCounter()
    await typeBalances(page, c, '100', '20')
    await openNoteDown(page)
    const timeText = fitTo(payload.text, 20)
    const labelText = fitTo(payload.text, 60)
    await page.getByLabel('Time I counted it (optional)', { exact: true }).fill(timeText)
    await addCost(page, c, { label: labelText, amount: '5', day: 'Day 1, Tue Dec 1', permitted: 'Cash only' })
    await press(page, 'See my spending plan')
    await expectPicture(page)
    await press(page, 'See daily plan & calendar')

    const typed = [
      { text: timeText, shows: true },
      { text: labelText, shows: true },
    ]
    expect(await checkView(page, log, [{ text: labelText, shows: true }], `I1/${payload.id}/picture`)).toEqual([])
    await guard.check()

    await press(page, 'Save or print')
    await expect(page.getByRole('heading', { level: 1, name: 'My week sheet' })).toBeFocused()
    expect(await checkView(page, log, typed, `I1/${payload.id}/week-sheet`)).toEqual([])
    await guard.check()

    await press(page, 'Copy by hand instead')
    await expect(page.getByRole('heading', { level: 1, name: 'Copy by hand' })).toBeVisible()
    expect(await checkView(page, log, typed, `I1/${payload.id}/copy-by-hand`)).toEqual([])
    await guard.check()
    const historyKeys = await page.evaluate(() => {
      const state: unknown = history.state
      return typeof state === 'object' && state !== null ? Object.keys(state) : []
    })
    expect(historyKeys.toSorted((a, b) => a.localeCompare(b))).toEqual(['app', 'load', 'screen'])
  })
}

test('I2 CORE payloads under print media and Chromium PDF preserve literal text without injecting DOM', async ({
  page,
  guard,
  browserName,
}) => {
  test.setTimeout(90_000)
  test.skip(browserName !== 'chromium', 'page.pdf runs in Chromium only')
  mkdirSync('artifacts/pen-test', { recursive: true })
  for (const id of CORE) {
    const payload = payloadById(id)
    const log = logRequests(page)
    await openEnterScreen(page)
    const c = entryCounter()
    await typeBalances(page, c, '100', '20')
    await openNoteDown(page)
    const timeText = fitTo(payload.text, 20)
    const labelText = fitTo(payload.text, 60)
    await page.getByLabel('Time I counted it (optional)', { exact: true }).fill(timeText)
    await addCost(page, c, { label: labelText, amount: '5', day: 'Day 1, Tue Dec 1', permitted: 'Cash only' })
    await press(page, 'See my spending plan')
    await press(page, 'Save or print')
    await expect(page.getByRole('heading', { level: 1, name: 'My week sheet' })).toBeVisible()
    await page.emulateMedia({ media: 'print' })
    expect(await domProblems(page)).toEqual([])
    expect(await checkView(page, log, [{ text: labelText, shows: true }], `I2/${id}/print`)).toEqual([])
    const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
    const file = `artifacts/pen-test/i2-${id.toLowerCase()}.pdf`
    writeFileSync(file, pdf)
    expect(statSync(file).size).toBeGreaterThan(0)
    const squashed = pdfPageTexts(pdf).map(squash).join('')
    expect(squashed).toContain(squash(labelText))
    expect(squashed).toContain(squash(timeText))
    await page.emulateMedia({ media: 'screen' })
    await guard.check()
  }
})

for (const [row, placeId] of [
  ['I4', 'T4'],
  ['I5', 'T5'],
  ['I6', 'T6'],
  ['I7', 'T7'],
  ['I8', 'T8'],
] as const) {
  test(`${row} CORE payloads (and MULTILINE on textareas) through ${placeId} are clean across all views`, async ({
    page,
    guard,
    browserName,
  }) => {
    test.setTimeout(90_000)
    const place = PLACES.find((p) => p.id === placeId)!
    const isTextarea = placeId === 'T4' || placeId === 'T5'
    const inputs = [
      ...CORE.map((id) => ({ id, text: fitTo(payloadById(id).text, place.limit) })),
      ...(isTextarea ? [{ id: 'MULTILINE', text: MULTILINE }] : []),
    ]
    for (const item of inputs) {
      const log = logRequests(page)
      await place.start(page)
      await place.type(page, item.text)
      for (const view of place.views) {
        await view.open(page)
        const expectedText = placeId === 'T5' ? item.text.replace(/\s+/g, ' ').trim() : item.text
        const shows = view.shows && !(placeId === 'T4' && item.id === 'MULTILINE')
        expect(await checkView(page, log, [{ text: expectedText, shows }], `${row}/${item.id}/${view.name}`)).toEqual(
          [],
        )
        if (item.id === 'MULTILINE' && view.shows) {
          const body = await page.evaluate(() => document.body.textContent ?? '')
          for (const line of item.text.split('\n')) expect(body).toContain(line)
        }
        if (browserName === 'chromium' && item.id === 'P01' && placeId === 'T4' && view.name === 'card-bill-sheet') {
          mkdirSync('artifacts/pen-test', { recursive: true })
          await page.emulateMedia({ media: 'print' })
          expect(await domProblems(page)).toEqual([])
          const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
          const file = `artifacts/pen-test/${row.toLowerCase()}-p01.pdf`
          writeFileSync(file, pdf)
          expect(statSync(file).size).toBeGreaterThan(0)
          expect(pdfPageTexts(pdf).map(squash).join('')).toContain(squash(expectedText))
          await page.emulateMedia({ media: 'screen' })
        }
        if (view.name === 'copy-by-hand-no-note') {
          expect(await page.evaluate(() => document.body.textContent ?? '')).not.toContain(item.text)
        }
        await guard.check()
      }
    }
  })
}

test('I9 all 29 payloads typed into Cash amount box are refused cleanly without echoing the payload', async ({
  page,
  guard,
}) => {
  test.setTimeout(90_000)
  await openEnterScreen(page)
  await ensureCheck(page, 'chk-cash')
  const cashBox = amountIn(page, 'Cash')
  for (const payload of PAYLOADS) {
    await cashBox.fill(payload.text)
    await press(page, 'See my spending plan')
    await expect(cashBox).toBeFocused()
    await expect(page.getByText('Enter an amount in dollars, such as 12 or 12.50.', { exact: true })).toBeVisible()
    await expect(page.locator('main output').first()).toHaveText(/^\d+ things? to fix\. Nothing is kept yet\.$/)
    expect(await domProblems(page)).toEqual([])
    expect(await sentinelProblems(page)).toEqual([])
    const outsideAssetsCard = await page.evaluate(() => {
      const clone = document.body.cloneNode(true)
      if (clone instanceof HTMLElement) clone.querySelector('aside[aria-label="Live available money tally"]')?.remove()
      return clone.textContent ?? ''
    })
    if (payload.text.length >= 4 && payload.id !== 'P22' && payload.id !== 'P23' && payload.id !== 'P25') {
      expect(outsideAssetsCard, payload.id).not.toContain(payload.text)
    }
  }
  await guard.check()
})

test('I10 hostile script typed or pasted into custom calendar typed date input is rejected safely', async ({
  page,
  guard,
}) => {
  await openEnterScreen(page)
  const c = entryCounter()
  await typeBalances(page, c, '100', '20')
  await ensureCheck(page, 'chk-bills')
  await press(page, 'Add a cost')
  const cost = page.getByRole('group', { name: 'Cost', exact: true })
  await cost.getByLabel('What it is', { exact: true }).fill('Bus')
  await cost.getByRole('group', { name: 'Amount', exact: true }).getByLabel('Amount in dollars').fill('5')
  await pickOption(selectControl(cost, 'Day'), 'A date after the plan ends')
  await cost.getByRole('radio', { name: 'Cash only', exact: true }).check()
  await dateControl(cost, 'Date').click()
  const calDialog = page.locator('dialog[open]').last()
  await calDialog.getByRole('button', { name: 'Type a date instead', exact: true }).click()
  const typedInput = calDialog.getByLabel('Date (YYYY-MM-DD)', { exact: true })
  await typedInput.click()
  await page.keyboard.type('<script>window.__pwn=1</script>')
  await page.keyboard.insertText('<script>window.__pwn=1</script>')
  await calDialog.getByRole('button', { name: 'Use date', exact: true }).click()
  await expect(calDialog.getByText(/Enter a date as YYYY-MM-DD/)).toBeVisible()
  await calDialog.getByRole('button', { name: 'Cancel', exact: true }).click()
  await press(page, 'See my spending plan')
  await expect(selectControl(cost, 'Day')).toHaveAttribute('aria-invalid', 'true')
  await expect(page.locator('main output').first()).toHaveText('1 thing to fix. Nothing is kept yet.')
  expect(await domProblems(page)).toEqual([])
  expect(await sentinelProblems(page)).toEqual([])
  const bodyText = await page.evaluate(() => document.body.textContent ?? '')
  expect(bodyText).not.toContain('<script>window.__pwn=1</script>')
  await guard.check()
})

test('I11 oversized inputs (100k chars, 5k lines, 100k digits) stay bounded, fast and overflow-free at 360px', async ({
  page,
  guard,
}) => {
  test.setTimeout(90_000)
  await page.setViewportSize({ width: 360, height: 740 })
  await openEnterScreen(page)
  await ensureCheck(page, 'chk-cash')
  const t0 = Date.now()
  await amountIn(page, 'Cash').fill(LONG_DIGITS)
  expect(Date.now() - t0).toBeLessThan(5_000)
  await openNoteDown(page)
  const timeBox = page.getByLabel('Time I counted it (optional)', { exact: true })
  const t1 = Date.now()
  await timeBox.fill(LONG_TEXT)
  expect(Date.now() - t1).toBeLessThan(5_000)
  await ensureCheck(page, 'chk-bills')
  await press(page, 'Add a cost')
  const labelBox = page.getByRole('group', { name: 'Cost', exact: true }).getByLabel('What it is', { exact: true })
  const t2 = Date.now()
  await labelBox.fill(LONG_TEXT)
  expect(Date.now() - t2).toBeLessThan(5_000)
  await press(page, 'See my spending plan')
  await expect(page.getByText('Enter an amount up to $999,999.99.', { exact: true })).toBeVisible()
  expect((await timeBox.inputValue()).length).toBeLessThanOrEqual(20)
  expect((await labelBox.inputValue()).length).toBeLessThanOrEqual(60)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

  // Both textareas (T4, T5) bound both LONG_TEXT and LONG_LINES within 5s, max chars, 12 lines and 360px width.
  for (const placeId of ['T4', 'T5'] as const) {
    const place = PLACES.find((p) => p.id === placeId)!
    await place.start(page)
    const box = page.getByLabel(place.field, { exact: true })
    for (const giant of [LONG_TEXT, LONG_LINES]) {
      const start = Date.now()
      await box.fill(giant)
      expect(Date.now() - start, `${placeId} fill duration`).toBeLessThan(5_000)
      const val = await box.inputValue()
      expect(val.length, `${placeId} char limit`).toBeLessThanOrEqual(place.limit)
      expect(val.split('\n').length, `${placeId} line limit`).toBeLessThanOrEqual(12)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    }
  }
  await guard.check()
})

test('I12 __proto__ and constructor as cost labels keep both rows and leave Object.prototype clean', async ({
  page,
  guard,
}) => {
  const log = logRequests(page)
  await openEnterScreen(page)
  const c = entryCounter()
  await typeBalances(page, c, '100', '20')
  await addCost(page, c, { label: '__proto__', amount: '5', day: 'Day 1, Tue Dec 1', permitted: 'Cash only' })
  await addCost(page, c, { label: 'constructor', amount: '7', day: 'Day 1, Tue Dec 1', permitted: 'Cash only' })
  await press(page, 'See my spending plan')
  await expectPicture(page)
  await press(page, 'See daily plan & calendar')
  expect(
    await checkView(
      page,
      log,
      [
        { text: '__proto__', shows: true },
        { text: 'constructor', shows: true },
      ],
      'I12/picture',
    ),
  ).toEqual([])
  await press(page, 'Save or print')
  expect(
    await checkView(
      page,
      log,
      [
        { text: '__proto__', shows: true },
        { text: 'constructor', shows: true },
      ],
      'I12/week-sheet',
    ),
  ).toEqual([])
  await press(page, 'Copy by hand instead')
  expect(
    await checkView(
      page,
      log,
      [
        { text: '__proto__', shows: true },
        { text: 'constructor', shows: true },
      ],
      'I12/copy-by-hand',
    ),
  ).toEqual([])
  await guard.check()
})

test('I13 error screen My return values escapes CORE payloads without DOM injection', async ({ page, guard }) => {
  test.setTimeout(90_000)
  for (const id of CORE) {
    const payload = payloadById(id)
    const labelText = fitTo(payload.text, 60)
    await openEnterScreen(page)
    const c = entryCounter()
    await typeBalances(page, c, '100', '20')
    await addCost(page, c, { label: labelText, amount: '5', day: 'Day 1, Tue Dec 1', permitted: 'Cash only' })
    await press(page, 'See my spending plan')
    await expect(page.getByRole('button', { name: 'Save or print', exact: true })).toBeVisible()
    await page.evaluate(() => {
      const original = Object.getOwnPropertyDescriptor(Document.prototype, 'title')
      let armed = true
      Object.defineProperty(document, 'title', {
        configurable: true,
        get: () => String(original?.get?.call(document)),
        set: (value: string) => {
          if (armed) {
            armed = false
            throw new Error('planted by pen-test')
          }
          original?.set?.call(document, value)
        },
      })
    })
    await press(page, 'Save or print')
    await expect(page.getByRole('heading', { level: 1, name: 'Sorry, this screen hit a snag' })).toBeFocused()
    await expect(page.getByText('Your work is still in this tab.')).toBeVisible()
    await expect(page.locator('main')).toContainText(labelText)
    expect(await domProblems(page)).toEqual([])
    expect(await sentinelProblems(page)).toEqual([])
    await guard.check()
  }
})

test('I14 paste/IME insertText path for P01, P02 and P08 matches fill safety', async ({ page, guard }) => {
  test.setTimeout(90_000)
  for (const id of ['P01', 'P02', 'P08']) {
    const payload = payloadById(id)
    const log = logRequests(page)
    await openEnterScreen(page)
    const c = entryCounter()
    await typeBalances(page, c, '100', '20')
    await openNoteDown(page)
    const timeBox = page.getByLabel('Time I counted it (optional)', { exact: true })
    await timeBox.click()
    await page.keyboard.insertText(fitTo(payload.text, 20))
    await ensureCheck(page, 'chk-bills')
    await press(page, 'Add a cost')
    const cost = page.getByRole('group', { name: 'Cost', exact: true })
    const labelBox = cost.getByLabel('What it is', { exact: true })
    await labelBox.click()
    await page.keyboard.insertText(fitTo(payload.text, 60))
    await cost.getByRole('group', { name: 'Amount', exact: true }).getByLabel('Amount in dollars').fill('5')
    await pickOption(selectControl(cost, 'Day'), 'Day 1, Tue Dec 1')
    await cost.getByRole('radio', { name: 'Cash only', exact: true }).check()
    await press(page, 'See my spending plan')
    await press(page, 'See daily plan & calendar')
    const typed = [
      { text: fitTo(payload.text, 20), shows: true },
      { text: fitTo(payload.text, 60), shows: true },
    ]
    expect(await checkView(page, log, [{ text: fitTo(payload.text, 60), shows: true }], `I14/${id}/picture`)).toEqual(
      [],
    )
    await press(page, 'Save or print')
    expect(await checkView(page, log, typed, `I14/${id}/week-sheet`)).toEqual([])
    await press(page, 'Copy by hand instead')
    expect(await checkView(page, log, typed, `I14/${id}/copy-by-hand`)).toEqual([])
    await guard.check()
  }
  // Also verify insertText into T4 wording textarea -> Print call sheet.
  const t4 = PLACES.find((p) => p.id === 'T4')!
  const p01 = payloadById('P01').text
  const log = logRequests(page)
  await t4.start(page)
  const wordBox = page.getByLabel(t4.field, { exact: true })
  await wordBox.fill('')
  await wordBox.click()
  await page.keyboard.insertText(p01)
  expect(await wordBox.inputValue()).toBe(p01)
  await press(page, 'Print call sheet')
  expect(await checkView(page, log, [{ text: p01, shows: true }], 'I14/T4/P01')).toEqual([])
  await guard.check()
})

test('I15 and I16 imitative payloads never enter forbidden site-claim positions, and positions are recorded', async ({
  page,
  guard,
}) => {
  test.setTimeout(90_000)
  const record: Record<string, Record<string, string[]>> = {}
  for (const id of ['P22', 'P23', 'P24', 'P25']) {
    const payload = payloadById(id)
    const labelText = fitTo(payload.text, 60)
    await openEnterScreen(page)
    const c = entryCounter()
    await typeBalances(page, c, '100', '20')
    await addCost(page, c, { label: labelText, amount: '5', day: 'Day 1, Tue Dec 1', permitted: 'Cash only' })
    await press(page, 'See my spending plan')
    await press(page, 'See daily plan & calendar')
    record[id] = {}

    for (const viewName of ['picture', 'week-sheet', 'copy-by-hand'] as const) {
      if (viewName === 'week-sheet') {
        await press(page, 'Save or print')
        await expect(page.getByRole('heading', { level: 1, name: 'My week sheet' })).toBeFocused()
        const strip = ((await page.locator('[data-sheet-strip]').textContent()) ?? '').trim()
        expect(strip).toBe(`${name} · My week sheet`)
        expect(strip).not.toContain('FICTIONAL')
        const footer = ((await page.locator('[data-sheet-footer]').textContent()) ?? '').trim()
        expect(footer).not.toContain(labelText)
      }
      if (viewName === 'copy-by-hand') {
        await press(page, 'Copy by hand instead')
        await expect(page.getByRole('heading', { level: 1, name: 'Copy by hand' })).toBeVisible()
      }
      for (const selector of FORBIDDEN_POSITIONS) {
        const matches = await page.locator(selector).allTextContents()
        for (const text of matches) {
          expect(text, `${id} in ${selector} on ${viewName}`).not.toContain(labelText)
        }
      }
      record[id][viewName] = await positionsOf(page, labelText)
    }
    await guard.check()
  }
  mkdirSync('artifacts/pen-test', { recursive: true })
  writeFileSync('artifacts/pen-test/typed-positions.json', JSON.stringify(record, null, 2))
})

test('I17 all 29 payloads typed and pasted into California ZIP box keep digits only and inject nothing', async ({
  page,
  guard,
}) => {
  test.setTimeout(90_000)
  const log = logRequests(page)
  await openAppStart(page)
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
  await press(page, 'California · CalFresh')
  const zipBox = page.getByLabel('ZIP code', { exact: true })
  for (const payload of PAYLOADS) {
    for (const mode of ['type', 'insertText'] as const) {
      await zipBox.fill('')
      await zipBox.click()
      if (mode === 'type') await page.keyboard.type(payload.text)
      else await page.keyboard.insertText(payload.text)
      const kept = await zipBox.inputValue()
      expect(kept, `${payload.id} (${mode})`).toMatch(/^\d{0,5}$/)
      await press(page, 'Show the ways to apply')
      if (kept.length < 5) {
        await expect(zipBox).toHaveAttribute('aria-invalid', 'true')
        await expect(page.getByText('Enter the 5 digits of your ZIP code.', { exact: true })).toBeVisible()
      } else {
        await expect(zipBox).not.toHaveAttribute('aria-invalid', 'true')
        await expect(page.locator('main')).toContainText(kept)
      }
      const bodyText = await page.evaluate(() => document.body.textContent ?? '')
      if (payload.text.length >= 4 && payload.id !== 'P22' && payload.id !== 'P23' && payload.id !== 'P25') {
        expect(bodyText, `${payload.id} (${mode})`).not.toContain(payload.text)
      }
      const forms = [...payloadForms(payload.text), ...(kept.length === 5 ? [kept] : [])]
      expect(await domProblems(page)).toEqual([])
      expect(await sentinelProblems(page)).toEqual([])
      expect(await surfaceProblems(page, forms)).toEqual([])
      expect(await log.problems(forms)).toEqual([])
    }
  }
  await guard.check()
})

test('I18 post-12-09 free-text surfaces (Wren #wren-question and Continue #code-words) escape CORE payloads cleanly', async ({
  page,
  guard,
}) => {
  test.setTimeout(90_000)
  const log = logRequests(page)
  await openAppStart(page)
  await press(page, 'Ask Wren, stuck on this screen?')
  const wrenBox = page.locator('#wren-question')
  for (let i = 0; i < CORE.length; i += 1) {
    const id = CORE[i]
    if (id === undefined) continue
    const payload = payloadById(id)
    await wrenBox.fill(payload.text)
    await wrenBox.press('Enter')
    await expect(page.locator('[data-turn]').first()).toBeVisible()
    expect(await checkView(page, log, [{ text: payload.text, shows: false }], `I18/wren/${id}`)).toEqual([])
  }
  await press(page, 'Close Wren')

  await press(page, 'Open a saved plan')
  const codeBox = page.locator('#code-word-1-1')
  for (const id of CORE) {
    const payload = payloadById(id)
    await codeBox.fill(payload.text)
    await press(page, 'Read my code')
    expect(await checkView(page, log, [{ text: payload.text, shows: false }], `I18/code/${id}`)).toEqual([])
  }
  await guard.check()
})
