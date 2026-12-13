// e2e/support/keyboard.ts
// The keyboard helpers of the `accessibility` suite. The only keys they press are Tab, Shift+Tab, Enter, Space, the arrow
// keys and typing. Each suite keeps its own small helpers, and these are shared by this suite only.
import { name } from '../../app.config.ts'
import { expect } from '../privacy-guard.ts'
import type { Page } from '../privacy-guard.ts'

export type Stop = { name: string; ring: boolean }

const isWebkit = (page: Page): boolean => page.context().browser()?.browserType().name() === 'webkit'

/** Tab, or Alt+Tab in WebKit, where plain Tab moves between form fields only. */
export const pressTab = (page: Page): Promise<void> => page.keyboard.press(isWebkit(page) ? 'Alt+Tab' : 'Tab')
/** Shift+Tab, or Alt+Shift+Tab in WebKit. */
export const pressBack = (page: Page): Promise<void> =>
  page.keyboard.press(isWebkit(page) ? 'Alt+Shift+Tab' : 'Shift+Tab')

type Read = Stop & { group: string | null; body: boolean; radio: boolean; same: boolean; last: boolean }

/** Reads the focused element. `name` is the text of the first label of an input, select or textarea (the visible label,
 *  so a money box is still `Amount in dollars`), and for any other element its aria-label, else its trimmed text. */
async function read(page: Page): Promise<Read> {
  return page.evaluate(() => {
    const active = document.activeElement
    const previous: unknown = Reflect.get(window, '__a11yLast')
    Reflect.set(window, '__a11yLast', active)
    if (active === null || active === document.body) {
      return {
        name: 'body',
        ring: false,
        group: null,
        body: true,
        radio: false,
        same: previous === active,
        last: false,
      }
    }
    let label = ''
    if (
      active instanceof HTMLInputElement ||
      active instanceof HTMLSelectElement ||
      active instanceof HTMLTextAreaElement
    ) {
      label = (active.labels?.[0]?.textContent ?? '').trim()
    }
    if (label === '') {
      const by = active.getAttribute('aria-labelledby')
      if (by !== null) {
        const ids = active.getAttribute('aria-haspopup') === 'dialog' ? [by.split(/\s+/)[0] ?? ''] : by.split(/\s+/)
        label = ids
          .map((id) => document.getElementById(id)?.textContent ?? '')
          .join(' ')
          .trim()
      }
    }
    if (label === '') label = active.getAttribute('aria-label') ?? (active.textContent ?? '').trim()
    const browser = window
    const hasRing = (el: Element | null | undefined): boolean => {
      if (!(el instanceof Element)) return false
      const s = browser.getComputedStyle(el)
      return s.outlineStyle === 'solid' && s.outlineWidth === '3px' && s.outlineColor === 'rgb(29, 78, 216)'
    }
    const style = getComputedStyle(active)
    const ring =
      hasRing(active) ||
      (active instanceof HTMLInputElement &&
        style.opacity === '0' &&
        (hasRing(active.parentElement) ||
          [...(active.parentElement?.children ?? [])].some((child) => hasRing(child)))) ||
      (active instanceof HTMLInputElement && hasRing(active.parentElement))
    const legend = active.closest('fieldset')?.querySelector(':scope > legend')
    // The last stop of the page, where a walk ends: Wren's dock when it is drawn (ticket 58; below 40em it is not drawn and Ask Wren
    // is in the top bar, ticket 61, stage 3a), else the foot's last link or button.
    const footControls = [...document.querySelectorAll('footer a[href], footer button, [data-wren="dock"]')].filter(
      (control) => control.getClientRects().length > 0,
    )
    return {
      last: footControls.length > 0 && footControls[footControls.length - 1] === active,
      name: label,
      ring,
      group: legend === null || legend === undefined ? null : (legend.textContent ?? '').trim(),
      body: false,
      radio: active instanceof HTMLInputElement && active.type === 'radio',
      same: previous === active,
    }
  })
}

export async function stopOf(page: Page): Promise<Stop> {
  const { name: stopName, ring } = await read(page)
  return { name: stopName, ring }
}

