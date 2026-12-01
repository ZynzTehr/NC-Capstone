// src/ui/screens/preview/build-sheet.ts
import { siteUrl } from '../../../../app.config'
import { route } from '../../../packages/content/index'
import { blankWeekSheet, foodChecklistSheet, routeCardSheet, type SheetModel } from '../../../packages/sheets/index'
import type { Memory, SheetSubject } from '../../shell/memory'
import { todayLocal } from '../../shell/today'

/** The one model that feeds both the screen and the paper, or null when the subject names no sheet this screen builds.
 *  Reads the device date once, while rendering. */
function build(subject: SheetSubject | null): SheetModel | null {
  if (subject === null) return null
  const input = { siteUrl, printDate: todayLocal() }
  if (subject.kind === 'blankWeekSheet') return blankWeekSheet(input)
  if (subject.kind !== 'routeCard' && subject.kind !== 'foodNowChecklist') return null
  if (subject.ref === null) return null
  const view = route(subject.ref, input.printDate)
  if (view === null) return null
  return subject.kind === 'routeCard' ? routeCardSheet(view, input) : foodChecklistSheet(view, input)
}

/** True when the builder gives a sheet that passes `wanted`. A builder that throws counts as true, so the screen
 *  renders and the error boundary handles the fault. */
function canBuild(memory: Memory, wanted: (sheet: SheetModel) => boolean): boolean {
  try {
    const sheet = build(memory.subject.sheet)
    return sheet !== null && wanted(sheet)
  } catch {
    return true
  }
}

/** The kinds the preview screen can build from memory. Later tickets add theirs. */
export function sheetCanShow(memory: Memory): boolean {
  return canBuild(memory, () => true)
}

/** The copy screen needs a sheet with at least one section to copy by hand. */
export function copyCanShow(memory: Memory): boolean {
  return canBuild(memory, (sheet) => sheet.sections.some((section) => section.copyByHand))
}

export function buildSheet(subject: SheetSubject | null): SheetModel {
  const sheet = build(subject)
  if (sheet === null) throw new Error('this sheet cannot be built')
  return sheet
}
