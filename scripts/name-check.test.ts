import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'
import { name } from '../app.config.ts'
import { holdsName, isExempt, needles } from './name-check.ts'

const INVENTED = 'Zed Quill'

describe('name check functions', () => {
  test('needles gives the four joined forms', () => {
    expect(needles(INVENTED)).toEqual(['zedquill', 'zed quill', 'zed-quill', 'zed_quill'])
  })
  test('each joined form matches', () => {
    for (const form of ['ZedQuill', 'Zed Quill', 'zed-quill', 'ZED_QUILL']) {
      expect(holdsName('src/x.ts', `// ${form}`, INVENTED)).toBe(true)
    }
  })
  test('a match is found across a line break', () => {
    expect(holdsName('src/x.ts', 'Zed\n   Quill', INVENTED)).toBe(true)
  })
  test('a match is found in a path', () => {
    expect(holdsName('src/zed-quill.ts', '', INVENTED)).toBe(true)
  })
  test('one word alone does not match', () => {
    expect(holdsName('src/x.ts', 'Zed is here', INVENTED)).toBe(false)
  })
  test('isExempt follows its rules', () => {
    expect(isExempt('app.config.ts')).toBe(true)
    expect(isExempt('docs/stack.md')).toBe(true)
    expect(isExempt('.scratch/first-build/spec.md')).toBe(true)
    expect(isExempt('README.md')).toBe(true)
    expect(isExempt('src/readme.md')).toBe(false)
    expect(isExempt('src/main.tsx')).toBe(false)
    expect(isExempt('other/app.config.ts')).toBe(false)
  })
})

describe('the working name', () => {
  test('is at least 3 characters', () => {
    expect(name.trim().length).toBeGreaterThanOrEqual(3)
  })
  test('appears only in exempt files', () => {
    const listed = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], {
      encoding: 'utf8',
    })
      .split('\0')
      .filter((path) => path !== '')
    const offenders: string[] = []
    for (const path of listed) {
      if (isExempt(path) || !existsSync(path)) continue
      const bytes = readFileSync(path)
      const binary = bytes.subarray(0, 8000).includes(0)
      if (holdsName(path, binary ? '' : bytes.toString('utf8'), name)) offenders.push(path)
    }
    expect(offenders).toEqual([])
  })
})
