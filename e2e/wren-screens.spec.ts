// e2e/wren-screens.spec.ts
// Browser suite wren-screens: the rows of ticket 58, stage C (Wren on the rest of the screens and inside About), in Chromium and
// WebKit, on the built `out/` folder under the privacy guard. Day 1 is Tue Dec 1, 2026 and the clock is fixed. Playwright asks
// for reduced motion, so Wren answers at once. A row whose number is in the title is that row of the ticket.
import { ENTRIES, entryById, suggestedFor } from '../src/ui/wren/answers/index.ts'
import { TARGET_LIST, type WrenScreen } from '../src/ui/wren/targets.ts'
import { seeds } from './seeds.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { aboutButton, aboutDialog, closeAbout, openAbout } from './support/about-dialog.ts'
import { ENTER_HEADING, heading, z0, z1, z4 } from './support/a11y-states.ts'
import { editFromPicture, openWeekSheet } from './support/picture-helpers.ts'
import { press } from './support/typed-dana.ts'
import { HELP_RECORD, saveRecord } from './support/typed-record.ts'
import { arrived, next, openGuided, openOption, stepHeading, toStep, typeAmount } from './support/typed-guided.ts'
import {
  askWren,
  boxOf,
  card,
  DOCK_NAME,
  dock,
  gotIt,
  log,
  openWren,
  panel,
  ring,
  showMe,
  target,
  veil,
  wrenHeading,
} from './support/wren.ts'

test.use({ viewport: { width: 1280, height: 900 } })

/** The text of the page and every accessible name, as the labels an answer names are read in. */
const readable = (page: Page): Promise<string> =>
  page.evaluate(() =>
    [
      document.body.innerText,
      ...[...document.querySelectorAll('[aria-label]')].map((e) => e.getAttribute('aria-label')),
    ].join('\n'),
  )

const chipText = (id: string): string => entryById(id)?.chip ?? ''

type Stage = {
  screen: WrenScreen
  reach: (page: Page) => Promise<void>
  /** The entry whose chip is pressed for the answer with Show me, and the line its spotlight reads. */
  chip: string
  /** Every target of the screen in this state: each is on the page once, with a size (TG2 to TG4). */
  targets: string[]
  /** True when the screen holds the week sheet tab, so W05's labels are on it. */
  tab: boolean
}

/** The ids every screen with top Tabs has, and the ones full-bleed spreads have. */
const EVERY = ['screen-heading', 'foot-saved', 'tab-food']
const SPREAD_EVERY = ['screen-heading', 'foot-saved']
const ROUTES_HEADING = 'Help with essentials.'
const FOOD_HEADING = 'Start food assistance.'
const CREDIT_HEADING = 'Credit & identity.'

async function openFoodCalifornia(page: Page): Promise<void> {
  await z0(page)
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await expect(heading(page, ROUTES_HEADING)).toBeFocused()
  await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
  await press(page, 'California · CalFresh')
  await expect(heading(page, FOOD_HEADING)).toBeFocused()
}

async function danaRecord(page: Page): Promise<void> {
  await z1(page)
  await press(page, 'Record what happened')
  await expect(heading(page, 'Record what happened')).toBeFocused()
  await saveRecord(page, HELP_RECORD, 1)
}

