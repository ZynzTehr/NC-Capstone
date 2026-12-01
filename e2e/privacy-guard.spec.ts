// e2e/privacy-guard.spec.ts
import { expect, test } from './privacy-guard.ts'
import { seedForms, seeds } from './seeds.ts'

const has = (list: string[], code: string) => list.some((entry) => entry.startsWith(`${code}:`))

test('seeded journey', async ({ page, guard }) => {
  await guard.step('open the start page', async () => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })
  expect(await guard.problems()).toEqual([]) // G1
  expect(page.url()).toBe('http://127.0.0.1:4173/')
  expect(await page.evaluate(() => history.state as unknown)).toBeNull()
})

test('reload keeps every storage surface empty', async ({ page, guard }) => {
  await page.goto('/')
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(await guard.problems()).toEqual([]) // G2
})

test.describe('self-tests', () => {
  test.use({ autoCheck: false })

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
    test(`${id} ${expected}`, async ({ page, guard }) => {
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
    await page.evaluate(() => history.pushState({ app: true, screen: 'start', load: 'abcdefgh' }, ''))
    expect(await guard.problems()).toEqual([])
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

  test('G18 navigating the app page to another host is a problem', async ({ page, guard }) => {
    await page.goto('/')
    await page.goto('https://other.invalid/').catch(() => undefined)
    expect(has(await guard.problems(), 'request-other-host')).toBe(true)
  })

  test('G19 a popup to another host is aborted and not a problem', async ({ page, guard, context }) => {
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
    ])
  })
})

test.describe('an automatic check', () => {
  test('G29 fails the test in teardown when the body plants a violation', async ({ page }) => {
    test.fail()
    await page.goto('/')
    await page.evaluate(() => localStorage.setItem('k', 'v'))
  })
})
