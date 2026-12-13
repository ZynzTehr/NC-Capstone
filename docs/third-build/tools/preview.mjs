// Local documentation viewer. No access to production routes or general file serving.
import { createServer } from 'node:http'
import { lstatSync, readFileSync } from 'node:fs'
import { extname } from 'node:path'
import { fileURLToPath } from 'node:url'

const host = '127.0.0.1:4389'
const types = { '.css': 'text/css', '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2' }
const names = new Set(Array.from(readFileSync(new URL('capture.spec.mjs', import.meta.url), 'utf8')
  .matchAll(/snap\(page,\s*'(\d\d-[a-z-]+)'\)/g), m => m[1]))
function allowed(path) {
  if (/^controls\/(index\.html|controls\.(js|css)|icons\/[a-z-]+\.svg)$/.test(path) ||
      /^reference\/(pocketstead\.svg|media\/(fonts\.css|[a-z-]+\.(woff2|ttf|webp)))$/.test(path)) {
    return new URL('../' + path, import.meta.url)
  }
  const capture = /^(expected|candidate)\/(chromium|webkit)\/(320x740|375x812|768x1024|1024x768|1280x720)\/(\d\d-[a-z-]+)\.png$/.exec(path)
  if (path === 'review.html' || (capture && names.has(capture[4]))) {
    return new URL('../../../artifacts/third-build/' + path, import.meta.url)
  }
}
createServer((req, res) => {
  const path = req.url === '/' ? 'controls/index.html' : req.url.slice(1)
  if (req.url === '/' && req.headers.host === host) {
    res.writeHead(302, { Location: '/controls/index.html' }).end()
    return
  }
  const file = allowed(path)
  if (req.headers.host === host && ['GET', 'HEAD'].includes(req.method) && file) {
    try {
      const local = fileURLToPath(file)
      if (lstatSync(local).isFile()) {
        const data = readFileSync(local)
        const headers = { 'Content-Type': types[extname(path)], 'Cache-Control': 'no-store',
          'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff',
          'Cross-Origin-Resource-Policy': 'same-origin', 'X-Frame-Options': 'DENY' }
        if (path === 'controls/index.html') headers['Content-Security-Policy'] =
          "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
        res.writeHead(200, headers).end(req.method === 'HEAD' ? undefined : data)
        return
      }
    } catch (err) {
      if (err.code !== 'ENOENT') console.error('Cannot read requested preview file.')
    }
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Preview unavailable. Generate the report first for review.html.')
}).listen(4389, '127.0.0.1', () => {
  console.log('Controls at http://' + host + '/controls/index.html')
  console.log('After running the comparison generator, open http://' + host + '/review.html')
})
