// src/ui/screens/start/start.tsx
import type { ReactElement } from 'react'
import { toForecastInput } from '../../../packages/domain'
import controls from '../../parts/controls.module.css'
import { useEntryDraft } from '../../shell/memory'
import { ScreenHeading } from '../../shell/screen-heading'
import { screens } from '../../shell/screens'
import { useSession } from '../../shell/session-store'
import { useNavigate } from '../../shell/shell'
import styles from './start.module.css'
import { startEntries, targetOf, visibleEntries } from './start-entries'

export function Start(): ReactElement {
  const navigate = useNavigate()
  const { session } = useSession()
  const enterDraft = useEntryDraft()
  const entries = visibleEntries(startEntries, screens)
  return (
    <>
      <ScreenHeading>What do you need today?</ScreenHeading>
      <p className={styles.intro}>No account, personal phone or AI needed.</p>
      <p className={styles.intro}>
        Nothing you type is saved. Closing or reloading this page loses your work, so print or copy what you need before
        you leave.
      </p>
      {entries.length > 0 ? (
        <ul className={styles.list}>
          {entries.map((entry) => (
            <li key={entry.id} className={styles.item}>
              <button
                type="button"
                className={controls.choice}
                aria-describedby={`start-${entry.id}-note`}
                onClick={() => navigate(targetOf(entry, session, screens, enterDraft.read() !== null), entry.subject)}
              >
                {entry.label}
              </button>
              <p id={`start-${entry.id}-note`} className={styles.description}>
                {entry.description}
              </p>
            </li>
          ))}
        </ul>
      ) : null}
      {toForecastInput(session) === null ? null : (
        <button type="button" className={controls.plain} onClick={() => navigate('picture')}>
          Back to my money picture
        </button>
      )}
    </>
  )
}
