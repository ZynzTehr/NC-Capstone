// e2e/support/pen-checks.ts
// Four-instrument checks for hostile text injection (ticket 37): sentinel, DOM audit, storage/surface check, request log.
// Problem strings name only the view and instrument, never the typed payload.
import type { Page } from '../privacy-guard.ts'
import { registerAddresses } from './register-addresses.ts'

export { registerAddresses }

export const FORBIDDEN_TAGS: readonly string[] = [
  'img',
  'svg',
  'math',
  'iframe',
  'frame',
  'frameset',
  'object',
  'embed',
  'applet',
  'video',
  'audio',
  'source',
  'track',
  'picture',
  'canvas',
  'form',
  'template',
  'noscript',
  'portal',
  'b',
  'i',
  'u',
  'font',
  'marquee',
  'center',
]

export const FORBIDDEN_POSITIONS: readonly string[] = [
  'h1',
  'h2',
  'title',
  '[data-sheet-strip]',
  '[data-sheet-footer]',
  '#demonstration-notice',
  'strong[class*="_tag_"]',
]

const ALLOWED_LOCAL_HREFS = ['/', '/third-party-licences.txt']

/** Encoded forms searched in requests and surfaces. Lower-case is omitted because screen titles hold "fictional". */
export function payloadForms(text: string): string[] {
  if (text === '') return []
  const forms = new Set<string>([text])
  const encoded = encodeURIComponent(text)
  if (encoded !== text) forms.add(encoded)
  const b64 = Buffer.from(text, 'utf8').toString('base64')
  const urlSafe = b64.replaceAll('+', '-').replaceAll('/', '_')
  forms.add(b64)
  forms.add(b64.replace(/=+$/, ''))
  forms.add(urlSafe)
  forms.add(urlSafe.replace(/=+$/, ''))
  return [...forms].filter((form) => form.length >= 3)
}

/** Checks window.__pwn and Object.prototype integrity. */
export async function sentinelProblems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const problems: string[] = []
    if (Reflect.get(window, '__pwn') !== undefined) problems.push('sentinel: window.__pwn was set')
    if (Object.keys(Object.prototype).length > 0) problems.push('sentinel: Object.prototype gained enumerable keys')
    if (Reflect.get({}, 'polluted') !== undefined) problems.push('sentinel: Object.prototype.polluted was set')
    return problems
  })
}

