// src/packages/content/routes.ts
import { isStale, longDate } from './dates.ts'
import { headOf, tierHeading } from './head.ts'
import { linkOf, sourceIndexOf } from './links.ts'
import { register } from './register.ts'
import {
  checkedLine,
  staleEntryWarning,
  staleMaintainedWarning,
  staleWorksheetWarning,
  withdrawnNotice,
} from './strings.ts'
import type {
  Channel,
  ChannelView,
  ContentDate,
  Register,
  RouteChoice,
  RouteRecord,
  RouteView,
  WorksheetRecord,
  WorksheetView,
} from './types.ts'

function routeRecords(from: Register): RouteRecord[] {
  return from.filter((record): record is RouteRecord => record.kind === 'route')
}

/** One choice for each route record that is not withdrawn, in register order. A stale route is still listed. */
export function routes(today: ContentDate, from: Register = register): RouteChoice[] {
  void today
  return routeRecords(from)
    .filter((record) => !record.withdrawn)
    .map((record) => ({
      id: record.id,
      place: record.place,
      program: record.program,
      tierHeading: tierHeading(record.tier),
      lines: record.chooserLines,
    }))
}

function channelView(record: RouteRecord, channel: Channel): ChannelView {
  return {
    id: channel.id,
    kind: channel.kind,
    label: channel.label,
    lines: channel.lines,
    action: channel.action,
    link: linkOf(record, channel.link),
  }
}

/** Null for an id that is not a route record. Otherwise the view, picked in the order the ticket gives. */
export function route(id: string, today: ContentDate, from: Register = register): RouteView | null {
  const record = routeRecords(from).find((candidate) => candidate.id === id)
  if (record === undefined) return null
  const date = longDate(record.checked)
  const index = sourceIndexOf(record)
  if (record.withdrawn) {
    return { view: 'withdrawn', head: headOf(record), notice: withdrawnNotice, sourceIndex: index }
  }
  const stale = isStale(record.checked, today)
  if (record.tier === 'maintainedGuide' && stale) {
    return {
      view: 'staleFallback',
      head: headOf(record),
      warning: staleMaintainedWarning.replaceAll('{date}', date),
      sourceIndex: index,
    }
  }
  const channels = record.channels.map((channel) => channelView(record, channel))
  const foodNow = { ...record.foodNow, link: linkOf(record, record.foodNow.link) }
  if (record.tier === 'maintainedGuide') {
    const block = record.proofReturn
    return {
      view: 'maintained',
      head: headOf(record),
      intro: record.intro,
      channels,
      proofReturn:
        block === null
          ? null
          : { heading: block.heading, lines: block.lines, links: block.links.map((linkId) => linkOf(record, linkId)) },
      beforeTrip: record.beforeTrip,
      foodNow,
      sourceIndex: index,
    }
  }
  return {
    view: 'entryOnly',
    head: headOf(record),
    warning: stale ? staleEntryWarning.replaceAll('{date}', date) : null,
    intro: record.intro,
    channels,
    foodNow,
    sourceIndex: index,
  }
}

/** The blank assistance worksheet, or null when missing or withdrawn. A stale worksheet keeps all its sections and adds the warning. */
export function assistanceWorksheet(today: ContentDate, from: Register = register): WorksheetView | null {
  const record = from.find(
    (candidate): candidate is WorksheetRecord =>
      candidate.kind === 'worksheet' && candidate.id === 'assistance-worksheet',
  )
  if (record === undefined || record.withdrawn) return null
  const date = longDate(record.checked)
  return {
    head: {
      id: record.id,
      version: record.version,
      title: record.title,
      checked: record.checked,
      checkedLine: checkedLine.replaceAll('{date}', date),
    },
    warning: isStale(record.checked, today) ? staleWorksheetWarning.replaceAll('{date}', date) : null,
    sections: record.sections,
    sourceIndex: sourceIndexOf(record),
  }
}
