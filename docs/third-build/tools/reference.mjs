// Development fixture only. Run from the checkout root. No application imports.
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { readFileSync, mkdirSync, mkdtempSync, writeFileSync, lstatSync } from 'node:fs'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { strict as assert } from 'node:assert'

const root = fileURLToPath(new URL('../reference/', import.meta.url))
const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'))
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const files = new Map()
for (const [name, record] of Object.entries(manifest.files)) {
  assert.match(name, /^(?:media\/)?[\w-]+(?:\.[\w-]+)+$/)
  const stored = name.startsWith('media/') || name.endsWith('.svg') ? name : 'source/' + name + '.txt'
  assert.equal(record.stored, stored)
  const path = join(root, stored)
  assert(lstatSync(path).isFile())
  let bytes = readFileSync(path)
  // Preserve the original bytes without adding trailing spaces to tracked text.
  if (record.trailing || record.end) {
    const lines = bytes.toString('utf8').split('\n')
    for (const [i, spaces] of Object.entries(record.trailing ?? {})) lines[i] += spaces
    bytes = Buffer.from(lines.join('\n') + '\n'.repeat(record.end ?? 0))
  }
  assert.equal(bytes.length, record.bytes, name)
  assert.equal(hash(bytes), record.sha256, name)
  files.set(name, bytes)
}
assert.equal(files.size, 66)
const index = files.get('index.html').toString()
for (const [, ref] of index.matchAll(/(?:src|href)="([^"#?]+)/g)) assert(files.has(ref), ref)
console.log('Verified ' + files.size + ' reference files for ' + manifest.version)
const mode = process.argv[2] ?? 'verify'
if (mode === 'extract') {
  mkdirSync('artifacts/third-build', { recursive: true })
  const dir = mkdtempSync('artifacts/third-build/fixture-')
  // The repo is ESM. The archived tests expect their own CommonJS package boundary.
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ type: 'commonjs', private: true }), { flag: 'wx' })
  mkdirSync(join(dir, 'pocket/media'), { recursive: true })
  for (const [name, bytes] of files) writeFileSync(join(dir, 'pocket', name), bytes, { flag: 'wx' })
  console.log(dir + '/pocket')
} else if (mode === 'verify-offline') {
  assert.equal(hash(readFileSync(process.argv[3])), manifest.standaloneSha256)
  console.log('Standalone matches the original HTML byte for byte.')
} else if (mode === 'serve') {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
    '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf' }
  const host = '127.0.0.1:4387'
  createServer((req, res) => {
    const path = req.url.split('?')[0]
    const name = path === '/' ? 'index.html' : path.slice(1)
    const type = types[extname(name)]
    if (req.headers.host !== host || !['GET', 'HEAD'].includes(req.method) || !type || !files.has(name)) {
      res.writeHead(404).end()
      return
    }
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff', 'Cross-Origin-Resource-Policy': 'same-origin' })
    res.end(files.get(name))
  }).listen(4387, '127.0.0.1', () => console.log('Fictional reference only · http://' + host + '/'))
} else if (mode !== 'verify') throw new Error('Use verify, serve, extract or verify-offline <file>.')
