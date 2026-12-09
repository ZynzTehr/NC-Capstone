// e2e/about-counting.spec.ts
// Row AB1 to AB3 of ticket 61, stage 3e (the owner's answers of 2026-12-08, ticket 35, answer 6): About and limits states the counted-pay
// rule as the approved lead line and two items (ticket 61, U4 B, `payRuleWords`), as the money picture and Enter do, and keeps its
// other words. The paper and the picture's own counting sentence are unchanged and are checked by their own rows.
import { expect, test } from './accessibility-fixture.ts'
import { aboutDialog, openAbout } from './support/about-dialog.ts'

const BEFORE =
  'A daily cost I entered through the plan end keeps going at the same amount each day. A daily cost with its own last day stops on that day. A cost with a date counts on that date.'
const LEAD = 'Pay I expect counts from the day I can use it, when both are true:'
const ITEMS = ['its amount and day are known', 'it is cash, or a direct deposit into a bank account I count']
const OTHERS = 'Other pay is listed, not counted, with its reason.'
const AFTER = 'The count stops at 180 days from Day 1. This is arithmetic on what I entered, not a prediction.'
const OLD_RULE = 'Pay I expect counts from the day I can use it when its amount and day are known'

for (const size of [
  { width: 390, height: 844 },
  { width: 1280, height: 900 },
] as const) {
  test.describe(`About at ${size.width} wide`, () => {
    test.use({ viewport: size })

    test('AB1 How days are counted holds the first three sentences, the lead line with its two items, the other-pay line and the last two sentences', async ({
      page,
      a11y,
    }) => {
      await page.goto('/')
      await openAbout(page)
      const section = aboutDialog(page).locator('div:has(> h3:text-is("How days are counted"))')
      await expect(section).toHaveCount(1)
      await expect(section.locator('> ul > li')).toHaveCount(4)
      await expect(section.locator('> ul > li').nth(0)).toHaveText(BEFORE)
      await expect(section.locator('> ul > li').nth(1)).toContainText(LEAD)
      await expect(section.locator('> ul > li').nth(1).locator('ul > li')).toHaveText(ITEMS)
      await expect(section.locator('> ul > li').nth(2)).toHaveText(OTHERS)
      await expect(section.locator('> ul > li').nth(3)).toHaveText(AFTER)
      await expect(aboutDialog(page)).not.toContainText(OLD_RULE)
      await expect(aboutDialog(page)).not.toContainText('Other pay is listed and not counted.')
      await a11y.check('about/empty')
    })

    test('AB2 the lead line and the items are the words of the money picture, and About keeps its other sections', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('AB2 reads the dialog of AB1')
      await page.goto('/')
      await openAbout(page)
      await expect(aboutDialog(page).getByRole('heading', { level: 3 })).toHaveText([
        'What this site does not do',
        'The opening page',
        'Keep my place',
        'What happens to what you type',
        'What to keep off this site',
        'How days are counted',
        'ZIP codes',
      ])
      await expect(aboutDialog(page)).toContainText('It uses no AI.')
      await expect(aboutDialog(page)).toContainText('A ZIP code is not an address.')
    })
  })
}
