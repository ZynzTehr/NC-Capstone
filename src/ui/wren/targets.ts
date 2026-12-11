// src/ui/wren/targets.ts
// The closed list of the things Wren can point at (ticket 58, the Target ids table). No React and no CSS import, so a unit
// test can read it. An element carries `data-help="<id>"` through `helpAttr`. A target counts only when its element is in
// the page, has a size above zero and is not hidden, so `when` says only what puts the element there.
import type { ScreenId } from '../shell/screen-ids'

/** A screen Wren is on: a registered screen or the About dialog. */
export type WrenScreen = ScreenId | 'about'

export type TargetSpec = {
  id: string
  /** The screens the element is on, or every screen. */
  screens: readonly WrenScreen[] | 'every'
  /** `always`, or the state that puts the element on the screen. */
  when: string
}

const ALWAYS = 'always'

export const TARGET_LIST = [
  { id: 'screen-heading', screens: 'every', when: ALWAYS },
  { id: 'foot-saved', screens: 'every', when: ALWAYS },
  { id: 'tab-food', screens: 'every', when: ALWAYS },
  { id: 'tab-week-sheet', screens: 'every', when: 'the sheet tab is shown' },

  { id: 'start-money', screens: ['start'], when: ALWAYS },
  { id: 'start-food', screens: ['start'], when: ALWAYS },
  { id: 'start-continue', screens: ['start'], when: ALWAYS },
  { id: 'start-example', screens: ['start'], when: ALWAYS },
  { id: 'start-blank-sheet', screens: ['start'], when: ALWAYS },

  { id: 'guided-skip', screens: ['guided'], when: 'step 1, and the last step while nothing is answered' },
  { id: 'guided-day1', screens: ['guided'], when: 'the step that has the plan line' },
  { id: 'guided-owed', screens: ['guided'], when: 'the step Payments I owe' },
  { id: 'guided-income', screens: ['guided'], when: 'the income step' },
  { id: 'guided-bank', screens: ['guided'], when: 'the step What I have' },

  { id: 'enter-day1', screens: ['enter'], when: ALWAYS },
  { id: 'enter-plan-end', screens: ['enter'], when: ALWAYS },
  { id: 'enter-money', screens: ['enter'], when: ALWAYS },
  { id: 'enter-card-access', screens: ['enter'], when: ALWAYS },
  { id: 'enter-add-cost', screens: ['enter'], when: ALWAYS },
  { id: 'enter-pay', screens: ['enter'], when: ALWAYS },
  { id: 'enter-bank', screens: ['enter'], when: ALWAYS },
  { id: 'enter-withdrawals', screens: ['enter'], when: ALWAYS },
  { id: 'enter-plan-unsure', screens: ['enter'], when: 'the plan end is not locked' },
  { id: 'enter-permitted', screens: ['enter'], when: 'a cost is open' },
  { id: 'enter-assets', screens: ['enter'], when: ALWAYS },

  { id: 'picture-first-short', screens: ['picture'], when: 'a short day exists' },
  { id: 'picture-key-short', screens: ['picture'], when: ALWAYS },
  { id: 'picture-key-pay', screens: ['picture'], when: ALWAYS },
  { id: 'picture-howlong', screens: ['picture'], when: ALWAYS },
  { id: 'picture-usable', screens: ['picture'], when: ALWAYS },
  { id: 'picture-not-all-clear', screens: ['picture'], when: ALWAYS },
  { id: 'picture-list-toggle', screens: ['picture'], when: ALWAYS },
  { id: 'picture-sheet', screens: ['picture'], when: ALWAYS },
  { id: 'picture-change', screens: ['picture'], when: ALWAYS },
  { id: 'picture-food', screens: ['picture'], when: ALWAYS },
  { id: 'picture-update', screens: ['picture'], when: ALWAYS },
  { id: 'picture-record', screens: ['picture'], when: ALWAYS },
  { id: 'picture-back-on-track', screens: ['picture'], when: 'the ring is drawn' },

  { id: 'update-extend', screens: ['update'], when: 'the plan is shorter than 180 days' },
  { id: 'record-choose', screens: ['record'], when: 'a record is saved' },
  { id: 'continue-scan', screens: ['continue'], when: 'the camera is not on' },
  { id: 'request-print', screens: ['request'], when: 'the screen has the print button' },
  { id: 'sheet-sections', screens: ['week-sheet'], when: ALWAYS },
  { id: 'sheet-print', screens: ['week-sheet', 'sheet'], when: ALWAYS },
  { id: 'routes-places', screens: ['routes'], when: ALWAYS },
  { id: 'food-zip', screens: ['food'], when: 'the place is California' },
  { id: 'clear-button', screens: ['clear'], when: 'work is held' },
  { id: 'about-keep-off', screens: ['about'], when: 'the dialog is open' },

  { id: 'credit-questions', screens: ['credit'], when: ALWAYS },
  { id: 'credit-word-bureau', screens: ['credit-route'], when: 'step 4 of the report route, reader ready' },
  { id: 'credit-word-collection', screens: ['credit-route'], when: 'step 4 of the report route, reader ready' },
  { id: 'credit-word-inquiry', screens: ['credit-route'], when: 'step 4 of the report route, reader ready' },
  { id: 'credit-word-dispute', screens: ['credit-route'], when: 'step 4 of the report route, reader ready' },
  { id: 'credit-word-freeze', screens: ['credit-route'], when: 'step 4 of the report route, reader ready' },
  { id: 'credit-word-fraud-alert', screens: ['credit-route'], when: 'step 4 of the report route, reader ready' },
] as const satisfies readonly TargetSpec[]

