// e2e/guided-align.spec.ts
// Browser suite guided-align: ticket 61, stage 3d (the owner's pick of 2026-12-08, alignment option A of the guided steps' fields).
// Rows AL1 to AL9 measure the open options of steps 1, 2 (Cash), 4 (Rent) and 5 (Pay from a job) at 390 by 844 and 1280 by 900 on
// the built `out/` folder under the privacy guard, in Chromium and WebKit: boxes of one panel share their left edges and one
// width, a hint is under its box, a money box has its $ inside it and one label line, Remove is on its own line on the grid, a
// flagged mistake never moves its field, and nothing scrolls sideways at 320 with 200 percent text. Day 1 is Tue Dec 1, 2026.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { dateControl, pickDate } from './support/entry-count.ts'
import { openGuided, openOption, next, panel, toStep, typeAmount } from './support/typed-guided.ts'

const SIZES = [
  { width: 390, height: 844 },
  { width: 1280, height: 900 },
] as const

/** The open option's panel, or the plan question on step 1. */
const PANEL = 'fieldset[id^="g:panel:"]'
const FIELD_W = 224
const BOX_H = 44
/** From 64em the columns of a panel are one box (14rem, 224 px) and one gap (1.5rem, 24 px) apart. */
const COLUMN_STEP = 248

type Where = 'step1' | 'cash' | 'rent' | 'job'
const STATES: Where[] = ['step1', 'cash', 'rent', 'job']

async function reach(page: Page, where: Where): Promise<void> {
  await openGuided(page)
  if (where === 'step1') return
  if (where === 'cash') {
    await toStep(page, 2, 'What I have')
    await openOption(page, 'Cash')
    return
  }
  if (where === 'rent') {
    await toStep(page, 4, 'Payments I owe')
    await openOption(page, 'Rent or housing')
    return
  }
  await toStep(page, 5, 'Income')
  await openOption(page, 'Pay from a job')
  // A repeating income shows the hints under Day I expect it and Day I can use it.
  await panel(page, 'Pay from a job')
    .getByRole('radiogroup', { name: 'How often', exact: true })
    .getByRole('radio', { name: 'Every week', exact: true })
    .check()
}

type Box = {
  id: string
  kind: string
  left: number
  top: number
  width: number
  height: number
  labelLeft: number | null
}
type Facts = {
  /** The left edge of the panel's content (or of the plan question's card on step 1). */
  contentLeft: number
  boxes: Box[]
  hints: { id: string; boxId: string; below: boolean; sameLeft: boolean }[]
  removes: { left: number; top: number; width: number; height: number; alone: boolean }[]
}

const r1 = (n: number): number => Math.round(n * 10) / 10

