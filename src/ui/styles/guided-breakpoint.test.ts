// src/ui/styles/guided-breakpoint.test.ts
// Ticket 48: the desktop layout of the guided start begins at one width, 64em, and no stylesheet that draws it sets a pixel
// breakpoint. A media query in em follows the browser's own text size, so 200 percent text returns to the narrow layout.
// A page cannot test that by setting the root font size, because that does not move a media query, so the rule is read
// here from the stylesheets instead.
import { describe, expect, test } from 'vite-plus/test'
import fieldErrorCss from '../parts/field-error.module.css?raw'
import moneyCss from '../parts/money-field.module.css?raw'
import optionCss from '../parts/option-row.module.css?raw'
import statusCss from '../parts/status-choice.module.css?raw'
import guidedCss from '../screens/guided/guided.module.css?raw'
import startCss from '../screens/start/start.module.css?raw'
import frameCss from '../shell/frame.module.css?raw'
import baseCss from './base.css?raw'
import calendarCss from '../screens/money/calendar.module.css?raw'
import dayPanelCss from '../screens/money/day-panel.module.css?raw'
import foodHelpCss from '../screens/money/food-help.module.css?raw'
import moneyPictureCss from '../screens/money/money.module.css?raw'
import trayCss from '../screens/money/tray.module.css?raw'

const SHEETS: Record<string, string> = {
  'guided.module.css': guidedCss,
  'option-row.module.css': optionCss,
  'status-choice.module.css': statusCss,
  'money-field.module.css': moneyCss,
  'field-error.module.css': fieldErrorCss,
  'frame.module.css': frameCss,
  'start.module.css': startCss,
  'base.css': baseCss,
}

/** The condition of every @media rule that names a width. */
function widthQueries(text: string): string[] {
  return [...text.matchAll(/@media([^{]*)\{/g)]
    .map((match) => (match[1] ?? '').trim())
    .filter((condition) => /width/.test(condition))
}

describe('the guided start breakpoint', () => {
  test('GL13 every width query in the stylesheets that draw the desktop layout is min-width 64em, or the phone tweaks of max-width 40em', () => {
    const found = Object.entries(SHEETS).flatMap(([file, text]) =>
      widthQueries(text).map((condition) => ({ file, condition })),
    )
    expect(found.length).toBeGreaterThan(5)
    // The desktop layout begins at 64em; frame keeps 40em phone tweaks; third-build cover switches its 53/47 split at 56.25em (900px) in em units.
    const phoneTweaks = ['frame.module.css']
    for (const { file, condition } of found) {
      if (file === 'start.module.css') {
        expect(condition, file).toMatch(/em\)/)
        expect(condition, file).not.toMatch(/px/)
        continue
      }
      const allowed = phoneTweaks.includes(file)
        ? /^(screen and )?\((min-width: 64em|max-width: 40em)\)$/
        : /^(screen and )?\(min-width: 64em\)$/
      expect(condition, file).toMatch(allowed)
    }
  })
  test('GL14 no stylesheet that draws it names a pixel width in a media query', () => {
    for (const [file, text] of Object.entries(SHEETS)) {
      for (const match of text.matchAll(/@media[^{]*\{/g)) {
        expect(match[0], file).not.toMatch(/\d\s*px/)
      }
    }
  })
  test('GL15 the money picture has the desktop layout from 64em, and its phone looks begin at 40em, 24.25em and 20.75em, all in em', () => {
    // Ticket 56, stage B: the calendar's phone cards (40em), its band across the page below 24.25em, where seven cards of
    // 44 pixels no longer fit inside a card with its edge, and the cards one pixel apart below 20.75em. The desktop layout
    // keeps its one breakpoint. A card that is narrow at a wider window is sized by its own width (a container query), not
    // by another window width.
    const sheets: Record<string, string> = {
      'money.module.css': moneyPictureCss,
      'calendar.module.css': calendarCss,
      'tray.module.css': trayCss,
      'day-panel.module.css': dayPanelCss,
      'food-help.module.css': foodHelpCss,
    }
    const found = Object.entries(sheets).flatMap(([file, text]) =>
      widthQueries(text).map((condition) => ({ file, condition })),
    )
    expect(found.length).toBeGreaterThan(5)
    for (const { file, condition } of found) {
      expect(condition, file).toMatch(/^(screen and )?\((min-width: 64em|max-width: (49\.375|40|24\.25|20\.75)em)\)$/)
    }
    for (const [file, text] of Object.entries(sheets)) {
      for (const match of text.matchAll(/@media[^{]*\{/g)) expect(match[0], file).not.toMatch(/\d\s*px/)
    }
  })
})
