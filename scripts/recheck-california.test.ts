// scripts/recheck-california.test.ts
// Rows RC1 to RC10 and RC14 to RC17 of ticket 41. No test makes a network request: every fetch is a stub.
import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'
import { californiaRecords } from '../src/packages/content/index.ts'
import {
  fetchOnce,
  pageHolds,
  reportOf,
  run,
  tokensOf,
  verdictOf,
  type Fetched,
  type FetchInit,
  type FetchPage,
  type ReportRow,
} from './recheck-california.ts'

const INIT: FetchInit = {
  method: 'GET',
  headers: { 'User-Agent': 'recheck-california' },
  redirect: 'manual',
  timeoutMs: 20000,
}
const page = (text: string, status = 200): Fetched => ({ status, finalUrl: 'https://x.gov/', location: null, text })
const held = (value: boolean): { found: boolean }[] => [{ found: value }]
const none = { phones: [], boxes: [], zips: [] }

/** Every address of the records' links, once, in record order then link order. */
const ADDRESSES = [...new Set(californiaRecords.flatMap((record) => record.links.map((link) => link.url)))]

type Event = { kind: 'fetch'; url: string; init: FetchInit } | { kind: 'pause'; ms: number }

/** A stub that answers every address with `answer` and records what it was asked and when it was paused. */
function recorder(answer: (url: string) => Fetched = () => page('')): {
  events: Event[]
  fetchPage: FetchPage
  pause: (ms: number) => Promise<void>
  writes: { path: string; text: string }[]
  write: (path: string, text: string) => void
} {
  const events: Event[] = []
  const writes: { path: string; text: string }[] = []
  return {
    events,
    writes,
    fetchPage: (url, init) => {
      events.push({ kind: 'fetch', url, init })
      return Promise.resolve(answer(url))
    },
    pause: (ms) => {
      events.push({ kind: 'pause', ms })
      return Promise.resolve()
    },
    write: (path, text) => {
      writes.push({ path, text })
    },
  }
}
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')

/** The scripts of package.json, each one a string. */
function packageScripts(): Record<string, string> {
  const parsed: unknown = JSON.parse(read('../package.json'))
  if (typeof parsed !== 'object' || parsed === null || !('scripts' in parsed))
    throw new Error('no scripts in package.json')
  const scripts: unknown = parsed.scripts
  if (typeof scripts !== 'object' || scripts === null) throw new Error('scripts is not an object')
  return Object.fromEntries(
    Object.entries(scripts).flatMap(([name, command]) => (typeof command === 'string' ? [[name, command]] : [])),
  )
}

/** The report row of ca-alameda for one way. */
const rowOf = (report: string, way: string) =>
  report.split('\n').find((line) => line.startsWith('| ca-alameda') && line.includes(`| ${way} |`)) ?? ''
const plainOk: typeof fetch = () => Promise.resolve(new Response('ok', { status: 200 }))
const throwing: typeof fetch = () => Promise.reject(new Error('timeout'))
const fetches = (events: Event[]) => events.flatMap((event) => (event.kind === 'fetch' ? [event] : []))

describe('RC1 and RC17 tokensOf', () => {
  test('RC1 a phone number', () => {
    expect(tokensOf({ lines: ['(510) 272-3663, to apply by phone or request a mail-in application'] })).toEqual({
      phones: ['5102723663'],
      boxes: [],
      zips: [],
    })
  })
  test('RC1 a box and a ZIP', () => {
    expect(tokensOf({ lines: ['P.O. Box 12941, Oakland, CA 94604'] })).toEqual({
      phones: [],
      boxes: ['12941'],
      zips: ['94604'],
    })
  })
  test('RC1 an 11 digit number', () => {
    expect(tokensOf({ lines: ['1-800-223-8383, to apply by phone'] })).toEqual({
      phones: ['18002238383'],
      boxes: [],
      zips: [],
    })
  })
  test('RC1 a street address gives nothing', () => {
    expect(tokensOf({ lines: ['Daly City 271 92nd St'] })).toEqual(none)
  })
  test('RC17 a street number is not a ZIP', () => {
    expect(tokensOf({ lines: ['20075 Cedar Road N., Sonora, CA 95370'] })).toEqual({
      phones: [],
      boxes: [],
      zips: ['95370'],
    })
  })
  test('a non-breaking space between CA and the ZIP is read', () => {
    expect(tokensOf({ lines: ['Oakland, CA\u00a094604'] })).toEqual({ phones: [], boxes: [], zips: ['94604'] })
  })
  test('RC17 a short box number', () => {
    expect(tokensOf({ lines: ['P.O. Box 99, Mariposa, CA 95338'] })).toEqual({
      phones: [],
      boxes: ['99'],
      zips: ['95338'],
    })
  })
})

