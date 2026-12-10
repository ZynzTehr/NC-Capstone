// scripts/no-model-sdk.test.ts
// The suite no-model-sdk: the one check for AI packages. A change to this test is always a tier 3 ticket.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'

// Ticket 59 stage B: gsap (ScrollTrigger ships inside it) for the opening page's film, approved by the owner by name on
// 2026-12-06 ("assets and libraries.. you can bring this into the app itself too") and recorded in the ticket's Comments. It
// loads only in the landing's motion chunk, and scripts/source-bans.ts lets only that one file import it.
// Ticket 60 stage D (the owner's word of 2026-12-08, "yes, build stage D"): qrcode (MIT) draws the resume code's square and
// jsqr (Apache-2.0) reads it from the camera. qrcode is in the first load, only its encoder; jsqr loads on the press of Scan a
// code, by a dynamic import in one file. scripts/source-bans.ts lets only the named files import either.
const RUNTIME = ['react', 'react-dom', 'gsap', 'qrcode', 'jsqr']
const DEVELOPMENT = [
  'vite-plus',
  '@vitejs/plugin-react',
  'typescript',
  '@types/node',
  '@types/react',
  '@types/react-dom',
  '@playwright/test',
  '@axe-core/playwright',
  // Record 0003: Tailwind for layout scaffolding, approved by the owner on 2026-12-05.
  'tailwindcss',
  '@tailwindcss/vite',
]
const MODEL_PACKAGES = [
  'openai',
  'anthropic',
  'ai',
  'cohere-ai',
  'ollama',
  'replicate',
  'groq-sdk',
  'together-ai',
  'llamaindex',
  'langchain',
  'onnxruntime-web',
  'onnxruntime-node',
]
const MODEL_SCOPES = [
  '@anthropic-ai/',
  '@ai-sdk/',
  '@google/generative-ai',
  '@google/genai',
  '@mistralai/',
  '@langchain/',
  '@huggingface/',
  '@xenova/',
  '@azure/openai',
  '@aws-sdk/client-bedrock',
  '@tensorflow/',
  '@openai/',
  '@modelcontextprotocol/',
  '@mlc-ai/',
]
/** Ticket 01 put the Vite+ overrides in pnpm-workspace.yaml, so package.json holds none. */
const RECORDED_OVERRIDES: unknown = undefined
/** pnpm-workspace.yaml must hold exactly these lines: the two overrides from ticket 01 (updated in Batch E for PS-01/PS-08) and nothing else. */
const RECORDED_WORKSPACE = ['overrides:', '  vite@*: npm:@voidzero-dev/vite-plus-core@1.6.0', '  vitest@*: 5.1.0']

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : {}
}

