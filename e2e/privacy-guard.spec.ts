// e2e/privacy-guard.spec.ts
import { readdirSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { expect, missingCallFailures, test } from './accessibility-fixture.ts'
import { autoCheckFailures, seedFormsIn, stateTextForSeeds, type Page } from './privacy-guard.ts'
import { CONTENT_SECURITY_POLICY } from '../scripts/policy.ts'
import { seedForms, seeds, seedSearchForms } from './seeds.ts'
import { watchAudit } from './support/audit-watch.ts'
import { MODEL_HOSTS } from './support/model-hosts.ts'
import { seededJourney } from './support/seeded-journey.ts'

const has = (list: string[], code: string) => list.some((entry) => entry.startsWith(`${code}:`))

test('seeded journey', async ({ page, guard, a11y, baseURL }) => {
  test.setTimeout(180_000)
  await seededJourney(page, guard, a11y, `${new URL(baseURL ?? 'http://127.0.0.1:4173').origin}/`)
})

test('reload keeps every storage surface empty', async ({ page, guard, a11y }) => {
  await page.goto('/')
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(await guard.problems()).toEqual([]) // G2
  await a11y.check('start/empty')
})

const serveRanged = async (page: Page, path: string): Promise<void> => {
  await page.route(`**${path}`, (route) => route.fulfill({ status: 206, contentType: 'video/mp4', body: 'x' }))
  await page.goto('/')
  const answered = page.waitForResponse((response) => response.url().endsWith(path))
  await page.evaluate((address) => {
    const film = document.createElement('video')
    film.src = address
    document.body.append(film)
    film.load()
  }, path)
  await answered
}

test.describe('self-tests', () => {
  test.use({ autoCheck: false })
  test.beforeEach(({ a11y }) => a11y.notApplicable('guard self-test'))

  const pageCases: [string, string, string][] = [
    ['G3', 'local', 'storage-local'],
    ['G4', 'session', 'storage-session'],
    ['G5', 'cookie', 'storage-cookie'],
    ['G6', 'indexeddb', 'storage-indexeddb'],
    ['G7', 'cache', 'storage-cache'],
    ['G8', 'name', 'storage-window-name'],
    ['G9', 'opfs', 'storage-opfs'],
    ['G11', 'extra-key', 'history-state'],
    ['G12', 'bad-screen', 'history-state'],
  ]
  for (const [id, action, expected] of pageCases) {
    test(`${id} ${expected}`, async ({ page, guard, browserName }) => {
      test.fail(browserName === 'webkit' && id === 'G9', 'WebKit refuses the storage API on a local address')
      await page.goto('/')
      await page.evaluate(async (what) => {
        if (what === 'local') localStorage.setItem('k', 'v')
        else if (what === 'session') sessionStorage.setItem('k', 'v')
        else if (what === 'cookie') document.cookie = 'k=v'
        else if (what === 'indexeddb') {
          await new Promise<void>((resolve) => {
            const request = indexedDB.open('k')
            request.addEventListener('success', () => resolve())
            request.addEventListener('error', () => resolve())
          })
        } else if (what === 'cache') await caches.open('k')
        else if (what === 'name') window.name = 'k'
        else if (what === 'opfs') {
          const root = await navigator.storage.getDirectory()
          await root.getFileHandle('k', { create: true })
        } else if (what === 'extra-key') {
          history.pushState({ app: true, screen: 'start', load: 'abcdefgh', cash: 1 }, '')
        } else history.pushState({ app: true, screen: 'Start Screen', load: 'abcdefgh' }, '')
      }, action)
      await expect.poll(async () => has(await guard.problems(), expected)).toBe(true)
    })
  }

  test('G10 an allowed history state is not a problem', async ({ page, guard }) => {
    await page.goto('/')
    await page.evaluate(() => history.pushState({ app: true, screen: 'start', load: 'aabbccddeeff0011' }, ''))
    expect(await guard.problems()).toEqual([])
  })

  test('G49 the page own load id is blanked, a planted one holding a seed form is not', async ({ page, guard }) => {
    await page.goto('/')
    const own = await page.evaluate(() => String(Reflect.get(Object(history.state), 'load')))
    await page.evaluate((load) => history.pushState({ app: true, screen: 'start', load }, ''), own)
    expect(await guard.problems()).toEqual([])
    await page.evaluate(() => history.pushState({ app: true, screen: 'start', load: 'a361000417070000' }, ''))
    expect(has(await guard.problems(), 'seed')).toBe(true)
  })

  for (const address of ['/a', '#a', '?a=1']) {
    test(`G13 pushState with ${address} is a url problem`, async ({ page, guard }) => {
      await page.goto('/')
      await page.evaluate((a) => history.pushState(null, '', a), address)
      expect(has(await guard.problems(), 'url')).toBe(true)
    })
  }

  test('G14 a query string is a request-query problem', async ({ page, guard }) => {
    await page.goto('/?x=1')
    expect(has(await guard.problems(), 'request-query')).toBe(true)
  })

  test('G15 a form post is blocked by the policy', async ({ page, guard }) => {
    await page.goto('/')
    await page.evaluate(() => {
      const form = document.createElement('form')
      form.method = 'post'
      form.action = '/'
      document.body.append(form)
      form.submit()
    })
    await expect.poll(async () => has(await guard.problems(), 'policy-violation')).toBe(true)
  })

  test('G16 fetch is blocked by the policy', async ({ page, guard }) => {
    await page.goto('/')
    await page.evaluate(() => fetch('/').catch(() => undefined))
    await expect.poll(async () => has(await guard.problems(), 'policy-violation')).toBe(true)
  })

  test('G17 an image from another host is blocked by the policy', async ({ page, guard }) => {
    await page.goto('/')
    await page.evaluate(() => {
      const img = document.createElement('img')
      img.src = 'https://other.invalid/p.png'
      document.body.append(img)
    })
    await expect.poll(async () => has(await guard.problems(), 'policy-violation')).toBe(true)
  })

  test.describe('a ranged answer', () => {
    // The paths are listed so the request-path check stays quiet and the status check is the only one these rows read.
    test.use({ extraPaths: ['/landing/a.mp4', '/assets/a.mp4', '/landing/a.webp'] })
    test('G52 a 206 for a .mp4 under /landing/ is no response-status problem', async ({ page, guard }) => {
      await serveRanged(page, '/landing/a.mp4')
      expect(has(await guard.problems(), 'response-status')).toBe(false)
    })
    for (const path of ['/assets/a.mp4', '/landing/a.webp']) {
      test(`G52b a 206 for ${path} is a response-status problem`, async ({ page, guard }) => {
        await serveRanged(page, path)
        await expect.poll(async () => has(await guard.problems(), 'response-status')).toBe(true)
      })
    }
  })

  test('G18 navigating the app page to another host is a problem', async ({ page, guard }) => {
    await page.goto('/')
    await page.goto('https://other.invalid/').catch(() => undefined)
    expect(has(await guard.problems(), 'request-other-host')).toBe(true)
  })

  test('G19 a popup to another host is aborted and not a problem', async ({ page, guard, context, browserName }) => {
    test.fail(browserName === 'webkit', 'WebKit sends a Referer on a scripted popup navigation')
    await page.goto('/')
    const failed = context.waitForEvent('requestfailed', {
      predicate: (r) => r.url().startsWith('https://other.invalid/'),
    })
    await page.evaluate(() => {
      open('https://other.invalid/a', '_blank', 'noopener,noreferrer')
    })
    await failed
    const found = await guard.problems()
    expect(has(found, 'request-other-host')).toBe(false)
    expect(has(found, 'request-referer')).toBe(false)
    expect(has(found, 'request-path')).toBe(false)
  })

  test('G20 a missing path is a request-path and response-status problem', async ({ page, guard }) => {
    await page.goto('/no-such-page')
    const found = await guard.problems()
    expect(has(found, 'request-path')).toBe(true)
    expect(has(found, 'response-status')).toBe(true)
  })

  test.describe('with the path listed', () => {
    test.use({ extraPaths: ['/no-such-page'] })
    test('G21 a listed missing path is no problem', async ({ page, guard }) => {
      await page.goto('/no-such-page')
      expect(await guard.problems()).toEqual([])
    })
  })

  for (const method of ['error', 'warn'] as const) {
    test(`G22 console.${method} is a console problem`, async ({ page, guard }) => {
      await page.goto('/')
      await page.evaluate((m) => console[m]('x'), method)
      await expect.poll(async () => has(await guard.problems(), 'console')).toBe(true)
    })
  }

  test('G23 an uncaught error is a page-error problem', async ({ page, guard }) => {
    await page.goto('/')
    await page.evaluate(() => {
      setTimeout(() => {
        throw new Error('boom')
      }, 0)
    })
    await expect.poll(async () => has(await guard.problems(), 'page-error')).toBe(true)
  })

  test('G24 a seed in storage is a storage-session and seed problem', async ({ page, guard }) => {
    await page.goto('/')
    await page.evaluate(() => sessionStorage.setItem('k', 'SEED-LABEL-KQ7'))
    const found = await guard.problems()
    expect(has(found, 'storage-session')).toBe(true)
    expect(has(found, 'seed')).toBe(true)
  })

  test('G25 a base64 seed in history.state is a seed problem', async ({ page, guard }) => {
    await page.goto('/')
    await page.evaluate(() => history.pushState({ app: true, screen: 'start', load: 'NzMxLjE5' }, ''))
    expect(has(await guard.problems(), 'seed')).toBe(true)
  })

  test('G26 integer cents in the title is a seed problem', async ({ page, guard }) => {
    await page.goto('/')
    await page.evaluate(() => {
      document.title = 'Cost 73119'
    })
    expect(has(await guard.problems(), 'seed')).toBe(true)
  })

  test('G27 a seed in the query is a request-query and seed problem', async ({ page, guard }) => {
    await page.goto('/?q=SEED-LABEL-KQ7')
    const found = await guard.problems()
    expect(has(found, 'request-query')).toBe(true)
    expect(has(found, 'seed')).toBe(true)
  })

  test('G28 seedForms lists the forms', () => {
    expect(seeds.map((seed) => seedForms(seed))).toEqual([
      ['731.19', 'NzMxLjE5', '73119'],
      ['268.43', 'MjY4LjQz', '26843'],
      ['SEED-LABEL-KQ7', 'U0VFRC1MQUJFTC1LUTc='],
      ['SEED-TIME-R4', 'U0VFRC1USU1FLVI0'],
      ['417.07', 'NDE3LjA3', '41707'],
      ['113.61', 'MTEzLjYx', '11361'],
      ['592.83', 'NTkyLjgz', '59283'],
      ['186.57', 'MTg2LjU3', '18657'],
      ['SEED-NOTE-W9', 'U0VFRC1OT1RFLVc5'],
      ['905.31', 'OTA1LjMx', '90531'],
      ['614.28', 'NjE0LjI4', '61428'],
      ['473.19', 'NDczLjE5', '47319'],
      ['106.43', 'MTA2LjQz', '10643'],
      ['781.56', 'NzgxLjU2', '78156'],
      ['SEED-LABEL-ZM3', 'U0VFRC1MQUJFTC1aTTM='],
      ['429.74', 'NDI5Ljc0', '42974'],
      ['SEED-LABEL-ZN8', 'U0VFRC1MQUJFTC1aTjg='],
      ['345.67', 'MzQ1LjY3', '34567'],
      ['352.64', 'MzUyLjY0', '35264'],
      ['149.82', 'MTQ5Ljgy', '14982'],
      ['412.77', 'NDEyLjc3', '41277'],
      ['538.61', 'NTM4LjYx', '53861'],
      ['SEED-TIME-U9', 'U0VFRC1USU1FLVU5'],
      ['94401', 'OTQ0MDE='],
      ['318.24', 'MzE4LjI0', '31824'],
      ['142.65', 'MTQyLjY1', '14265'],
      ['227.18', 'MjI3LjE4', '22718'],
      ['605.37', 'NjA1LjM3', '60537'],
      ['SEED-BILL-V6', 'U0VFRC1CSUxMLVY2'],
      ['SEED-ASK-M9', 'U0VFRC1BU0stTTk='],
    ])
  })
})

test.describe('G50 and G51 the model hosts are blocked and counted', () => {
  test.use({ autoCheck: false })
  test.beforeEach(({ a11y }) => a11y.notApplicable('guard self-test'))

  for (const host of MODEL_HOSTS) {
    test(`G50 a page that goes to ${host} is blocked, counted and reported`, async ({ page, guard }) => {
      const audit = await watchAudit(page)
      await page.goto('/')
      await expect(page.goto(`https://${host}/v1/models`)).rejects.toThrow()
      expect(audit.attempts).toEqual([`https://${host}/v1/models`])
      expect(has(await guard.problems(), 'request-other-host')).toBe(true)
    })

    test(`G51 a POST to ${host} with a seed is stopped by the policy, counted and not reported as a body`, async ({
      page,
      guard,
    }) => {
      const audit = await watchAudit(page)
      await page.goto('/')
      await page.evaluate(
        (address) => fetch(address, { method: 'POST', body: 'SEED-LABEL-KQ7' }).catch(() => undefined),
        `https://${host}/v1/chat`,
      )
      await expect.poll(async () => has(await guard.problems(), 'policy-violation')).toBe(true)
      await expect.poll(() => audit.attempts).toContain(`https://${host}/v1/chat`)
      const found = await guard.problems()
      expect(has(found, 'seed')).toBe(false)
      expect(has(found, 'request-body')).toBe(false)
    })
  }
})

test('G47 a seed form glued to letters or digits is found', ({ a11y }) => {
  a11y.notApplicable('G47 reads text and opens no page')
  for (const text of ['a73119', 'id41707', '4170700', '%3A41707', 'x113.61y']) {
    expect(seedFormsIn(text).length, text).toBeGreaterThan(0)
  }
})

const state = (extra: object, load: string) => JSON.stringify({ app: true, screen: 'start', load, ...extra })

test('G48 only the page own load id is blanked from a history state before the scan', ({ a11y }) => {
  a11y.notApplicable('G48 reads text and opens no page')
  const own = new Set(['a361000417070000', '4170736100000000', '0123456789abcdef', 'a3610000000000bb'])
  expect(seedFormsIn(stateTextForSeeds(state({}, 'a361000417070000'), own))).toEqual([])
  expect(seedFormsIn(stateTextForSeeds(state({}, '4170736100000000'), own))).toEqual([])
  expect(seedFormsIn(stateTextForSeeds(state({ extra: '73119' }, '0123456789abcdef'), own)).length).toBeGreaterThan(0)
  expect(seedFormsIn(stateTextForSeeds(state({}, 'NzMxLjE5ZmZmZmZm'), own)).length).toBeGreaterThan(0)
  expect(seedFormsIn(stateTextForSeeds(state({}, 'a3610000000000bb'), own))).toEqual([])
  // A 16 hex value the page did not write is scanned as it is.
  expect(seedFormsIn(stateTextForSeeds(state({}, 'a361000417070000'), new Set())).length).toBeGreaterThan(0)
  expect(
    seedFormsIn(stateTextForSeeds(state({}, 'a361000417070000'), new Set(['0000000000000000']))).length,
  ).toBeGreaterThan(0)
})

test.describe('an automatic check', () => {
  test.describe.configure({ mode: 'serial' })
  test.beforeEach(({ a11y }) => a11y.notApplicable('guard self-test'))
  test('G29 fails the test in teardown when the body plants a violation', async ({ page }) => {
    test.fail()
    await page.goto('/')
    await page.evaluate(() => localStorage.setItem('k', 'v'))
  })
  test('G29 the failure came from the fixture teardown and names the surface', () => {
    const named = autoCheckFailures.filter(
      (message) => message.startsWith('privacy guard found') && message.includes('storage-local'),
    )
    expect(named).toHaveLength(1)
  })
})

test.describe('the accessibility fixture', () => {
  test.describe.configure({ mode: 'serial' })
  test('a test that calls neither check nor notApplicable fails in teardown', async ({ page }) => {
    test.fail()
    await page.goto('/')
  })
  test('the failure is the fixture message', ({ a11y }) => {
    a11y.notApplicable('reads the failures of the test before it')
    expect(missingCallFailures).toEqual(['this test called neither a11y.check nor a11y.notApplicable'])
  })
})

const OPEN_POLICY = 'default-src *; connect-src *'

/** Serves the start page with changed headers, so the planted request or response is not stopped by the policy. */
async function changeDocument(page: Page, change: (headers: Record<string, string>) => Record<string, string>) {
  await page.route('http://127.0.0.1:4173/', async (route) => {
    const response = await route.fetch()
    await route.fulfill({ response, headers: change(response.headers()) })
  })
}
const permissive = (headers: Record<string, string>) => ({ ...headers, 'content-security-policy': OPEN_POLICY })

test.describe('review fixes: every code can fail', () => {
  test.use({ autoCheck: false })
  test.beforeEach(({ a11y }) => a11y.notApplicable('guard self-test'))

  test('G31 request-referer and request-cookie', async ({ page, guard }) => {
    await page.setExtraHTTPHeaders({ referer: 'http://127.0.0.1:4173/earlier', cookie: 'a=b' })
    await page.goto('/')
    const found = await guard.problems()
    expect(has(found, 'request-referer')).toBe(true)
    expect(has(found, 'request-cookie')).toBe(true)
  })

  test("G52 WebKit's random UUID playback id is skipped only on /landing/*.mp4 in WebKit, never elsewhere (PS-06)", async ({
    page,
    guard,
    browserName,
  }) => {
    const uuidWithSeed = '20ADC756-2143-4B87-AD36-6F1B8C412770'
    // On `/` (not a film), x-playback-session-id is scanned in both browsers.
    await page.setExtraHTTPHeaders({ 'x-playback-session-id': uuidWithSeed })
    await page.goto('/')
    expect(has(await guard.problems(), 'seed')).toBe(true)
    // On `/landing/*.mp4`, a valid UUID is skipped only on WebKit; a non-UUID is never skipped.
    await page.setExtraHTTPHeaders({ 'x-playback-session-id': 'not-a-uuid-41277' })
    await page.goto('/landing/door-open-540.mp4')
    expect(has(await guard.problems(), 'seed')).toBe(true)
    if (browserName === 'chromium') {
      await page.setExtraHTTPHeaders({ 'x-playback-session-id': uuidWithSeed })
      await page.goto('/landing/door-open-540.mp4')
      expect(has(await guard.problems(), 'seed')).toBe(true)
    }
  })

  test('G52b on WebKit a valid UUID x-playback-session-id on /landing/*.mp4 is not flagged as a seed (PS-06)', async ({
    page,
    guard,
    browserName,
  }) => {
    test.skip(browserName !== 'webkit', 'WebKit-only media header exemption')
    await page.goto('/')
    await page.setExtraHTTPHeaders({ 'x-playback-session-id': '20ADC756-2143-4B87-AD36-6F1B8C412770' })
    const fetched = page.waitForRequest((req) => req.url().endsWith('/landing/door-open-540.mp4'))
    await page.evaluate(() => {
      const video = document.createElement('video')
      video.muted = true
      video.preload = 'metadata'
      video.src = '/landing/door-open-540.mp4'
      video.load()
    })
    await fetched
    expect(has(await guard.problems(), 'seed')).toBe(false)
  })

  test('G32 request-method and request-body', async ({ page, guard }) => {
    await changeDocument(page, permissive)
    await page.goto('/')
    await page.evaluate(() => fetch('/', { method: 'POST', body: 'a' }).catch(() => undefined))
    await expect.poll(async () => has(await guard.problems(), 'request-body')).toBe(true)
    expect(has(await guard.problems(), 'request-method')).toBe(true)
  })

  test('G33 response-policy', async ({ page, guard }) => {
    await changeDocument(page, permissive)
    await page.goto('/')
    expect(has(await guard.problems(), 'response-policy')).toBe(true)
  })

  test('G34 response-referrer-policy', async ({ page, guard }) => {
    await changeDocument(page, (headers) =>
      Object.fromEntries(Object.entries(headers).filter(([key]) => key !== 'referrer-policy')),
    )
    await page.goto('/')
    expect(has(await guard.problems(), 'response-referrer-policy')).toBe(true)
  })

  test('G34b response-permissions-policy', async ({ page, guard }) => {
    await changeDocument(page, (headers) =>
      Object.fromEntries(Object.entries(headers).filter(([key]) => key !== 'permissions-policy')),
    )
    await page.goto('/')
    expect(has(await guard.problems(), 'response-permissions-policy')).toBe(true)
  })

  test.describe('a host that sets a cookie', () => {
    test.use({ baseURL: 'http://127.0.0.1:4392' })
    let host: Server | undefined
    test.beforeAll(async () => {
      host = createServer((_request, response) => {
        response.writeHead(200, {
          'content-type': 'text/html',
          'content-security-policy': CONTENT_SECURITY_POLICY,
          'referrer-policy': 'no-referrer',
          'set-cookie': 'a=b',
        })
        response.end('<h1>x</h1>')
      })
      await new Promise<void>((done) => host?.listen(4392, '127.0.0.1', done))
    })
    test.afterAll(() => {
      host?.close()
    })
    test('G35 response-set-cookie', async ({ page, guard }) => {
      await page.goto('/')
      expect(has(await guard.problems(), 'response-set-cookie')).toBe(true)
    })
  })

  test('G36 websocket', async ({ page, guard }) => {
    await changeDocument(page, permissive)
    await page.goto('/')
    await page.evaluate(() => {
      const socket = new WebSocket('ws://127.0.0.1:4173/ws')
      socket.addEventListener('error', () => undefined)
    })
    await expect.poll(async () => has(await guard.problems(), 'websocket')).toBe(true)
  })

  test('G37 download', async ({ page, guard }) => {
    await page.goto('/')
    const asset = readdirSync('out/assets').find((name) => name.endsWith('.js')) ?? ''
    const started = page.waitForEvent('download')
    await page.evaluate((file) => {
      const link = document.createElement('a')
      link.href = `/assets/${file}`
      link.download = 'x.js'
      document.body.append(link)
      link.click()
    }, asset)
    await started
    expect(has(await guard.problems(), 'download')).toBe(true)
  })

  test('G38 worker-src none refuses service-worker registration under the site policy (PS-04)', async ({
    page,
    context,
  }) => {
    await context.route('**/zz-sw.js', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'text/javascript',
        body: 'self.addEventListener("fetch", () => undefined)',
      }),
    )
    await page.goto('/')
    const outcome = await page.evaluate(async () => {
      try {
        await navigator.serviceWorker.register('/zz-sw.js')
        return { rejected: false, count: (await navigator.serviceWorker.getRegistrations()).length }
      } catch {
        return { rejected: true, count: (await navigator.serviceWorker.getRegistrations()).length }
      }
    })
    expect(outcome).toEqual({ rejected: true, count: 0 })
  })

  test('G38b storage-service-worker is reported when the policy is opened', async ({ page, guard, context }) => {
    await changeDocument(page, permissive)
    await context.route('**/zz-sw.js', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'text/javascript',
        body: 'self.addEventListener("fetch", () => undefined)',
      }),
    )
    await page.goto('/')
    await page.evaluate(async () => {
      await navigator.serviceWorker.register('/zz-sw.js')
      await navigator.serviceWorker.ready
    })
    expect(has(await guard.problems(), 'storage-service-worker')).toBe(true)
  })

  test('G39 storage-cookie from the context alone', async ({ page, guard, context }) => {
    await page.goto('/')
    await context.addCookies([{ name: 'k', value: 'v', url: 'http://127.0.0.1:4173', httpOnly: true }])
    expect(await page.evaluate(() => document.cookie)).toBe('')
    expect(has(await guard.problems(), 'storage-cookie')).toBe(true)
  })

  test('G40 wrapped and URL-safe seed forms are found', async ({ page, guard }) => {
    await page.goto('/')
    const loads = ['amount', 'label', 'padded'] as const
    for (const kind of loads) {
      await page.evaluate((what) => {
        const text =
          what === 'amount'
            ? btoa(JSON.stringify({ amount: 731.19 })).replaceAll('=', '')
            : what === 'label'
              ? btoa('SEED-LABEL-KQ7').replaceAll('=', '').replaceAll('+', '-').replaceAll('/', '_')
              : btoa('xxSEED-LABEL-KQ7xx').replaceAll('=', '')
        history.pushState({ app: true, screen: 'start', load: text }, '')
      }, kind)
      expect(has(await guard.problems(), 'seed')).toBe(true)
    }
  })

  test('G41 seedSearchForms finds each wrapped form', () => {
    const wrapped = [
      Buffer.from('{"amount":731.19}').toString('base64').replace(/=+$/, ''),
      Buffer.from('SEED-LABEL-KQ7').toString('base64url'),
      Buffer.from('xSEED-LABEL-KQ7 x').toString('base64url'),
      Buffer.from('xxSEED-LABEL-KQ7xx').toString('base64'),
    ]
    for (const text of wrapped) {
      expect(seeds.some((seed) => seedSearchForms(seed).some((form) => text.includes(form)))).toBe(true)
    }
  })

  test('G42 a seeded address that is covered by a clean one is still reported', async ({ page, guard }) => {
    await page.goto('/')
    await page.evaluate(() => {
      history.pushState(null, '', '/?q=731.19')
      history.pushState(null, '', '/')
    })
    expect(page.url()).toBe('http://127.0.0.1:4173/')
    const found = await guard.problems()
    expect(has(found, 'url')).toBe(true)
    expect(has(found, 'seed')).toBe(true)
  })

  test('G43 a bad history state that is covered by a clean one is still reported', async ({ page, guard }) => {
    await page.goto('/')
    await page.evaluate(() => {
      history.pushState({ app: true, screen: 'start', load: 'abcdefgh', cash: 1 }, '')
      history.replaceState(null, '')
    })
    expect(await page.evaluate(() => history.state as unknown)).toBeNull()
    expect(has(await guard.problems(), 'history-state')).toBe(true)
  })

  test('G44 a window the app opens is watched too', async ({ page, guard }) => {
    await page.goto('/')
    const [popup] = await Promise.all([
      page.waitForEvent('popup'),
      page.evaluate(() => {
        open('/')
      }),
    ])
    await popup.waitForLoadState()
    await popup.evaluate(() => {
      window.name = 'k'
      console.error('x')
    })
    const found = await guard.problems()
    expect(has(found, 'storage-window-name')).toBe(true)
    expect(has(found, 'console')).toBe(true)
  })

  test('G45 a second page of the context is watched too', async ({ page, guard, context }) => {
    await page.goto('/')
    const second = await context.newPage()
    await second.goto('/')
    await second.evaluate(() => {
      console.warn('x')
      history.pushState({ app: true, screen: 'start', load: 'abcdefgh', cash: 1 }, '')
    })
    const found = await guard.problems()
    expect(has(found, 'console')).toBe(true)
    expect(has(found, 'history-state')).toBe(true)
  })

  test('G46 checks that need no headers still run when the window closes at once', async ({
    page,
    guard,
    browserName,
  }) => {
    test.fail(browserName === 'webkit', 'the window closes before the request is seen')
    await page.goto('/')
    await page.evaluate(() => {
      const opened = open('https://other.invalid/SEED-LABEL-KQ7')
      opened?.close()
    })
    await expect.poll(async () => has(await guard.problems(), 'seed')).toBe(true)
  })

  test('PS-19 loading /?x=1#y strips the inbound query and hash on boot so location.href ends in /', async ({
    page,
  }) => {
    await page.goto('/?x=1#y')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect.poll(() => page.evaluate(() => location.href)).toMatch(/\/$/)
    expect(await page.evaluate(() => ({ search: location.search, hash: location.hash }))).toEqual({
      search: '',
      hash: '',
    })
  })

  test('PS-06 console.log/info fail the guard and message.args() objects are scanned for seeds', async ({
    page,
    guard,
  }) => {
    await page.goto('/')
    await page.evaluate(() => {
      console.info('plain info')
      console.log({ cash: 73119 })
    })
    await expect.poll(async () => has(await guard.problems(), 'seed')).toBe(true)
    const found = await guard.problems()
    expect(found.some((entry) => entry.startsWith('console: info:'))).toBe(true)
    expect(found.some((entry) => entry.startsWith('console: log:'))).toBe(true)
  })

  test('PS-06 state.load requires 16 lowercase hex chars and seedSearchForms matches integer cents base64/hex and uppercase hex', async ({
    page,
    guard,
  }) => {
    await page.goto('/')
    await page.evaluate(() => history.pushState({ app: true, screen: 'start', load: 'abcdefgh' }, ''))
    expect(has(await guard.problems(), 'history-state')).toBe(true)
    const samples = [
      Buffer.from(JSON.stringify({ cash: 73119 })).toString('base64'),
      Buffer.from('73119').toString('base64'),
      Buffer.from('73119').toString('hex'),
      Buffer.from('73119').toString('hex').toUpperCase(),
      Buffer.from('SEED-LABEL-KQ7').toString('hex').toUpperCase(),
    ]
    for (const sample of samples) {
      expect(seedFormsIn(sample).length, sample).toBeGreaterThan(0)
    }
  })

  test('PS-19b storage reads and throwing attempts are observed on default tests', async ({ page, guard }) => {
    await page.goto('/')
    await page.evaluate(() => {
      void localStorage.getItem('plan_vault_v1')
    })
    await expect.poll(async () => has(await guard.problems(), 'storage-read')).toBe(true)
    expect(
      guard.storageOps().some((op) => op.area === 'local' && op.method === 'getItem' && op.key === 'plan_vault_v1'),
    ).toBe(true)
  })
})

