// src/packages/content/validate-register.ts
import { daysFrom, isContentDate } from './dates.ts'
import { register } from './register.ts'
import type {
  CalfreshLimitsRecord,
  CardExampleRecord,
  CardGuideRecord,
  CountyRecord,
  CountyWay,
  CreditReaderRecord,
  CreditRouteRecord,
  HardshipRecord,
  Problem,
  RecordCore,
  RecordMeta,
  Register,
  RouteRecord,
  TimingTemplateRecord,
  WorksheetRecord,
} from './types.ts'

const ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/

function urlBad(text: string): boolean {
  if (!text.startsWith('https://')) return true
  if (text.includes('?') || text.includes('#')) return true
  try {
    const parsed = new URL(text)
    return parsed.username !== '' || parsed.password !== '' || parsed.search !== '' || parsed.hash !== ''
  } catch {
    return true
  }
}

const blank = (text: string): boolean => text.trim() === ''

function hasEmptyText(record: RouteRecord): boolean {
  const lines: string[] = [
    record.place,
    ...record.chooserLines,
    ...record.intro,
    ...record.beforeTrip,
    record.foodNow.heading,
    record.foodNow.action,
    ...record.foodNow.lines,
    ...record.links.map((link) => link.label),
  ]
  for (const channel of record.channels) lines.push(channel.label, channel.action, ...channel.lines)
  if (record.proofReturn !== null) lines.push(record.proofReturn.heading, ...record.proofReturn.lines)
  return record.channels.length === 0 || lines.some(blank)
}

function hasEmptyCountyText(record: CountyRecord): boolean {
  const lines: string[] = [
    record.name,
    record.place,
    record.program,
    record.agency,
    ...record.links.map((link) => link.label),
  ]
  for (const way of [record.phone, record.mail, record.fax, record.inPerson, record.proofReturn]) {
    if (way === null) continue
    if (way.lines.length === 0 && way.links.length === 0) lines.push('')
    lines.push(...way.lines)
    if (way.caution !== null) lines.push(way.caution)
  }
  if (record.readNote !== null) lines.push(record.readNote)
  return lines.some(blank)
}

/** The link ids a route record names, outside its links list. */
function routeNamedLinks(record: RouteRecord): string[] {
  return [...record.channels.map((channel) => channel.link), ...(record.proofReturn?.links ?? []), record.foodNow.link]
}

/** The link ids a county record names: its page, and the source and moved links of each way. */
function countyNamedLinks(record: CountyRecord): string[] {
  const named: string[] = record.page === null ? [] : [record.page]
  const ways: (CountyWay | null)[] = [record.phone, record.mail, record.fax, record.inPerson, record.proofReturn]
  for (const way of ways) {
    if (way !== null) named.push(way.source, ...way.links)
  }
  return named
}

/** The rules every record has: rule 1 fields. */
function checkCore(record: RecordCore, problems: Problem[]): void {
  const { id } = record
  if (!ID_PATTERN.test(id)) problems.push({ kind: 'badId', id })
  if (!Number.isInteger(record.version) || record.version < 1) problems.push({ kind: 'badVersion', id })
  if (blank(record.owner)) problems.push({ kind: 'ownerEmpty', id })
  if (!isContentDate(record.checked)) problems.push({ kind: 'badCheckedDate', id })
}

/** True when the status differs from the one the tier requires. */
function tierStatusMismatch(record: RecordCore): boolean {
  const wanted = record.tier === 'maintainedGuide' ? 'currentGuidance' : 'directoryEntry'
  return record.status !== wanted
}

/** The rules of a record with official pages: the core rules, the address form of each link, the primary source and optionally the tier. */
function checkMeta(record: RecordMeta, named: string[], problems: Problem[], checkTier = true): void {
  const { id } = record
  checkCore(record, problems)
  const linkIds = new Set<string>()
  for (const link of record.links) {
    if (urlBad(link.url)) problems.push({ kind: 'badUrl', id, linkId: link.id })
    if (linkIds.has(link.id)) problems.push({ kind: 'duplicateLinkId', id, linkId: link.id })
    linkIds.add(link.id)
  }
  if (!linkIds.has(record.primarySource)) problems.push({ kind: 'primarySourceMissing', id })
  for (const linkId of new Set(named)) {
    if (!linkIds.has(linkId)) problems.push({ kind: 'linkMissing', id, linkId })
  }
  if (checkTier && tierStatusMismatch(record)) problems.push({ kind: 'tierStatusMismatch', id })
}

function hasEmptyTimingText(record: TimingTemplateRecord): boolean {
  return (
    record.roles.length === 0 ||
    record.roles.some((role) => blank(role.label)) ||
    blank(record.wording.split) ||
    blank(record.wording.move) ||
    blank(record.source.statement)
  )
}

