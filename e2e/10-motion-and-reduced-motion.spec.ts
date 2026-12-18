// e2e/10-motion-and-reduced-motion.spec.ts

import { duplicateNames, expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import {
  breakScreen,
  ENTER_HEADING,
  expectPicture,
  heading as pickedMotion_heading,
  START_HEADING,
} from './support/a11y-states.ts'
import { aboutButton, aboutDialog, closeAbout, openAbout } from './support/about-dialog.ts'
import { entryCounter } from './support/entry-count.ts'
import { pressTab } from './support/keyboard.ts'
import {
  chooseMotion,
  closeMotion,
  type Device,
  FAST_DEVICE,
  levelOf,
  motionButton,
  motionChoice,
  type MotionChoice,
  motionDialog,
  openMotion,
  pinMotion,
  statusOf,
  stubDevice,
} from './support/motion.ts'
import { openEnter } from './support/open-enter.ts'
import {
  calendarDayButtons,
  editFromPicture,
  expandListDay,
  openDailyPlan,
  openWeekSheet,
  submitEnter,
} from './support/picture-helpers.ts'
import { setPlanEnd } from './support/plan-end.ts'
import { E2E_ORIGIN } from './support/ports.ts'
import { addCost, press, typeBalances } from './support/typed-dana.ts'
import { AxeBuilder } from '@axe-core/playwright'

declare global {
  interface Window {
    figures?: { texts: Set<string>; moved: string[]; frames: number }
    mb11?: {
      stop: () => {
        ticks: number
        usable: string[]
        pictureUsable: string[]
        usableMoved: string[]
        end: string[]
        poster: string[]
        dayPanel: string[]
        figureAnims: { name: string; properties: string[] }[]
        panelMoved: string[]
      }
    }
    costWatch?: { focusAt: number | null; growState: string }
    violations?: string[]
    seenAnimations?: { name: string; delay: number; duration: number; target: string }[]
  }
}

// --- motion ---

const DEVICE_SENTENCE = 'Your device asks for less motion, so everything stays still.'

const DEVICE_NOTE =
  "Full and Light are off because your device asks for less motion. That is set in your device's accessibility settings."

const AUTOMATIC_HINT =
  'The page chooses. It may check your device, your connection and how fast this page draws. It does this in this page and sends nothing.'

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

const motion_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const status = (page: Page) => motionDialog(page).getByRole('status')

async function motion_openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T09:00:00'))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await expect(motion_heading(page, START_HEADING)).toBeVisible()
}

async function motion_loadDana(page: Page): Promise<void> {
  await press(page, 'Try an example')
  await press(page, "Load John's example")
  await expectPicture(page)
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
    name: 'Enter',
    reach: async (page) => {
      await page.getByRole('button', { name: /Plan my money/ }).click()
      await expect(motion_heading(page, ENTER_HEADING)).toBeFocused()
    },
  },
]

const SAYS = {
  full: 'Now using Full. Automatic chose Full. Nothing suggested a need for less.',
  saveData: 'Now using Light. Automatic chose Light because your browser is set to save data.',
  connection: 'Now using Light. Automatic chose Light because your connection looks slow.',
  memory: 'Now using Light. Automatic chose Light because your device looks short of memory.',
  slow: 'Now using Light. Automatic chose Light because this page drew slowly on your device.',
  verySlow: 'Now using Still. Automatic chose Still because this page drew very slowly on your device.',
}

/** The page's level and what the dialog says about it, for a device. */
async function automaticFor(page: Page, device: Device): Promise<{ level: string | undefined; says: string }> {
  await stubDevice(page, device)
  await motion_openStart(page)
  await expect(page.locator('html')).toHaveAttribute('data-motion', /^(full|light|still)$/u)
  const level = await levelOf(page)
  return { level, says: await statusOf(page) }
}

/** Axe over the open dialog, the 44 by 44 targets, one live status line, no sideways scroll and no two controls with one
 *  name. */
