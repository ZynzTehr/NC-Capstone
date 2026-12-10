// Unit suite code-panel-marks: PS-10 linear-time lookup on large unlisted pastes and textarea cap.
import { describe, expect, test } from 'vite-plus/test'
import { analyse } from '../../../packages/domain'
import { codePanelMarks, MAX_CODE_TEXT } from './code-panel-marks'

describe('PS-10 codePanelMarks linear scaling', () => {
  test('processes 15,000 unlisted words in under 50 ms', () => {
    const text = Array.from({ length: 15_000 }, (_, at) => `zzzz${at}`).join(' ')
    const analysis = analyse(text)
    expect(analysis.outcome.kind).toBe('unlisted')
    const marks = analysis.outcome.kind === 'unlisted' ? analysis.outcome.marks : []
    const t0 = performance.now()
    const { nearByStart, suggestions } = codePanelMarks(analysis.words, marks)
    for (const word of analysis.words) {
      nearByStart.get(word.start)
    }
    const elapsed = performance.now() - t0
    expect(suggestions).toEqual([])
    expect(nearByStart.size).toBe(15_000)
    expect(elapsed).toBeLessThan(50)
  })

  test('maps near suggestions for a few typos and exposes MAX_CODE_TEXT', () => {
    const analysis = analyse('abalonee')
    expect(analysis.outcome.kind).toBe('unlisted')
    const marks = analysis.outcome.kind === 'unlisted' ? analysis.outcome.marks : []
    const { nearByStart, suggestions } = codePanelMarks(analysis.words, marks)
    expect(suggestions.length).toBe(1)
    expect(suggestions[0]?.near).toContain('abalone')
    expect(nearByStart.get(0)).toEqual(suggestions[0]?.near)
    expect(MAX_CODE_TEXT).toBe(6000)
  })
})