/** The screens stage C marks, each in a state that shows its targets. */
const STAGES: Stage[] = [
  {
    screen: 'guided',
    reach: openGuided,
    chip: 'W12',
    targets: [...EVERY, 'guided-skip', 'guided-day1'],
    tab: false,
  },
  {
    screen: 'update',
    reach: async (page) => {
      await z4(page)
      await press(page, 'Update from today')
      await expect(heading(page, 'Update from today')).toBeFocused()
    },
    chip: 'W40',
    targets: [...EVERY, 'tab-week-sheet', 'update-extend'],
    tab: true,
  },
  {
    screen: 'record',
    reach: danaRecord,
    chip: 'W42',
    targets: [...EVERY, 'tab-week-sheet', 'record-choose'],
    tab: true,
  },
  {
    screen: 'week-sheet',
    reach: async (page) => {
      await z1(page)
      await openWeekSheet(page)
    },
    chip: 'W45',
    targets: [...EVERY, 'tab-week-sheet', 'sheet-sections', 'sheet-print'],
    tab: true,
  },
  {
    screen: 'sheet',
    reach: async (page) => {
      await z0(page)
      await press(page, 'Blank worksheet')
    },
    chip: 'W48',
    targets: [...EVERY, 'sheet-print'],
    tab: false,
  },
  {
    screen: 'copy',
    reach: async (page) => {
      await z1(page)
      await openWeekSheet(page)
      await press(page, 'Copy by hand instead')
    },
    chip: 'W02',
    targets: [...EVERY, 'tab-week-sheet'],
    tab: true,
  },
  {
    screen: 'continue',
    reach: async (page) => {
      await z0(page)
      await press(page, 'Open a saved plan')
      await expect(heading(page, 'Continue my work')).toBeFocused()
    },
    chip: 'W02',
    targets: [...EVERY, 'continue-code', 'continue-scan'],
    tab: false,
  },
  {
    screen: 'clear',
    reach: async (page) => {
      await z1(page)
      await page.locator('footer').getByRole('button', { name: 'Clear my work', exact: true }).click()
      await expect(heading(page, 'Clear my work')).toBeFocused()
    },
    chip: 'W52',
    targets: [...EVERY, 'tab-week-sheet', 'clear-button'],
    tab: true,
  },
  {
    screen: 'examples',
    reach: async (page) => {
      await z0(page)
      await press(page, 'Try an example')
      await expect(heading(page, 'Try a fictional example')).toBeFocused()
    },
    chip: 'W02',
    targets: [...EVERY],
    tab: false,
  },
  {
    screen: 'routes',
    reach: async (page) => {
      await z0(page)
      await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
      await expect(heading(page, ROUTES_HEADING)).toBeFocused()
    },
    chip: 'W53',
    targets: [...SPREAD_EVERY, 'routes-places'],
    tab: false,
  },
  {
    screen: 'food',
    reach: openFoodCalifornia,
    chip: 'W55',
    targets: [...SPREAD_EVERY, 'food-zip'],
    tab: false,
  },
  {
    screen: 'about',
    reach: async (page) => {
      await z0(page)
      await openAbout(page)
    },
    chip: 'W58',
    targets: ['about-keep-off'],
    tab: false,
  },
  {
    screen: 'credit',
    reach: async (page) => {
      await z0(page)
      await page.locator('main nav[aria-label="Choose a topic"] button').nth(4).click()
      await expect(heading(page, CREDIT_HEADING)).toBeFocused()
    },
    chip: 'W67',
    targets: [...SPREAD_EVERY, 'credit-questions'],
    tab: false,
  },
  {
    screen: 'credit-route',
    reach: async (page) => {
      await z0(page)
      await page.locator('main nav[aria-label="Choose a topic"] button').nth(4).click()
      await expect(heading(page, CREDIT_HEADING)).toBeFocused()
      await press(page, 'Credit report words')
      await expect(page.getByRole('heading', { level: 2, name: 'The words a report uses' })).toBeVisible()
    },
    chip: 'W61',
    targets: [
      ...SPREAD_EVERY,
      'credit-word-bureau',
      'credit-word-collection',
      'credit-word-inquiry',
      'credit-word-dispute',
      'credit-word-freeze',
      'credit-word-fraud-alert',
    ],
    tab: false,
  },
]

/** The id list of the ticket for a screen, to check each stage's targets against it. */
const listed = (screen: WrenScreen): string[] =>
  TARGET_LIST.filter((spec) => spec.screens === 'every' || spec.screens.some((own) => own === screen)).map(
    (spec) => spec.id,
  )