/** Every reason the dependency lists, the lockfile or the tracked files break the allowlist. */
export function allowlistProblems(
  pkg: unknown,
  lockText: string,
  trackedFiles: string[],
  workspaceText: string,
): string[] {
  const problems: string[] = []
  const root = record(pkg)
  const dependencies = record(root['dependencies'])
  const devDependencies = record(root['devDependencies'])
  const names = Object.keys(dependencies)
  if (names.length !== RUNTIME.length || !RUNTIME.every((name) => names.includes(name))) {
    problems.push(`dependencies must be exactly ${RUNTIME.join(', ')}`)
  }
  for (const name of Object.keys(devDependencies)) {
    if (!DEVELOPMENT.includes(name)) problems.push(`devDependencies holds ${name}, which is not allowed`)
  }
  for (const key of ['optionalDependencies', 'peerDependencies', 'bundledDependencies', 'bundleDependencies']) {
    if (key in root) problems.push(`package.json has ${key}`)
  }
  const pnpm = record(root['pnpm'])
  for (const [where, value] of [
    ['overrides', root['overrides']],
    ['resolutions', root['resolutions']],
    ['pnpm.overrides', pnpm['overrides']],
  ] as const) {
    if (value !== undefined && JSON.stringify(value) !== JSON.stringify(RECORDED_OVERRIDES)) {
      problems.push(`package.json has ${where}`)
    }
  }
  for (const block of [dependencies, devDependencies]) {
    for (const [name, version] of Object.entries(block)) {
      if (typeof version !== 'string' || !/^\d+\.\d+\.\d+$/.test(version))
        problems.push(`${name} has the version ${String(version)}`)
    }
  }
  for (const match of lockText.matchAll(/^\s{0,4}'?(@?[a-z0-9][\w.\-/]*?)@\d/gm)) {
    const name = match[1] ?? ''
    if (MODEL_PACKAGES.includes(name) || MODEL_SCOPES.some((scope) => name.startsWith(scope))) {
      problems.push(`pnpm-lock.yaml names ${name}`)
    }
  }
  const significant = workspaceText.split('\n').filter((line) => line.trim() !== '' && !line.trim().startsWith('#'))
  if (significant.join('\n') !== RECORDED_WORKSPACE.join('\n')) {
    problems.push('pnpm-workspace.yaml differs from the two recorded overrides')
  }
  for (const file of trackedFiles) {
    const base = file.split('/').pop() ?? ''
    if ((base === '.env' || base.startsWith('.env.')) && base !== '.env.example') problems.push(`${file} is tracked`)
  }
  return problems
}

const pkg: unknown = JSON.parse(readFileSync('package.json', 'utf8'))
const lock = readFileSync('pnpm-lock.yaml', 'utf8')
const workspace = readFileSync('pnpm-workspace.yaml', 'utf8')
const tracked = execFileSync('git', ['ls-files'], { encoding: 'utf8' })
  .split('\n')
  .filter((line) => line !== '')
const withDeps = (change: (root: Record<string, unknown>) => void): unknown => {
  const copy = record(JSON.parse(JSON.stringify(pkg)))
  change(copy)
  return copy
}

function semverAtLeast(actual: string, min: [number, number, number]): boolean {
  const parts = actual.split('.').map(Number)
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return false
  const [maj = 0, minV = 0, pat = 0] = parts
  if (maj !== min[0]) return maj > min[0]
  if (minV !== min[1]) return minV > min[1]
  return pat >= min[2]
}

describe('no-model-sdk', () => {
  test('A1 the real files are clean', () => {
    expect(allowlistProblems(pkg, lock, tracked, workspace)).toEqual([])
  })
  test('A2 an added runtime package is a problem', () => {
    const bad = withDeps((root) => {
      root['dependencies'] = { ...record(root['dependencies']), zod: '4.0.0' }
    })
    expect(allowlistProblems(bad, lock, tracked, workspace)).not.toEqual([])
  })
  test('A2b qrcode and jsqr are the two allowed additions, and each is needed: removing either is a problem', () => {
    expect(allowlistProblems(pkg, lock, tracked, workspace)).toEqual([])
    expect(record(record(pkg)['dependencies'])['qrcode']).toBe('1.5.4')
    expect(record(record(pkg)['dependencies'])['jsqr']).toBe('1.4.0')
    for (const gone of ['qrcode', 'jsqr']) {
      const bad = withDeps((root) => {
        const rest = { ...record(root['dependencies']) }
        delete rest[gone]
        root['dependencies'] = rest
      })
      expect(allowlistProblems(bad, lock, tracked, workspace), gone).not.toEqual([])
    }
  })
  test('A2c every model package still fails as a runtime dependency next to the two', () => {
    for (const name of ['openai', 'anthropic', '@anthropic-ai/sdk', '@google/generative-ai', 'ai', 'langchain']) {
      const bad = withDeps((root) => {
        root['dependencies'] = { ...record(root['dependencies']), [name]: '1.0.0' }
      })
      expect(allowlistProblems(bad, lock, tracked, workspace), name).not.toEqual([])
    }
  })
  test('A2d a range or a tag on qrcode or jsqr is a problem: each is pinned to an exact version', () => {
    for (const name of ['qrcode', 'jsqr']) {
      for (const version of ['^1.0.0', '~1.0.0', 'latest', '>=1.0.0']) {
        const bad = withDeps((root) => {
          root['dependencies'] = { ...record(root['dependencies']), [name]: version }
        })
        expect(allowlistProblems(bad, lock, tracked, workspace), `${name} ${version}`).not.toEqual([])
      }
    }
  })
  test('A3 a removed runtime package is a problem', () => {
    const bad = withDeps((root) => {
      root['dependencies'] = { react: '19.3.1' }
    })
    expect(allowlistProblems(bad, lock, tracked, workspace)).not.toEqual([])
  })
  test('A4 an added development package is a problem', () => {
    const bad = withDeps((root) => {
      root['devDependencies'] = { ...record(root['devDependencies']), eslint: '9.0.0' }
    })
    expect(allowlistProblems(bad, lock, tracked, workspace)).not.toEqual([])
  })
  test('A5 a version that is not exact is a problem', () => {
    for (const version of ['^19.0.0', 'latest', 'npm:other@1.0.0']) {
      const bad = withDeps((root) => {
        root['dependencies'] = { ...record(root['dependencies']), react: version }
      })
      expect(allowlistProblems(bad, lock, tracked, workspace)).not.toEqual([])
    }
  })
  test('A6 optional and peer blocks are problems', () => {
    for (const key of ['optionalDependencies', 'peerDependencies']) {
      const bad = withDeps((root) => {
        root[key] = { x: '1.0.0' }
      })
      expect(allowlistProblems(bad, lock, tracked, workspace)).not.toEqual([])
    }
  })
  test('A7 override blocks are problems', () => {
    const top = withDeps((root) => {
      root['overrides'] = { x: '1.0.0' }
    })
    const nested = withDeps((root) => {
      root['pnpm'] = { overrides: { x: '1.0.0' } }
    })
    expect(allowlistProblems(top, lock, tracked, workspace)).not.toEqual([])
    expect(allowlistProblems(nested, lock, tracked, workspace)).not.toEqual([])
  })
  test('A8 a model package in the lockfile is a problem', () => {
    expect(allowlistProblems(pkg, `${lock}\n  openai@4.0.0:\n`, tracked, workspace)).not.toEqual([])
    expect(allowlistProblems(pkg, `${lock}\n  '@anthropic-ai/sdk@0.1.0':\n`, tracked, workspace)).not.toEqual([])
  })
  test('A9 a tracked env file is a problem', () => {
    expect(allowlistProblems(pkg, lock, [...tracked, '.env'], workspace)).not.toEqual([])
    expect(allowlistProblems(pkg, lock, [...tracked, '.env.local'], workspace)).not.toEqual([])
  })
  test('A10 .env.example and react-aria are fine', () => {
    expect(allowlistProblems(pkg, `${lock}\n  react-aria@3.0.0:\n`, [...tracked, '.env.example'], workspace)).toEqual(
      [],
    )
  })
  test('A11 pnpm-workspace.yaml must hold exactly the two recorded overrides', () => {
    const bad = [
      `${workspace}  react-dom@*: npm:some-fork@1.0.0\n`,
      `${workspace}patchedDependencies:\n  react-dom: patches/react-dom.patch\n`,
      `${workspace}catalog:\n  react: 19.0.0\n`,
      `${workspace}onlyBuiltDependencies:\n  - esbuild\n`,
      workspace.replace('5.1.0', '5.1.1'),
    ]
    for (const text of bad) expect(allowlistProblems(pkg, lock, tracked, text)).not.toEqual([])
    expect(allowlistProblems(pkg, lock, tracked, `# a comment\n${workspace}`)).toEqual([])
  })
  test('A11b (PS-01, PS-08) vite-plus and vitest stay at or above their patched floors', () => {
    const rawVitePlus = record(record(pkg)['devDependencies'])['vite-plus']
    const vitePlus = typeof rawVitePlus === 'string' ? rawVitePlus : ''
    expect(semverAtLeast(vitePlus, [1, 5, 1])).toBe(true)
    const vitestMatch = workspace.match(/vitest@\*:\s*(\d+\.\d+\.\d+)/)
    expect(vitestMatch?.[1]).toBeDefined()
    expect(semverAtLeast(vitestMatch?.[1] ?? '', [5, 0, 5])).toBe(true)
    expect(lock).toContain(`vite-plus@${vitePlus}`)
    expect(lock).toContain(`vitest@${vitestMatch?.[1] ?? ''}`)
  })
  test('A8b the added model scopes are problems', () => {
    for (const name of ['@openai/agents', '@modelcontextprotocol/sdk', '@mlc-ai/web-llm']) {
      expect(allowlistProblems(pkg, `${lock}\n  '${name}@1.0.0':\n`, tracked, workspace)).not.toEqual([])
    }
  })
})
