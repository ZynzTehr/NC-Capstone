// scripts/recheck-california.ts
// Run by hand as `node scripts/recheck-california.ts` or `vp run recheck:california`, with the owner's word that it may
// request the official sites. It reads the 59 California records, requests each distinct address of their links once and
// writes a report to artifacts/recheck/<today>.md. The report is advice: it never edits a record, never sets a checked
// date and never decides that a source is confirmed. Nothing runs it automatically: not check, not the build, not the deploy.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { californiaRecords, linkOf, type CountyRecord, type CountyWay } from '../src/packages/content/index.ts'

export type Fetched = { status: number; finalUrl: string; location: string | null; text: string } | { error: string }
/** What one request is sent with. The test of the stub reads it. */
export type FetchInit = { method: 'GET'; headers: Record<string, string>; redirect: 'manual'; timeoutMs: number }
export type FetchPage = (url: string, init: FetchInit) => Promise<Fetched>
export type Verdict = 'ok' | 'check by hand' | 'blocked' | 'not found' | 'not reached'
/** One row of the report, with the seven columns Record, Way, Source address, Status, Held, Missing and Verdict. */
export type ReportRow = {
  record: string
  way: 'phone' | 'mail' | 'fax' | 'in person' | 'proof'
  source: string
  status: string
  held: string[]
  missing: string[]
  verdict: Verdict
}
type Tokens = { phones: string[]; boxes: string[]; zips: string[] }
type Redirect = { from: string; to: string }
/** An address that no way names as its source: a county page, an office list, a statewide page. */
type Unused = { record: string; address: string; status: string; verdict: Verdict }

const INIT: FetchInit = {
  method: 'GET',
  headers: { 'User-Agent': 'recheck-california' },
  redirect: 'manual',
  timeoutMs: 20000,
}
const MAX_REDIRECTS = 5
const PAUSE_MS = 1000
const BLOCK_STATUSES = [403, 429, 503]
const CHALLENGE = /Just a moment|Attention Required|cf-chl/
const BOX_WORD = String.raw`\bP\.?\s*O\.?\s*BOX\b\s*#?\s*`

/** The real request: one GET with no redirect followed, a timeout, and the location resolved against the address. */
export async function fetchOnce(url: string, init: FetchInit, fetchImpl: typeof fetch = fetch): Promise<Fetched> {
  try {
    const response = await fetchImpl(url, {
      method: init.method,
      headers: init.headers,
      redirect: init.redirect,
      signal: AbortSignal.timeout(init.timeoutMs),
    })
    const header = response.headers.get('location')
    const location = header === null ? null : new URL(header, url).href
    return { status: response.status, finalUrl: url, location, text: await response.text() }
  } catch (caught) {
    return { error: caught instanceof Error ? caught.message : String(caught) }
  }
}

function unique(values: string[]): string[] {
  return [...new Set(values)]
}

/** The numbers a way's lines hold: phone or fax numbers, post office box numbers and ZIP codes. Nothing else. */
export function tokensOf(way: { lines: string[] }): Tokens {
  const text = way.lines.join(' | ')
  const phones = [...text.matchAll(/\d[\d\s().\u2010-\u2015-]*\d/g)]
    .map((match) => match[0].replaceAll(/\D/g, ''))
    .filter((digits) => digits.length === 10 || digits.length === 11)
  const boxes = [...text.matchAll(new RegExp(`${BOX_WORD}(\\d+)`, 'gi'))].map((match) => match[1] ?? '')
  const zips = [...text.matchAll(/\b(?:CA|California)[,\s]\s*(\d{5})(?:-\d{4})?(?!\d)/g)].map((match) => match[1] ?? '')
  return { phones: unique(phones), boxes: unique(boxes), zips: unique(zips) }
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

function textOf(page: string): string {
  return page
    .replaceAll(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, ' ')
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (_whole, decimal?: string, hex?: string, name?: string) => {
      if (decimal !== undefined) return String.fromCodePoint(Number(decimal))
      if (hex !== undefined) return String.fromCodePoint(Number.parseInt(hex, 16))
      return ENTITIES[(name ?? '').toLowerCase()] ?? ' '
    })
}

/** Which tokens the page text holds. A phone number is read from the page's digits alone. */
export function pageHolds(text: string, tokens: Tokens): { token: string; found: boolean }[] {
  const plain = textOf(text)
  const digits = plain.replaceAll(/\D/g, '')
  return [
    ...tokens.phones.map((token) => ({ token, found: digits.includes(token) })),
    ...tokens.boxes.map((token) => ({ token, found: new RegExp(`${BOX_WORD}${token}(?!\\d)`, 'i').test(plain) })),
    ...tokens.zips.map((token) => ({
      token,
      found: new RegExp(String.raw`\b(?:CA|California|CALIFORNIA)[,\s]\s*${token}(?!\d)`).test(plain),
    })),
  ]
}

/** The verdict for one page. Only a status from 200 to 299 with every token found is ok. */
export function verdictOf(fetched: Fetched, held: { found: boolean }[]): Verdict {
  if ('error' in fetched) return 'not reached'
  if (BLOCK_STATUSES.includes(fetched.status) || CHALLENGE.test(fetched.text)) return 'blocked'
  if (fetched.status === 404 || fetched.status === 410) return 'not found'
  if (fetched.status < 200 || fetched.status >= 300) return 'not reached'
  return held.length > 0 && held.every((entry) => entry.found) ? 'ok' : 'check by hand'
}

const cell = (value: string): string => value.replaceAll('|', String.raw`\|`)

