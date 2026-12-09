// scripts/write-third-party-licences.ts
// Writes public/third-party-licences.txt from node_modules and docs/licences/. Run it with `node scripts/write-third-party-licences.ts`
// after any change to a dependency or to a font under public/, then commit the file; scripts/third-party-licences.test.ts fails until
// the committed file is what this writes.
import { writeFileSync } from 'node:fs'
import { buildLicenceFile, FILE_PATH } from './third-party-licences.ts'

writeFileSync(FILE_PATH, buildLicenceFile())
console.log(`wrote ${FILE_PATH}`)
