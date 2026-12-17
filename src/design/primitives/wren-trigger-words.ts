// src/design/primitives/wren-trigger-words.ts
// Lightweight eager strings for the Ask Wren trigger button, About dialog disclosure, and "?" HelpMark buttons.
// Kept separate from wren-words.ts so the initial bundle stays minimal before the lazy Wren runtime loads.

/** W-U1: the dock's two lines and its accessible name, which is the two joined. */
export const dockWords = {
  lead: 'Ask Wren',
  sub: 'Stuck on this screen?',
  name: 'Ask Wren, stuck on this screen?',
} as const

/** W-U16: the name of a "?" button, from its word. */
export const markName = (term: string): string => `What does ${term} mean?`

/** W-U20: the line About gains in "What happens to what you type". */
export const aboutLine =
  'The helper in the corner, Wren, gives written answers. It is not AI. What you type to it stays on this page and is gone when you reload.'
