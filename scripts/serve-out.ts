// scripts/serve-out.ts
import { existsSync, lstatSync, readFileSync, realpathSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, relative, resolve, sep } from 'node:path'
import { gzipSync } from 'node:zlib'
import { headersForPath, readHeaderRules, type HeaderRule } from './header-file.ts'

const DIR = process.env['SERVE_DIR'] ?? 'out'
const OUT = resolve(DIR)
const HOST = '127.0.0.1'
const PORT = Number(process.env['PORT'] ?? 4173)
/** The lab run (ticket 12) serves text compressed, as the live host does. Off by default, so the server that check starts is unchanged. */
const GZIP = process.env['SERVE_OUT_GZIP'] === '1'

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
}

if (!existsSync(resolve(OUT, 'index.html'))) {
  const hint = DIR === 'out' ? 'Run the build first.' : 'Run vp run build:withdrawn first.'
  console.error(`serve-out: ${DIR}/index.html does not exist. ${hint}`)
  process.exit(1)
}

const OUT_REAL = realpathSync(OUT)
const HEADER_FILE_LOWER = resolve(OUT_REAL, 'vercel.json').toLowerCase()

let headerRules: HeaderRule[] = []
try {
  headerRules = readHeaderRules(readFileSync(resolve(OUT, 'vercel.json'), 'utf8'))
} catch (error) {
  console.error(
    `serve-out: ${DIR}/vercel.json is missing or unsupported: ${error instanceof Error ? error.message : String(error)}`,
  )
  process.exit(1)
}

function isSafeFile(target: string): boolean {
  if (!target.startsWith(OUT + sep)) return false
  if (target.toLowerCase() === resolve(OUT, 'vercel.json').toLowerCase()) return false
  try {
    let cursor = OUT
    for (const part of relative(OUT, target).split(sep)) {
      if (part === '' || part === '.') continue
      cursor = resolve(cursor, part)
      if (lstatSync(cursor).isSymbolicLink()) return false
    }
    if (!lstatSync(target).isFile()) return false
    const real = realpathSync(target)
    return real.startsWith(OUT_REAL + sep) && real.toLowerCase() !== HEADER_FILE_LOWER
  } catch {
    return false
  }
}

const headersFor = (path: string): Record<string, string> => headersForPath(headerRules, path)

const server = createServer((request, response) => {
  const method = request.method ?? ''
  if (method !== 'GET' && method !== 'HEAD') {
    response.writeHead(405, {
      ...headersFor('/404.html'),
      'Content-Type': 'text/plain; charset=utf-8',
      Allow: 'GET, HEAD',
    })
    response.end(method === 'HEAD' ? undefined : 'Method not allowed')
    return
  }
  const send = (status: number, type: string, body: Buffer | string, headers: Record<string, string>) => {
    const accepted = request.headers['accept-encoding']
    const acceptsGzip = typeof accepted === 'string' && /\bgzip\b/.test(accepted)
    const gzip = GZIP && status === 200 && type.startsWith('text/') && acceptsGzip
    const encoded = gzip ? { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' } : {}
    response.writeHead(status, { ...headers, 'Content-Type': type, ...encoded })
    response.end(method === 'HEAD' ? undefined : gzip ? gzipSync(body, { level: 9 }) : body)
  }
  const notFound = () => {
    const page = resolve(OUT, '404.html')
    const headers = headersFor('/404.html')
    if (isSafeFile(page)) {
      try {
        send(404, 'text/html; charset=utf-8', readFileSync(page), headers)
        return
      } catch {
        // Fall through to plain text if 404.html cannot be read.
      }
    }
    send(404, 'text/plain; charset=utf-8', 'Not found', headers)
  }

  let path: string
  try {
    path = decodeURIComponent((request.url ?? '/').split('?')[0] ?? '/')
  } catch {
    notFound()
    return
  }
  const target = resolve(OUT, path === '/' ? 'index.html' : `.${path}`)
  if (!isSafeFile(target)) {
    notFound()
    return
  }
  const headers = headersFor(path)
  const type = TYPES[extname(target).toLowerCase()] ?? 'application/octet-stream'
  let body: Buffer
  try {
    body = readFileSync(target)
  } catch {
    send(500, 'text/plain; charset=utf-8', 'Read error', headersFor('/404.html'))
    return
  }
  send(200, type, body, headers)
})

server.listen(PORT, HOST, () => {
  console.log(`serve-out listening on http://${HOST}:${PORT}`)
})
