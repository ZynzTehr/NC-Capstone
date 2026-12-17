// src/features/utility/examples.tsx
import type { ReactElement } from 'react'
import controls from '../../design/primitives/controls.module.css'
import { ScreenHeading } from '../../app/screen-heading'
import { useSession } from '../../app/session-store'
import { useNavigate } from '../../app/shell'
import { canLoadExample } from './can-load-example'
import { CHOICES } from './example-choices'
import styles from './examples.module.css'

export function Examples(): ReactElement {
  const navigate = useNavigate()
  const { session, dispatch } = useSession()
  const open = canLoadExample(session)

  return (
    <>
      <ScreenHeading>Try a fictional example</ScreenHeading>
      <p>These people are fictional. Loading one fills the page with made-up figures you can look at.</p>
      {open ? (
        <ul className={styles.list}>
          <li className={styles.item}>
            <button
              type="button"
              className={controls.primary}
              aria-describedby="example-payday-note"
              onClick={() => {
                dispatch({ type: 'loadExample', example: 'payday' })
                navigate('picture')
              }}
            >
              Load Payday comparison example
            </button>
            <p id="example-payday-note" className={styles.line}>
              Fictional Dec 13–24 plan: $40 cash and $35 in checking ($75 usable), $9 daily costs, $12 bus passes, $20
              credit card minimum on Dec 18, and $120 direct deposit expected Dec 16 / usable Dec 18.
            </p>
          </li>
          {CHOICES.map((choice) => (
            <li key={choice.example} className={styles.item}>
              <button
                type="button"
                className={controls.choice}
                aria-describedby={`example-${choice.example}-note`}
                onClick={() => {
                  dispatch({ type: 'loadExample', example: choice.example })
                  navigate('picture')
                }}
              >
                {choice.label}
              </button>
              <p id={`example-${choice.example}-note`} className={styles.line}>
                {choice.line}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <>
          <p>Loading an example replaces the work on this page. Clear my work first.</p>
          <button type="button" className={controls.plain} onClick={() => navigate('clear')}>
            Clear my work
          </button>
        </>
      )}
      <button type="button" className={controls.plain} onClick={() => navigate('start')}>
        Back to start
      </button>
    </>
  )
}
