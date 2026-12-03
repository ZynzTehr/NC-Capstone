// src/packages/content/register.ts
import { californiaRecord } from './records/california.ts'
import { californiaCounties } from './records/counties/index.ts'
import { somewhereElse } from './records/somewhere-else.ts'
import type { Register } from './types.ts'

/** The shipped list, in chooser order: the statewide record, the 58 counties in name order, Somewhere else. */
export const register: Register = [californiaRecord, ...californiaCounties, somewhereElse]
