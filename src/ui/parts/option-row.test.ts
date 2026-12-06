// Unit suite option-row: the rows of ticket 44 that need no page. The rest of QO1 to QO14 (the buttons, the focus, the
// colours and the wrapping) are browser rows in e2e/guided-start.spec.ts.
import { describe, expect, test } from 'vite-plus/test'
import { nextOpen, optionButtonId, optionPanelId } from './option-row'
import rowCss from './option-row.module.css?raw'
import tokensCss from '../styles/tokens.css?raw'

describe('which option is open', () => {
  test('QO1 nothing is open at first and pressing Release card opens it', () => {
    expect(nextOpen(null, 'releaseCard')).toBe('releaseCard')
  })
  test('QO3 pressing Cash while Release card is open closes Release card and opens Cash', () => {
    expect(nextOpen('releaseCard', 'cash')).toBe('cash')
  })
  test('QO4 pressing the open option closes it', () => {
    expect(nextOpen('cash', 'cash')).toBeNull()
  })
  test('QO2 the ids that aria-controls and the panel share', () => {
    expect(optionButtonId('cash')).toBe('g:option:cash')
    expect(optionPanelId('cash')).toBe('g:panel:cash')
  })
})

describe('the colours of an option', () => {
  test('QO14 hover and pressed are the same Paper 2 fill, and an answered option stays green', () => {
    expect(rowCss).toMatch(/\.option:hover\s*{\s*background: var\(--paper-2\);/)
    expect(rowCss).toMatch(/\.option:active\s*{\s*background: var\(--paper-2\);/)
    expect(rowCss).toMatch(
      /\.answered,\s*\.answered:active\s*{\s*background: var\(--green\);\s*color: var\(--on-action\);/,
    )
    expect(rowCss).toMatch(/\.answered:hover\s*{\s*background: var\(--green\);/)
    expect(rowCss).toContain('@media (hover: hover)')
    expect(tokensCss).toContain('--paper-2: #ebe4d2')
    expect(tokensCss).toContain('--green: #1f6b4a')
  })
  test('an open option keeps its size: its 3 pixel border takes the extra width from the padding, at every width', () => {
    const open = [...rowCss.matchAll(/\.option\[aria-expanded='true'\]\s*{([^}]*)}/g)].map((match) => match[1] ?? '')
    expect(open).toHaveLength(2)
    expect(open[0]).toContain('border: 3px solid var(--ink);')
    for (const rule of open) expect(rule).toMatch(/padding: calc\(var\(--space-2\) - 3px \+ var\(--edge-card\)\)/)
    expect(rowCss).toContain('border: var(--edge-card) solid var(--control-edge);')
  })
})
