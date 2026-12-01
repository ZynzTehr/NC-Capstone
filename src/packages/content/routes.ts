// src/packages/content/routes.ts
import { daysFrom, longDate } from './dates.ts'
import { register } from './register.ts'
import {
  checkedLine,
  staleEntryWarning,
  staleMaintainedWarning,
  tierHeadingEntryOnly,
  tierHeadingMaintained,
  withdrawnNotice,
} from './strings.ts'
import type {
  Channel,
  ChannelView,
  ContentDate,
  OfficialLink,
  Register,
  RouteChoice,
  RouteHead,
  RouteRecord,
  RouteView,
  Tier,
} from './types.ts'

const STALE_AFTER_DAYS = 31

function tierHeading(tier: Tier): string {
  return tier === 'maintainedGuide' ? tierHeadingMaintained : tierHeadingEntryOnly
}

function isStale(record: RouteRecord, today: ContentDate): boolean {
  return daysFrom(record.checked, today) >= STALE_AFTER_DAYS
}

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

function head(record: RouteRecord): RouteHead {
  return {
    id: record.id,
    version: record.version,
    place: record.place,
    program: record.program,
    tier: record.tier,
    tierHeading: tierHeading(record.tier),
    status: record.status,
    checked: record.checked,
    checkedLine: checkedLine.replaceAll('{date}', longDate(record.checked)),
  }
}

function resolve(record: RouteRecord, linkId: string): OfficialLink {
  const found = record.links.find((link) => link.id === linkId)
  if (found === undefined) throw new Error(`${record.id}: link ${linkId} is not in the record`)
  return found
}

function sourceIndex(record: RouteRecord): OfficialLink[] {
  const primary = record.links.filter((link) => link.id === record.primarySource)
  const rest = record.links.filter((link) => link.id !== record.primarySource)
  return [...primary, ...rest]
}

function channelView(record: RouteRecord, channel: Channel): ChannelView {
  return {
    id: channel.id,
    kind: channel.kind,
    label: channel.label,
    lines: channel.lines,
    action: channel.action,
    link: resolve(record, channel.link),
  }
}

/** Null for an id that is not a route record. Otherwise the view, picked in the order the ticket gives. */
export function route(id: string, today: ContentDate, from: Register = register): RouteView | null {
  const record = routeRecords(from).find((candidate) => candidate.id === id)
  if (record === undefined) return null
  const date = longDate(record.checked)
  const index = sourceIndex(record)
  if (record.withdrawn) {
    return { view: 'withdrawn', head: head(record), notice: withdrawnNotice, sourceIndex: index }
  }
  const stale = isStale(record, today)
  if (record.tier === 'maintainedGuide' && stale) {
    return {
      view: 'staleFallback',
      head: head(record),
      warning: staleMaintainedWarning.replaceAll('{date}', date),
      sourceIndex: index,
    }
  }
  const channels = record.channels.map((channel) => channelView(record, channel))
  const foodNow = { ...record.foodNow, link: resolve(record, record.foodNow.link) }
  if (record.tier === 'maintainedGuide') {
    const block = record.proofReturn
    return {
      view: 'maintained',
      head: head(record),
      intro: record.intro,
      channels,
      proofReturn:
        block === null
          ? null
          : { heading: block.heading, lines: block.lines, links: block.links.map((linkId) => resolve(record, linkId)) },
      beforeTrip: record.beforeTrip,
      foodNow,
      sourceIndex: index,
    }
  }
  return {
    view: 'entryOnly',
    head: head(record),
    warning: stale ? staleEntryWarning.replaceAll('{date}', date) : null,
    intro: record.intro,
    channels,
    foodNow,
    sourceIndex: index,
  }
}
