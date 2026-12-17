// scripts/serve-out.test.ts
import { type ChildProcess, spawn, spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { request } from 'node:http'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { afterAll, beforeAll, describe, expect, test } from 'vite-plus/test'
import {
  ASSET_CACHE_CONTROL,
  CONTENT_SECURITY_POLICY,
  CONTENT_TYPE_OPTIONS,
  CROSS_ORIGIN_EMBEDDER_POLICY,
  CROSS_ORIGIN_OPENER_POLICY,
  CROSS_ORIGIN_RESOURCE_POLICY,
  FRAME_OPTIONS,
  PAGE_CACHE_CONTROL,
  PERMISSIONS_POLICY,
  REFERRER_POLICY,
  ROBOTS_TAG,
} from './policy.ts'

const SCRIPT = resolve('scripts/serve-out.ts')
const PORT = 4391
/** The second server of the gzip rows. Ticket 29's row T2 is to use 4392 in this file. */
const GZIP_PORT = 4393
const dir = mkdtempSync(join(tmpdir(), 'serve-out-'))
let server: ChildProcess | undefined
/** A script of 2,000 bytes that a gzip server can shrink. */
const SCRIPT_BODY = '0123456789'.repeat(200)

function get(
  path: string,
  method = 'GET',
): Promise<{ status: number; headers: Record<string, unknown>; body: string }> {
  return new Promise((done, fail) => {
    const req = request({ host: '127.0.0.1', port: PORT, path, method }, (res) => {
      let body = ''
      res.on('data', (chunk: Buffer) => {
        body += chunk.toString()
      })
      res.on('end', () => done({ status: res.statusCode ?? 0, headers: res.headers, body }))
    })
    req.on('error', fail)
    req.end()
  })
}

function getRawAt(
  port: number,
  path: string,
  method = 'GET',
  headers: Record<string, string> = {},
): Promise<{ status: number; headers: Record<string, unknown>; body: Buffer }> {
  return new Promise((done, fail) => {
    const req = request({ host: '127.0.0.1', port, path, method, headers }, (res) => {
      const chunks: Buffer[] = []
      res.on('data', (chunk: Buffer) => chunks.push(chunk))
      res.on('end', () => done({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks) }))
    })
    req.on('error', fail)
    req.end()
  })
}

const getRaw = (path: string, headers: Record<string, string> = {}) => getRawAt(PORT, path, 'GET', headers)
const gz = (path: string, method = 'GET', headers: Record<string, string> = {}) =>
  getRawAt(GZIP_PORT, path, method, headers)

/** A sample binary payload of 100 bytes. */
const BINARY = Buffer.from(Array.from({ length: 100 }, (_, index) => index))

