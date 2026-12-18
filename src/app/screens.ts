// src/app/screens.ts
import { lazy, type ComponentType } from 'react'
import {
  BANK_TITLE,
  CARD_GUIDE_TITLE,
  CREDIT_ROUTE_IDS,
  CREDIT_ROUTE_TITLE,
  CREDIT_TITLE,
  ROUTE_IDS,
} from '../content/route-ids'
import type { Session } from '../domain/types'
import { Start } from '../features/cover/start'
import type { Memory } from './memory'
import { SCREEN_IDS, type ScreenId } from './screen-ids'

const hasPlan = (session: Session): boolean => session.plan !== null && session.snapshot !== null

export { SCREEN_IDS, type ScreenId }

const KNOWN: readonly string[] = SCREEN_IDS

export function isScreenId(value: unknown): value is ScreenId {
  return typeof value === 'string' && KNOWN.includes(value)
}

function lazyScreen(load: () => Promise<ComponentType>): ComponentType {
  return lazy(async () => ({ default: await load() }))
}

const Enter = lazyScreen(async () => (await import('../features/spending-plan/enter')).Enter)
const Routes = lazyScreen(async () => (await import('../features/food-help/routes')).Routes)
const Food = lazyScreen(async () => (await import('../features/food-help/food')).Food)
const WeekSheetScreen = lazyScreen(async () => (await import('../features/sheets-print/week-sheet')).WeekSheetScreen)
const Preview = lazyScreen(async () => (await import('../features/sheets-print/preview')).Preview)
const Copy = lazyScreen(async () => (await import('../features/sheets-print/copy')).Copy)
const Examples = lazyScreen(async () => (await import('../features/utility/examples')).Examples)
const Money = lazyScreen(async () => (await import('../features/spending-plan/money')).Money)
const Update = lazyScreen(async () => (await import('../features/spending-plan/update')).Update)
const RecordScreen = lazyScreen(async () => (await import('../features/utility/record')).RecordScreen)
const CardBill = lazyScreen(async () => (await import('../features/card-bill/card-bill')).CardBill)
const CardGuide = lazyScreen(async () => (await import('../features/release-card/card-guide')).CardGuide)
const Bank = lazyScreen(async () => (await import('../features/release-card/bank')).Bank)
const ContinueScreen = lazyScreen(async () => (await import('../features/resume/continue')).ContinueScreen)
const Clear = lazyScreen(async () => (await import('../features/utility/clear')).Clear)
const Credit = lazyScreen(async () => (await import('../features/credit/credit')).Credit)
const CreditRoute = lazyScreen(async () => (await import('../features/credit/credit-route')).CreditRoute)

/** Lazy-loaded dialogs, keeping them out of the initial entry chunk (ADR 0005). */
export const LazyAboutDialog = lazy(async () => ({
  default: (await import('../features/utility/about')).AboutDialog,
}))
export const LazyMotionDialog = lazy(async () => ({
  default: (await import('../design/primitives/motion/motion-dialog')).MotionDialog,
}))
export const LazyHumanHelpDialog = lazy(async () => ({
  default: (await import('./human-help-dialog')).HumanHelpDialog,
}))
export const LazySaveOptionsDialog = lazy(async () => ({
  default: (await import('../features/resume/save-options-dialog')).SaveOptionsDialog,
}))
export const LazyWhereToStartDialog = lazy(async () => ({
  default: (await import('../features/cover/where-to-start-dialog')).WhereToStartDialog,
}))

/** Lazy loader for ErrorScreen's return-block text, keeping forecast/return-values out of the initial Start bundle. */
export async function loadReturnBlockCopy() {
  return (await import('../sheets/return-block')).returnBlockCopyText
}

const COPYABLE_SHEETS = new Set(['blankWeekSheet', 'weekSheet', 'creditRoute'])

function lightFoodCanShow(memory: Memory): boolean {
  const { place } = memory.subject
  return place !== null && ROUTE_IDS.includes(place)
}

function lightSheetCanShow(memory: Memory): boolean {
  const sheet = memory.subject.sheet
  if (sheet === null) return false
  if (sheet.kind === 'blankWeekSheet' || sheet.kind === 'assistanceWorksheet') return true
  if (sheet.kind === 'weekSheet') return sheet.options !== undefined && hasPlan(memory.session)
  if (sheet.kind === 'hardshipRequest') return memory.session.hardshipRequest !== null
  if (sheet.kind === 'cardGuide') return sheet.ref === 'balance' || sheet.ref === 'bank'
  if (sheet.kind === 'creditRoute') return sheet.ref !== null && CREDIT_ROUTE_IDS.includes(sheet.ref)
  return sheet.ref !== null
}

function lightCopyCanShow(memory: Memory): boolean {
  const sheet = memory.subject.sheet
  return sheet !== null && COPYABLE_SHEETS.has(sheet.kind) && lightSheetCanShow(memory)
}

function lightCreditRouteCanShow(memory: Memory): boolean {
  const { credit } = memory.subject
  return credit !== null && CREDIT_ROUTE_IDS.includes(credit.route)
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
  routes: {
    id: 'routes',
    title: 'Choose my assistance route',
    canShow: () => true,
    Component: Routes,
    wide: true,
    spread: true,
  },
  food: {
    id: 'food',
    title: 'Start food assistance',
    canShow: lightFoodCanShow,
    Component: Food,
    wide: true,
    spread: true,
  },
  'week-sheet': {
    id: 'week-sheet',
    title: 'My week sheet',
    canShow: (memory) => hasPlan(memory.session),
    Component: WeekSheetScreen,
    wide: true,
  },
  sheet: { id: 'sheet', title: 'Sheet preview', canShow: lightSheetCanShow, Component: Preview, wide: true },
  copy: { id: 'copy', title: 'Copy by hand', canShow: lightCopyCanShow, Component: Copy },
  examples: { id: 'examples', title: 'Try a fictional example', canShow: () => true, Component: Examples },
  picture: {
    id: 'picture',
    title: 'Will my money last?',
    canShow: (memory) => hasPlan(memory.session),
    Component: Money,
    wide: true,
    eyebrow: true,
    spread: true,
  },
  update: {
    id: 'update',
    title: 'Update from today',
    canShow: (memory) => hasPlan(memory.session),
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
    title: CARD_GUIDE_TITLE,
    canShow: () => true,
    Component: CardGuide,
    wide: true,
    spread: true,
  },
  bank: { id: 'bank', title: BANK_TITLE, canShow: () => true, Component: Bank, wide: true, spread: true },
  continue: { id: 'continue', title: 'Continue my work', canShow: () => true, Component: ContinueScreen, wide: true },
  clear: { id: 'clear', title: 'Clear my work', canShow: () => true, Component: Clear },
  credit: {
    id: 'credit',
    title: CREDIT_TITLE,
    canShow: () => true,
    Component: Credit,
    wide: true,
    eyebrow: true,
    spread: true,
  },
  'credit-route': {
    id: 'credit-route',
    title: CREDIT_ROUTE_TITLE,
    canShow: lightCreditRouteCanShow,
    Component: CreditRoute,
    wide: true,
    eyebrow: true,
    spread: true,
  },
}
