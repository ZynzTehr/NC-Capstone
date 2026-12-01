// src/packages/content/register.ts
import { indiana } from './records/indiana.ts'
import { sanMateo } from './records/san-mateo.ts'
import { somewhereElse } from './records/somewhere-else.ts'
import type { Register } from './types.ts'

/** The shipped list, in chooser order. */
export const register: Register = [sanMateo, indiana, somewhereElse]
