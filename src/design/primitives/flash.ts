// src/design/primitives/flash.ts
// The flash of a value that changes in place (ticket 55): a class for the element that shows the value. It is empty on
// the first render, so nothing flashes when the value first appears, and it changes with each later change of the
// value. The motion itself is in flash.module.css, only for a person who has not asked for less motion.
import { useState } from 'react'
import styles from './flash.module.css'

export function useFlash(value: string): string {
  const [seen, setSeen] = useState(value)
  const [changes, setChanges] = useState(0)
  if (seen !== value) {
    setSeen(value)
    setChanges(changes + 1)
  }
  if (changes === 0) return ''
  return changes % 2 === 1 ? (styles.odd ?? '') : (styles.even ?? '')
}
