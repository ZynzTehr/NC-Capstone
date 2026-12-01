// scripts/serve-out.ts
import { existsSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, resolve, sep } from 'node:path'
import { readHeaderFile } from './header-file.ts'

const OUT = resolve('out')
const HOST = '127.0.0.1'
const PORT = Number(process.env['PORT'] ?? 4173)

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
}

if (!existsSync(resolve(OUT, 'index.html'))) {
  console.error('serve-out: out/index.html does not exist. Run the build first.')
  process.exit(1)
}

let fileHeaders: Record<string, string> = {}
try {
  const pairs = readHeaderFile(readFileSync(resolve(OUT, 'vercel.json'), 'utf8'))
  fileHeaders = Object.fromEntries(pairs.map((pair) => [pair.key, pair.value]))
} catch (error) {
  console.error(
    `serve-out: out/vercel.json is missing or unsupported: ${error instanceof Error ? error.message : String(error)}`,
  )
  process.exit(1)
}

function isFile(path: string): boolean {
  return existsSync(path) && statSync(path).isFile()
}

const server = createServer((request, response) => {
  const headers = { ...fileHeaders, 'Cache-Control': 'no-store' }
  const method = request.method ?? ''
  if (method !== 'GET' && method !== 'HEAD') {
    response.writeHead(405, { ...headers, 'Content-Type': 'text/plain; charset=utf-8', Allow: 'GET, HEAD' })
    response.end(method === 'HEAD' ? undefined : 'Method not allowed')
    return
  }
  const send = (status: number, type: string, body: Buffer | string) => {
    response.writeHead(status, { ...headers, 'Content-Type': type })
    response.end(method === 'HEAD' ? undefined : body)
  }
  const notFound = () => {
    const page = resolve(OUT, '404.html')
    if (isFile(page)) send(404, 'text/html; charset=utf-8', readFileSync(page))
    else send(404, 'text/plain; charset=utf-8', 'Not found')
  }

  let path: string
  try {
    path = decodeURIComponent((request.url ?? '/').split('?')[0] ?? '/')
  } catch {
    notFound()
    return
  }
  const target = resolve(OUT, path === '/' ? 'index.html' : `.${path}`)
  if (!target.startsWith(OUT + sep) || target === resolve(OUT, 'vercel.json') || !isFile(target)) {
    notFound()
    return
  }
  send(200, TYPES[extname(target).toLowerCase()] ?? 'application/octet-stream', readFileSync(target))
})

server.listen(PORT, HOST, () => {
  console.log(`serve-out listening on http://${HOST}:${PORT}`)
})