async function dialogIsSound(page: Page, where: string): Promise<void> {
  // The dialog opens with a 200 ms fade and rise at Full (ticket 62, stage 3). Axe reads the colours of a dialog that has settled, as a
  // person does: it waits for the opening to end first.
  await page.evaluate(() => Promise.allSettled(document.getAnimations().map((animation) => animation.finished)))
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

test.describe('motion', () => {
  test.describe('the device asks for less motion (the default of every suite)', () => {
    test('MB1 every screen is still, the foot says so, and the dialog gives the device as the reason @fast', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('MB1 reads the level; MB12 runs axe over the dialog')
      await motion_openStart(page)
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
        for (const label of ['Automatic', 'Still'] as const)
          await expect(motionChoice(page, label), where).toBeEnabled()
        await expect(motionChoice(page, 'Automatic'), where).toHaveAccessibleDescription(AUTOMATIC_HINT)
        await closeMotion(page)
      }
      for (const screen of SCREENS) {
        await screen.reach(page)
        await check(screen.name)
      }
      await motion_openStart(page)
      await motion_loadDana(page)
      await check('the picture with Dana')
      await openWeekSheet(page)
      await check('the week sheet')
      await page.getByRole('button', { name: 'Back to start', exact: true }).click()
      await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
      await expect(motion_heading(page, 'Help with essentials.')).toBeFocused()
      await check('Food')
    })

    test('MB12 on every screen the dialog passes axe, has targets of 44 by 44, traps Tab and closes at once', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('MB12 runs axe itself, over the dialog')
      await motion_openStart(page)
      const screens: { name: string; reach: (page: Page) => Promise<void> }[] = [
        ...SCREENS,
        {
          name: 'the picture',
          reach: async () => {
            await motion_openStart(page)
            await motion_loadDana(page)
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
      await motion_openStart(page)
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
        await motion_openStart(page)
        if (held) await motion_loadDana(page)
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
    // These rows are about the choice, not the probe: the device is a fast one with every hint, and its frames are 16.7 ms apart.
    test.beforeEach(async ({ page }) => {
      await stubDevice(page, FAST_DEVICE)
    })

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
        await motion_openStart(page)
        await chooseMotion(page, label)
        await expect(page.locator('html')).toHaveAttribute('data-motion', LEVEL_OF_CHOICE[label])
        await expect(motionButton(page)).toHaveText(`Motion: ${label === 'Automatic' ? 'Full' : label}`)
        await press(page, 'Try an example')
        const loadBtn = page.getByRole('button', { name: "Load John's example", exact: true })
        await expect(loadBtn).toBeVisible()
        const found = await loadBtn.evaluate(async (btn) => {
          if (btn instanceof HTMLElement) btn.click()
          const KEYS = new Set(['offset', 'easing', 'composite', 'computedOffset'])
          const read = () =>
            document.getAnimations().map((animation) => {
              const timing = animation.effect?.getTiming()
              const properties = new Set<string>()
              for (const frame of animation.effect instanceof KeyframeEffect ? animation.effect.getKeyframes() : []) {
                for (const key of Object.keys(frame)) if (!KEYS.has(key)) properties.add(key)
              }
              const name = animation instanceof CSSAnimation ? animation.animationName : animation.id
              return {
                name,
                duration: Number(timing?.duration),
                delay: Number(timing?.delay),
                properties: [...properties].toSorted(),
              }
            })
          const deadline = performance.now() + 2000
          while (performance.now() < deadline) {
            await new Promise((done) => requestAnimationFrame(done))
            if (document.querySelector('[data-screen-loading]') !== null) continue
            if (document.querySelector('main h1') === null) continue
            await new Promise((done) => requestAnimationFrame(done))
            return { all: read() }
          }
          return { all: read() }
        })
        await expectPicture(page)
        if (label === 'Still') {
          expect(found.all, label).toEqual([])
        } else if (label === 'Light') {
          const fades = found.all.filter((one) => /screen-fade/u.test(one.name))
          expect(fades.length, label).toBeGreaterThan(0)
          for (const animation of fades) {
            expect(animation.properties, `${label} ${animation.name}`).toEqual(['opacity'])
            expect(animation.duration, `${label} ${animation.name}`).toBeLessThanOrEqual(150)
            expect(animation.delay, `${label} ${animation.name}`).toBe(0)
          }
        } else {
          // Full, and Automatic with nothing to lower it: screen sections animate in with opacity + transform.
          const rises = found.all.filter((one) => /screen-in/u.test(one.name))
          expect(rises.length, label).toBeGreaterThan(0)
          for (const animation of rises) {
            expect(animation.properties, `${label} ${animation.name}`).toEqual(['opacity', 'transform'])
          }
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
      await motion_openStart(page)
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
      await motion_openStart(page)
      await chooseMotion(page, 'Light')
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'light')
      await expect(motionButton(page)).toHaveText('Motion: Light')
      await page.reload()
      await expect(motion_heading(page, START_HEADING)).toBeVisible()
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
        url: E2E_ORIGIN,
      })
      await closeMotion(page)
    })

    test('MB12 the dialog passes axe, with targets of 44 by 44, at each level and at both sizes', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('MB12 runs axe itself, over the dialog')
      await motion_openStart(page)
      await motion_loadDana(page)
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

    test('MB13 at Full nothing moves in print: the picture, the week sheet and the blank sheet @fast', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('MB13 reads the animations in print; the sheet rows check the paper')
      await motion_openStart(page)
      await chooseMotion(page, 'Full')
      await press(page, 'Try an example')
      const loadBtn = page.getByRole('button', { name: "Load John's example", exact: true })
      await expect(loadBtn).toBeVisible()
      const mountedAnims = await loadBtn.evaluate(async (btn) => {
        if (btn instanceof HTMLElement) btn.click()
        const deadline = performance.now() + 2000
        while (performance.now() < deadline) {
          await new Promise((done) => requestAnimationFrame(done))
          if (document.querySelector('[data-screen-loading]') !== null) continue
          if (document.querySelector('main h1') === null) continue
          await new Promise((done) => requestAnimationFrame(done))
          return document.getAnimations().length
        }
        return document.getAnimations().length
      })
      await expectPicture(page)
      expect(mountedAnims).toBeGreaterThan(0)
      expect((await movingNow(page)).styled).toBeGreaterThan(0)
      await page.emulateMedia({ media: 'print' })
      await nothingMoves(page, 'the picture')
      await page.emulateMedia({ media: 'screen' })
      await openWeekSheet(page)
      await page.emulateMedia({ media: 'print' })
      await nothingMoves(page, 'the week sheet')
      await page.emulateMedia({ media: 'screen' })
      // The week sheet has its own blank-sheet button, and the foot has no link there (ticket 61, stage 3b, U2 A).
      await page.getByRole('button', { name: 'Use a blank handwriting sheet', exact: true }).click()
      await expect(motion_heading(page, 'Blank week sheet')).toBeFocused()
      await page.emulateMedia({ media: 'print' })
      await nothingMoves(page, 'the blank sheet')
    })

    test('MB19 a change of level finishes what runs and replays nothing on the screen in view', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('MB19 reads the animations; PL6 and MB7 check the picture')
      await motion_openStart(page)
      await chooseMotion(page, 'Full')
      await press(page, 'Try an example')
      const loadBtn = page.getByRole('button', { name: "Load John's example", exact: true })
      await expect(loadBtn).toBeVisible()
      const mountedAnims = await loadBtn.evaluate(async (btn) => {
        if (btn instanceof HTMLElement) btn.click()
        const deadline = performance.now() + 2000
        while (performance.now() < deadline) {
          await new Promise((done) => requestAnimationFrame(done))
          if (document.querySelector('[data-screen-loading]') !== null) continue
          if (document.querySelector('main h1') === null) continue
          await new Promise((done) => requestAnimationFrame(done))
          return document.getAnimations().length
        }
        return document.getAnimations().length
      })
      await expectPicture(page)
      expect(mountedAnims, 'the picture at Full has its animations').toBeGreaterThan(0)
      for (const label of ['Light', 'Full', 'Still', 'Full'] as const) {
        await openMotion(page)
        await motionChoice(page, label).check()
        // Read at once, before the dialog is closed: nothing the change started may be running.
        const states = await page.evaluate(() =>
          document.getAnimations().map((animation) => {
            const effect = animation.effect
            const target = effect instanceof KeyframeEffect ? effect.target : null
            const name =
              animation instanceof CSSAnimation
                ? animation.animationName
                : animation instanceof CSSTransition
                  ? `transition ${animation.transitionProperty}`
                  : 'script'
            const where = target instanceof Element ? `${target.tagName.toLowerCase()}.${target.className}` : 'none'
            return { state: animation.playState, what: `${name} on ${where}` }
          }),
        )
        expect(
          states.filter((one) => one.state !== 'finished').map((one) => one.what),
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
      await motion_openStart(page)
      for (const label of ['Full', 'Light'] as const) {
        await chooseMotion(page, label)
        for (const how of ['Escape', 'Close'] as const) {
          for (const which of ['About', 'Motion'] as const) {
            // The pointer rests where the foot button was clicked, which can be over a door of Start: a door's lift under a hover
            // is its own transition and not the closing of a dialog. The pointer is put clear of the doors and that transition ends first.
            await page.mouse.move(1, 1)
            await page.evaluate(() =>
              Promise.allSettled(document.getAnimations().map((animation) => animation.finished)),
            )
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

  test.describe('Automatic reads the hints a browser gives (stage 2)', () => {
    test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 } })

    test('MB2 a fast device with every hint is Full, and the dialog says nothing suggested less', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('MB2 reads the level; MB12 runs axe over the dialog')
      const found = await automaticFor(page, FAST_DEVICE)
      expect(found).toEqual({ level: 'full', says: SAYS.full })
      await expect(motionButton(page)).toHaveText('Motion: Full')
    })

    test('MB3 Save-Data lowers Automatic to Light, and the dialog says the browser is set to save data', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('MB3 reads the level; MB12 runs axe over the dialog')
      const found = await automaticFor(page, { ...FAST_DEVICE, saveData: true })
      expect(found).toEqual({ level: 'light', says: SAYS.saveData })
      await expect(motionButton(page)).toHaveText('Motion: Light')
    })

    for (const effectiveType of ['2g', '3g'] as const) {
      test(`MB4 a ${effectiveType} connection lowers Automatic to Light, with the connection sentence`, async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('MB4 reads the level; MB12 runs axe over the dialog')
        expect(await automaticFor(page, { ...FAST_DEVICE, effectiveType })).toEqual({
          level: 'light',
          says: SAYS.connection,
        })
      })
    }

    test('MB4 a 4g connection is not slow', async ({ page, a11y }) => {
      a11y.notApplicable('MB4 reads the level; MB12 runs axe over the dialog')
      expect(await automaticFor(page, { ...FAST_DEVICE, effectiveType: '4g' })).toEqual({
        level: 'full',
        says: SAYS.full,
      })
    })

    test('MB5 a device with 1 GB of memory is Light, with the memory sentence', async ({ page, a11y }) => {
      a11y.notApplicable('MB5 reads the level; MB12 runs axe over the dialog')
      expect(await automaticFor(page, { ...FAST_DEVICE, deviceMemory: 1 })).toEqual({
        level: 'light',
        says: SAYS.memory,
      })
    })

    test('MB5 few cores decide only with a small memory, and never alone', async ({ page, a11y }) => {
      a11y.notApplicable('MB5 reads the level; MB12 runs axe over the dialog')
      expect(await automaticFor(page, { ...FAST_DEVICE, hardwareConcurrency: 2, deviceMemory: null })).toEqual({
        level: 'full',
        says: SAYS.full,
      })
    })

    test('MB5 a browser with no connection and no memory hint is read as it is: Full', async ({ page, a11y }) => {
      a11y.notApplicable('MB5 reads the level; MB12 runs axe over the dialog')
      expect(
        await automaticFor(page, { ...FAST_DEVICE, effectiveType: null, deviceMemory: null, hardwareConcurrency: 4 }),
      ).toEqual({ level: 'full', says: SAYS.full })
    })

    test('a choice beats every hint but the device: Full on a Save-Data connection stays Full', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('MB7 reads what a choice does; MB12 runs axe over the dialog')
      await stubDevice(page, { ...FAST_DEVICE, saveData: true, effectiveType: '2g', deviceMemory: 1 })
      await motion_openStart(page)
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'light')
      await chooseMotion(page, 'Full')
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'full')
      expect(await statusOf(page)).toBe('Now using Full. You chose Full.')
      await chooseMotion(page, 'Automatic')
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'light')
      expect(await statusOf(page)).toBe(SAYS.saveData)
    })

    test('a change of the connection mid-session lowers the level and does not replay the screen in view', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('MB19 reads the animations; MB12 runs axe over the dialog')
      await stubDevice(page, FAST_DEVICE)
      await motion_openStart(page)
      await motion_loadDana(page)
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'full')
      await page.evaluate(() => {
        const connection: unknown = Reflect.get(navigator, 'connection')
        if (!(connection instanceof EventTarget)) throw new Error('no connection stand-in')
        Reflect.set(connection, 'effectiveType', '2g')
        connection.dispatchEvent(new Event('change'))
      })
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'light')
      const states = await page.evaluate(() => document.getAnimations().map((animation) => animation.playState))
      expect(states.filter((state) => state !== 'finished')).toEqual([])
      expect(await statusOf(page)).toBe(SAYS.connection)
    })
  })

  test.describe('Automatic reads how fast the page draws (stage 2)', () => {
    test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 } })

    test('MB19 a slow probe lowers the level while the picture is in view, and replays nothing', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('MB19 reads the animations; MB12 runs axe over the dialog')
      // Frames 40 ms apart: a median over 22 ms, so Light, after a second run 2 s after the first.
      await stubDevice(page, { ...FAST_DEVICE, frameGapMs: 40 })
      await page.addInitScript(() => {
        // Hold the probe's 2 s retry until Dana's picture is on screen so slow CI load cannot beat the assertion.
        let released = false
        let held: (() => void) | null = null
        let heldId = 0
        const realSetTimeout = window.setTimeout.bind(window)
        const realClearTimeout = window.clearTimeout.bind(window)
        Reflect.set(window, 'setTimeout', (handler: TimerHandler, timeout?: number, ...args: unknown[]) => {
          if (timeout === 2000 && typeof handler === 'function' && !released) {
            heldId = realSetTimeout(() => undefined, 60_000)
            held = () => handler(...args)
            return heldId
          }
          return realSetTimeout(handler, timeout, ...args)
        })
        Reflect.set(window, 'clearTimeout', (id?: number) => {
          if (id !== undefined && id === heldId) held = null
          realClearTimeout(id)
        })
        Reflect.set(window, '__releaseSecondProbe', () => {
          released = true
          const fn = held
          held = null
          if (fn !== null) realSetTimeout(fn, 0)
        })
        const changes: { level: string | undefined; unfinished: number; picture: boolean }[] = []
        Reflect.set(window, 'levelChanges', changes)
        new MutationObserver(() => {
          changes.push({
            level: document.documentElement.dataset['motion'],
            unfinished: document.getAnimations().filter((animation) => animation.playState !== 'finished').length,
            picture: document.querySelector('[data-help="picture-sheet"]') !== null,
          })
        }).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-motion'] })
      })
      await motion_openStart(page)
      await press(page, 'Try an example')
      const loadBtn = page.getByRole('button', { name: "Load John's example", exact: true })
      await expect(loadBtn).toBeVisible()
      const mountedAnims = await loadBtn.evaluate(async (btn) => {
        if (btn instanceof HTMLElement) btn.click()
        const deadline = performance.now() + 10_000
        while (performance.now() < deadline) {
          await new Promise((done) => requestAnimationFrame(done))
          if (document.querySelector('[data-help="picture-sheet"]') === null) continue
          const now = document.getAnimations().length
          if (now > 0) return now
          await new Promise((done) => requestAnimationFrame(done))
          return document.getAnimations().length
        }
        return document.getAnimations().length
      })
      await expectPicture(page)
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'full')
      expect(mountedAnims, 'the picture at Full has its animations').toBeGreaterThan(0)
      await page.evaluate(() => {
        const release: unknown = Reflect.get(window, '__releaseSecondProbe')
        if (typeof release === 'function') release()
      })
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'light', { timeout: 15_000 })
      const changes = await page.evaluate(() => Reflect.get(window, 'levelChanges'))
      expect(changes).toEqual([
        { level: 'full', unfinished: expect.any(Number), picture: false },
        { level: 'light', unfinished: 0, picture: true },
      ])
      const states = await page.evaluate(() => document.getAnimations().map((animation) => animation.playState))
      expect(states.filter((state) => state !== 'finished')).toEqual([])
      expect(await statusOf(page)).toBe(SAYS.slow)
    })

    test('a probe over 45 ms lowers Automatic to Still, and says the page drew very slowly', async ({ page, a11y }) => {
      a11y.notApplicable('MB19 reads the level; MB12 runs axe over the dialog')
      await stubDevice(page, { ...FAST_DEVICE, frameGapMs: 48 })
      await motion_openStart(page)
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'still', { timeout: 15_000 })
      expect(await statusOf(page)).toBe(SAYS.verySlow)
      await expect(motionButton(page)).toHaveText('Motion: Still')
    })

    test('the probe can only lower the level: a choice of Full stands after it', async ({ page, a11y }) => {
      a11y.notApplicable('MB19 reads the level; MB12 runs axe over the dialog')
      await stubDevice(page, { ...FAST_DEVICE, frameGapMs: 40 })
      await motion_openStart(page)
      await chooseMotion(page, 'Full')
      await page.waitForTimeout(6000)
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'full')
      expect(await statusOf(page)).toBe('Now using Full. You chose Full.')
    })

    // MB6 (a real probe under a 6 times CPU throttle, Chromium only) is dropped, as the ticket allows: the page is idle, so its
    // frames come at the display's rate however slow the processor is. The level stayed Full in four runs, at rates 6 and 20, with
    // the metal backend. The probe's logic is held by the MF rows of frame-probe.test.ts, and the frame gaps by MB19 and the 48 ms row.
  })

  test.describe('the hints and the probe leave nothing behind (stage 2)', () => {
    test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 } })

    test('MB10 a journey at Full with typed amounts sends nothing, stores nothing and puts nothing in the address or title', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('MB10 reads the address, the title and the storage; the privacy guard reads every request')
      await stubDevice(page, FAST_DEVICE)
      await motion_openStart(page)
      const before = page.url()
      await chooseMotion(page, 'Full')
      await openEnter(page)
      await expect(motion_heading(page, ENTER_HEADING)).toBeFocused()
      const c = entryCounter()
      await typeBalances(page, c, '731.19', '268.43')
      await addCost(page, c, { label: 'SEED-LABEL-KQ7', amount: '417.07', permitted: 'Cash or card' })
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'full')
      const seen = await page.evaluate(async () => ({
        local: localStorage.length,
        session: sessionStorage.length,
        cookie: document.cookie,
        databases: (await indexedDB.databases()).length,
        caches: (await caches.keys()).length,
        title: document.title,
        url: location.href,
        history: history.length,
        state: JSON.stringify(history.state ?? null),
      }))
      expect(seen).toMatchObject({ local: 0, session: 0, cookie: '', databases: 0, caches: 0, url: before })
      for (const form of ['731.19', '268.43', '73119', '26843', 'SEED-LABEL-KQ7', '417.07']) {
        expect(seen.title, form).not.toContain(form)
        expect(seen.state, form).not.toContain(form)
      }
      // No hint, level or reason is in the address, the title or the history state either.
      for (const word of ['light', 'full', 'still', 'motion', 'save', 'slow']) {
        expect(`${seen.url} ${seen.title}`.toLowerCase(), word).not.toContain(`${word}=`)
      }
      expect(page.url()).toBe(before)
    })

    test('MB10 a securitypolicyviolation listener reports nothing through the dialog and every level', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('MB10 reads policy violations; MB12 runs axe over the dialog')
      await stubDevice(page, FAST_DEVICE)
      await page.addInitScript(() => {
        const found: string[] = []
        Reflect.set(window, 'violations', found)
        document.addEventListener('securitypolicyviolation', (event) => {
          found.push(`${event.violatedDirective} ${event.blockedURI}`)
        })
      })
      await motion_openStart(page)
      await motion_loadDana(page)
      for (const label of ['Full', 'Light', 'Still', 'Automatic'] as const) await chooseMotion(page, label)
      expect(await page.evaluate(() => Reflect.get(window, 'violations'))).toEqual([])
    })
  })
})

