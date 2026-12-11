// src/packages/sheets/assistance-worksheet.ts
import { sourcesHeading, type WorksheetPart, type WorksheetView } from '../content/index'
import type { Block, Cell, SheetModel, SheetSection } from './types'

function unreachable(part: never): never {
  throw new Error(`assistanceWorksheetSheet: unhandled part ${JSON.stringify(part)}`)
}

function cellOf(value: string | null): Cell {
  return value === null ? { kind: 'blank' } : { kind: 'text', text: value }
}

function blockOf(part: WorksheetPart): Block {
  switch (part.kind) {
    case 'paragraph':
      return { kind: 'paragraph', text: part.text }
    case 'rows':
      return {
        kind: 'fields',
        heading: null,
        rows: part.rows.map((row) => ({ label: row.label, hint: row.hint, cell: { kind: 'blank' } })),
      }
    case 'table':
      return {
        kind: 'table',
        caption: part.caption,
        columns: [...part.columns],
        rows: part.rows.map((row) => row.map(cellOf)),
      }
    case 'writeIn':
      return { kind: 'writeIn', label: part.label, lines: part.lines }
    case 'checklist':
      return { kind: 'checklist', items: [...part.items] }
    default:
      return unreachable(part)
  }
}

export function assistanceWorksheetSheet(
  worksheet: WorksheetView,
  input: { siteUrl: string; printDate: string },
): SheetModel {
  const sections: SheetSection[] = [
    ...worksheet.sections.map((section) => ({
      id: section.id,
      heading: section.heading,
      boxed: false,
      copyByHand: false,
      blocks: section.parts.map(blockOf),
    })),
    {
      id: 'sources',
      heading: sourcesHeading,
      boxed: false,
      copyByHand: false,
      blocks: [
        { kind: 'paragraph', text: worksheet.head.checkedLine },
        ...worksheet.sourceIndex.map((link): Block => ({ kind: 'source', label: link.label, url: link.url })),
      ],
    },
  ]

  if (worksheet.warning !== null && sections[0] !== undefined) {
    sections[0] = {
      ...sections[0],
      blocks: [{ kind: 'paragraph', text: worksheet.warning }, ...sections[0].blocks],
    }
  }

  return {
    kind: 'assistanceWorksheet',
    title: worksheet.head.title,
    fictional: false,
    sections,
    footer: {
      siteUrl: input.siteUrl,
      printDate: input.printDate,
      versions: [{ id: worksheet.head.id, version: worksheet.head.version }],
    },
    pages: null,
  }
}
