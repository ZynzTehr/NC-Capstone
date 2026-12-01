// scripts/check-content.ts
// Run as `node scripts/check-content.ts` or `pnpm check:content`. Checks the register against today's date.
import { checkContent } from '../src/packages/content/index.ts'

const now = new Date()
const pad = (value: number): string => String(value).padStart(2, '0')
const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`

const problems = checkContent(today)
if (problems.length === 0) {
  console.log(`check-content: the register is current on ${today}`)
} else {
  for (const problem of problems) console.error(`check-content: ${problem.id} ${JSON.stringify(problem)}`)
  process.exit(1)
}