// --- motion-polished ---

const motionPolished_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

async function motionPolished_openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T09:00:00'))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await expect(motionPolished_heading(page, START_HEADING)).toBeVisible()
}

/** Everything the page's own animations were doing, by name and what they move. */
type Moving = { name: string; duration: number; delay: number; properties: string[]; target: string }

/** The animations of the page now (or of a subtree), with the properties their keyframes move. */
function movingOf(page: Page, scope = 'document'): Promise<Moving[]> {
  return page.evaluate((from) => {
    const SKIP = new Set(['offset', 'easing', 'composite', 'computedOffset'])
    const root = from === 'document' ? null : document.querySelector(from)
    if (from !== 'document' && root === null) return []
    const animations = root === null ? document.getAnimations() : root.getAnimations({ subtree: true })
    return animations.map((animation) => {
      const timing = animation.effect?.getTiming()
      const properties = new Set<string>()
      for (const frame of animation.effect instanceof KeyframeEffect ? animation.effect.getKeyframes() : []) {
        for (const key of Object.keys(frame)) if (!SKIP.has(key)) properties.add(key)
      }
      const effect = animation.effect
      const target = effect instanceof KeyframeEffect ? (effect.target?.tagName.toLowerCase() ?? '') : ''
      return {
        name: animation instanceof CSSAnimation ? animation.animationName : animation.id,
        duration: Number(timing?.duration),
        delay: Number(timing?.delay),
        properties: [...properties].toSorted(),
        target,
      }
    })
  }, scope)
}

