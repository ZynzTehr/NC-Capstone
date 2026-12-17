// src/app/guided-breakpoint.test.ts
// Desktop layout breakpoints stay in em units so 200 percent text returns to the narrow layout.
import { describe, expect, test } from 'vite-plus/test'
import paperPageCss from '../design/layout/paper-page.module.css?raw'
import fieldErrorCss from '../design/primitives/field-error.module.css?raw'
import moneyCss from '../design/primitives/money-field.module.css?raw'
import statusCss from '../design/primitives/status-choice.module.css?raw'
import comingUpCss from '../features/spending-plan/coming-up.module.css?raw'
import dailyPlanCss from '../features/spending-plan/daily-plan.module.css?raw'
import dayCalendarCss from '../features/spending-plan/day-calendar.module.css?raw'
import dayListCss from '../features/spending-plan/day-list.module.css?raw'
import dayReceiptCss from '../features/spending-plan/day-receipt.module.css?raw'
import foodHelpCss from '../features/spending-plan/food-help.module.css?raw'
import moneyHeroCss from '../features/spending-plan/money-hero.module.css?raw'
import moneyRibbonCss from '../features/spending-plan/money-ribbon.module.css?raw'
import moneyPictureCss from '../features/spending-plan/money.module.css?raw'
import startTopicsCss from '../features/cover/start-topics.module.css?raw'
import startCss from '../features/cover/start.module.css?raw'
import appChromeCss from './app-chrome.module.css?raw'
import baseCss from '../design/styles/base.css?raw'

const SHEETS: Record<string, string> = {
  'status-choice.module.css': statusCss,
  'money-field.module.css': moneyCss,
  'field-error.module.css': fieldErrorCss,
  'app-chrome.module.css': appChromeCss,
  'paper-page.module.css': paperPageCss,
  'start.module.css': startCss,
  'start-topics.module.css': startTopicsCss,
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
      if (file === 'start.module.css' || file === 'start-topics.module.css') {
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
      'money-hero.module.css': moneyHeroCss,
      'coming-up.module.css': comingUpCss,
      'money-ribbon.module.css': moneyRibbonCss,
      'daily-plan.module.css': dailyPlanCss,
      'day-calendar.module.css': dayCalendarCss,
      'day-list.module.css': dayListCss,
      'day-receipt.module.css': dayReceiptCss,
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
