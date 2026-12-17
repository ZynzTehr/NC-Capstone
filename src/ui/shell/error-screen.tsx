// src/ui/shell/error-screen.tsx
import { useEffect, useRef, useState, type ReactElement } from 'react'
import type { Session } from '../../packages/domain'
import { name, siteUrl } from '../../../app.config'
import { toCopyText, weekSheet } from '../../packages/sheets/index'
import controls from '../parts/controls.module.css'
import { RELOAD_WARNING } from '../parts/reload-warning'
import { WrenAvatar } from '../wren/wren-avatar'
import styles from './error-screen.module.css'
import { ERROR_HEADING, errorTitle } from './error-screen-words'
import { AppChrome } from './app-chrome'
import { reloadPage } from './history'
import { ScreenHeading } from './screen-heading'
import { useSession } from './session-store'
import { useNavigate } from './shell'

const NO_VALUES = 'There are no return values to copy yet.'
const NOT_SHOWN = 'The return values could not be shown here.'

/** The return block as plain text. It reads no clock, because a broken clock can be what made the screen throw.
 *  The empty print date is never shown, because the plain text never holds the footer. */
type ReturnText = { kind: 'none' } | { kind: 'text'; text: string } | { kind: 'failed' }

function returnText(session: Session): ReturnText {
  try {
    const sheet = weekSheet(
      session,
      { sections: ['returnBlock'], applicationFacts: [] },
      { siteUrl, printDate: '', versions: [] },
    )
    return sheet === null ? { kind: 'none' } : { kind: 'text', text: toCopyText(sheet) }
  } catch {
    return { kind: 'failed' }
  }
}

export function ErrorScreen(props: { reset: () => void }): ReactElement {
  const navigate = useNavigate()
  const { session } = useSession()
  const [text] = useState(() => returnText(session))
  const reload = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    try {
      document.title = errorTitle(name)
    } catch {
      // A failing title write must not throw again.
    }
    const heading = document.querySelector('main h1')
    if (heading instanceof HTMLElement) heading.focus()
  }, [])

  return (
    <AppChrome error>
      <div className={styles.title}>
        <WrenAvatar pose="unsure" className={`${styles.wren} screen-only`} />
        <ScreenHeading>{ERROR_HEADING}</ScreenHeading>
      </div>
      <p>Your work is still in this tab.</p>
      <h2 className={styles.returnHeading}>My return values</h2>
      {text.kind === 'text' ? (
        <pre className={styles.text}>{text.text}</pre>
      ) : (
        <p>{text.kind === 'none' ? NO_VALUES : NOT_SHOWN}</p>
      )}
      <button
        type="button"
        className={controls.primary}
        onClick={() => {
          props.reset()
          navigate('start')
        }}
      >
        Go back to Start
      </button>
      <button
        type="button"
        ref={reload}
        className={controls.plain}
        aria-describedby="reload-note"
        onClick={() => dialog.current?.showModal()}
      >
        Reload the page
      </button>
      <p id="reload-note" className={styles.help}>
        Reloading clears your work.
      </p>
      <dialog ref={dialog} aria-labelledby="reload-heading" onClose={() => reload.current?.focus()}>
        <h2 id="reload-heading">Reload and clear my work?</h2>
        <p>{RELOAD_WARNING}</p>
        <div className={styles.row}>
          <button type="button" className={controls.choice} onClick={() => dialog.current?.close()}>
            Keep my work
          </button>
          <button type="button" className={controls.choice} onClick={reloadPage}>
            Reload and clear my work
          </button>
        </div>
      </dialog>
    </AppChrome>
  )
}
