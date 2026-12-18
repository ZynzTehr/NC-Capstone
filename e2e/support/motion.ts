// e2e/support/motion.ts
// The Motion setting (ticket 62) as a person uses it: the foot's button opens a dialog, a radio chooses the level and
// Close shuts it. `pinMotion` is for the suites that run with `reducedMotion: 'no-preference'` and read an animation:
// they choose Full first, so the level never depends on what the machine they run on reports.
import { expect } from '../privacy-guard.ts'
import type { Page } from '../privacy-guard.ts'

export type MotionChoice = 'Automatic' | 'Full' | 'Light' | 'Still'

export const motionDialog = (page: Page) => page.getByRole('dialog', { name: 'Motion', exact: true })
/** The foot's button. Its text is `Motion: ` and the level in force. */
export const motionButton = (page: Page) => page.locator('footer').getByRole('button', { name: /^Motion: /u })
export const motionChoice = (page: Page, label: MotionChoice) =>
  motionDialog(page).getByRole('radio', { name: label, exact: true })
/** The level on the page's root element: `full`, `light` or `still`. */
export const levelOf = (page: Page): Promise<string | undefined> =>
  page.evaluate(() => document.documentElement.dataset['motion'])

/** Opens the dialog from the foot and waits for it. */
export async function openMotion(page: Page): Promise<void> {
  await motionButton(page).click()
  await expect(motionDialog(page)).toBeVisible()
}

/** Closes it with its Close button and waits for it to go and for focus to be back on the foot's button. */
export async function closeMotion(page: Page): Promise<void> {
  await motionDialog(page).getByRole('button', { name: 'Close', exact: true }).click()
  await expect(motionDialog(page)).toBeHidden()
  await expect(motionButton(page)).toBeFocused()
}

/** Opens the dialog, chooses, and closes it. */
export async function chooseMotion(page: Page, label: MotionChoice): Promise<void> {
  await openMotion(page)
  await motionChoice(page, label).check()
  await closeMotion(page)
}

/** Chooses Full in the dialog and checks that the page is at Full. For a suite that opens with no-preference motion. */
export async function pinMotion(page: Page, level: 'full'): Promise<void> {
  await chooseMotion(page, 'Full')
  await expect(page.locator('html')).toHaveAttribute('data-motion', level)
}

/** A device as the page may see it. `effectiveType` and `saveData` make the connection object a browser such as Chrome gives; a
 *  `null` connection leaves it out, as Safari and Firefox do. `frameGapMs` is the gap the page's requestAnimationFrame reports
 *  between frames. */
export type Device = {
  effectiveType: string | null
  saveData: boolean
  deviceMemory: number | null
  hardwareConcurrency: number
  frameGapMs: number
}

/** A fast device on a fast connection with every hint a browser can give: the level is Full. */
export const FAST_DEVICE: Device = {
  effectiveType: '4g',
  saveData: false,
  deviceMemory: 8,
  hardwareConcurrency: 8,
  frameGapMs: 16.7,
}

/** Stands in for the browser's three hints and for the gaps between frames, before any script of the page runs. The suite runs in
 *  parallel on a busy machine, where a real probe would read a slow page and turn Full into Light, so a row that is not about
 *  the probe gives the page frames 16.7 ms apart (ticket 62, decision 15). Frames are still real frames; only the time each one
 *  reports is the stand-in's, and every callback of one frame is given the same time. */
export async function stubDevice(page: Page, device: Device): Promise<void> {
  // The page's clock is fixed first: Playwright's clock replaces requestAnimationFrame when it is installed, and a stand-in
  // that was put in place before it would be replaced too.
  await page.clock.setFixedTime(new Date('2026-12-01T09:00:00'))
  await page.addInitScript((stub) => {
    // A hint that is null is defined as absent, not left alone: Chromium on 127.0.0.1 reports the machine's own connection and
    // memory, so a null that left them in place would test the host and not the browser the row names (Safari, Firefox).
    const hints: Record<string, unknown> = {
      hardwareConcurrency: stub.hardwareConcurrency,
      connection:
        stub.effectiveType === null
          ? undefined
          : Object.assign(new EventTarget(), { effectiveType: stub.effectiveType, saveData: stub.saveData }),
      deviceMemory: stub.deviceMemory ?? undefined,
    }
    for (const [name, value] of Object.entries(hints)) {
      Object.defineProperty(navigator, name, { get: () => value, configurable: true })
    }
    const real = window.requestAnimationFrame.bind(window)
    const realCancel = window.cancelAnimationFrame.bind(window)
    let fake = 0
    let nextId = 1
    let scheduled = 0
    const pending = new Map<number, FrameRequestCallback>()
    const flush = (): void => {
      scheduled = 0
      fake += stub.frameGapMs
      const batch = [...pending.values()]
      pending.clear()
      for (const callback of batch) callback(fake)
    }
    window.requestAnimationFrame = (callback) => {
      const id = nextId
      nextId += 1
      pending.set(id, callback)
      if (scheduled === 0) scheduled = real(flush)
      return id
    }
    window.cancelAnimationFrame = (id) => {
      pending.delete(id)
      if (pending.size === 0 && scheduled !== 0) {
        realCancel(scheduled)
        scheduled = 0
      }
    }
  }, device)
}

/** Opens the dialog and reads the status line, which is a sentence for the level and a sentence for why. Closes the dialog again. */
export async function statusOf(page: Page): Promise<string> {
  await openMotion(page)
  const text = (await motionDialog(page).getByRole('status').textContent()) ?? ''
  await closeMotion(page)
  return text
}
