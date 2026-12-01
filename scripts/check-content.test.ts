// scripts/check-content.test.ts
// Row K1: Node can load the script, and its verdict matches checkContent for the machine's local date.
import { spawnSync } from 'node:child_process'
import { describe, expect, test } from 'vite-plus/test'
import { checkContent } from '../src/packages/content/index.ts'

const pad = (value: number): string => String(value).padStart(2, '0')

describe('scripts/check-content.ts', () => {
  test('K1 loads under Node and reports what checkContent reports', () => {
    const now = new Date()
    const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
    const problems = checkContent(today)
    const run = spawnSync('node', ['scripts/check-content.ts'], { encoding: 'utf8' })
    const output = `${run.stdout}${run.stderr}`
    expect(output).not.toMatch(/ERR_|SyntaxError|Cannot find module|Unknown file extension/)
    const lines = output.split('\n').filter((line) => line !== '')
    if (problems.length === 0) {
      expect(run.status).toBe(0)
      expect(lines).toHaveLength(1)
    } else {
      expect(run.status).toBe(1)
      expect(lines).toHaveLength(problems.length)
      for (const problem of problems) expect(output).toContain(problem.id)
    }
  })
})
