// src/ui/screens/preview/print-sheet.ts
import type { Command } from '../../../packages/domain'

/** Prints the sheet on the preview. A filled week sheet carries the plan dates, so the dates are fixed first, before
 *  the print call and whether or not paper comes out. A print call that is refused changes nothing else. */
export function printSheet(input: {
  filled: boolean
  dispatch: (command: Command) => unknown
  print: () => void
}): void {
  if (input.filled) input.dispatch({ type: 'lockDayOne' })
  try {
    input.print()
  } catch {
    // A refused print call is answered by the neutral line on the screen.
  }
}