/** The report: a first line that says it is advice, one table row for each way, the addresses that redirected, then the addresses no way uses. */
export function reportOf(rows: ReportRow[], today: string, redirects: Redirect[] = [], unused: Unused[] = []): string {
  const lines = [
    `Advice only, for ${today}. No checked date was changed and this report confirms no record. A page that draws its text with a script shows its numbers as missing however current it is, and its verdict is check by hand. No verdict, ok included, confirms a record.`,
    '',
    'Held and Missing list phone and fax numbers (digits only), post office box numbers and ZIP codes from the record.',
    '',
    '| Record | Way | Source address | Status | Held | Missing | Verdict |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...rows.map(
      (row) =>
        `| ${[row.record, row.way, row.source, row.status, row.held.join(', '), row.missing.join(', '), row.verdict]
          .map(cell)
          .join(' | ')} |`,
    ),
    '',
    '## Addresses that redirected to a different address',
    '',
    ...(redirects.length === 0 ? ['None.'] : redirects.map((redirect) => `- ${redirect.from} to ${redirect.to}`)),
    '',
    '## Addresses no way uses',
    '',
    ...(unused.length === 0
      ? ['None.']
      : [
          '| Record | Address | Status | Verdict |',
          '| --- | --- | --- | --- |',
          ...unused.map(
            (entry) => `| ${[entry.record, entry.address, entry.status, entry.verdict].map(cell).join(' | ')} |`,
          ),
        ]),
    '',
  ]
  return lines.join('\n')
}

function isRedirect(fetched: Fetched): fetched is Extract<Fetched, { status: number }> & { location: string } {
  return 'status' in fetched && fetched.status >= 300 && fetched.status < 400 && fetched.location !== null
}

function isWeb(address: string): boolean {
  return /^https?:\/\//i.test(address)
}

/** The ways of a county that its record holds, in the order the card shows them. */
function waysOf(record: CountyRecord): { way: ReportRow['way']; value: CountyWay }[] {
  const all: { way: ReportRow['way']; value: CountyWay | null }[] = [
    { way: 'phone', value: record.phone },
    { way: 'mail', value: record.mail },
    { way: 'fax', value: record.fax },
    { way: 'in person', value: record.inPerson },
    { way: 'proof', value: record.proofReturn },
  ]
  return all.flatMap((entry) => (entry.value === null ? [] : [{ way: entry.way, value: entry.value }]))
}

/**
 * Requests each distinct address of the 59 records once, one at a time, and writes the one report.
 * `run` follows at most 5 redirects itself. `pause` is called between two requests, never before the first.
 */
export async function run(
  fetchPage: FetchPage,
  today: string,
  write: (path: string, text: string) => void,
  pause: (ms: number) => Promise<void>,
): Promise<void> {
  const addresses = unique(californiaRecords.flatMap((record) => record.links.map((link) => link.url)))
  const results = new Map<string, Fetched>()
  const redirects: Redirect[] = []
  let requested = 0

  async function request(address: string): Promise<Fetched> {
    if (requested > 0) await pause(PAUSE_MS)
    requested += 1
    return fetchPage(address, INIT)
  }

  for (const address of addresses) {
    let current = address
    let fetched = await request(current)
    let hops = 0
    while (isRedirect(fetched)) {
      if (hops === MAX_REDIRECTS) {
        fetched = { error: `more than ${MAX_REDIRECTS} redirects` }
        break
      }
      if (!isWeb(fetched.location)) {
        fetched = { error: 'redirected to an address that is not a web page' }
        break
      }
      hops += 1
      current = fetched.location
      fetched = await request(current)
    }
    if (current !== address) redirects.push({ from: address, to: current })
    results.set(address, fetched)
  }

  const rows: ReportRow[] = []
  for (const record of californiaRecords) {
    if (record.kind !== 'county') continue
    for (const { way, value } of waysOf(record)) {
      const source = linkOf(record, value.source).url
      const fetched = results.get(source) ?? { error: 'not requested' }
      const tokens = tokensOf(value)
      const text = 'error' in fetched ? '' : fetched.text
      const checked = pageHolds(text, tokens)
      rows.push({
        record: record.id,
        way,
        source,
        status: 'error' in fetched ? `error: ${fetched.error}` : String(fetched.status),
        held: checked.filter((entry) => entry.found).map((entry) => entry.token),
        missing: checked.filter((entry) => !entry.found).map((entry) => entry.token),
        verdict: verdictOf(fetched, checked),
      })
    }
  }
  const used = new Set(rows.map((row) => row.source))
  const unused: Unused[] = addresses
    .filter((address) => !used.has(address))
    .map((address) => {
      const fetched = results.get(address) ?? { error: 'not requested' }
      return {
        record: californiaRecords
          .filter((record) => record.links.some((link) => link.url === address))
          .map((record) => record.id)
          .join(', '),
        address,
        status: 'error' in fetched ? `error: ${fetched.error}` : String(fetched.status),
        verdict: verdictOf(fetched, []),
      }
    })
  write(`artifacts/recheck/${today}.md`, reportOf(rows, today, redirects, unused))
}

const pad = (value: number): string => String(value).padStart(2, '0')

/** The machine's local calendar date, YYYY-MM-DD. */
function localToday(): string {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

if (import.meta.main) {
  await run(
    (url, init) => fetchOnce(url, init),
    localToday(),
    (path, text) => {
      mkdirSync(dirname(path), { recursive: true })
      writeFileSync(path, text)
      console.log(`recheck-california: wrote ${path}`)
    },
    (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  )
}
