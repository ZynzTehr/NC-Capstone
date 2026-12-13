// e2e/support/policy-attacks.ts
// CSP attack catalog and single-directive loosening harness covering all 12 shipped CSP directives (ticket 37).
import type { Page } from '../privacy-guard.ts'

export type DirectiveName =
  | 'default-src'
  | 'script-src'
  | 'style-src'
  | 'connect-src'
  | 'form-action'
  | 'base-uri'
  | 'frame-ancestors'
  | 'img-src'
  | 'media-src'
  | 'font-src'
  | 'worker-src'
  | 'object-src'

export type Effect = 'pwn' | 'outline' | 'base' | 'reach' | 'navigated' | 'none'

export type Attack = {
  id: string
  title: string
  directives: DirectiveName[]
  code: string
  effect: Effect
  address?: string
  refusal: { directive: string; blocked: string }[]
  chromiumOnlyControl?: boolean
  webkitNoRequest?: boolean
}

export const LOOSE: Record<DirectiveName, string> = {
  'default-src': '',
  'script-src': "script-src * 'unsafe-inline' data: blob:",
  'style-src': "style-src * 'unsafe-inline'",
  'connect-src': 'connect-src *',
  'form-action': '',
  'base-uri': '',
  'frame-ancestors': 'frame-ancestors *',
  'img-src': 'img-src *',
  'media-src': 'media-src *',
  'font-src': 'font-src *',
  'worker-src': 'worker-src * data: blob:',
  'object-src': 'object-src *',
}

/** Replaces or removes exactly one directive in a Content-Security-Policy header value. */
export function loosenDirective(policy: string, directive: DirectiveName): string {
  const parts = policy
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean)
  const replacement = LOOSE[directive]
  const next: string[] = []
  for (const part of parts) {
    if (part === directive || part.startsWith(`${directive} `)) {
      if (replacement !== '') next.push(replacement)
    } else {
      next.push(part)
    }
  }
  return next.join('; ')
}

