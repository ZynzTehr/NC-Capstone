// e2e/support/a11y-table.ts
// The table of screens by states. The shared accessibility fixture reads SCREENS and STATES from here, so there is one
// source, and `scripts/a11y-coverage.ts` compares the cells marked visited with the labels the fixture recorded.
import { SCREEN_IDS } from '../../src/ui/shell/screen-ids.ts'

/** The closed list of screen ids, read from the shell, with the three that are not in it. About and limits is a dialog of the
 *  frame and not a screen (ticket 56, stage D), but it has its own states, so it keeps its row. */
export const SCREENS: string[] = [
  ...SCREEN_IDS,
  'about',
  'landing',
  'error-screen',
  'fallback',
  // The pages a person meets when the app does not start (ticket 61, stage 3e): the static not-found page, and the two notes in
  // index.html's root for a browser with scripts off and for a load that did not finish.
  'not-found',
  'no-script',
  'load-failed',
]
/** The States section of DESIGN.md. */
export const STATES = [
  'empty',
  'filled',
  'partial',
  'unresolved',
  'error',
  'fictional',
  'stale',
  'withdrawn',
  'after-print',
  'outside-link',
] as const

/** Wren's own states (ticket 58): the dock at rest, the panel open, an answer with its button, and the spotlight. They are
 *  checked on every screen Wren is on and in the About dialog (stage C), and each is a label `<screen>/<state>`. The two credit
 *  screens join them in stage F. */
export const WREN_SCREENS = [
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
  'about',
] as const
export const WREN_STATES = ['wren-dock', 'wren-panel', 'wren-answer', 'wren-spotlight'] as const

const LETTERS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'j', 'k', 'm', 'n', 'p', 'q'] as const
const REASON_TEXT: Record<(typeof LETTERS)[number], string> = {
  a: 'The screen has no field or action that can fail.',
  b: 'The screen shows no money figure.',
  c: 'The screen lists no costs and no unresolved heading.',
  d: "The screen's text does not change with the age of a record or with a withdrawn record.",
  e: 'The after-print line is shown by the sheet preview and by My week sheet only.',
  f: 'The screen has no outside link.',
  g: 'The screen opens only when the session holds a plan and a count, so it has no empty state.',
  h: 'No control opens this state in a browser. It is proved at the package level.',
  j: 'This page has one state, its outside link.',
  k: 'With no work held, the error screen is the state error.',
  m: 'Its ticket is deferred: the screen or the export it needs is not built.',
  n: 'The screen opens only when the session is empty, so it has no fictional state.',
  p: 'The screen shows no unresolved heading. Of the sheets, only My week sheet shows a payment method unresolved.',
  q: 'This static page has one state and holds nothing a person can change.',
}
export const REASONS: Record<string, string> = REASON_TEXT

/** `v` is visited. A reason letter is a cell that cannot occur. */
export type Cell = 'v' | keyof typeof REASON_TEXT
export type State = (typeof STATES)[number]

// The rows are read as ten letters, in the order of STATES.
//
// Deferred, not built: tickets 18, 19, 20, 21 and 29 are deferred (spec, Revised Plan, 2026-12-03, "The cut to Dec 10").
// The screens `card-bill`, `card-guide` and `bank` are in the shell's closed list and have no component, and the cells
// `routes/withdrawn` and `sheet/withdrawn` need the second export of ticket 29. Each of those cells carries the letter
// `m`. A cell goes back to `v` when the ticket that builds it lands.
const ROWS: Record<string, string> = {
  start: 'v v b c a v d d e f',
  enter: 'v v v v v v d d v f',
  picture: 'v v v v a v v h e v',
  request: 'v v v c v v v h e f',
  'card-bill': 'm m m c m m m m e m',
  routes: 'v v b c a v d m e f',
  // Ticket 61, stage 3a, D2: the ZIP error moves focus to the ZIP box, so food/error is a state of its own, visited by audit-defects.spec.ts.
  food: 'v v b c v v v h e v',
  record: 'v v v c v v d h e f',
  'week-sheet': 'g v v v v v d d v f',
  sheet: 'v v v p a v v m v f',
  copy: 'v v v c a v d d e f',
  update: 'g v v c v v d d e f',
  continue: 'v v v c v v d d e f',
  'card-guide': 'm m b c a m m m e m',
  bank: 'm m b c a m m h e m',
  clear: 'v v b c a v d d e f',
  about: 'v v b c a v d d e f',
  examples: 'v v b c a v d d e f',
  guided: 'v v v v v n d d e f',
  // The credit section (ticket 57) has no field, no figure and no stored answer. The question shows no outside link; a route's
  // step with a link box is its outside-link state. A withdrawn route is proved at the package level (CV7).
  credit: 'v a b c a v d h e f',
  'credit-route': 'v a b c a v v h e v',
  // The opening page (ticket 59) is in front of Start at every load: no field, no figure, no work held, one state.
  landing: 'v a b c a n d d e f',
  'error-screen': 'k v b c v v d d e f',
  fallback: 'j j j j j j j j j v',
  // Static pages with one state each (ticket 61, stage 3e). Their words are the owner's; none holds a field or a figure.
  'not-found': 'v q q q q q q q q q',
  'no-script': 'v q q q q q q q q q',
  'load-failed': 'v q q q q q q q q q',
}

function cellOf(letter: string | undefined, where: string): Cell {
  if (letter === 'v') return letter
  const reason = LETTERS.find((key) => key === letter)
  if (reason === undefined) throw new Error(`the table has no valid letter for ${where}`)
  return reason
}

function rowOf(screen: string): Record<State, Cell> {
  const letters = (ROWS[screen] ?? '').split(' ')
  const at = (index: number): Cell => cellOf(letters[index], `${screen}/${STATES[index]}`)
  return {
    empty: at(0),
    filled: at(1),
    partial: at(2),
    unresolved: at(3),
    error: at(4),
    fictional: at(5),
    stale: at(6),
    withdrawn: at(7),
    'after-print': at(8),
    'outside-link': at(9),
  }
}

export const TABLE: Record<string, Record<State, Cell>> = Object.fromEntries(
  SCREENS.map((screen) => [screen, rowOf(screen)]),
)
