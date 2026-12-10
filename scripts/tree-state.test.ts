// scripts/tree-state.test.ts
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, test } from 'vite-plus/test'
import { treeState } from './tree-state.ts'

function repo(): string {
  const dir = mkdtempSync(join(tmpdir(), 'tree-state-'))
  const git = (...args: string[]) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' })
  git('init', '-q')
  git('config', 'user.email', 'a@a.invalid')
  git('config', 'user.name', 'a')
  mkdirSync(join(dir, 'public'))
  mkdirSync(join(dir, 'src'))
  writeFileSync(join(dir, '.gitignore'), 'zz-planted.*\n.env.*\nout/\n')
  writeFileSync(join(dir, 'index.html'), '<p>x</p>')
  writeFileSync(join(dir, 'public', 'a.txt'), 'a')
  writeFileSync(join(dir, 'src', 'a.ts'), 'export {}')
  git('add', '-A')
  git('commit', '-q', '-m', 'one')
  return dir
}

describe('treeState counts ignored files the build would copy', () => {
  test('a clean tree is empty, and an ignored build output is not an input', () => {
    const dir = repo()
    mkdirSync(join(dir, 'out'))
    writeFileSync(join(dir, 'out', 'index.html'), 'built')
    expect(treeState(dir)).toBe('')
    rmSync(dir, { recursive: true, force: true })
  })
  test('an ignored file under public, src or the root is dirty', () => {
    for (const file of ['public/zz-planted.html', 'public/.env.local', 'src/zz-planted.js', 'vite.zz-planted.ts']) {
      const dir = repo()
      writeFileSync(join(dir, file), 'x')
      expect(treeState(dir), file).toContain(file.split('/').pop() ?? '')
      rmSync(dir, { recursive: true, force: true })
    }
  })
  test('a tracked change is dirty', () => {
    const dir = repo()
    writeFileSync(join(dir, 'src', 'a.ts'), 'export const a = 1')
    expect(treeState(dir)).not.toBe('')
    rmSync(dir, { recursive: true, force: true })
  })
  test('a tracked file hidden with skip-worktree is dirty', () => {
    const dir = repo()
    execFileSync('git', ['update-index', '--skip-worktree', 'public/a.txt'], { cwd: dir })
    writeFileSync(join(dir, 'public', 'a.txt'), 'changed')
    expect(treeState(dir)).toContain('public/a.txt')
    rmSync(dir, { recursive: true, force: true })
  })
  test('PS-07 root .env* files and ignored 404.html / vercel.json dirty treeState, while .env.example stays clean', () => {
    for (const file of ['.env', '.env.local', '.env.production', '404.html']) {
      const dir = repo()
      writeFileSync(join(dir, '.gitignore'), 'zz-planted.*\n.env\n.env.*\n404.html\nout/\n')
      execFileSync('git', ['add', '.gitignore'], { cwd: dir })
      execFileSync('git', ['commit', '-q', '-m', 'ignore'], { cwd: dir })
      writeFileSync(join(dir, file), 'VITE_SECRET=1\n')
      expect(treeState(dir), file).toContain(file)
      rmSync(dir, { recursive: true, force: true })
    }
    const cleanDir = repo()
    writeFileSync(join(cleanDir, '.env.example'), 'EXAMPLE=1\n')
    execFileSync('git', ['add', '-f', '.env.example'], { cwd: cleanDir })
    execFileSync('git', ['commit', '-q', '-m', 'example'], { cwd: cleanDir })
    expect(treeState(cleanDir)).toBe('')
    rmSync(cleanDir, { recursive: true, force: true })
  })
})
