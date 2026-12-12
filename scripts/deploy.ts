// scripts/deploy.ts
// Manual CLI deploy (vp run deploy:site), only on the owner's word. Pushes to main auto-deploy via root vercel.json.
import { execFileSync } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { siteUrl } from '../app.config.ts'
import { refusals } from './deploy-preflight.ts'
import { deployArgs, vercelProject, vercelScope } from './deploy-config.ts'
import { outHash } from './out-hash.ts'
import { treeState } from './tree-state.ts'

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const readOrNull = (path: string): string | null => (existsSync(path) ? readFileSync(path, 'utf8') : null)

function readStamp(): { commit: string; dirty: boolean; outHash: string } | null {
  const text = readOrNull('artifacts/check-pass.json')
  if (text === null) return null
  try {
    const value: unknown = JSON.parse(text)
    if (typeof value !== 'object' || value === null) return null
    const commit: unknown = Reflect.get(value, 'commit')
    const dirty: unknown = Reflect.get(value, 'dirty')
    const hash: unknown = Reflect.get(value, 'outHash')
    if (typeof commit !== 'string' || typeof dirty !== 'boolean' || typeof hash !== 'string') return null
    return { commit, dirty, outHash: hash }
  } catch {
    return null
  }
}

const head = git('rev-parse', '--short', 'HEAD')
const reasons = refusals({
  porcelain: treeState(),
  head,
  siteUrl,
  vercelProject,
  vercelScope,
  documentHtml: readOrNull('out/index.html'),
  notFoundHtml: readOrNull('out/404.html'),
  headerFileText: readOrNull('out/vercel.json'),
  outFiles: existsSync('out')
    ? readdirSync('out', { recursive: true, encoding: 'utf8' }).map((path) => `out/${path.split('\\').join('/')}`)
    : [],
  stamp: readStamp(),
  outHash: existsSync('out') ? outHash('out') : '',
})
if (reasons.length > 0) {
  console.error('deploy refused:')
  for (const reason of reasons) console.error(`- ${reason}`)
  process.exit(1)
}

// Step 2: the register must be current. A stale record that is not withdrawn stops the deploy before the upload.
try {
  execFileSync('node', ['scripts/check-content.ts'], { stdio: 'inherit' })
} catch {
  console.error('check-content failed, nothing was uploaded')
  process.exit(1)
}

let deployment = ''
try {
  deployment = execFileSync('vercel', deployArgs(vercelProject, vercelScope), {
    encoding: 'utf8',
  }).trim()
} catch (error) {
  const output =
    error instanceof Error && 'stdout' in error
      ? String(error.stdout) + String(Reflect.get(error, 'stderr'))
      : String(error)
  console.error(output)
  process.exit(1)
}
console.log(deployment)

let passed = true
try {
  execFileSync('node', ['scripts/check-deployed.ts', '--commit', head], { stdio: 'inherit' })
} catch {
  passed = false
}

const logPath = 'artifacts/deploy-log.jsonl'
const earlier = readOrNull(logPath)
mkdirSync('artifacts', { recursive: true })
appendFileSync(
  logPath,
  `${JSON.stringify({ at: new Date().toISOString(), commit: head, result: passed ? 'pass' : 'fail', deployment })}\n`,
)

if (!passed) {
  console.error('THE DEPLOYED BUILD FAILED ITS CHECK')
  let lastPass = 'no earlier deploy passed'
  for (const line of (earlier ?? '').split('\n')) {
    if (line === '') continue
    try {
      const entry: unknown = JSON.parse(line)
      if (typeof entry === 'object' && entry !== null && Reflect.get(entry, 'result') === 'pass') {
        lastPass = String(Reflect.get(entry, 'commit'))
      }
    } catch {
      // skip a damaged line
    }
  }
  console.error(`last commit that passed: ${lastPass}`)
  console.error('rollback: check out that commit, run pnpm check, then run pnpm deploy:site')
  process.exit(1)
}
