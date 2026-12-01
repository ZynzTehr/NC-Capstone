// src/packages/content/types.ts

/** A local calendar date written 'YYYY-MM-DD'. The content package keeps its own date type and helpers. */
export type ContentDate = string

/** The five values in FR10. */
export type ReviewStatus = 'currentGuidance' | 'directoryEntry' | 'historicalLead' | 'unknown' | 'conflict'
export type Tier = 'maintainedGuide' | 'entryOnly'

/** Where a record applies. null means the record is not tied to one. */
export type Applicability = {
  state: string | null
  county: string | null
  facility: string | null
  program: string | null
  /** The channel ids the record covers. Empty when it has none. */
  channels: string[]
}

/** One official page. The only place an outside address is written. */
export type OfficialLink = { id: string; label: string; url: string }

/** The fields every record has. */
export type RecordMeta = {
  /** Short lowercase words joined by hyphens. */
  id: string
  /** A whole number from 1. It rises with each change to the record's wording or source. */
  version: number
  owner: string
  /** The id of one entry in links. */
  primarySource: string
  /** Every official address the record uses. The source index is built from this list. */
  links: OfficialLink[]
  checked: ContentDate
  status: ReviewStatus
  applicability: Applicability
  tier: Tier
  /** Set by the owner with an edit and a redeploy. A withdrawn route is not offered for new use. */
  withdrawn: boolean
}

export type ChannelKind = 'online' | 'mail' | 'phone' | 'fax' | 'inPerson' | 'paperForm' | 'directory'
export type Channel = {
  /** An action record stores this id. */
  id: string
  kind: ChannelKind
  label: string
  lines: string[]
  /** The text of the outside link. */
  action: string
  /** A link id from the record's links. */
  link: string
}

export type TextBlock = { heading: string; lines: string[]; links: string[] }
export type FoodNow = { heading: string; lines: string[]; action: string; link: string }

export type RouteRecord = RecordMeta & {
  kind: 'route'
  /** The label on the route chooser. */
  place: string
  program: string | null
  chooserLines: string[]
  intro: string[]
  /** In screen order. For a maintained guide the first channel is the online one. */
  channels: Channel[]
  /** How proof is returned. null where that is not reviewed. */
  proofReturn: TextBlock | null
  beforeTrip: string[]
  foodNow: FoodNow
}

export type ContentRecord = RouteRecord
export type Register = readonly ContentRecord[]

// ----- views -----

export type RouteChoice = { id: string; place: string; program: string | null; tierHeading: string; lines: string[] }

export type RouteHead = {
  id: string
  version: number
  place: string
  program: string | null
  tier: Tier
  tierHeading: string
  status: ReviewStatus
  checked: ContentDate
  /** 'Official sources checked November 25 2026.' */
  checkedLine: string
}
export type ChannelView = {
  id: string
  kind: ChannelKind
  label: string
  lines: string[]
  action: string
  link: OfficialLink
}
export type BlockView = { heading: string; lines: string[]; links: OfficialLink[] }
export type FoodNowView = { heading: string; lines: string[]; action: string; link: OfficialLink }

export type RouteView =
  | {
      view: 'maintained'
      head: RouteHead
      intro: string[]
      channels: ChannelView[]
      proofReturn: BlockView | null
      beforeTrip: string[]
      foodNow: FoodNowView
      sourceIndex: OfficialLink[]
    }
  | {
      view: 'entryOnly'
      head: RouteHead
      warning: string | null
      intro: string[]
      channels: ChannelView[]
      foodNow: FoodNowView
      sourceIndex: OfficialLink[]
    }
  | { view: 'staleFallback'; head: RouteHead; warning: string; sourceIndex: OfficialLink[] }
  | { view: 'withdrawn'; head: RouteHead; notice: string; sourceIndex: OfficialLink[] }

// ----- checks -----

export type Problem =
  | { kind: 'duplicateId'; id: string }
  | { kind: 'badId'; id: string }
  | { kind: 'badVersion'; id: string }
  | { kind: 'ownerEmpty'; id: string }
  | { kind: 'badCheckedDate'; id: string }
  | { kind: 'badUrl'; id: string; linkId: string }
  | { kind: 'duplicateLinkId'; id: string; linkId: string }
  | { kind: 'primarySourceMissing'; id: string }
  | { kind: 'linkMissing'; id: string; linkId: string }
  | { kind: 'tierStatusMismatch'; id: string }
  | { kind: 'firstChannelNotOnline'; id: string }
  | { kind: 'emptyText'; id: string }
  | { kind: 'stale'; id: string; checked: ContentDate; daysOld: number } // checkContent only
  | { kind: 'checkedAfterToday'; id: string } // checkContent only
