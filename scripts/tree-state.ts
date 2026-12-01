// scripts/tree-state.ts
import { execFileSync } from 'node:child_process'

/** The paths the build reads. Ignored files here still reach out/, so they count as a dirty tree. */
const BUILD_INPUTS = [
  'public',
  'src',
  'index.html',
  'app.config.ts',
  'vite.config.ts',
  'playwright.config.ts',
  'tsconfig.json',
]

function git(cwd: string, ...args: string[]): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
}

/**
 * Empty when the tree is clean. Otherwise the lines of git status --porcelain, the ignored files under the build
 * inputs, and any tracked file hidden with assume-unchanged or skip-worktree.
 */
export function treeState(cwd: string = process.cwd()): string {
  const lines = git(cwd, 'status', '--porcelain').split('\n')
  lines.push(
    ...git(cwd, 'status', '--porcelain', '--ignored', '--', ...BUILD_INPUTS)
      .split('\n')
      .filter((line) => line.startsWith('!!')),
  )
  for (const line of git(cwd, 'ls-files', '-v').split('\n')) {
    if (/^[a-zS] /.test(line)) lines.push(`hidden ${line.slice(2)}`)
  }
  return [...new Set(lines.filter((line) => line !== ''))].join('\n')
}
