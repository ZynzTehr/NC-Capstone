// scripts/lab-run.ts
// The lab run of ticket 12, run as `vp run lab`. It measures the built `out/` folder on a phone profile (Playwright's Pixel 5, the CPU
// slowed 4 times, 1.6 Mbps down, 750 Kbps up, 150 ms of delay) served with gzip level 9 as the live host serves it, five cold loads, and
// judges the worst of the five against the owner's budgets (scripts/lab-run-report.ts). It does not build: run `vp build` first. It is
// not part of `check`, because timings are noisy. An error in a run is printed as `lab-run: <message>` and exits 1 with no report.
import { type ChildProcess, spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { cpus, release } from 'node:os'
import { resolve } from 'node:path'
import { chromium, devices, type Page } from '@playwright/test'
import { BUDGETS, INTERACTIONS, judge, type RunResult } from './lab-run-report.ts'

/** The port of the lab's own server. The ticket names 4174; LAB_PORT moves it when that port is in use. */
const PORT = Number(process.env['LAB_PORT'] ?? 4174)
/** The ticket's profile asks for no motion setting, so a run keeps the phone's default, which loads the opening page's motion chunk
 *  and film. LAB_REDUCED_MOTION=1 asks for reduced motion instead, the setting the owner's budgets were measured at on 2026-12-08. */
const REDUCED_MOTION = process.env['LAB_REDUCED_MOTION'] === '1'
const RUNS = 5
const START_HEADING = 'What do you need today?'

function fail(message: string, server?: ChildProcess): never {
  console.error(message)
  server?.kill()
  process.exit(1)
}

// 1. out/ must be a build of the commit at HEAD.
const NO_META = 'lab-run: out/index.html has no build-commit meta. Run vp build first.'
const indexPath = resolve('out', 'index.html')
if (!existsSync(indexPath)) fail(NO_META)
const metaTag = /<meta[^>]*name="build-commit"[^>]*>/.exec(readFileSync(indexPath, 'utf8'))?.[0]
const buildCommit = metaTag === undefined ? undefined : /content="([^"]*)"/.exec(metaTag)?.[1]
if (buildCommit === undefined || buildCommit === '') fail(NO_META)
const head = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).stdout.trim()
const builtAt = buildCommit.split('-dirty')[0] ?? buildCommit
if (builtAt !== head) fail(`lab-run: out/ was built at ${buildCommit}, not at ${head}. Run vp build first.`)

// 2. The server, with gzip.
const server = spawn('node', ['scripts/serve-out.ts'], {
  env: { ...process.env, PORT: String(PORT), SERVE_OUT_GZIP: '1' },
  stdio: ['ignore', 'pipe', 'pipe'],
})
const NOT_STARTED = `lab-run: serve-out did not start on port ${PORT}.`
let ready = false
await new Promise<void>((done) => {
  let heard = ''
  const timer = setTimeout(() => fail(NOT_STARTED, server), 15_000)
  server.stdout?.on('data', (chunk: Buffer) => {
    heard += chunk.toString()
    if (heard.includes(`serve-out listening on http://127.0.0.1:${PORT}`)) {
      ready = true
      clearTimeout(timer)
      done()
    }
  })
  server.on('exit', () => {
    if (ready) return
    clearTimeout(timer)
    fail(NOT_STARTED)
  })
})

const ORIGIN = `http://127.0.0.1:${PORT}/`
const PHONE = devices['Pixel 5']

type Gathered = { lcp: number; cls: number; events: { id: number; duration: number }[] }

declare global {
  interface Window {
    lab: Gathered
  }
}

/** Reads the three observers the init script keeps. */
const gathered = (page: Page): Promise<Gathered> => page.evaluate(() => window.lab)

