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
export type RecordCore = {
  /** Short lowercase words joined by hyphens. */
  id: string
  /** A whole number from 1. It rises with each change to the record's wording or source. */
  version: number
  owner: string
  checked: ContentDate
  status: ReviewStatus
  applicability: Applicability
  tier: Tier
  /** Set by the owner with an edit and a redeploy. A withdrawn route is not offered for new use. */
  withdrawn: boolean
}

/** A record whose source is one or more official pages. The same fields as before, written as two parts. */
export type RecordMeta = RecordCore & {
  /** The id of one entry in links. */
  primarySource: string
  /** Every official address the record uses. The source index is built from this list. */
  links: OfficialLink[]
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

/** One way a county's own page states for applying or sending proof. */
export type CountyWay = {
  /** The research text, with any address moved to links. Empty when the value was only an address. */
  lines: string[]
  /** Link ids from the record's links, for the addresses that were inside the value. */
  links: string[]
  /** The id of the link whose page states the value. */
  source: string
  /** The research caution, or null. */
  caution: string | null
}

export type CountyRecord = RecordMeta & {
  kind: 'county'
  /** 'San Mateo County'. */
  name: string
  /** 'San Mateo County, California'. The route card's place. */
  place: string
  /** Always 'CalFresh'. */
  program: string
  /** The id of the statewide record, 'california'. */
  parent: string
  /** The Census county code, '06081'. */
  fips: string
  /** The agency as the research names it. */
  agency: string
  /** The link id of the county's CalFresh page. Null only for an entry-only county, and none ships. */
  page: string | null
  phone: CountyWay | null
  mail: CountyWay | null
  fax: CountyWay | null
  inPerson: CountyWay | null
  proofReturn: CountyWay | null
  /** The sentence S16 for Lassen, whose page did not load in the browser read. Otherwise null. */
  readNote: string | null
}

export type RequestRoleId = 'family' | 'household' | 'friend' | 'other'
export type TimingRole = { id: RequestRoleId; label: string }
/** The two suggested texts. {total}, {original}, {first}, {rest} and {later} are filled by `defaultRequestWording`. */
export type TimingWording = { split: string; move: string }
/** A source that is words written by the site owner, for a text that no official page states. */
export type AuthoredSource = { kind: 'authored'; statement: string }

export type TimingTemplateRecord = RecordCore & {
  kind: 'timingTemplate'
  source: AuthoredSource
  /** The four roles, in screen order. */
  roles: TimingRole[]
  wording: TimingWording
}

/** The official CalFresh limits for a household of one. Every figure is an integer of cents (or days), the figures are
 *  valid from `effectiveFrom` through `validThrough`, and `check-content` fails after `validThrough`. */
export type CalfreshLimitsRecord = RecordMeta & {
  kind: 'calfreshLimits'
  /** The household size the figures are for. */
  household: 1
  effectiveFrom: ContentDate
  validThrough: ContentDate
  /** Gross monthly income, 200 percent of poverty. Income under this is compared, in cents. */
  incomeUnderCents: number
  /** Expedited service: gross monthly income under this, in cents. */
  expeditedIncomeUnderCents: number
  /** Expedited service: liquid resources of this much or less, in cents. */
  expeditedMoneyAtMostCents: number
  /** Expedited service: benefits by the third calendar day. */
  expeditedWithinDays: number
}

export type ContentRecord = RouteRecord | CountyRecord | TimingTemplateRecord | CalfreshLimitsRecord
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

export type WayRow = {
  id: 'phone' | 'mail' | 'fax' | 'in-person'
  label: string
  lines: string[]
  links: OfficialLink[]
  caution: string | null
}

export type CountyView =
  | {
      view: 'county'
      head: RouteHead
      agency: string
      /** In the order phone, mail, fax, in-person; only the ways the record holds. */
      rows: WayRow[]
      /** Set when rows is empty. */
      noDetailsLine: string | null
      more: { text: string; link: OfficialLink }
      proof:
        | { kind: 'options'; lines: string[]; links: OfficialLink[]; caution: string | null }
        | { kind: 'none'; line: string }
      readNote: string | null
      /** The stale entry-only warning, for an entry-only county only. */
      warning: string | null
      sourceIndex: OfficialLink[]
    }
  | { view: 'staleFallback'; head: RouteHead; warning: string; sourceIndex: OfficialLink[] }
  | { view: 'withdrawn'; head: RouteHead; notice: string; sourceIndex: OfficialLink[] }

/** Used by every template view. */
export type TemplateHead = { id: string; version: number; checked: ContentDate; checkedLine: string }
export type TimingTemplateView =
  | {
      view: 'ready'
      head: TemplateHead
      /** The stale warning, or null. A stale template keeps its text and adds the warning. */
      warning: string | null
      roles: TimingRole[]
      wording: TimingWording
      /** The record's `source.statement`. */
      sourceNote: string
    }
  | { view: 'withdrawn'; head: TemplateHead; notice: string; sourceNote: string }
export type ReadyTimingTemplate = Extract<TimingTemplateView, { view: 'ready' }>

export type ZipLookup =
  | { kind: 'incomplete' }
  | { kind: 'unknown'; zip: string }
  | { kind: 'one'; zip: string; county: string }
  | { kind: 'several'; zip: string; counties: string[] }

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
  | { kind: 'badValidThrough'; id: string }
  | { kind: 'badFigure'; id: string }
  | { kind: 'stale'; id: string; checked: ContentDate; daysOld: number } // checkContent only
  | { kind: 'checkedAfterToday'; id: string } // checkContent only
  | { kind: 'expired'; id: string; validThrough: ContentDate } // checkContent only
