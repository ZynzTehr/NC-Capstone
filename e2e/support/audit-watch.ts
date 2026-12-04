// e2e/support/audit-watch.ts
// What the audit run records about itself: the screens it visited, the text it typed, every request, and every
// attempt to reach a model host. It is set up before the first page load.
import { SCREEN_IDS } from '../../src/ui/shell/screen-ids.ts'
import { seeds } from '../seeds.ts'
import type { Page } from '../privacy-guard.ts'
import { MODEL_HOSTS, blockModelHosts } from './model-hosts.ts'

export type Audit = {
  /** Screen ids in the order they were first reached. Read from `history.state` after every history write and every popstate. */
  screens: string[]
  /** The value of every `input` event on a text-like box or a text area, in order. Empty values are left out. */
  typed: string[]
  /** Addresses a model host was asked for: an aborted request, or a contact the page's policy blocked before any request. */
  attempts: string[]
  /** Every write to a title, a storage entry, a cookie, a database name, a cache name or `window.name`, as `<surface>: <value>`.
   *  A write that is undone within one tick is in the list. */
  writes: string[]
  requests: { method: string; url: string }[]
  /** Typed values that are not a seed's typed form. */
  unknownTyped: () => string[]
  /** Seeds in `e2e/seeds.ts` that were never typed. */
  untypedSeeds: () => string[]
  /** Ids in `SCREEN_IDS` that were never reached, in list order. */
  missingScreens: () => string[]
}

function modelHost(address: string): boolean {
  try {
    const host = new URL(address).hostname
    return MODEL_HOSTS.some((candidate) => candidate === host)
  } catch {
    return false
  }
}

export async function watchAudit(page: Page): Promise<Audit> {
  const context = page.context()
  const screens: string[] = []
  const typed: string[] = []
  const writes: string[] = []
  const requests: { method: string; url: string }[] = []
  const attempts: string[] = []
  await context.exposeBinding('__auditEvent', (_source, kind: string, value: string) => {
    if (kind === 'screen' && !screens.includes(value)) screens.push(value)
    if (kind === 'typed' && value !== '') typed.push(value)
    if (kind === 'write') writes.push(value)
    if (kind === 'blocked' && modelHost(value)) attempts.push(value)
  })
  await context.addInitScript(() => {
    const binding: unknown = Reflect.get(window, '__auditEvent')
    const send = (kind: string, value: string): void => {
      if (typeof binding === 'function') binding(kind, value)
    }
    const note = (): void => {
      const screen: unknown = Reflect.get(Object(history.state), 'screen')
      if (typeof screen === 'string') send('screen', screen)
    }
    for (const method of ['pushState', 'replaceState'] as const) {
      const original = History.prototype[method]
      History.prototype[method] = function (state: unknown, title: string, url?: string | URL | null) {
        original.call(this, state, title, url)
        note()
      }
    }
    window.addEventListener('popstate', note)
    // A policy block happens before any request, so a model host the page reaches for is counted here.
    document.addEventListener('securitypolicyviolation', (event) => send('blocked', event.blockedURI))
    // Every write is reported as it happens, so one that is undone within a tick is still seen.
    const wrapSetter = (owner: object, name: string, label: string): void => {
      const original = Object.getOwnPropertyDescriptor(owner, name)
      const set: unknown = Reflect.get(original ?? {}, 'set')
      if (original === undefined || typeof set !== 'function') return
      Object.defineProperty(owner, name, {
        ...original,
        set(this: unknown, value: unknown) {
          send('write', `${label}: ${String(value)}`)
          Reflect.apply(set, this, [value])
        },
      })
    }
    // A page the browser does not give a storage surface (an error page, an insecure origin) has no such class.
    const wrapMethod = (className: string, name: string, label: string, take: number): void => {
      const owner = Object(Reflect.get(Object(Reflect.get(window, className)), 'prototype'))
      const original: unknown = Reflect.get(owner, name)
      if (typeof original !== 'function') return
      Reflect.set(owner, name, function (this: unknown, ...args: unknown[]) {
        send('write', `${label}: ${args.slice(0, take).map(String).join('=')}`)
        return Reflect.apply(original, this, args)
      })
    }
    wrapSetter(Document.prototype, 'cookie', 'cookie')
    wrapSetter(window, 'name', 'window.name')
    wrapMethod('Storage', 'setItem', 'storage', 2)
    wrapMethod('IDBFactory', 'open', 'indexedDB', 1)
    wrapMethod('CacheStorage', 'open', 'cache', 1)
    new MutationObserver((records) => {
      for (const record of records) {
        if (record.target.nodeName === 'TITLE') {
          for (const node of record.addedNodes) send('write', `title: ${node.textContent ?? ''}`)
        } else if (record.type === 'characterData' && record.target.parentNode?.nodeName === 'TITLE') {
          send('write', `title: ${record.target.textContent ?? ''}`)
        } else {
          for (const node of record.addedNodes) {
            if (node.nodeName === 'TITLE') send('write', `title: ${node.textContent ?? ''}`)
          }
        }
      }
    }).observe(document, { childList: true, characterData: true, subtree: true })
    document.addEventListener(
      'input',
      (event) => {
        const target = event.target
        const textLike = ['', 'text', 'search', 'tel', 'number', 'email', 'url', 'password']
        if (
          target instanceof HTMLTextAreaElement ||
          (target instanceof HTMLInputElement && textLike.includes(target.type))
        ) {
          send('typed', target.value)
        }
      },
      true,
    )
  })
  context.on('request', (request) => {
    requests.push({ method: request.method(), url: request.url() })
  })
  await blockModelHosts(context, attempts)
  return {
    screens,
    typed,
    attempts,
    writes,
    requests,
    unknownTyped: () => typed.filter((value) => !seeds.some((seed) => seed.typed === value)),
    untypedSeeds: () => seeds.filter((seed) => !typed.includes(seed.typed)).map((seed) => seed.typed),
    missingScreens: () => SCREEN_IDS.filter((id) => !screens.includes(id)),
  }
}
