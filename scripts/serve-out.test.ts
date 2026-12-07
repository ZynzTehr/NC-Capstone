// scripts/serve-out.test.ts
import { type ChildProcess, spawn, spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { request } from 'node:http'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, test } from 'vite-plus/test'
import { CONTENT_SECURITY_POLICY, REFERRER_POLICY } from './policy.ts'

const SCRIPT = resolve('scripts/serve-out.ts')
const PORT = 4391
const dir = mkdtempSync(join(tmpdir(), 'serve-out-'))
let server: ChildProcess | undefined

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

function getRaw(
  path: string,
  headers: Record<string, string> = {},
): Promise<{ status: number; headers: Record<string, unknown>; body: Buffer }> {
  return new Promise((done, fail) => {
    const req = request({ host: '127.0.0.1', port: PORT, path, method: 'GET', headers }, (res) => {
      const chunks: Buffer[] = []
      res.on('data', (chunk: Buffer) => chunks.push(chunk))
      res.on('end', () => done({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks) }))
    })
    req.on('error', fail)
    req.end()
  })
}

/** A film of 100 bytes, each byte its own place, so a range can be read off the body. */
const FILM = Buffer.from(Array.from({ length: 100 }, (_, index) => index))

beforeAll(async () => {
  mkdirSync(join(dir, 'out'))
  mkdirSync(join(dir, 'out', 'landing'))
  writeFileSync(join(dir, 'out', 'landing', 'a.mp4'), FILM)
  writeFileSync(join(dir, 'out', 'landing', 'a.webp'), FILM)
  writeFileSync(join(dir, 'out', 'landing', 'a.woff2'), FILM)
  writeFileSync(join(dir, 'out', 'index.html'), '<p>index</p>')
  writeFileSync(join(dir, 'out', '404.html'), '<p>missing page</p>')
  writeFileSync(join(dir, 'package.json'), '{"secret":true}')
  copyFileSync('public/vercel.json', join(dir, 'out', 'vercel.json'))
  server = spawn('node', [SCRIPT], {
    cwd: dir,
    env: { ...process.env, PORT: String(PORT) },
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
  test('H5 GET / carries both headers and no-store', async () => {
    const res = await get('/')
    expect(res.status).toBe(200)
    expect(res.headers['content-security-policy']).toBe(CONTENT_SECURITY_POLICY)
    expect(res.headers['referrer-policy']).toBe(REFERRER_POLICY)
    expect(res.headers['cache-control']).toBe('no-store')
  })
  test('H6 a missing path gets the 404 page and both headers', async () => {
    const res = await get('/no-such-page')
    expect(res.status).toBe(404)
    expect(res.body).toBe('<p>missing page</p>')
    expect(res.headers['content-security-policy']).toBe(CONTENT_SECURITY_POLICY)
    expect(res.headers['referrer-policy']).toBe(REFERRER_POLICY)
  })
  test('H7 /vercel.json is a 404', async () => {
    expect((await get('/vercel.json')).status).toBe(404)
  })
  test('H8 POST / is a 405 with both headers', async () => {
    const res = await get('/', 'POST')
    expect(res.status).toBe(405)
    expect(res.headers['content-security-policy']).toBe(CONTENT_SECURITY_POLICY)
    expect(res.headers['referrer-policy']).toBe(REFERRER_POLICY)
  })
  test('H9 a path outside out/ is a 404', async () => {
    for (const path of ['/../package.json', '/%2e%2e/package.json']) {
      const res = await get(path)
      expect(res.status).toBe(404)
      expect(res.body).not.toContain('secret')
    }
  })
})

describe('serve-out answers the files of the opening page (ticket 59, stage C)', () => {
  test('LX-types a picture, a film and a font carry their own content types', async () => {
    expect((await getRaw('/landing/a.webp')).headers['content-type']).toBe('image/webp')
    expect((await getRaw('/landing/a.mp4')).headers['content-type']).toBe('video/mp4')
    expect((await getRaw('/landing/a.woff2')).headers['content-type']).toBe('font/woff2')
  })
  test('LX-range a film is answered whole with Accept-Ranges, and a range with 206 and the bytes asked for', async () => {
    const whole = await getRaw('/landing/a.mp4')
    expect(whole.status).toBe(200)
    expect(whole.headers['accept-ranges']).toBe('bytes')
    expect(whole.body.equals(FILM)).toBe(true)
    const part = await getRaw('/landing/a.mp4', { Range: 'bytes=10-19' })
    expect(part.status).toBe(206)
    expect(part.headers['content-range']).toBe('bytes 10-19/100')
    expect(part.headers['content-length']).toBe('10')
    expect(part.body.equals(FILM.subarray(10, 20))).toBe(true)
    // A browser's first request is "bytes=0-", and a last range past the end is cut to the end.
    const open = await getRaw('/landing/a.mp4', { Range: 'bytes=90-' })
    expect(open.status).toBe(206)
    expect(open.headers['content-range']).toBe('bytes 90-99/100')
    const tail = await getRaw('/landing/a.mp4', { Range: 'bytes=-5' })
    expect(tail.headers['content-range']).toBe('bytes 95-99/100')
    const cut = await getRaw('/landing/a.mp4', { Range: 'bytes=95-500' })
    expect(cut.headers['content-range']).toBe('bytes 95-99/100')
  })
  test('LX-range a range past the end is a 416, and a range the server does not read gets the whole file', async () => {
    const past = await getRaw('/landing/a.mp4', { Range: 'bytes=100-' })
    expect(past.status).toBe(416)
    expect(past.headers['content-range']).toBe('bytes */100')
    for (const range of ['bytes=0-1,5-6', 'items=0-1', 'bytes=-', 'nonsense']) {
      const res = await getRaw('/landing/a.mp4', { Range: range })
      expect(res.status, range).toBe(200)
      expect(res.body.length, range).toBe(100)
    }
  })
  test('LX-range nothing but a film is ranged: a picture and the page answer 200 whole, so the guard never sees another 206', async () => {
    for (const path of ['/landing/a.webp', '/landing/a.woff2', '/']) {
      const res = await getRaw(path, { Range: 'bytes=0-9' })
      expect(res.status, path).toBe(200)
      expect(res.headers['accept-ranges'], path).toBeUndefined()
    }
  })
  test('LX-range a range answer carries both policy headers', async () => {
    const res = await getRaw('/landing/a.mp4', { Range: 'bytes=0-9' })
    expect(res.headers['content-security-policy']).toBe(CONTENT_SECURITY_POLICY)
    expect(res.headers['referrer-policy']).toBe(REFERRER_POLICY)
  })
})
