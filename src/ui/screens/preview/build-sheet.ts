// src/ui/screens/preview/build-sheet.ts
import { siteUrl } from '../../../../app.config'
import {
  assistanceWorksheet,
  cardGuide,
  countyChoices,
  countyView,
  creditReader,
  creditRoute,
  hardshipTemplate,
  route,
  timingTemplate,
  type CardGuideView,
  type RequestRoleId,
} from '../../../packages/content/index'
import { toReturnValues, type LocalDate, type Session } from '../../../packages/domain'
import {
  assistanceWorksheetSheet,
  blankWeekSheet,
  cardGuideSheet,
  countyCardSheet,
  creditRouteSheet,
  describeUnhandled,
  foodChecklistSheet,
  hardshipRequestSheet,
  routeCardSheet,
  timingRequestSheet,
  weekSheet,
  type ContentVersion,
  type HardshipWording,
  type SheetModel,
  type WeekSheetOptions,
} from '../../../packages/sheets/index'
import type { Memory, SheetSubject, Subject } from '../../shell/memory'
import type { ScreenId } from '../../shell/screen-ids'
import { todayLocal } from '../../shell/today'

/** True for the id of a county record. */
function isCountyId(ref: string): boolean {
  return countyChoices().some((choice) => choice.id === ref)
}

/** The typed inputs a sheet needs that no subject and no session holds. Later tickets add optional fields, never a
 *  positional parameter to `buildSheet`. */
export type HeldInputs = {
  requestRole: RequestRoleId | null
  requestWording: string | null
  hardshipWording?: HardshipWording | null
  guideQuestion?: string | null
}
/** Nothing held. Never changed. */
export const noHeld: HeldInputs = { requestRole: null, requestWording: null }

const defaultQuestionOf = (guide: CardGuideView): string => ('defaultQuestion' in guide ? guide.defaultQuestion : '')

const hasGuideSection = (options: WeekSheetOptions): boolean =>
  options.sections.includes('balanceReturnQuestions') || options.sections.includes('bankingQuestions')

function weekSheetVersions(options: WeekSheetOptions, session: Session, printDate: LocalDate): ContentVersion[] {
  const versions: ContentVersion[] = []
  if (options.sections.includes('requests') && session.hardshipRequest !== null) {
    const view = hardshipTemplate(printDate)
    if (view !== null) versions.push({ id: view.head.id, version: view.head.version })
  }
  if (hasGuideSection(options)) {
    const guide = cardGuide(printDate)
    if (guide !== null) versions.push({ id: guide.head.id, version: guide.head.version })
  }
  return versions
}

/** The one model that feeds both the screen and the paper, or null when the subject names no sheet this screen builds.
 *  Reads the device date once, while rendering. */
function build(subject: SheetSubject | null, session: Session, copy: boolean, held: HeldInputs): SheetModel | null {
  if (subject === null) return null
  const input = { siteUrl, printDate: todayLocal() }
  if (subject.kind === 'blankWeekSheet') return blankWeekSheet(input)
  if (subject.kind === 'assistanceWorksheet') {
    const worksheet = assistanceWorksheet(input.printDate)
    return worksheet === null ? null : assistanceWorksheetSheet(worksheet, input)
  }
  if (subject.kind === 'weekSheet') {
    if (subject.options === undefined || toReturnValues(session) === null) return null
    // The copy view is for the person, so it holds the return block whatever was ticked for the printer.
    // The action lines of the chosen records are return values, so the copy holds the ones the preview holds.
    // The words of a code are copied too when they are ticked, as lines of words to type by hand.
    const baseOptions: WeekSheetOptions = copy
      ? {
          sections: subject.options.sections.includes('resumeCode') ? ['returnBlock', 'resumeCode'] : ['returnBlock'],
          applicationFacts: [],
          actionIds: subject.options.actionIds ?? [],
        }
      : subject.options
    const options: WeekSheetOptions = (() => {
      if (copy || !hasGuideSection(baseOptions)) return baseOptions
      const guide = cardGuide(input.printDate)
      if (guide === null) return baseOptions
      return {
        ...baseOptions,
        guide: { content: guide, question: held.guideQuestion ?? defaultQuestionOf(guide) },
      }
    })()
    const versions = copy ? [] : weekSheetVersions(subject.options, session, input.printDate)
    return weekSheet(session, options, { siteUrl: input.siteUrl, printDate: input.printDate, versions })
  }
  if (subject.kind === 'cardGuide') {
    if (subject.ref !== 'balance' && subject.ref !== 'bank') return null
    const guide = cardGuide(input.printDate)
    if (guide === null) return null
    return cardGuideSheet(guide, subject.ref, held.guideQuestion ?? defaultQuestionOf(guide), input)
  }
  if (subject.kind === 'hardshipRequest') {
    return hardshipRequestSheet(session, held.hardshipWording ?? null, input)
  }
  if (subject.kind === 'timingRequest') {
    if (subject.ref === null) return null
    const template = timingTemplate(input.printDate)
    if (template === null || !('roles' in template)) return null
    return timingRequestSheet(
      session,
      subject.ref,
      { role: held.requestRole, wording: held.requestWording },
      template,
      {
        siteUrl: input.siteUrl,
        printDate: todayLocal(),
        versions: [{ id: template.head.id, version: template.head.version }],
      },
    )
  }
  if (subject.kind === 'creditRoute') {
    // The printed credit route: a ready route only. A stale or withdrawn route, an unknown id and a food id build nothing.
    if (subject.ref === null) return null
    const view = creditRoute(subject.ref, input.printDate)
    return view === null ? null : creditRouteSheet(view, creditReader(input.printDate), input)
  }
  if (subject.kind !== 'routeCard' && subject.kind !== 'foodNowChecklist') return null
  if (subject.ref === null) return null
  // A county id builds that county's card from the county view and the statewide view. A card needs a county, so the
  // statewide record builds no route card of its own.
  if (subject.kind === 'routeCard') {
    const county = countyView(subject.ref, input.printDate)
    if (county !== null) {
      const state = route('california', input.printDate)
      return state === null ? null : countyCardSheet(county, state, input)
    }
    if (subject.ref === 'california') return null
  }
  const view = route(subject.ref, input.printDate)
  if (view === null) return null
  return subject.kind === 'routeCard' ? routeCardSheet(view, input) : foodChecklistSheet(view, input)
}

