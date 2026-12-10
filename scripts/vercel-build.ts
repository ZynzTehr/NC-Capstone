// scripts/vercel-build.ts
// Run by Vercel's Git auto-deploy (`buildCommand` in root `vercel.json`):
// verifies the tree is clean, checks content freshness, builds out/, verifies the export,
// removes out/vercel.json so /vercel.json returns 404, and confirms build-commit is clean.
import { execFileSync } from 'node:child_process'
import { readFileSync, rmSync } from 'node:fs'
import { buildCommitOf } from './deployed-checks.ts'
import { treeState } from './tree-state.ts'

function run(command: string, args: string[]): void {
  execFileSync(command, args, { stdio: 'inherit' })
}

const dirty = treeState()
if (dirty !== '') {
  console.error(`vercel-build: refusing to deploy from a dirty tree:\n${dirty}`)
  process.exit(1)
}

run('node', ['scripts/check-content.ts'])
run('pnpm', ['run', 'build'])
run('node', ['scripts/check-export.ts'])
rmSync('out/vercel.json', { force: true })

const head = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim()
const built = buildCommitOf(readFileSync('out/index.html', 'utf8'))
if (built !== head) {
  console.error(`vercel-build: out/index.html build-commit is ${built ?? 'missing'}, expected ${head}`)
  process.exit(1)
}
