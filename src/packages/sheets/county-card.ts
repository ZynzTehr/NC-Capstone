// src/packages/sheets/county-card.ts
import {
  countyViewLines,
  proofHeading,
  routeCardWaysHeading,
  sourcesHeading,
  type CountyView,
  type OfficialLink,
  type RouteView,
} from '../content/index'
import { notesSection, paragraph, plain, routeCardTitle, source } from './route-card'
import type { Block, SheetModel, SheetSection } from './types'

/** Every link once, by address, in the order given. */
function onceEach(links: OfficialLink[]): OfficialLink[] {
  const seen = new Set<string>()
  return links.filter((link) => {
    if (seen.has(link.url)) return false
    seen.add(link.url)
    return true
  })
}

const heading = (text: string): Block => ({ kind: 'fields', heading: text, rows: [] })

/** The channel of the statewide view with that id, or null when the statewide view has no steps. */
function stateChannel(state: RouteView, id: string) {
  return 'channels' in state ? (state.channels.find((channel) => channel.id === id) ?? null) : null
}

function statusSection(county: CountyView, state: RouteView): SheetSection {
  const blocks: Block[] = [paragraph(county.head.checkedLine)]
  if ('warning' in county && county.warning !== null) blocks.push(paragraph(county.warning))
  if ('notice' in county) blocks.push(paragraph(county.notice))
  // The statewide record is its own record, so its warning or notice is its own block.
  if ('warning' in state && state.warning !== null) blocks.push(paragraph(state.warning))
  if ('notice' in state) blocks.push(paragraph(state.notice))
  if ('agency' in county) blocks.push(paragraph(county.agency))
  if ('readNote' in county && county.readNote !== null) blocks.push(paragraph(county.readNote))
  return plain('status', county.head.tierHeading, blocks)
}

type CountyShown = Extract<CountyView, { rows: unknown }>

function waysSection(county: CountyShown, state: RouteView): SheetSection {
  const blocks: Block[] = []
  const online = stateChannel(state, 'online')
  if (online !== null) {
    blocks.push(heading(countyViewLines.online), ...online.lines.map(paragraph), source(online.link))
  }
  // A row's address is written out the first time a row names it, so an office list that three rows share is not repeated.
  const written = new Set<string>()
  for (const row of county.rows) {
    blocks.push(heading(row.label), ...row.lines.map(paragraph))
    if (row.caution !== null) blocks.push(paragraph(row.caution))
    for (const link of row.links) {
      if (written.has(link.url)) continue
      written.add(link.url)
      blocks.push(source(link))
    }
  }
  const form = stateChannel(state, 'paper-form')
  if (form !== null) blocks.push(heading(countyViewLines.paperForm), ...form.lines.map(paragraph), source(form.link))
  const line = stateChannel(state, 'phone')
  if (line !== null) blocks.push(heading(countyViewLines.stateLine), ...line.lines.map(paragraph))
  if (county.noDetailsLine !== null) blocks.push(paragraph(county.noDetailsLine))
  blocks.push(paragraph(county.more.text), source(county.more.link))
  return plain('ways', routeCardWaysHeading, blocks)
}

function proofSection(county: CountyShown): SheetSection {
  const { proof } = county
  const blocks: Block[] =
    'line' in proof
      ? [paragraph(proof.line)]
      : [
          ...proof.lines.map(paragraph),
          ...(proof.caution === null ? [] : [paragraph(proof.caution)]),
          ...proof.links.map(source),
        ]
  return plain('proof', proofHeading, blocks)
}

/** A county's card, built from the same county view and statewide view as the screen, so the two cannot disagree. A stale
 *  or withdrawn county gets the status, the sources and the notes only. The sheet holds no ZIP code. */
export function countyCardSheet(
  county: CountyView,
  state: RouteView,
  input: { siteUrl: string; printDate: string },
): SheetModel {
  const sections: SheetSection[] = [statusSection(county, state)]
  if ('rows' in county) {
    sections.push(waysSection(county, state), proofSection(county))
    if ('foodNow' in state) {
      sections.push(
        plain('foodNow', state.foodNow.heading, [...state.foodNow.lines.map(paragraph), source(state.foodNow.link)]),
      )
    }
  }
  sections.push(
    plain('sources', sourcesHeading, onceEach([...county.sourceIndex, ...state.sourceIndex]).map(source)),
    notesSection(),
  )
  return {
    kind: 'routeCard',
    title: routeCardTitle(county.head),
    fictional: false,
    sections,
    footer: {
      siteUrl: input.siteUrl,
      printDate: input.printDate,
      versions: [
        { id: county.head.id, version: county.head.version },
        { id: state.head.id, version: state.head.version },
      ],
    },
    pages: null,
  }
}