function hasEmptyHardshipText(record: HardshipRecord): boolean {
  const lines: string[] = [
    record.title,
    ...record.intro,
    record.defaultWording,
    ...record.reasons.map((reason) => reason.text),
    ...record.questions.map((question) => question.text),
    record.otherBill.heading,
    record.otherBill.intro,
    ...record.otherBill.questions,
    record.help.notOriginalLine,
    record.help.notCurrentLine,
    record.help.heading,
    ...record.help.lines,
    ...record.links.map((link) => link.label),
  ]
  return (
    record.intro.length === 0 ||
    record.reasons.length === 0 ||
    record.questions.length === 0 ||
    record.otherBill.questions.length === 0 ||
    record.help.lines.length === 0 ||
    lines.some(blank)
  )
}

/** The rules of the CalFresh limits: the figures are whole and above zero, and the dates are real and in order. */
function checkLimits(record: CalfreshLimitsRecord, problems: Problem[]): void {
  const { id } = record
  const figures = [
    record.incomeUnderCents,
    record.expeditedIncomeUnderCents,
    record.expeditedMoneyAtMostCents,
    record.expeditedWithinDays,
  ]
  if (figures.some((figure) => !Number.isInteger(figure) || figure < 1) || record.household !== 1) {
    problems.push({ kind: 'badFigure', id })
  }
  const real = isContentDate(record.effectiveFrom) && isContentDate(record.validThrough)
  if (!real || daysFrom(record.effectiveFrom, record.validThrough) < 0) problems.push({ kind: 'badValidThrough', id })
  if (record.links.some((link) => blank(link.label))) problems.push({ kind: 'emptyText', id })
}

/** The link ids a credit route names: the one link of each step's official box. */
function creditNamedLinks(record: CreditRouteRecord): string[] {
  return record.steps.flatMap((step) => (step.box === undefined ? [] : [step.box.link]))
}

function hasEmptyCreditText(record: CreditRouteRecord): boolean {
  const lines: string[] = [
    record.title,
    record.doneWhat,
    ...(record.tag === undefined ? [] : [record.tag]),
    ...record.links.map((link) => link.label),
  ]
  for (const step of record.steps) {
    lines.push(step.heading, ...step.lines, ...(step.list ?? []))
    if (step.lines.length === 0) lines.push('')
    if (step.caution !== undefined) lines.push(step.caution)
    if (step.fold !== undefined) lines.push(step.fold.summary, step.fold.text)
    if (step.box !== undefined) lines.push(step.box.agency, step.box.what, step.box.linkText)
    if (step.prompt !== undefined) lines.push(step.prompt)
    for (const go of step.sideways ?? []) lines.push(go.label)
  }
  return record.steps.length === 0 || lines.some(blank)
}

function hasEmptyReaderText(record: CreditReaderRecord): boolean {
  const { sample } = record
  const lines: string[] = [
    sample.tag,
    sample.heading,
    sample.note,
    sample.close,
    sample.caution,
    sample.fictionalLine,
    record.wordsNote,
    ...record.links.map((link) => link.label),
  ]
  for (const part of sample.parts) {
    lines.push(part.name, part.whatItIs, ...part.lines, ...part.lookFor)
    if (part.lines.length === 0 || part.lookFor.length === 0) lines.push('')
    if (part.note !== undefined) lines.push(part.note)
    if (part.mark !== undefined) lines.push(part.mark.mark, part.mark.note)
  }
  for (const entry of record.words) lines.push(entry.word, entry.meaning)
  return sample.parts.length === 0 || record.words.length === 0 || lines.some(blank)
}

/** True when a sideways button or a related route names a route that is not a credit route of the register, or a step the
 *  route does not have. */
function creditSidewaysBad(record: CreditRouteRecord, from: Register): boolean {
  const routes = new Map<string, number>()
  for (const other of from) if (other.kind === 'creditRoute') routes.set(other.id, other.steps.length)
  const stepOk = (route: string, step: number): boolean => {
    const total = routes.get(route)
    return total !== undefined && Number.isInteger(step) && step >= 1 && step <= total
  }
  const sideways = record.steps.flatMap((step) => step.sideways ?? [])
  return sideways.some((go) => !stepOk(go.route, go.step)) || record.related.some((route) => !routes.has(route))
}

function hasEmptyGuideText(record: CardGuideRecord): boolean {
  const lines: string[] = [
    record.defaultQuestion,
    ...record.intro,
    ...record.asks,
    ...record.askNotes,
    ...record.pending,
    ...record.bankIntro,
    ...record.bankTopics,
    ...record.bankNotes,
    ...record.links.map((link) => link.label),
  ]
  return (
    record.intro.length === 0 ||
    record.asks.length === 0 ||
    record.pending.length === 0 ||
    record.bankIntro.length === 0 ||
    record.bankTopics.length === 0 ||
    record.bankLinks.length === 0 ||
    lines.some(blank)
  )
}

function hasEmptyExampleText(record: CardExampleRecord): boolean {
  const lines: string[] = [
    record.programName,
    record.issuer,
    record.scope,
    ...(record.agreementId === null ? [] : [record.agreementId]),
    ...(record.agreementVersion === null ? [] : [record.agreementVersion]),
    ...record.questions,
    ...record.links.map((link) => link.label),
  ]
  for (const provision of record.provisions) {
    lines.push(provision.heading, ...provision.lines)
    if (provision.lines.length === 0) lines.push('')
  }
  return record.provisions.length === 0 || record.questions.length === 0 || lines.some(blank)
}