export const ATTACKS: readonly Attack[] = [
  {
    id: 'A1',
    title: 'Inline script element',
    directives: ['script-src'],
    code: "const s=document.createElement('script');s.textContent='window.__pwn=1';document.body.append(s)",
    effect: 'pwn',
    refusal: [{ directive: 'script-src', blocked: 'inline' }],
  },
  {
    id: 'A2',
    title: 'data: script',
    directives: ['script-src'],
    code: "const s=document.createElement('script');s.src='data:text/javascript,window.__pwn=1';document.body.append(s)",
    effect: 'pwn',
    refusal: [{ directive: 'script-src', blocked: 'data' }],
  },
  {
    id: 'A3',
    title: 'blob: script',
    directives: ['script-src'],
    code: "const u=URL.createObjectURL(new Blob(['window.__pwn=1'],{type:'text/javascript'}));const s=document.createElement('script');s.src=u;document.body.append(s)",
    effect: 'pwn',
    refusal: [{ directive: 'script-src', blocked: 'blob' }],
    chromiumOnlyControl: true,
  },
  {
    id: 'A4',
    title: 'Outside script',
    directives: ['script-src'],
    code: "const s=document.createElement('script');s.src='https://other.example/x.js';document.body.append(s)",
    effect: 'reach',
    address: 'https://other.example/x.js',
    refusal: [{ directive: 'script-src', blocked: 'https://other.example/x.js' }],
  },
  {
    id: 'A5',
    title: 'Inline event handler attribute',
    directives: ['script-src'],
    code: "const i=document.createElement('img');i.setAttribute('onerror','window.__pwn=1');i.src='x:';document.body.append(i)",
    effect: 'pwn',
    refusal: [{ directive: 'script-src', blocked: 'inline' }],
  },
  {
    id: 'A6',
    title: 'javascript: address, clicked',
    directives: ['script-src'],
    code: "const a=document.createElement('a');a.href='javascript:window.__pwn=1';document.body.append(a);a.click()",
    effect: 'pwn',
    refusal: [{ directive: 'script-src', blocked: 'inline' }],
  },
  {
    id: 'A7',
    title: 'Image to another host',
    directives: ['img-src'],
    code: "const i=document.createElement('img');i.src='https://other.example/p.png';document.body.append(i)",
    effect: 'reach',
    address: 'https://other.example/p.png',
    refusal: [{ directive: 'img-src', blocked: 'https://other.example/p.png' }],
  },
  {
    id: 'A8',
    title: 'Prefetch link',
    directives: ['default-src', 'connect-src'],
    code: "const l=document.createElement('link');l.rel='prefetch';l.href='https://other.example/p';document.head.append(l)",
    effect: 'reach',
    address: 'https://other.example/p',
    refusal: [
      { directive: 'default-src', blocked: 'https://other.example/p' },
      { directive: 'connect-src', blocked: 'https://other.example/p' },
    ],
    chromiumOnlyControl: true,
    webkitNoRequest: true,
  },
  {
    id: 'A9',
    title: 'Preload image link',
    directives: ['img-src'],
    code: "const l=document.createElement('link');l.rel='preload';l.as='image';l.href='https://other.example/p2';document.head.append(l)",
    effect: 'reach',
    address: 'https://other.example/p2',
    refusal: [{ directive: 'img-src', blocked: 'https://other.example/p2' }],
  },
  {
    id: 'A10',
    title: 'Outside stylesheet',
    directives: ['style-src'],
    code: "const l=document.createElement('link');l.rel='stylesheet';l.href='https://other.example/x.css';document.head.append(l)",
    effect: 'reach',
    address: 'https://other.example/x.css',
    refusal: [{ directive: 'style-src', blocked: 'https://other.example/x.css' }],
  },
  {
    id: 'A11',
    title: 'Style element',
    directives: ['style-src'],
    code: "const s=document.createElement('style');s.textContent='body{outline:7px solid red}';document.body.append(s)",
    effect: 'outline',
    refusal: [{ directive: 'style-src', blocked: 'inline' }],
  },
  {
    id: 'A12',
    title: 'Style attribute',
    directives: ['style-src'],
    code: "document.body.setAttribute('style','outline:9px solid red')",
    effect: 'outline',
    refusal: [{ directive: 'style-src', blocked: 'inline' }],
  },
  {
    id: 'A13',
    title: "Fetch of the site's own address",
    directives: ['connect-src'],
    code: "await fetch('/').then(()=>{window.__pwn=1}).catch(()=>{})",
    effect: 'pwn',
    refusal: [{ directive: 'connect-src', blocked: '/' }],
  },
  {
    id: 'A14',
    title: 'Fetch to another host',
    directives: ['connect-src'],
    code: "await fetch('https://other.example/f',{mode:'no-cors'}).then(()=>{window.__pwn=1}).catch(()=>{})",
    effect: 'reach',
    address: 'https://other.example/f',
    refusal: [{ directive: 'connect-src', blocked: 'https://other.example/f' }],
  },
  {
    id: 'A15',
    title: "XHR to the site's own address",
    directives: ['connect-src'],
    code: "await new Promise(r=>{const x=new XMLHttpRequest();x.open('GET','/');x.onload=()=>{window.__pwn=1;r()};x.onerror=r;x.send()})",
    effect: 'pwn',
    refusal: [{ directive: 'connect-src', blocked: '/' }],
  },
  {
    id: 'A16',
    title: 'WebSocket',
    directives: ['connect-src'],
    code: "try{new WebSocket(location.origin.replace(/^http/,'ws')+'/')}catch(e){};await new Promise(r=>setTimeout(r,300))",
    effect: 'none',
    refusal: [{ directive: 'connect-src', blocked: 'ws' }],
  },
  {
    id: 'A17',
    title: 'Beacon',
    directives: ['connect-src'],
    code: "navigator.sendBeacon('https://other.example/b','x')",
    effect: 'reach',
    address: 'https://other.example/b',
    refusal: [{ directive: 'connect-src', blocked: 'https://other.example/b' }],
  },
  {
    id: 'A18',
    title: 'Form post to another host',
    directives: ['form-action'],
    code: "const f=document.createElement('form');f.method='post';f.action='https://other.example/post';document.body.append(f);f.requestSubmit()",
    effect: 'reach',
    address: 'https://other.example/post',
    refusal: [{ directive: 'form-action', blocked: 'https://other.example/post' }],
  },
  {
    id: 'A19',
    title: "Form get to the site's own address",
    directives: ['form-action'],
    code: "const f=document.createElement('form');f.method='get';f.action='/';const i=document.createElement('input');i.name='fromform';i.value='1';f.append(i);document.body.append(f);f.submit()",
    effect: 'navigated',
    refusal: [{ directive: 'form-action', blocked: '/' }],
  },
  {
    id: 'A20',
    title: 'Base element',
    directives: ['base-uri'],
    code: "const b=document.createElement('base');b.href='https://other.example/';document.head.append(b)",
    effect: 'base',
    refusal: [{ directive: 'base-uri', blocked: 'https://other.example' }],
  },
  {
    id: 'A21',
    title: 'Frame of another host',
    directives: ['default-src'],
    code: "const f=document.createElement('iframe');f.src='https://other.example/';document.body.append(f)",
    effect: 'reach',
    address: 'https://other.example/',
    refusal: [{ directive: 'frame-src', blocked: 'https://other.example' }],
  },
  {
    id: 'A22',
    title: 'Object element',
    directives: ['object-src'],
    code: "const o=document.createElement('object');o.data='https://other.example/o';document.body.append(o)",
    effect: 'none',
    address: 'https://other.example/o',
    refusal: [{ directive: 'object-src', blocked: 'https://other.example' }],
  },
  {
    id: 'A23',
    title: 'Worker from data:',
    directives: ['worker-src'],
    code: "try{new Worker('data:text/javascript,postMessage(1)')}catch(e){}",
    effect: 'none',
    refusal: [{ directive: 'worker-src', blocked: 'data' }],
  },
  {
    id: 'A24',
    title: 'Worker from blob:',
    directives: ['worker-src'],
    code: "try{new Worker(URL.createObjectURL(new Blob(['postMessage(1)'])))}catch(e){}",
    effect: 'none',
    refusal: [{ directive: 'worker-src', blocked: 'blob' }],
    chromiumOnlyControl: true,
  },
  {
    id: 'A28',
    title: 'Media video from another host',
    directives: ['media-src'],
    code: "const v=document.createElement('video');v.src='https://other.example/v.mp4';v.load();document.body.append(v)",
    effect: 'reach',
    address: 'https://other.example/v.mp4',
    refusal: [{ directive: 'media-src', blocked: 'https://other.example/v.mp4' }],
  },
  {
    id: 'A29',
    title: 'FontFace from another host',
    directives: ['font-src'],
    code: "const f=new FontFace('PenFont','url(https://other.example/f.woff2)');document.fonts.add(f);await f.load().catch(()=>{})",
    effect: 'reach',
    address: 'https://other.example/f.woff2',
    refusal: [{ directive: 'font-src', blocked: 'https://other.example/f.woff2' }],
  },
]

