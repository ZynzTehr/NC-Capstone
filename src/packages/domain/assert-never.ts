/** Names the kind of an unhandled value and never its content. */
export function describeUnhandled(value: unknown): string {
  if (typeof value === 'object' && value !== null && 'kind' in value) {
    const kind = value.kind
    if (typeof kind === 'string' && /^[A-Za-z]{1,32}$/.test(kind)) return `object of kind ${kind}`
  }
  return value === null ? 'null' : typeof value
}

/** Used as the last branch of an exhaustive switch. A value that reaches it is a defect, so it throws. */
export function assertNever(value: never): never {
  throw new Error('domain: unrecognised value: ' + describeUnhandled(value))
}
