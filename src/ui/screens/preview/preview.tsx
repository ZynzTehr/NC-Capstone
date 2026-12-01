// src/ui/screens/preview/preview.tsx
import { useState, type ReactElement } from 'react'
import controls from '../../parts/controls.module.css'
import { SheetView } from '../../parts/sheet-view'
import { useMemory } from '../../shell/memory'
import { useSession } from '../../shell/session-store'
import { ScreenHeading } from '../../shell/screen-heading'
import { useNavigate } from '../../shell/shell'
import { buildSheet } from './build-sheet'
import styles from './preview.module.css'

const AFTER_PRINT = 'If nothing printed, copy the boxed lines by hand. Your work is still here.'
const AFTER_PRINT_PLAIN = 'If nothing printed, your work is still here.'

export function Preview(): ReactElement {
  const navigate = useNavigate()
  const subject = useMemory().subject.sheet
  const { session, dispatch } = useSession()
  const [sheet] = useState(() => buildSheet(subject, session))
  const [asked, setAsked] = useState(false)

  const filled = sheet.kind === 'weekSheet'

  function print(): void {
    // A filled week sheet carries the plan dates, so the first print fixes them, whether or not paper comes out.
    if (filled) dispatch({ type: 'lockDayOne' })
    try {
      window.print()
    } catch {
      // A refused print call is answered by the same neutral line below.
    }
    setAsked(true)
  }

  const copyable = sheet.sections.some((section) => section.copyByHand)

  return (
    <>
      <div className="screen-only">
        <ScreenHeading>{sheet.title}</ScreenHeading>
        <p>{filled ? 'This is what the printer gets.' : 'This is what the printer gets. The sheet prints whole.'}</p>
        <button type="button" className={controls.primary} onClick={print}>
          Print this sheet
        </button>
        {copyable ? (
          <button type="button" className={controls.plain} onClick={() => navigate('copy')}>
            Copy by hand instead
          </button>
        ) : null}
        <button type="button" className={`${controls.plain} ${styles.second}`} onClick={() => navigate('start')}>
          Back to start
        </button>
        <output className={styles.status}>{asked ? (copyable ? AFTER_PRINT : AFTER_PRINT_PLAIN) : ''}</output>
      </div>
      <SheetView sheet={sheet} />
    </>
  )
}
