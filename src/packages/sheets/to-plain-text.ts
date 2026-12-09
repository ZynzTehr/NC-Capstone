// src/packages/sheets/to-plain-text.ts
import { describeUnhandled } from './describe-unhandled'
import type { Block, Cell, SheetModel } from './types'

const BLANK_TEXT = '________'
const FICTIONAL_WORD = 'FICTIONAL'

/** A kind this file does not handle is a compile error here, and an error at run time. */
function unreachable(value: never): never {
  throw new Error(`unhandled sheet value: ${describeUnhandled(value)}`)
}

function cellText(cell: Cell): string {
  switch (cell.kind) {
    case 'text':
      return cell.text
    case 'money':
      return [cell.figure, ...cell.lines.map((line) => ` (${line})`)].join('')
    case 'tag':
      return `[${cell.word}]`
    case 'blank':
      return BLANK_TEXT
    default:
      return unreachable(cell)
  }
}

const hinted = (label: string, hint: string | null): string => (hint === null ? label : `${label} (${hint})`)

function blockLines(block: Block): string[] {
  switch (block.kind) {
    case 'paragraph':
      return [block.copyText ?? block.text]
    case 'fields':
      return [
        ...(block.heading === null ? [] : [block.heading]),
        ...block.rows.map((row) => `${hinted(row.label, row.hint)}: ${cellText(row.cell)}`),
      ]
    case 'numbered':
      return block.lines.map((line) => {
        const values = line.values
          .map((value) => (value.label === null ? '' : `${value.label} `) + cellText(value.cell))
          .join('; ')
        return `${line.number}. ${hinted(line.label, line.hint)}: ${values}`
      })
    case 'table':
      return [
        block.caption,
        block.columns.join(' | '),
        ...block.rows.map((row) => row.map((cell) => cellText(cell)).join(' | ')),
      ]
    case 'calendar':
      return [
        block.caption,
        ...block.legend,
        ...block.weeks.map((week) =>
          week
            .map((day) =>
              [day.date ?? '', ...day.oneOff, day.figure === null ? '' : cellText(day.figure), ...day.tags]
                .filter((part) => part !== '')
                .join(' '),
            )
            .join(' | '),
        ),
      ]
    case 'writeIn':
      return [`${block.label}: ${BLANK_TEXT}`]
    case 'checklist':
      return block.items.map((item) => `[ ] ${item}`)
    case 'source':
      return [`${block.label}: ${block.url}`]
    case 'code':
      return block.lines.map((words, at) => `Line ${at + 1}: ${words.join(' ')}`)
    default:
      return unreachable(block)
  }
}

/** The text of every section marked copyByHand, in order. Reads no clock and changes nothing. */
export function toPlainText(sheet: SheetModel): string {
  return sheet.sections
    .filter((section) => section.copyByHand)
    .map((section) => [section.heading, ...section.blocks.flatMap(blockLines)].join('\n'))
    .join('\n\n')
}

/** The text the person copies by hand. A sheet that holds a fictional example starts with the word the strip uses,
 *  on its own line, so copied example values are never taken for real ones. Otherwise it is `toPlainText`. */
export function toCopyText(sheet: SheetModel): string {
  const text = toPlainText(sheet)
  return sheet.fictional ? `${FICTIONAL_WORD}\n${text}` : text
}
