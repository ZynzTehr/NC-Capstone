// e2e/accessibility-fixture.ts
// `test` extends the guarded `test` that `./privacy-guard.ts` exports, so a suite imports one `test`
// and runs under both. `expect` is the guard's `expect`, exported again. This file does not import
// `@playwright/test`.
import { appendFileSync, mkdirSync } from 'node:fs'
import { AxeBuilder } from '@axe-core/playwright'
import { expect, test as guarded } from './privacy-guard.ts'
import { SCREENS, STATES } from './support/a11y-table.ts'

export type A11y = {
  /** label is '<screen id>/<state>', for example 'start/empty'. With `textSpacing` a fourth condition runs. */
  check(label: string, options?: { textSpacing?: boolean }): Promise<void>
  notApplicable(reason: string): void
}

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
  if (!(STATES as readonly string[]).includes(state))
    return `label '${label}' names a state that is not in the closed list`
  return null
}

const CONTROL_ROLES = ['button', 'textbox', 'checkbox', 'radio', 'combobox']
const GROUP_ROLES = ['group', 'radiogroup', 'region', 'dialog']
const SNAPSHOT_LINE = /^(\s*)- (\w+)(?: "((?:[^"\\]|\\.)*)")?/

/** Two controls with the same role, name and group path, read from the browser's own names. Links are left out. */
export function duplicateNames(snapshot: string): string[] {
  const stack: { indent: number; role: string; name: string }[] = []
  const seen = new Map<string, number>()
  for (const line of snapshot.split('\n')) {
    const match = SNAPSHOT_LINE.exec(line)
    if (match === null) continue
    const indent = match[1]?.length ?? 0
    const role = match[2] ?? ''
    const name = (match[3] ?? '').replaceAll('\\"', '"')
    while (stack.length > 0 && (stack.at(-1)?.indent ?? 0) >= indent) stack.pop()
    if (CONTROL_ROLES.includes(role)) {
      const path = stack
        .filter((entry) => GROUP_ROLES.includes(entry.role) && entry.name !== '')
        .map((entry) => entry.name)
        .join(' > ')
      const key = `${role}\u0000${name}\u0000${path}`
      seen.set(key, (seen.get(key) ?? 0) + 1)
    }
    stack.push({ indent, role, name })
  }
  return [...seen.entries()]
    .filter(([, count]) => count > 1)
    .map(([key]) => {
      const [role, name, path] = key.split('\u0000')
      return `duplicate name: ${role} '${name}' in '${path}'`
    })
}

