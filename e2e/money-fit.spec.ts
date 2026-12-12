// e2e/money-fit.spec.ts
// Browser suite money-fit: ticket 56, stage B, review round 1. Every part a calendar card draws stays inside its card at the
// widths between a phone and the desktop, where a card is narrowest: a pay day's chip, "Day 1" beside "Dec 1", a one-off
// cost whose amount is not known, and the last plan day on a phone. The month is written once on a first blank cell that
// is the 1st of a month, and the Cash and card figure reaches its row's right edge. The clock is 2026-12-01 noon unless a
// row says otherwise, and window.print is stubbed.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { entryCounter } from './support/entry-count.ts'
import { openEnter } from './support/open-enter.ts'
import { DANA_COSTS, addCost, press, typeBalances, typePay } from './support/typed-dana.ts'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

async function openStart(page: Page, now = '2026-12-01T12:00:00'): Promise<void> {
  await page.clock.setFixedTime(new Date(now))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

async function review(page: Page): Promise<void> {
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

/** Every drawn part of every card of the calendar that reaches past its card by more than a pixel. The pencil ring spills by
 *  design and the Plan ends bar is drawn over the card's own edge, so neither counts. */
async function partsPastTheirCard(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = []
    for (const cell of document.querySelectorAll('table[data-month-grid] td')) {
      const box = cell.getBoundingClientRect()
      for (const part of cell.querySelectorAll('*')) {
        if (part.closest('svg') !== null || /_(sr|endBar)_/.test(part.getAttribute('class') ?? '')) continue
        if (part instanceof HTMLButtonElement) continue
        const rect = part.getBoundingClientRect()
        if (rect.width === 0 || rect.height === 0) continue
        const past = Math.max(
          rect.right - box.right,
          box.left - rect.left,
          rect.bottom - box.bottom,
          box.top - rect.top,
        )
        if (past > 1) found.push(`${(part.textContent ?? '').slice(0, 30)} (${Math.round(past)}px)`)
      }
    }
    return found
  })
}

const listShown = (page: Page) =>
  page.getByText('Showing as a list because the calendar does not fit at this text size.')

test('FIT1 a pay day that is not short, with Day 1 beside Dec 1, at 320, 390, 700, 800, 1024 and 1280: nothing reaches past its card', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await openEnter(page)
  const counter = entryCounter()
  await typeBalances(page, counter, '140', '38')
  await typePay(page, counter, '2026-12-09')
  for (const spec of DANA_COSTS) await addCost(page, counter, spec)
  await review(page)
  for (const width of [320, 390, 700, 800, 1024, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(listShown(page), `${width}: the calendar is not replaced by the list`).toHaveCount(0)
    expect(await partsPastTheirCard(page), `${width}: parts past their card`).toEqual([])
    // The chip says "Pay expected, not counted" only where the card holds it in full, and "Pay, not counted" in a narrower one.
    const chip = page.locator('[data-pay-chip]').locator('visible=true')
    const text = await chip.first().innerText()
    expect(['Pay expected, not counted', 'Pay, not counted'], `${width}: the chip`).toContain(text)
    if (width <= 1024) expect(text, `${width}: the narrow card`).toBe('Pay, not counted')
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(
      0,
    )
  }
  a11y.notApplicable('FIT1 reads the sizes of the picture that CB48 checks')
})

test('FIT2 a one-off cost with an amount that is not known and one with a long name stay inside their cards at 390 and 1280', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await openEnter(page)
  const counter = entryCounter()
  await typeBalances(page, counter, '500', null)
  await addCost(page, counter, { label: 'Phone', amount: 'unknown', day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
  await addCost(page, counter, {
    label: 'Family contribution and more',
    amount: '120',
    day: 'Day 3, Thu Dec 3',
    permitted: 'Cash only',
  })
  await review(page)
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await partsPastTheirCard(page), `${width}: parts past their card`).toEqual([])
    // The whole line is in the cell's name, so a cut line loses nothing for a screen reader.
    await expect(page.getByRole('button', { name: /^Day 5, Sat Dec 5.*Phone, amount I don't know/ })).toHaveCount(1)
    await expect(page.getByRole('button', { name: /^Day 3, Thu Dec 3.*Family contribution and more/ })).toHaveCount(1)
  }
  a11y.notApplicable('FIT2 reads the sizes of the picture that CB35 checks')
})

test('FIT3 a plan that begins on a Monday the 2nd opens on a blank Sunday the 1st that reads Nov 1 once', async ({
  page,
  a11y,
}) => {
  await openStart(page, '2026-11-02T12:00:00')
  await openEnter(page)
  const counter = entryCounter()
  await typeBalances(page, counter, '1000', null)
  await addCost(page, counter, {
    label: 'Food',
    amount: '10',
    when: 'Every day',
    first: 'Day 1, Mon Nov 2',
    permitted: 'Cash only',
  })
  await review(page)
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    const first = page.locator('table[data-month-grid] td').first()
    await expect(first).toHaveText('Nov 1')
    await expect(listShown(page)).toHaveCount(0)
  }
  a11y.notApplicable('FIT3 reads one cell of the picture that CB35 checks')
})

test('FIT4 John at 390: the last plan day is taller than a card of 56 pixels, so the word short clears its 5 pixel bottom edge', async ({
  page,
  a11y,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openStart(page)
  await press(page, 'Try a fictional example')
  await press(page, "Load John's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  const last = page.getByRole('button', { name: /^Day 14, Mon Dec 14/ })
  const clearance = await last.evaluate((button) => {
    const cell = button.closest('td')
    const word = [...button.querySelectorAll('span')].find((span) => span.textContent === 'short')
    if (cell === null || word === undefined) return null
    const edge = Number.parseFloat(getComputedStyle(cell).borderBottomWidth)
    return { edge, gap: cell.getBoundingClientRect().bottom - edge - word.getBoundingClientRect().bottom }
  })
  expect(clearance?.edge).toBe(5)
  expect(clearance?.gap ?? -99).toBeGreaterThanOrEqual(0)
  a11y.notApplicable('FIT4 reads one cell of the picture that CB35 checks')
})

test('FIT5 Dana at 1280 and 390: the figure of Cash and of Card reaches the right edge of its row', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 })
    const gaps = await page
      .getByRole('region', { name: 'Cash and card', exact: true })
      .locator('dl > div')
      .evaluateAll((rows) =>
        rows.map((row) => {
          const figure = row.querySelector('strong')?.getBoundingClientRect()
          return figure === undefined ? null : row.getBoundingClientRect().right - figure.right
        }),
      )
    expect(gaps.length, `${width}: the rows`).toBeGreaterThan(0)
    for (const gap of gaps) expect(gap ?? 99, `${width}: the figure ends at the row's edge`).toBeLessThanOrEqual(2)
  }
  a11y.notApplicable('FIT5 reads the rows of the picture that PL1 checks')
})
