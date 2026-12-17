// src/features/release-card/guide-question.ts
import type { QuestionHolder } from '../../app/question-slot'

export function startingQuestion(held: string | null, defaultQuestion: string): string {
  return held !== null ? held : defaultQuestion
}

export function rememberQuestion(holder: QuestionHolder, text: string, defaultQuestion: string): void {
  if (text === defaultQuestion) holder.drop()
  else holder.write(text)
}
