// src/ui/styles/guided-breakpoint.test.ts
// Desktop layout breakpoints stay in em units so 200 percent text returns to the narrow layout.
import { describe, expect, test } from 'vite-plus/test'
import paperPageCss from '../guide/paper-page.module.css?raw'
import fieldErrorCss from '../parts/field-error.module.css?raw'
import moneyCss from '../parts/money-field.module.css?raw'
import statusCss from '../parts/status-choice.module.css?raw'
import foodHelpCss from '../screens/money/food-help.module.css?raw'
import moneyPictureCss from '../screens/money/money.module.css?raw'
import startCss from '../screens/start/start.module.css?raw'
import appChromeCss from '../shell/app-chrome.module.css?raw'
import baseCss from './base.css?raw'

const SHEETS: Record<string, string> = {
  'status-choice.module.css': statusCss,
  'money-field.module.css': moneyCss,
  'field-error.module.css': fieldErrorCss,
  'app-chrome.module.css': appChromeCss,
  'paper-page.module.css': paperPageCss,
  'start.module.css': startCss,
  'base.css': baseCss,
}

/** The condition of every @media rule that names a width. */
function widthQueries(text: string): string[] {
  return [...text.matchAll(/@media([^{]*)\{/g)]
    .map((match) => (match[1] ?? '').trim())
    .filter((condition) => /width/.test(condition))
}

describe('responsive breakpoints stay in em units', () => {
  test('GL13 every width query in shell and base stylesheets is min-width 64em or max-width 40em', () => {
    const found = Object.entries(SHEETS).flatMap(([file, text]) =>
      widthQueries(text).map((condition) => ({ file, condition })),
    )
    expect(found.length).toBeGreaterThan(5)
    const phoneTweaks = ['app-chrome.module.css', 'paper-page.module.css']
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
  test('GL14 no stylesheet names a pixel width in a media query', () => {
    for (const [file, text] of Object.entries(SHEETS)) {
      for (const match of text.matchAll(/@media[^{]*\{/g)) {
        expect(match[0], file).not.toMatch(/\d\s*px/)
      }
    }
  })
  test('GL15 the money picture keeps its responsive breakpoints in em units', () => {
    const sheets: Record<string, string> = {
      'money.module.css': moneyPictureCss,
      'food-help.module.css': foodHelpCss,
    }
    const found = Object.entries(sheets).flatMap(([file, text]) =>
      widthQueries(text).map((condition) => ({ file, condition })),
    )
    expect(found.length).toBeGreaterThan(2)
    for (const { file, condition } of found) {
      expect(condition, file).toMatch(/^(screen and )?\((min-width: 64em|max-width: (49\.375|40|24\.25|20\.75)em)\)$/)
    }
    for (const [file, text] of Object.entries(sheets)) {
      for (const match of text.matchAll(/@media[^{]*\{/g)) expect(match[0], file).not.toMatch(/\d\s*px/)
    }
  })
})
