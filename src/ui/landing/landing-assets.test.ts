// src/ui/landing/landing-assets.test.ts
// Unit suite landing-assets: rows LM1 to LM4 and LM7 (ticket 59, stage C). The pure side of the manifest: what each level asks
// for. Rows LM5 and LM6, which read the folder, are in scripts/landing-assets.test.ts, because a test under src/ui/ may not read
// files. A slot whose file has not been made (the films, today) is `undefined` in the manifest and is left out of every list, so
// each row below is written against what the manifest holds, and holds as the files arrive.
//
// The rework of 2026-12-09 (ticket 59): act 1 is the door OPENING (the film `door-open`, its first frame the poster and its last frame
// the end still), and act 2 is one film, the walk along the sidewalk to the library, the doors opening and the reading room
// (`library-walk`), with its first frame as the poster and its last frame as the picture of "Come in".
import { describe, expect, test } from 'vite-plus/test'
import {
  ACT_TWO_FILES_AT,
  actFiles,
  assetsFor,
  KNOWN_FILE_NAMES,
  LANDING_FILES,
  pictureFor,
  type FileKey,
} from './landing-assets'

const path = (key: FileKey): string[] => {
  const found = LANDING_FILES[key]
  return found === undefined ? [] : [found]
}
const same = (a: string[], b: string[]): void => expect([...a].toSorted()).toEqual([...b].toSorted())

describe('LM1 to LM4 what each level asks for', () => {
  test('LM1 still, wide: the open door, the sidewalk and the font; no film, and no room', () => {
    same(assetsFor('still', false), [
      ...path('doorOpenLast1024'),
      ...path('libraryWalkFirst1024'),
      ...path('antonLatin'),
    ])
    expect(assetsFor('still', false).some((entry) => entry.endsWith('.mp4'))).toBe(false)
    expect(assetsFor('still', false).every((entry) => /-1024\.webp$|\.woff2$/.test(entry))).toBe(true)
  })
  test('LM2 light is the same three files, wide or narrow', () => {
    same(assetsFor('light', false), assetsFor('still', false))
    same(assetsFor('light', true), assetsFor('still', false))
    same(assetsFor('still', true), assetsFor('still', false))
  })
  test('LM3 full, wide: the 2048 stills, the 1080 films that are made, the dust when its file is there, and the font', () => {
    const keys: FileKey[] = [
      'doorOpenFirst2048',
      'doorOpenLast2048',
      'libraryWalkFirst2048',
      'libraryWalkLast2048',
      'doorOpen1080',
      'libraryWalk1080',
      'dust1080',
      'antonLatin',
    ]
    same(assetsFor('full', false), keys.flatMap(path))
    expect(assetsFor('full', false).some((entry) => /-1024\.|-540\./.test(entry))).toBe(false)
  })
  test('LM4 full, narrow: the 1024 stills, the 540 films and the font, and no dust', () => {
    const keys: FileKey[] = [
      'doorOpenFirst1024',
      'doorOpenLast1024',
      'libraryWalkFirst1024',
      'libraryWalkLast1024',
      'doorOpen540',
      'libraryWalk540',
      'antonLatin',
    ]
    same(assetsFor('full', true), keys.flatMap(path))
    expect(assetsFor('full', true).some((entry) => entry.includes('dust') || /-2048\.|-1080\./.test(entry))).toBe(false)
  })
  test('every path is root-relative under /landing/ with no query, fragment, dot segment or origin', () => {
    for (const level of ['still', 'light', 'full'] as const) {
      for (const narrow of [false, true]) {
        for (const entry of assetsFor(level, narrow)) {
          expect(entry, `${level} ${narrow}`).toMatch(/^\/landing\/[a-z0-9-]+\.(webp|mp4|woff2)$/)
        }
      }
    }
  })
  test('a path appears once, and a level never asks for a file the manifest does not hold', () => {
    const all = assetsFor('full', false)
    expect(new Set(all).size).toBe(all.length)
    const held = new Set(Object.values(LANDING_FILES).filter((value) => value !== undefined))
    for (const entry of all) expect(held.has(entry)).toBe(true)
  })
})