describe('RC3 and RC16 pageHolds', () => {
  const phone = { phones: ['5102723663'], boxes: [], zips: [] }
  test('RC3 an entity and a dotted number are both read', () => {
    expect(pageHolds('Call us at (510) 272&ndash;3663 or 510.272.3663', phone)).toEqual([
      { token: '5102723663', found: true },
    ])
  })
  test('RC3 the last seven digits alone are not the number', () => {
    expect(pageHolds('Call 272-3663', phone)).toEqual([{ token: '5102723663', found: false }])
  })
  test('RC3 tags are removed', () => {
    expect(pageHolds('<p>(510)<b> 272</b>-3663</p>', phone)).toEqual([{ token: '5102723663', found: true }])
  })
  const box = { phones: [], boxes: ['12941'], zips: [] }
  test('RC16 a box with its box word', () => {
    expect(pageHolds('P.O. Box 12941', box)[0]?.found).toBe(true)
  })
  test('RC16 a longer number is not the box', () => {
    expect(pageHolds('PO BOX 129410', box)[0]?.found).toBe(false)
  })
  test('RC16 the number with no box word is not the box', () => {
    expect(pageHolds('Form 12941 is due', box)[0]?.found).toBe(false)
  })
  const zip = { phones: [], boxes: [], zips: ['94604'] }
  test('RC16 a ZIP after CA', () => {
    expect(pageHolds('Oakland, CA 94604', zip)[0]?.found).toBe(true)
  })
  test('RC16 a non-breaking space after CA is read', () => {
    expect(pageHolds('Oakland, CA\u00a094604', zip)[0]?.found).toBe(true)
    expect(pageHolds('Oakland, CA&nbsp;94604', zip)[0]?.found).toBe(true)
  })
  test('RC16 a longer number is not the ZIP', () => {
    expect(pageHolds('Oakland, CA 946045', zip)[0]?.found).toBe(false)
  })
  test('RC16 a street number is not a ZIP', () => {
    expect(pageHolds('20075 Cedar Road N.', { phones: [], boxes: [], zips: ['20075'] })[0]?.found).toBe(false)
  })
})

describe('RC4, RC5 and RC15 verdictOf', () => {
  test('RC4 a block', () => {
    for (const status of [403, 429, 503]) expect(verdictOf(page('', status), held(true))).toBe('blocked')
    expect(verdictOf(page('Just a moment...'), held(true))).toBe('blocked')
  })
  test('RC4 a failed request', () => {
    expect(verdictOf({ error: 'timeout' }, held(true))).toBe('not reached')
  })
  test('RC5 every token found, one missing, no token', () => {
    expect(verdictOf(page('x'), [{ found: true }, { found: true }])).toBe('ok')
    expect(verdictOf(page('x'), [{ found: true }, { found: false }])).toBe('check by hand')
    expect(verdictOf(page('x'), [])).toBe('check by hand')
  })
  test('RC15 a gone page', () => {
    expect(verdictOf(page('', 404), held(true))).toBe('not found')
    expect(verdictOf(page('', 410), held(true))).toBe('not found')
  })
  test('RC15 other errors', () => {
    expect(verdictOf(page('', 500), held(true))).toBe('not reached')
    expect(verdictOf(page('', 418), held(true))).toBe('not reached')
    expect(verdictOf(page('', 200), held(true))).toBe('ok')
  })
})

describe('RC6 reportOf', () => {
  const row: ReportRow = {
    record: 'ca-alameda',
    way: 'phone',
    source: 'https://x.gov/apply',
    status: '200',
    held: ['5102723663'],
    missing: ['5106705095'],
    verdict: 'check by hand',
  }
  test('RC6 the first line says the report is advice, and the row holds all seven values', () => {
    const lines = reportOf([row], '2026-12-24').split('\n')
    expect(lines[0]).toMatch(/advice/i)
    expect(lines[0]).toMatch(/no checked date was changed/i)
    expect(lines[0]).toMatch(/check by hand/)
    expect(lines[0]).not.toMatch(/reads as not found/)
    const header = lines.find((line) => line.startsWith('| Record'))
    expect(header).toBe('| Record | Way | Source address | Status | Held | Missing | Verdict |')
    const found = lines.find((line) => line.startsWith('| ca-alameda'))
    expect(found).toBe('| ca-alameda | phone | https://x.gov/apply | 200 | 5102723663 | 5106705095 | check by hand |')
  })
})