const TEXT_SPACING_CSS =
  '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important } p { margin-bottom: 2em !important }'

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
          const shown = new Set(
            [...document.querySelectorAll('*')].filter(
              (element) => element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden',
            ),
          )
          const small: string[] = []
          for (const element of document.querySelectorAll(selector)) {
            if (!shown.has(element)) continue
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

          const clipped: string[] = []
          const fixed: string[] = []
          const assertive: string[] = []
          for (const element of document.querySelectorAll('*')) {
            if (element.getAttribute('role') === 'alert' || element.getAttribute('aria-live') === 'assertive') {
              assertive.push(element.tagName.toLowerCase())
            }
            if (!shown.has(element)) continue
            const style = getComputedStyle(element)
            if ((style.position === 'fixed' || style.position === 'sticky') && !element.matches('dialog[open]')) {
              // One exception (ticket 55, ruling 1): the marked side column may be sticky from 64em, while it is no
              // taller than the window and no control outside it lies under it. Fixed stays banned everywhere.
              const rootPx = Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
              const side = element.getBoundingClientRect()
              const covers = [...document.querySelectorAll(selector)].some((control) => {
                if (element.contains(control) || !shown.has(control)) return false
                const box = control.getBoundingClientRect()
                return box.left < side.right && box.right > side.left && box.top < side.bottom && box.bottom > side.top
              })
              const allowed =
                style.position === 'sticky' &&
                element.matches('[data-side-column]') &&
                document.documentElement.clientWidth >= 64 * rootPx &&
                side.height <= document.documentElement.clientHeight &&
                !covers
              if (!allowed) fixed.push(element.tagName.toLowerCase())
            }
            const tag = element.tagName.toLowerCase()
            const text = (element.textContent ?? '').trim()
            if (text === '' || tag === 'input' || tag === 'select' || tag === 'textarea') continue
            if (!['hidden', 'clip'].includes(style.overflowX) && !['hidden', 'clip'].includes(style.overflowY)) continue
            if (style.clipPath !== 'none') continue
            // Text cut short with an ellipsis loses nothing when the control's own name carries all of it. A control's
            // name is its aria-label, or its text outside aria-hidden.
            if (style.textOverflow === 'ellipsis') {
              const control = element.closest('button, [aria-label]')
              let named = control?.getAttribute('aria-label') ?? ''
              if (control !== null && named === '') {
                const walker = document.createTreeWalker(control, NodeFilter.SHOW_TEXT, {
                  acceptNode: (node) =>
                    node.parentElement?.closest('[aria-hidden="true"]') == null
                      ? NodeFilter.FILTER_ACCEPT
                      : NodeFilter.FILTER_REJECT,
                })
                while (walker.nextNode()) named += ` ${walker.currentNode.textContent ?? ''}`
              }
              if (named.replaceAll(/\s+/g, ' ').includes(text.replaceAll(/\s+/g, ' '))) continue
            }
            if (element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 1) {
              clipped.push(`${tag} '${text.slice(0, 30)}'`)
            }
          }

          const names: string[] = []
          for (const element of document.querySelectorAll('[aria-label]')) {
            if (!shown.has(element)) continue
            let visible = ''
            if (element instanceof HTMLButtonElement) visible = element.textContent ?? ''
            else if (
              element instanceof HTMLInputElement ||
              element instanceof HTMLSelectElement ||
              element instanceof HTMLTextAreaElement
            ) {
              visible = element.labels?.[0]?.textContent ?? ''
            }
            const label = element.getAttribute('aria-label') ?? ''
            const visibleWords = visible.toLowerCase().replaceAll(/\s+/g, ' ').trim()
            const labelWords = label.toLowerCase().replaceAll(/\s+/g, ' ').trim()
            if (visibleWords !== '' && !labelWords.includes(visibleWords)) {
              names.push(`${element.tagName.toLowerCase()} '${visible.trim()}' named '${label}'`)
            }
          }

          const untied: string[] = []
          for (const error of document.querySelectorAll('p[id$="-error"]')) {
            if ((error.textContent ?? '').trim() === '') continue
            const owner = document.getElementById(error.id.slice(0, -'-error'.length))
            const listed = (element: Element): boolean =>
              (element.getAttribute('aria-describedby') ?? '').split(/\s+/).includes(error.id)
            let tied = owner !== null
            if (owner instanceof HTMLFieldSetElement) {
              for (const input of owner.querySelectorAll('input')) if (!listed(input)) tied = false
            } else if (owner !== null && !listed(owner)) tied = false
            if (owner !== null && owner.parentElement !== error.parentElement && !owner.contains(error)) tied = false
            if (!tied) untied.push(error.id)
          }

          return {
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            small,
            headings: document.querySelectorAll('h1').length,
            clipped,
            fixed,
            assertive,
            names,
            untied,
          }
        })

      /** `spacing` runs only the four checks that the text spacing of WCAG 1.4.12 can change. */
      const run = async (label: string, spacing: boolean): Promise<string[]> => {
        const found: string[] = []
        const axe = await new AxeBuilder({ page }).withTags(TAGS).analyze()
        for (const violation of axe.violations) {
          found.push(`axe ${violation.id}: ${violation.nodes.length} node(s), ${violation.help}`)
        }
        const measured = await measure()
        if (measured.overflow > 0) found.push(`sideways scroll of ${measured.overflow}px`)
        for (const item of measured.small) found.push(`control under 44 by 44: ${item}`)
        for (const item of measured.clipped) found.push(`clipped text: ${item}`)
        if (!spacing) {
          if (measured.headings !== 1) found.push(`${measured.headings} level 1 headings, not 1`)
          for (const item of measured.names) found.push(`name does not contain its visible text: ${item}`)
          for (const id of measured.untied) found.push(`error not tied to its field: ${id}`)
          for (const tag of measured.fixed) found.push(`fixed or sticky element: ${tag}`)
          for (const tag of measured.assertive) found.push(`assertive live region: ${tag}`)
        }
        return found.map((entry) => `${label}: ${entry}`)
      }

      const a11y: A11y = {
        check: async (label, options) => {
          calls += 1
          testInfo.annotations.push({ type: 'a11y', description: label })
          const bad = labelProblem(label)
          if (bad !== null) throw new Error(bad)
          const viewport = page.viewportSize()
          const font = await page.evaluate(() => document.documentElement.style.fontSize)
          const problems: string[] = []
          for (const line of duplicateNames(await page.locator('body').ariaSnapshot()))
            problems.push(`${label}: ${line}`)
          try {
            for (const condition of CONDITIONS) {
              await page.setViewportSize({ width: condition.width, height: condition.height })
              if (condition.text200) await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
              const where = `${condition.width}x${condition.height}${condition.text200 ? ' at 200% text' : ''}`
              problems.push(...(await run(`${label} at ${where}`, false)))
              await page.evaluate((size) => (document.documentElement.style.fontSize = size), font)
            }
            if (options?.textSpacing === true) {
              await page.setViewportSize({ width: 360, height: 740 })
              await page.evaluate((css) => {
                const sheet = new CSSStyleSheet()
                sheet.replaceSync(css)
                document.adoptedStyleSheets = [sheet]
              }, TEXT_SPACING_CSS)
              problems.push(...(await run(`${label} at 360x740 with text spacing`, true)))
            }
          } finally {
            await page.evaluate(() => {
              document.adoptedStyleSheets = []
            })
            await page.evaluate((size) => (document.documentElement.style.fontSize = size), font)
            if (viewport !== null) await page.setViewportSize(viewport)
          }
          if (problems.length > 0) throw new Error(`accessibility check failed:\n${problems.join('\n')}`)
          mkdirSync('artifacts', { recursive: true })
          appendFileSync(`artifacts/a11y-visited-${testInfo.project.name}.txt`, `${label}\n`)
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
