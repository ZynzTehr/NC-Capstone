// src/ui/shell/screens.ts
import type { ComponentType } from 'react'
import { CardBill } from '../screens/card-bill/card-bill'
import { Bank } from '../screens/card-guide/bank'
import { CardGuide } from '../screens/card-guide/card-guide'
import { Clear } from '../screens/clear/clear'
import { ContinueScreen } from '../screens/continue/continue'
import { Copy } from '../screens/copy/copy'
import { creditCanShow, creditRouteCanShow } from '../screens/credit/can-show'
import { Credit } from '../screens/credit/credit'
import { CreditRoute } from '../screens/credit/credit-route'
import { Enter } from '../screens/enter/enter'
import { Examples } from '../screens/examples/examples'
import { Food } from '../screens/food/food'
import { foodCanShow } from '../screens/food/can-show'
import { Guided } from '../screens/guided/guided'
import { SCREEN_HEADING } from '../screens/guided/guided-words'
import { Money } from '../screens/money/money'
import { Preview } from '../screens/preview/preview'
import { copyCanShow, sheetCanShow } from '../screens/preview/build-sheet'
import { RecordScreen } from '../screens/record/record'
import { Routes } from '../screens/routes/routes'
import { Start } from '../screens/start/start'
import { Update } from '../screens/update/update'
import { WeekSheetScreen } from '../screens/week-sheet/week-sheet'
import { bankTitle, cardGuideTitle, creditStartWords } from '../../packages/content/index'
import { isEmptySession, toForecastInput, toReturnValues } from '../../packages/domain'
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
  /** The screen lays its own boxes out across the wide frame (from 64em the frame is the --wrap width on every screen).
   *  A screen without it keeps its boxes at the 36rem measure, left aligned at the frame's left edge. */
  wide?: true
  /** The screen draws its own line over its heading ("Step 1 of 2" and the fictional tag). Any other screen gets the
   *  shell's line, which holds the fictional tag alone. */
  eyebrow?: true
  /** The screen renders a full-bleed third-build spread with its own top-level GuideHeader and main region. */
  spread?: true
}
/** Only built screens are in the registry. An id with no entry cannot be shown. */
export type Registry = Partial<Record<ScreenId, ScreenDef>>

export const screens: Registry = {
  start: { id: 'start', title: 'Start', canShow: () => true, Component: Start, wide: true, spread: true },
  enter: {
    id: 'enter',
    title: 'Enter money and costs',
    canShow: () => true,
    Component: Enter,
    wide: true,
    eyebrow: true,
    spread: true,
  },
  guided: {
    id: 'guided',
    title: SCREEN_HEADING,
    canShow: (memory) => isEmptySession(memory.session),
    Component: Guided,
    wide: true,
  },
  routes: {
    id: 'routes',
    title: 'Choose my assistance route',
    canShow: () => true,
    Component: Routes,
    wide: true,
    spread: true,
  },
  food: { id: 'food', title: 'Start food assistance', canShow: foodCanShow, Component: Food, wide: true, spread: true },
  'week-sheet': {
    id: 'week-sheet',
    title: 'My week sheet',
    canShow: (memory) => toReturnValues(memory.session) !== null,
    Component: WeekSheetScreen,
    wide: true,
  },
  sheet: { id: 'sheet', title: 'Sheet preview', canShow: sheetCanShow, Component: Preview, wide: true },
  copy: { id: 'copy', title: 'Copy by hand', canShow: copyCanShow, Component: Copy },
  examples: { id: 'examples', title: 'Try a fictional example', canShow: () => true, Component: Examples },
  picture: {
    id: 'picture',
    title: 'Will my money last?',
    canShow: (memory) => toForecastInput(memory.session) !== null,
    Component: Money,
    wide: true,
    eyebrow: true,
    spread: true,
  },
  update: {
    id: 'update',
    title: 'Update from today',
    canShow: (memory) => toForecastInput(memory.session) !== null,
    Component: Update,
  },
  record: { id: 'record', title: 'Record what happened', canShow: () => true, Component: RecordScreen },
  'card-bill': {
    id: 'card-bill',
    title: 'Ask about my card bill',
    canShow: () => true,
    Component: CardBill,
    wide: true,
    spread: true,
  },
  'card-guide': {
    id: 'card-guide',
    title: cardGuideTitle,
    canShow: () => true,
    Component: CardGuide,
    wide: true,
    spread: true,
  },
  bank: { id: 'bank', title: bankTitle, canShow: () => true, Component: Bank, wide: true, spread: true },
  continue: { id: 'continue', title: 'Continue my work', canShow: () => true, Component: ContinueScreen, wide: true },
  clear: { id: 'clear', title: 'Clear my work', canShow: () => true, Component: Clear },
  credit: {
    id: 'credit',
    title: creditStartWords.titleQuestion,
    canShow: creditCanShow,
    Component: Credit,
    wide: true,
    eyebrow: true,
    spread: true,
  },
  'credit-route': {
    id: 'credit-route',
    title: creditStartWords.titleRoute,
    canShow: creditRouteCanShow,
    Component: CreditRoute,
    wide: true,
    eyebrow: true,
    spread: true,
  },
}
