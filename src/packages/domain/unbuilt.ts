/** Marks a case a later ticket builds. It always throws. */
export function unbuilt(what: string): never {
  throw new Error('domain: not built yet: ' + what)
}