/** True when the builder gives a sheet that passes `wanted`. A builder that throws counts as true, so the screen
 *  renders and the error boundary handles the fault. */
function canBuild(memory: Memory, copy: boolean, wanted: (sheet: SheetModel) => boolean): boolean {
  try {
    const sheet = build(memory.subject.sheet, memory.session, copy, noHeld)
    return sheet !== null && wanted(sheet)
  } catch {
    return true
  }
}

/** The kinds the preview screen can build from memory. Later tickets add theirs. */
export function sheetCanShow(memory: Memory): boolean {
  return canBuild(memory, false, () => true)
}

/** The copy screen needs a sheet with at least one section to copy by hand. */
export function copyCanShow(memory: Memory): boolean {
  return canBuild(memory, true, (sheet) => sheet.sections.some((section) => section.copyByHand))
}

/** The sheet the printer gets, or, with `copy`, the sheet whose plain text the copy-by-hand screen shows. */
export function buildSheet(
  subject: SheetSubject | null,
  session: Session,
  copy = false,
  held: HeldInputs = noHeld,
): SheetModel {
  const sheet = build(subject, session, copy, held)
  if (sheet === null) throw new Error('this sheet cannot be built')
  return sheet
}

/** Where a preview's own way back leads. */
export type WayBack = { label: string; to: ScreenId; subject: Partial<Subject> }

/** A sheet kind with no case below is a compile error here, and an error at run time. */
function unreachable(value: never): never {
  throw new Error(`unhandled sheet kind: ${describeUnhandled(value)}`)
}

/** Null for a sheet that holds none of the person's choices, and for a kind the preview cannot build yet. */
export function wayBack(subject: SheetSubject | null): WayBack | null {
  if (subject === null) return null
  switch (subject.kind) {
    case 'weekSheet':
      // My week sheet reads the ticked parts from the sheet held in memory, so the subject stays as it is.
      return { label: 'Change what prints', to: 'week-sheet', subject: {} }
    case 'routeCard':
    case 'foodNowChecklist':
      // The place the sheet was built for, whichever place was opened after it. A county card leads back to its county,
      // and the checklist of California to the California screen with no county.
      if (subject.ref === null) return null
      if (subject.kind === 'routeCard' && isCountyId(subject.ref)) {
        return { label: 'Back to food assistance', to: 'food', subject: { place: 'california', county: subject.ref } }
      }
      if (subject.ref === 'california') {
        return { label: 'Back to food assistance', to: 'food', subject: { place: 'california', county: null } }
      }
      return { label: 'Back to food assistance', to: 'food', subject: { place: subject.ref } }
    case 'creditRoute':
      // The route is still in memory (the subject's `credit`), and the browser's Back returns to it at the step it was opened on.
      // The done screen is never an entry point (a step past the last is read as the last), so Back does not land on it.
      return null
    case 'blankWeekSheet':
    case 'assistanceWorksheet':
    case 'timingRequest':
    case 'hardshipRequest':
    case 'cardGuide':
      return null
    default:
      return unreachable(subject.kind)
  }
}
