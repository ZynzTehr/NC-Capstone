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

beforeAll(async () => {
  mkdirSync(join(dir, 'out'))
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
