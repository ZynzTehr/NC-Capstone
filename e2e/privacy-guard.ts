// e2e/privacy-guard.ts
import { readdirSync } from 'node:fs'
import { test as base, expect, type Page, type Request, type Response } from '@playwright/test'
import { CONTENT_SECURITY_POLICY, REFERRER_POLICY } from '../scripts/policy.ts'
import { seedForms, seeds } from './seeds.ts'

export type Guard = {
  /** Runs the body as a named step, then check(). */
  step(name: string, body: () => Promise<void>): Promise<void>
  /** Every problem seen so far and found now. Empty when clean. Each entry is '<code>: <detail>'. */
  problems(): Promise<string[]>
  /** Fails the test when problems() is not empty, and prints every entry. */
  check(): Promise<void>
}

function filesUnder(dir: string, prefix: string, found: Set<string>): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) filesUnder(`${dir}/${entry.name}`, `${prefix}${entry.name}/`, found)
    else found.add(`${prefix}${entry.name}`)
  }
}

type PageState = {
  cookie: string
  local: [string, string][]
  session: [string, string][]
  databases: string[]
  caches: string[]
  registrations: number
  windowName: string
  opfs: string[]
  state: unknown
  title: string
  skipped: string[]
}

const STATE_KEYS = ['app', 'screen', 'load']

function stateProblem(state: unknown): string | null {
  if (state === null) return null
  if (typeof state !== 'object' || Array.isArray(state)) return 'history.state is not an object'
  const keys = Object.keys(state)
  if (keys.length !== STATE_KEYS.length || !STATE_KEYS.every((key) => keys.includes(key)))
    return `history.state keys are ${keys.join(',')}`
  const screen: unknown = Reflect.get(state, 'screen')
  const load: unknown = Reflect.get(state, 'load')
  if (Reflect.get(state, 'app') !== true) return 'history.state.app is not true'
  if (typeof screen !== 'string' || !/^[a-z][a-z-]{0,39}$/.test(screen))
    return 'history.state.screen has the wrong form'
  if (typeof load !== 'string' || !/^[A-Za-z0-9_-]{8,64}$/.test(load)) return 'history.state.load has the wrong form'
  return null
}

async function readPage(page: Page): Promise<PageState | null> {
  try {
    return await page.evaluate(async (): Promise<PageState> => {
      const skipped: string[] = []
      // A surface the browser offers but refuses to read is skipped and named, like one it does not offer.
      let databases: string[] = []
      try {
        if ('databases' in indexedDB) databases = (await indexedDB.databases()).map((db) => db.name ?? '')
        else skipped.push('storage-indexeddb')
      } catch {
        skipped.push('storage-indexeddb')
      }
      let cacheKeys: string[] = []
      try {
        if ('caches' in window) cacheKeys = await caches.keys()
        else skipped.push('storage-cache')
      } catch {
        skipped.push('storage-cache')
      }
      let registrations = 0
      try {
        if ('serviceWorker' in navigator) registrations = (await navigator.serviceWorker.getRegistrations()).length
        else skipped.push('storage-service-worker')
      } catch {
        skipped.push('storage-service-worker')
      }
      const opfs: string[] = []
      try {
        if ('storage' in navigator && 'getDirectory' in navigator.storage) {
          const root = await navigator.storage.getDirectory()
          for await (const [name] of root.entries()) opfs.push(name)
        } else skipped.push('storage-opfs')
      } catch {
        skipped.push('storage-opfs')
      }
      return {
        cookie: document.cookie,
        local: Object.entries(localStorage),
        session: Object.entries(sessionStorage),
        databases,
        caches: cacheKeys,
        registrations,
        windowName: window.name,
        opfs,
        state: history.state as unknown,
        title: document.title,
        skipped,
      }
    })
  } catch {
    return null
  }
}

