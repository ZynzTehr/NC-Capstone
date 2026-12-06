// src/packages/content/register.ts
import { californiaRecord } from './records/california.ts'
import { calfreshLimitsRecord } from './records/calfresh-limits.ts'
import { californiaCounties } from './records/counties/index.ts'
import { somewhereElse } from './records/somewhere-else.ts'
import { timingTemplateRecord } from './records/timing-template.ts'
import type { Register } from './types.ts'

/** The shipped list, in chooser order: the statewide record, the 58 counties in name order, Somewhere else, then the timing request wording, then the CalFresh limits. */
export const register: Register = [
  californiaRecord,
  ...californiaCounties,
  somewhereElse,
  timingTemplateRecord,
  calfreshLimitsRecord,
]
