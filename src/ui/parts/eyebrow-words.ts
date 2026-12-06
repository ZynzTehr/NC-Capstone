// src/ui/parts/eyebrow-words.ts
import type { ExampleId } from '../../packages/domain'

/** The step lines over Enter and over the money picture, as the redesign mockup writes them. */
export const ENTER_STEP = 'Step 1 of 2'
export const PICTURE_STEP = 'Step 2 of 2'

/** The tag over every screen that shows a fictional example's data: the word, a colon and the example's own name. */
export function fictionalTagText(example: ExampleId): string {
  return `FICTIONAL: ${example.toUpperCase()}`
}