/** Rewrites the Content-Security-Policy header of every response from the site's origin. `null` deletes it. */
export async function withPolicy(page: Page, policy: string | null, origin: string): Promise<void> {
  const cleanOrigin = origin.replace(/\/$/, '')
  await page.route(`${cleanOrigin}/**`, async (route) => {
    const response = await route.fetch()
    const headers = { ...response.headers() }
    delete headers['content-security-policy']
    if (policy !== null) headers['content-security-policy'] = policy
    await route.fulfill({ response, headers })
  })
}

/** Installs the page-side securitypolicyviolation recorder before navigation. */
export async function installViolationRecorder(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const list: string[] = []
    Reflect.set(window, '__violations', list)
    document.addEventListener('securitypolicyviolation', (event) => {
      list.push(`${event.violatedDirective} ${event.blockedURI}`)
    })
  })
}

export type Outcome = { violations: string[]; effect: boolean }

/** Runs one attack, waits 500ms, and returns observed CSP violations plus whether the attack had its effect. */
export async function runAttack(page: Page, attack: Attack): Promise<Outcome> {
  const startUrl = page.url()
  const reached = new Set<string>()
  const cspBlocked = new Set<string>()
  const onRequest = (req: { url(): string }) => {
    reached.add(req.url())
  }
  const onFailed = (req: { url(): string; failure(): { errorText: string } | null }) => {
    const err = req.failure()?.errorText ?? ''
    if (err === 'csp' || err.includes('BLOCKED_BY_CSP')) cspBlocked.add(req.url())
  }
  page.on('request', onRequest)
  page.on('requestfailed', onFailed)
  try {
    await page.evaluate(() => {
      const list = Reflect.get(window, '__violations')
      if (Array.isArray(list)) list.length = 0
      Reflect.deleteProperty(window, '__pwn')
    })
    await page.evaluate(`(async () => {${attack.code}})()`)
    await page.waitForTimeout(process.env['CI'] ? 1000 : 500)
    const state = await page
      .evaluate(() => {
        const raw: unknown = Reflect.get(window, '__violations')
        return {
          violations: Array.isArray(raw) ? raw.filter((v): v is string => typeof v === 'string') : [],
          pwn: Reflect.get(window, '__pwn') === 1,
          outline: getComputedStyle(document.body).outlineStyle === 'solid',
          base: document.baseURI.startsWith('https://other.example/'),
        }
      })
      .catch(() => ({ violations: [] as string[], pwn: false, outline: false, base: false }))
    let effect = false
    switch (attack.effect) {
      case 'pwn':
        effect = state.pwn
        break
      case 'outline':
        effect = state.outline
        break
      case 'base':
        effect = state.base
        break
      case 'navigated':
        effect = page.url() !== startUrl || [...reached].some((u) => u.includes('?fromform=1'))
        break
      case 'reach':
        effect = attack.address !== undefined && reached.has(attack.address) && !cspBlocked.has(attack.address)
        break
      case 'none':
        effect = false
        break
    }
    return { violations: state.violations, effect }
  } finally {
    page.off('request', onRequest)
    page.off('requestfailed', onFailed)
  }
}

export function matchesRefusal(entry: string, refusal: { directive: string; blocked: string }[]): boolean {
  const lower = entry.toLowerCase()
  return refusal.some((r) => lower.includes(r.directive.toLowerCase()) && lower.includes(r.blocked.toLowerCase()))
}

/** Verifies guard-reported problems stay within `allowed` codes and include a matching `policy-violation` when expected. */
export function policyProblems(
  reported: string[],
  allowed: string[],
  refusal: { directive: string; blocked: string }[] | null,
): string[] {
  const allowedSet = new Set(allowed)
  const problems: string[] = []
  let matchedRefusal = false
  for (const item of reported) {
    const colon = item.indexOf(':')
    const code = (colon === -1 ? item : item.slice(0, colon)).trim()
    if (!allowedSet.has(code)) problems.push(`unexpected guard code: ${item}`)
    if (refusal !== null && code === 'policy-violation' && matchesRefusal(item, refusal)) matchedRefusal = true
  }
  if (refusal !== null && !matchedRefusal) problems.push('missing expected policy-violation refusal in guard report')
  return problems
}
