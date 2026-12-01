// src/ui/screens/examples/examples.tsx
import type { ReactElement } from 'react'
import type { ExampleId } from '../../../packages/domain'
import controls from '../../parts/controls.module.css'
import { ScreenHeading } from '../../shell/screen-heading'
import { useSession } from '../../shell/session-store'
import { useNavigate } from '../../shell/shell'
import { canLoadExample } from './can-load-example'
import styles from './examples.module.css'

const CHOICES: { example: ExampleId; label: string; line: string }[] = [
  {
    example: 'dana',
    label: "Load Dana's example",
    line: 'Dana has $140 cash and $38 on a release card. Food, bus, a contact cost and a family contribution have to last 14 days.',
  },
  {
    example: 'renee',
    label: "Load Renee's example",
    line: 'Renee has $150 cash and no card. Daily essentials and a $40 credit card minimum on Day 9 have to last 14 days.',
  },
]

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
