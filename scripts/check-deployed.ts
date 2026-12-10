// scripts/check-deployed.ts
// Reads the live site. Never part of pnpm check.
import { execFileSync } from 'node:child_process'
import { name, siteUrl } from '../app.config.ts'
import {
  assetProblems,
  brandFileServedProblems,
  documentProblems,
  iconLinkProblems,
  notFoundProblems,
  SHARE_LINE,
  shareTagProblems,
  type Fetched,
} from './deployed-checks.ts'
import { BRAND_FILES, firstLoadAssets } from './export-checks.ts'

if (siteUrl === 'https://site.invalid') {
  console.error('check-deployed: siteUrl in app.config.ts is still the placeholder')
  process.exit(1)
}

const flag = process.argv.indexOf('--commit')
const flagValue = flag === -1 ? undefined : process.argv[flag + 1]
const expectedCommit = flagValue ?? execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim()

async function get(path: string): Promise<Fetched> {
  const url = `${siteUrl}${path}`
  const response = await fetch(url, { method: 'GET', redirect: 'manual', credentials: 'omit' })
  const headers: Record<string, string> = {}
  response.headers.forEach((value, key) => {
    headers[key.toLowerCase()] = value
  })
  const setCookies = response.headers.getSetCookie()
  if (setCookies.length > 0) headers['set-cookie'] = setCookies.join('\n')
  return { url, status: response.status, headers, body: await response.text() }
}

let failed = false
function report(label: string, problems: string[]): void {
  if (problems.length === 0) console.log(`PASS ${label}`)
  else {
    failed = true
    for (const problem of problems) console.log(`FAIL ${label}: ${problem}`)
  }
}

const doc = await get('/')
report('document /', documentProblems(doc, expectedCommit))
for (const asset of firstLoadAssets(doc.body)) report(`asset ${asset}`, assetProblems(await get(asset)))
report('icon links', iconLinkProblems(doc.body))
report('share tags', shareTagProblems(doc.body, siteUrl, name, SHARE_LINE))
for (const file of Object.keys(BRAND_FILES)) {
  const path = `/${file.slice('out/'.length)}`
  report(`brand file ${path}`, brandFileServedProblems(path, await get(path)))
}
report('missing path', notFoundProblems(await get('/no-such-page-check-deployed')))
process.exit(failed ? 1 : 0)
