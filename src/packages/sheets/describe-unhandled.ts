/** Names the kind of an unhandled sheet value and never its content. */
export function describeUnhandled(value: unknown): string {
  if (typeof value === 'object' && value !== null && 'kind' in value) {
    const kind = value.kind
    if (typeof kind === 'string' && /^[A-Za-z]{1,32}$/.test(kind)) return `object of kind ${kind}`
  }
  return value === null ? 'null' : typeof value
}