test.describe('allowEncryptedSave self-tests', () => {
  test.use({ autoCheck: false, allowEncryptedSave: true })
  test.beforeEach(({ a11y }) => a11y.notApplicable('guard self-test'))

  test('ES1 permits only opaque plan_vault_v1 and still catches extra keys, sessionStorage, clear, and plaintext seeds', async ({
    page,
    guard,
  }) => {
    await page.goto('/')
    await page.evaluate(() => {
      localStorage.setItem(
        'plan_vault_v1',
        JSON.stringify({ v: 1, s: 'AAAAAAAAAAAAAAAAAAAAAA', i: 'AAAAAAAAAAAAAAAA', c: 'AAAAAAAAAAAAAAAAAAAAAA' }),
      )
    })
    expect(await guard.problems()).toEqual([])

    // Plaintext seed inside plan_vault_v1 MUST still fail seed check.
    await page.evaluate(() => {
      localStorage.setItem('plan_vault_v1', JSON.stringify({ v: 1, leak: 'SEED-LABEL-KQ7' }))
    })
    expect(has(await guard.problems(), 'seed')).toBe(true)

    // Any second key in localStorage MUST fail storage-local.
    await page.evaluate(() => {
      localStorage.setItem('other_key', 'x')
    })
    expect(has(await guard.problems(), 'storage-local')).toBe(true)

    // Any sessionStorage access MUST fail storage-session.
    await page.evaluate(() => {
      sessionStorage.setItem('s', 'x')
    })
    expect(has(await guard.problems(), 'storage-session')).toBe(true)

    // localStorage.clear() MUST fail storage-clear.
    await page.evaluate(() => {
      localStorage.clear()
    })
    expect(has(await guard.problems(), 'storage-clear')).toBe(true)
  })
})
