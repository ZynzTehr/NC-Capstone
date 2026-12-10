// scripts/out-hash.ts
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

function walk(root: string, relative: string, files: string[]): void {
  for (const entry of readdirSync(join(root, relative), { withFileTypes: true })) {
    const path = relative === '' ? entry.name : `${relative}/${entry.name}`
    if (entry.isSymbolicLink()) throw new Error(`outHash: symlink not allowed in out/: ${path}`)
    if (entry.isDirectory()) {
      if (relative === '' && entry.name === '.vercel') continue
      if (entry.name.startsWith('.')) throw new Error(`outHash: hidden directory not allowed in out/: ${path}`)
      walk(root, path, files)
    } else {
      if (entry.name.startsWith('.')) throw new Error(`outHash: hidden file not allowed in out/: ${path}`)
      files.push(path)
    }
  }
}

/** SHA-256 over each file's path, a zero byte, its bytes and a zero byte, sorted by path. Skips a top-level .vercel folder. */
export function outHash(dir: string): string {
  const files: string[] = []
  walk(dir, '', files)
  files.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
  const hash = createHash('sha256')
  for (const file of files) {
    hash.update(file)
    hash.update(Buffer.from([0]))
    hash.update(readFileSync(join(dir, file)))
    hash.update(Buffer.from([0]))
  }
  return hash.digest('hex')
}
