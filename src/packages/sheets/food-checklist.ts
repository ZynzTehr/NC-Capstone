// src/packages/sheets/food-checklist.ts
import {
  foodChecklistIntro,
  foodChecklistLimits,
  foodChecklistRows,
  foodChecklistTitle,
  foodChecklistWriteIn,
  type RouteView,
} from '../content/index'
import type { SheetModel } from './types'

/** The short food checklist. Null for a view that has no food-now step. */
export function foodChecklistSheet(view: RouteView, input: { siteUrl: string; printDate: string }): SheetModel | null {
  if (!('foodNow' in view)) return null
  const { head, foodNow } = view
  return {
    kind: 'foodNowChecklist',
    title: foodChecklistTitle,
    fictional: false,
    sections: [
      {
        id: 'place',
        heading: head.place,
        boxed: false,
        copyByHand: false,
        blocks: [
          { kind: 'paragraph', text: head.checkedLine },
          { kind: 'source', label: foodNow.link.label, url: foodNow.link.url },
          { kind: 'paragraph', text: foodChecklistIntro },
          { kind: 'checklist', items: foodChecklistRows },
          { kind: 'writeIn', label: foodChecklistWriteIn, lines: 4 },
          { kind: 'paragraph', text: foodChecklistLimits },
        ],
      },
    ],
    footer: { siteUrl: input.siteUrl, printDate: input.printDate, versions: [{ id: head.id, version: head.version }] },
    pages: null,
  }
}
