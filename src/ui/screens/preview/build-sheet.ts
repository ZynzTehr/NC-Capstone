// src/ui/screens/preview/build-sheet.ts
import { siteUrl } from '../../../../app.config'
import { route } from '../../../packages/content/index'
import { toReturnValues, type Session } from '../../../packages/domain'
import {
  blankWeekSheet,
  foodChecklistSheet,
  routeCardSheet,
  weekSheet,
  type SheetModel,
  type WeekSheetOptions,
} from '../../../packages/sheets/index'
import type { Memory, SheetSubject } from '../../shell/memory'
import { todayLocal } from '../../shell/today'

/** The one model that feeds both the screen and the paper, or null when the subject names no sheet this screen builds.
 *  Reads the device date once, while rendering. */
function build(subject: SheetSubject | null, session: Session, copy: boolean): SheetModel | null {
  if (subject === null) return null
  const input = { siteUrl, printDate: todayLocal() }
  if (subject.kind === 'blankWeekSheet') return blankWeekSheet(input)
  if (subject.kind === 'weekSheet') {
    if (subject.options === undefined || toReturnValues(session) === null) return null
    // The copy view is for the person, so it holds the return block whatever was ticked for the printer.
    const options: WeekSheetOptions = copy ? { sections: ['returnBlock'], applicationFacts: [] } : subject.options
    return weekSheet(session, options, { siteUrl: input.siteUrl, printDate: input.printDate, versions: [] })
  }
  if (subject.kind !== 'routeCard' && subject.kind !== 'foodNowChecklist') return null
  if (subject.ref === null) return null
  const view = route(subject.ref, input.printDate)
  if (view === null) return null
  return subject.kind === 'routeCard' ? routeCardSheet(view, input) : foodChecklistSheet(view, input)
}

/** True when the builder gives a sheet that passes `wanted`. A builder that throws counts as true, so the screen
 *  renders and the error boundary handles the fault. */
function canBuild(memory: Memory, copy: boolean, wanted: (sheet: SheetModel) => boolean): boolean {
  try {
    const sheet = build(memory.subject.sheet, memory.session, copy)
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
export function buildSheet(subject: SheetSubject | null, session: Session, copy = false): SheetModel {
  const sheet = build(subject, session, copy)
  if (sheet === null) throw new Error('this sheet cannot be built')
  return sheet
}