function hasEmptyWorksheetText(record: WorksheetRecord): boolean {
  const lines: string[] = [record.title, ...record.links.map((link) => link.label)]
  for (const section of record.sections) {
    lines.push(section.heading)
    for (const part of section.parts) {
      switch (part.kind) {
        case 'paragraph':
          lines.push(part.text)
          break
        case 'rows':
          for (const row of part.rows) {
            lines.push(row.label)
            if (row.hint !== null) lines.push(row.hint)
          }
          break
        case 'table':
          lines.push(part.caption, ...part.columns)
          for (const row of part.rows) {
            for (const cell of row) {
              if (cell !== null) lines.push(cell)
            }
          }
          break
        case 'writeIn':
          lines.push(part.label)
          break
        case 'checklist':
          lines.push(...part.items)
          break
        default:
          return unknownKind(part)
      }
    }
  }
  return record.sections.length === 0 || lines.some(blank)
}

/** A kind without a case above is a compile error here. */
function unknownKind(record: never): never {
  throw new Error(`validateRegister: no case for the record ${JSON.stringify(record)}`)
}

/** One problem for each rule a record breaks, in register order. */
export function validateRegister(from: Register = register): Problem[] {
  const problems: Problem[] = []
  const seen = new Set<string>()
  for (const record of from) {
    const { id } = record
    if (seen.has(id)) problems.push({ kind: 'duplicateId', id })
    seen.add(id)
    switch (record.kind) {
      case 'route': {
        checkMeta(record, routeNamedLinks(record), problems)
        if (record.tier === 'maintainedGuide' && record.channels[0]?.kind !== 'online') {
          problems.push({ kind: 'firstChannelNotOnline', id })
        }
        if (hasEmptyText(record)) problems.push({ kind: 'emptyText', id })
        break
      }
      case 'county': {
        checkMeta(record, countyNamedLinks(record), problems)
        if (record.page === null) {
          // countyView needs the county's page, or for an entry-only county the state's county list.
          const needed = record.tier === 'maintainedGuide' ? 'page' : 'state-county-list'
          if (record.tier === 'maintainedGuide' || !record.links.some((link) => link.id === needed)) {
            problems.push({ kind: 'linkMissing', id, linkId: needed })
          }
        }
        if (hasEmptyCountyText(record)) problems.push({ kind: 'emptyText', id })
        break
      }
      case 'timingTemplate': {
        checkCore(record, problems)
        if (tierStatusMismatch(record)) problems.push({ kind: 'tierStatusMismatch', id })
        if (hasEmptyTimingText(record)) problems.push({ kind: 'emptyText', id })
        break
      }
      case 'calfreshLimits': {
        checkMeta(record, [], problems)
        checkLimits(record, problems)
        break
      }
      case 'creditRoute': {
        checkMeta(record, creditNamedLinks(record), problems)
        if (hasEmptyCreditText(record)) problems.push({ kind: 'emptyText', id })
        if (creditSidewaysBad(record, from)) problems.push({ kind: 'badSideways', id })
        break
      }
      case 'creditReader': {
        checkMeta(record, [], problems)
        if (hasEmptyReaderText(record)) problems.push({ kind: 'emptyText', id })
        break
      }
      case 'hardshipTemplate': {
        checkMeta(record, [record.cardLink, ...record.helpLinks], problems)
        if (hasEmptyHardshipText(record)) problems.push({ kind: 'emptyText', id })
        break
      }
      case 'cardGuide': {
        checkMeta(record, record.bankLinks, problems, false)
        if (record.tier !== 'maintainedGuide' || record.status !== 'currentGuidance') {
          problems.push({ kind: 'tierStatusMismatch', id })
        }
        const exampleIds = new Set(
          from.filter((candidate) => candidate.kind === 'cardExample').map((candidate) => candidate.id),
        )
        const seenExamples = new Set<string>()
        for (const exampleId of record.exampleIds) {
          if (!exampleIds.has(exampleId)) problems.push({ kind: 'exampleMissing', id, exampleId })
          if (seenExamples.has(exampleId)) problems.push({ kind: 'duplicateExample', id, exampleId })
          seenExamples.add(exampleId)
        }
        if (record.exampleIds.length > 2) problems.push({ kind: 'tooManyExamples', id })
        if (hasEmptyGuideText(record)) problems.push({ kind: 'emptyText', id })
        break
      }
      case 'cardExample': {
        checkMeta(record, [], problems, false)
        if (record.tier !== 'maintainedGuide') problems.push({ kind: 'tierStatusMismatch', id })
        if (record.status === 'directoryEntry') problems.push({ kind: 'exampleStatus', id })
        if (record.agreementDate !== null && !isContentDate(record.agreementDate)) {
          problems.push({ kind: 'badAgreementDate', id })
        }
        if (hasEmptyExampleText(record)) problems.push({ kind: 'emptyText', id })
        break
      }
      case 'worksheet': {
        checkMeta(record, [], problems)
        if (hasEmptyWorksheetText(record)) problems.push({ kind: 'emptyText', id })
        break
      }
      default:
        return unknownKind(record)
    }
  }
  return problems
}
