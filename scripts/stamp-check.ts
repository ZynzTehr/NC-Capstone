// scripts/stamp-check.ts
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { outHash } from './out-hash.ts'
import { treeState } from './tree-state.ts'

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim()

const stamp = {
  commit: git('rev-parse', '--short', 'HEAD'),
  dirty: treeState() !== '',
  outHash: outHash('out'),
  at: new Date().toISOString(),
}
mkdirSync('artifacts', { recursive: true })
writeFileSync('artifacts/check-pass.json', `${JSON.stringify(stamp, null, 2)}\n`)
console.log(`pass stamp written for ${stamp.commit}${stamp.dirty ? ' (dirty)' : ''}`)