/** Clicks a control and captures animations as soon as the lazy route or dialog mounts, so short fades are never missed over IPC. */
function clickAndMoving(control: ReturnType<Page['locator']>, scope = 'document'): Promise<Moving[]> {
  return control.evaluate(async (element, from) => {
    const read = (): Moving[] => {
      const SKIP = new Set(['offset', 'easing', 'composite', 'computedOffset'])
      const root = from === 'document' ? null : document.querySelector(from)
      if (from !== 'document' && root === null) return []
      const animations = root === null ? document.getAnimations() : root.getAnimations({ subtree: true })
      return animations.map((animation) => {
        const timing = animation.effect?.getTiming()
        const properties = new Set<string>()
        for (const frame of animation.effect instanceof KeyframeEffect ? animation.effect.getKeyframes() : []) {
          for (const key of Object.keys(frame)) if (!SKIP.has(key)) properties.add(key)
        }
        const effect = animation.effect
        const target = effect instanceof KeyframeEffect ? (effect.target?.tagName.toLowerCase() ?? '') : ''
        return {
          name: animation instanceof CSSAnimation ? animation.animationName : animation.id,
          duration: Number(timing?.duration),
          delay: Number(timing?.delay),
          properties: [...properties].toSorted(),
          target,
        }
      })
    }
    if (element instanceof HTMLElement) {
      element.focus()
      element.click()
    }
    const deadline = performance.now() + 2000
    while (performance.now() < deadline) {
      await new Promise((done) => requestAnimationFrame(done))
      if (document.querySelector('[data-screen-loading]') !== null) continue
      if (from === 'dialog[open]' && document.querySelector('dialog[open]') === null) continue
      const found = read()
      if (found.length > 0) return found
    }
    return read()
  }, scope)
}

/** Notes the id or name of every animation the page ever makes, once each, from before the page's own scripts run. */
async function recordAnimations(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const names: { name: string; delay: number; duration: number; target: string }[] = []
    window.seenAnimations = names
    const known = new WeakSet<Animation>()
    const look = (): void => {
      for (const animation of document.getAnimations()) {
        if (known.has(animation)) continue
        known.add(animation)
        const timing = animation.effect?.getTiming()
        names.push({
          name: animation instanceof CSSAnimation ? animation.animationName : animation.id,
          delay: Number(timing?.delay),
          duration: Number(timing?.duration),
          target: animation.effect instanceof KeyframeEffect ? (animation.effect.target?.className ?? '') : '',
        })
      }
      requestAnimationFrame(look)
    }
    requestAnimationFrame(look)
  })
}

async function openRoutes(page: Page): Promise<void> {
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await expect(motionPolished_heading(page, 'Help with essentials.')).toBeVisible()
}

const SIZES = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'phone', width: 390, height: 844 },
] as const

