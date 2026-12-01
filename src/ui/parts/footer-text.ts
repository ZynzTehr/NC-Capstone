// src/ui/parts/footer-text.ts
import { SELF_PREPARED_LINE, type SheetFooter } from '../../packages/sheets/index'

/** The footer as one run of text. */
export function footerText(footer: SheetFooter): string {
  const versions =
    footer.versions.length === 0
      ? []
      : [`Versions: ${footer.versions.map((entry) => `${entry.id} v${entry.version}`).join(', ')}`]
  return [footer.siteUrl, `Print date: ${footer.printDate}`, ...versions, SELF_PREPARED_LINE].join(' · ')
}

export type FooterRoom = 'three' | 'five' | 'eight'

/** How many printed lines the footer can need, from its length. About 85 characters fit on a line at 12pt. */
export function footerRoom(footer: SheetFooter): FooterRoom {
  const length = footerText(footer).length
  if (length <= 240) return 'three'
  return length <= 420 ? 'five' : 'eight'
}
