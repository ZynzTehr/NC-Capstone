// src/ui/landing/landing-assets.ts
// The one manifest of the opening page's files (ticket 59, stage C): every picture, film and font it may request, each a
// root-relative path under /landing/ with no query, and what each level asks for. Pure.
//
// The manifest is the files that are in `public/landing/` when the page is built (vite.config.ts hands the list in as
// `LANDING_FILE_NAMES`). A name this page knows is a path when its file is there and `undefined` when it is not, so a slot whose
// file has not been made yet draws nothing but its plate, and a file dropped into the folder under its name works at the next
// build with no change to the code. Row LM5 pins the folder and this object to each other. The names are fixed by the ticket's
// "Assets to generate" table.
import type { LandingLevel } from './landing-level'

const PRESENT: ReadonlySet<string> = new Set(LANDING_FILE_NAMES)

/** The path of a file of the folder, or undefined when the file has not been made. */
function file(name: string): string | undefined {
  return PRESENT.has(name) ? `/landing/${name}` : undefined
}

export const LANDING_FILES = {
  doorAjar2048: file('door-ajar-2048.webp'),
  doorAjar1024: file('door-ajar-1024.webp'),
  doorShut1080: file('door-shut-1080.mp4'),
  doorShut540: file('door-shut-540.mp4'),
  doorShutLast2048: file('door-shut-last-2048.webp'),
  doorShutLast1024: file('door-shut-last-1024.webp'),
  libraryDoors2048: file('library-doors-2048.webp'),
  libraryDoors1024: file('library-doors-1024.webp'),
  libraryOpen1080: file('library-open-1080.mp4'),
  libraryOpen540: file('library-open-540.mp4'),
  libraryRoom2048: file('library-room-2048.webp'),
  libraryRoom1024: file('library-room-1024.webp'),
  dust1080: file('dust-1080.mp4'),
  dust540: file('dust-540.mp4'),
  antonLatin: file('anton-latin.woff2'),
} as const

/** Said on the window when the poster face has been added, so a film that is already running measures its lines again. */
export const POSTER_FONT_EVENT = 'landing-poster-font'

export type FileKey = keyof typeof LANDING_FILES

/** The file names this page knows, which row LM5 compares with the folder. */
export const KNOWN_FILE_NAMES: readonly string[] = [
  'door-ajar-2048.webp',
  'door-ajar-1024.webp',
  'door-shut-1080.mp4',
  'door-shut-540.mp4',
  'door-shut-last-2048.webp',
  'door-shut-last-1024.webp',
  'library-doors-2048.webp',
  'library-doors-1024.webp',
  'library-open-1080.mp4',
  'library-open-540.mp4',
  'library-room-2048.webp',
  'library-room-1024.webp',
  'dust-1080.mp4',
  'dust-540.mp4',
  'anton-latin.woff2',
]

/** What one act shows: a still under everything, a second still that comes in over it, and a film that plays between them. Each
 *  is a key of the manifest, or null when the act has none at this level. Whether the file is there is the manifest's answer. */
export type Picture = { base: FileKey; next: FileKey | null; clip: FileKey | null }

const exists = (key: FileKey): boolean => LANDING_FILES[key] !== undefined

/** The pictures of act 1 (index 0) or act 2 (index 1) at a level.
 *  - still and light: one still, at 1024. Act 1 is the closed door when its file is there, and the door ajar until then. Act 2 is
 *    the reading room.
 *  - full: act 1 is the door ajar, then the film of it shutting, then the closed door. Act 2 is the library doors, then the film
 *    of them opening, then the reading room. A phone takes the 1024 stills and the 540 films. */
export function pictureFor(index: 0 | 1, level: LandingLevel, narrow: boolean): Picture {
  if (level !== 'full') {
    return index === 0
      ? { base: exists('doorShutLast1024') ? 'doorShutLast1024' : 'doorAjar1024', next: null, clip: null }
      : { base: 'libraryRoom1024', next: null, clip: null }
  }
  if (index === 0) {
    return narrow
      ? { base: 'doorAjar1024', next: 'doorShutLast1024', clip: 'doorShut540' }
      : { base: 'doorAjar2048', next: 'doorShutLast2048', clip: 'doorShut1080' }
  }
  return narrow
    ? { base: 'libraryDoors1024', next: 'libraryRoom1024', clip: 'libraryOpen540' }
    : { base: 'libraryDoors2048', next: 'libraryRoom2048', clip: 'libraryOpen1080' }
}

/** The paths of the files a picture holds that are in the folder. */
function pathsOf(picture: Picture): string[] {
  return [picture.base, picture.next, picture.clip]
    .filter((key): key is FileKey => key !== null)
    .map((key) => LANDING_FILES[key])
    .filter((path): path is string => path !== undefined)
}

/** The dust that drifts over acts 2 and 3: a wide screen at Full only, and only when its file has been made. */
function dustFor(level: LandingLevel, narrow: boolean): string[] {
  const path = LANDING_FILES.dust1080
  return level === 'full' && !narrow && path !== undefined ? [path] : []
}

/** Every path a level may request, the font included, with no repeat. */
export function assetsFor(level: LandingLevel, narrow: boolean): string[] {
  const paths = [
    ...pathsOf(pictureFor(0, level, narrow)),
    ...pathsOf(pictureFor(1, level, narrow)),
    ...dustFor(level, narrow),
    ...(LANDING_FILES.antonLatin === undefined ? [] : [LANDING_FILES.antonLatin]),
  ]
  return [...new Set(paths)]
}

/** A share of the first act that has gone by, from which the second act's files are asked for (Full only). The dust drifts over
 *  acts 2 and 3, so it is act 2's file and comes with them. */
export const ACT_TWO_FILES_AT = 0.6

/** The paths act `index` (0, 1 or 2) asks for. At Full the second act's files (its stills, its film and the dust) are not asked
 *  for until `previous`, the share of the act before it that has gone by, reaches 60 percent; the first act's files are asked for
 *  at once. At the other levels the stills come with the page, and act 3 has no file. */
export function actFiles(index: 0 | 1 | 2, level: LandingLevel, narrow: boolean, previous: number): string[] {
  if (index === 2) return []
  if (level === 'full' && index === 1 && previous < ACT_TWO_FILES_AT) return []
  return [...pathsOf(pictureFor(index, level, narrow)), ...(index === 1 ? dustFor(level, narrow) : [])]
}