describe('RC2 run requests each address once', () => {
  test('RC2 once for each distinct address, in a fixed order, with a pause between each two', async () => {
    const first = recorder()
    await run(first.fetchPage, '2026-12-24', first.write, first.pause)
    const urls = fetches(first.events).map((event) => event.url)
    expect(urls).toHaveLength(ADDRESSES.length)
    expect(new Set(urls).size).toBe(urls.length)
    expect(urls).toEqual(ADDRESSES)
    expect(urls.slice(0, 2)).toEqual(['https://calfresh.dss.ca.gov/food/index.html', 'https://benefitscal.com'])
    expect(first.events[0]?.kind).toBe('fetch')
    const pauses = first.events.filter((event) => event.kind === 'pause')
    expect(pauses).toHaveLength(urls.length - 1)
    for (const pause of pauses) expect(pause).toEqual({ kind: 'pause', ms: 1000 })
    first.events.forEach((event, index) => {
      expect(event.kind).toBe(index % 2 === 0 ? 'fetch' : 'pause')
    })
    const second = recorder()
    await run(second.fetchPage, '2026-12-24', second.write, second.pause)
    expect(fetches(second.events).map((event) => event.url)).toEqual(urls)
  })
})

describe('RC9 the request', () => {
  test('RC9 every call of run holds the one init and a record address', async () => {
    const stub = recorder()
    await run(stub.fetchPage, '2026-12-24', stub.write, stub.pause)
    for (const call of fetches(stub.events)) {
      expect(call.init).toEqual(INIT)
      expect(ADDRESSES).toContain(call.url)
    }
  })

  test('RC9 fetchOnce sends the one request and resolves the location', async () => {
    const calls: [string, RequestInit | undefined][] = []
    const stub: typeof fetch = (input: string | URL | Request, init?: RequestInit) => {
      calls.push([input instanceof Request ? input.url : String(input), init])
      return Promise.resolve(new Response('body', { status: 301, headers: { location: '/a' } }))
    }
    const result = await fetchOnce('https://x.gov/b', INIT, stub)
    expect(calls).toHaveLength(1)
    expect(calls[0]?.[0]).toBe('https://x.gov/b')
    expect(calls[0]?.[1]).toEqual({
      method: 'GET',
      headers: { 'User-Agent': 'recheck-california' },
      redirect: 'manual',
      signal: expect.any(AbortSignal),
    })
    expect(result).toEqual({ status: 301, finalUrl: 'https://x.gov/b', location: 'https://x.gov/a', text: 'body' })
  })

  test('RC9 with no location header the location is null', async () => {
    expect(await fetchOnce('https://x.gov/b', INIT, plainOk)).toEqual({
      status: 200,
      finalUrl: 'https://x.gov/b',
      location: null,
      text: 'ok',
    })
  })

  test('RC9 a throw becomes an error', async () => {
    expect(await fetchOnce('https://x.gov/b', INIT, throwing)).toEqual({ error: 'timeout' })
  })
})

describe('addresses no way uses', () => {
  const unusedAddress = 'https://www.cdss.ca.gov/county-offices'

  test('a statewide address that answers 404 is listed with not found', async () => {
    const stub = recorder((url) => (url === unusedAddress ? page('', 404) : page('')))
    await run(stub.fetchPage, '2026-12-24', stub.write, stub.pause)
    const report = stub.writes[0]?.text ?? ''
    const section = report.split('## Addresses no way uses')[1] ?? ''
    expect(section).toContain(`| california | ${unusedAddress} | 404 | not found |`)
  })

  test('a way source is not listed again in that section', async () => {
    const stub = recorder()
    await run(stub.fetchPage, '2026-12-24', stub.write, stub.pause)
    const section = (stub.writes[0]?.text ?? '').split('## Addresses no way uses')[1] ?? ''
    expect(section).not.toContain('CalFresh-HowToApply')
  })

  test('reportOf with two arguments still works and says None', () => {
    expect(reportOf([], '2026-12-24')).toContain('## Addresses no way uses\n\nNone.')
  })
})

describe('RC7 run writes one file', () => {
  test('RC7 artifacts/recheck/<today>.md and nothing else', async () => {
    const stub = recorder()
    await run(stub.fetchPage, '2026-12-24', stub.write, stub.pause)
    expect(stub.writes).toHaveLength(1)
    expect(stub.writes[0]?.path).toBe('artifacts/recheck/2026-12-24.md')
    expect(stub.writes[0]?.text.split('\n')[0]).toMatch(/advice/i)
  })
})

