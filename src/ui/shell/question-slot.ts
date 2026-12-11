// src/ui/shell/question-slot.ts
// One held question for the release-card guide, in memory only. No React import.
export type QuestionHolder = {
  read: () => string | null
  write: (text: string) => void
  drop: () => void
  holds: () => boolean
}

export function createQuestionHolder(onChange?: () => void): QuestionHolder {
  let held: string | null = null
  return {
    read: () => held,
    write: (text) => {
      const had = held !== null
      held = text
      if (!had) onChange?.()
    },
    drop: () => {
      const had = held !== null
      held = null
      if (had) onChange?.()
    },
    holds: () => held !== null,
  }
}
