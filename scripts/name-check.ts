// scripts/name-check.ts
/** True for a path the name may appear in. */
export function isExempt(path: string): boolean {
  if (path === 'app.config.ts') return true
  if (path.startsWith('docs/') || path.startsWith('.scratch/')) return true
  return !path.includes('/') && path.endsWith('.md')
}

/** The forms of the name that are searched for, in lower case. */
export function needles(name: string): string[] {
  const words = name
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word !== '')
  return [...new Set([words.join(''), words.join(' '), words.join('-'), words.join('_')])]
}

/** True when the path or the text holds any form of the name. */
export function holdsName(path: string, text: string, name: string): boolean {
  const lowerPath = path.toLowerCase()
  const lowerText = text.toLowerCase().replace(/\s+/g, ' ')
  return needles(name).some((needle) => lowerPath.includes(needle) || lowerText.includes(needle))
}