beforeAll(async () => {
  mkdirSync(join(dir, 'out'))
  mkdirSync(join(dir, 'out', 'guide'))
  mkdirSync(join(dir, 'out', 'assets'))
  writeFileSync(join(dir, 'out', 'assets', 'a.js'), SCRIPT_BODY)
  writeFileSync(join(dir, 'out', 'guide', 'a.webp'), BINARY)
  writeFileSync(join(dir, 'out', 'guide', 'a.woff2'), BINARY)
  writeFileSync(join(dir, 'out', 'guide', 'a.ttf'), BINARY)
  writeFileSync(join(dir, 'out', 'index.html'), '<p>index</p>')
  writeFileSync(join(dir, 'out', '404.html'), '<p>missing page</p>')
  writeFileSync(join(dir, 'package.json'), '{"secret":true}')
  symlinkSync(join(dir, 'package.json'), join(dir, 'out', 'outside-link.json'))
  symlinkSync(join(dir, 'out', 'index.html'), join(dir, 'out', 'inside-link.html'))
  symlinkSync(dir, join(dir, 'out', 'dir-link'))
  copyFileSync('public/vercel.json', join(dir, 'out', 'vercel.json'))
  server = spawn('node', [SCRIPT], {
    cwd: dir,
    env: { ...process.env, PORT: String(PORT), SERVE_OUT_GZIP: '0' },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  await new Promise<void>((done, fail) => {
    server?.stdout?.on('data', () => done())
    server?.on('exit', () => fail(new Error('serve-out exited')))
  })
})

afterAll(() => {
  server?.kill()
  rmSync(dir, { recursive: true, force: true })
})

describe('serve-out reads out/vercel.json', () => {
  test('H4 exits 1 with a message when the header file is missing', () => {
    const empty = mkdtempSync(join(tmpdir(), 'serve-out-empty-'))
    mkdirSync(join(empty, 'out'))
    writeFileSync(join(empty, 'out', 'index.html'), 'x')
    const result = spawnSync('node', [SCRIPT], { cwd: empty, encoding: 'utf8' })
    rmSync(empty, { recursive: true, force: true })
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('vercel.json')
  })
  test('H5 GET / carries all security headers and no-store, /assets/* is immutable, and /guide/* stays cacheable (PS-04)', async () => {
    const res = await get('/')
    expect(res.status).toBe(200)
    expect(res.headers['content-security-policy']).toBe(CONTENT_SECURITY_POLICY)
    expect(res.headers['referrer-policy']).toBe(REFERRER_POLICY)
    expect(res.headers['permissions-policy']).toBe(PERMISSIONS_POLICY)
    expect(res.headers['x-content-type-options']).toBe(CONTENT_TYPE_OPTIONS)
    expect(res.headers['x-frame-options']).toBe(FRAME_OPTIONS)
    expect(res.headers['cross-origin-opener-policy']).toBe(CROSS_ORIGIN_OPENER_POLICY)
    expect(res.headers['cross-origin-embedder-policy']).toBe(CROSS_ORIGIN_EMBEDDER_POLICY)
    expect(res.headers['cross-origin-resource-policy']).toBe(CROSS_ORIGIN_RESOURCE_POLICY)
    expect(res.headers['x-robots-tag']).toBe(ROBOTS_TAG)
    expect(res.headers['cache-control']).toBe(PAGE_CACHE_CONTROL)
    const asset = await get('/assets/a.js')
    expect(asset.status).toBe(200)
    expect(asset.headers['cache-control']).toBe(ASSET_CACHE_CONTROL)
    expect(asset.headers['x-content-type-options']).toBe(CONTENT_TYPE_OPTIONS)
    const guide = await getRaw('/guide/a.webp')
    expect(guide.status).toBe(200)
    expect(guide.headers['cache-control']).not.toBe(PAGE_CACHE_CONTROL)
    expect(guide.headers['x-content-type-options']).toBe(CONTENT_TYPE_OPTIONS)
  })
  test('H6 a missing path gets the 404 page, all security headers, and no-store', async () => {
    const res = await get('/no-such-page')
    expect(res.status).toBe(404)
    expect(res.body).toBe('<p>missing page</p>')
    expect(res.headers['content-security-policy']).toBe(CONTENT_SECURITY_POLICY)
    expect(res.headers['referrer-policy']).toBe(REFERRER_POLICY)
    expect(res.headers['permissions-policy']).toBe(PERMISSIONS_POLICY)
    expect(res.headers['x-content-type-options']).toBe(CONTENT_TYPE_OPTIONS)
    expect(res.headers['x-frame-options']).toBe(FRAME_OPTIONS)
    expect(res.headers['cross-origin-opener-policy']).toBe(CROSS_ORIGIN_OPENER_POLICY)
    expect(res.headers['cross-origin-embedder-policy']).toBe(CROSS_ORIGIN_EMBEDDER_POLICY)
    expect(res.headers['cross-origin-resource-policy']).toBe(CROSS_ORIGIN_RESOURCE_POLICY)
    expect(res.headers['x-robots-tag']).toBe(ROBOTS_TAG)
    expect(res.headers['cache-control']).toBe(PAGE_CACHE_CONTROL)
  })
  test('H7 /vercel.json is a 404 regardless of letter case (PS-16)', async () => {
    for (const path of ['/vercel.json', '/VERCEL.JSON', '/Vercel.Json']) {
      const res = await get(path)
      expect(res.status, path).toBe(404)
      expect(res.body, path).not.toContain('Content-Security-Policy')
    }
  })
  test('PS-16 symlinks inside out/ are refused with 404', async () => {
    for (const path of ['/outside-link.json', '/inside-link.html', '/dir-link/package.json']) {
      const res = await get(path)
      expect(res.status, path).toBe(404)
      expect(res.body, path).not.toContain('secret')
    }
  })
  test('H8 POST / is a 405 with both headers', async () => {
    const res = await get('/', 'POST')
    expect(res.status).toBe(405)
    expect(res.headers['content-security-policy']).toBe(CONTENT_SECURITY_POLICY)
    expect(res.headers['referrer-policy']).toBe(REFERRER_POLICY)
    expect(res.headers['permissions-policy']).toBe(PERMISSIONS_POLICY)
  })
  test('H9 a path outside out/ is a 404', async () => {
    for (const path of ['/../package.json', '/%2e%2e/package.json']) {
      const res = await get(path)
      expect(res.status).toBe(404)
      expect(res.body).not.toContain('secret')
    }
  })
})

describe('serve-out answers guide media and font files', () => {
  test('LX-types pictures and fonts carry their own content types', async () => {
    expect((await getRaw('/guide/a.webp')).headers['content-type']).toBe('image/webp')
    expect((await getRaw('/guide/a.woff2')).headers['content-type']).toBe('font/woff2')
    expect((await getRaw('/guide/a.ttf')).headers['content-type']).toBe('font/ttf')
  })
  test('LX-range guide files and pages answer 200 whole with no 206 range responses', async () => {
    for (const path of ['/guide/a.webp', '/guide/a.woff2', '/']) {
      const res = await getRaw(path, { Range: 'bytes=0-9' })
      expect(res.status, path).toBe(200)
      expect(res.headers['accept-ranges'], path).toBeUndefined()
    }
  })
})

describe('serve-out without SERVE_OUT_GZIP (the server that check starts)', () => {
  test('H10 a request that accepts gzip still gets the plain file and no content-encoding', async () => {
    const res = await getRaw('/assets/a.js', { 'Accept-Encoding': 'gzip' })
    expect(res.status).toBe(200)
    expect(res.headers['content-encoding']).toBeUndefined()
    expect(res.body.toString()).toBe(SCRIPT_BODY)
  })
})

describe('serve-out with SERVE_OUT_GZIP=1 (the lab run)', () => {
  let gzipServer: ChildProcess | undefined

  beforeAll(async () => {
    gzipServer = spawn('node', [SCRIPT], {
      cwd: dir,
      env: { ...process.env, PORT: String(GZIP_PORT), SERVE_OUT_GZIP: '1' },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    await new Promise<void>((done, fail) => {
      gzipServer?.stdout?.on('data', () => done())
      gzipServer?.on('exit', () => fail(new Error('serve-out exited')))
    })
  })

  afterAll(() => {
    gzipServer?.kill()
  })

  test('H11 a script and the page come back gzipped, with Vary and both policy headers, and unzip to the file', async () => {
    const script = await gz('/assets/a.js', 'GET', { 'Accept-Encoding': 'gzip' })
    expect(script.status).toBe(200)
    expect(script.headers['content-encoding']).toBe('gzip')
    expect(script.headers['vary']).toBe('Accept-Encoding')
    expect(script.headers['content-security-policy']).toBe(CONTENT_SECURITY_POLICY)
    expect(script.headers['referrer-policy']).toBe(REFERRER_POLICY)
    expect(script.headers['permissions-policy']).toBe(PERMISSIONS_POLICY)
    expect(gunzipSync(script.body).toString()).toBe(SCRIPT_BODY)
    expect(script.body.length).toBeLessThan(SCRIPT_BODY.length)
    const page = await gz('/', 'GET', { 'Accept-Encoding': 'gzip' })
    expect(page.status).toBe(200)
    expect(page.headers['content-encoding']).toBe('gzip')
    expect(page.headers['vary']).toBe('Accept-Encoding')
    expect(page.headers['content-security-policy']).toBe(CONTENT_SECURITY_POLICY)
    expect(page.headers['referrer-policy']).toBe(REFERRER_POLICY)
    expect(page.headers['permissions-policy']).toBe(PERMISSIONS_POLICY)
    expect(gunzipSync(page.body).toString()).toBe('<p>index</p>')
    // A picture and a font are already compressed, so they go as they are.
    const picture = await gz('/guide/a.webp', 'GET', { 'Accept-Encoding': 'gzip' })
    expect(picture.headers['content-encoding']).toBeUndefined()
    expect(picture.body.equals(BINARY)).toBe(true)
  })

  test('H12 no Accept-Encoding gets the plain bytes; a HEAD has the header and no body; the 404 is not encoded', async () => {
    const plain = await gz('/assets/a.js')
    expect(plain.status).toBe(200)
    expect(plain.headers['content-encoding']).toBeUndefined()
    expect(plain.body.toString()).toBe(SCRIPT_BODY)
    const head = await gz('/assets/a.js', 'HEAD', { 'Accept-Encoding': 'gzip' })
    expect(head.status).toBe(200)
    expect(head.headers['content-encoding']).toBe('gzip')
    expect(head.body.length).toBe(0)
    const missing = await gz('/no-such-page', 'GET', { 'Accept-Encoding': 'gzip' })
    expect(missing.status).toBe(404)
    expect(missing.headers['content-encoding']).toBeUndefined()
    expect(missing.body.toString()).toBe('<p>missing page</p>')
  })
})

describe('serve-out with SERVE_DIR (ticket 29, row T2)', () => {
  const SECOND_PORT = 4392
  let secondServer: ChildProcess | undefined

  beforeAll(async () => {
    mkdirSync(join(dir, 'second'))
    writeFileSync(join(dir, 'second', 'index.html'), '<p>second export</p>')
    copyFileSync('public/vercel.json', join(dir, 'second', 'vercel.json'))
    secondServer = spawn('node', [SCRIPT], {
      cwd: dir,
      env: { ...process.env, PORT: String(SECOND_PORT), SERVE_DIR: 'second', SERVE_OUT_GZIP: '0' },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    await new Promise<void>((done, fail) => {
      secondServer?.stdout?.on('data', () => done())
      secondServer?.on('exit', () => fail(new Error('second serve-out exited')))
    })
  })

  afterAll(() => {
    secondServer?.kill()
  })

  test('T2 serves SERVE_DIR with policy headers, keeps default out/, and exits 1 with withdrawn hint when missing', async () => {
    const secondRes = await getRawAt(SECOND_PORT, '/')
    expect(secondRes.status).toBe(200)
    expect(secondRes.body.toString()).toBe('<p>second export</p>')
    expect(secondRes.headers['content-security-policy']).toBe(CONTENT_SECURITY_POLICY)

    const defaultRes = await get('/')
    expect(defaultRes.status).toBe(200)
    expect(defaultRes.body).toBe('<p>index</p>')

    mkdirSync(join(dir, 'empty-dir'))
    const missing = spawnSync('node', [SCRIPT], {
      cwd: dir,
      env: { ...process.env, SERVE_DIR: 'empty-dir' },
      encoding: 'utf8',
    })
    expect(missing.status).toBe(1)
    expect(missing.stderr.trim()).toMatch(/Run vp run build:withdrawn first\.$/)
  })
})
