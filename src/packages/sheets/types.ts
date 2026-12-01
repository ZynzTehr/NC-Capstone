// src/packages/sheets/types.ts
// The sheet model. Frozen at the end of phase 1: later tickets may add a kind, never rename or remove one.

export type SheetKind =
  | 'blankWeekSheet'
  | 'weekSheet'
  | 'assistanceWorksheet'
  | 'routeCard'
  | 'foodNowChecklist'
  | 'timingRequest'
  | 'hardshipRequest'
  | 'cardGuide'

/** One value on a sheet. Plain text only, never markup.
 *  money: a figure from the domain's formatMoney, with the lines that name what it leaves out.
 *  A partial figure is never stored without its lines.
 *  tag: a status word, stored without brackets and printed as '[' + word + ']'.
 *  blank: a box to write in by hand. */
export type Cell =
  | { kind: 'text'; text: string }
  | { kind: 'money'; figure: string; lines: string[] }
  | { kind: 'tag'; word: string }
  | { kind: 'blank' }

export type FieldRow = { label: string; hint: string | null; cell: Cell }
export type LineValue = { label: string | null; cell: Cell }
export type NumberedLine = { number: number; label: string; hint: string | null; values: LineValue[] }

export type Block =
  | { kind: 'paragraph'; text: string }
  | { kind: 'fields'; heading: string | null; rows: FieldRow[] }
  /** The numbered return lines. newValuesColumn adds one empty box per line for a changed value. */
  | { kind: 'numbered'; lines: NumberedLine[]; newValuesColumn: boolean }
  /** Every row has one cell per column. */
  | { kind: 'table'; caption: string; columns: string[]; rows: Cell[][] }
  /** Ruled lines for handwriting. lines is 1 or more. */
  | { kind: 'writeIn'; label: string; lines: number }
  | { kind: 'checklist'; items: string[] }
  /** An official page, printed with its address written out. */
  | { kind: 'source'; label: string; url: string }

export type SheetSection = {
  id: string
  heading: string
  /** Drawn inside one box. True for the return block. */
  boxed: boolean
  /** Included in toPlainText. True for the return block. */
  copyByHand: boolean
  blocks: Block[]
}

export type ContentVersion = { id: string; version: number }

/** printDate is the device date when the preview opened, written 'YYYY-MM-DD'. */
export type SheetFooter = { siteUrl: string; printDate: string; versions: ContentVersion[] }

export type SheetModel = {
  kind: SheetKind
  title: string
  /** True when the sheet holds a fictional example's data. The strip then reads FICTIONAL. */
  fictional: boolean
  /** In print order. A section that is not selected is not in the list. */
  sections: SheetSection[]
  footer: SheetFooter
  /** null when the strip and footer are fixed to the page by the print stylesheet.
   *  Otherwise the section ids on each printed page, in order, and every section id appears once. */
  pages: string[][] | null
}

export const SELF_PREPARED_LINE = 'Self-prepared and user-reported'
