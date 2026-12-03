// scripts/check-content.ts
// Run as `node scripts/check-content.ts` or `pnpm check:content`. Checks the register against today's date.
// `--due` lists each record's last current day and days left instead. `--today=YYYY-MM-DD` sets the date.
import { register } from '../src/packages/content/index.ts'
import { runCheckContent } from './check-content-options.ts'

const now = new Date()
const pad = (value: number): string => String(value).padStart(2, '0')
const localToday = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`

const result = runCheckContent(process.argv.slice(2), register, localToday)
for (const line of result.out) console.log(line)
for (const line of result.err) console.error(line)
process.exit(result.code)
