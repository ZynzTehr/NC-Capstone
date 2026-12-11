// e2e/support/injection-places.ts
// Reaches every free-text field of the finished site (T1 to T9 plus Wren and Continue code input) for ticket 37.
import { expect } from '../privacy-guard.ts'
import type { Page } from '../privacy-guard.ts'
import { entryCounter } from './entry-count.ts'
import { openNoteDown } from './note-down.ts'
import { addCost, amountIn, press, typeBalances } from './typed-dana.ts'

export type View = { name: string; open(page: Page): Promise<void>; shows: boolean }
export type Place = {
  id: string
  screen: string
  field: string
  limit: number
  start(page: Page): Promise<void>
  type(page: Page, text: string): Promise<void>
  views: View[]
}

const PRINT_STUB = () => {
  window.print = () => undefined
}

export async function openAppStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.addInitScript(PRINT_STUB)
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'What do you need today?' })).toBeVisible()
}

export async function openEnterScreen(page: Page): Promise<void> {
  await openAppStart(page)
  await press(page, 'Work on my money')
  await press(page, 'Skip the questions and enter my money')
  await expect(page.getByRole('heading', { level: 1, name: 'Enter money and costs' })).toBeFocused()
}

async function loadDana(page: Page): Promise<void> {
  await openAppStart(page)
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await expect(page.getByRole('heading', { level: 1, name: 'Will my money last?' })).toBeFocused()
}

