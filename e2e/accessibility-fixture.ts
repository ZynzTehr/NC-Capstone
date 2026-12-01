// e2e/accessibility-fixture.ts
// `test` extends the guarded `test` that `./privacy-guard.ts` exports, so a suite imports one `test`
// and runs under both. `expect` is the guard's `expect`, exported again. This file does not import
// `@playwright/test`.
import { AxeBuilder } from '@axe-core/playwright'
import { SCREEN_IDS } from '../src/ui/shell/screen-ids.ts'
import { expect, test as guarded } from './privacy-guard.ts'

export type A11y = {
  /** label is '<screen id>/<state>', for example 'start/empty'. */
  check(label: string): Promise<void>
  notApplicable(reason: string): void
}

/** The closed list of screen ids, read from the shell, with the two screens that are not in it. */
const SCREENS: string[] = [...SCREEN_IDS, 'error-screen', 'fallback']
/** The States section of DESIGN.md. */
const STATES = [
  'empty',
  'filled',
  'partial',
  'unresolved',
  'error',
  'fictional',
  'stale',
  'withdrawn',
  'after-print',
  'outside-link',
]
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

const CONDITIONS = [
  { width: 320, height: 640, text200: false },
  { width: 1280, height: 800, text200: false },
  { width: 640, height: 800, text200: true },
]

function labelProblem(label: string): string | null {
  const [screen, state, ...rest] = label.split('/')
  if (rest.length > 0 || screen === undefined || state === undefined) return `label '${label}' is not <screen>/<state>`
  if (!SCREENS.includes(screen)) return `label '${label}' names a screen that is not in the closed list`
  if (!STATES.includes(state)) return `label '${label}' names a state that is not in the closed list`
  return null
}

/** The message of each test that ended with no call to check or notApplicable. Read by a self-test. */
export const missingCallFailures: string[] = []

export const test = guarded.extend<{ a11y: A11y }>({
  a11y: [
    async ({ page }, use, testInfo) => {
      let calls = 0

      const measure = () =>
        page.evaluate(() => {
          const selector =
            'a[href], button, input, select, textarea, summary, [role="button"], [tabindex]:not([tabindex="-1"])'
          const small: string[] = []
          for (const element of document.querySelectorAll(selector)) {
            if (element.getClientRects().length === 0 || getComputedStyle(element).visibility === 'hidden') continue
            let box: Element = element
            if (element instanceof HTMLInputElement && (element.type === 'radio' || element.type === 'checkbox')) {
              box = element.labels?.[0] ?? element
            }
            const rect = box.getBoundingClientRect()
            if (rect.width < 44 || rect.height < 44) {
              small.push(
                `${element.tagName.toLowerCase()} '${(element.textContent ?? '').trim().slice(0, 30)}' ${Math.round(rect.width)}x${Math.round(rect.height)}`,
              )
            }
          }
          return {
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            small,
            headings: document.querySelectorAll('h1').length,
          }
        })

      const run = async (label: string): Promise<string[]> => {
        const found: string[] = []
        const axe = await new AxeBuilder({ page }).withTags(TAGS).analyze()
        for (const violation of axe.violations) {
          found.push(`axe ${violation.id}: ${violation.nodes.length} node(s), ${violation.help}`)
        }
        const measured = await measure()
        if (measured.overflow > 0) found.push(`sideways scroll of ${measured.overflow}px`)
        for (const item of measured.small) found.push(`control under 44 by 44: ${item}`)
        if (measured.headings !== 1) found.push(`${measured.headings} level 1 headings, not 1`)
        return found.map((entry) => `${label}: ${entry}`)
      }

      const a11y: A11y = {
        check: async (label) => {
          calls += 1
          testInfo.annotations.push({ type: 'a11y', description: label })
          const bad = labelProblem(label)
          if (bad !== null) throw new Error(bad)
          const viewport = page.viewportSize()
          const font = await page.evaluate(() => document.documentElement.style.fontSize)
          const problems: string[] = []
          try {
            for (const condition of CONDITIONS) {
              await page.setViewportSize({ width: condition.width, height: condition.height })
              if (condition.text200) await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
              const where = `${condition.width}x${condition.height}${condition.text200 ? ' at 200% text' : ''}`
              problems.push(...(await run(`${label} at ${where}`)))
              await page.evaluate((size) => (document.documentElement.style.fontSize = size), font)
            }
          } finally {
            await page.evaluate((size) => (document.documentElement.style.fontSize = size), font)
            if (viewport !== null) await page.setViewportSize(viewport)
          }
          if (problems.length > 0) throw new Error(`accessibility check failed:\n${problems.join('\n')}`)
        },
        notApplicable: (reason) => {
          calls += 1
          testInfo.annotations.push({ type: 'a11y-not-applicable', description: reason })
        },
      }

      await use(a11y)
      if (calls === 0 && testInfo.status === 'passed') {
        const message = 'this test called neither a11y.check nor a11y.notApplicable'
        missingCallFailures.push(message)
        throw new Error(message)
      }
    },
    { auto: true },
  ],
})
export { expect }