export type TargetId = (typeof TARGET_LIST)[number]['id']

/** The screens whose elements carry their `data-help` marks so far. A hop is offered only to one of these: on any other screen
 *  Wren answers in words and offers no button, because it could not point there. Every registered screen Wren has an answer
 *  for is marked (stages B and C); the two credit screens are placed in stage F. */
export const MARKED_SCREENS: readonly WrenScreen[] = [
  'start',
  'guided',
  'enter',
  'picture',
  'update',
  'record',
  'request',
  'week-sheet',
  'sheet',
  'copy',
  'continue',
  'clear',
  'examples',
  'routes',
  'food',
  'credit',
  'credit-route',
]

/** The step of the guided start (counting from 1) each of its targets is drawn on. The guided start opens on the step the person
 *  last left, or on step 1 when no answer is held, so a target is found on arriving only when its step is that one. */
export const GUIDED_TARGET_STEP: Partial<Record<TargetId, number>> = {
  'guided-day1': 1,
  'guided-skip': 1,
  'guided-bank': 2,
  'guided-owed': 4,
  'guided-income': 5,
}

/** The targets a person never finds drawn on arriving at a fresh guided start, because they sit on a later step. */
export const LATER_STEP_TARGETS: readonly TargetId[] = ['guided-bank', 'guided-owed', 'guided-income']

/** True when a person who arrives at the guided start, which opens on `resumeStep`, finds the target drawn. Any target that is not
 *  one of the guided start's own is true here: the other screens have their own facts. */
export function guidedTargetArrives(id: TargetId, resumeStep: number): boolean {
  const step = Object.hasOwn(GUIDED_TARGET_STEP, id) ? GUIDED_TARGET_STEP[id] : undefined
  return step === undefined || step === resumeStep
}

/** The attribute that marks an element as a target. */
export function helpAttr(id: TargetId): { 'data-help': TargetId } {
  return { 'data-help': id }
}

/** True when the id is on `screen`: a screen of its own, or every screen. */
export function targetOnScreen(id: TargetId, screen: WrenScreen): boolean {
  const spec: TargetSpec | undefined = TARGET_LIST.find((entry) => entry.id === id)
  if (spec === undefined) return false
  return spec.screens === 'every' || spec.screens.includes(screen)
}
