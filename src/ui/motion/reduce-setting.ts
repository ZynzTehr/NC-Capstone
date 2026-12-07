// src/ui/motion/reduce-setting.ts
// The device's reduce-motion setting, read live (ticket 62, decision 2). It is the only signal stage 1 reads. A browser
// that cannot answer the question is treated as having asked for less motion: accessibility first.
const QUERY = '(prefers-reduced-motion: reduce)'

function query(): MediaQueryList | null {
  try {
    return typeof matchMedia === 'function' ? matchMedia(QUERY) : null
  } catch {
    return null
  }
}

/** True when the device asks for less motion, or when the browser cannot say. */
export function readReduce(): boolean {
  return query()?.matches ?? true
}

/** Calls `onChange` whenever the device's setting changes. Returns the function that stops listening. */
export function watchReduce(onChange: () => void): () => void {
  const list = query()
  if (list === null) return () => {}
  list.addEventListener('change', onChange)
  return () => list.removeEventListener('change', onChange)
}
