// src/features/utility/clear.tsx
// Distinguishes "Clear this tab" (clears in-memory work and locks any active personal save without deleting the record)
// from "Delete saved copy from this browser" (routed through explicit personal-device Save options).
import { useEffect, useRef, type ReactElement } from 'react'
import { name } from '../../../app.config'
import { useGuideChrome } from '../../design/layout/guide-chrome'
import controls from '../../design/primitives/controls.module.css'
import { usePrivateSave } from '../../app/private-save/private-save-context'
import {
  useCardBill,
  useContinueDraft,
  useDropEntryDraft,
  useEntryDraft,
  useGuideQuestion,
  useUpdateDraft,
} from '../../app/memory'
import { ScreenHeading } from '../../app/screen-heading'
import { useSession } from '../../app/session-store'
import { useBack, useNavigate } from '../../app/shell'
import { helpAttr } from '../../design/primitives/targets'
import styles from './clear.module.css'
import { clearWork, holdsWork } from '../../app/clear-work'

const OUT_OF_REACH = [
  'printed copies',
  'pages waiting in a printer queue',
  'downloads',
  'browser history',
  'an encrypted copy saved on your own device (delete it separately in Save options)',
]

export function Clear(): ReactElement {
  const navigate = useNavigate()
  const back = useBack()
  const chrome = useGuideChrome()
  const save = usePrivateSave()
  const { session, dispatch } = useSession()
  const dropEntryDraft = useDropEntryDraft()
  const entry = useEntryDraft()
  const continueDraft = useContinueDraft()
  const update = useUpdateDraft()
  const cardBill = useCardBill()
  const question = useGuideQuestion()
  const empty = !holdsWork(
    session,
    entry.read(),
    continueDraft.holds() || update.holds() || cardBill.holds() || question.holds(),
  )
  const wasEmpty = useRef(empty)

  // After a clear the person's button is gone, so focus goes to the new heading.
  useEffect(() => {
    if (empty && !wasEmpty.current) {
      document.title = `No work is held on this page - ${name}`
      const heading = document.querySelector('main h1')
      if (heading instanceof HTMLElement) heading.focus()
    }
    wasEmpty.current = empty
  }, [empty])

  if (empty) {
    return (
      <>
        <ScreenHeading>No work is held on this page</ScreenHeading>
        <p>
          Printed copies, pages waiting in a printer queue, downloads, browser history and any encrypted copy you chose
          to save on your own device are separate from this tab. Clearing this tab does not remove them.
        </p>
        <div className={styles.actions}>
          <button type="button" className={controls.primary} onClick={() => navigate('start')}>
            Back to start
          </button>
          <button type="button" className={controls.plain} onClick={chrome.openSaveOptions}>
            Manage or delete a saved browser copy
          </button>
        </div>
      </>
    )
  }

  const hasSavedCopy = save.status === 'synced' || save.status === 'saving' || save.earlierCopyRemains
  const headingText = save.synced ? 'Clear this tab and lock your saved plan?' : 'Clear my work'
  const leadText = save.synced
    ? 'This clears your visible plan from this tab and locks access. Your encrypted copy stays locked in this browser until you unlock or delete it.'
    : hasSavedCopy
      ? 'This clears this tab and locks access. Any newer changes not yet saved will be lost, while your last saved encrypted copy remains locked in this browser.'
      : 'This clears the work held in this tab. It cannot be undone.'

  return (
    <>
      <ScreenHeading>{headingText}</ScreenHeading>
      <p>{leadText}</p>
      <p id="clear-reach">Clearing this tab cannot reach:</p>
      <ul aria-labelledby="clear-reach" className={styles.list}>
        {OUT_OF_REACH.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <div className={styles.actions}>
        <button
          type="button"
          className={controls.primary}
          onClick={() => {
            if (save.status !== 'memory' || save.earlierCopyRemains || save.deviceChoice === 'own') save.lockNow()
            else clearWork(dispatch, dropEntryDraft)
          }}
          {...helpAttr('clear-button')}
        >
          Clear my work now
        </button>
        <button type="button" className={controls.plain} onClick={chrome.openSaveOptions}>
          Keep a copy first
        </button>
        <button type="button" className={controls.plain} onClick={back}>
          Keep my work
        </button>
      </div>
    </>
  )
}
