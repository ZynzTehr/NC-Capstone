// src/packages/sheets/credit-route.ts
// The printed credit route (ticket 57, stage 4, strings P1 to P13): the route's steps as numbers, its official places with their
// addresses written out, and a blank log. The report route also lists the parts of a report with what to look for and has a
// blank table for lines the person is unsure of. The sheet holds the route's own words and nothing of the person's, no sample
// line and no figure, so it is never marked fictional. A route that is stale or withdrawn has no sheet.
import {
  creditPrintWords as words,
  type CreditReaderView,
  type CreditRouteView,
  type OfficialLink,
} from '../content/index'
import type { Block, Cell, SheetModel, SheetSection } from './types'

const LOG_ROWS = 8
const UNSURE_ROWS = 6
const blankRows = (columns: number, count: number): Cell[][] =>
  Array.from({ length: count }, () => Array.from({ length: columns }, (): Cell => ({ kind: 'blank' })))

const paragraph = (text: string): Block => ({ kind: 'paragraph', text })
const source = (link: OfficialLink): Block => ({ kind: 'source', label: link.label, url: link.url })

/** The steps and the places are copied by hand if the printer fails. The blank tables are paper and are not. */
function section(id: string, heading: string, copyByHand: boolean, blocks: Block[]): SheetSection {
  return { id, heading, boxed: false, copyByHand, blocks }
}

/** The sheet for a route that is ready, or null for a route that is stale or withdrawn. `reader` is the reader's view for the
 *  report route's parts of a report; a reader that is not ready leaves them off and the rest stands. */
export function creditRouteSheet(
  view: CreditRouteView,
  reader: CreditReaderView | null,
  input: { siteUrl: string; printDate: string },
): SheetModel | null {
  if (!('steps' in view)) return null
  const { head } = view
  const sections: SheetSection[] = [
    section(
      'steps',
      words.stepsHeading,
      true,
      view.steps.map((step, index) => paragraph(`${index + 1}. ${step.heading}`)),
    ),
    section('places', words.placesHeading, true, view.sourceIndex.map(source)),
  ]
  const versions = [{ id: head.id, version: head.version }]
  if (head.id === 'credit-report') {
    if (reader !== null && 'sample' in reader) {
      sections.push(
        section('parts', words.partsHeading, false, [
          { kind: 'checklist', items: reader.sample.parts.map((part) => `${part.name}: ${part.lookFor.join(' ')}`) },
        ]),
      )
      versions.push({ id: reader.id, version: reader.version })
    }
    sections.push(
      section('unsure', words.unsureHeading, false, [
        {
          kind: 'table',
          caption: words.unsureHeading,
          columns: words.unsureColumns,
          rows: blankRows(words.unsureColumns.length, UNSURE_ROWS),
        },
      ]),
    )
  }
  sections.push(
    section('log', words.logHeading, false, [
      paragraph(words.noAccountNumbers),
      {
        kind: 'table',
        caption: words.logHeading,
        columns: words.logColumns,
        rows: blankRows(words.logColumns.length, LOG_ROWS),
      },
      { kind: 'writeIn', label: words.notesLabel, lines: 2 },
      paragraph(words.logNote),
      paragraph(words.footLine),
    ]),
  )
  return {
    kind: 'creditRoute',
    title: words.title,
    fictional: false,
    sections,
    footer: { siteUrl: input.siteUrl, printDate: input.printDate, versions },
    pages: null,
  }
}