/** Checks that the live DOM holds no injected elements, handlers, unsafe attributes or unexpected URLs. */
export async function domProblems(page: Page): Promise<string[]> {
  const allowedHrefs = [...registerAddresses(), ...ALLOWED_LOCAL_HREFS]
  return page.evaluate(
    ({ forbiddenTags, allowedLinks }) => {
      const problems: string[] = []
      const allowed = new Set(allowedLinks)
      const forbidden = new Set(forbiddenTags)
      const knownMeta = new Set(['viewport', 'robots', 'build-commit', 'twitter:card'])
      const knownProps = new Set(['og:type', 'og:title', 'og:description', 'og:image'])
      const customVarsOnly = /^(?:--[a-z0-9-]+\s*:\s*-?\d+(?:\.\d+)?(?:px|ms|s|%|rem|em|deg|vw|vh)?\s*;?\s*)+$/i
      const decorativeSvgTags = new Set(['path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse', 'g'])
      const qrSvgTags = new Set(['title', 'rect', 'path'])

      let scriptCount = 0
      for (const el of document.querySelectorAll('*')) {
        const tag = el.tagName.toLowerCase()
        if (tag === 'script') {
          scriptCount += 1
          const src = el.getAttribute('src') ?? ''
          if (!/^\/assets\/[A-Za-z0-9_-]+\.js$/.test(src)) problems.push('dom: unexpected <script> src')
          if ((el.textContent ?? '').trim() !== '') problems.push('dom: inline <script> text')
        } else if (tag === 'style' || tag === 'base') {
          problems.push(`dom: forbidden <${tag}>`)
        } else if (tag === 'meta') {
          if (el.hasAttribute('http-equiv')) problems.push('dom: <meta http-equiv>')
          const name = (el.getAttribute('name') ?? '').toLowerCase()
          const prop = (el.getAttribute('property') ?? '').toLowerCase()
          if (!el.hasAttribute('charset') && !knownMeta.has(name) && !knownProps.has(prop)) {
            problems.push('dom: unexpected <meta>')
          }
        } else if (tag === 'link') {
          const href = el.getAttribute('href') ?? ''
          const isRelativeLocal = /^\/[^/]/.test(href)
          const isSameOriginAsset = href.startsWith(`${location.origin}/assets/`)
          if (!isRelativeLocal && !isSameOriginAsset) problems.push('dom: non-local <link> href')
        } else if (forbidden.has(tag)) {
          // React renders decorative icons (<svg aria-hidden="true" focusable="false"> with graphic primitives only),
          // the resume QR square (<svg data-qr-square> holding only <title>, <rect>, <path>), and the two client-only
          // forms (ZIP search #zip-code and Wren dialog #wren-question) carrying no action, method or target.
          const isDecorativeSvg =
            tag === 'svg' &&
            el.getAttribute('aria-hidden') === 'true' &&
            el.getAttribute('focusable') === 'false' &&
            (el.textContent ?? '').trim() === '' &&
            [...el.querySelectorAll('*')].every((child) => decorativeSvgTags.has(child.tagName.toLowerCase()))
          const isQrSvg =
            tag === 'svg' &&
            el.hasAttribute('data-qr-square') &&
            [...el.querySelectorAll('*')].every((child) => qrSvgTags.has(child.tagName.toLowerCase()))
          const isGuideImg =
            tag === 'img' &&
            el.getAttribute('alt') === '' &&
            /^\/guide\/[a-z0-9-]+\.(?:webp|png|svg)$/.test(el.getAttribute('src') ?? '')
          const isStaticSvg = isDecorativeSvg || isQrSvg
          const isZipForm = tag === 'form' && el.hasAttribute('novalidate') && el.querySelector('#zip-code') !== null
          const isWrenForm =
            tag === 'form' &&
            el.closest('dialog[aria-labelledby="wren-heading"]') !== null &&
            el.querySelector('#wren-question') !== null
          const isClientForm =
            (isZipForm || isWrenForm) &&
            !el.hasAttribute('action') &&
            !el.hasAttribute('method') &&
            !el.hasAttribute('target')
          if (!isStaticSvg && !isClientForm && !isGuideImg) problems.push(`dom: forbidden <${tag}>`)
        }
        for (const attr of el.attributes) {
          const name = attr.name.toLowerCase()
          if (name.startsWith('on')) problems.push(`dom: event attribute ${name} on <${tag}>`)
          if (name === 'srcdoc' || name === 'action' || name === 'formaction' || name === 'xlink:href') {
            problems.push(`dom: forbidden attribute ${name} on <${tag}>`)
          }
          if (name === 'style' && !customVarsOnly.test(attr.value.trim())) {
            problems.push(`dom: style attribute on <${tag}>`)
          }
          const isGuideImgSrc =
            tag === 'img' && el.getAttribute('alt') === '' && /^\/guide\/[a-z0-9-]+\.(?:webp|png|svg)$/.test(attr.value)
          if (name === 'src' && tag !== 'script' && !isGuideImgSrc) {
            problems.push(`dom: unexpected src attribute on <${tag}>`)
          }
          if (name === 'href' && tag !== 'link') {
            if (tag !== 'a') {
              problems.push(`dom: unexpected href attribute on <${tag}>`)
            } else if (!allowed.has(attr.value)) {
              problems.push('dom: <a> href outside registerAddresses')
            }
          }
        }
      }
      if (scriptCount !== 1) problems.push(`dom: expected 1 bundled <script>, saw ${scriptCount}`)
      return problems
    },
    { forbiddenTags: FORBIDDEN_TAGS, allowedLinks: allowedHrefs },
  )
}

