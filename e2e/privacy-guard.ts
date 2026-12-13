// e2e/privacy-guard.ts
import { readdirSync } from 'node:fs'
import { test as base, expect, type Page, type Request, type Response } from '@playwright/test'
import { CONTENT_SECURITY_POLICY, PERMISSIONS_POLICY, REFERRER_POLICY } from '../scripts/policy.ts'
import { seeds, seedSearchForms } from './seeds.ts'

export type StorageOp = {
  area: 'local' | 'session'
  method: 'getItem' | 'setItem' | 'removeItem' | 'clear' | 'key'
  key: string
  failed: boolean
}

export type Guard = {
  /** Runs the body as a named step, then check(). */
  step(name: string, body: () => Promise<void>): Promise<void>
  /** Every problem seen so far and found now. Empty when clean. Each entry is '<code>: <detail>'. */
  problems(): Promise<string[]>
  /** Fails the test when problems() is not empty, and prints every entry. */
  check(): Promise<void>
  /** Every observed localStorage/sessionStorage operation (including reads and throwing attempts). */
  storageOps(): StorageOp[]
  /** Clears recorded storage operations (used after test-fixture setup before asserting zero app access). */
  resetStorageOps(): void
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

/** The text of a history state with the page's own load id blanked, for the seed scan. The id is 16 random hex
 *  characters and can hold a short seed form by chance. Only a `load` that equals an id the page wrote in the first
 *  history write of a page load is blanked. Any other value is scanned as it is, and nothing else is blanked. */
export function stateTextForSeeds(json: string, ownLoadIds: ReadonlySet<string>): string {
  let state: unknown
  try {
    state = JSON.parse(json)
  } catch {
    return json
  }
  if (typeof state !== 'object' || state === null || Array.isArray(state)) return json
  const load: unknown = Reflect.get(state, 'load')
  if (typeof load !== 'string' || !ownLoadIds.has(load)) return json
  return JSON.stringify({ ...state, load: '' })
}

/** Every search form of every seed that the text holds. */
export function seedFormsIn(text: string): string[] {
  return seeds.flatMap((seed) => seedSearchForms(seed)).filter((form) => text.includes(form))
}

const STATE_KEYS = ['app', 'screen', 'load']
const LOAD_ID_PATTERN = /^[0-9a-f]{16}$/
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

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
  if (typeof load !== 'string' || !LOAD_ID_PATTERN.test(load)) return 'history.state.load has the wrong form'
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
      Reflect.set(window, '__guardReading', true)
      let local: [string, string][] = []
      let session: [string, string][] = []
      try {
        try {
          local = Object.entries(localStorage)
        } catch {
          skipped.push('storage-local')
        }
        try {
          session = Object.entries(sessionStorage)
        } catch {
          skipped.push('storage-session')
        }
      } finally {
        Reflect.set(window, '__guardReading', false)
      }
      return {
        cookie: document.cookie,
        local,
        session,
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

/** The message of every automatic check that failed a test's teardown. The self-test G29 reads it. */
export const autoCheckFailures: string[] = []

export const test = base.extend<{
  guard: Guard
  autoCheck: boolean
  allowEncryptedSave: boolean
  extraPaths: string[]
  siteFolder: string
}>({
  autoCheck: [true, { option: true }],
  allowEncryptedSave: [false, { option: true }],
  extraPaths: [[], { option: true }],
  siteFolder: ['out', { option: true }],
  guard: [
    async (
      { context, page, baseURL, autoCheck, allowEncryptedSave, extraPaths, siteFolder, browserName },
      use,
      testInfo,
    ) => {
      const siteOrigin = new URL(baseURL ?? 'http://127.0.0.1:4173').origin
      const isSiteOrigin = (url: string): boolean => {
        try {
          return new URL(url).origin === siteOrigin
        } catch {
          return false
        }
      }
      const outFiles = new Set<string>()
      filesUnder(siteFolder, '/', outFiles)
      const seen = new Set<string>()
      const pending: Promise<void>[] = []
      const add = (code: string, detail: string) => seen.add(`${code}: ${detail}`)
      const formsOfSeeds = seeds.flatMap((seed) => seedSearchForms(seed))
      const scanSeedsInto = (addTo: (code: string, detail: string) => void, where: string, text: string) => {
        for (const form of formsOfSeeds) if (text.includes(form)) addTo('seed', `${form} in ${where}`)
      }
      const scanSeeds = (where: string, text: string) => scanSeedsInto(add, where, text)
      const skippedNamed = new Set<string>()
      /** Runs one handler. A handler that rejects becomes a problem, so a skipped check is never silent. */
      const track = (label: string, work: () => Promise<void>) => {
        pending.push(
          work().catch((error: unknown) => {
            add('guard-error', `${label}: ${String(error)}`)
          }),
        )
      }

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

      /** The address rule, applied to every main-frame URL and every history write as it happens. */
      const addressProblem = (addTo: (code: string, detail: string) => void, url: string) => {
        if (url === 'about:blank') return
        let path = ''
        try {
          path = new URL(url).pathname
        } catch {
          path = ''
        }
        const allowedExtra = url === `${siteOrigin}${path}` && extraPaths.includes(path)
        if (url !== `${siteOrigin}/` && !allowedExtra) addTo('url', url)
        scanSeedsInto(addTo, 'the page URL', url)
      }

      context.on('request', (request: Request) => {
        track('request', async () => {
          const url = request.url()
          let parsed: URL | null = null
          try {
            parsed = new URL(url)
          } catch {
            parsed = null
          }
          const sameOrigin = parsed !== null && parsed.origin === siteOrigin
          // Everything that needs no header comes first, so a rejected header read cannot skip it.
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
          scanSeeds('a request URL', url)
          const headers = await request.allHeaders()
          if (headers['referer'] !== undefined) add('request-referer', url)
          if (headers['cookie'] !== undefined) add('request-cookie', url)
          // The one header skipped (PS-06): WebKit's own random UUID on a /landing/*.mp4 media request only, which the page does
          // not set and cannot fill; its hex digits can spell a numeric seed by chance (2026-12-09, '…6F1B8C412770' and 412.77).
          const isWebkitFilm =
            browserName === 'webkit' &&
            parsed !== null &&
            sameOrigin &&
            parsed.pathname.startsWith('/landing/') &&
            parsed.pathname.endsWith('.mp4')
          for (const [name, value] of Object.entries(headers)) {
            if (isWebkitFilm && name.toLowerCase() === 'x-playback-session-id' && UUID_PATTERN.test(value)) continue
            scanSeeds('a request header', value)
          }
        })
      })

      context.on('response', (response: Response) => {
        track('response', async () => {
          const url = response.url()
          let parsed: URL | null = null
          try {
            parsed = new URL(url)
          } catch {
            parsed = null
          }
          const allowed404 =
            parsed !== null && (parsed.pathname === '/favicon.ico' || extraPaths.includes(parsed.pathname))
          // A film is answered in ranges (ticket 59, stage C, the owner's word of 2026-12-07): a 206 is no problem for a .mp4 under
          // /landing/, and for nothing else.
          const rangedFilm =
            parsed !== null &&
            response.status() === 206 &&
            parsed.pathname.startsWith('/landing/') &&
            parsed.pathname.endsWith('.mp4')
          if (response.status() !== 200 && !rangedFilm && !(response.status() === 404 && allowed404)) {
            add('response-status', `${response.status()} ${url}`)
          }
          const headers = await response.allHeaders()
          if (parsed !== null && parsed.origin === siteOrigin) {
            if (headers['content-security-policy'] !== CONTENT_SECURITY_POLICY) add('response-policy', url)
            if (headers['referrer-policy'] !== REFERRER_POLICY) add('response-referrer-policy', url)
            if (headers['permissions-policy'] !== PERMISSIONS_POLICY) add('response-permissions-policy', url)
          }
          if (headers['set-cookie'] !== undefined) add('response-set-cookie', url)
        })
      })

      // Every page of the context is watched, the app page and any window it opens.
      const watched = new Set<Page>()
      const watch = (target: Page) => {
        if (watched.has(target)) return
        watched.add(target)
        target.on('websocket', (socket) => add('websocket', socket.url()))
        target.on('download', (download) => add('download', download.url()))
        target.on('console', (message) => {
          let listedPath = false
          try {
            listedPath = extraPaths.includes(new URL(message.location().url).pathname)
          } catch {
            listedPath = false
          }
          const listed404 = listedPath && message.text().startsWith('Failed to load resource')
          // Fail on every console type (log, info, debug, warn, error, etc.) except listed404 (PS-06).
          if (!listed404) {
            add('console', `${message.type()}: ${message.text()}`)
          }
          scanSeeds('a console message', message.text())
          const args = message.args()
          if (args.length > 0) {
            track('console-args', async () => {
              for (const arg of args) {
                let text = ''
                try {
                  text = JSON.stringify(await arg.jsonValue()) ?? ''
                } catch {
                  text = ''
                }
                if (text !== '') scanSeeds('a console argument', text)
              }
            })
          }
        })
        target.on('pageerror', (error) => add('page-error', error.message))
        target.on('framenavigated', (frame) => {
          if (frame.parentFrame() !== null) return
          const url = frame.url()
          // A window the app opened to another host is aborted and sits on an error page. Only its own host matters.
          if (target === page || isSiteOrigin(url)) addressProblem(add, url)
        })
      }
      watch(page)
      context.on('page', watch)

      // The load id of the first history write of each page load, as the page wrote it.
      const ownLoadIds = new Set<string>()
      const observedStorageOps: StorageOp[] = []

      await context.exposeBinding(
        '__guardEvent',
        (_source, kind: string, detail: string, extra: string, first: string) => {
          if (kind === 'violation') add('policy-violation', detail)
          if (kind === 'storage') {
            const area = detail === 'session' ? 'session' : 'local'
            const [methodRaw, failedRaw] = extra.split(':')
            const method: StorageOp['method'] =
              methodRaw === 'getItem' ||
              methodRaw === 'setItem' ||
              methodRaw === 'removeItem' ||
              methodRaw === 'clear' ||
              methodRaw === 'key'
                ? methodRaw
                : 'getItem'
            observedStorageOps.push({ area, method, key: first, failed: failedRaw === '1' })
            if (method === 'clear') add('storage-clear', `${area}Storage.clear()`)
          }
          if (kind === 'history') {
            // detail is the JSON of the state argument, extra is the address argument made absolute.
            if (detail !== '') {
              let state: unknown = null
              try {
                state = JSON.parse(detail)
              } catch {
                state = null
              }
              const bad = stateProblem(state)
              if (bad !== null) add('history-state', bad)
              if (first === 'first' && typeof state === 'object' && state !== null) {
                const written: unknown = Reflect.get(state, 'load')
                if (typeof written === 'string' && LOAD_ID_PATTERN.test(written)) ownLoadIds.add(written)
              }
              scanSeeds('a history.state write', stateTextForSeeds(detail, ownLoadIds))
            }
            if (extra !== '') addressProblem(add, extra)
          }
        },
      )
      await context.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', (event) => {
          const binding: unknown = Reflect.get(window, '__guardEvent')
          if (typeof binding === 'function') binding('violation', `${event.violatedDirective} ${event.blockedURI}`, '')
        })
        for (const method of ['getItem', 'setItem', 'removeItem', 'clear', 'key'] as const) {
          const original = Storage.prototype[method]
          if (typeof original !== 'function') continue
          Reflect.set(Storage.prototype, method, function (this: Storage, ...args: unknown[]) {
            let area: 'local' | 'session' = 'local'
            try {
              if (this === window.sessionStorage) area = 'session'
            } catch {
              area = 'local'
            }
            const firstArg = args[0]
            const key =
              method === 'clear'
                ? ''
                : typeof firstArg === 'string' || typeof firstArg === 'number'
                  ? String(firstArg)
                  : ''
            let failed = false
            try {
              return Reflect.apply(original, this, args)
            } catch (error) {
              failed = true
              throw error
            } finally {
              if (Reflect.get(window, '__guardReading') !== true) {
                const binding: unknown = Reflect.get(window, '__guardEvent')
                if (typeof binding === 'function') binding('storage', area, `${method}:${failed ? '1' : '0'}`, key)
              }
            }
          })
        }
        for (const method of ['pushState', 'replaceState'] as const) {
          const original = History.prototype[method]
          History.prototype[method] = function (state: unknown, title: string, url?: string | URL | null) {
            let json = ''
            try {
              json = JSON.stringify(state) ?? ''
            } catch {
              json = ''
            }
            let absolute = ''
            if (url !== undefined && url !== null) {
              try {
                absolute = new URL(String(url), location.href).href
              } catch {
                absolute = String(url)
              }
            }
            const binding: unknown = Reflect.get(window, '__guardEvent')
            const wrote = Reflect.get(window, '__guardWrote') === true
            Reflect.set(window, '__guardWrote', true)
            if (typeof binding === 'function') binding('history', json, absolute, wrote ? '' : 'first')
            return original.call(this, state, title, url)
          }
        }
      })

      const problems = async (): Promise<string[]> => {
        await Promise.allSettled(pending)
        const now = new Set(seen)
        const addNow = (code: string, detail: string) => now.add(`${code}: ${detail}`)
        const url = page.url()
        addressProblem(addNow, url)
        const cookies = await context.cookies()
        if (cookies.length > 0) addNow('storage-cookie', `${cookies.length} cookie(s) in the context`)
        if (context.serviceWorkers().length > 0) addNow('storage-service-worker', 'a worker is running')
        for (const target of context.pages()) {
          if (!isSiteOrigin(target.url())) continue
          const state = await readPage(target)
          if (state === null) {
            addNow('page-read', 'the page could not be read, so its storage was not checked')
            continue
          }
          const bad = stateProblem(state.state)
          if (bad !== null) addNow('history-state', bad)
          scanSeedsInto(addNow, 'history.state', stateTextForSeeds(JSON.stringify(state.state), ownLoadIds))
          scanSeedsInto(addNow, 'the page title', state.title)
          if (state.cookie !== '') addNow('storage-cookie', state.cookie)
          scanSeedsInto(addNow, 'a cookie', state.cookie)
          if (allowEncryptedSave) {
            const unexpected = state.local.filter(([key]) => key !== 'plan_vault_v1')
            if (unexpected.length > 0) {
              addNow('storage-local', `unexpected key(s): ${unexpected.map(([key]) => key).join(',')}`)
            }
            for (const op of observedStorageOps) {
              if (op.area === 'session') addNow('storage-session', `${op.method}(${op.key})`)
              else if (op.method !== 'clear' && op.key !== 'plan_vault_v1')
                addNow('storage-local', `${op.method}(${op.key})`)
            }
          } else {
            if (state.local.length > 0) addNow('storage-local', `${state.local.length} entries`)
            for (const op of observedStorageOps) {
              if (op.method === 'getItem' || op.method === 'key') {
                addNow('storage-read', `${op.area}Storage.${op.method}(${op.key})`)
              }
            }
          }
          if (state.session.length > 0) addNow('storage-session', `${state.session.length} entries`)
          for (const [key, value] of [...state.local, ...state.session])
            scanSeedsInto(addNow, 'a storage entry', `${key}=${value}`)
          if (state.databases.length > 0) addNow('storage-indexeddb', state.databases.join(','))
          if (state.caches.length > 0) addNow('storage-cache', state.caches.join(','))
          if (state.registrations > 0) addNow('storage-service-worker', 'registered')
          if (state.windowName !== '') addNow('storage-window-name', state.windowName)
          if (state.opfs.length > 0) addNow('storage-opfs', state.opfs.join(','))
          for (const name of [...state.databases, ...state.caches, ...state.opfs, state.windowName]) {
            scanSeedsInto(addNow, 'a storage name', name)
          }
          for (const name of state.skipped) skippedNamed.add(name)
        }
        return [...now]
      }

      const check = async (): Promise<void> => {
        const found = await problems()
        for (const name of skippedNamed) {
          if (!testInfo.annotations.some((a) => a.type === 'guard-skipped' && a.description === name)) {
            testInfo.annotations.push({ type: 'guard-skipped', description: name })
            console.log(`privacy guard: ${name} is not read on this browser`)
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
        storageOps: () => [...observedStorageOps],
        resetStorageOps: () => {
          observedStorageOps.length = 0
        },
      }

      await use(guard)
      if (autoCheck) {
        try {
          await check()
        } catch (error) {
          autoCheckFailures.push(error instanceof Error ? error.message : String(error))
          throw error
        }
      }
    },
    { auto: true },
  ],
})
export { expect }
export type { Page }
