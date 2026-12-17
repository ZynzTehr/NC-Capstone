// src/design/primitives/distinct-names.ts
const keyOf = (name: string): string => name.trim().toLowerCase()

/** The same list, with ", <n> of <count>" added to each entry whose name another entry repeats. Names are compared
 *  after trimming and lower-casing. An entry that is unique is returned unchanged. */
export function distinctNames(names: readonly string[]): string[] {
  const counts = new Map<string, number>()
  for (const name of names) counts.set(keyOf(name), (counts.get(keyOf(name)) ?? 0) + 1)
  const seen = new Map<string, number>()
  return names.map((name) => {
    const key = keyOf(name)
    const count = counts.get(key) ?? 1
    if (count === 1) return name
    const position = (seen.get(key) ?? 0) + 1
    seen.set(key, position)
    return `${name}, ${position} of ${count}`
  })
}