/** Checks location, history.state, title, cookies, window.name and storage for any payload form. */
export async function surfaceProblems(page: Page, forms: string[]): Promise<string[]> {
  return page.evaluate((needles) => {
    const problems: string[] = []
    const surfaces: [string, string][] = [
      ['location.href', location.href],
      ['history.state', JSON.stringify(history.state)],
      ['document.title', document.title],
      ['document.cookie', document.cookie],
      ['window.name', window.name],
    ]
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i) ?? ''
      surfaces.push(['localStorage.key', k], ['localStorage.value', localStorage.getItem(k) ?? ''])
    }
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const k = sessionStorage.key(i) ?? ''
      surfaces.push(['sessionStorage.key', k], ['sessionStorage.value', sessionStorage.getItem(k) ?? ''])
    }
    for (const [surface, text] of surfaces) {
      if (needles.some((needle) => text.includes(needle))) problems.push(`surface: typed form found in ${surface}`)
    }
    return problems
  }, forms)
}

export type RequestLog = { problems(forms: string[]): Promise<string[]> }

/** Records every request made by the page and checks URL, headers and body against payload forms. */
export function logRequests(page: Page): RequestLog {
  const seen: { url: string; headers: string; body: string }[] = []
  page.on('request', (req) => {
    seen.push({
      url: req.url(),
      headers: JSON.stringify(req.headers()),
      body: req.postData() ?? '',
    })
  })
  return {
    async problems(forms: string[]): Promise<string[]> {
      const problems: string[] = []
      for (const entry of seen) {
        if (
          forms.some((form) => entry.url.includes(form) || entry.headers.includes(form) || entry.body.includes(form))
        ) {
          problems.push('request-log: typed form appeared in an outgoing request')
        }
      }
      return problems
    },
  }
}

/** Returns tag + nearest #id for every element whose direct text children hold `text`, in document order. */
export async function positionsOf(page: Page, text: string): Promise<string[]> {
  return page.evaluate((needle) => {
    const found: string[] = []
    for (const el of document.querySelectorAll('*')) {
      let own = ''
      for (const node of el.childNodes) {
        if (node.nodeType === Node.TEXT_NODE) own += node.textContent ?? ''
      }
      if (!own.includes(needle)) continue
      const tag = el.tagName.toLowerCase()
      const nearest = el.closest('[id]')
      const id = nearest?.id
      found.push(id ? `${tag} in #${id}` : tag)
    }
    return found
  }, text)
}

export type Typed = { text: string; shows: boolean }

function isAscii(text: string): boolean {
  for (let i = 0; i < text.length; i += 1) if (text.charCodeAt(i) >= 128) return false
  return true
}

/** Runs all four instruments and verifies every expected ASCII typed text appears literally in body textContent. */
export async function checkView(page: Page, log: RequestLog, values: Typed[], viewName = 'view'): Promise<string[]> {
  await page.locator('[data-screen-loading]').waitFor({ state: 'detached' })
  const forms = values.flatMap((v) => payloadForms(v.text))
  const problems: string[] = [
    ...(await sentinelProblems(page)),
    ...(await domProblems(page)),
    ...(await surfaceProblems(page, forms)),
    ...(await log.problems(forms)),
  ]
  const body = await page.evaluate(() => document.body.textContent ?? '')
  for (const entry of values) {
    if (entry.shows && isAscii(entry.text) && !body.includes(entry.text)) {
      problems.push(`${viewName}: expected ASCII typed text missing from document.body.textContent`)
    }
  }
  return problems.map((p) => (p.startsWith(`${viewName}:`) ? p : `${viewName}: ${p}`))
}
