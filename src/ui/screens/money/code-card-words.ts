// src/ui/screens/money/code-card-words.ts
// Every fixed string of the resume code card on the money picture (ticket 60, strings R1, R2, R4, R5, R8, R9, R12, R13).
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
  /** R8 */
  warning: 'Anyone who sees these words can read the numbers in them. They are not a password.',
  /** R9 */
  change: 'If I change a number, the words change too. I copy or print them again.',
  /** R10 */
  toSheet: 'Put them on my week sheet',
  /** R12 */
  fictional: "Fictional example: these words hold an example's numbers.",
  /** R13 */
  blockName: 'My words',
}
