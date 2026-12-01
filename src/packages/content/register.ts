// src/packages/content/register.ts
import { somewhereElse } from './records/somewhere-else.ts'
import type { Register } from './types.ts'

/** The shipped list. Ticket 08 puts its two records ahead of this one. */
export const register: Register = [somewhereElse]
