// src/design/primitives/code-card-words.ts
// Every fixed string of the resume code card on the money picture (ticket 60, strings R1, R2, R4, R5, R6, R8d, R9, R10, R12, R13).
// R3 and R11 are the sheets package's, so the card and the printed sheet say them once. No string carries a typed value.

export const codeCardWords = {
  /** R1 */
  heading: 'Keep my place',
  /** R2 */
  intro: 'These words hold the numbers I entered, so I can continue on another day. This site keeps nothing.',
  /** R4 */
  line: (n: number): string => `Line ${n}`,
  /** R5 */
  select: 'To copy the words, tap or click them to select them all, then use copy on my device. Or write them down.',
  /** R6 */
  square: 'The same code as a square. Continue my work can read it with a camera.',
  /** R8d (stage D; it replaced R8, which did not mention the square) */
  warning: 'Anyone who sees these words or this square can read the numbers in them. They are not a password.',
  /** R9 */
  change: 'If I change a number, the words change too. I copy or print them again.',
  /** R10 */
  toSheet: 'Put them on my week sheet',
  /** R12 */
  fictional: "Fictional example: these words hold an example's numbers.",
  /** R13 */
  blockName: 'My words',
}
