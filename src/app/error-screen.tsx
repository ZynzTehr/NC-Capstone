// src/app/error-screen.tsx
import { useEffect, useRef, useState, type ReactElement } from 'react'
import type { Session } from '../domain/types'
import { name, siteUrl } from '../../app.config'
import controls from '../design/primitives/controls.module.css'
import { RELOAD_WARNING } from '../design/primitives/reload-warning'
import { WrenAvatar } from '../design/primitives/wren-avatar'
import styles from './error-screen.module.css'
import { ERROR_HEADING, errorTitle } from './error-screen-words'
import { AppChrome } from './app-chrome'
import { reloadPage } from './history'
import { loadReturnBlockCopy } from './screens'
import { ScreenHeading } from './screen-heading'
import { useSessionRead } from './session-context'
import { useNavigate } from './shell'

const NO_VALUES = 'There are no return values to copy yet.'
const NOT_SHOWN = 'The return values could not be shown here.'

type ReturnBlockCopy = (session: Session, siteUrl: string) => string | null
let cachedCopy: ReturnBlockCopy | null = null

/** Preloads the return-block formatter once a plan exists so ErrorScreen works synchronously even offline,
 *  without pulling forecast/return-values into the initial Start bundle. */
export function warmReturnBlock(): void {
  if (cachedCopy !== null) return
  void loadReturnBlockCopy()
    .then((fn) => {
      cachedCopy = fn
    })
    .catch(() => {})
}

/** The return block as plain text. It reads no clock, because a broken clock can be what made the screen throw.
 *  The empty print date is never shown, because the plain text never holds the footer. */
type ReturnText = { kind: 'none' } | { kind: 'loading' } | { kind: 'text'; text: string } | { kind: 'failed' }

function runCopy(copy: ReturnBlockCopy, session: Session): ReturnText {
  try {
    const text = copy(session, siteUrl)
    return text === null ? { kind: 'none' } : { kind: 'text', text }
  } catch {
    return { kind: 'failed' }
  }
}

function initialReturnText(session: Session): ReturnText {
  if (session.plan === null || session.snapshot === null) return { kind: 'none' }
  return cachedCopy === null ? { kind: 'loading' } : runCopy(cachedCopy, session)
}

export function ErrorScreen(props: { reset: () => void }): ReactElement {
  const navigate = useNavigate()
  const { session } = useSessionRead()
  const [text, setText] = useState<ReturnText>(() => initialReturnText(session))
  const reload = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (text.kind !== 'loading') return undefined
    let cancelled = false
    void loadReturnBlockCopy()
      .then((fn) => {
        cachedCopy = fn
        if (!cancelled) setText(runCopy(fn, session))
      })
      .catch(() => {
        if (!cancelled) setText({ kind: 'failed' })
      })
    return () => {
      cancelled = true
    }
  }, [text.kind, session])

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
      ) : text.kind === 'loading' ? null : (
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
