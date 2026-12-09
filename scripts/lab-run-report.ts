// scripts/lab-run-report.ts
// The pure parts of the lab run (ticket 12). The budgets are the owner's of 2026-12-08, which replaced the ticket's own (200,000 bytes,
// three requests, 2,500 ms) after the opening page, its pictures and its font were added.
/** The owner's budgets of 2026-12-09 ("option 2": raised to fit the opening page). */
export const BUDGETS = { firstLoadBytes: 650_000, requests: 15, lcpMs: 3300, inpMs: 200, cls: 0.1 } as const

/** The eight taps of a lab run, in order. Each is a button name and the heading that must show before the next tap. */
export const INTERACTIONS: readonly { press: string; heading: string }[] = [
  { press: 'Start food assistance', heading: 'Choose my assistance route' },
  { press: 'Somewhere else', heading: 'Start food assistance' },
  { press: 'Choose a different place', heading: 'Choose my assistance route' },
  { press: 'Back to start', heading: 'What do you need today?' },
  { press: 'Try a fictional example', heading: 'Try a fictional example' },
  { press: "Load Dana's example", heading: 'Will my money last?' },
  { press: 'Back to start', heading: 'What do you need today?' },
  { press: 'Print a blank week sheet', heading: 'Blank week sheet' },
]

export type RunResult = {
  lcpMs: number // largest contentful paint, read before the first tap
  inpMs: number // the longest interaction of the run, 0 when none was reported
  cls: number // the sum of layout shifts without recent input, over the load and the taps
  clsBeforeInput: number // the part of cls that happened before the first tap
  wireBytes: number // bytes on the wire for the first load, headers included
  requests: { type: string; path: string }[] // every request of the whole run, in order
}

export type Verdict = 'pass' | 'overrun'
export type Judged = {
  lcpMs: number // the worst of the runs, rounded to a whole millisecond
  inpMs: number
  cls: number // the worst of the runs, as it was measured
  wireBytes: number
  requestCount: number // the most requests in any one run
  verdicts: { lcp: Verdict; inp: Verdict; cls: Verdict; size: Verdict; requests: Verdict }
  overrun: boolean // true when any verdict is overrun
}

/** What the first load of the site fetches: the page, its script and style, its pictures, its film and its font. Anything else
 *  (a fetch, an XHR, a socket, a ping) is a network call the site does not make. */
const STATIC_TYPES = ['document', 'script', 'stylesheet', 'image', 'font', 'media']

/** True when the requests are one document and at most BUDGETS.requests in all, every one a static type. */
export function requestsClean(requests: RunResult['requests']): boolean {
  return (
    requests.length <= BUDGETS.requests &&
    requests.filter((request) => request.type === 'document').length === 1 &&
    requests.every((request) => STATIC_TYPES.includes(request.type))
  )
}

/** The worst value of each measure across the runs, judged against BUDGETS. Throws Error('no runs') for an empty list. */
export function judge(runs: RunResult[]): Judged {
  if (runs.length === 0) throw new Error('no runs')
  const worst = (pick: (run: RunResult) => number) => Math.max(...runs.map(pick))
  const lcpMs = Math.round(worst((run) => run.lcpMs))
  const inpMs = Math.round(worst((run) => run.inpMs))
  const cls = worst((run) => run.cls)
  const wireBytes = worst((run) => run.wireBytes)
  const verdicts: Judged['verdicts'] = {
    lcp: lcpMs < BUDGETS.lcpMs ? 'pass' : 'overrun',
    inp: inpMs < BUDGETS.inpMs ? 'pass' : 'overrun',
    cls: cls < BUDGETS.cls ? 'pass' : 'overrun',
    size: wireBytes <= BUDGETS.firstLoadBytes ? 'pass' : 'overrun',
    requests: runs.every((run) => requestsClean(run.requests)) ? 'pass' : 'overrun',
  }
  return {
    lcpMs,
    inpMs,
    cls,
    wireBytes,
    requestCount: worst((run) => run.requests.length),
    verdicts,
    overrun: Object.values(verdicts).includes('overrun'),
  }
}