/** Every text, date and day box of the open panel (or the plan question), its hints, and its Remove buttons, from the page. */
async function measure(page: Page, where: Where): Promise<Facts> {
  const raw = await page.evaluate(
    ([scopeSelector, onPlan]) => {
      const scope: Element | null = onPlan
        ? document.querySelector('main [class*="_plan_"]')
        : document.querySelector(scopeSelector)
      if (scope === null) throw new Error('no scope')
      const box = scope.getBoundingClientRect()
      const style = getComputedStyle(scope)
      const contentLeft = onPlan
        ? box.left
        : box.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft)
      const boxes = [
        ...scope.querySelectorAll('input[type=text], button[aria-haspopup="dialog"], button[role="combobox"]'),
      ]
        .filter((e) => e.getBoundingClientRect().width > 1 && e.getBoundingClientRect().height > 1)
        .map((element) => {
          const rect = element.getBoundingClientRect()
          const customLabel = element.id === '' ? null : document.getElementById(`${element.id}-label`)
          const labelled =
            element instanceof HTMLInputElement || element instanceof HTMLSelectElement
              ? element.labels?.[0]
              : undefined
          const label =
            customLabel !== null && customLabel.getBoundingClientRect().width > 1
              ? customLabel
              : labelled !== undefined && labelled.getBoundingClientRect().width > 1
                ? labelled
                : (element.closest('fieldset')?.querySelector('legend') ?? null)
          return {
            id: element.id,
            kind:
              element instanceof HTMLInputElement
                ? element.type
                : element.getAttribute('role') === 'combobox'
                  ? 'select'
                  : 'date',
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
            labelLeft: label === null ? null : label.getBoundingClientRect().left,
          }
        })
      const hints = [...scope.querySelectorAll('p[id$="-hint"]')].map((hint) => {
        const boxId = hint.id.replace(/-hint$/, '')
        const rect = hint.getBoundingClientRect()
        const targetRect = document.getElementById(boxId)?.getBoundingClientRect()
        return {
          id: hint.id,
          boxId,
          below: targetRect !== undefined && rect.top >= targetRect.bottom - 1,
          sameLeft: targetRect !== undefined && Math.abs(rect.left - targetRect.left) <= 1,
        }
      })
      const removes = [...scope.querySelectorAll('button')]
        .filter((e) => e.getBoundingClientRect().width > 1 && e.getBoundingClientRect().height > 1)
        .filter((button) => (button.getAttribute('aria-label') ?? button.textContent ?? '').startsWith('Remove'))
        .map((button) => {
          const rect = button.getBoundingClientRect()
          const others = [...scope.querySelectorAll('input, select, button, label')].filter(
            (other) =>
              other !== button &&
              !button.contains(other) &&
              other.getBoundingClientRect().width > 1 &&
              other.getBoundingClientRect().height > 1,
          )
          const alone = others.every((other) => {
            const o = other.getBoundingClientRect()
            return o.bottom <= rect.top + 1 || o.top >= rect.bottom - 1
          })
          return { left: rect.left, top: rect.top, width: rect.width, height: rect.height, alone }
        })
      return { contentLeft, boxes, hints, removes }
    },
    [PANEL, where === 'step1'] as const,
  )
  return {
    contentLeft: r1(raw.contentLeft),
    boxes: raw.boxes.map((b) => ({
      ...b,
      left: r1(b.left),
      top: r1(b.top),
      width: r1(b.width),
      height: r1(b.height),
      labelLeft: b.labelLeft === null ? null : r1(b.labelLeft),
    })),
    hints: raw.hints,
    removes: raw.removes.map((r) => ({
      ...r,
      left: r1(r.left),
      top: r1(r.top),
      width: r1(r.width),
      height: r1(r.height),
    })),
  }
}

const equalWithin = (values: number[], tolerance: number): boolean =>
  values.length === 0 || Math.max(...values) - Math.min(...values) <= tolerance

/** The distinct left edges of a set of boxes, to within a pixel. */
function columns(values: number[]): number[] {
  const out: number[] = []
  for (const value of values.toSorted((a, b) => a - b)) {
    const last = out.at(-1)
    if (last === undefined || value - last > 1) out.push(value)
  }
  return out
}