export const PLACES: readonly Place[] = [
  {
    id: 'T1',
    screen: 'enter',
    field: 'Time I counted it (optional)',
    limit: 20,
    start: openEnterScreen,
    async type(page, text) {
      const c = entryCounter()
      await typeBalances(page, c, '100', '20')
      await openNoteDown(page)
      await page.getByLabel('Time I counted it (optional)', { exact: true }).fill(text)
      await addCost(page, c, { label: 'Bus', amount: '5', day: 'Day 1, Tue Dec 1', permitted: 'Cash only' })
      await press(page, 'Review my money picture')
      await expect(page.getByRole('heading', { level: 1, name: 'Will my money last?' })).toBeFocused()
    },
    views: [
      { name: 'picture', shows: true, open: async () => undefined },
      {
        name: 'week-sheet',
        shows: true,
        async open(page) {
          await press(page, 'My week sheet')
          await expect(page.getByRole('heading', { level: 1, name: 'My week sheet' })).toBeFocused()
        },
      },
      {
        name: 'copy-by-hand',
        shows: true,
        async open(page) {
          await press(page, 'Copy by hand instead')
          await expect(page.getByRole('heading', { level: 1, name: 'Copy by hand' })).toBeVisible()
        },
      },
    ],
  },
  {
    id: 'T2',
    screen: 'enter',
    field: 'What it is',
    limit: 60,
    start: openEnterScreen,
    async type(page, text) {
      const c = entryCounter()
      await typeBalances(page, c, '100', '20')
      await addCost(page, c, { label: text, amount: '5', day: 'Day 1, Tue Dec 1', permitted: 'Cash only' })
      await press(page, 'Review my money picture')
      await expect(page.getByRole('heading', { level: 1, name: 'Will my money last?' })).toBeFocused()
    },
    views: [
      { name: 'picture', shows: true, open: async () => undefined },
      {
        name: 'week-sheet',
        shows: true,
        async open(page) {
          await press(page, 'My week sheet')
          await expect(page.getByRole('heading', { level: 1, name: 'My week sheet' })).toBeFocused()
        },
      },
      {
        name: 'copy-by-hand',
        shows: true,
        async open(page) {
          await press(page, 'Copy by hand instead')
          await expect(page.getByRole('heading', { level: 1, name: 'Copy by hand' })).toBeVisible()
        },
      },
    ],
  },
  {
    id: 'T3',
    screen: 'request',
    field: 'My request, in my own words',
    limit: 600,
    async start(page) {
      await loadDana(page)
      await press(page, 'Prepare a request for Family contribution')
      await expect(page.getByRole('heading', { level: 1, name: 'Prepare my request' })).toBeFocused()
    },
    async type(page, text) {
      await page.getByRole('radio', { name: 'A family member', exact: true }).check()
      await page.getByRole('radio', { name: 'Pay part now and the rest on a later day', exact: true }).check()
      await amountIn(page, 'Part I can pay on the original day').fill('23')
      await page
        .getByLabel('Day I can pay the rest', { exact: true })
        .selectOption({ label: 'A date after the plan ends' })
      await page.getByLabel('Date I can pay', { exact: true }).fill('2026-12-15')
      await page.getByLabel('My request, in my own words', { exact: true }).fill(text)
    },
    views: [
      { name: 'request', shows: false, open: async () => undefined },
      {
        name: 'request-sheet',
        shows: true,
        async open(page) {
          await press(page, 'Print my request')
          await expect(page.getByRole('heading', { level: 1, name: 'My request' })).toBeFocused()
        },
      },
    ],
  },
  {
    id: 'T4',
    screen: 'card-bill',
    field: 'What I will say or write',
    limit: 600,
    async start(page) {
      await openAppStart(page)
      await press(page, 'Ask about a card bill')
      await expect(page.getByRole('heading', { level: 1, name: 'Ask about my card bill' })).toBeFocused()
      await page.getByRole('radio', { name: 'Credit card minimum', exact: true }).check()
      await page.getByRole('radio', { name: "The card's issuer", exact: true }).check()
      await amountIn(page, 'Minimum payment due').fill('40')
      await page.getByRole('radio', { name: 'Cash only', exact: true }).check()
      await press(page, 'Keep this bill')
      await expect(page.getByLabel('What I will say or write', { exact: true })).toBeVisible()
    },
    async type(page, text) {
      await page.getByLabel('What I will say or write', { exact: true }).fill(text)
    },
    views: [
      { name: 'card-bill', shows: false, open: async () => undefined },
      {
        name: 'card-bill-sheet',
        shows: true,
        async open(page) {
          await press(page, 'Print questions and terms')
          await expect(page.getByRole('heading', { level: 1, name: 'My card bill request' })).toBeFocused()
        },
      },
    ],
  },
  {
    id: 'T5',
    screen: 'card-guide',
    field: 'My question for my card company',
    limit: 200,
    async start(page) {
      await openAppStart(page)
      await press(page, 'Check release-card terms')
      await expect(page.getByRole('heading', { level: 1, name: 'Get my remaining balance' })).toBeFocused()
    },
    async type(page, text) {
      await page.getByLabel('My question for my card company', { exact: true }).fill(text)
    },
    views: [
      { name: 'card-guide', shows: false, open: async () => undefined },
      {
        name: 'card-guide-sheet',
        shows: true,
        async open(page) {
          await press(page, 'Print these questions')
          await expect(page.getByRole('heading', { level: 1, name: 'Get my remaining balance' })).toBeFocused()
        },
      },
    ],
  },
  {
    id: 'T6',
    screen: 'record',
    field: 'Note (optional)',
    limit: 200,
    async start(page) {
      await loadDana(page)
      await press(page, 'Record what happened')
      await expect(page.getByRole('heading', { level: 1, name: 'Record what happened' })).toBeFocused()
    },
    async type(page, text) {
      await page.getByRole('radio', { name: 'Applying for help from an agency', exact: true }).check()
      await page.getByRole('radio', { name: 'Somewhere else', exact: true }).check()
      await page.getByRole('radio', { name: "Find my state's agency", exact: true }).check()
      await page.getByLabel('Note (optional)', { exact: true }).fill(text)
      await press(page, 'Write this record down')
      await expect(page.locator('main output')).toHaveText('Record 1 saved.')
    },
    views: [
      { name: 'record', shows: false, open: async () => undefined },
      {
        name: 'week-sheet-note',
        shows: true,
        async open(page) {
          await press(page, 'Choose records to print on My week sheet')
          await expect(page.getByRole('heading', { level: 1, name: 'My week sheet' })).toBeFocused()
          await page
            .getByRole('checkbox', {
              name: 'Action summaries (what I wrote down on Record what happened)',
              exact: true,
            })
            .check()
          await page
            .getByRole('checkbox', { name: "Record 1: Somewhere else, Find my state's agency", exact: true })
            .check()
          await page.getByRole('checkbox', { name: 'Note for record 1', exact: true }).check()
        },
      },
      {
        name: 'copy-by-hand-no-note',
        shows: false,
        async open(page) {
          await press(page, 'Copy by hand instead')
          await expect(page.getByRole('heading', { level: 1, name: 'Copy by hand' })).toBeVisible()
        },
      },
    ],
  },
  {
    id: 'T7',
    screen: 'update',
    field: 'Time I counted it (optional)',
    limit: 20,
    async start(page) {
      await openEnterScreen(page)
    },
    async type(page, text) {
      const c = entryCounter()
      await typeBalances(page, c, '100', '20')
      await openNoteDown(page)
      await page.getByLabel('Time I counted it (optional)', { exact: true }).fill('9am')
      await addCost(page, c, { label: text, amount: '5', day: 'Day 1, Tue Dec 1', permitted: 'Cash only' })
      await press(page, 'Review my money picture')
      await expect(page.getByRole('heading', { level: 1, name: 'Will my money last?' })).toBeFocused()
      await press(page, 'Update from today')
      await expect(page.getByRole('heading', { level: 1, name: 'Update from today' })).toBeFocused()
      await page.getByRole('checkbox', { name: /^Replace my count from/ }).check()
      await amountIn(page, 'Cash').fill('90')
      await amountIn(page, 'Money on my release card').fill('10')
      await page.getByRole('radio', { name: 'Available', exact: true }).check()
      await page.getByLabel('Time I counted it (optional)', { exact: true }).fill(text)
    },
    views: [
      { name: 'update', shows: true, open: async () => undefined },
      {
        name: 'picture-after-update',
        shows: true,
        async open(page) {
          await press(page, 'Update my money picture')
          await expect(page.getByRole('heading', { level: 1, name: 'Will my money last?' })).toBeFocused()
        },
      },
    ],
  },
  {
    id: 'T8',
    screen: 'continue',
    field: 'What it is',
    limit: 60,
    async start(page) {
      await openAppStart(page)
      await press(page, 'Continue my work')
      await expect(page.getByRole('heading', { level: 1, name: 'Continue my work' })).toBeFocused()
    },
    async type(page, text) {
      const c = entryCounter()
      await page.getByLabel('Line 1: Plan start, Day 1', { exact: true }).fill('2026-12-01')
      await page.getByLabel('Line 3: Balances counted on', { exact: true }).selectOption({ label: 'Day 1, Tue Dec 1' })
      await amountIn(page, 'Line 4: Cash').fill('100')
      await page
        .getByRole('group', { name: 'Line 5: Card', exact: true })
        .getByRole('checkbox', { name: 'No card' })
        .check()
      await addCost(page, c, { label: text, amount: '5', day: 'Day 1, Tue Dec 1', permitted: 'Cash only' })
      await press(page, 'Rebuild my figures')
      await expect(page.getByRole('heading', { level: 2, name: 'What my sheet rebuilds to' })).toBeFocused()
    },
    views: [
      {
        name: 'rebuilt-picture',
        shows: true,
        async open(page) {
          await press(page, 'Show my money picture')
          await expect(page.getByRole('heading', { level: 1, name: 'Will my money last?' })).toBeFocused()
        },
      },
    ],
  },
  {
    id: 'T9',
    screen: 'food',
    field: 'ZIP code',
    limit: 5,
    async start(page) {
      await openAppStart(page)
      await press(page, 'Start food assistance')
      await press(page, 'California · CalFresh')
      await expect(page.getByRole('heading', { level: 1, name: 'California food help (CalFresh)' })).toBeFocused()
    },
    async type(page, text) {
      const zipBox = page.getByLabel('ZIP code', { exact: true })
      await zipBox.fill('')
      await zipBox.pressSequentially(text)
      await press(page, 'Show the ways to apply')
    },
    views: [{ name: 'food-california', shows: false, open: async () => undefined }],
  },
]
