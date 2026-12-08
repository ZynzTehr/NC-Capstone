// scripts/a11y-coverage-checks.ts
// Compares the labels the shared accessibility fixture recorded with the table of screens by states.
import { REASONS, STATES, TABLE, WREN_SCREENS, WREN_STATES } from '../e2e/support/a11y-table.ts'

/** One label per non-empty line, trimmed. */
export function parseVisited(text: string): Set<string> {
  return new Set(
    text
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line !== ''),
  )
}

/** The problems, in this order: cells marked visited and not checked, labels checked and not marked visited, cells with
 *  no reason. A clean table gives []. */
export function coverageProblems(visited: ReadonlySet<string>, table: typeof TABLE = TABLE): string[] {
  const problems: string[] = []
  for (const [screen, row] of Object.entries(table)) {
    for (const state of STATES) {
      if (row[state] === 'v' && !visited.has(`${screen}/${state}`)) {
        problems.push(`cell ${screen}/${state} is marked visited and was not checked`)
      }
    }
  }
  for (const label of visited) {
    const [screen, state] = label.split('/')
    // A state of Wren's is read by wrenCoverageProblems.
    if (WREN_STATES.some((own) => own === state)) continue
    const known = STATES.find((entry) => entry === state)
    const cell = screen === undefined || known === undefined ? undefined : table[screen]?.[known]
    if (cell === undefined) problems.push(`label ${label} is not a cell`)
    else if (cell !== 'v') {
      problems.push(`cell ${label} was checked and is marked cannot occur: ${REASONS[cell] ?? 'no reason'}`)
    }
  }
  for (const [screen, row] of Object.entries(table)) {
    for (const state of STATES) {
      const cell = row[state]
      if (cell !== 'v' && REASONS[cell] === undefined) problems.push(`cell ${screen}/${state} has no reason`)
    }
  }
  return problems
}

/** Wren's own cells (ticket 58, row AX11): each of its four states on each screen it is on, and in the About dialog, was checked, and no other
 *  label names one. */
export function wrenCoverageProblems(visited: ReadonlySet<string>): string[] {
  const problems: string[] = []
  for (const screen of WREN_SCREENS) {
    for (const state of WREN_STATES) {
      if (!visited.has(`${screen}/${state}`))
        problems.push(`cell ${screen}/${state} is a Wren state and was not checked`)
    }
  }
  for (const label of visited) {
    const [screen, state] = label.split('/')
    if (!WREN_STATES.some((own) => own === state)) continue
    if (!WREN_SCREENS.some((own) => own === screen)) problems.push(`label ${label} is not a Wren cell`)
  }
  return problems
}