/** Presses Tab until the focused control's name equals `name` (any name when `name` is null) and, when `group` is set,
 *  its nearest fieldset legend equals `group`. It presses Tab first, so it never matches the control that already has
 *  focus. It returns the stops it passed, the last one included, and fails the test when a stop has no ring or when
 *  `max` presses pass without a match. It never presses Shift+Tab. */
export async function tabTo(
  page: Page,
  target: string | RegExp | null,
  options: { group?: string; max?: number } = {},
): Promise<Stop[]> {
  const stops: Stop[] = []
  const max = options.max ?? 90
  for (let press = 0; press < max; press += 1) {
    await pressTab(page)
    const stop = await read(page)
    stops.push({ name: stop.name, ring: stop.ring })
    expect(stop.ring, `the stop '${stop.name}' shows no focus ring`).toBe(true)
    if (target !== null) {
      const matched = typeof target === 'string' ? stop.name === target : target.test(stop.name)
      if (!matched) continue
    }
    if (options.group !== undefined && stop.group !== options.group) continue
    return stops
  }
  throw new Error(
    `Tab never reached '${String(target ?? 'a control')}'${options.group === undefined ? '' : ` in '${options.group}'`}`,
  )
}

/** Chooses one radio of a group with the keyboard: the group's landing radio, ArrowDown to the option, then Space. When a
 *  screen has already moved focus to a radio of the group, it starts there and presses no Tab. */
export async function chooseRadio(page: Page, group: string, option: string): Promise<void> {
  const here = await read(page)
  if (!(here.radio && here.group === group)) await tabTo(page, null, { group })
  const seen: string[] = []
  // ArrowDown wraps from the last radio to the first in Chromium. WebKit stops at the last one, so when ArrowDown leaves
  // focus where it was, the walk goes up from there.
  let key = 'ArrowDown'
  for (let press = 0; press <= 12; press += 1) {
    const now = await read(page)
    if (now.name === option) break
    if (press > 0 && now.same && key === 'ArrowDown') key = 'ArrowUp'
    seen.push(now.name)
    if (press === 12) throw new Error(`${key} never reached '${option}' in '${group}', it passed ${seen.join(' | ')}`)
    await page.keyboard.press(key)
  }
  await page.keyboard.press('Space')
  await expect(page.locator(':focus')).toBeChecked()
}

/** Reaches the control by Tab and types into it. Handles CustomSelect (ARIA combobox typeahead + Enter),
 *  CustomCalendarPicker (Enter -> Type a date instead -> ISO date -> Use date), native select, and text inputs. */
export async function typeAt(page: Page, label: string, text: string): Promise<void> {
  await tabTo(page, label)
  const kind = await page.evaluate(() => {
    const active = document.activeElement
    if (active === null) return 'text'
    if (active.getAttribute('role') === 'combobox') return 'combobox'
    if (active.getAttribute('aria-haspopup') === 'dialog') return 'calendar'
    if (active instanceof HTMLSelectElement) return 'select'
    return 'text'
  })
  if (kind === 'combobox') {
    await page.keyboard.type(text)
    await page.keyboard.press('Enter')
    return
  }
  if (kind === 'calendar') {
    const iso = /^(\d{2})\/(\d{2})\/(\d{4})$/.test(text)
      ? `${text.slice(6, 10)}-${text.slice(0, 2)}-${text.slice(3, 5)}`
      : text
    await page.keyboard.press('Enter')
    await tabTo(page, 'Type a date instead')
    await page.keyboard.press('Enter')
    await tabTo(page, 'Date (YYYY-MM-DD)')
    await page.keyboard.type(iso)
    await tabTo(page, 'Use date')
    await page.keyboard.press('Enter')
    return
  }
  await page.keyboard.type(text)
  if (kind !== 'select') return
  const chosen = await page.evaluate((wanted) => {
    const active = document.activeElement
    if (!(active instanceof HTMLSelectElement)) return { list: false, ok: true, index: -1 }
    const target = [...active.options].findIndex((option) => (option.textContent ?? '').startsWith(wanted))
    return { list: true, ok: target === active.selectedIndex, index: target }
  }, text)
  if (!chosen.list || chosen.ok) return
  if (isWebkit(page) && chosen.index >= 0) await page.locator(':focus').selectOption({ index: chosen.index })
  else throw new Error(`typing '${text}' did not choose its option in '${label}'`)
}

