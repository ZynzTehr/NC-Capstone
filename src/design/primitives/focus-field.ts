// src/design/primitives/focus-field.ts
// No React import.

/** Moves focus to the control of a field. A group of radio buttons takes focus on its first button. */
export function focusField(id: string): void {
  const element = document.getElementById(id)
  if (element instanceof HTMLFieldSetElement) element.querySelector('input')?.focus()
  else if (element instanceof HTMLElement) element.focus()
}
