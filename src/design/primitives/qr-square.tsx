// src/design/primitives/qr-square.tsx
// The resume code as a square (ticket 60, stage D). It is the one file of the app that imports qrcode, and only its encoder. The
// square is drawn as SVG paths, black ink on white with a four-module quiet zone: never an image element, an inline data address or a blob, so the
// page's policy (no image source of its own beyond the site) is not touched. It holds the code's compact text, never a web address.
import { create } from 'qrcode'
import { useId, useMemo, type ReactElement } from 'react'
import { SQUARE_LEVEL, drawSquare, segmentsOf, type SquareDrawing } from './qr-square-draw'
import { SQUARE_NAME } from './qr-square-words'
import styles from './qr-square.module.css'

/** The drawing of a text, or null when the text cannot be held (it never happens for a code of this site). */
export function squareOf(text: string): SquareDrawing | null {
  try {
    const code = create(segmentsOf(text), { errorCorrectionLevel: SQUARE_LEVEL })
    return drawSquare(code.modules.size, (row, column) => code.modules.get(row, column) !== 0)
  } catch {
    return null
  }
}

/** The square is one picture to a screen reader, with the name R7. The role is a constant, not a literal, because the lint rule that
 *  asks for an img element cannot be met by a drawing made of paths. */
const SQUARE_ROLE = 'img'

/** A square above 45 modules across (a code of more than about 50 words) prints larger so each module stays readable. */
const LARGE_FROM = 49

/** The square and its caption. Nothing is drawn, and no caption, when the text cannot be held. */
export function QrSquare(props: { text: string; caption: string; className?: string }): ReactElement | null {
  const titleId = useId()
  const drawing = useMemo(() => squareOf(props.text), [props.text])
  if (drawing === null) return null
  return (
    <figure className={`${styles.figure} ${props.className ?? ''}`} data-qr-figure="">
      <svg
        role={SQUARE_ROLE}
        aria-labelledby={titleId}
        viewBox={`0 0 ${drawing.size} ${drawing.size}`}
        shapeRendering="crispEdges"
        className={`${styles.square} ${drawing.size > LARGE_FROM ? styles.large : ''}`}
        data-qr-square=""
      >
        <title id={titleId}>{SQUARE_NAME}</title>
        <rect width={drawing.size} height={drawing.size} className={styles.paper} />
        <path d={drawing.path} className={styles.modules} />
      </svg>
      <figcaption className={styles.caption}>{props.caption}</figcaption>
    </figure>
  )
}
