// scripts/a11y-coverage.ts
// `reset` deletes the files the fixture appends labels to. `verify` reads the Chromium file, prints each problem and
// exits 1 when there is one. WebKit is not verified, because Chromium is the required browser.
import { existsSync, readFileSync, rmSync } from 'node:fs'
import { coverageProblems, parseVisited, wrenCoverageProblems } from './a11y-coverage-checks.ts'

const FILES = { chromium: 'artifacts/a11y-visited-chromium.txt', webkit: 'artifacts/a11y-visited-webkit.txt' }

const command = process.argv[2]
if (command === 'reset') {
  for (const file of Object.values(FILES)) if (existsSync(file)) rmSync(file)
} else if (command === 'verify') {
  const problems = existsSync(FILES.chromium)
    ? (() => {
        const visited = parseVisited(readFileSync(FILES.chromium, 'utf8'))
        return [...coverageProblems(visited), ...wrenCoverageProblems(visited)]
      })()
    : ['no accessibility checks were recorded']
  for (const problem of problems) console.error(`a11y-coverage: ${problem}`)
  if (problems.length > 0) process.exit(1)
  console.log('a11y-coverage: every cell marked visited was checked')
} else {
  console.error('usage: node scripts/a11y-coverage.ts reset | verify')
  process.exit(2)
}