test.describe('the labels the answers name, on the rest of the screens', () => {
  for (const stage of STAGES) {
    test(`ST3 every label an answer for ${stage.screen} names is on ${stage.screen}, in the state that shows it`, async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('ST3 reads the text of the screen; the sweeps check each screen')
      await stage.reach(page)
      let text = await readable(page)
      // The guided start names "I don't know" in the card access of its second step, whose first option opens on arrival.
      if (stage.screen === 'guided') {
        await toStep(page, 2, 'What I have')
        text += `\n${await readable(page)}`
      }
      const missing: string[] = []
      const isSpread =
        stage.screen === 'routes' ||
        stage.screen === 'food' ||
        stage.screen === 'credit' ||
        stage.screen === 'credit-route'
      for (const entry of ENTRIES) {
        const here = entry.screens === 'any' ? stage.screen !== 'about' : entry.screens.includes(stage.screen)
        if (!here) continue
        if (isSpread && entry.id === 'W03') continue
        if (stage.screen === 'credit' && entry.id === 'W67') continue
        // W05 names "My week sheet", the paper, and "Week sheet", the tab. Only the tab is a label on every screen that has the
        // tab; the paper's name is a label of the screens that print it, which the picture's own row reads.
        const names = entry.id === 'W05' ? (stage.tab ? ['Week sheet'] : []) : entry.names
        for (const label of names) if (!text.includes(label)) missing.push(`${entry.id}: ${label}`)
      }
      expect(missing).toEqual([])
    })
  }
})

test.describe('every target of the rest of the screens is on the page once, with a size', () => {
  for (const stage of STAGES) {
    test(`TG2 to TG4 on ${stage.screen} every target is on the page once, with a size`, async ({ page, a11y }) => {
      a11y.notApplicable('TG2 reads marks; the sweeps check the screen')
      await stage.reach(page)
      // Every id of this screen that the state does not show is one the state is not meant to show, and each is named here.
      const owed = listed(stage.screen).filter((id) => !stage.targets.includes(id))
      const absent: Record<string, string[]> = {
        guided: ['tab-week-sheet', 'guided-owed', 'guided-income', 'guided-bank'],
        sheet: ['tab-week-sheet'],
        continue: ['tab-week-sheet'],
        examples: ['tab-week-sheet'],
        routes: ['tab-food', 'tab-week-sheet'],
        food: ['tab-food', 'tab-week-sheet'],
        about: [...EVERY, 'tab-week-sheet'],
        credit: ['tab-food', 'tab-week-sheet'],
        'credit-route': ['tab-food', 'tab-week-sheet'],
      }
      expect(owed.toSorted(), stage.screen).toEqual((absent[stage.screen] ?? []).toSorted())
      for (const id of stage.targets) {
        await expect(target(page, id), id).toHaveCount(1)
        await expect(target(page, id), id).toBeVisible()
      }
      // A target not in this state is not on the page twice either: at most one element carries any id of the screen.
      for (const id of owed) expect(await target(page, id).count(), id).toBeLessThanOrEqual(1)
    })
  }

  test('TG3 the guided start has each of its targets on its own step, and the skip on the last step while nothing is answered', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('TG3 reads marks; the sweeps check the screen')
    await openGuided(page)
    await expect(target(page, 'guided-skip')).toHaveCount(1)
    await expect(target(page, 'guided-day1')).toBeVisible()
    await next(page)
    await arrived(page, 'What I have')
    // The bank option is a button of the step, and the skip is on the first step only.
    await expect(target(page, 'guided-bank')).toHaveCount(1)
    await expect(target(page, 'guided-bank')).toHaveText('Bank account')
    await expect(target(page, 'guided-day1')).toHaveCount(0)
    await expect(target(page, 'guided-skip')).toHaveCount(0)
    await next(page)
    await arrived(page, 'Everyday costs')
    await next(page)
    await arrived(page, 'Payments I owe')
    await expect(target(page, 'guided-owed')).toHaveCount(1)
    await expect(target(page, 'guided-owed')).toHaveText('Payments I owe')
    await expect(target(page, 'guided-bank')).toHaveCount(0)
    await next(page)
    await arrived(page, 'Income')
    await expect(target(page, 'guided-income')).toHaveCount(1)
    await expect(target(page, 'guided-income')).toBeVisible()
    await expect(target(page, 'guided-owed')).toHaveCount(0)
    await next(page)
    await expect(page.getByRole('heading', { level: 2, name: 'Ready to check' })).toBeFocused()
    await expect(target(page, 'guided-skip')).toHaveCount(1)
    await expect(target(page, 'guided-skip')).toHaveText('Skip the questions and enter my money')
  })

  test('TG3 the guided start has no skip on the last step once something is answered', async ({ page, a11y }) => {
    a11y.notApplicable('TG3 reads marks; the sweeps check the screen')
    await openGuided(page)
    await next(page)
    await arrived(page, 'What I have')
    await openOption(page, 'Cash')
    await page.getByRole('group', { name: 'Cash', exact: true }).getByLabel('Amount in dollars').fill('20')
    await next(page)
    await arrived(page, 'Everyday costs')
    await next(page)
    await arrived(page, 'Payments I owe')
    await next(page)
    await arrived(page, 'Income')
    await next(page)
    await expect(page.getByRole('heading', { level: 2, name: 'Ready to check' })).toBeFocused()
    await expect(target(page, 'guided-skip')).toHaveCount(0)
  })

  test('TG3 Record shows its choose button once a record is saved, and not before', async ({ page, a11y }) => {
    a11y.notApplicable('TG3 reads marks; the sweeps check the screen')
    await z1(page)
    await press(page, 'Record what happened')
    await expect(heading(page, 'Record what happened')).toBeFocused()
    // With no record saved there is no button to point at.
    await expect(target(page, 'record-choose')).toHaveCount(0)
    await saveRecord(page, HELP_RECORD, 1)
    await expect(target(page, 'record-choose')).toHaveCount(1)
    await expect(target(page, 'record-choose')).toHaveText('Choose records to print on My week sheet')
  })
})

