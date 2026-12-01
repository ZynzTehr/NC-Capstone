// src/ui/shell/error-screen.tsx
import { useEffect, useRef, type ReactElement } from 'react'
import { name } from '../../../app.config'
import controls from '../parts/controls.module.css'
import { RELOAD_WARNING } from '../parts/reload-warning'
import styles from './error-screen.module.css'
import { Frame } from './frame'
import { reloadPage } from './history'
import { ScreenHeading } from './screen-heading'
import { useNavigate } from './shell'

export function ErrorScreen(props: { reset: () => void }): ReactElement {
  const navigate = useNavigate()
  const reload = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    try {
      document.title = `Something went wrong - ${name}`
    } catch {
      // A failing title write must not throw again.
    }
    const heading = document.querySelector('main h1')
    if (heading instanceof HTMLElement) heading.focus()
  }, [])

  return (
    <Frame foot={false}>
      <ScreenHeading>Something went wrong on this screen</ScreenHeading>
      <p>Your work is still in this tab.</p>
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
    </Frame>
  )
}
