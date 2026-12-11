// scripts/build-withdrawn-export.ts
import { spawnSync } from 'node:child_process'

const run = spawnSync('node_modules/.bin/vp', ['build'], {
  stdio: 'inherit',
  env: { ...process.env, TEST_REGISTER: 'withdrawn' },
})
process.exit(run.status ?? 1)
