// scripts/check-export.ts
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import {
  anchorProblems,
  brandFileProblems,
  bundleProblems,
  cssProblems,
  exportFileProblems,
  fileProblems,
  firstLoadAssets,
  FIRST_LOAD_LIMIT_BYTES,
  inlineProblems,
  landingProblems,
  scanChunkProblems,
  staticLoads,
  testRegisterProblems,
} from './export-checks.ts'

const OUT = 'out'

function listFiles(dir: string, symlinks: string[]): string[] {
  const files: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isSymbolicLink()) {
      symlinks.push(path)
      continue
    }
    if (entry.isDirectory()) files.push(...listFiles(path, symlinks))
    else files.push(path)
  }
  return files
}

function gzipBytes(path: string): number {
  return gzipSync(readFileSync(path), { level: 9 }).length
}

const problems: string[] = []
const indexPath = join(OUT, 'index.html')

if (!existsSync(indexPath)) {
  console.error(`${indexPath} does not exist`)
  process.exit(1)
}

const symlinks: string[] = []
const files = listFiles(OUT, symlinks)
for (const link of symlinks) problems.push(`${link}: symlink in the export`)
for (const file of files) {
  if (file.endsWith('.html')) {
    const html = readFileSync(file, 'utf8')
    problems.push(...inlineProblems(file, html))
    problems.push(...testRegisterProblems(file, html))
    problems.push(...anchorProblems(file, html))
    problems.push(...bundleProblems(file, html))
  }
  if (file.endsWith('.css')) {
    const css = readFileSync(file, 'utf8')
    problems.push(...cssProblems(file, css))
    problems.push(...bundleProblems(file, css))
  }
  if (file.endsWith('.js')) problems.push(...bundleProblems(file, readFileSync(file, 'utf8')))
  if (file.endsWith('.map')) problems.push(`${file}: source map in the export`)
}

const assets = firstLoadAssets(readFileSync(indexPath, 'utf8'))
const loaded = [indexPath]
for (const asset of assets) {
  const path = join(OUT, asset)
  if (existsSync(path)) loaded.push(path)
  else problems.push(`${asset}: listed by ${indexPath} but missing from ${OUT}/`)
}

// A script of the first load may import another file by a static import (the bundler puts the helpers that two chunks share in
// one file). That file is fetched with the first load, so it is counted in it and is not a lazy chunk.
const imported = staticLoads(
  loaded.filter((path) => path.endsWith('.js')).map((path) => path.split('\\').join('/')),
  (path) => (existsSync(path) ? readFileSync(path, 'utf8') : null),
)
for (const path of imported) {
  loaded.push(path)
  assets.push(`/${path.slice(`${OUT}/`.length)}`)
}

let total = 0
for (const path of loaded) {
  const bytes = gzipBytes(path)
  total += bytes
  console.log(`${String(bytes).padStart(8)} B gzip  ${path}`)
}
console.log(`${String(total).padStart(8)} B gzip  total (limit ${FIRST_LOAD_LIMIT_BYTES})`)
if (total > FIRST_LOAD_LIMIT_BYTES)
  problems.push(`first load is ${total} bytes, over the ${FIRST_LOAD_LIMIT_BYTES} limit`)
problems.push(
  ...landingProblems(
    loaded.map((path) => ({ path, text: readFileSync(path, 'utf8') })),
    assets,
    files.map((path) => ({ path: path.split('\\').join('/'), bytes: gzipBytes(path) })),
  ),
)

problems.push(
  ...scanChunkProblems(
    assets,
    files.map((path) => ({ path: path.split('\\').join('/'), bytes: gzipBytes(path) })),
  ),
)

problems.push(...brandFileProblems(files.map((path) => ({ path }))))
problems.push(...exportFileProblems(files))
problems.push(...fileProblems(files.map((path) => ({ path: path.split('\\').join('/'), bytes: lstatSync(path).size }))))

if (problems.length > 0) {
  for (const problem of problems) console.error(problem)
  process.exit(1)
}
console.log(`export checks passed on ${files.length} files`)
