// src/design/primitives/field-error.ts
// No React import. The two attributes of the block that holds a field in error: the class that draws the bar and the tint,
// and the mark the guided start scrolls to.
import styles from './field-error.module.css'

type Marked = { className: string | undefined; 'data-needs-change'?: '' }

export function invalidProps(base: string | undefined, error: string | undefined): Marked {
  return error === undefined ? { className: base } : { className: `${base} ${styles.invalid}`, 'data-needs-change': '' }
}

/** The class of an error summary: the same pencil edge and warm tint as a field in error, drawn only while it holds words. */
export const errorSummaryClass: string = styles.summary ?? ''