/** Presses Enter on the focused control. The new screen's level 1 heading takes focus and the title is set. */
export async function enterTo(page: Page, heading: string, title: string): Promise<void> {
  await page.keyboard.press('Enter')
  const level1 = page.getByRole('heading', { level: 1, name: heading })
  await expect(level1).toBeFocused()
  await expect(page).toHaveTitle(`${title} - ${name}`)
}

/** Focuses the main heading, then presses Tab until the focused element is the last stop of the page (Wren's dock, or the
 *  foot's last link or button where there is no dock) or is body, or 150 presses pass. A press that leaves focus on the same element (the parts of a date box) is not a stop.
 *  With `from: 'top'` it starts instead from a click on the top left corner of the page, the bar's empty edge, so the
 *  walk passes the tabs before the screen. */
export async function walkStops(page: Page, options: { from?: 'heading' | 'top' } = {}): Promise<Stop[]> {
  if (options.from === 'top') await page.mouse.click(1, 1)
  else await page.locator('main h1, h1[data-help="screen-heading"]').first().focus()
  await read(page)
  const stops: Stop[] = []
  for (let press = 0; press < 150; press += 1) {
    await pressTab(page)
    const stop = await read(page)
    if (stop.body) break
    if (!stop.same) stops.push({ name: stop.name, ring: stop.ring })
    if (stop.last && !stop.same) break
  }
  return stops
}

/** The names, in document order, of every visible, enabled link, button, field and summary a person can reach with Tab,
 *  each radio group once (its checked radio, or its first). By default it lists the stops after the main heading, where
 *  `walkStops` starts; with `from: 'top'` it lists every stop of the page, the tabs first. */
export async function domStops(page: Page, options: { from?: 'heading' | 'top' } = {}): Promise<string[]> {
  return page.evaluate((from) => {
    const selector = 'a[href], button, input, select, textarea, summary, [tabindex]'
    const names: string[] = []
    const groups = new Set<string>()
    const heading = from === 'top' ? null : document.querySelector('main h1, h1[data-help="screen-heading"]')
    for (const element of document.querySelectorAll(selector)) {
      if (heading !== null && (heading.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) === 0) {
        continue
      }
      if (element.getAttribute('tabindex') === '-1') continue
      // A shut fold's contents are out of the Tab order, though Chromium still gives them boxes. Its summary is not.
      const shut = element.closest('details:not([open])')
      if (shut !== null && element.closest('summary')?.parentElement !== shut) continue
      if (element.getClientRects().length === 0 || getComputedStyle(element).visibility === 'hidden') continue
      if (
        (element instanceof HTMLInputElement ||
          element instanceof HTMLButtonElement ||
          element instanceof HTMLSelectElement ||
          element instanceof HTMLTextAreaElement) &&
        element.disabled
      ) {
        continue
      }
      if (element instanceof HTMLInputElement && element.type === 'hidden') continue
      if (element instanceof HTMLInputElement && element.type === 'radio') {
        if (groups.has(element.name)) continue
        const checked = [...document.querySelectorAll('input[type="radio"]')].find(
          (other) => other instanceof HTMLInputElement && other.name === element.name && other.checked,
        )
        if (checked !== undefined && checked !== element) continue
        groups.add(element.name)
      }
      let label = ''
      if (
        element instanceof HTMLInputElement ||
        element instanceof HTMLSelectElement ||
        element instanceof HTMLTextAreaElement
      ) {
        label = (element.labels?.[0]?.textContent ?? '').trim()
      }
      if (label === '') {
        const by = element.getAttribute('aria-labelledby')
        if (by !== null) {
          const ids = element.getAttribute('aria-haspopup') === 'dialog' ? [by.split(/\s+/)[0] ?? ''] : by.split(/\s+/)
          label = ids
            .map((id) => document.getElementById(id)?.textContent ?? '')
            .join(' ')
            .trim()
        }
      }
      if (label === '') label = element.getAttribute('aria-label') ?? (element.textContent ?? '').trim()
      names.push(label)
    }
    return names
  }, options.from ?? 'heading')
}
