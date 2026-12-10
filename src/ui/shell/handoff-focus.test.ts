// Unit suite handoff-focus: rows HF1 to HF4 (ticket 59 follow-up), the focus that follows the opening page's handoff.
import { describe, expect, test } from 'vite-plus/test'
import { focusAfterHandoff, focusVisibleSupported, QUIET_ATTRIBUTE, type Quietable } from './handoff-focus'

type Calls = { focus: (FocusOptions | undefined)[]; attributes: string[]; blur: (() => void)[] }
const fake = (): { element: Quietable; calls: Calls } => {
  const calls: Calls = { focus: [], attributes: [], blur: [] }
  const element: Quietable = {
    focus: (options) => void calls.focus.push(options),
    setAttribute: (name) => void calls.attributes.push(name),
    removeAttribute: (name) => void calls.attributes.splice(calls.attributes.indexOf(name), 1),
    addEventListener: (_type, listener) => void calls.blur.push(listener),
  }
  return { element, calls }
}

describe('the handoff focus', () => {
  test('HF1 by the keyboard focus is plain, so the browser draws its ring', () => {
    for (const supported of [true, false]) {
      const { element, calls } = fake()
      focusAfterHandoff(element, 'keyboard', supported)
      expect(calls.focus).toEqual([undefined])
      expect(calls.attributes).toEqual([])
    }
  })

  test('HF2 by a scroll or a pointer focus is asked to show no ring where the browser has the option', () => {
    const { element, calls } = fake()
    focusAfterHandoff(element, 'pointer', true)
    expect(calls.focus).toEqual([{ focusVisible: false }])
    expect(calls.attributes).toEqual([])
  })

  test('HF3 where the browser has no such option the one element is marked for this handoff and unmarked when it loses focus', () => {
    const { element, calls } = fake()
    focusAfterHandoff(element, 'pointer', false)
    expect(calls.focus).toEqual([undefined])
    expect(calls.attributes).toEqual([QUIET_ATTRIBUTE])
    calls.blur[0]?.()
    expect(calls.attributes).toEqual([])
  })

  test('HF4 the probe tells a browser that reads the option from one that ignores it', () => {
    expect(
      focusVisibleSupported({
        focus: (options) =>
          void (options !== undefined && 'focusVisible' in options ? options.focusVisible : undefined),
      }),
    ).toBe(true)
    expect(focusVisibleSupported({ focus: () => undefined })).toBe(false)
  })
})
