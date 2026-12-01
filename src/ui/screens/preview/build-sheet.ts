// src/ui/screens/preview/build-sheet.ts
import { siteUrl } from '../../../../app.config'
import { register, route } from '../../../packages/content/index'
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

/** The kinds the preview and copy screens can build from memory. Later tickets add theirs.
 *  It reads no clock: a route sheet needs only the id of a route record. */
export function sheetCanShow(memory: Memory): boolean {
  const subject = memory.subject.sheet
  if (subject === null) return false
  if (subject.kind === 'blankWeekSheet') return true
  if (subject.kind !== 'routeCard' && subject.kind !== 'foodNowChecklist') return false
  return register.some((record) => record.kind === 'route' && record.id === subject.ref)
}

export function buildSheet(subject: SheetSubject | null): SheetModel {
  const sheet = build(subject)
  if (sheet === null) throw new Error('this sheet cannot be built')
  return sheet
}
