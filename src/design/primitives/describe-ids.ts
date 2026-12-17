// src/design/primitives/describe-ids.ts
/** The ids a control points aria-describedby at: its hint and its error, when it has them. */
export function describedBy(id: string, hint: string | undefined, error: string | undefined): string | undefined {
  const ids: string[] = []
  if (hint !== undefined) ids.push(`${id}-hint`)
  if (error !== undefined) ids.push(`${id}-error`)
  return ids.length === 0 ? undefined : ids.join(' ')
}