describe('LM7 the second act asks for nothing until the first has gone by 60 percent (Full)', () => {
  test('actFiles(1) is empty below 0.6 and then holds act 2’s files, with its film when the film is there', () => {
    for (const narrow of [false, true]) {
      expect(actFiles(1, 'full', narrow, 0)).toEqual([])
      expect(actFiles(1, 'full', narrow, 0.59)).toEqual([])
      const after = actFiles(1, 'full', narrow, ACT_TWO_FILES_AT)
      const picture = pictureFor(1, 'full', narrow)
      const keys = [picture.base, picture.mid, picture.next, picture.clip].filter((key): key is FileKey => key !== null)
      // The dust drifts over acts 2 and 3, so it comes with act 2's files, on a wide screen.
      same(after, [...keys.flatMap(path), ...(narrow ? [] : path('dust1080'))])
      expect(after.length).toBeGreaterThan(0)
      expect(actFiles(1, 'full', narrow, 1)).toEqual(after)
    }
  })
  test('act 1’s files come at once, and act 3 has no file', () => {
    expect(actFiles(0, 'full', false, 0).length).toBeGreaterThan(0)
    same(actFiles(0, 'full', false, 0), [
      ...path('doorOpenFirst2048'),
      ...path('doorOpenLast2048'),
      ...path('doorOpen1080'),
    ])
    // The two acts' files together are what the level may ask for, less the font.
    same(
      [...actFiles(0, 'full', false, 1), ...actFiles(1, 'full', false, 1)],
      assetsFor('full', false).filter((entry) => !entry.endsWith('.woff2')),
    )
    expect(actFiles(2, 'full', false, 1)).toEqual([])
    expect(actFiles(2, 'still', false, 1)).toEqual([])
  })
  test('at Still and Light both acts’ stills come with the page', () => {
    for (const level of ['still', 'light'] as const) {
      expect(actFiles(1, level, false, 0).length).toBe(1)
      expect(actFiles(0, level, false, 0).length).toBe(1)
    }
  })
})

describe('LM8 the order of the acts and what each shows', () => {
  test('act 1 at Full is the door opening: its first frame is the poster, its last frame the end still, one film between', () => {
    for (const narrow of [false, true]) {
      const size = narrow ? '1024' : '2048'
      const picture = pictureFor(0, 'full', narrow)
      expect(picture.base).toBe(`doorOpenFirst${size}`)
      expect(picture.next).toBe(`doorOpenLast${size}`)
      expect(picture.clip).toBe(narrow ? 'doorOpen540' : 'doorOpen1080')
      expect(picture.mid).toBeNull()
    }
  })
  test('act 2 at Full is the walk: its first frame is the poster, its last frame the room, one film between, and no other still', () => {
    for (const narrow of [false, true]) {
      const size = narrow ? '1024' : '2048'
      const picture = pictureFor(1, 'full', narrow)
      expect(picture.base).toBe(`libraryWalkFirst${size}`)
      expect(picture.mid).toBeNull()
      expect(picture.next).toBe(`libraryWalkLast${size}`)
      expect(picture.clip).toBe(narrow ? 'libraryWalk540' : 'libraryWalk1080')
    }
  })
  test('at Light and Still each act is one still at 1024: the open door, then the sidewalk', () => {
    for (const level of ['light', 'still'] as const) {
      for (const narrow of [false, true]) {
        expect(pictureFor(0, level, narrow)).toEqual({ base: 'doorOpenLast1024', mid: null, next: null, clip: null })
        expect(pictureFor(1, level, narrow)).toEqual({
          base: 'libraryWalkFirst1024',
          mid: null,
          next: null,
          clip: null,
        })
      }
    }
  })
  test('the old closed-door and dusk-door names are gone: no key and no known file name holds them', () => {
    expect(Object.keys(LANDING_FILES).filter((key) => /doorShut|doorAjar/.test(key))).toEqual([])
    expect(KNOWN_FILE_NAMES.filter((name) => /door-shut|door-ajar/.test(name))).toEqual([])
  })
  test('the files of the earlier second half are gone: no suburb, library-doors, library-room or library-open name is known', () => {
    expect(Object.keys(LANDING_FILES).filter((key) => /suburb|libraryDoors|libraryRoom|libraryOpen/.test(key))).toEqual(
      [],
    )
    expect(KNOWN_FILE_NAMES.filter((name) => /suburb|library-doors|library-room|library-open/.test(name))).toEqual([])
  })
  test('the walk and the room are one picture: the last frame of the film is the still the page holds after it', () => {
    for (const narrow of [false, true]) {
      expect(pictureFor(1, 'full', narrow).next).toBe(narrow ? 'libraryWalkLast1024' : 'libraryWalkLast2048')
    }
  })
})

describe('the manifest', () => {
  test('every name the page knows is listed once, and each entry of the manifest is one of them', () => {
    expect(new Set(KNOWN_FILE_NAMES).size).toBe(KNOWN_FILE_NAMES.length)
    expect(KNOWN_FILE_NAMES.length).toBe(Object.keys(LANDING_FILES).length)
    for (const value of Object.values(LANDING_FILES)) {
      if (value !== undefined) expect(KNOWN_FILE_NAMES).toContain(value.replace('/landing/', ''))
    }
  })
})
