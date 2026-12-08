// e2e/motion.spec.ts
// Browser suite motion: rows of ticket 62, stage 1. The Motion setting in the foot, the three levels from the device's
// reduce-motion setting and the person's choice, and the one place the level is honoured: `data-motion` on the page's root
// element. Rows MB1, MB7 (without screen-in), MB8, MB9, MB12, MB13, MB14, MB19 (the first two parts) and MB20 (the closing
// parts; the opening fade is stage 3). Playwright asks for reduced motion by default, so a row about motion opts in with
// `test.use({ reducedMotion: 'no-preference' })`. The clock is 2026-12-01 09:00 and window.print is stubbed.
import { AxeBuilder } from '@axe-core/playwright'
import { expect, test } from './accessibility-fixture.ts'
import { duplicateNames } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { aboutButton, aboutDialog, closeAbout, openAbout } from './support/about-dialog.ts'
import { breakScreen } from './support/a11y-states.ts'
import {
  chooseMotion,
  closeMotion,
  motionButton,
  motionChoice,
  motionDialog,
  openMotion,
  type MotionChoice,
} from './support/motion.ts'
import { press } from './support/typed-dana.ts'

const DEVICE_SENTENCE = 'Your device asks for less motion, so everything stays still.'
const DEVICE_NOTE =
  "Full and Light are off because your device asks for less motion. That is set in your device's accessibility settings."
const AUTOMATIC_HINT = "The page chooses. It follows your device's motion setting."
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const status = (page: Page) => motionDialog(page).getByRole('status')

async function openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T09:00:00'))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