test.describe('axe in every state of Wren, on the rest of the screens and in About', () => {
  for (const stage of STAGES) {
    test(`AX1 ${stage.screen}: the dock at rest, the panel open, an answer with Show me and the spotlight pass axe at 320, 1280 and 640 at 200 percent text`, async ({
      page,
      a11y,
    }) => {
      await stage.reach(page)
      await a11y.check(`${stage.screen}/wren-dock`)
      await openWren(page)
      await a11y.check(`${stage.screen}/wren-panel`)
      await panel(page)
        .getByRole('button', { name: chipText(stage.chip), exact: true })
        .click()
      await expect(showMe(page)).toHaveCount(1)
      await a11y.check(`${stage.screen}/wren-answer`)
      await showMe(page).click()
      await expect(card(page)).toBeVisible()
      await a11y.check(`${stage.screen}/wren-spotlight`)
    })
  }

  for (const stage of STAGES) {
    test(`SP1 on ${stage.screen} Show me rings the thing and the card says the line of the answer`, async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('SP1 reads the spotlight; AX1 checks its states')
      await stage.reach(page)
      await openWren(page)
      await panel(page)
        .getByRole('button', { name: chipText(stage.chip), exact: true })
        .click()
      await showMe(page).click()
      await expect(card(page)).toBeVisible()
      await expect(card(page)).toContainText(entryById(stage.chip)?.callout ?? 'missing')
      await expect(gotIt(page)).toBeFocused()
      const id = stage.chip === 'W02' ? 'foot-saved' : stage.targets.at(-1) === undefined ? '' : pointOf(stage)
      const box = await boxOf(page, `[data-help="${id}"]`)
      const around = await boxOf(page, '[data-wren="ring"]')
      expect(Math.abs(around.x - (box.x - 8))).toBeLessThanOrEqual(1)
      expect(Math.abs(around.y - (box.y - 8))).toBeLessThanOrEqual(1)
      expect(Math.abs(around.width - (box.width + 16))).toBeLessThanOrEqual(1)
      expect(Math.abs(around.height - (box.height + 16))).toBeLessThanOrEqual(1)
      await page.keyboard.press('Escape')
      await expect(card(page)).toHaveCount(0)
      await expect(panel(page)).toBeVisible()
      await expect(showMe(page)).toBeFocused()
    })
  }
})

/** The id an answer of the stage points at. */
function pointOf(stage: Stage): string {
  const entry = entryById(stage.chip)
  const own = entry?.target
  if (own === null || own === undefined) return ''
  return typeof own === 'string' ? own : (own[stage.screen] ?? '')
}

