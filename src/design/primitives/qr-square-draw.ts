// src/design/primitives/qr-square-draw.ts
// The pure part of the resume code's square (ticket 60, stage D): what text the square holds and how its modules become one SVG
// path. It imports no package; qr-square.tsx hands it the matrix that qrcode made.

/** The empty margin round a square, in modules, which a reader needs to find its corners (the standard asks for four). */
export const QUIET_MODULES = 4
/** Error correction M: about a sixth of the square may be damaged and it still reads. */
export const SQUARE_LEVEL = 'M'

/** The text of a square as one segment in the alphanumeric mode, which holds a capital letter or a digit in 5.5 bits. The
 *  compact text of a code is only digits and capitals, so the whole of it fits that mode. It is never a web address. */
export function segmentsOf(text: string): { data: string; mode: 'alphanumeric' }[] {
  return [{ data: text, mode: 'alphanumeric' }]
}

export type SquareDrawing = {
  /** The width and height of the drawing in modules, the quiet zone included. */
  size: number
  /** The dark modules as one path: a run of them in one row is `M x y h w v1 h-w z`. */
  path: string
}

/** The modules of a square of `modules` by `modules` as a path, with the quiet zone round it. A horizontal run of dark modules
 *  is one rectangle, so the path is short, and it holds only the letters M, h, v and z and numbers: no colour, no address. */
export function drawSquare(modules: number, dark: (row: number, column: number) => boolean): SquareDrawing {
  const runs: string[] = []
  for (let row = 0; row < modules; row++) {
    let column = 0
    while (column < modules) {
      if (!dark(row, column)) {
        column++
        continue
      }
      let end = column
      while (end < modules && dark(row, end)) end++
      const width = end - column
      runs.push(`M${column + QUIET_MODULES} ${row + QUIET_MODULES}h${width}v1h-${width}z`)
      column = end
    }
  }
  return { size: modules + 2 * QUIET_MODULES, path: runs.join('') }
}