test.describe('motion-polished', () => {
  for (const size of SIZES) {
    test.describe(`third-build spread transitions at Full, on a ${size.name}`, () => {
      test.use({ reducedMotion: 'no-preference', viewport: { width: size.width, height: size.height } })
      test.beforeEach(async ({ page }) => {
        await stubDevice(page, FAST_DEVICE)
        await motionPolished_openStart(page)
        await expect(page.locator('html')).toHaveAttribute('data-motion', 'full')
      })

      for (const topic of [
        { index: 1, title: ENTER_HEADING },
        { index: 4, title: 'Credit & identity.' },
      ]) {
        test(`G1 pressing topic ${topic.index + 1} arrives cleanly with transform/opacity only, immediate focus and one history entry`, async ({
          page,
          a11y,
        }) => {
          a11y.notApplicable('G1 reads the screen transition; the target screens are checked by their own suites')
          const historyBefore = await page.evaluate(() => history.length)
          const moving = await clickAndMoving(
            page.locator('main nav[aria-label="Choose a topic"] button').nth(topic.index),
            'main',
          )
          await expect(motionPolished_heading(page, topic.title)).toBeFocused()
          const arrivals = moving.filter((one) => /screen-in/u.test(one.name))
          expect(arrivals.length).toBeGreaterThan(0)
          for (const one of arrivals) {
            expect(['opacity', 'transform']).toEqual(expect.arrayContaining(one.properties))
          }
          expect(await page.evaluate(() => document.body.querySelectorAll(':scope > canvas').length)).toBe(0)
          expect(await page.evaluate(() => history.length)).toBe(historyBefore + 1)
        })
      }

      test('G2 pressing a topic navigates once and key presses on the heading do not navigate again; Back returns to Start', async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('G2 reads history and focus')
        const before = await page.evaluate(() => history.length)
        await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
        await expect(motionPolished_heading(page, ENTER_HEADING)).toBeFocused()
        await page.keyboard.press('Enter')
        await page.keyboard.press('Space')
        await expect(motionPolished_heading(page, ENTER_HEADING)).toBeFocused()
        expect(await page.evaluate(() => history.length)).toBe(before + 1)
        await page.goBack()
        await expect(motionPolished_heading(page, START_HEADING)).toBeVisible()
      })

      test('G3 pressing a place from Food & financial help arrives cleanly and Back returns step by step', async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('G3 reads navigation transitions; the food screens have their own suites')
        for (const place of ['California · CalFresh', 'Somewhere else']) {
          await openRoutes(page)
          await page.locator('main summary', { hasText: 'In California? See CalFresh ways to apply' }).click()
          await press(page, place)
          await expect(motionPolished_heading(page, 'Start food assistance.')).toBeFocused()
          await page.goBack()
          await expect(motionPolished_heading(page, 'Help with essentials.')).toBeVisible()
          await page.goBack()
          await expect(motionPolished_heading(page, START_HEADING)).toBeVisible()
        }
      })

      test('G4 a level change to Still finishes running animations at once and leaves nothing behind', async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('G4 reads the page after a level change')
        await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
        await chooseMotion(page, 'Still')
        await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0)
        expect(await page.evaluate(() => document.body.querySelectorAll(':scope > canvas').length)).toBe(0)
      })
    })
  }

  test.describe('Light, Still and reduced motion on Start and Routes', () => {
    test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 } })

    test('G5 at Light opening a topic uses a fade of 150 ms or less with opacity only', async ({ page, a11y }) => {
      a11y.notApplicable('G5 reads the animations of the screen')
      await stubDevice(page, FAST_DEVICE)
      await motionPolished_openStart(page)
      await chooseMotion(page, 'Light')
      const moving = await clickAndMoving(page.locator('main nav[aria-label="Choose a topic"] button').nth(1), 'main')
      await expect(motionPolished_heading(page, ENTER_HEADING)).toBeFocused()
      expect(moving.length).toBeGreaterThan(0)
      for (const one of moving) {
        expect(one.properties, one.name).toEqual(['opacity'])
        expect(one.duration, one.name).toBeLessThanOrEqual(150)
        expect(one.delay, one.name).toBe(0)
      }
    })

    test('G6 at Still nothing moves and nothing is delayed', async ({ page, a11y }) => {
      a11y.notApplicable('G6 reads the animations of the screen')
      await stubDevice(page, FAST_DEVICE)
      await motionPolished_openStart(page)
      await chooseMotion(page, 'Still')
      await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
      await expect(motionPolished_heading(page, ENTER_HEADING)).toBeFocused()
      expect(await movingOf(page)).toEqual([])
    })
  })

  test.describe('the device asks for less motion', () => {
    test.use({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 } })

    test('G7 Start, Enter and food places make no animation at all, and focus is on the heading at once', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('G7 reads the animations of the screens')
      await motionPolished_openStart(page)
      await openEnter(page)
      expect(await movingOf(page)).toEqual([])
      await page.goto('/')
      await openRoutes(page)
      await page.locator('main summary', { hasText: 'In California? See CalFresh ways to apply' }).click()
      await press(page, 'Somewhere else')
      await expect(motionPolished_heading(page, 'Start food assistance.')).toBeFocused()
      expect(await movingOf(page)).toEqual([])
    })
  })

  test.describe('the Polished motion of the screens, at Full', () => {
    test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 } })
    test.beforeEach(async ({ page }) => {
      await stubDevice(page, FAST_DEVICE)
    })

    test('MB15 a dialog opens with a 200 ms fade and a 6 pixel rise, and a pressed primary button and a door sink', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('MB15 reads the animations of the dialog; K2 checks About')
      await motionPolished_openStart(page)
      await page.mouse.move(1, 1)
      const captured = await aboutButton(page).evaluate(async (button) => {
        if (button instanceof HTMLElement) button.click()
        const deadline = performance.now() + 2000
        while (performance.now() < deadline) {
          await new Promise((done) => requestAnimationFrame(done))
          const dialog = document.querySelector('dialog[open]')
          if (dialog === null) continue
          const found = dialog
            .getAnimations()
            .filter((animation) => animation instanceof CSSAnimation && animation.animationName === 'dialog-in')
          if (found.length === 0) continue
          const first = found[0]
          const timing = first?.effect?.getTiming()
          const frames = first?.effect instanceof KeyframeEffect ? first.effect.getKeyframes() : []
          return {
            count: found.length,
            duration: Number(timing?.duration),
            transforms: frames.map((frame) => String(frame['transform'])),
          }
        }
        return { count: 0, duration: Number.NaN, transforms: [] as string[] }
      })
      await expect(aboutDialog(page)).toBeVisible()
      expect(captured.count).toBe(1)
      expect(captured.duration).toBe(200)
      expect(captured.transforms.join(' ')).toMatch(/translateY\(6px\)/u)
      await closeAbout(page)
    })

    test('MB16 a field takes its edge and halo with a 160 to 200 ms ease while the focus ring is there at once', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('MB16 reads computed styles of a field')
      await page.goto('/')
      await openEnter(page)
      await page.locator('#chk-cash').check({ force: true })
      const field = page.getByRole('group', { name: /Cash/u }).getByRole('textbox').first()
      await field.focus()
      const style = await field.evaluate((element) => {
        const computed = getComputedStyle(element)
        return {
          property: computed.transitionProperty,
          duration: computed.transitionDuration,
          outline: computed.outlineStyle,
          outlineWidth: computed.outlineWidth,
        }
      })
      expect(style.property).toContain('box-shadow')
      expect(style.property).toContain('border-color')
      expect(style.duration).toContain('0.2s')
      // The ring is an outline, which is never in a transition: it is 3 pixels and solid at once.
      expect(style.outline).toBe('solid')
      expect(style.outlineWidth).toBe('3px')
      expect(style.property).not.toContain('outline')
    })

    test('MB15 the money picture arrives cleanly and the day panel only fades with no transform', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('MB15 reads the animations of the picture; PL1 checks the picture')
      await recordAnimations(page)
      await motionPolished_openStart(page)
      await press(page, 'Try an example')
      await press(page, "Load John's example")
      await expectPicture(page)
      await page.waitForTimeout(500)
      const seen = (await page.evaluate(() => window.seenAnimations)) ?? []
      expect(seen.some((one) => /screen-in/u.test(one.name))).toBe(true)
      await openDailyPlan(page, 'calendar')
      await page.locator('#full-daily-plan button[aria-pressed]').nth(4).click()
      await expect(page.locator('[data-day-panel]')).toBeVisible()
      const dayPanel = await movingOf(page, '[data-day-panel]')
      for (const one of dayPanel) expect(one.properties, one.name).not.toContain('transform')
    })

    test('MB11 on the picture no figure travels, counts up or rolls: choosing days only fades the panel', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('MB11 samples the figures of the picture; PL1 checks the picture')
      await motionPolished_openStart(page)
      await press(page, 'Try an example')
      await press(page, "Load John's example")
      await expectPicture(page)
      await openDailyPlan(page, 'calendar')
      await page.waitForTimeout(500)
      // Sample every frame: the text of each figure and the transform of everything in the hero and the day panel.
      await page.evaluate(() => {
        const seen = { texts: new Set<string>(), moved: [] as string[], frames: 0 }
        window.figures = seen
        const read = (): void => {
          seen.frames += 1
          for (const element of document.querySelectorAll('[data-help="picture-usable"] *, [data-day-panel] *')) {
            if (element.tagName === 'IMG' || element.closest('[aria-hidden="true"]') !== null) continue
            if (getComputedStyle(element).transform !== 'none') seen.moved.push(element.tagName)
            const text = (element.textContent ?? '').trim()
            if (/\$/u.test(text) && element.children.length === 0) seen.texts.add(text)
          }
          requestAnimationFrame(read)
        }
        requestAnimationFrame(read)
      })
      await page.locator('#full-daily-plan button[aria-pressed]').nth(4).click()
      await page.waitForTimeout(400)
      await page.locator('#full-daily-plan button[aria-pressed]').nth(10).click()
      await page.waitForTimeout(400)
      const seen = await page.evaluate(() => {
        const found = window.figures
        if (found === undefined) throw new Error('the sampler was not armed')
        return { texts: [...found.texts], moved: found.moved, frames: found.frames }
      })
      expect(seen.frames).toBeGreaterThan(20)
      expect(seen.moved).toEqual([])
      for (const text of seen.texts) expect(text).toMatch(/\$\d[\d,]*(\.\d\d)?(?!\d)/u)
      const moved = (await movingOf(page, '[data-day-panel]')).filter((one) => one.properties.includes('transform'))
      expect(moved).toEqual([])
    })

    test('MB11 changing plan end date, cost amount and cash keeps every 20 ms figure sample at old or new only, with opacity flash only on the figure box', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('MB11 samples figures across Enter and the picture; PL1 and B1 check those screens')
      const startSampler = () =>
        page.evaluate(() => {
          const SKIP = new Set(['offset', 'easing', 'composite', 'computedOffset'])
          const usable = new Set<string>()
          const pictureUsable = new Set<string>()
          const usableMoved: string[] = []
          const end = new Set<string>()
          const poster = new Set<string>()
          const dayPanel = new Set<string>()
          const figureAnims = new Map<string, string[]>()
          const panelMoved: string[] = []
          let ticks = 0
          const recordAnims = (el: Element | null) => {
            if (el === null) return
            for (const animation of el.getAnimations()) {
              const name =
                animation instanceof CSSAnimation
                  ? animation.animationName
                  : animation instanceof CSSTransition
                    ? `transition:${animation.transitionProperty}`
                    : animation.id || 'unnamed'
              const props = new Set<string>()
              if (animation.effect instanceof KeyframeEffect) {
                for (const frame of animation.effect.getKeyframes()) {
                  for (const key of Object.keys(frame)) if (!SKIP.has(key)) props.add(key)
                }
              }
              figureAnims.set(name, [...props].toSorted())
            }
          }
          const read = () => {
            ticks += 1
            const usableEl = document.querySelector('[data-usable-figure]')
            if (usableEl !== null) {
              const text = (usableEl.textContent ?? '').trim()
              if (/\$/.test(text)) {
                usable.add(text)
                if (getComputedStyle(usableEl).transform !== 'none') usableMoved.push(usableEl.tagName)
                recordAnims(usableEl)
              }
            }
            const hero = document.querySelector('[data-help="picture-usable"] h1')
            if (hero !== null) {
              const text = (hero.textContent ?? '').trim()
              if (/\$/.test(text)) pictureUsable.add(text)
            }
            const day = document.querySelector('[data-day-panel]')
            if (day !== null) {
              for (const el of day.querySelectorAll('strong, span, p, h3')) {
                if (el.closest('[aria-hidden="true"]') !== null) continue
                if (getComputedStyle(el).transform !== 'none') panelMoved.push(el.tagName)
              }
              for (const el of day.querySelectorAll('strong')) {
                const text = (el.textContent ?? '').trim()
                if (/\$/.test(text)) dayPanel.add(text)
              }
            }
          }
          read()
          const id = window.setInterval(read, 20)
          window.mb11 = {
            stop: () => {
              window.clearInterval(id)
              read()
              return {
                ticks,
                usable: [...usable],
                pictureUsable: [...pictureUsable],
                usableMoved,
                end: [...end],
                poster: [...poster],
                dayPanel: [...dayPanel],
                figureAnims: [...figureAnims.entries()].map(([name, properties]) => ({ name, properties })),
                panelMoved,
              }
            },
          }
        })
      const stopSampler = () =>
        page.evaluate(() => {
          if (window.mb11 === undefined) throw new Error('MB11 sampler was not armed')
          return window.mb11.stop()
        })

      await motionPolished_openStart(page)
      await press(page, 'Try an example')
      await press(page, "Load John's example")
      await expectPicture(page)

      // 1. Change plan end date from 2026-12-14 to 2026-12-16 (Day 16 is $57 short).
      await editFromPicture(page)
      await setPlanEnd(page, '2026-12-16')
      await startSampler()
      await submitEnter(page)
      await openDailyPlan(page, 'calendar')
      await calendarDayButtons(page)
        .filter({ hasText: /Dec 16/ })
        .click()
      await expect(page.locator('[data-day-panel]')).toContainText('$57 short')
      await page.waitForTimeout(250)
      const afterEndDate = await stopSampler()
      expect(afterEndDate.ticks).toBeGreaterThan(10)
      expect(afterEndDate.pictureUsable).toEqual(['$178'])
      expect(afterEndDate.panelMoved).toEqual([])
      expect(afterEndDate.dayPanel).toEqual(expect.arrayContaining(['−$47', '−$6', '−$4', '$57 short']))
      expect((await movingOf(page, '[data-day-panel]')).filter((one) => one.properties.includes('transform'))).toEqual(
        [],
      )

      // 2. Change Cash on Enter from $140 to $200: Usable total jumps from $178 to $238 with an opacity-only flash.
      await editFromPicture(page)
      await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()))
      await startSampler()
      await page.getByRole('group', { name: /Cash/u }).getByLabel('Amount in dollars').fill('200')
      await page.waitForTimeout(400)
      const afterCash = await stopSampler()
      expect(afterCash.ticks).toBeGreaterThan(10)
      expect(afterCash.usable).toContain('$178')
      expect(afterCash.usable).toContain('$238')
      expect(afterCash.usableMoved).toEqual([])
      for (const value of afterCash.usable) {
        expect(['$178', '$238'], `usable total sample: ${value}`).toContain(value)
      }
      expect(afterCash.figureAnims.length).toBeGreaterThan(0)
      expect(afterCash.figureAnims.some((anim) => /flash-(odd|even)/u.test(anim.name))).toBe(true)
      for (const anim of afterCash.figureAnims) {
        expect(anim.properties, anim.name).toEqual(['opacity'])
      }
    })

    test('MB17 focus and state never wait on an animation: a new cost takes focus while it grows, and a removed one is gone at once', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('MB17 reads focus timing; the Enter screen has its own suites')
      await page.goto('/')
      await openEnter(page)
      await expect(motionPolished_heading(page, ENTER_HEADING)).toBeFocused()
      await page.locator('#chk-bills').check({ force: true })
      await page.evaluate(() => {
        const watch = { focusAt: null as number | null, growState: '' }
        window.costWatch = watch
        const look = (): void => {
          const active = document.activeElement
          const grows = active instanceof HTMLElement ? active.closest('li')?.getAnimations() : undefined
          if (grows !== undefined && grows.length > 0) {
            watch.focusAt = performance.now()
            watch.growState = grows[0]?.playState ?? ''
          } else if (watch.focusAt === null) requestAnimationFrame(look)
        }
        document.addEventListener('click', () => requestAnimationFrame(look), { capture: true, once: true })
      })
      await press(page, 'Add a cost')
      await expect(page.getByLabel('What it is', { exact: true })).toBeFocused()
      await expect.poll(() => page.evaluate(() => window.costWatch?.growState)).toBe('running')
      const row = page.getByLabel('What it is', { exact: true })
      await row.fill('Bus')
      await page
        .getByRole('group', { name: /^Amount( each (day|month))?$/ })
        .getByLabel('Amount in dollars')
        .fill('4')
      const rows = page.locator('main li').filter({ has: page.getByRole('button', { name: /^Remove / }) })
      const counts = await rows.count()
      if (counts > 0) {
        await rows
          .first()
          .getByRole('button', { name: /^Remove / })
          .click()
        expect(await rows.count()).toBe(counts - 1)
      }
    })
  })

  test.describe('Light keeps to fades', () => {
    test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 } })

    test('MB16 at Light a dialog and a screen are opacity fades of 150 ms or less with no delay', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('MB16 reads the animations at Light')
      await stubDevice(page, FAST_DEVICE)
      await motionPolished_openStart(page)
      await chooseMotion(page, 'Light')
      await openEnter(page)
      for (const one of await movingOf(page)) {
        if (one.target === 'html' || one.name === '') continue
        expect(one.properties, `${one.name} ${one.target}`).toEqual(['opacity'])
        expect(one.duration, one.name).toBeLessThanOrEqual(150)
        expect(one.delay, one.name).toBe(0)
      }
      await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()))
      const found = await clickAndMoving(aboutButton(page), 'dialog[open]')
      await expect(aboutDialog(page)).toBeVisible()
      for (const one of found) {
        if (one.name === '') continue
        expect(one.properties, `${one.name} ${one.target}`).toEqual(['opacity'])
        expect(one.duration, one.name).toBeLessThanOrEqual(150)
        expect(one.delay, one.name).toBe(0)
      }
      expect(found.some((one) => one.name === 'dialog-fade')).toBe(true)
    })

    test('MB20 the opening of About and Motion is dialog-in at Full and a 120 ms dialog-fade at Light; closing is at once', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('MB20 reads the opening of the dialogs; K2 checks About')
      await stubDevice(page, FAST_DEVICE)
      await motionPolished_openStart(page)
      for (const [label, name, duration] of [
        ['Full', 'dialog-in', 200],
        ['Light', 'dialog-fade', 120],
      ] as const) {
        await chooseMotion(page, label)
        await page.mouse.move(1, 1)
        await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()))
        const opened = (await clickAndMoving(aboutButton(page), 'dialog[open]')).filter((one) => one.name === name)
        await expect(aboutDialog(page)).toBeVisible()
        // The dialog itself and, with it, its backdrop: both are the same animation of the same length.
        expect(opened.length, label).toBeGreaterThanOrEqual(1)
        for (const one of opened) expect(one.duration, label).toBe(duration)
        await page.keyboard.press('Escape')
        await expect(aboutDialog(page)).toBeHidden()
        await expect(aboutButton(page)).toBeFocused()
        expect(await page.evaluate(() => document.querySelectorAll('dialog[open]').length)).toBe(0)
      }
      await expect(motionButton(page)).toBeVisible()
    })
  })

  test.describe('the weeks sheet and Wren at Full', () => {
    test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 } })

    test('MB15 the dock breathes once per visit and nothing loops', async ({ page, a11y }) => {
      a11y.notApplicable('MB15 reads the dock animation')
      await stubDevice(page, FAST_DEVICE)
      await recordAnimations(page)
      await motionPolished_openStart(page)
      await expect
        .poll(() => page.evaluate(() => window.seenAnimations?.filter((one) => one.name === 'dock-breath').length), {
          timeout: 6000,
        })
        .toBe(1)
      // A dialog opening and closing draws the dock again, and it does not breathe a second time. Nothing runs for ever.
      await page.mouse.move(1, 1)
      await openAbout(page)
      await closeAbout(page)
      await page.waitForTimeout(2400)
      expect(await page.evaluate(() => window.seenAnimations?.filter((one) => one.name === 'dock-breath').length)).toBe(
        1,
      )
      const endless = await page.evaluate(
        () =>
          document.getAnimations().filter((animation) => animation.effect?.getComputedTiming().iterations === Infinity)
            .length,
      )
      expect(endless).toBe(0)
    })

    test('MB15 a part ticked onto the week sheet grows into place, and taking one off is at once', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('MB15 reads the animations of the week sheet; the sheet has its own suites')
      await motionPolished_openStart(page)
      await press(page, 'Try an example')
      await press(page, "Load John's example")
      await expectPicture(page)
      await openWeekSheet(page)
      await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()))
      const boxes = page.getByRole('group', { name: 'What prints on my sheet' }).getByRole('checkbox')
      const paper = page.locator('section[data-sheet-section]')
      const before = await paper.count()
      const ticked = boxes.and(page.locator(':checked')).last()
      const name = (await ticked.getAttribute('id')) ?? ''
      await ticked.uncheck()
      // Taking one off is at once: the part is gone from the page in the same moment, and nothing animates in its place.
      expect(await paper.count()).toBe(before - 1)
      expect((await movingOf(page, '[data-sheet-section]')).filter((one) => one.name === 'panel-grow')).toEqual([])
      await page.locator(`[id="${name}"]`).check()
      const grown = (await movingOf(page, 'main')).filter((one) => one.name === 'panel-grow')
      expect(grown).toHaveLength(1)
      expect(grown[0]).toMatchObject({ duration: 220, target: 'section' })
      expect(grown[0]?.properties).toEqual(expect.arrayContaining(['height', 'opacity']))
      expect(await paper.count()).toBe(before)
    })

    test('MB10 the growths run under the security policy: no violation, no style attribute, no style element', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('MB10 listens for policy violations')
      await stubDevice(page, FAST_DEVICE)
      await page.addInitScript(() => {
        const found: string[] = []
        window.violations = found
        document.addEventListener('securitypolicyviolation', (event) => {
          found.push(`${event.violatedDirective} ${event.blockedURI}`)
        })
      })
      await motionPolished_openStart(page)
      await press(page, 'Try an example')
      await press(page, "Load John's example")
      await expectPicture(page)
      await openWeekSheet(page)
      const boxes = page.getByRole('group', { name: 'What prints on my sheet' }).getByRole('checkbox')
      const ticked = boxes.and(page.locator(':checked')).last()
      const name = (await ticked.getAttribute('id')) ?? ''
      await ticked.uncheck()
      await page.locator(`[id="${name}"]`).check()
      await page.waitForTimeout(600)
      expect(await page.evaluate(() => window.violations)).toEqual([])
      expect(await page.evaluate(() => document.querySelectorAll('[style], style').length)).toBe(0)
    })
  })
})