async function oneRun(browser: Awaited<ReturnType<typeof chromium.launch>>): Promise<RunResult> {
  const context = await browser.newContext({ ...PHONE, reducedMotion: REDUCED_MOTION ? 'reduce' : 'no-preference' })
  try {
    const page = await context.newPage()
    await page.clock.setFixedTime(new Date('2026-12-02T12:00:00'))
    const cdp = await context.newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await cdp.send('Network.enable')
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: 200_000,
      uploadThroughput: 93_750,
    })
    let wireBytes = 0
    let counting = true
    cdp.on('Network.loadingFinished', (event: { encodedDataLength: number }) => {
      if (counting) wireBytes += event.encodedDataLength
    })
    const requests: RunResult['requests'] = []
    page.on('request', (request) => {
      requests.push({ type: request.resourceType(), path: new URL(request.url()).pathname })
    })
    await page.addInitScript(() => {
      const lab: Gathered = { lcp: 0, cls: 0, events: [] }
      window.lab = lab
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) lab.lcp = entry.startTime
      }).observe({ type: 'largest-contentful-paint', buffered: true })
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const value: unknown = Reflect.get(entry, 'value')
          if (typeof value === 'number' && Reflect.get(entry, 'hadRecentInput') === false) lab.cls += value
        }
      }).observe({ type: 'layout-shift', buffered: true })
      // The type of the options does not list the threshold, which the event timing API reads.
      const eventOptions: PerformanceObserverInit = { type: 'event', buffered: true }
      Reflect.set(eventOptions, 'durationThreshold', 16)
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const id: unknown = Reflect.get(entry, 'interactionId')
          if (typeof id === 'number' && id > 0) lab.events.push({ id, duration: entry.duration })
        }
      }).observe(eventOptions)
    })

    // 5. The first load: the opening page, which the person sees first. The page is read when its own button is there and the network
    //    has settled, then for a second more.
    await page.goto(ORIGIN)
    const skip = page.getByRole('button', { name: 'Skip to the app', exact: true })
    await skip.waitFor({ state: 'visible', timeout: 30_000 })
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)
    const loaded = await gathered(page)
    counting = false
    // The opening page is passed with its own button, then the eight taps begin on Start.
    await skip.tap()
    await page.getByRole('heading', { level: 1, name: START_HEADING }).waitFor({ state: 'visible' })
    await page.waitForTimeout(300)

    // 6. The eight taps.
    for (const step of INTERACTIONS) {
      await page.getByRole('button', { name: step.press, exact: true }).tap()
      await page.getByRole('heading', { level: 1, name: step.heading }).waitFor({ state: 'visible' })
      await page.waitForTimeout(300)
    }
    await page.waitForTimeout(500)

    // 7. The full sum of shifts and the longest interaction.
    const end = await gathered(page)
    const longest = new Map<number, number>()
    for (const event of end.events) longest.set(event.id, Math.max(longest.get(event.id) ?? 0, event.duration))
    return {
      lcpMs: loaded.lcp,
      inpMs: longest.size === 0 ? 0 : Math.max(...longest.values()),
      cls: end.cls,
      clsBeforeInput: loaded.cls,
      wireBytes,
      requests,
    }
  } finally {
    await context.close()
  }
}

// 3. Five runs. The server is stopped on every way out: a launch that fails, a run that fails, a browser that will not close.
const runs: RunResult[] = []
let chromiumVersion = 'unknown'
try {
  const browser = await chromium.launch({ args: process.platform === 'darwin' ? ['--use-angle=metal'] : [] })
  try {
    for (let index = 0; index < RUNS; index += 1) runs.push(await oneRun(browser))
    chromiumVersion = browser.version()
  } finally {
    await browser.close().catch(() => undefined)
  }
} catch (error) {
  fail(`lab-run: ${error instanceof Error ? error.message : String(error)}`, server)
}
server.kill()

// 9. Judge, write the report, print the five lines.
const judged = judge(runs)
const packageJson: unknown = JSON.parse(
  readFileSync(resolve('node_modules', '@playwright', 'test', 'package.json'), 'utf8'),
)
const playwrightVersion =
  typeof packageJson === 'object' && packageJson !== null && 'version' in packageJson
    ? String(packageJson.version)
    : 'unknown'
const report = {
  commit: head,
  buildCommit,
  at: new Date().toISOString(),
  tool: { playwright: playwrightVersion, chromium: chromiumVersion, node: process.version },
  host: { cpu: cpus()[0]?.model ?? 'unknown', cores: cpus().length, platform: process.platform, release: release() },
  device: {
    profile: 'Pixel 5',
    viewport: PHONE.viewport,
    deviceScaleFactor: PHONE.deviceScaleFactor,
    userAgent: PHONE.userAgent,
    touch: true,
    reducedMotion: REDUCED_MOTION,
  },
  cpuSlowdown: 4,
  network: { downKbps: 1600, upKbps: 750, rttMs: 150, compression: 'gzip level 9' },
  interactions: INTERACTIONS.map((step) => step.press),
  runs,
  judged,
  budgets: BUDGETS,
}
mkdirSync(resolve('artifacts', 'lab-run'), { recursive: true })
const file = resolve('artifacts', 'lab-run', `lab-run-${head}${REDUCED_MOTION ? '-reduced-motion' : ''}.json`)
writeFileSync(file, `${JSON.stringify(report, null, 2)}\n`)

const line = (label: string, value: string, budget: string, verdict: string) =>
  console.log(`${label.padEnd(9)} ${value.padStart(14)}  budget ${budget.padStart(14)}  ${verdict}`)
line('LCP', `${judged.lcpMs} ms`, `${BUDGETS.lcpMs} ms`, judged.verdicts.lcp)
line('INP', `${judged.inpMs} ms`, `${BUDGETS.inpMs} ms`, judged.verdicts.inp)
line('CLS', String(judged.cls), String(BUDGETS.cls), judged.verdicts.cls)
line('size', `${judged.wireBytes} B`, `${BUDGETS.firstLoadBytes} B`, judged.verdicts.size)
line('requests', String(judged.requestCount), String(BUDGETS.requests), judged.verdicts.requests)
console.log(`lab-run: report written to ${file}`)
process.exit(judged.overrun ? 1 : 0)
