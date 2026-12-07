// src/ui/shell/lock-on-print.ts
// Printing from the browser's own menu or a keyboard shortcut fixes the plan dates like the Print button does.
import { useEffect } from 'react'
import { useSession } from './session-store'

/** While `active` is true, a print of the page sends `lockDayOne`. The preview of a filled sheet and the
 *  week sheet's screen, while it shows a sheet on its paper, are the callers that turn it on, so a blank sheet, a route
 *  card or an empty paper changes nothing. */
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
