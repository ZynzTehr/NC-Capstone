// src/ui/shell/lock-on-print.ts
// Printing from the browser's own menu or a keyboard shortcut fixes the plan dates like the Print button does.
import { useEffect } from 'react'
import { useSession } from './session-store'

/** While `active` is true, a print of the page sends `lockDayOne`. The preview of a filled week sheet is the only
 *  caller that turns it on, so a blank sheet or a route card changes nothing. */
export function useLockOnPrint(active: boolean): void {
  const { dispatch } = useSession()
  useEffect(() => {
    if (!active) return undefined
    const lock = (): void => {
      dispatch({ type: 'lockDayOne' })
    }
    window.addEventListener('beforeprint', lock)
    return () => window.removeEventListener('beforeprint', lock)
  }, [active, dispatch])
}
