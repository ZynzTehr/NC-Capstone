// src/ui/shell/screens.ts
import type { ComponentType } from 'react'
import { About } from '../screens/about/about'
import { Copy } from '../screens/copy/copy'
import { Food } from '../screens/food/food'
import { foodCanShow } from '../screens/food/can-show'
import { Preview } from '../screens/preview/preview'
import { sheetCanShow } from '../screens/preview/build-sheet'
import { Routes } from '../screens/routes/routes'
import { Start } from '../screens/start/start'
import type { Memory } from './memory'
import { SCREEN_IDS, type ScreenId } from './screen-ids'

export { SCREEN_IDS, type ScreenId }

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
  routes: { id: 'routes', title: 'Choose my assistance route', canShow: () => true, Component: Routes },
  food: { id: 'food', title: 'Start food assistance', canShow: foodCanShow, Component: Food },
  sheet: { id: 'sheet', title: 'Sheet preview', canShow: sheetCanShow, Component: Preview },
  copy: { id: 'copy', title: 'Copy by hand', canShow: sheetCanShow, Component: Copy },
  about: { id: 'about', title: 'About and limits', canShow: () => true, Component: About },
}