export const test = base.extend<{ guard: Guard; autoCheck: boolean; extraPaths: string[] }>({
  autoCheck: [true, { option: true }],
  extraPaths: [[], { option: true }],
  guard: [
    async ({ context, page, baseURL, autoCheck, extraPaths }, use, testInfo) => {
      const siteOrigin = new URL(baseURL ?? 'http://127.0.0.1:4173').origin
      const outFiles = new Set<string>()
      filesUnder('out', '/', outFiles)
      const seen = new Set<string>()
      const pending: Promise<void>[] = []
      const add = (code: string, detail: string) => seen.add(`${code}: ${detail}`)
      const formsOfSeeds = seeds.flatMap((seed) => seedForms(seed))
      const scanSeeds = (where: string, text: string) => {
        for (const form of formsOfSeeds) if (text.includes(form)) add('seed', `${form} in ${where}`)
      }
      const skippedNamed = new Set<string>()

      await context.route('**/*', async (route) => {
        let origin = ''
        try {
          origin = new URL(route.request().url()).origin
        } catch {
          origin = ''
        }
        if (origin === siteOrigin) await route.continue()
        else await route.abort()
      })

      // A navigation whose frame is not available yet belongs to a window the app page just opened.
      const isPopupNavigation = (request: Request): boolean => {
        if (!request.isNavigationRequest()) return false
        try {
          const frame = request.frame()
          return frame.parentFrame() === null && frame.page() !== page
        } catch {
          return true
        }
      }

      context.on('request', (request: Request) => {
        pending.push(
          (async () => {
            const url = request.url()
            let parsed: URL | null = null
            try {
              parsed = new URL(url)
            } catch {
              parsed = null
            }
            const sameOrigin = parsed !== null && parsed.origin === siteOrigin
            if (!sameOrigin && !isPopupNavigation(request)) add('request-other-host', url)
            if (request.method() !== 'GET') add('request-method', `${request.method()} ${url}`)
            if (parsed !== null && parsed.search !== '') add('request-query', url)
            const body = request.postData()
            if (body !== null) {
              add('request-body', url)
              scanSeeds('a request body', body)
            }
            if (parsed !== null && sameOrigin) {
              const path = parsed.pathname
              if (path !== '/' && path !== '/favicon.ico' && !outFiles.has(path) && !extraPaths.includes(path)) {
                add('request-path', path)
              }
            }
            const headers = await request.allHeaders()
            if (headers['referer'] !== undefined) add('request-referer', url)
            if (headers['cookie'] !== undefined) add('request-cookie', url)
            scanSeeds('a request URL', url)
            for (const value of Object.values(headers)) scanSeeds('a request header', value)
          })(),
        )
      })

      context.on('response', (response: Response) => {
        pending.push(
          (async () => {
            const url = response.url()
            let parsed: URL | null = null
            try {
              parsed = new URL(url)
            } catch {
              parsed = null
            }
            const headers = await response.allHeaders()
            const allowed404 =
              parsed !== null && (parsed.pathname === '/favicon.ico' || extraPaths.includes(parsed.pathname))
            if (response.status() !== 200 && !(response.status() === 404 && allowed404)) {
              add('response-status', `${response.status()} ${url}`)
            }
            if (parsed !== null && parsed.origin === siteOrigin) {
              if (headers['content-security-policy'] !== CONTENT_SECURITY_POLICY) add('response-policy', url)
              if (headers['referrer-policy'] !== REFERRER_POLICY) add('response-referrer-policy', url)
            }
            if (headers['set-cookie'] !== undefined) add('response-set-cookie', url)
          })(),
        )
      })

      page.on('websocket', (socket) => add('websocket', socket.url()))
      page.on('download', (download) => add('download', download.url()))
      page.on('console', (message) => {
        let listedPath = false
        try {
          listedPath = extraPaths.includes(new URL(message.location().url).pathname)
        } catch {
          listedPath = false
        }
        const listed404 = listedPath && message.text().startsWith('Failed to load resource')
        if (!listed404 && (message.type() === 'error' || message.type() === 'warning')) {
          add('console', `${message.type()}: ${message.text()}`)
        }
        scanSeeds('a console message', message.text())
      })
      page.on('pageerror', (error) => add('page-error', error.message))
      await page.exposeBinding('__guardViolation', (_source, detail: string) => {
        add('policy-violation', detail)
      })
      await page.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', (event) => {
          const binding: unknown = Reflect.get(window, '__guardViolation')
          if (typeof binding === 'function') binding(`${event.violatedDirective} ${event.blockedURI}`)
        })
      })

      const problems = async (): Promise<string[]> => {
        await Promise.allSettled(pending)
        const now = new Set(seen)
        const addNow = (code: string, detail: string) => now.add(`${code}: ${detail}`)
        const url = page.url()
        if (url !== 'about:blank') {
          let path = ''
          try {
            path = new URL(url).pathname
          } catch {
            path = ''
          }
          const allowedExtra = url === `${siteOrigin}${path}` && extraPaths.includes(path)
          if (url !== `${siteOrigin}/` && !allowedExtra) addNow('url', url)
          scanSeedsInto(addNow, 'the page URL', url)
        }
        if (url.startsWith(siteOrigin)) {
          const state = await readPage(page)
          if (state === null) addNow('page-read', 'the page could not be read, so its storage was not checked')
          else {
            const bad = stateProblem(state.state)
            if (bad !== null) addNow('history-state', bad)
            scanSeedsInto(addNow, 'history.state', JSON.stringify(state.state))
            scanSeedsInto(addNow, 'the page title', state.title)
            const cookies = await context.cookies()
            if (state.cookie !== '' || cookies.length > 0)
              addNow('storage-cookie', state.cookie || cookies.length + ' cookie(s)')
            scanSeedsInto(addNow, 'a cookie', state.cookie)
            if (state.local.length > 0) addNow('storage-local', `${state.local.length} entries`)
            if (state.session.length > 0) addNow('storage-session', `${state.session.length} entries`)
            for (const [key, value] of [...state.local, ...state.session])
              scanSeedsInto(addNow, 'a storage entry', `${key}=${value}`)
            if (state.databases.length > 0) addNow('storage-indexeddb', state.databases.join(','))
            if (state.caches.length > 0) addNow('storage-cache', state.caches.join(','))
            if (state.registrations > 0 || context.serviceWorkers().length > 0)
              addNow('storage-service-worker', 'registered')
            if (state.windowName !== '') addNow('storage-window-name', state.windowName)
            if (state.opfs.length > 0) addNow('storage-opfs', state.opfs.join(','))
            for (const name of [...state.databases, ...state.caches, ...state.opfs, state.windowName]) {
              scanSeedsInto(addNow, 'a storage name', name)
            }
            for (const name of state.skipped) skippedNamed.add(name)
          }
        }
        return [...now]
      }

      const scanSeedsInto = (addNow: (code: string, detail: string) => void, where: string, text: string) => {
        for (const form of formsOfSeeds) if (text.includes(form)) addNow('seed', `${form} in ${where}`)
      }

      const check = async (): Promise<void> => {
        const found = await problems()
        for (const name of skippedNamed) {
          if (!testInfo.annotations.some((a) => a.type === 'guard-skipped' && a.description === name)) {
            testInfo.annotations.push({ type: 'guard-skipped', description: name })
          }
        }
        if (found.length > 0) throw new Error(`privacy guard found ${found.length} problem(s):\n${found.join('\n')}`)
      }

      const guard: Guard = {
        step: async (name, body) => {
          await test.step(name, body)
          await check()
        },
        problems,
        check,
      }

      await use(guard)
      if (autoCheck) await check()
    },
    { auto: true },
  ],
})
export { expect }