async function loadDana(page: Page): Promise<void> {
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

/** The animations of the picture, as MB7 reads them: every one with its name, timing and keyframe properties, and the
 *  names of those on the calendar's table, on its day cells (in order) and on the ring. */
async function animationsOf(page: Page) {
  return page.evaluate(() => {
    const KEYS = new Set(['offset', 'easing', 'composite', 'computedOffset'])
    const found = {
      all: [] as { name: string; duration: number; delay: number; properties: string[] }[],
      table: [] as string[],
      days: [] as string[][],
      rings: [] as string[],
    }
    const cells = [...document.querySelectorAll('table[data-month-grid] tbody td')]
    found.days = cells.map(() => [])
    for (const animation of document.getAnimations()) {
      const timing = animation.effect?.getTiming()
      const properties = new Set<string>()
      for (const frame of animation.effect instanceof KeyframeEffect ? animation.effect.getKeyframes() : []) {
        for (const key of Object.keys(frame)) if (!KEYS.has(key)) properties.add(key)
      }
      const name = animation instanceof CSSAnimation ? animation.animationName : ''
      found.all.push({
        name,
        duration: Number(timing?.duration),
        delay: Number(timing?.delay),
        properties: [...properties].toSorted(),
      })
      const target = animation.effect instanceof KeyframeEffect ? animation.effect.target : null
      if (target === null) continue
      if (target.matches('table[data-month-grid]')) found.table.push(name)
      else if (target.closest('path') !== null) found.rings.push(name)
      else found.days[cells.indexOf(target.closest('td') ?? target)]?.push(name)
    }
    return found
  })
}

/** What moves in the page as it is now: elements whose computed style names an animation or a transition, and animations
 *  that have not finished. WebKit keeps a finished animation object on an element after a print rule has taken its
 *  animation away, so the count of all animations is not the measure in print. */
const movingNow = (page: Page): Promise<{ styled: number; unfinished: number }> =>
  page.evaluate(() => ({
    styled: [...document.querySelectorAll('*')].filter((element) => {
      const style = getComputedStyle(element)
      return style.animationName !== 'none' || style.transitionDuration.split(', ').some((time) => time !== '0s')
    }).length,
    unfinished: document.getAnimations().filter((animation) => animation.playState !== 'finished').length,
  }))

/** In print no element names an animation or a transition, and an animation that was running when print began runs out. */
async function nothingMoves(page: Page, where: string): Promise<void> {
  expect((await movingNow(page)).styled, where).toBe(0)
  await expect.poll(async () => (await movingNow(page)).unfinished, { message: where }).toBe(0)
}

const animationCount = (page: Page): Promise<number> => page.evaluate(() => document.getAnimations().length)

/** Every screen of MB1, each reached from the one before it. */
const SCREENS: { name: string; reach: (page: Page) => Promise<void> }[] = [
  { name: 'Start', reach: async () => undefined },
  {
    name: 'the guided start, step 1',
    reach: async (page) => {
      await press(page, 'Work on my money')
      await expect(heading(page, 'A few questions first')).toBeFocused()
    },
  },
  {
    name: 'Enter',
    reach: async (page) => {
      await press(page, 'Skip to entering my money')
      await expect(heading(page, 'Enter money and costs')).toBeFocused()
    },
  },
]

test.describe('the device asks for less motion (the default of every suite)', () => {
  test('MB1 every screen is still, the foot says so, and the dialog gives the device as the reason', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB1 reads the level; MB12 runs axe over the dialog')
    await openStart(page)
    const check = async (where: string): Promise<void> => {
      await expect(page.locator('html'), where).toHaveAttribute('data-motion', 'still')
      expect(await animationCount(page), where).toBe(0)
      await expect(motionButton(page), where).toHaveText('Motion: Still')
      await openMotion(page)
      await expect(status(page), where).toHaveText(`Now using Still. ${DEVICE_SENTENCE}`)
      await expect(page.getByText(DEVICE_NOTE, { exact: true }), where).toBeVisible()
      for (const label of ['Full', 'Light'] as const) {
        await expect(motionChoice(page, label), where).toBeDisabled()
        await expect(motionChoice(page, label), where).toHaveAccessibleDescription(
          new RegExp(`${DEVICE_NOTE.replaceAll('.', '\\.').replaceAll("'", "['’]")}$`, 'u'),
        )
      }
      for (const label of ['Automatic', 'Still'] as const) await expect(motionChoice(page, label), where).toBeEnabled()
      await expect(motionChoice(page, 'Automatic'), where).toHaveAccessibleDescription(AUTOMATIC_HINT)
      await closeMotion(page)
    }
    for (const screen of SCREENS) {
      await screen.reach(page)
      await check(screen.name)
    }
    await openStart(page)
    await loadDana(page)
    await check('the picture with Dana')
    await press(page, 'My week sheet')
    await expect(heading(page, 'My week sheet')).toBeFocused()
    await check('the week sheet')
    await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Food', exact: true }).click()
    await expect(heading(page, 'Choose my assistance route')).toBeFocused()
    await check('Food')
  })

  test('MB12 on every screen the dialog passes axe, has targets of 44 by 44, traps Tab and closes at once', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB12 runs axe itself, over the dialog')
    await openStart(page)
    const screens: { name: string; reach: (page: Page) => Promise<void> }[] = [
      ...SCREENS,
      {
        name: 'the picture',
        reach: async () => {
          await openStart(page)
          await loadDana(page)
        },
      },
      { name: 'the error screen', reach: breakScreen },
    ]
    for (const screen of screens) {
      await screen.reach(page)
      for (const size of [
        { width: 320, height: 640 },
        { width: 1280, height: 800 },
      ]) {
        await page.setViewportSize(size)
        await openMotion(page)
        await dialogIsSound(page, `${screen.name} at ${size.width}`)
        await closeMotion(page)
      }
    }
  })

  test('MB12 the dialog works with the keyboard alone, and Escape and Close shut it at once', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB12 runs axe itself, over the dialog')
    await openStart(page)
    await motionButton(page).focus()
    await page.keyboard.press('Enter')
    await expect(motionDialog(page)).toBeVisible()
    await expect(motionDialog(page).getByRole('button', { name: 'Close', exact: true })).toBeFocused()
    // Tab never reaches the page behind the dialog: focus is in the dialog, or has gone round to the browser's own controls.
    const behind: string[] = []
    for (let step = 0; step < 8; step += 1) {
      await page.keyboard.press('Tab')
      behind.push(
        await page.evaluate(() => {
          const active = document.activeElement
          return active === null || active === document.body || active.closest('dialog') !== null
            ? ''
            : (active.textContent ?? '').trim()
        }),
      )
    }
    expect(behind.filter((entry) => entry !== '')).toEqual([])
    await page.keyboard.press('Escape')
    await expect(motionDialog(page)).toBeHidden()
    await expect(motionButton(page)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(motionDialog(page)).toBeVisible()
    await motionDialog(page).getByRole('button', { name: 'Close', exact: true }).click()
    expect(await page.evaluate(() => document.querySelectorAll('dialog[open]').length)).toBe(0)
    await expect(motionButton(page)).toBeFocused()
  })

  test('MB14 the Motion button is the last of the foot links, 44 high, with no sideways scroll at 390', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB14 measures the foot; FR4 and FR5 pin its rows')
    for (const held of [false, true]) {
      await openStart(page)
      if (held) await loadDana(page)
      for (const width of [1280, 390]) {
        await page.setViewportSize({ width, height: 900 })
        const row = page.locator('footer').locator(':scope > div > *')
        const texts = await row.allTextContents()
        expect(texts.at(-2), `held ${held} at ${width}`).toBe('Motion: Still')
        expect(texts.at(-1)).toMatch(/^Demonstration build/u)
        const links = await page.locator('footer a[href], footer button').allTextContents()
        expect(links.at(-1), 'the last link or button of the foot').toBe('Motion: Still')
        const box = await motionButton(page).boundingBox()
        expect(box?.height ?? 0, `held ${held} at ${width}`).toBeGreaterThanOrEqual(44)
        expect(box?.width ?? 0).toBeGreaterThanOrEqual(44)
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        )
        expect(overflow, `held ${held} at ${width}`).toBeLessThanOrEqual(0)
      }
    }
  })
})

