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
  test('QO14 hover and pressed are the same Rule fill, and an answered option stays Action', () => {
    expect(rowCss).toMatch(/\.option:hover\s*{\s*background: var\(--rule\);/)
    expect(rowCss).toMatch(/\.option:active\s*{\s*background: var\(--rule\);/)
    expect(rowCss).toMatch(
      /\.answered,\s*\.answered:active\s*{\s*background: var\(--action\);\s*color: var\(--on-action\);/,
    )
    expect(rowCss).toMatch(/\.answered:hover\s*{\s*background: var\(--action\);/)
    expect(rowCss).toContain('@media (hover: hover)')
    expect(tokensCss).toContain('--rule: #cbd3cc')
  })
  test('no motion and no shadow', () => {
    for (const word of ['transition', 'animation', '@keyframes', 'box-shadow']) expect(rowCss).not.toContain(word)
  })
})
