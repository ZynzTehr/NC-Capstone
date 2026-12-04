// src/ui/shell/screen-ids.ts
// The closed screen list. No React and no CSS import, so the browser tests can read it too.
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
  'examples',
  'guided',
] as const
export type ScreenId = (typeof SCREEN_IDS)[number]