describe('RC8 the source of the script', () => {
  const source = readFileSync(new URL('./recheck-california.ts', import.meta.url), 'utf8')
  test('RC8 imports only the content index and node: modules', () => {
    const specifiers = [...source.matchAll(/^\s*(?:import|export)\b[^'"]*?from\s+['"]([^'"]+)['"]/gm)].map(
      (match) => match[1],
    )
    expect(specifiers.length).toBeGreaterThan(0)
    for (const specifier of specifiers) {
      expect(specifier === '../src/packages/content/index.ts' || specifier?.startsWith('node:')).toBe(true)
    }
    expect(source).not.toMatch(/\bimport\s*\(|\brequire\s*\(|^\s*import\s+['"]/m)
  })
  test('RC8 names no research file and no scratch folder', () => {
    expect(source).not.toMatch(/ca-calfresh-ways|ca-zip-county|\.scratch/)
  })
})

describe('RC10 the script is run by hand only', () => {
  const scripts = packageScripts()
  test('RC10 one package script and no mention in check', () => {
    expect(scripts['recheck:california']).toBe('node scripts/recheck-california.ts')
    expect(scripts['check']).not.toContain('recheck')
    expect(Object.entries(scripts).filter(([, command]) => command.includes('recheck'))).toEqual([
      ['recheck:california', 'node scripts/recheck-california.ts'],
    ])
  })
  test('RC10 the deploy scripts hold no recheck', () => {
    expect(read('./deploy.ts')).not.toContain('recheck')
    expect(read('./check-deployed.ts')).not.toContain('recheck')
  })
})

describe('RC14 the redirect cap', () => {
  const alameda = californiaRecords.find((record) => record.id === 'ca-alameda')
  const start = alameda?.kind === 'county' ? alameda.links.find((link) => link.id === 'source-a')?.url : undefined
  const TEXT = 'Call (510) 272-3663. P.O. Box 12941, Oakland, CA 94604. Fax (510) 670-5095.'

  /** The start address answers 301 `redirects` times, each to a new address, then 200 with every token. */
  function chain(redirects: number) {
    let chainCalls = 0
    const stub = recorder((url) => {
      if (url !== start && !url.startsWith('https://hop.example/')) return page('')
      chainCalls += 1
      if (chainCalls <= redirects) {
        return { status: 301, finalUrl: url, location: `https://hop.example/${chainCalls}`, text: '' }
      }
      return page(TEXT)
    })
    return { stub, calls: () => chainCalls }
  }
  test('RC14 a chain of six redirects is not reached and the 200 is never requested', async () => {
    const { stub, calls } = chain(6)
    await run(stub.fetchPage, '2026-12-24', stub.write, stub.pause)
    expect(calls()).toBe(6)
    const report = stub.writes[0]?.text ?? ''
    expect(rowOf(report, 'phone')).toContain('| not reached |')
    expect(report).toContain(start)
  })

  test('RC14 a chain of five redirects is followed to the 200', async () => {
    const { stub, calls } = chain(5)
    await run(stub.fetchPage, '2026-12-24', stub.write, stub.pause)
    expect(calls()).toBe(6)
    const report = stub.writes[0]?.text ?? ''
    expect(rowOf(report, 'phone')).toContain('| ok |')
    expect(rowOf(report, 'mail')).toContain('| ok |')
    expect(rowOf(report, 'fax')).toContain('| ok |')
    expect(report).toContain(start)
    expect(report).toContain('https://hop.example/5')
  })
})

describe('RC13 the runbook', () => {
  const doc = readFileSync(new URL('../docs/california-recheck.md', import.meta.url), 'utf8')
  const HEADINGS = [
    '## Why',
    '## Who',
    '## When',
    '## The steps',
    '## What a read covers',
    '## The hand-read record',
    '## The 11 cautions',
    '## On expiry',
    '## Other records',
    '## Cycles',
  ]
  test('RC13 the ten headings, written exactly and in order', () => {
    const found = doc.split('\n').filter((line) => line.startsWith('## '))
    expect(found).toEqual(HEADINGS)
  })
  test('RC13 the hand-read record, the counties, the dates and the Cycles table', () => {
    expect(doc).toContain('Lassen')
    for (const county of [
      'Riverside',
      'Amador',
      'Butte',
      'Fresno',
      'Humboldt',
      'Madera',
      'Marin',
      'Mendocino',
      'Merced',
      'Santa Barbara',
      'Santa Clara',
      'Shasta',
      'Tuolumne',
      'Ventura',
      'El Dorado',
      'Glenn',
      'Kern',
      'Kings',
      'Sutter',
      'Tehama',
      'Tulare',
    ]) {
      expect(doc).toContain(county)
    }
    expect(doc).toContain('2026-12-24')
    expect(doc).toContain('2027-01-02')
    expect(doc).toContain('| Date | Who read | Confirmed | Corrected | Withdrawn | Notes |')
  })
  test('RC13 names no toolkit file, no skill and no research folder', () => {
    expect(doc).not.toMatch(/\.agents|docs\/agents|\.scratch|SKILL|\bskills?\b|MyNewAgent/)
  })
})
