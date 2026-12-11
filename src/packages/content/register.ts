// src/packages/content/register.ts
import { shippedRegister } from './shipped-register.ts'
import type { Register } from './types.ts'

/** What the app reads. A test build replaces this module alone, so every other file imports it unchanged. */
export const register: Register = shippedRegister
