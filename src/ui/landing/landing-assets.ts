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
  doorOpenFirst2048: file('door-open-first-2048.webp'),
  doorOpenFirst1024: file('door-open-first-1024.webp'),
  doorOpen1080: file('door-open-1080.mp4'),
  doorOpen540: file('door-open-540.mp4'),
  doorOpenLast2048: file('door-open-last-2048.webp'),
  doorOpenLast1024: file('door-open-last-1024.webp'),
  suburbLibrary2048: file('suburb-library-2048.webp'),
  suburbLibrary1024: file('suburb-library-1024.webp'),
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
  'door-open-first-2048.webp',
  'door-open-first-1024.webp',
  'door-open-1080.mp4',
  'door-open-540.mp4',
  'door-open-last-2048.webp',
  'door-open-last-1024.webp',
  'suburb-library-2048.webp',
  'suburb-library-1024.webp',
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

/** What one act shows: a still under everything, a second still that comes in over it (`mid`, when the act has three), a last still
 *  that comes in over those, and a film that plays between the last two. Each is a key of the manifest, or null when the act has
 *  none at this level. Whether the file is there is the manifest's answer. */
export type Picture = { base: FileKey; mid: FileKey | null; next: FileKey | null; clip: FileKey | null }

/** The pictures of act 1 (index 0) or act 2 (index 1) at a level.
 *  - still and light: one still, at 1024. Act 1 is the door open on the light, act 2 the suburban library.
 *  - full: act 1 is the door as it is first seen, closed, then the film of it opening, then the open door, which the film ends on
 *    and which the page then zooms through. Act 2 is the suburban library, then its doors in daylight (the move toward them is a
 *    scale of the first still), then the reading room, with a slot for a film of the doors opening that plays between those two.
 *    A phone takes the 1024 stills and the 540 films. */
export function pictureFor(index: 0 | 1, level: LandingLevel, narrow: boolean): Picture {
  if (level !== 'full') {
    return index === 0
      ? { base: 'doorOpenLast1024', mid: null, next: null, clip: null }
      : { base: 'suburbLibrary1024', mid: null, next: null, clip: null }
  }
  if (index === 0) {
    return narrow
      ? { base: 'doorOpenFirst1024', mid: null, next: 'doorOpenLast1024', clip: 'doorOpen540' }
      : { base: 'doorOpenFirst2048', mid: null, next: 'doorOpenLast2048', clip: 'doorOpen1080' }
  }
  return narrow
    ? { base: 'suburbLibrary1024', mid: 'libraryDoors1024', next: 'libraryRoom1024', clip: 'libraryOpen540' }
    : { base: 'suburbLibrary2048', mid: 'libraryDoors2048', next: 'libraryRoom2048', clip: 'libraryOpen1080' }
}

/** The paths of the files a picture holds that are in the folder. */
function pathsOf(picture: Picture): string[] {
  return [picture.base, picture.mid, picture.next, picture.clip]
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
