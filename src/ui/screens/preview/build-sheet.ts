// src/ui/screens/preview/build-sheet.ts
import { siteUrl } from '../../../../app.config'
import { blankWeekSheet, type SheetModel } from '../../../packages/sheets/index'
import type { Memory, SheetSubject } from '../../shell/memory'
import { todayLocal } from '../../shell/today'

/** The kinds the preview and copy screens can build from memory. Later tickets add theirs. */
export function sheetCanShow(memory: Memory): boolean {
  return memory.subject.sheet?.kind === 'blankWeekSheet'
}

/** The one model that feeds both the screen and the paper. Read the device date while rendering, once. */
export function buildSheet(subject: SheetSubject | null): SheetModel {
  if (subject === null || subject.kind !== 'blankWeekSheet') throw new Error('this sheet cannot be built')
  return blankWeekSheet({ siteUrl, printDate: todayLocal() })
}