// --- picked-motion ---

async function pickedMotion_openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T09:00:00'))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await expect(pickedMotion_heading(page, START_HEADING)).toBeVisible()
}

async function pickedMotion_loadDana(page: Page): Promise<void> {
  await press(page, 'Try an example')
  await press(page, "Load John's example")
  await expectPicture(page)
}

/** Start, the chosen level (`null` leaves the device's own setting, which is reduced motion in these suites), then Dana. */
async function danaAt(page: Page, level: 'full' | 'light' | 'still' | null): Promise<void> {
  await pickedMotion_openStart(page)
  if (level === 'full') await pinMotion(page, 'full')
  if (level === 'light') await chooseMotion(page, 'Light')
  if (level === 'still') await chooseMotion(page, 'Still')
  await pickedMotion_loadDana(page)
}

/** The things the page may not write: the address, the history entry, the title and both storages. */
const traces = (page: Page) =>
  page.evaluate(() => ({
    href: location.href,
    state: JSON.stringify(history.state),
    title: document.title,
    local: localStorage.length,
    session: sessionStorage.length,
  }))

/** Row MO3: on the first frame of opening the daily plan, every visible day button is directly pressable. */
async function expectDaysPressableOnFirstFrame(page: Page): Promise<void> {
  const hits = await page.evaluate(() => {
    for (const animation of document.getAnimations()) {
      animation.pause()
      animation.currentTime = 0
    }
    const buttons = [...document.querySelectorAll<HTMLElement>('#full-daily-plan button[aria-pressed]')].filter(
      (b) => !/^(Without pay|With pay|List|Calendar)/u.test(b.textContent?.trim() ?? ''),
    )
    return buttons
      .map((button) => {
        const box = button.getBoundingClientRect()
        const x = box.left + box.width / 2
        const y = box.top + box.height / 2
        if (y < 0 || y > innerHeight || x < 0 || x > innerWidth) return null
        const hit = document.elementFromPoint(x, y)
        return { name: button.textContent?.slice(0, 20) ?? '', ok: hit !== null && button.contains(hit) }
      })
      .filter((entry) => entry !== null)
  })
  expect(hits.length).toBeGreaterThan(2)
  expect(hits.filter((hit) => !hit.ok)).toEqual([])
}