test.describe('another screen, from the rest of the screens', () => {
  test('CX7 Dana is entered, on Enter, asking to skip the questions gets the answer and says the screen cannot open', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('CX7 reads the answer; CX8 checks the hop')
    await z1(page)
    await editFromPicture(page)
    await openWren(page)
    await askWren(page, 'skip questions')
    await expect(log(page)).toContainText(entryById('W12')?.answer[0] ?? 'missing')
    await expect(log(page)).toContainText('That screen cannot open from here right now.')
    expect(
      await panel(page)
        .getByRole('button', { name: /^Take me to/ })
        .count(),
    ).toBe(0)
    expect(await showMe(page).count()).toBe(0)
  })

  test('CX8 an empty session on Enter, asking to skip the questions and pressing the button opens the guided start and rings the skip', async ({
    page,
    a11y,
  }) => {
    await openGuided(page)
    await press(page, 'Skip the questions and enter my money')
    await expect(heading(page, ENTER_HEADING)).toBeFocused()
    const entries = await page.evaluate(() => history.length)
    await openWren(page)
    await askWren(page, 'skip questions')
    await expect(log(page)).toContainText(entryById('W12')?.answer[0] ?? 'missing')
    const hop = panel(page).getByRole('button', { name: 'Take me to A few questions first and show me', exact: true })
    await expect(hop).toHaveCount(1)
    await a11y.check('enter/wren-answer')
    await hop.click()
    await expect(heading(page, 'A few questions first')).toBeVisible()
    await expect(card(page)).toBeVisible()
    await expect(card(page)).toContainText('Press this to skip the questions.')
    await expect(panel(page)).toBeHidden()
    expect(await page.evaluate(() => history.length)).toBe(entries + 1)
    expect(new URL(page.url()).pathname).toBe('/')
    await expect(target(page, 'guided-skip')).toBeInViewport()
    await page.keyboard.press('Escape')
    await expect(panel(page)).toBeVisible()
    await expect(log(page).locator('[data-turn]')).toHaveCount(1)
    await expect(showMe(page)).toBeFocused()
  })

  test('CX1 a hop from the money picture to My week sheet rings what prints', async ({ page, a11y }) => {
    a11y.notApplicable('CX1 reads the hop; CX8 checks it on the guided start')
    await z1(page)
    await openWren(page)
    await askWren(page, 'what is on my week sheet')
    await panel(page).getByRole('button', { name: 'Take me to My week sheet and show me', exact: true }).click()
    await expect(heading(page, 'My week sheet')).toBeVisible()
    await expect(card(page)).toContainText('Choose what prints here.')
    await expect(target(page, 'sheet-sections')).toBeInViewport()
    await page.keyboard.press('Escape')
    await expect(panel(page)).toBeVisible()
  })

  test('CX10 from Start on an empty session, asking about a bank account hops to Enter money and costs, where the bank option is always drawn', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('CX10 reads the hop; CX8 checks the guided start')
    await z0(page)
    await openWren(page)
    await askWren(page, 'bank')
    await expect(log(page)).toContainText(entryById('W17')?.answer[0] ?? 'missing')
    await panel(page).getByRole('button', { name: 'Take me to Enter money and costs and show me', exact: true }).click()
    await expect(heading(page, ENTER_HEADING)).toBeVisible()
    await expect(card(page)).toContainText('Bank money is your choice.')
    await expect(target(page, 'enter-bank')).toBeInViewport()
  })

  test('CX13 the guided start reopens on the step the person left, so asking about day 1 from another tab hops to Enter, which has the line', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('CX13 reads the hop')
    await openGuided(page)
    await next(page)
    await openOption(page, 'Cash')
    await typeAmount(page, 'Cash', '40')
    await next(page)
    await expect(stepHeading(page, 'Everyday costs')).toBeVisible()
    // Leaving by a tab holds the answers and the step, and the session is still empty.
    await page.getByRole('navigation', { name: 'Screens', exact: true }).getByRole('button', { name: 'Food' }).click()
    await expect(heading(page, ROUTES_HEADING)).toBeVisible()
    await openWren(page)
    await askWren(page, 'what does day 1 mean')
    await expect(log(page)).toContainText(entryById('W13')?.answer[0] ?? 'missing')
    await expect(panel(page).getByRole('button', { name: 'Take me to A few questions first and show me' })).toHaveCount(
      0,
    )
    await panel(page).getByRole('button', { name: 'Take me to Enter money and costs and show me', exact: true }).click()
    await expect(heading(page, ENTER_HEADING)).toBeVisible()
    await expect(target(page, 'enter-day1')).toBeInViewport()
  })

  test('CX11 from Start with no work held, asking about Clear my work gives the answer and no button, because Clear would show none', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('CX11 reads the answer')
    await z0(page)
    await openWren(page)
    await askWren(page, 'clear my work')
    await expect(log(page)).toContainText(entryById('W52')?.answer[0] ?? 'missing')
    expect(
      await panel(page)
        .getByRole('button', { name: /^Take me to/ })
        .count(),
    ).toBe(0)
    expect(await showMe(page).count()).toBe(0)
  })

  test('CX12 from the money picture with Dana held, asking about Clear my work hops to it and rings the clear button', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('CX12 reads the hop')
    await z1(page)
    await openWren(page)
    await askWren(page, 'clear my work')
    await panel(page).getByRole('button', { name: 'Take me to Clear my work and show me', exact: true }).click()
    await expect(heading(page, 'Clear my work')).toBeVisible()
    await expect(card(page)).toContainText('Press this to clear your work.')
    await expect(target(page, 'clear-button')).toBeInViewport()
  })

  test('CX1 a hop to Food, once a place is chosen, rings the ZIP box', async ({ page, a11y }) => {
    a11y.notApplicable('CX1 reads the hop; CX6 checks the closed screen')
    await openFoodCalifornia(page)
    await press(page, 'Choose a different place')
    await expect(heading(page, ROUTES_HEADING)).toBeFocused()
    // The place stays chosen, so Food can open from the chooser, and the hop rings the ZIP box.
    await openWren(page)
    await askWren(page, 'zip code')
    await panel(page).getByRole('button', { name: 'Take me to Start food assistance and show me', exact: true }).click()
    await expect(card(page)).toContainText('Type your ZIP code here.')
    await expect(target(page, 'food-zip')).toBeInViewport()
  })
})

