// src/ui/shell/screens.ts
import type { ComponentType } from 'react'
import { About } from '../screens/about/about'
import { Start } from '../screens/start/start'
import type { Memory } from './memory'

export const SCREEN_IDS = [
  'start',
  'enter',
  'picture',
  'request',
  'card-bill',
  'routes',
  'food',
  'record',
  'week-sheet',
  'sheet',
  'copy',
  'update',
  'continue',
  'card-guide',
  'bank',
  'clear',
  'about',
] as const
export type ScreenId = (typeof SCREEN_IDS)[number]

const KNOWN: readonly string[] = SCREEN_IDS

export function isScreenId(value: unknown): value is ScreenId {
  return typeof value === 'string' && KNOWN.includes(value)
}

export type ScreenDef = {
  id: ScreenId
  /** The page title, from the Title column. */
  title: string
  canShow: (memory: Memory) => boolean
  Component: ComponentType
}
/** Only built screens are in the registry. An id with no entry cannot be shown. */
export type Registry = Partial<Record<ScreenId, ScreenDef>>

export const screens: Registry = {
  start: { id: 'start', title: 'Start', canShow: () => true, Component: Start },
  about: { id: 'about', title: 'About and limits', canShow: () => true, Component: About },
}
