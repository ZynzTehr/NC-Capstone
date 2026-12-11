// src/ui/screens/card-guide/guide-question.ts
import type { QuestionHolder } from '../../shell/question-slot'

export function startingQuestion(held: string | null, defaultQuestion: string): string {
  return held !== null ? held : defaultQuestion
}

export function rememberQuestion(holder: QuestionHolder, text: string, defaultQuestion: string): void {
  if (text === defaultQuestion) holder.drop()
  else holder.write(text)
}
