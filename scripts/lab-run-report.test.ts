// scripts/lab-run-report.test.ts
// Unit suite lab-run-report: rows J1 to J7 of ticket 12, read against the budgets updated on the owner's standing approval
// (685,000 bytes with gzip, 15 requests, largest contentful paint 3,500 ms on the lab profile). The pair rows of J3 pin each
// limit exactly: at the limit is over, one under passes.
import { describe, expect, test } from 'vite-plus/test'
import { BUDGETS, INTERACTIONS, judge, requestsClean, type RunResult } from './lab-run-report.ts'

const GOOD_REQUESTS: RunResult['requests'] = [
  { type: 'document', path: '/' },
  { type: 'script', path: '/assets/a.js' },
  { type: 'stylesheet', path: '/assets/a.css' },
  { type: 'image', path: '/landing/a.webp' },
  { type: 'font', path: '/landing/a.woff2' },
]

function run(over: Partial<RunResult> = {}): RunResult {
  return {
    lcpMs: 900,
    inpMs: 50,
    cls: 0.01,
    clsBeforeInput: 0.005,
    wireBytes: 300_000,
    requests: GOOD_REQUESTS,
    ...over,
  }
}

describe('the budgets', () => {
  test('the budgets match the recorded lab limits: 685,000 bytes, 15 requests, 3,500 ms; interaction and shift are unchanged', () => {
    expect(BUDGETS).toEqual({ firstLoadBytes: 685_000, requests: 15, lcpMs: 3500, inpMs: 200, cls: 0.1 })
  })
})

describe('judge', () => {
  test('J1 no runs throws', () => {
    expect(() => judge([])).toThrow('no runs')
  })

  test('J2 the worst value of the runs is judged, not the middle one', () => {
    const judged = judge([
      run({ lcpMs: 900, inpMs: 40, cls: 0.01, wireBytes: 300_000 }),
      run({ lcpMs: 910, inpMs: 41, cls: 0.011, wireBytes: 300_001 }),
      run({ lcpMs: 905, inpMs: 42, cls: 0.012, wireBytes: 300_002 }),
      run({ lcpMs: 2400, inpMs: 150, cls: 0.05, wireBytes: 310_000 }),
      run({ lcpMs: 920, inpMs: 43, cls: 0.013, wireBytes: 300_003 }),
    ])
    expect(judged.lcpMs).toBe(2400)
    expect(judged.inpMs).toBe(150)
    expect(judged.cls).toBe(0.05)
    expect(judged.wireBytes).toBe(310_000)
    expect(judged.overrun).toBe(false)
  })

  test('J3 each limit in turn: under it passes, at it is over; bytes at the limit pass and one more is over', () => {
    const verdict = (over: Partial<RunResult>) => judge([run(over)]).verdicts
    expect(verdict({ lcpMs: BUDGETS.lcpMs - 1 }).lcp).toBe('pass')
    expect(verdict({ lcpMs: BUDGETS.lcpMs }).lcp).toBe('overrun')
    expect(verdict({ lcpMs: 3499 }).lcp).toBe('pass')
    expect(verdict({ lcpMs: 3500 }).lcp).toBe('overrun')
    expect(verdict({ inpMs: 199 }).inp).toBe('pass')
    expect(verdict({ inpMs: 200 }).inp).toBe('overrun')
    expect(verdict({ cls: 0.0999 }).cls).toBe('pass')
    expect(verdict({ cls: 0.1 }).cls).toBe('overrun')
    expect(verdict({ wireBytes: 685_000 }).size).toBe('pass')
    expect(verdict({ wireBytes: 685_001 }).size).toBe('overrun')
    // A value that rounds up to its limit is compared after rounding.
    expect(verdict({ lcpMs: 3499.6 }).lcp).toBe('overrun')
    expect(judge([run({ lcpMs: 3499.6 })]).lcpMs).toBe(3500)
    expect(judge([run({ inpMs: 199.6 })]).inpMs).toBe(200)
  })

  test('J4 requests: the document, a script, a stylesheet, images and a font are clean up to fifteen; a fetch, a second document, a sixteenth or none is not', () => {
    expect(requestsClean(GOOD_REQUESTS)).toBe(true)
    expect(requestsClean([...GOOD_REQUESTS, { type: 'media', path: '/landing/a.mp4' }])).toBe(true)
    const ten = [
      ...GOOD_REQUESTS,
      ...Array.from({ length: 10 }, (_, index) => ({ type: 'image', path: `/landing/${index}.webp` })),
    ]
    expect(ten).toHaveLength(15)
    expect(requestsClean(ten)).toBe(true)
    expect(requestsClean([...ten, { type: 'image', path: '/landing/sixteen.webp' }])).toBe(false)
    expect(requestsClean([...GOOD_REQUESTS, { type: 'fetch', path: '/data.json' }])).toBe(false)
    expect(requestsClean([...GOOD_REQUESTS, { type: 'xhr', path: '/data.json' }])).toBe(false)
    expect(requestsClean([...GOOD_REQUESTS, { type: 'other', path: '/ping' }])).toBe(false)
    expect(requestsClean([...GOOD_REQUESTS, { type: 'document', path: '/second' }])).toBe(false)
    expect(requestsClean(GOOD_REQUESTS.filter((request) => request.type !== 'document'))).toBe(false)
    expect(requestsClean([])).toBe(false)
    expect(judge([run({ requests: [...ten, { type: 'image', path: '/x.webp' }] })]).verdicts.requests).toBe('overrun')
  })

  test('J5 one run with every measure over its budget gives five overruns', () => {
    const judged = judge([
      run({
        lcpMs: 3600,
        inpMs: 400,
        cls: 0.3,
        wireBytes: 700_000,
        requests: [...GOOD_REQUESTS, { type: 'fetch', path: '/x' }],
      }),
    ])
    expect(judged.verdicts).toEqual({
      lcp: 'overrun',
      inp: 'overrun',
      cls: 'overrun',
      size: 'overrun',
      requests: 'overrun',
    })
    expect(judged.overrun).toBe(true)
  })

  test('J6 five runs that are inside every budget give five passes', () => {
    const judged = judge([
      run(),
      run({ lcpMs: 2900 }),
      run({ inpMs: 120 }),
      run({ cls: 0.09 }),
      run({ wireBytes: 399_000 }),
    ])
    expect(judged.verdicts).toEqual({ lcp: 'pass', inp: 'pass', cls: 'pass', size: 'pass', requests: 'pass' })
    expect(judged.overrun).toBe(false)
  })

  test('J7 the interactions are the eight taps of the ticket, in order', () => {
    expect(INTERACTIONS).toEqual([
      { press: 'Start food assistance', heading: 'Choose my assistance route' },
      { press: 'Somewhere else', heading: 'Start food assistance' },
      { press: 'Choose a different place', heading: 'Choose my assistance route' },
      { press: 'Back to start', heading: 'What do you need today?' },
      { press: 'Try a fictional example', heading: 'Try a fictional example' },
      { press: "Load Dana's example", heading: 'Will my money last?' },
      { press: 'Back to start', heading: 'What do you need today?' },
      { press: 'Print a blank week sheet', heading: 'Blank week sheet' },
    ])
  })
})