test.describe('picked-motion', () => {
  test.describe('Spending Plan motion on a phone', () => {
    test.use({ reducedMotion: 'no-preference', viewport: { width: 390, height: 844 } })

    test('BD5-U5b opening the daily plan and selecting days writes no traces and shows figures immediately', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('reads motion and privacy traces; PL1 checks the picture')
      await danaAt(page, 'full')
      const before = await traces(page)
      await openDailyPlan(page, 'list')
      const dayPanel = await expandListDay(page, 'Fri Dec 11')
      await expect(dayPanel).toContainText('$7 short')
      expect(await traces(page)).toEqual(before)
    })

    test('MO7 (b) in print nothing moves on the Spending Plan with daily plan open', async ({ page, a11y }) => {
      a11y.notApplicable('MO7 reads the picture under print emulation; PL1 checks the picture')
      await danaAt(page, 'full')
      await openDailyPlan(page, 'list')
      await page.emulateMedia({ media: 'print' })
      const moving = await page.evaluate(() => ({
        styled: [...document.querySelectorAll('*')].filter((el) => {
          const s = getComputedStyle(el)
          return s.animationName !== 'none' || s.transitionDuration.split(', ').some((t) => t !== '0s')
        }).length,
        unfinished: document.getAnimations().filter((a) => a.playState !== 'finished').length,
      }))
      expect(moving).toEqual({ styled: 0, unfinished: 0 })
    })

    test('BD5-U5g Light keeps fades opacity-only and Still has zero animations', async ({ page, a11y }) => {
      a11y.notApplicable('BD5-U5g reads the animations; PL1 checks the picture')
      await danaAt(page, 'light')
      const lightNames = await page.evaluate(() =>
        document.getAnimations().map((a) => (a instanceof CSSAnimation ? a.animationName : a.id)),
      )
      for (const name of lightNames) expect(name).not.toMatch(/screen-in|ring-draw/u)
      await danaAt(page, 'still')
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'still')
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
    })

    test('MO9 with reduced motion the picture has no animation', async ({ page, a11y }) => {
      a11y.notApplicable('MO9 reads the animations; PL1 checks the picture')
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await danaAt(page, null)
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
    })

    test('MO3 on the first frame the visible day buttons can be pressed', async ({ page, a11y }) => {
      a11y.notApplicable('MO3 reads the first frame; PL1 checks the picture')
      await danaAt(page, 'full')
      await openDailyPlan(page, 'list')
      await page.locator('#full-daily-plan').scrollIntoViewIfNeeded()
      await expectDaysPressableOnFirstFrame(page)
    })
  })

  test.describe('Spending Plan motion on a desktop', () => {
    test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 900 } })

    test('MO3 on the first frame the calendar day buttons can be pressed', async ({ page, a11y }) => {
      a11y.notApplicable('MO3 reads the first frame; PL1 checks the picture')
      await danaAt(page, 'full')
      await openDailyPlan(page, 'calendar')
      await page.locator('#full-daily-plan').scrollIntoViewIfNeeded()
      await expectDaysPressableOnFirstFrame(page)
    })

    test('MO2 a day chosen shows its final figure at once, before any animation frame', async ({ page, a11y }) => {
      a11y.notApplicable('MO2 reads a figure; PL1 checks the picture')
      await danaAt(page, 'full')
      await openDailyPlan(page, 'calendar')
      const final = await page.evaluate(async () => {
        let frames = 0
        requestAnimationFrame(() => {
          frames += 1
        })
        const button = [...document.querySelectorAll<HTMLButtonElement>('#full-daily-plan button[aria-pressed]')].find(
          (b) => /Dec 5\b/u.test(b.textContent ?? ''),
        )
        button?.click()
        await Promise.resolve()
        return { text: document.querySelector('[data-day-panel]')?.textContent ?? null, frames }
      })
      expect(final.frames).toBe(0)
      expect(final.text ?? '').toContain('$53 left')
    })

    test('MO7 (b) in print nothing animates at desktop size', async ({ page, a11y }) => {
      a11y.notApplicable('MO7 reads the picture under print emulation; PL1 checks the picture')
      await danaAt(page, 'full')
      await openDailyPlan(page, 'calendar')
      await page.emulateMedia({ media: 'print' })
      const moving = await page.evaluate(() => ({
        styled: [...document.querySelectorAll('*')].filter((el) => {
          const s = getComputedStyle(el)
          return s.animationName !== 'none' || s.transitionDuration.split(', ').some((t) => t !== '0s')
        }).length,
        unfinished: document.getAnimations().filter((a) => a.playState !== 'finished').length,
      }))
      expect(moving).toEqual({ styled: 0, unfinished: 0 })
    })

    test('MO8 the same keys reach the same day control at Full and under reduced motion, with a focus ring drawn', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('MO8 reads the focus; PL1 checks the picture')
      const reached: string[] = []
      for (const level of ['full', null] as const) {
        if (level === null) await page.emulateMedia({ reducedMotion: 'reduce' })
        await danaAt(page, level)
        await openDailyPlan(page, 'calendar')
        await page.locator('#full-daily-plan').focus()
        let name = ''
        for (let tab = 0; tab < 25 && !/^button .*Dec \d+/u.test(name); tab += 1) {
          await pressTab(page)
          name = await page.evaluate(
            () =>
              `${document.activeElement?.tagName.toLowerCase() ?? ''} ${(document.activeElement?.textContent ?? '').trim().slice(0, 24)}`,
          )
        }
        expect(name, String(level)).toMatch(/^button .*Dec \d+/u)
        const outline = await page.evaluate(() => {
          const style = document.activeElement === null ? null : getComputedStyle(document.activeElement)
          return style === null ? null : { style: style.outlineStyle, width: style.outlineWidth }
        })
        expect(outline, String(level)).toEqual({ style: 'solid', width: '3px' })
        reached.push(name)
      }
      expect(reached[0]).toBe(reached[1])
    })
  })
})