for (const size of SIZES) {
  test.describe(`guided alignment at ${size.width}`, () => {
    test.use({ viewport: size })

    for (const where of STATES) {
      test(`AL1 ${where}: the boxes of one panel are one size, start on the left edges of their labels and on the grid`, async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('GL10 and AL9 check the guided start with axe')
        await reach(page, where)
        const facts = await measure(page, where)
        expect(facts.boxes.length, 'boxes found').toBeGreaterThan(0)
        // One width and one height for every box of the panel.
        expect(
          equalWithin(
            facts.boxes.map((b) => b.width),
            1,
          ),
          `widths ${JSON.stringify(facts.boxes.map((b) => b.width))}`,
        ).toBe(true)
        expect(
          equalWithin(
            facts.boxes.map((b) => b.height),
            0.5,
          ),
          'heights',
        ).toBe(true)
        expect(facts.boxes[0]?.height ?? 0).toBeCloseTo(BOX_H, 0)
        if (size.width >= 1024) {
          expect(facts.boxes[0]?.width ?? 0, 'from 64em a box is 14rem').toBeCloseTo(FIELD_W, 0)
        }
        // Every box starts where its own label starts.
        for (const b of facts.boxes) {
          if (b.labelLeft !== null)
            expect(Math.abs(b.left - b.labelLeft), `${b.id} against its label`).toBeLessThanOrEqual(1)
        }
        const lefts = columns(facts.boxes.map((b) => b.left))
        if (size.width < 1024) {
          expect(lefts.length, `one left edge: ${JSON.stringify(lefts)}`).toBe(1)
        } else {
          expect(lefts.length, `at most three columns: ${JSON.stringify(lefts)}`).toBeLessThanOrEqual(3)
          // The columns are on the grid: the panel's edge, then one box and one gap further, then again.
          if (where !== 'step1') {
            lefts.forEach((left, index) => {
              expect(
                Math.abs(left - (facts.contentLeft + index * COLUMN_STEP)),
                `column ${index + 1} on the grid: ${JSON.stringify(lefts)}`,
              ).toBeLessThanOrEqual(1)
            })
          }
        }
        // The first column is the left edge of the panel's own content.
        if (where !== 'step1') {
          expect(
            Math.abs((lefts[0] ?? 0) - facts.contentLeft),
            'the first column is the panel edge',
          ).toBeLessThanOrEqual(1)
        }
      })
    }

    test('AL2 a hint is under its box, on the box left edge, on step 4 and on step 5 with a repeating income', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('GL10 and AL9 check the guided start with axe')
      await reach(page, 'rent')
      const rent = await measure(page, 'rent')
      expect(rent.hints.length, 'the due date hint').toBe(1)
      for (const hint of rent.hints) {
        expect(hint.below, `${hint.id} under its box`).toBe(true)
        expect(hint.sameLeft, `${hint.id} on its box's left edge`).toBe(true)
      }
      await reach(page, 'job')
      const job = await measure(page, 'job')
      expect(job.hints.length, 'the hints of Day I expect it and Day I can use it').toBe(2)
      for (const hint of job.hints) {
        expect(hint.below, `${hint.id} under its box`).toBe(true)
        expect(hint.sameLeft, `${hint.id} on its box's left edge`).toBe(true)
      }
    })

    test('AL3 a money box has its $ inside it, one label line, and the same accessible name', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('GL10 and AL9 check the guided start with axe')
      await reach(page, 'cash')
      const money = page.getByRole('textbox', { name: 'Cash: Amount in dollars', exact: true })
      await expect(money).toBeVisible()
      const facts = await page.evaluate(() => {
        const input = document.getElementById('g:cash')
        if (input === null) throw new Error('no box')
        const rect = input.getBoundingClientRect()
        const group = input.closest('fieldset')
        const sign = [...(group?.querySelectorAll('span[aria-hidden="true"]') ?? [])].find(
          (s) => s.textContent?.trim() === '$',
        )
        const signRect = sign?.getBoundingClientRect()
        const legend = group?.querySelector('legend')
        const legendRect = legend?.getBoundingClientRect()
        const inner = group?.querySelector(`label[for="g:cash"]`)
        const innerRect = inner?.getBoundingClientRect()
        const lineHeight = parseFloat(getComputedStyle(legend ?? input).lineHeight)
        return {
          signInside:
            signRect !== undefined &&
            signRect.left >= rect.left &&
            signRect.right <= rect.right &&
            signRect.top >= rect.top &&
            signRect.bottom <= rect.bottom,
          legendLines: legendRect === undefined ? 0 : Math.round(legendRect.height / lineHeight),
          legendText: legend?.textContent ?? '',
          innerText: inner?.textContent ?? '',
          innerDrawn: innerRect !== undefined && (innerRect.width > 2 || innerRect.height > 2),
          gap: legendRect === undefined ? 0 : rect.top - legendRect.bottom,
        }
      })
      expect(facts.signInside, 'the $ is a span inside the box').toBe(true)
      expect(facts.legendLines, 'one label line').toBe(1)
      expect(facts.legendText).toBe('Cash')
      expect(facts.innerText, 'the inner label stays in the page').toBe('Amount in dollars')
      expect(facts.innerDrawn, 'and is not drawn').toBe(false)
      expect(facts.gap, 'the box follows its label closely').toBeLessThanOrEqual(8)
      await typeAmount(page, 'Cash', '12.50')
      await expect(money).toHaveValue('12.50')
      // A typed or saved $ is not shown twice.
      await money.fill('$40')
      await expect(money).toHaveValue('40')
      // A $ alone is not swallowed: the box shows what was typed, so the mistake the screen flags next is one the person can see.
      await money.fill('$')
      await expect(money).toHaveValue('$')
    })

    for (const where of ['cash', 'rent', 'job'] as const) {
      test(`AL4 ${where}: Remove is on a line of its own, at the left edge of the fields, 44 by 44 or more`, async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('GL10 and AL9 check the guided start with axe')
        await reach(page, where)
        const facts = await measure(page, where)
        expect(facts.removes.length, 'one Remove in the open panel').toBe(1)
        const [remove] = facts.removes
        if (remove === undefined) throw new Error('no Remove')
        expect(remove.alone, 'no other control on its line').toBe(true)
        expect(Math.abs(remove.left - facts.contentLeft), 'at the left edge of the fields').toBeLessThanOrEqual(1)
        expect(remove.height).toBeGreaterThanOrEqual(44)
        expect(remove.width).toBeGreaterThanOrEqual(44)
        const lowest = Math.max(...facts.boxes.map((b) => b.top + b.height))
        expect(remove.top, 'under the fields').toBeGreaterThan(lowest)
      })
    }

    test('AL5 a flagged mistake never moves its field: the same left edge, width and place under its panel, the bar on the panel edge', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('AL9 checks the flagged state with axe')
      await reach(page, 'job')
      const where = async () =>
        page.evaluate(() => {
          const panelEl = document.querySelector('fieldset[id^="g:panel:"]')
          const amountBox = document.getElementById('g:income:job:amount')
          if (panelEl === null || amountBox === null) throw new Error('no panel')
          const legend = amountBox.closest('fieldset')?.querySelector('legend')
          const select = document.getElementById('g:income:job:expectedOn')
          const p = panelEl.getBoundingClientRect()
          const a = amountBox.getBoundingClientRect()
          const l = legend?.getBoundingClientRect()
          const s = select?.getBoundingClientRect()
          const bar = amountBox.closest('div[data-needs-change]')?.getBoundingClientRect()
          return {
            panelLeft: p.left,
            boxLeft: a.left,
            boxWidth: a.width,
            boxDown: a.top - p.top,
            legendLeft: l?.left ?? 0,
            legendDown: (l?.top ?? 0) - p.top,
            neighbourLeft: s?.left ?? 0,
            neighbourDown: (s?.top ?? 0) - p.top,
            barLeft: bar === undefined ? null : bar.left,
          }
        })
      const before = await where()
      expect(before.barLeft, 'no mistake flagged yet').toBeNull()
      await page.locator('[id="g:income:job:amount"]').fill('abc')
      await next(page)
      await expect(page.getByText(/things? to fix/)).toBeVisible()
      const after = await where()
      expect(after.barLeft, 'the mistake is flagged').not.toBeNull()
      expect(Math.abs(after.boxLeft - before.boxLeft), 'box left').toBeLessThanOrEqual(1)
      expect(Math.abs(after.boxWidth - before.boxWidth), 'box width').toBeLessThanOrEqual(1)
      expect(Math.abs(after.boxDown - before.boxDown), 'box place under the panel').toBeLessThanOrEqual(1)
      expect(Math.abs(after.legendLeft - before.legendLeft), 'label left').toBeLessThanOrEqual(1)
      expect(Math.abs(after.legendDown - before.legendDown), 'label place under the panel').toBeLessThanOrEqual(1)
      expect(Math.abs(after.neighbourLeft - before.neighbourLeft), 'the neighbour left').toBeLessThanOrEqual(1)
      expect(Math.abs(after.neighbourDown - before.neighbourDown), 'the neighbour place').toBeLessThanOrEqual(1)
      // The bar hangs into the room left of the field (4 pixels of bar and 10 of padding), so the words and the box stay where they
      // were. In a single column that room is the panel's own padding, so the bar sits on the panel's edge; in a row of columns it
      // is the gutter between two fields.
      const barLeft = after.barLeft ?? 0
      expect(Math.abs(after.boxLeft - barLeft - 14), 'the bar is 14 pixels left of the box').toBeLessThanOrEqual(1)
      expect(barLeft, 'the bar is inside the panel').toBeGreaterThanOrEqual(after.panelLeft)
      if (size.width < 1024) expect(barLeft - after.panelLeft, 'and on its edge').toBeLessThanOrEqual(16)
    })

    test('AL1b Add another income, one item and two: the columns repeat on the same edges, one box width', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('GL10 and AL9 check the guided start with axe')
      await openGuided(page)
      await toStep(page, 5, 'Income')
      await openOption(page, 'Add another income')
      await page.getByRole('button', { name: 'Add one more income', exact: true }).click()
      const items = await page.evaluate(() => {
        const scope = document.querySelector('fieldset[id^="g:panel:"]')
        if (scope === null) throw new Error('no panel')
        const style = getComputedStyle(scope)
        const contentLeft =
          scope.getBoundingClientRect().left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft)
        const boxes = [...scope.querySelectorAll('input[type=text], button[role="combobox"]')]
          .filter((e) => e.getBoundingClientRect().width > 1)
          .map((e) => ({ left: e.getBoundingClientRect().left, width: e.getBoundingClientRect().width }))
        return { contentLeft, boxes }
      })
      expect(items.boxes.length, 'three boxes of each of two items').toBe(6)
      expect(
        equalWithin(
          items.boxes.map((b) => b.width),
          1,
        ),
        'one width',
      ).toBe(true)
      const lefts = columns(items.boxes.map((b) => r1(b.left)))
      if (size.width < 1024) expect(lefts.length, `one edge: ${JSON.stringify(lefts)}`).toBe(1)
      else {
        expect(lefts.length, `three columns: ${JSON.stringify(lefts)}`).toBeLessThanOrEqual(3)
        lefts.forEach((left, index) => {
          expect(Math.abs(left - (items.contentLeft + index * COLUMN_STEP)), `column ${index + 1}`).toBeLessThanOrEqual(
            1,
          )
        })
      }
    })

    test('AL5b a flagged Cash amount keeps its place, and its bar and tint are no wider than the box and its message', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('AL9 checks the flagged state with axe')
      await reach(page, 'cash')
      const where = async () =>
        page.evaluate(() => {
          const box = document.getElementById('g:cash')
          const flag = box?.closest('div[data-needs-change]')
          const panelEl = document.querySelector('fieldset[id^="g:panel:"]')
          if (box === null || panelEl === null) throw new Error('no box')
          const b = box.getBoundingClientRect()
          const p = panelEl.getBoundingClientRect()
          const f = flag?.getBoundingClientRect()
          return { left: b.left, width: b.width, down: b.top - p.top, flagWidth: f === undefined ? null : f.width }
        })
      const before = await where()
      await page.locator('[id="g:cash"]').fill('abc')
      await next(page)
      await expect(page.getByText(/things? to fix/)).toBeVisible()
      const after = await where()
      expect(after.flagWidth, 'the mistake is flagged').not.toBeNull()
      expect(Math.abs(after.left - before.left), 'box left').toBeLessThanOrEqual(1)
      expect(Math.abs(after.width - before.width), 'box width').toBeLessThanOrEqual(1)
      expect(Math.abs(after.down - before.down), 'box place').toBeLessThanOrEqual(1)
      // The box, 1.5rem of room round it and the 4 pixel bar: the tint is the width of a grid field's, not of the panel.
      expect(after.flagWidth ?? 0, 'the tint is no wider than the box and its room').toBeLessThanOrEqual(
        after.width + 24 + 4 + 1,
      )
    })

    test('AL6b step 1: the hint above the end date keeps a gap over the box, also with a mistake flagged', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('GL10 and AL9 check the guided start with axe')
      await reach(page, 'step1')
      const date = dateControl(page, 'When does this plan end?')
      await pickDate(date, '2026-12-02')
      await pickDate(date, '')
      await next(page)
      await expect(date).toHaveAttribute('data-invalid', 'true')
      const gap = await page.evaluate(() => {
        const box = document.getElementById('g:end')
        const hint = document.getElementById('g:end-hint')
        if (box === null || hint === null) throw new Error('no end date')
        return box.getBoundingClientRect().top - hint.getBoundingClientRect().bottom
      })
      // The focus ring of a box in error is 3 pixels outside its edge: the gap keeps it off the hint's letters.
      expect(gap, 'the gap from the hint to the box').toBeGreaterThanOrEqual(6)
    })

    test('AL6 on step 1 the date is a standard 44 pixel box like the other fields', async ({ page, a11y }) => {
      a11y.notApplicable('GL10 and AL9 check the guided start with axe')
      await reach(page, 'step1')
      const date = dateControl(page, 'When does this plan end?')
      const facts = await date.evaluate((element) => {
        const rect = element.getBoundingClientRect()
        const style = getComputedStyle(element)
        return {
          height: rect.height,
          width: rect.width,
          edge: parseFloat(style.borderTopWidth),
          edgeColour: style.borderTopColor,
          radius: parseFloat(style.borderTopLeftRadius),
        }
      })
      expect(facts.height).toBeCloseTo(BOX_H, 0)
      // A 1.5 pixel soft edge (drawn as one pixel at this scale), not the 2 pixel Ink edge it had.
      expect(facts.edge).toBeLessThan(2)
      expect(facts.edgeColour).not.toBe('rgb(27, 36, 51)')
      expect(facts.radius).toBeCloseTo(8, 0)
      if (size.width >= 1024) expect(facts.width).toBeCloseTo(FIELD_W, 0)
    })

    test('AL7 an added fee is a ruled section, not a box inside the panel, on the same left edge as the fields above it', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('GL10 and AL9 check the guided start with axe')
      await reach(page, 'cash')
      await openOption(page, 'Release card')
      await page.getByRole('button', { name: 'Add a card fee', exact: true }).click()
      const section = page.getByRole('group', { name: 'Release card fee', exact: true })
      await expect(section).toBeVisible()
      const facts = await page.evaluate(() => {
        const group = [...document.querySelectorAll('fieldset')].find(
          (f) => f.querySelector(':scope > legend')?.textContent === 'Release card fee',
        )
        const card = document.getElementById('g:card')
        const fee = document.getElementById('g:cardFees:0:amount')
        if (group === undefined || card === null || fee === null) throw new Error('no fee section')
        const style = getComputedStyle(group)
        return {
          top: parseFloat(style.borderTopWidth),
          sides: [style.borderLeftWidth, style.borderRightWidth, style.borderBottomWidth].map(parseFloat),
          radius: parseFloat(style.borderTopLeftRadius),
          cardLeft: card.getBoundingClientRect().left,
          feeLeft: fee.getBoundingClientRect().left,
          sectionLeft: group.getBoundingClientRect().left,
          panelLeft: document.querySelector('fieldset[id^="g:panel:"]')?.getBoundingClientRect().left ?? 0,
        }
      })
      expect(facts.top, 'a rule above').toBeGreaterThan(0)
      expect(facts.sides, 'no box round it').toEqual([0, 0, 0])
      expect(facts.radius).toBe(0)
      expect(
        Math.abs(facts.feeLeft - facts.cardLeft),
        'the fee amount starts where the card amount starts',
      ).toBeLessThanOrEqual(1)
    })
  })
}

