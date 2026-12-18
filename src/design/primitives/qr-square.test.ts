// Unit suite qr-square: rows RQ2, RQ4 and RQ6 of ticket 60 (stage D). This is the one test file that imports qrcode and jsqr.
// The square is drawn as SVG paths (never an image), with a four-module quiet zone, and reads back through jsQR as the compact text.
import jsQR from 'jsqr'
import { create } from 'qrcode'
import { describe, expect, test } from 'vite-plus/test'
import {
  compactOf,
  encodeResume,
  reneeExampleSession,
  toReturnValues,
  type ExampleId,
  type Session,
} from '../../domain'
import { prdDanaSession } from '../../domain/fixtures'
import { RESUME_WORDS } from '../../domain/resume-words'
import { QUIET_MODULES, SQUARE_LEVEL, drawSquare, segmentsOf } from './qr-square-draw'
import { SQUARE_NAME } from './qr-square-words'
import css from './qr-square.module.css?raw'
import tokens from '../styles/tokens.css?raw'

const wordsOf = (session: Session, fictional: ExampleId | null): string[] => {
  const values = toReturnValues(session)
  if (values === null) throw new Error('no values')
  const code = encodeResume(values, fictional)
  if (!code.ok) throw new Error(`cannot encode: ${code.reason}`)
  return code.words
}
const DANA = compactOf(wordsOf(prdDanaSession, 'dana'))
const RENEE = compactOf(wordsOf(reneeExampleSession, 'renee'))
/** The heavy plan of RC16 is 58 words. Its square holds any 58 words, so the size is the same. */
const HEAVY = compactOf(Array.from({ length: 58 }, (_, at) => RESUME_WORDS[(at * 89 + 7) % 1024] ?? ''))
/** The longest code there is, 63 lines of six words. */
const LONGEST = compactOf(Array.from({ length: 63 * 6 }, (_, at) => RESUME_WORDS[(at * 131 + 3) % 1024] ?? ''))

const matrixOf = (text: string) => create(segmentsOf(text), { errorCorrectionLevel: SQUARE_LEVEL })

/** The cells of a drawn path: each `M x yh wv1h-wz` is a run of w modules in one row. */
function runsOf(path: string): { x: number; y: number; width: number }[] {
  const runs = [...path.matchAll(/M(\d+) (\d+)h(\d+)v1h-(\d+)z/g)].map((match) => ({
    x: Number(match[1]),
    y: Number(match[2]),
    width: Number(match[3]),
  }))
  // Nothing else is in the path: the runs, written out again, are the whole text.
  expect(runs.map(({ x, y, width }) => `M${x} ${y}h${width}v1h-${width}z`).join('')).toBe(path)
  return runs
}

/** The square as pixels, `scale` pixels to a module, the ink on white, with the quiet zone round it. */
function pixelsOf(
  drawing: { size: number; path: string },
  scale: number,
  ink: [number, number, number],
): { data: Uint8ClampedArray; width: number; height: number } {
  const width = drawing.size * scale
  const data = new Uint8ClampedArray(width * width * 4).fill(255)
  for (const run of runsOf(drawing.path)) {
    for (let row = run.y * scale; row < (run.y + 1) * scale; row++) {
      for (let column = run.x * scale; column < (run.x + run.width) * scale; column++) {
        const at = (row * width + column) * 4
        data[at] = ink[0]
        data[at + 1] = ink[1]
        data[at + 2] = ink[2]
      }
    }
  }
  return { data, width, height: width }
}

function inkOf(): [number, number, number] {
  const hex = /--ink:\s*#([0-9a-fA-F]{6})\s*;/.exec(tokens)?.[1]
  if (hex === undefined) throw new Error('--ink is not a colour in tokens.css')
  return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)]
}