test.describe('Wren inside the About dialog', () => {
  test('AB1 to AB5 the dock is inside the dialog, Show me rings What to keep off this site, Escape closes the panel and then About, and the log is gone after', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('AB1 to AB5 read the dialog; AX1 checks its states')
    await z0(page)
    await openAbout(page)
    const about = aboutDialog(page)
    // AB1: the dock is the dialog's own, can be pressed, and the page has no other.
    await expect(about.getByRole('button', { name: DOCK_NAME, exact: true })).toBeVisible()
    await expect(dock(page)).toHaveCount(1)
    await dock(page).click()
    await expect(panel(page)).toBeVisible()
    await expect(about.locator('[data-wren="panel"]')).toHaveCount(1)
    await expect(wrenHeading(page)).toBeFocused()
    // SC1: the chips of the dialog are the table's.
    for (const id of suggestedFor('about')) {
      await expect(panel(page).getByRole('button', { name: chipText(id), exact: true })).toBeVisible()
    }
    // AB2: the ring is round "What to keep off this site", and the veil and card are in the dialog's top layer.
    await askWren(page, 'what should i not type')
    await expect(log(page)).toContainText(entryById('W58')?.answer[0] ?? 'missing')
    await showMe(page).click()
    await expect(card(page)).toBeVisible()
    await expect(card(page)).toContainText('Keep these off this site.')
    await expect(about.locator('[data-wren="veil"]')).toHaveCount(1)
    await expect(about.locator('[data-wren="ring"]')).toHaveCount(1)
    await expect(about.locator('[data-wren="card"]')).toHaveCount(1)
    const keepOff = await boxOf(page, '[data-help="about-keep-off"]')
    const around = await boxOf(page, '[data-wren="ring"]')
    expect(Math.abs(around.x - (keepOff.x - 8))).toBeLessThanOrEqual(1)
    expect(Math.abs(around.y - (keepOff.y - 8))).toBeLessThanOrEqual(1)
    await expect(about.getByRole('heading', { level: 3, name: 'What to keep off this site' })).toBeInViewport()
    // The veil is what is under the pointer beside the dialog, so a click there ends the dim and presses nothing.
    expect(await page.evaluate(() => document.elementFromPoint(20, 20)?.getAttribute('data-wren'))).toBe('veil')
    // The first Escape ends the spotlight, and About stays.
    await page.keyboard.press('Escape')
    await expect(card(page)).toHaveCount(0)
    await expect(about).toBeVisible()
    await expect(panel(page)).toBeVisible()
    await expect(showMe(page)).toBeFocused()
    // AB3: the next Escape closes the panel and About stays, with focus on the dock.
    await page.keyboard.press('Escape')
    await expect(panel(page)).toHaveCount(0)
    await expect(about).toBeVisible()
    await expect(dock(page)).toBeFocused()
    // AB4: and the one after closes About, with focus on About and limits in the foot.
    await page.keyboard.press('Escape')
    await expect(about).toBeHidden()
    await expect(aboutButton(page)).toBeFocused()
    // AB5: the page's own dock is back, outside any dialog, and the log from the dialog is gone.
    await expect(dock(page)).toHaveCount(1)
    expect(await dock(page).evaluate((node) => node.closest('dialog') === null)).toBe(true)
    await openWren(page)
    await expect(log(page).locator('[data-turn]')).toHaveCount(0)
  })

  test('AB3 Escape with the panel open and focus on About’s Close closes the panel and leaves About open', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('AB3 reads the dialog; AX1 checks its states')
    await z0(page)
    await openAbout(page)
    await openWren(page)
    await aboutDialog(page).getByRole('button', { name: 'Close', exact: true }).focus()
    await page.keyboard.press('Escape')
    await expect(panel(page)).toHaveCount(0)
    await expect(aboutDialog(page)).toBeVisible()
    await expect(dock(page)).toBeFocused()
    await closeAbout(page)
  })

  test('AB5 Close ends the dialog with the panel open, and nothing of the dialog’s log is left on the screen behind', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('AB5 reads the dialog; AX1 checks its states')
    await z0(page)
    await openAbout(page)
    await openWren(page)
    await askWren(page, 'who are you')
    await expect(log(page).locator('[data-turn]')).toHaveCount(1)
    await aboutDialog(page).getByRole('button', { name: 'Close', exact: true }).focus()
    await page.keyboard.press('Enter')
    await expect(aboutDialog(page)).toBeHidden()
    await expect(panel(page)).toHaveCount(0)
    await expect(dock(page)).toBeVisible()
    await openWren(page)
    await expect(log(page).locator('[data-turn]')).toHaveCount(0)
  })

  test('CX9 inside About an answer about another screen says the screen cannot open and offers no button, and the foot behind is not rung', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('CX9 reads the answer; AB1 checks the dialog')
    await z1(page)
    await openAbout(page)
    await openWren(page)
    await askWren(page, 'red circle')
    await expect(log(page)).toContainText('The red circle marks the first short day.')
    await expect(log(page)).toContainText('That screen cannot open from here right now.')
    expect(
      await panel(page)
        .getByRole('button', { name: /^Take me to/ })
        .count(),
    ).toBe(0)
    // An answer that points at the foot behind the dialog has no Show me, because the dialog covers the foot.
    await askWren(page, 'is anything saved')
    expect(await showMe(page).count()).toBe(0)
    expect(await veil(page).count()).toBe(0)
    expect(await ring(page).count()).toBe(0)
  })

  test('PV1 every seed typed into Wren inside About leaves nothing: no request, no address, no storage, no history entry', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('PV1 reads the guard; the guard fails the test on a leak')
    await z0(page)
    const requests: string[] = []
    page.on('request', (request) => requests.push(request.url()))
    const entries = await page.evaluate(() => history.length)
    await openAbout(page)
    await openWren(page)
    for (const seed of seeds) await askWren(page, seed.typed)
    await askWren(page, 'ssn 123 45 6789')
    await askWren(page, 'what should i not type')
    await showMe(page).last().click()
    await expect(card(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(log(page)).toContainText('ssn 123 45 6789')
    expect(await page.evaluate(() => history.length)).toBe(entries)
    expect(await page.title()).not.toContain('123')
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
    await expect(aboutDialog(page)).toBeHidden()
    await openWren(page)
    await expect(log(page)).not.toContainText('ssn')
    expect(requests).toEqual([])
  })
})
