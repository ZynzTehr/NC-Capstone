// scripts/test-register.test.ts
// Tooling rows S3, T3, T4 and L1b of ticket 29.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vite-plus/test'
import { registerAddresses } from '../e2e/support/register-addresses.ts'
import { zipTableSource } from '../src/content/california.ts'
import { shippedRegister } from '../src/content/shipped-register.ts'

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) return walk(full)
    return /zz-planted[-.]|[-.]planted\./.test(entry.name) ? [] : [full.split('\\').join('/')]
  })
}

function stripComments(source: string): string {
  return source.replaceAll(/\/\*[\s\S]*?\*\//g, '').replaceAll(/(^| )\/\/.*$/gm, '$1')
}

describe('one 30-day rule and second export wiring: rows S3, T3, T4 and L1b', () => {
  test('S3 only dates.ts holds the standalone number 31 under src/content/ and no file holds STALE_AFTER_DAYS', () => {
    const files = walk('src/content').filter(
      (path) =>
        path.endsWith('.ts') &&
        !path.endsWith('.test.ts') &&
        !path.includes('/test-registers/') &&
        !path.includes('/records/counties/'),
    )
    expect(files.length).toBeGreaterThan(10)
    const hits: { path: string; count: number }[] = []
    const staleAfter: string[] = []
    for (const path of files) {
      const stripped = stripComments(readFileSync(path, 'utf8'))
      const found = [...stripped.matchAll(/(?<![\w'"-])31(?![\w'"-])/g)]
      if (found.length > 0) hits.push({ path, count: found.length })
      if (stripped.includes('STALE_AFTER_DAYS')) staleAfter.push(path)
    }
    expect(hits).toEqual([{ path: 'src/content/dates.ts', count: 1 }])
    expect(staleAfter).toEqual([])
  })

  test('T3 no non-test file under src/ outside test-registers/ mentions test-registers', () => {
    const files = walk('src').filter(
      (path) => !path.endsWith('.test.ts') && !path.endsWith('.test.tsx') && !path.includes('/test-registers/'),
    )
    expect(files.length).toBeGreaterThan(50)
    const bad = files.filter((path) => readFileSync(path, 'utf8').includes('test-registers'))
    expect(bad).toEqual([])
  })

  test('T4 package.json check runs build:withdrawn between vp build and check-export', () => {
    const parsed: unknown = JSON.parse(readFileSync('package.json', 'utf8'))
    const scripts: unknown = typeof parsed === 'object' && parsed !== null ? Reflect.get(parsed, 'scripts') : undefined
    const buildWithdrawn: unknown =
      typeof scripts === 'object' && scripts !== null ? Reflect.get(scripts, 'build:withdrawn') : undefined
    const check: unknown = typeof scripts === 'object' && scripts !== null ? Reflect.get(scripts, 'check') : undefined
    expect(buildWithdrawn).toBe('node scripts/build-withdrawn-export.ts')
    expect(check).toContain('vp build && node scripts/build-withdrawn-export.ts && node scripts/check-export.ts')
  })

  test('L1b registerAddresses holds every record link url and the ZIP table Census link once', () => {
    const actual = registerAddresses()
    const recordUrls = shippedRegister.flatMap((record) => ('links' in record ? record.links.map((l) => l.url) : []))
    expect(actual).toEqual([...recordUrls, zipTableSource.link.url])
    expect(actual.filter((url) => url === zipTableSource.link.url)).toHaveLength(1)
  })
})
