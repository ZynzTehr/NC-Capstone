// src/packages/content/test-registers/withdrawn.ts
import { shippedRegister } from '../shipped-register.ts'
import type { Register } from '../types.ts'

/** The records this register marks withdrawn. Every other record is the shipped one, field for field. */
export const WITHDRAWN_IDS = ['california', 'assistance-worksheet', 'card-guide', 'hardship-request'] as const

export const withdrawnRegister: Register = shippedRegister.map((record) =>
  (WITHDRAWN_IDS as readonly string[]).includes(record.id) ? { ...record, withdrawn: true } : record,
)

/** The name every other module imports from `register.ts`. The second build swaps this file in for that one, so it must export the same name. */
export const register: Register = withdrawnRegister