test.describe('motion is allowed by the device', () => {
  test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 } })

  const LEVEL_OF_CHOICE: Record<MotionChoice, string> = {
    Still: 'still',
    Light: 'light',
    Full: 'full',
    Automatic: 'full',
  }

  test('MB7 each choice sets the level, and a picture opened after the choice moves as that level says', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB7 reads the animations of the picture; PL1 checks the picture')
    for (const label of ['Still', 'Light', 'Full', 'Automatic'] as const) {
      await openStart(page)
      await chooseMotion(page, label)
      await expect(page.locator('html')).toHaveAttribute('data-motion', LEVEL_OF_CHOICE[label])
      await expect(motionButton(page)).toHaveText(`Motion: ${label === 'Automatic' ? 'Full' : label}`)
      await loadDana(page)
      const found = await animationsOf(page)
      if (label === 'Still') {
        expect(found.all, label).toEqual([])
      } else if (label === 'Light') {
        expect(found.table.join(' '), label).toMatch(/grid-fade/u)
        expect(found.table, label).toHaveLength(1)
        expect(found.days.flat(), label).toEqual([])
        expect(found.rings, label).toEqual([])
        for (const animation of found.all) {
          expect(animation.properties, `${label} ${animation.name}`).toEqual(['opacity'])
          expect(animation.duration, `${label} ${animation.name}`).toBeLessThanOrEqual(150)
          expect(animation.delay, `${label} ${animation.name}`).toBe(0)
        }
      } else {
        // Full, and Automatic with nothing to lower it: the 14 plan days ink in, as PL6 reads them, and the ring draws.
        const inked = found.days.map((names) => names.join(' ')).filter((names) => /ink-in/u.test(names))
        expect(inked, label).toHaveLength(14)
        expect(found.rings.join(' '), label).toMatch(/ring-draw/u)
        expect(found.table, label).toEqual([])
      }
      if (label === 'Automatic') {
        await openMotion(page)
        await expect(status(page)).toHaveText(
          'Now using Full. Automatic chose Full. Nothing suggested a need for less.',
        )
        await closeMotion(page)
      } else {
        await openMotion(page)
        await expect(status(page)).toHaveText(`Now using ${label}. You chose ${label}.`)
        await closeMotion(page)
      }
    }
  })

  test('MB8 the device setting wins at once, live, and the earlier choice returns when it goes', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB8 reads the level; MB12 runs axe over the dialog')
    await openStart(page)
    await chooseMotion(page, 'Full')
    await openMotion(page)
    await expect(status(page)).toHaveText('Now using Full. You chose Full.')
    // The status line is one live region: it changes once for each change of the level, and says it politely.
    await status(page).evaluate((element) => {
      const seen: string[] = []
      Reflect.set(window, 'statusSeen', seen)
      new MutationObserver(() => seen.push(element.textContent ?? '')).observe(element, {
        childList: true,
        characterData: true,
        subtree: true,
      })
    })
    expect(await status(page).evaluate((element) => getComputedStyle(element).display)).not.toBe('none')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'still')
    await expect(status(page)).toHaveText(`Now using Still. ${DEVICE_SENTENCE}`)
    await expect(page.getByText(DEVICE_NOTE, { exact: true })).toBeVisible()
    await expect(motionChoice(page, 'Full')).toBeDisabled()
    await expect(motionChoice(page, 'Light')).toBeDisabled()
    await expect(motionChoice(page, 'Automatic')).toBeEnabled()
    await expect(motionChoice(page, 'Still')).toBeEnabled()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'full')
    await expect(status(page)).toHaveText('Now using Full. You chose Full.')
    await expect(page.getByText(DEVICE_NOTE, { exact: true })).toHaveCount(0)
    expect(await page.evaluate(() => Reflect.get(window, 'statusSeen'))).toEqual([
      `Now using Still. ${DEVICE_SENTENCE}`,
      'Now using Full. You chose Full.',
    ])
    await closeMotion(page)
    await expect(motionButton(page)).toHaveText('Motion: Full')
  })

  test('MB9 a choice lasts until a reload, which puts Automatic back and leaves nothing in storage', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB9 reads the level and the storage; MB12 runs axe over the dialog')
    await openStart(page)
    await chooseMotion(page, 'Light')
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'light')
    await expect(motionButton(page)).toHaveText('Motion: Light')
    await page.reload()
    await expect(heading(page, 'What do you need today?')).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'full')
    await expect(motionButton(page)).toHaveText('Motion: Full')
    await openMotion(page)
    await expect(motionChoice(page, 'Automatic')).toBeChecked()
    await expect(status(page)).toHaveText('Now using Full. Automatic chose Full. Nothing suggested a need for less.')
    const kept = await page.evaluate(async () => ({
      local: localStorage.length,
      session: sessionStorage.length,
      cookie: document.cookie,
      databases: (await indexedDB.databases()).length,
      caches: (await caches.keys()).length,
      title: document.title,
      url: location.href,
    }))
    expect(kept).toEqual({
      local: 0,
      session: 0,
      cookie: '',
      databases: 0,
      caches: 0,
      title: expect.stringMatching(/^Start - /u),
      url: 'http://127.0.0.1:4173/',
    })
    await closeMotion(page)
  })

  test('MB12 the dialog passes axe, with targets of 44 by 44, at each level and at both sizes', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB12 runs axe itself, over the dialog')
    await openStart(page)
    await loadDana(page)
    for (const label of ['Full', 'Light', 'Still', 'Automatic'] as const) {
      await chooseMotion(page, label)
      for (const size of [
        { width: 320, height: 640 },
        { width: 1280, height: 800 },
      ]) {
        await page.setViewportSize(size)
        await openMotion(page)
        await dialogIsSound(page, `${label} at ${size.width}`)
        await closeMotion(page)
      }
    }
  })

  test('MB13 at Full nothing moves in print: the picture, the week sheet and the blank sheet', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB13 reads the animations in print; the sheet rows check the paper')
    await openStart(page)
    await chooseMotion(page, 'Full')
    await loadDana(page)
    expect(await animationCount(page)).toBeGreaterThan(0)
    await page.emulateMedia({ media: 'print' })
    await nothingMoves(page, 'the picture')
    await page.emulateMedia({ media: 'screen' })
    await press(page, 'My week sheet')
    await expect(heading(page, 'My week sheet')).toBeFocused()
    await page.emulateMedia({ media: 'print' })
    await nothingMoves(page, 'the week sheet')
    await page.emulateMedia({ media: 'screen' })
    // The week sheet has its own blank-sheet button, and the foot has no link there (ticket 61, stage 3b, U2 A).
    await page.getByRole('button', { name: 'Use a blank handwriting sheet', exact: true }).click()
    await expect(heading(page, 'Blank week sheet')).toBeFocused()
    await page.emulateMedia({ media: 'print' })
    await nothingMoves(page, 'the blank sheet')
  })

  test('MB19 a change of level finishes what runs and replays nothing on the screen in view', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB19 reads the animations; PL6 and MB7 check the picture')
    await openStart(page)
    await chooseMotion(page, 'Full')
    await loadDana(page)
    expect(await animationCount(page), 'the picture at Full has its animations').toBeGreaterThan(0)
    for (const label of ['Light', 'Full', 'Still', 'Full'] as const) {
      await openMotion(page)
      await motionChoice(page, label).check()
      // Read at once, before the dialog is closed: nothing the change started may be running.
      const states = await page.evaluate(() => document.getAnimations().map((animation) => animation.playState))
      expect(
        states.filter((state) => state !== 'finished'),
        `after choosing ${label}`,
      ).toEqual([])
      await closeMotion(page)
    }
    // A screen that arrives after a change moves as its level says: MB7 reads that, so this row ends with the level.
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'full')
  })

  test('MB20 About and Motion close at once at Full and at Light, with focus already on the foot button', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('MB20 reads the closing of the two dialogs; K2 checks About')
    await openStart(page)
    for (const label of ['Full', 'Light'] as const) {
      await chooseMotion(page, label)
      for (const how of ['Escape', 'Close'] as const) {
        for (const which of ['About', 'Motion'] as const) {
          // The pointer rests where the foot button was clicked, which can be over a door of Start: a door's lift under a hover
          // is its own transition and not the closing of a dialog. The pointer is put clear of the doors and that transition ends first.
          await page.mouse.move(1, 1)
          await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)))
          if (which === 'About') await openAbout(page)
          else await openMotion(page)
          const dialog = which === 'About' ? aboutDialog(page) : motionDialog(page)
          if (how === 'Escape') await page.keyboard.press('Escape')
          else await dialog.getByRole('button', { name: 'Close', exact: true }).click()
          // A Close click leaves the pointer where the button was, which can be over a door once the dialog is gone. WebKit can
          // start that door's lift before this read when other layout work is pending, so a lift under the pointer, outside every
          // dialog, is left out. Anything in a dialog still counts.
          const after = await page.evaluate(() => ({
            open: document.querySelectorAll('dialog[open]').length,
            animations: document.getAnimations().filter((animation) => {
              const effect = animation.effect
              const target = effect instanceof KeyframeEffect ? effect.target : null
              return target === null || target.closest('dialog') !== null || !target.matches(':hover')
            }).length,
            focus: (document.activeElement?.textContent ?? '').trim(),
          }))
          expect(after, `${which} by ${how} at ${label}`).toEqual({
            open: 0,
            animations: 0,
            focus: which === 'About' ? 'About and limits' : `Motion: ${label}`,
          })
          await expect(dialog).toBeHidden()
        }
      }
    }
    await openAbout(page)
    await closeAbout(page)
    await expect(aboutButton(page)).toBeFocused()
  })
})

