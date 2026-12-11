// scripts/supply-chain.test.ts
// Rows D1 to D6 of ticket 37: offline lockfile, package.json and tracked-tree hygiene checks. No network, no YAML library.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'

const LIFECYCLE_SCRIPTS = ['preinstall', 'install', 'postinstall', 'prepare'] as const

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function stringMap(value: unknown): Record<string, string> {
  if (!isRecord(value)) return {}
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(value)) if (typeof v === 'string') out[k] = v
  return out
}

function unquote(name: string): string {
  return name.replace(/^['"]|['"]$/g, '')
}

/** Pure offline supply-chain hygiene checks (rows D2 to D6). Returns one problem string per fault. */
export function supplyChainProblems(pkg: unknown, lockText: string, tracked: string[]): string[] {
  const problems: string[] = []
  const pkgObj = isRecord(pkg) ? pkg : {}
  const scripts = stringMap(pkgObj['scripts'])
  for (const key of LIFECYCLE_SCRIPTS) {
    if (Object.hasOwn(scripts, key)) problems.push(`D2 package.json defines lifecycle script ${key}`)
  }

  for (const path of tracked) {
    if (path === '.npmrc' || path.endsWith('/.npmrc')) problems.push(`D5 tracked .npmrc file: ${path}`)
  }

  const lines = lockText.split(/\r?\n/)
  const lockSpecs: { dependencies: Record<string, string>; devDependencies: Record<string, string> } = {
    dependencies: {},
    devDependencies: {},
  }
  let section: 'dependencies' | 'devDependencies' | null = null
  let currentPkg: string | null = null

  for (let index = 0; index < lines.length; index += 1) {
    const raw = lines[index] ?? ''
    const trimmed = raw.trim()
    if (trimmed.startsWith('resolution:')) {
      if (!trimmed.includes('integrity: sha512-')) problems.push(`D3 lockfile line ${index + 1} lacks sha512 integrity`)
      if (/\b(tarball|repo|directory):/.test(trimmed))
        problems.push(`D4 lockfile line ${index + 1} uses non-registry resolution`)
    }
    if (trimmed === 'requiresBuild: true') problems.push(`D5 lockfile line ${index + 1} has requiresBuild: true`)

    if (raw === '    dependencies:') {
      section = 'dependencies'
      currentPkg = null
      continue
    }
    if (raw === '    devDependencies:') {
      section = 'devDependencies'
      currentPkg = null
      continue
    }
    if (section !== null) {
      if (raw !== '' && !raw.startsWith('     ')) {
        section = null
        currentPkg = null
        continue
      }
      const nameMatch = /^      ([^:\s][^:]*):\s*$/.exec(raw)
      if (nameMatch?.[1] !== undefined) {
        currentPkg = unquote(nameMatch[1].trim())
        continue
      }
      const specMatch = /^        specifier:\s*(.+)$/.exec(raw)
      if (currentPkg !== null && specMatch?.[1] !== undefined) {
        lockSpecs[section][currentPkg] = unquote(specMatch[1].trim())
      }
    }
  }

  for (const kind of ['dependencies', 'devDependencies'] as const) {
    const declared = stringMap(pkgObj[kind])
    const locked = lockSpecs[kind]
    for (const [name, version] of Object.entries(declared)) {
      if (/^[~^]/.test(version)) problems.push(`D6 ${kind}.${name} uses an unpinned range in package.json`)
      const spec = locked[name]
      if (spec === undefined) problems.push(`D6 ${kind}.${name} missing from lockfile importers`)
      else if (spec !== version) problems.push(`D6 ${kind}.${name} lockfile specifier differs from package.json`)
      else if (/^[~^]/.test(spec)) problems.push(`D6 ${kind}.${name} uses an unpinned range in lockfile`)
    }
    for (const name of Object.keys(locked)) {
      if (!Object.hasOwn(declared, name)) problems.push(`D6 ${kind}.${name} exists in lockfile but not package.json`)
    }
  }

  return problems
}

describe('supply chain hygiene (ticket 37, rows D1 to D6)', () => {
  const realPkg: unknown = JSON.parse(readFileSync('package.json', 'utf8'))
  const realLock = readFileSync('pnpm-lock.yaml', 'utf8')
  const realTracked = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).trim().split('\n')

  test('D1 the real package.json, pnpm-lock.yaml and tracked tree have zero problems', () => {
    expect(supplyChainProblems(realPkg, realLock, realTracked)).toEqual([])
  })

  test('D2 flags preinstall, install, postinstall and prepare scripts', () => {
    const base = isRecord(realPkg) ? realPkg : {}
    for (const hook of ['preinstall', 'install', 'postinstall', 'prepare']) {
      const bad = { ...base, scripts: { [hook]: 'echo bad' } }
      expect(supplyChainProblems(bad, realLock, realTracked).some((p) => p.includes('D2'))).toBe(true)
    }
  })

  test('D3 flags a resolution line missing integrity: sha512-', () => {
    const badLock = `${realLock}\n  fake@1.0.0:\n    resolution: {integrity: sha256-abc}\n`
    expect(supplyChainProblems(realPkg, badLock, realTracked).some((p) => p.includes('D3'))).toBe(true)
  })

  test('D4 flags tarball:, repo: or directory: resolutions', () => {
    for (const kind of ['tarball:', 'repo:', 'directory:']) {
      const badLock = `${realLock}\n  fake@1.0.0:\n    resolution: {integrity: sha512-abc, ${kind} https://x.invalid/a.tgz}\n`
      expect(
        supplyChainProblems(realPkg, badLock, realTracked).some((p) => p.includes('D4')),
        kind,
      ).toBe(true)
    }
  })

  test('D5 flags requiresBuild: true and any tracked .npmrc file', () => {
    const badLock = `${realLock}\n  fake@1.0.0:\n    requiresBuild: true\n`
    expect(supplyChainProblems(realPkg, badLock, realTracked).some((p) => p.includes('D5'))).toBe(true)
    expect(supplyChainProblems(realPkg, realLock, [...realTracked, '.npmrc']).some((p) => p.includes('D5'))).toBe(true)
    expect(supplyChainProblems(realPkg, realLock, [...realTracked, 'sub/.npmrc']).some((p) => p.includes('D5'))).toBe(
      true,
    )
  })

  test('D6 flags mismatched or range specifiers (^ or ~)', () => {
    const base = isRecord(realPkg) ? realPkg : {}
    const deps = stringMap(base['dependencies'])
    const drifted = { ...base, dependencies: { ...deps, react: '19.3.0' } }
    expect(supplyChainProblems(drifted, realLock, realTracked).some((p) => p.includes('D6'))).toBe(true)
    const ranged = { ...base, dependencies: { ...deps, react: '^19.3.1' } }
    const rangedLock = realLock.replace('        specifier: 19.3.1', '        specifier: ^19.3.1')
    expect(supplyChainProblems(ranged, rangedLock, realTracked).some((p) => p.includes('D6'))).toBe(true)
  })
})
