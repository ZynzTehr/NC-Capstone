// src/ui/shell/today.ts
import type { ContentDate } from '../../packages/content/index'

const pad = (value: number): string => String(value).padStart(2, '0')

/** The device's local date as YYYY-MM-DD. */
export function todayLocal(): ContentDate {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}