const luminance = (rgb: readonly number[]): number => {
  const [r = 0, g = 0, b = 0] = rgb.map((value) => {
    const channel = value / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

describe('RQ2 the version of the square at error correction M', () => {
  test("Dana's, Renee's and the heavy plan's squares are alphanumeric and no larger than version 5, 4 and 9", () => {
    // The measured versions (written into the ticket's Comments): Dana 36 characters, version 2, 25 by 25 modules; Renee 24
    // characters, version 2; the heavy plan 116 characters, version 5, 37 by 37.
    const rows = [
      ['Dana', DANA, 5, 2],
      ['Renee', RENEE, 4, 2],
      ['heavy', HEAVY, 9, 5],
    ] as const
    for (const [name, text, most, measured] of rows) {
      const code = matrixOf(text)
      expect(
        code.segments.map((segment) => segment.mode.id),
        name,
      ).toEqual(['Alphanumeric'])
      expect(code.version, name).toBeLessThanOrEqual(most)
      expect(code.version, name).toBe(measured)
    }
    expect([DANA.length, RENEE.length, HEAVY.length]).toEqual([36, 24, 116])
  })
  test("the segments are one alphanumeric segment of the whole text, never the optimiser's choice", () => {
    expect(segmentsOf(DANA)).toEqual([{ data: DANA, mode: 'alphanumeric' }])
  })
  test('the longest code of all, 63 lines, still fits a square', () => {
    const code = matrixOf(LONGEST)
    expect(code.segments.map((segment) => segment.mode.id)).toEqual(['Alphanumeric'])
    expect(LONGEST.length).toBe(756)
    expect(code.version).toBe(18)
  })
})

describe('RQ4 the drawn square reads back through jsQR as the same text', () => {
  const rows = [
    ['Dana', DANA],
    ['Renee', RENEE],
    ['the heavy plan', HEAVY],
    ['the longest code', LONGEST],
  ] as const
  for (const [name, text] of rows) {
    test(`${name}: four pixels a module, in the token ink on white`, () => {
      const code = matrixOf(text)
      const drawing = drawSquare(code.modules.size, (row, column) => code.modules.get(row, column) !== 0)
      const image = pixelsOf(drawing, 4, inkOf())
      const read = jsQR(image.data, image.width, image.height)
      expect(read?.data).toBe(text)
    })
    test(`${name}: also in pure black`, () => {
      const code = matrixOf(text)
      const drawing = drawSquare(code.modules.size, (row, column) => code.modules.get(row, column) !== 0)
      const image = pixelsOf(drawing, 4, [0, 0, 0])
      expect(jsQR(image.data, image.width, image.height)?.data).toBe(text)
    })
  }
})

describe('the drawing', () => {
  test('every module of the matrix is a dark cell of the path and every other cell is not, with a quiet zone of four modules', () => {
    const code = matrixOf(DANA)
    const drawing = drawSquare(code.modules.size, (row, column) => code.modules.get(row, column) !== 0)
    expect(drawing.size).toBe(code.modules.size + 2 * QUIET_MODULES)
    const dark = new Set<string>()
    for (const run of runsOf(drawing.path)) {
      for (let at = 0; at < run.width; at++) dark.add(`${run.y},${run.x + at}`)
      expect(run.x, 'left quiet zone').toBeGreaterThanOrEqual(QUIET_MODULES)
      expect(run.x + run.width, 'right quiet zone').toBeLessThanOrEqual(drawing.size - QUIET_MODULES)
      expect(run.y, 'top quiet zone').toBeGreaterThanOrEqual(QUIET_MODULES)
      expect(run.y + 1, 'bottom quiet zone').toBeLessThanOrEqual(drawing.size - QUIET_MODULES)
    }
    for (let row = 0; row < code.modules.size; row++) {
      for (let column = 0; column < code.modules.size; column++) {
        expect(dark.has(`${row + QUIET_MODULES},${column + QUIET_MODULES}`), `${row},${column}`).toBe(
          code.modules.get(row, column) !== 0,
        )
      }
    }
  })
  test('a run is as long as the dark modules in a row, so the path is short', () => {
    const drawing = drawSquare(4, (row, column) => row === 1 && column !== 2)
    expect(drawing.size).toBe(4 + 2 * QUIET_MODULES)
    expect(drawing.path).toBe('M4 5h2v1h-2zM7 5h1v1h-1z')
  })
  test('an empty matrix draws an empty path, and the path never holds a colour, an address or a data address', () => {
    expect(drawSquare(3, () => false).path).toBe('')
    const { path } = drawSquare(
      matrixOf(DANA).modules.size,
      (row, column) => matrixOf(DANA).modules.get(row, column) !== 0,
    )
    expect(path).toMatch(/^[Mhvz0-9 -]+$/)
    expect(path).not.toContain('data:')
  })
})

describe('RQ3 and RQ6 the component and its colours', () => {
  test('the name of the square is R7', () => {
    expect(SQUARE_NAME).toBe('A square code that holds the same numbers as the words')
  })
  test('the modules are the darkest token ink on the white of the sheet, in the stylesheet, with no raw colour', () => {
    expect(css).toMatch(/\.modules\s*\{[^}]*fill:\s*var\(--ink\)/)
    expect(css).toMatch(/\.paper\s*\{[^}]*fill:\s*var\(--sheet-fill\)/)
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/)
  })
  test('the ink on the white is at least 12 to 1, far above what a reader needs', () => {
    const ink = luminance(inkOf())
    const white = luminance([255, 255, 255])
    expect(/--sheet-fill:\s*#ffffff\s*;/.test(tokens)).toBe(true)
    expect((white + 0.05) / (ink + 0.05)).toBeGreaterThanOrEqual(12)
  })
  test('the printed square is at least 40 mm across on paper', () => {
    const print = /@media print\s*\{([\s\S]*)\}\s*$/.exec(css)?.[1] ?? ''
    const widths = [...print.matchAll(/width:\s*(\d+)mm/g)].map((match) => Number(match[1]))
    expect(widths.length).toBeGreaterThan(0)
    for (const width of widths) expect(width).toBeGreaterThanOrEqual(40)
  })
})