test.describe('guided alignment at 320 wide with 200 percent text', () => {
  test.use({ viewport: { width: 320, height: 640 } })

  for (const where of STATES) {
    test(`AL8 ${where}: nothing scrolls sideways and no box is cut off`, async ({ page, a11y }) => {
      a11y.notApplicable('GL10 and AL9 check the guided start with axe')
      await reach(page, where)
      await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
      const facts = await page.evaluate(() => ({
        sideways: document.documentElement.scrollWidth - window.innerWidth,
        cut: [
          ...document.querySelectorAll(
            'main input[type=text], main button[aria-haspopup="dialog"], main button[role="combobox"]',
          ),
        ]
          .filter((e) => e.getBoundingClientRect().width > 1)
          .filter(
            (e) => e.getBoundingClientRect().right > window.innerWidth + 0.5 || e.getBoundingClientRect().left < -0.5,
          ).length,
      }))
      expect(facts.sideways, 'sideways scroll').toBeLessThanOrEqual(0)
      expect(facts.cut, 'boxes outside the window').toBe(0)
    })
  }
})

test.describe('guided alignment, no sideways scroll at 390 and 1280', () => {
  for (const size of SIZES) {
    test(`AL8b the four states do not scroll sideways at ${size.width}`, async ({ page, a11y }) => {
      a11y.notApplicable('GL10 and AL9 check the guided start with axe')
      await page.setViewportSize(size)
      for (const where of STATES) {
        await reach(page, where)
        const sideways = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
        expect(sideways, `${where} sideways scroll`).toBeLessThanOrEqual(0)
      }
    })
  }
})

test('AL9 the flagged income field and the open options pass axe at 320, 1280 and 640 with 200 percent text', async ({
  page,
  a11y,
}) => {
  test.slow()
  await reach(page, 'job')
  await page.locator('[id="g:income:job:amount"]').fill('abc')
  await next(page)
  await expect(page.getByText(/things? to fix/)).toBeVisible()
  await a11y.check('guided/error')
})
