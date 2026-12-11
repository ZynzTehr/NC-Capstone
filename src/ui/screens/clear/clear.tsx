// src/ui/screens/clear/clear.tsx
import { useEffect, useRef, type ReactElement } from 'react'
import { name } from '../../../../app.config'
import controls from '../../parts/controls.module.css'
import {
  useCardBill,
  useContinueDraft,
  useDropEntryDraft,
  useEntryDraft,
  useGuidedDraft,
  useGuideQuestion,
  useRequestDraft,
  useUpdateDraft,
} from '../../shell/memory'
import { ScreenHeading } from '../../shell/screen-heading'
import { useSession } from '../../shell/session-store'
import { useBack, useNavigate } from '../../shell/shell'
import { helpAttr } from '../../wren/targets'
import styles from './clear.module.css'
import { clearWork, holdsWork } from './clear-work'

const OUT_OF_REACH = ['printed copies', 'pages waiting in a printer queue', 'downloads', 'browser history']

export function Clear(): ReactElement {
  const navigate = useNavigate()
  const back = useBack()
  const { session, dispatch } = useSession()
  const dropEntryDraft = useDropEntryDraft()
  const entry = useEntryDraft()
  const request = useRequestDraft()
  const continueDraft = useContinueDraft()
  const update = useUpdateDraft()
  const guided = useGuidedDraft()
  const cardBill = useCardBill()
  const question = useGuideQuestion()
  const empty = !holdsWork(
    session,
    entry.read(),
    request.holds() ||
      continueDraft.holds() ||
      update.holds() ||
      guided.holds() ||
      cardBill.holds() ||
      question.holds(),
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
          Printed copies, pages waiting in a printer queue, downloads and browser history are outside this page.
          Clearing does not reach them.
        </p>
        <button type="button" className={controls.primary} onClick={() => navigate('start')}>
          Back to start
        </button>
      </>
    )
  }

  return (
    <>
      <ScreenHeading>Clear my work</ScreenHeading>
      <p>This clears the work held on this page. It cannot be undone.</p>
      <p id="clear-reach">Clearing cannot reach:</p>
      <ul aria-labelledby="clear-reach" className={styles.list}>
        {OUT_OF_REACH.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <button
        type="button"
        className={controls.primary}
        onClick={() => {
          clearWork(dispatch, dropEntryDraft)
        }}
        {...helpAttr('clear-button')}
      >
        Clear my work now
      </button>
      <button type="button" className={controls.plain} onClick={back}>
        Keep my work
      </button>
    </>
  )
}