/** Axe over the open dialog, the 44 by 44 targets, one live status line, no sideways scroll and no two controls with one
 *  name. */
async function dialogIsSound(page: Page, where: string): Promise<void> {
  const axe = await new AxeBuilder({ page }).include('dialog[open]').withTags(TAGS).analyze()
  expect(
    axe.violations.map((violation) => `${violation.id}: ${violation.help}`),
    where,
  ).toEqual([])
  const measured = await motionDialog(page).evaluate((dialog) => {
    const small: string[] = []
    for (const control of dialog.querySelectorAll('button, input')) {
      const box = control instanceof HTMLInputElement ? (control.labels?.[0] ?? control) : control
      const rect = box.getBoundingClientRect()
      if (rect.width < 44 || rect.height < 44)
        small.push(`${control.tagName} ${Math.round(rect.width)}x${Math.round(rect.height)}`)
    }
    const rect = dialog.getBoundingClientRect()
    return {
      small,
      status: dialog.querySelectorAll('output').length,
      inside: rect.left >= 0 && rect.right <= document.documentElement.clientWidth,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }
  })
  expect(measured, where).toEqual({ small: [], status: 1, inside: true, overflow: 0 })
  expect(duplicateNames(await motionDialog(page).ariaSnapshot()), where).toEqual([])
}
