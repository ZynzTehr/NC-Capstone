// src/packages/sheets/route-card.ts
import {
  beforeTripHeading,
  routeCardLimits,
  routeCardNotesHeading,
  routeCardTitlePrefix,
  routeCardWaysHeading,
  routeCardWriteIns,
  sourcesHeading,
  type OfficialLink,
  type RouteHead,
  type RouteView,
} from '../content/index'
import type { Block, SheetModel, SheetSection } from './types'

export const paragraph = (text: string): Block => ({ kind: 'paragraph', text })
export const source = (link: OfficialLink): Block => ({ kind: 'source', label: link.label, url: link.url })

/** A section that is not boxed and not copied by hand. */
export function plain(id: string, heading: string, blocks: Block[]): SheetSection {
  return { id, heading, boxed: false, copyByHand: false, blocks }
}

/** The title of a route card: the prefix, the place and the program. */
export function routeCardTitle(head: Pick<RouteHead, 'place' | 'program'>): string {
  return `${routeCardTitlePrefix}${head.place}${head.program === null ? '' : ` · ${head.program}`}`
}

/** The two write-in lines and the limits, at the foot of every route card. */
export function notesSection(): SheetSection {
  return plain('notes', routeCardNotesHeading, [
    { kind: 'writeIn', label: routeCardWriteIns[0] ?? '', lines: 1 },
    { kind: 'writeIn', label: routeCardWriteIns[1] ?? '', lines: 2 },
    paragraph(routeCardLimits),
  ])
}

function statusSection(card: RouteView): SheetSection {
  const blocks: Block[] = [paragraph(card.head.checkedLine)]
  if ('warning' in card && card.warning !== null) blocks.push(paragraph(card.warning))
  if ('notice' in card) blocks.push(paragraph(card.notice))
  if ('intro' in card) blocks.push(...card.intro.map(paragraph))
  return plain('status', card.head.tierHeading, blocks)
}

/** The route card. A stale or withdrawn view gets the status, the sources and the notes only. */
export function routeCardSheet(card: RouteView, input: { siteUrl: string; printDate: string }): SheetModel {
  const sections: SheetSection[] = [statusSection(card)]
  if ('channels' in card) {
    sections.push(
      plain(
        'ways',
        routeCardWaysHeading,
        card.channels.flatMap((channel): Block[] => [
          { kind: 'fields', heading: channel.label, rows: [] },
          ...channel.lines.map(paragraph),
          source(channel.link),
        ]),
      ),
    )
    if ('proofReturn' in card && card.proofReturn !== null) {
      sections.push(
        plain('proof', card.proofReturn.heading, [
          ...card.proofReturn.lines.map(paragraph),
          ...card.proofReturn.links.map(source),
        ]),
      )
    }
    if ('beforeTrip' in card && card.beforeTrip.length > 0) {
      sections.push(plain('beforeTrip', beforeTripHeading, card.beforeTrip.map(paragraph)))
    }
    sections.push(
      plain('foodNow', card.foodNow.heading, [...card.foodNow.lines.map(paragraph), source(card.foodNow.link)]),
    )
  }
  sections.push(plain('sources', sourcesHeading, card.sourceIndex.map(source)), notesSection())
  const { head } = card
  return {
    kind: 'routeCard',
    title: routeCardTitle(head),
    fictional: false,
    sections,
    footer: { siteUrl: input.siteUrl, printDate: input.printDate, versions: [{ id: head.id, version: head.version }] },
    pages: null,
  }
}
