/** Used as the last branch of an exhaustive switch. A value that reaches it is a defect, so it throws. */
export function assertNever(value: never): never {
  throw new Error('domain: unrecognised value: ' + JSON.stringify(value))
}
