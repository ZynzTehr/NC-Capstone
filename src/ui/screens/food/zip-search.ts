// src/ui/screens/food/zip-search.ts
// The state of the California food screen: the ZIP box, the county list and the result. It is React state of that
// screen and of nothing else. It is never in the subject, the session, the history entry, the title or any storage.
import { lookupZip, statusOne, statusSeveral, statusUnknown, type ZipLookup } from '../../../packages/content/index'

/** How a card came to be shown. `back` is a card opened again from a preview, which has no chip. */
export type Shown =
  | { kind: 'none' }
  | { kind: 'card'; county: string; how: 'zip' | 'list' | 'choice' | 'back'; zip: string }
  | { kind: 'several'; zip: string; counties: string[] }
  | { kind: 'unknown'; zip: string }

/** Where focus goes after the change: the heading of the result, the county list, the ZIP box, or nowhere. Each change makes a
 *  new request, so a second move to the same target is still a move. */
export type FocusRequest = { target: 'none' | 'result' | 'list' | 'zip' }

export type Search = {
  /** The box. Digits only, at most five. */
  zip: string
  /** The county list: '' for the first option, otherwise a county id. */
  list: string
  /** The error beside the box. */
  error: boolean
  shown: Shown
  focus: FocusRequest
}

/** Keeps digits only, and then the first five. A paste of ' 94401' or '94401-1234' reads as 94401. */
export function cleanZip(text: string): string {
  return text.replaceAll(/[^0-9]/g, '').slice(0, 5)
}

/** The screen as it opens: empty, or with one county's card when a preview led back to it. */
export function startSearch(county: string | null): Search {
  const shown: Shown = county === null ? { kind: 'none' } : { kind: 'card', county, how: 'back', zip: '' }
  return { zip: '', list: '', error: false, shown, focus: { target: 'none' } }
}

function next(state: Search, change: Partial<Search>, target: FocusRequest['target']): Search {
  return { ...state, ...change, focus: { target } }
}

function shownOf(found: ZipLookup): Shown {
  switch (found.kind) {
    case 'one':
      return { kind: 'card', county: found.county, how: 'zip', zip: found.zip }
    case 'several':
      return { kind: 'several', zip: found.zip, counties: found.counties }
    case 'unknown':
      return { kind: 'unknown', zip: found.zip }
    default:
      return { kind: 'none' }
  }
}

/** The lookup for five digits. The list goes back to its first option, so a result never sits beside a list that names another county. */
function lookedUp(state: Search, zip: string, target: FocusRequest['target']): Search {
  return next(state, { zip, list: '', error: false, shown: shownOf(lookupZip(zip)) }, target)
}

/** A card that came from the county list or from a preview stays while a ZIP is typed. Anything that came from a ZIP goes. */
function withoutZipResult(shown: Shown): Shown {
  return shown.kind === 'card' && (shown.how === 'list' || shown.how === 'back') ? shown : { kind: 'none' }
}

/** A digit typed or pasted. The fifth digit runs the lookup, and focus stays where it is. */
export function typeZip(state: Search, text: string): Search {
  const zip = cleanZip(text)
  // A digit typed into a full box is cut away again, so nothing has changed and the person's choice stays.
  if (zip === state.zip) return state
  if (zip.length === 5) return lookedUp(state, zip, 'none')
  return next(state, { zip, error: false, shown: withoutZipResult(state.shown) }, 'none')
}

/** The button, or Enter in the box. Fewer than five digits shows the error and changes nothing else, and focus goes to the box,
 *  whose description holds the error, so a screen reader says it (ticket 61, stage 3a, D2). */
export function pressShow(state: Search): Search {
  if (state.zip.length < 5) return next(state, { error: true }, 'zip')
  return lookedUp(state, state.zip, 'result')
}

/** A choice in the county list. Focus does not move. The first option takes back a card that came from the list. */
export function chooseFromList(state: Search, id: string): Search {
  if (id === '') {
    const shown = state.shown.kind === 'card' && state.shown.how === 'list' ? ({ kind: 'none' } as const) : state.shown
    return next(state, { list: '', shown }, 'none')
  }
  // Every letter typed in a closed list is a change, so moving focus here would break type-ahead.
  return next(
    state,
    { zip: '', list: id, error: false, shown: { kind: 'card', county: id, how: 'list', zip: '' } },
    'none',
  )
}

/** A county button in the choice among counties. The ZIP stays in the box. */
export function chooseAmong(state: Search, id: string): Search {
  return next(state, { list: '', shown: { kind: 'card', county: id, how: 'choice', zip: state.zip } }, 'result')
}

/** `Not your county? Choose another`. Nothing changes but focus. */
export function askAnother(state: Search): Search {
  return next(state, {}, 'list')
}

/** The visually hidden status line. `nameOf` gives a county's name from its id. */
export function statusLine(shown: Shown, nameOf: (id: string) => string): string {
  switch (shown.kind) {
    case 'card':
      return statusOne.replaceAll('{name}', nameOf(shown.county))
    case 'several':
      return statusSeveral.replaceAll('{zip}', shown.zip)
    case 'unknown':
      return statusUnknown.replaceAll('{zip}', shown.zip)
    default:
      return ''
  }
}
